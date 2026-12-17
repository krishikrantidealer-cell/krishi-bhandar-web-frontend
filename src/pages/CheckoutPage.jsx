import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  ShoppingBag,
  User,
} from 'lucide-react'
import Button from '../components/ui/Button'
import ProductImage from '../features/products/components/ProductImage'
import { formatPrice } from '../features/products/formatPrice'
import { customerApi } from '../lib/customerApi'
import { checkoutOrderPayload, getCustomerFromResponse, getOrderFromResponse } from '../lib/customerAdapters'
import { getCustomerSession } from '../lib/customerSession'
import { openFastrrCheckout } from '../lib/fastrrCheckout'

const fastrrEnabled = import.meta.env.VITE_FASTRR_CHECKOUT_ENABLED === 'true'
const fastrrCheckoutOrigin = import.meta.env.VITE_FASTRR_CHECKOUT_ORIGIN

const emptyAddress = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  address1: '',
  address2: '',
  villageArea: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
}

const BUY_NOW_STORAGE_KEY = 'kb:buy-now-checkout'
const BUY_NOW_MAX_AGE_MS = 30 * 60 * 1000

function readPendingBuyNow() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(BUY_NOW_STORAGE_KEY) || 'null')
    const createdAt = Number(stored?.createdAt)
    if (!stored || !stored.item || !Number.isFinite(createdAt) || createdAt > Date.now() || Date.now() - createdAt > BUY_NOW_MAX_AGE_MS) {
      sessionStorage.removeItem(BUY_NOW_STORAGE_KEY)
      return null
    }
    return stored.item
  } catch {
    return null
  }
}

function clearPendingBuyNow() {
  try { sessionStorage.removeItem(BUY_NOW_STORAGE_KEY) } catch { /* storage may be unavailable */ }
}

function cleanPhone(value) {
  return String(value || '').replace(/\D/g, '').slice(-10)
}

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true)
  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-razorpay-checkout]')
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true })
      existing.addEventListener('error', () => resolve(false), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpayCheckout = 'true'
    script.onload = () => resolve(Boolean(window.Razorpay))
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export default function CheckoutPage({ cartState }) {
  const {
    cart,
    subtotal,
    total,
    loading: cartLoading,
    error: cartError,
    refresh,
    guestMigrationPending,
    guestMigrationError,
  } = cartState
  const location = useLocation()
  const navigate = useNavigate()
  const [restoredBuyNowItem] = useState(readPendingBuyNow)
  const isBuyNowRoute = new URLSearchParams(location.search).get('mode') === 'buy-now'
  const directPurchase = location.state?.buyNowItem || (isBuyNowRoute ? restoredBuyNowItem : null)
  const isBuyNow = Boolean(directPurchase) || isBuyNowRoute
  const hasSession = Boolean(getCustomerSession()?.token)
  const [address, setAddress] = useState(emptyAddress)
  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState(() => directPurchase?.paymentMethod === 'ONLINE' ? 'PREPAID' : 'COD')
  const [paymentOptions, setPaymentOptions] = useState(null)
  const [paymentOptionsSelectionKey, setPaymentOptionsSelectionKey] = useState('')
  const [minimumAdvance, setMinimumAdvance] = useState(null)
  const [checkoutQuote, setCheckoutQuote] = useState(null)
  const [quoteFingerprint, setQuoteFingerprint] = useState('')
  const [quotePending, setQuotePending] = useState(false)
  const [quoteError, setQuoteError] = useState('')
  const [quoteRefreshNonce, setQuoteRefreshNonce] = useState(0)
  const [activeReservation, setActiveReservation] = useState(null)
  const checkoutAttempt = useRef(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fastrrRequest = useRef(null)
  const [fastrrNotice, setFastrrNotice] = useState('')
  useEffect(() => () => {
    fastrrRequest.current?.abort()
    fastrrRequest.current = null
  }, [])
  const [profileStatus, setProfileStatus] = useState(hasSession ? 'loading' : 'signed-out')

  useEffect(() => {
    if (!isBuyNowRoute || !location.state?.buyNowItem) return
    try {
      sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify({ item: location.state.buyNowItem, createdAt: Date.now() }))
    } catch { /* route state remains usable for this navigation */ }
  }, [isBuyNowRoute, location.state])


  const checkoutItems = useMemo(() => {
    if (!isBuyNow) return cart
    if (!directPurchase?.productId || !directPurchase?.variantId || !Number.isSafeInteger(Number(directPurchase?.quantity)) || Number(directPurchase.quantity) < 1
      || !Number.isFinite(Number(directPurchase?.price)) || Number(directPurchase.price) < 0) return []
    return [{
      id: `${directPurchase.productId}:${directPurchase.variantId}`,
      apiId: String(directPurchase.productId),
      variantId: String(directPurchase.variantId),
      variantSku: '',
      name: String(directPurchase.name || 'Selected product'),
      size: String(directPurchase.size || 'Selected pack'),
      price: Number(directPurchase.price) || 0,
      quantity: Number(directPurchase.quantity),
      image: String(directPurchase.image || ''),
      imageVariants: Array.isArray(directPurchase.imageVariants) ? directPurchase.imageVariants : [],
      inStock: true,
      paymentMethod: directPurchase.paymentMethod,
      mrp: Number(directPurchase.price) || 0,
      lineTotal: (Number(directPurchase.price) || 0) * Number(directPurchase.quantity),
    }]
  }, [cart, directPurchase, isBuyNow])
  const cartHasUnavailableItems = checkoutItems.some((item) => item.inStock === false)

  const items = useMemo(
    () =>
      checkoutItems.map((item) => ({
        productId: item.apiId,
        sku: item.variantSku || item.sku || '',
        variantId: item.variantId || '',
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity),
        image: item.image || '',
        size: item.size || '',
      })),
    [checkoutItems],
  )
  const hasMissingIdentifiers = useMemo(
    () => items.some((item) => !item.productId || !item.variantId),
    [items],
  )
  const cartSelection = JSON.stringify(items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })))
  const checkoutMode = isBuyNow ? 'BUY_NOW' : 'CART'
  const needsCheckoutQuote = isBuyNow || (items.length === 1 && items[0].quantity === 1)

  useEffect(() => {
    if (!hasSession) return
    if (isBuyNow) return
    let active = true
    setPaymentOptions(null)
    customerApi.getCart().then(response => {
      if (!active) return
      const data = response?.data ?? response
      const options = Array.isArray(data?.paymentOptions) ? data.paymentOptions : []
      setPaymentOptions(options)
      setMinimumAdvance(data.minimumPartialPaymentPercentage)
      setPaymentMethod(current => options.includes(current) ? current : options[0] || 'COD')
    }).catch(() => {
      if (active) setPaymentOptions([])
    })
    return () => { active = false }
  }, [hasSession, cartSelection, isBuyNow])

  const directShippingAddress = useMemo(() => ({
    firstName: address.firstName.trim(),
    lastName: address.lastName.trim(),
    phoneNumber: cleanPhone(address.phone),
    addressLine1: address.address1.trim(),
    addressLine2: address.address2.trim(),
    villageArea: address.villageArea.trim(),
    city: address.city.trim(),
    state: address.state.trim(),
    pincode: address.pincode.trim(),
    country: address.country === 'India' ? 'IN' : address.country,
  }), [address])

  const quoteRequestFingerprint = JSON.stringify({
    items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
    shippingAddress: directShippingAddress,
    checkoutMode,
    paymentType: paymentMethod,
    advancePercentage: paymentMethod === 'PARTIAL' ? minimumAdvance : null,
  })
  const directSelectionKey = JSON.stringify(items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })))
  const directPaymentOptionsReady = paymentOptions !== null && paymentOptionsSelectionKey === directSelectionKey
  const effectivePaymentOptions = isBuyNow && !directPaymentOptionsReady ? null : paymentOptions
  const cartPaymentReady = isBuyNow || Boolean(effectivePaymentOptions?.includes(paymentMethod))
  const reservationKeepsQuoteUsable = Boolean(activeReservation
    && activeReservation.quoteId === checkoutQuote?.quoteId
    && activeReservation.fingerprint === quoteRequestFingerprint
    && new Date(activeReservation.expiresAt).getTime() > Date.now())
  const quoteReady = !needsCheckoutQuote || Boolean(checkoutQuote?.quoteId
    && quoteFingerprint === quoteRequestFingerprint
    && checkoutQuote.paymentType === paymentMethod
    && (new Date(checkoutQuote.expiresAt).getTime() > Date.now() || reservationKeepsQuoteUsable))
  const quotedPricing = needsCheckoutQuote && quoteReady ? checkoutQuote?.pricing : null
  const displaySubtotal = Number(quotedPricing?.subtotal ?? (isBuyNow ? 0 : subtotal))
  const displayTotal = Number(quotedPricing?.total ?? (isBuyNow ? 0 : total))
  const displayDeliveryCharge = Number(quotedPricing?.deliveryCharges ?? 0)
  const displayCodCharge = Number(quotedPricing?.codCharges ?? 0)
  const calculatedSavings = useMemo(() => {
    if (!isBuyNow && typeof cartState?.totalSavings === 'number' && cartState.totalSavings > 0) return cartState.totalSavings
    const catalogSavings = checkoutItems.reduce((sum, item) => {
      const mrp = Number(item.mrp || 0)
      const price = Number(item.price || 0)
      return sum + (mrp > price ? (mrp - price) * item.quantity : 0)
    }, 0)
    return catalogSavings
  }, [checkoutItems, isBuyNow, cartState?.totalSavings])

  useEffect(() => {
    if (!needsCheckoutQuote || !checkoutQuote?.quoteId || quoteFingerprint !== quoteRequestFingerprint || reservationKeepsQuoteUsable) return undefined
    const delay = new Date(checkoutQuote.expiresAt).getTime() - Date.now()
    if (!Number.isFinite(delay)) return undefined
    const timer = window.setTimeout(() => {
      setCheckoutQuote(null)
      setQuoteFingerprint('')
      setQuoteRefreshNonce(value => value + 1)
    }, Math.max(0, delay) + 25)
    return () => window.clearTimeout(timer)
  }, [checkoutQuote, needsCheckoutQuote, quoteFingerprint, quoteRequestFingerprint, reservationKeepsQuoteUsable])

  useEffect(() => {
    if (!needsCheckoutQuote || !activeReservation?.expiresAt) return undefined
    const delay = new Date(activeReservation.expiresAt).getTime() - Date.now()
    if (!Number.isFinite(delay)) return undefined
    const reservedQuoteId = activeReservation.quoteId
    const timer = window.setTimeout(() => {
      setActiveReservation(current => current?.quoteId === reservedQuoteId ? null : current)
      if (checkoutAttempt.current?.quoteId === reservedQuoteId) checkoutAttempt.current = null
      if (checkoutQuote?.quoteId === reservedQuoteId) {
        setCheckoutQuote(null)
        setQuoteFingerprint('')
        setQuoteRefreshNonce(value => value + 1)
      }
    }, Math.max(0, delay) + 25)
    return () => window.clearTimeout(timer)
  }, [activeReservation, checkoutQuote, needsCheckoutQuote])

  useEffect(() => {
    if (!needsCheckoutQuote || !cartPaymentReady
      || !hasSession || !items.length || hasMissingIdentifiers || !directShippingAddress.firstName
      || !/^[6-9]\d{9}$/.test(directShippingAddress.phoneNumber)
      || !directShippingAddress.addressLine1 || !directShippingAddress.city || !directShippingAddress.state
      || !/^\d{6}$/.test(directShippingAddress.pincode)) {
      setCheckoutQuote(null)
      setQuoteFingerprint('')
      setQuotePending(false)
      setQuoteError('')
      return undefined
    }
    let active = true
    setCheckoutQuote(null)
    setQuoteFingerprint('')
    setQuotePending(true)
    const timer = window.setTimeout(async () => {
      setQuoteError('')
      try {
        const response = await customerApi.createCheckoutQuote({
          items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
          shippingAddress: directShippingAddress,
          ...(!isBuyNow || directPaymentOptionsReady ? { paymentType: paymentMethod } : {}),
          ...((!isBuyNow || directPaymentOptionsReady) && paymentMethod === 'PARTIAL' && minimumAdvance != null ? { advancePercentage: minimumAdvance } : {}),
          checkoutMode,
        })
        if (!active) return
        const data = response?.data ?? response
        if (!data?.quoteId || !Array.isArray(data?.allowedPaymentTypes) || !data?.pricing) {
          throw new Error('The checkout service returned an incomplete price quote. Please retry.')
        }
        setCheckoutQuote(data)
        setQuoteFingerprint(quoteRequestFingerprint)
        const options = Array.isArray(data?.allowedPaymentTypes) ? data.allowedPaymentTypes : []
        if (isBuyNow) {
          setPaymentOptions(options)
          setPaymentOptionsSelectionKey(directSelectionKey)
          setMinimumAdvance(data?.minimumPartialPaymentPercentage ?? data?.advancePercentage ?? null)
        }
        if (isBuyNow && options.length) {
          setPaymentMethod(current => !directPaymentOptionsReady
            ? (data.paymentType || options[0])
            : (options.includes(current) ? current : options[0]))
        }
        if (!options.length) setQuoteError('No payment method is available for this product pack.')
      } catch (requestError) {
        if (active) {
          setCheckoutQuote(null)
          setQuoteError(requestError?.message || 'We could not calculate this direct purchase. Please retry.')
        }
      } finally {
        if (active) setQuotePending(false)
      }
    }, 350)
    return () => { active = false; window.clearTimeout(timer) }
  }, [cartPaymentReady, checkoutMode, directPaymentOptionsReady, directSelectionKey, directShippingAddress, hasMissingIdentifiers, hasSession, isBuyNow, items, minimumAdvance, needsCheckoutQuote, paymentMethod, quoteRefreshNonce, quoteRequestFingerprint])


  useEffect(() => {
    if (!hasSession) return
    let active = true
    customerApi
      .getCurrentCustomer()
      .then((response) => {
        if (!active) return
        const customer = getCustomerFromResponse(response)
        const isProfileComplete = customer?.isProfileComplete === true
        const customerAddresses = Array.isArray(customer?.addresses) ? customer.addresses : []
        const defaultSavedAddress = customerAddresses.find((item) => item?.isDefault) || customer?.defaultAddress || {}
        const defaultSavedAddressId = defaultSavedAddress?._id || defaultSavedAddress?.id || ''
        setSavedAddresses(customerAddresses)
        setSelectedSavedAddressId(String(defaultSavedAddressId))
        setProfileStatus(isProfileComplete === true ? 'complete' : isProfileComplete === false ? 'incomplete' : 'error')
        setAddress((current) => ({
          ...current,
          firstName: defaultSavedAddress.firstName || customer?.firstName || '',
          lastName: defaultSavedAddress.lastName ?? customer?.lastName ?? '',
          phone: cleanPhone(defaultSavedAddress?.phone || customer?.phone),
          email: customer?.email || '',
          address1: defaultSavedAddress?.address1 || defaultSavedAddress?.street || '',
          address2: defaultSavedAddress?.address2 || '',
          villageArea: defaultSavedAddress?.villageArea || '',
          city: defaultSavedAddress?.city || '',
          state: defaultSavedAddress?.state || '',
          pincode: defaultSavedAddress?.pincode || '',
          country: defaultSavedAddress?.country || 'India',
        }))
      })
      .catch((requestError) => {
        if (active) {
          setProfileStatus('error')
          setError(requestError.message || 'Could not load customer details.')
        }
      })
    return () => {
      active = false
    }
  }, [hasSession])

  function update(field, value) {
    if (field !== 'email') {
      setSelectedSavedAddressId('')
    }
    setAddress((current) => ({ ...current, [field]: value }))
  }

  function selectSavedAddress(addressId) {
    setSelectedSavedAddressId(addressId)
    const selected = savedAddresses.find((item) => String(item?._id || item?.id || '') === addressId)
    if (!selected) return
    setAddress((current) => ({
      ...current,
      firstName: selected.firstName || current.firstName,
      lastName: selected.lastName ?? current.lastName,
      phone: cleanPhone(selected.phone || current.phone),
      address1: selected.address1 || selected.street || '',
      address2: selected.address2 || '',
      villageArea: selected.villageArea || '',
      city: selected.city || '',
      state: selected.state || '',
      pincode: selected.pincode || '',
      country: selected.country || 'India',
    }))
  }


  async function submit(event) {
    event.preventDefault()
    if (fastrrRequest.current) return
    setError('')
    if (!isBuyNow && guestMigrationPending) {
      setError('Your guest cart is still syncing. Return to the cart and retry the sync before continuing.')
      return
    }
    if (!hasSession) {
      setError('Please sign in with your mobile number before placing your order.')
      return
    }
    if (profileStatus !== 'complete') {
      setError(profileStatus === 'incomplete'
        ? 'Complete your name and default delivery address in your customer account before placing an order.'
        : 'We could not verify your customer profile. Reload checkout or open your account and try again.')
      return
    }
    if (!checkoutItems.length) {
      setError(isBuyNow ? 'The selected product pack is no longer available. Return to the product page and select it again.' : 'Your cart is empty. Add a product before checkout.')
      return
    }
    if (needsCheckoutQuote && (!quoteReady || quotePending)) {
      setError(quoteError || 'Please wait while we confirm the current price and delivery for this product.')
      return
    }
    if (!address.firstName.trim()) {
      setError('Enter the delivery recipient’s first name.')
      return
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone(address.phone))) {
      setError('Enter a valid 10-digit Indian mobile number beginning with 6, 7, 8, or 9.')
      return
    }
    if (
      !address.address1.trim() ||
      !address.city.trim() ||
      !address.state.trim() ||
      !/^\d{6}$/.test(address.pincode.trim())
    ) {
      setError('Enter the full delivery address, city, state, and a 6-digit PIN code.')
      return
    }
    if (hasMissingIdentifiers) {
      setError('The selected product pack is missing the product or pack ID required to place an order.')
      return
    }
    if (cartHasUnavailableItems) {
      setError(isBuyNow ? 'This product pack is currently out of stock. Return to the product page and choose another pack.' : 'One or more items in your cart are currently out of stock. Please remove them before placing your order.')
      return
    }

    const customer = {
      firstName: address.firstName.trim(),
      lastName: address.lastName.trim(),
      email: address.email.trim(),
      phone: cleanPhone(address.phone),
    }
    const shippingAddress = {
      firstName: customer.firstName,
      lastName: customer.lastName,
      phoneNumber: customer.phone,
      addressLine1: address.address1.trim(),
      addressLine2: address.address2.trim(),
      villageArea: address.villageArea.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: address.pincode.trim(),
      country: address.country === 'India' ? 'IN' : address.country,
    }
    if (!effectivePaymentOptions?.includes(paymentMethod)) {
      setError('The selected payment method is unavailable for this order.')
      return
    }
    const checkout = checkoutOrderPayload({ items, shippingAddress, note: note.trim(),
      paymentType: paymentMethod, checkoutMode, quoteId: needsCheckoutQuote ? checkoutQuote.quoteId : undefined })
    if (paymentMethod === 'PARTIAL' && minimumAdvance != null) checkout.advancePercentage = minimumAdvance
    const fingerprint = JSON.stringify(checkout)
    const contextFingerprint = JSON.stringify({ ...checkout, quoteId: undefined })
    const reusableProviderAttempt = paymentMethod !== 'COD'
      && checkoutAttempt.current?.contextFingerprint === contextFingerprint
    if (!reusableProviderAttempt && checkoutAttempt.current?.fingerprint !== fingerprint) {
      checkoutAttempt.current = { fingerprint, contextFingerprint, key: crypto.randomUUID(), payment: null, reservationExpiresAt: null, quoteId: checkout.quoteId }
    }
    const attempt = checkoutAttempt.current
    checkout.idempotencyKey = attempt.key
    if (fastrrEnabled) {
      const originalSession = getCustomerSession()
      const customerId = originalSession?.customer?._id || originalSession?.customer?.id
      const request = new AbortController()
      fastrrRequest.current = request
      setSubmitting(true)
      setFastrrNotice('')
      try {
        let quoteId = checkout.quoteId
        if (!quoteId) {
          const quote = await customerApi.createCheckoutQuote({
            checkoutMode: checkout.checkoutMode,
            items: checkout.items,
            shippingAddress: checkout.shippingAddress,
            paymentType: checkout.paymentType,
            advancePercentage: checkout.advancePercentage,
          })
          quoteId = quote?.data?.quoteId
          if (!quoteId) throw new Error('Checkout quote missing')
        }
        if (fastrrRequest.current !== request) return
        const response = await customerApi.createFastrrSession(quoteId)
        if (fastrrRequest.current !== request) return
        const session = getCustomerSession()
        const sameCustomer = customerId && customerId === (session?.customer?._id || session?.customer?.id)
        if (!session?.token || (session.token !== originalSession?.token && !sameCustomer)) {
          throw new Error('Customer session changed')
        }
        const token = response?.data?.token
        if (typeof token === 'string' && token.trim()) {
          const result = await openFastrrCheckout(token, request.signal)
          if (result === 'returned' && fastrrRequest.current === request) {
            setFastrrNotice('Checkout closed. Your order has not been verified here. If you paid, check the payment status before retrying.')
          }
          return
        }
        const origin = new URL(fastrrCheckoutOrigin)
        const url = new URL(response?.data?.checkoutUrl)
        if (origin.protocol !== 'https:' || origin.href !== `${origin.origin}/`
          || url.protocol !== 'https:' || url.origin !== origin.origin || url.username || url.password) {
          throw new Error('Invalid checkout URL')
        }
        window.location.assign(url.href)
      } catch {
        if (fastrrRequest.current === request) setError('Could not open Fastrr checkout. Please try again.')
      } finally {
        if (fastrrRequest.current === request) {
          fastrrRequest.current = null
          setSubmitting(false)
        }
      }
      return
    }
    setSubmitting(true)
    try {
      if (paymentMethod !== 'COD' && !attempt.payment) {
        const razorpayOrder = await customerApi.createRazorpayOrder(checkout)
        const data = razorpayOrder?.data || razorpayOrder
        if (data.paymentAlreadyConfirmed) {
          setActiveReservation(null)
          if (isBuyNow) clearPendingBuyNow()
          if (!isBuyNow) await refresh()
          navigate(`/orders/${encodeURIComponent(data.orderNumber)}`)
          return
        }
        if (data.code === 'PAYMENT_INITIALIZATION_PENDING') {
          throw new Error('Payment is being prepared. Please retry in a moment.')
        }
        if (data.reservationExpiresAt) {
          attempt.reservationExpiresAt = data.reservationExpiresAt
          attempt.quoteId = checkout.quoteId
          attempt.fingerprint = fingerprint
          attempt.contextFingerprint = contextFingerprint
          setActiveReservation({ quoteId: checkout.quoteId, expiresAt: data.reservationExpiresAt, fingerprint: quoteRequestFingerprint })
        }
        const key = data?.keyId || data?.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID
        if (!data?.razorpayOrderId || !key)
          throw new Error(
            'The API response is missing the Razorpay order ID or public key. COD remains available; verify the Razorpay response contract before enabling online payment.',
          )
        if (!await loadRazorpay()) throw new Error('Could not load Razorpay. Please retry.')
        const paymentResult = await new Promise((resolve, reject) => {
          const checkout = new window.Razorpay({
            key,
            amount: Number(data.amount),
            currency: data.currency || 'INR',
            order_id: data.razorpayOrderId,
            name: 'Krishi Bhandar',
            description: 'Customer order',
            prefill: {
              name: `${customer.firstName} ${customer.lastName}`,
              email: customer.email,
              contact: customer.phone,
            },
            handler: resolve,
            modal: { ondismiss: () => reject(new Error('Payment was cancelled.')) },
          })
          checkout.on('payment.failed', (failure) =>
            reject(new Error(failure?.error?.description || 'Payment failed.')),
          )
          checkout.open()
        })
        attempt.payment = {
          razorpayOrderId: paymentResult.razorpay_order_id || data.razorpayOrderId,
          razorpayPaymentId: paymentResult.razorpay_payment_id,
          razorpaySignature: paymentResult.razorpay_signature,
        }
      }
      const response = await customerApi.createOrder(attempt.payment || checkout)
      const order = getOrderFromResponse(response)
      if (!order) throw new Error(response?.message || 'Order confirmation is still pending. Please retry.')
      if (!isBuyNow) await refresh()
      if (isBuyNow) clearPendingBuyNow()
      checkoutAttempt.current = null
      setActiveReservation(null)
      navigate(`/orders/${encodeURIComponent(order.orderNumber || order.name || response?.orderNumber || order._id || '')}`, {
        state: { order },
      })
    } catch (requestError) {
      if (requestError?.code === 'RESERVATION_EXPIRED' || String(requestError?.code || '').startsWith('QUOTE_')) {
        checkoutAttempt.current = null
        setActiveReservation(null)
        setQuoteRefreshNonce(value => value + 1)
      }
      setError(requestError.message || 'Could not place your order.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="section-shell py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/"
          onClick={() => { if (isBuyNow) clearPendingBuyNow() }}
          className="mb-6 inline-flex items-center gap-2 text-sm text-[#31583d] transition-colors hover:text-[var(--color-brand-ink)]"
        >
          <ArrowLeft size={16} /> Continue shopping
        </Link>
        <h1 className="mb-8 text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-bold text-[var(--color-brand-ink)]">Checkout</h1>

        {isBuyNow && !checkoutItems.length && (
          <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            This Buy Now selection is missing or expired. Return to the product page and select a pack again.
          </p>
        )}

        {!isBuyNow && guestMigrationPending && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
            <p className="font-semibold">Cart sync is required before checkout.</p>
            <p className="mt-1">{guestMigrationError || 'Your guest items are preserved. Return to the cart and retry syncing.'}</p>
            <Link to="/" className="mt-2 inline-flex font-semibold underline">Return to the storefront to resolve cart sync</Link>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
          {/* Left Column: Delivery Form & Payment Selection */}
          <form onSubmit={submit} className="min-w-0 space-y-6">
            {!hasSession && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                    <User size={16} />
                  </div>
                  <div>
                    <p className="font-bold text-amber-950 text-sm">Have a registered mobile number?</p>
                    <p className="text-amber-800 mt-0.5">
                      Sign in to auto-fill saved addresses.
                    </p>
                  </div>
                </div>
                <Link
                  to="/login"
                  state={{ from: { pathname: location.pathname, search: location.search, state: location.state } }}
                  style={{ color: '#ffffff' }}
                  className="shrink-0 self-start sm:self-auto rounded-xl bg-[var(--color-btn-dark)] px-4 py-2 font-bold !text-white transition-colors hover:bg-[var(--color-btn-primary-hover)] hover:!text-white"
                >
                  Sign in
                </Link>
              </div>
            )}

            <section className="rounded-2xl border border-[#e7e9df] bg-white p-5 sm:p-7 shadow-sm">
              <h2 className="mb-5 flex items-center gap-2 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
                <MapPin size={20} /> Delivery details
              </h2>
              {savedAddresses.length > 0 && (
                <div className="mb-5 grid gap-1.5">
                  <label htmlFor="checkout-saved-address" className="text-sm font-medium text-[#35473b]">
                    Deliver to a saved address
                  </label>
                  <select
                    id="checkout-saved-address"
                    value={selectedSavedAddressId}
                    onChange={(event) => selectSavedAddress(event.target.value)}
                    className="w-full rounded-lg border border-[#d8ded4] bg-white px-3 py-2.5 text-base sm:text-sm text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:outline-none"
                  >
                    <option value="">Enter a different address for this order</option>
                    {savedAddresses.map((savedAddress, index) => {
                      const id = String(savedAddress?._id || savedAddress?.id || '')
                      const parts = [savedAddress.name, savedAddress.address1 || savedAddress.street, savedAddress.city, savedAddress.state, savedAddress.pincode].filter(Boolean)
                      return id ? (
                        <option key={id} value={id}>
                          {parts.join(', ') || `Saved address ${index + 1}`}{savedAddress.isDefault ? ' (Default)' : ''}
                        </option>
                      ) : null
                    })}
                  </select>
                  <p className="text-xs text-[#4b5c56]">
                    This selection applies to this order only. It will not change your saved addresses or default address.
                  </p>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ['firstName', 'First name'],
                  ['lastName', 'Last name (optional)'],
                  ['phone', 'Indian mobile number'],
                  ['email', 'Email (optional)'],
                  ['address1', 'Address line 1'],
                  ['address2', 'Address line 2 (optional)'],
                  ['villageArea', 'Village or area (optional)'],
                  ['city', 'City'],
                  ['state', 'State'],
                  ['pincode', 'PIN code'],
                ].map(([key, label]) => (
                  <label key={key} className="grid gap-1 text-sm font-medium text-[#35473b]">
                    {label}
                    <input
                      className="rounded-lg border border-[#d8ded4] px-3 py-2.5 text-base sm:text-sm text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:outline-none"
                      required={!['email', 'address2', 'lastName', 'villageArea'].includes(key)}
                      type={key === 'email' ? 'email' : 'text'}
                      inputMode={key === 'phone' || key === 'pincode' ? 'numeric' : undefined}
                      maxLength={{ phone: 10, pincode: 6, firstName: 80, lastName: 80, email: 254, address1: 255, address2: 255, villageArea: 120, city: 120, state: 120 }[key]}
                      value={address[key]}
                      onChange={(e) =>
                        update(
                          key,
                          key === 'phone' || key === 'pincode'
                            ? e.target.value.replace(/\D/g, '').slice(0, key === 'phone' ? 10 : 6)
                            : e.target.value,
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#e7e9df] bg-white p-5 sm:p-7 shadow-sm">
              <h2 className="mb-4 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Payment method</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['COD', 'Cash on Delivery (Pay upon arrival)'],
                  ['PREPAID', 'Pay online with Razorpay (UPI, Cards)'],
                  ['PARTIAL', `Pay ${minimumAdvance ?? 10}% now, balance on delivery`],
                ].filter(([value]) => effectivePaymentOptions?.includes(value)).map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-medium transition-colors ${
                      paymentMethod === value
                        ? 'border-[var(--color-brand-ink)] bg-[#f7f9f5] text-[var(--color-brand-ink)]'
                        : 'border-[#d8ded4] bg-white text-[#35473b]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={value}
                      checked={paymentMethod === value}
                      onChange={() => setPaymentMethod(value)}
                      className="accent-[var(--color-brand-ink)]"
                    />
                    {label}
                  </label>
                ))}
              </div>
              {needsCheckoutQuote && quotePending && <p className="mt-3 text-sm text-[#4b5c56]" role="status">Confirming current product price, delivery and payment options…</p>}
              {needsCheckoutQuote && quoteError && <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-red-700" role="alert">
                <span>{quoteError}</span>
                <button type="button" className="font-semibold underline" onClick={() => setQuoteRefreshNonce(value => value + 1)}>Retry quote</button>
              </div>}
              {effectivePaymentOptions?.length === 0 && <p className="text-sm text-[#35473b]">Payment options are unavailable for this order.</p>}

              <label className="mt-4 grid gap-1 text-sm font-medium text-[#35473b]">
                Delivery note (optional)
                <textarea
                  className="rounded-lg border border-[#d8ded4] px-3 py-2.5 text-sm focus:border-[var(--color-brand-ink)] focus:outline-none"
                  rows="2"
                  maxLength={500}
                  placeholder="e.g. Leave package near the farm gate or call before delivery"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </section>

            {hasMissingIdentifiers && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="alert">
                {isBuyNow ? 'The selected product pack is missing its product or pack ID. Return to the product page and select it again.' : 'One or more items in your cart are missing a product or pack ID. Return to the catalog to select a valid pack size.'}
              </p>
            )}
            {profileStatus === 'incomplete' && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
                Complete your first and last name and save a complete default delivery address before placing an order.{' '}
                <Link className="font-semibold underline" to="/account" state={{ from: { pathname: location.pathname, search: location.search, state: location.state } }}>Open your account</Link>
              </div>
            )}
            {(error || (!isBuyNow && cartError)) && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                {error || (!isBuyNow ? cartError : '')}
              </p>
            )}

            {cartHasUnavailableItems && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                ⚠️ {isBuyNow ? 'This product pack is currently out of stock. Return to the product page and select another pack.' : 'Some items in your order are currently out of stock. Please remove them before placing your order.'}
              </div>
            )}

            {fastrrNotice && <p role="status" className="text-sm text-[#31583d]">{fastrrNotice}</p>}
            <Button
              type="submit"
              disabled={submitting || (!isBuyNow && cartLoading) || (!isBuyNow && guestMigrationPending) || profileStatus !== 'complete' || !checkoutItems.length || hasMissingIdentifiers || cartHasUnavailableItems || (needsCheckoutQuote && (!quoteReady || quotePending))}
              className="w-full justify-center py-3.5 text-base font-bold"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="animate-spin" size={18} /> {fastrrEnabled ? 'Opening checkout…' : 'Processing order…'}
                </>
              ) : (
                <>
                  {fastrrEnabled ? 'Continue to Fastrr checkout' : `${isBuyNow ? 'Buy now' : 'Place order'} ${paymentMethod === 'COD' ? '(Cash on Delivery)' : 'now'}`} <CheckCircle2 size={18} />
                </>
              )}
            </Button>
          </form>

          {/* Right Column: Order Summary */}
          <aside className="min-w-0 h-fit space-y-5 rounded-2xl border border-[#e7e9df] bg-white p-5 sm:p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
              <ShoppingBag size={20} /> Order & Payment Summary
            </h2>

            {/* Cart Items List */}
            <div className="max-h-72 space-y-3 overflow-y-auto divide-y divide-[#f0f2eb] pr-1">
              {checkoutItems.map((item) => (
                <div key={`${item.id}-${item.size}`} className="flex justify-between gap-3 pt-3 first:pt-0 text-sm">
                  <ProductImage image={item.imageVariants?.[0]} fallback={item.image} usage="thumbnail"
                    alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg border border-[#e7e9df] object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--color-brand-ink)] truncate">{item.name}</p>
                    <p className="text-xs text-[#4b5c56]">
                      Pack: {item.size} × {item.quantity}
                    </p>
                    {item.inStock === false && (
                      <span className="inline-block rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600 border border-red-200 uppercase tracking-wide mt-1">
                        Out of stock
                      </span>
                    )}
                  </div>
                  <b className="shrink-0 text-[var(--color-brand-ink)]">{item.inStock === false ? 'Unavailable' : isBuyNow && quotePending ? 'Updating…' : formatPrice(isBuyNow ? checkoutQuote?.items?.find((line) => String(line.productId) === String(item.apiId) && String(line.variantId) === String(item.variantId))?.lineTotal ?? item.lineTotal : item.lineTotal ?? item.price * item.quantity)}</b>
                </div>
              ))}
            </div>


            {/* Price & Payment Breakdown */}
            <div className="space-y-2 border-t border-[#f0f2eb] pt-4 text-sm">
              <div className="flex justify-between text-[#4b5c56]">
                <span>Items Subtotal</span>
                <span className="font-medium text-[var(--color-brand-ink)]">{cartHasUnavailableItems ? 'Unavailable' : quotePending && isBuyNow ? 'Confirming…' : formatPrice(displaySubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#4b5c56]">
                <span>Shipping &amp; Delivery</span>
                <span className={`font-semibold ${displayDeliveryCharge === 0 ? 'text-emerald-700' : 'text-[var(--color-brand-ink)]'}`}>{needsCheckoutQuote && !quoteReady ? 'Awaiting quote' : displayDeliveryCharge === 0 ? 'Free' : formatPrice(displayDeliveryCharge)}</span>
              </div>
              {displayCodCharge > 0 && paymentMethod === 'COD' && (
                <div className="flex justify-between text-[#4b5c56]">
                  <span>Cash on Delivery fee</span>
                  <span className="font-medium text-[var(--color-brand-ink)]">{formatPrice(displayCodCharge)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#f0f2eb] pt-3 text-base font-bold text-[var(--color-brand-ink)]">
                <span>Total Amount</span>
                <span className="text-xl font-extrabold text-[#1d422f]">{cartHasUnavailableItems ? 'Unavailable' : needsCheckoutQuote && !quoteReady ? 'Awaiting quote' : formatPrice(displayTotal)}</span>
              </div>
              {!cartHasUnavailableItems && calculatedSavings > 0 && (
                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#edf7ee] px-3.5 py-2.5 border border-[#cbe4cf] text-xs">
                  <span className="font-bold text-[#1e542d]">
                    Total Savings
                  </span>
                  <span className="text-sm font-extrabold text-[#1e542d]">
                    You saved {formatPrice(calculatedSavings)}
                  </span>
                </div>
              )}
              <p className="text-right text-xs text-[#4b5c56]">
                Payment method:{' '}
                <b className="text-[var(--color-brand-ink)]">
                  {paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment'}
                </b>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
