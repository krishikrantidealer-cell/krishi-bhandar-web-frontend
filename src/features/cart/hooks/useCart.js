import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { customerApi } from '../../../lib/customerApi'
import { getCartFromResponse } from '../../../lib/customerAdapters'
import { getCustomerSession } from '../../../lib/customerSession'
import { storefrontApi } from '../../../lib/storefrontApi'
import { guestCartImageNeedsRefresh, refreshedGuestCartImage } from '../guestCartImages'

const GUEST_CART_STORAGE_KEY = 'krishi_bhandar_guest_cart'
const GUEST_MIGRATION_KEY = 'krishi_bhandar_guest_cart_migration'

function getVariantKey(item = {}) {
  return String(item.variantId || item.variantSku || item.apiVariantKey || item.size || 'default')
}

function sameCartLine(item, id, variantKey, size) {
  if (String(item.id) !== String(id)) return false
  return variantKey ? getVariantKey(item) === String(variantKey) : item.size === size
}

function loadGuestCart() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveGuestCart(items) {
  if (typeof window === 'undefined') return false
  try {
    if (!items || items.length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY)
    } else {
      window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items))
    }
    return true
  } catch (err) {
    console.warn('Could not save guest cart to localStorage:', err)
    return false
  }
}

function getGuestMigrationKey() {
  if (typeof window === 'undefined') return ''
  try {
    let key = window.localStorage.getItem(GUEST_MIGRATION_KEY)
    if (!key) {
      key = window.crypto?.randomUUID?.()
      if (!key) throw new Error('Secure UUID generation is unavailable in this browser.')
      window.localStorage.setItem(GUEST_MIGRATION_KEY, key)
    }
    return key
  } catch (error) {
    throw new Error(error.message || 'Could not safely prepare cart synchronization.')
  }
}

function clearGuestMigrationKey() {
  try { window.localStorage.removeItem(GUEST_MIGRATION_KEY) } catch { /* local storage may be unavailable */ }
}

function hasGuestMigrationKey() {
  try { return Boolean(window.localStorage.getItem(GUEST_MIGRATION_KEY)) && loadGuestCart().length > 0 } catch { return false }
}

function sanitizeErrorMessage(msg, fallback = 'Could not update your cart.') {
  if (!msg) return fallback
  if (msg.includes('ProductRaw') || msg.includes('Schema') || msg.includes('Mongoose') || msg.includes('500')) {
    return 'Could not sync with your online account. Your items are safely saved on this device.'
  }
  return msg
}

function cartOwner() {
  const session = getCustomerSession()
  return session?.token ? String(session.customer?._id || session.customer?.id || session.token) : ''
}

export default function useCart(onAdd, products = []) {
  const [storedCart, setCart] = useState(() => {
    const token = getCustomerSession()?.token
    if (!token) return loadGuestCart()
    return []
  })
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [serverTotal, setServerTotal] = useState(null)
  const [serverSubtotal, setServerSubtotal] = useState(null)
  const [guestMigrationPending, setGuestMigrationPending] = useState(false)
  const [guestMigrationCanEdit, setGuestMigrationCanEdit] = useState(false)
  const [guestMigrationError, setGuestMigrationError] = useState('')
  const migrationInFlight = useRef(false)
  const mutationInFlight = useRef(false)
  const pendingSingleAddKeys = useRef(new Map())
  const productsRef = useRef(products)
  productsRef.current = products
  const [owner, setOwner] = useState(cartOwner)
  const previousOwner = useRef(owner)
  const isRemote = Boolean(owner)
  const cart = owner === previousOwner.current ? storedCart : []
  const ownerMatches = owner === previousOwner.current

  useEffect(() => {
    const handleSession = () => setOwner(cartOwner())
    window.addEventListener('krishi:customer-session', handleSession)
    window.addEventListener('storage', handleSession)
    return () => {
      window.removeEventListener('krishi:customer-session', handleSession)
      window.removeEventListener('storage', handleSession)
    }
  }, [])

  const count = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])
  const guestSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart])
  const subtotal = ownerMatches ? serverSubtotal ?? guestSubtotal : 0
  const total = ownerMatches ? serverTotal ?? Math.max(0, subtotal - discountAmount) : 0
  const totalSavings = useMemo(() => {
    const catalogSavings = cart.reduce((sum, item) => {
      if (item.inStock === false) return sum
      const mrp = Number(item.mrp || 0)
      const price = Number(item.price || 0)
      return sum + (mrp > price ? (mrp - price) * item.quantity : 0)
    }, 0)
    return catalogSavings + (Number(discountAmount) || 0)
  }, [cart, discountAmount])

  const refresh = useCallback(async () => {
    if (!owner) {
      setCart(loadGuestCart())
      return
    }
    setLoading(true)
    setError('')
    try {
      const next = getCartFromResponse(await customerApi.getCart(), productsRef.current)
      if (cartOwner() !== owner) return
      setCart(next.items)
      setCouponCode(next.couponCode)
      setDiscountAmount(next.discountAmount)
      setServerTotal(next.total)
      setServerSubtotal(next.subtotal)
    } catch (requestError) {
      setError(sanitizeErrorMessage(requestError.message, 'Could not load your saved cart.'))
    } finally {
      setLoading(false)
    }
  }, [owner])

  const migrateGuestItems = useCallback(async (guestItems) => {
    if (!getCustomerSession()?.token || migrationInFlight.current) return false
    if (!guestItems.length) return true
    const startingOwner = cartOwner()
    migrationInFlight.current = true
    setGuestMigrationPending(true)
    setGuestMigrationError('')
    setCouponCode('')
    setDiscountAmount(0)
    setLoading(true)
    try {
      const items = guestItems.map((item) => {
        const productId = item.apiId || item.productId
        const variantId = item.variantId || ''
        const variantSku = item.variantSku || item.sku || ''
        if (!productId || (!variantId && !variantSku) || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
          throw new Error('A saved guest cart item is missing its catalog or pack identifier. Your guest cart is preserved; contact support or retry after refreshing the catalog.')
        }
        return { productId, ...(variantId ? { variantId } : {}), ...(variantSku ? { variantSku } : {}), quantity: Number(item.quantity) }
      })
      const migrationKey = getGuestMigrationKey()
      const response = await customerApi.migrateGuestCart(items, migrationKey)
      if (cartOwner() !== startingOwner) return false
      const next = getCartFromResponse(response, productsRef.current)
      if (!saveGuestCart([])) {
        throw new Error('The server merged your cart, but this device could not clear its saved guest copy. Your retry is safe; retry synchronization to reconcile it.')
      }
      clearGuestMigrationKey()
      setCart(next.items)
      setCouponCode(next.couponCode)
      setDiscountAmount(next.discountAmount)
      setServerTotal(next.total)
      setServerSubtotal(next.subtotal)
      setGuestMigrationPending(false)
      setGuestMigrationCanEdit(false)
      return true
    } catch (requestError) {
      if (cartOwner() !== startingOwner) return false
      setCart(guestItems)
      setCouponCode('')
      setDiscountAmount(0)
      setServerTotal(null)
      setGuestMigrationError(sanitizeErrorMessage(requestError.message, 'Guest cart could not be merged. Your items remain saved on this device.'))
      setError('Guest cart sync is pending. Retry the sync before checking out.')
      setGuestMigrationPending(true)
      setGuestMigrationCanEdit(requestError.code === 'GUEST_CART_MIGRATION_REJECTED')
      return false
    } finally {
      migrationInFlight.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (previousOwner.current !== owner) {
      previousOwner.current = owner
      pendingSingleAddKeys.current.clear()
      setCart([])
      setCouponCode('')
      setDiscountAmount(0)
      setServerSubtotal(null)
      setLoading(false)
      setServerTotal(null)
    }
    if (!owner) {
      setCart(loadGuestCart())
      setCouponCode('')
      setDiscountAmount(0)
      setServerTotal(null)
      setServerSubtotal(null)
      const retryRequired = hasGuestMigrationKey()
      setGuestMigrationPending(retryRequired)
      setGuestMigrationCanEdit(false)
      setGuestMigrationError(retryRequired ? 'Sign in again to safely retry syncing your guest cart. Your items remain saved on this device.' : '')
      return
    }

    let active = true
    const guestItems = loadGuestCart()

    async function loadAndMigrate() {
      setLoading(true)
      setError('')
      try {
        if (guestItems.length > 0) {
          await migrateGuestItems(guestItems)
          if (!active) return
          return
        }

        const remoteRes = await customerApi.getCart()
        const next = getCartFromResponse(remoteRes, productsRef.current)
        if (!active) return

        if (next.items.length > 0 || guestItems.length === 0) {
          setCart(next.items)
          setCouponCode(next.couponCode)
          setDiscountAmount(next.discountAmount)
          setServerTotal(next.total)
          setServerSubtotal(next.subtotal)
        } else if (guestItems.length > 0) {
          setCart(guestItems)
        }
      } catch (requestError) {
        if (!active) return
        if (guestItems.length > 0) {
          setCart(guestItems)
        }
        setError(sanitizeErrorMessage(requestError.message, 'Could not load your saved cart.'))
      } finally {
        if (active && guestItems.length === 0) setLoading(false)
      }
    }

    loadAndMigrate()
    return () => { active = false }
  }, [owner, migrateGuestItems])

  // Refresh saved cart details when the public catalog changes.
  useEffect(() => {
    if (getCustomerSession()?.token || !products || products.length === 0) return
    setCart((current) => {
      if (!current || current.length === 0) return current
      let changed = false
      const updated = current.map((item) => {
        const product = products.find((p) => p.apiId === item.apiId || p.id === item.id)
        if (!product) return item
        const withImage = guestCartImageNeedsRefresh(product) ? item : refreshedGuestCartImage(item, product)
        const variants = Object.values(product.variants || {})
        const variant = item.variantId
          ? variants.find((v) => String(v.id) === String(item.variantId))
          : item.variantSku
            ? variants.find((v) => v.sku === item.variantSku)
            : variants.find((v) => v.label === item.size)
        const hasVariantIdentifier = Boolean(item.variantId || item.variantSku)
        const livePrice = variant?.price !== undefined
          ? Number(variant.price)
          : (hasVariantIdentifier ? item.price : (product.price !== undefined ? Number(product.price) : item.price))
        const liveMrp = variant?.mrp !== undefined
          ? Number(variant.mrp)
          : (hasVariantIdentifier ? 0 : (product.mrp !== undefined ? Number(product.mrp) : (item.mrp || 0)))
        const variantStock = variant ? Number(variant.stock) : 0
        const hasKnownVariantStock = Boolean(variant && Number.isInteger(variantStock) && variantStock >= 0)
        const inStock = hasKnownVariantStock && variantStock > 0
        const availableStock = hasKnownVariantStock ? variantStock : 0

        if (item.price !== livePrice || item.inStock !== inStock || item.availableStock !== availableStock || item.mrp !== liveMrp) {
          changed = true
          return {
            ...withImage,
            price: livePrice,
            mrp: liveMrp,
            inStock,
            availableStock,
          }
        }
        if (withImage !== item) changed = true
        return withImage
      })
      if (changed && !getCustomerSession()?.token) {
        saveGuestCart(updated)
      }
      return changed ? updated : current
    })
  }, [products])

  useEffect(() => {
    if (owner) return
    const pending = [...new Set(loadGuestCart().filter(item => guestCartImageNeedsRefresh(item))
      .map(item => item.apiId || item.id).filter(Boolean))]
    if (!pending.length) return
    let active = true
    async function refresh() {
      for (let index = 0; active && index < pending.length; index += 5) {
        const fresh = new Map()
        await Promise.allSettled(pending.slice(index, index + 5).map(async id => {
          const product = await storefrontApi.getProduct(id)
          if (product && !guestCartImageNeedsRefresh(product)) fresh.set(id, product)
        }))
        if (!active || cartOwner() || !fresh.size) continue
        setCart(current => {
          if (!active || cartOwner()) return current
          const next = current.map(item => guestCartImageNeedsRefresh(item)
            ? refreshedGuestCartImage(item, fresh.get(item.apiId || item.id)) : item)
          if (next.every((item, i) => item === current[i])) return current
          saveGuestCart(next)
          return next
        })
      }
    }
    void refresh()
    return () => { active = false }
  }, [isOpen, owner])

  async function syncRemote(operation) {
    if (mutationInFlight.current) return false
    mutationInFlight.current = true
    const startingOwner = cartOwner()
    setError('')
    setLoading(true)
    try {
      const response = await operation()
      if (cartOwner() !== startingOwner) return false
      const next = getCartFromResponse(response, products)
      setCart(next.items)
      setCouponCode(next.couponCode)
      setDiscountAmount(next.discountAmount)
      setServerTotal(next.total)
      setServerSubtotal(next.subtotal)
      return true
    } catch (requestError) {
      if (cartOwner() !== startingOwner) return false
      setError(sanitizeErrorMessage(requestError.message, 'Could not update your cart.'))
      return false
    } finally {
      mutationInFlight.current = false
      setLoading(false)
    }
  }

  async function addMany(selectedItems, idempotencyKey) {
    if (guestMigrationPending && !guestMigrationCanEdit) {
      const message = 'Finish syncing your saved guest cart before changing cart items.'
      setError(message)
      return { ok: false, canEdit: false, message }
    }
    const grouped = new Map()
    for (const selected of selectedItems) {
      const product = selected?.variantProduct
      const size = selected?.size || product?.size
      const quantity = Number(selected?.quantity)
      const variant = product?.variants?.[size]
      const apiId = product?.apiId
      const variantId = product?.selectedVariantId || variant?.id || ''
      const variantSku = product?.selectedVariantSku || variant?.sku || ''
      const stock = Number(variant?.stock)
      if (!apiId || (!variantId && !variantSku)) {
        const message = 'A selected pack is missing its catalog product or variant identifier.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
        const message = 'Choose a valid whole-number quantity (1–1,000) for each pack.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
      if (!Number.isInteger(stock) || stock < 0) {
        const message = 'We could not confirm stock for a selected pack. Refresh the catalog and try again.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
      if (stock === 0) {
        const message = 'A selected pack is out of stock. Remove it before adding the other packs.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
      const key = `${apiId}:${variantId || variantSku}`
      const entry = grouped.get(key) || { product, size, apiId, variantId, variantSku, quantity: 0, stock }
      entry.quantity += quantity
      if (entry.quantity > 1000) {
        const message = 'A product pack can have a maximum quantity of 1,000 per cart line.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
      grouped.set(key, entry)
    }

    const normalizedItems = [...grouped.values()].map(({ apiId: productId, variantId, variantSku, quantity }) => ({
      productId,
      ...(variantId ? { variantId } : {}),
      ...(variantSku ? { variantSku } : {}),
      quantity,
    }))

    for (const entry of grouped.values()) {
      const currentItem = cart.find((item) => sameCartLine(item, entry.product.id, entry.variantId || entry.variantSku, entry.size))
      const nextQuantity = (currentItem?.quantity || 0) + entry.quantity
      if (nextQuantity > 1000 || nextQuantity > entry.stock) {
        const message = nextQuantity > entry.stock
          ? `Only ${entry.stock} of ${entry.size || 'this pack'} are available.`
          : 'A product pack can have a maximum quantity of 1,000 per cart line.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
    }

    if (getCustomerSession()?.token && !guestMigrationPending) {
      if (mutationInFlight.current) return { ok: false, canEdit: true, message: 'Another cart update is in progress.' }
      if (!idempotencyKey) {
        const message = 'Could not prepare a safe cart update. Please close and reopen the pack selector.'
        setError(message)
        return { ok: false, canEdit: true, message }
      }
      setError('')
      mutationInFlight.current = true
      setLoading(true)
      const startingOwner = cartOwner()
      try {
        const response = await customerApi.addCartItemsBulk(normalizedItems, idempotencyKey)
        if (cartOwner() !== startingOwner) return { ok: false, canEdit: false, message: 'The customer session changed.' }
        const next = getCartFromResponse(response, productsRef.current)
        setCart(next.items); setCouponCode(next.couponCode); setDiscountAmount(next.discountAmount); setServerTotal(next.total); setServerSubtotal(next.subtotal)
        setIsOpen(true)
        onAdd?.(selectedItems[0]?.variantProduct)
        return { ok: true }
      } catch (requestError) {
        const message = sanitizeErrorMessage(requestError.message, 'The selected packs could not be added.')
        setError(message)
        return { ok: false, canEdit: requestError.code === 'CART_BATCH_REJECTED', message }
      } finally {
        mutationInFlight.current = false
        setLoading(false)
      }
    }

    setCart((current) => {
      let nextCart = [...current]
      for (const entry of grouped.values()) {
        const match = nextCart.find((item) => sameCartLine(item, entry.product.id, entry.variantId || entry.variantSku, entry.size))
        if (match) {
          nextCart = nextCart.map((item) => item === match ? { ...item, quantity: item.quantity + entry.quantity } : item)
        } else {
          nextCart.push({ ...entry.product, size: entry.size, quantity: entry.quantity, apiId: entry.apiId, variantId: entry.variantId, variantSku: entry.variantSku, apiVariantKey: entry.variantId || entry.variantSku })
        }
      }
      saveGuestCart(nextCart)
      if (guestMigrationPending) clearGuestMigrationKey()
      return nextCart
    })
    setServerTotal(null)
    onAdd?.(selectedItems[0]?.variantProduct)
    return { ok: true }
  }

  async function add(product, size = product?.size, quantity = 1, idempotencyKey = '') {
    if (Array.isArray(product)) return addMany(product, size)
    if (guestMigrationPending && !guestMigrationCanEdit) {
      setError('Finish syncing your saved guest cart before changing cart items.')
      setIsOpen(true)
      return
    }
    const variant = product.variants?.[size]
    const apiId = product.apiId
    const variantId = product.selectedVariantId || variant?.id || ''
    const sku = product.selectedVariantSku || variant?.sku || ''
    const requestedQuantity = Number(quantity)
    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1 || requestedQuantity > 1000) {
      setError('Choose a valid whole-number quantity (1–1000).')
      setIsOpen(true)
      return
    }
    if (!apiId || (!variantId && !sku)) {
      setError('This product pack is missing its catalog product or variant identifier.')
      setIsOpen(true)
      return
    }
    const availableStock = variant ? Number(variant.stock) : Number.NaN
    if (!Number.isInteger(availableStock) || availableStock < 0) {
      setError('We could not confirm stock for this product pack. Refresh the catalog and try again.')
      setIsOpen(true)
      return
    }
    const currentLine = cart.find((item) => sameCartLine(item, product.id, variantId || sku, size))
    if ((currentLine?.quantity || 0) + requestedQuantity > 1000) {
      setError('A product pack can have a maximum quantity of 1,000 per cart line.')
      setIsOpen(true)
      return
    }
    if (Number.isFinite(availableStock) && availableStock >= 0 && (!product.inStock && availableStock === 0 || (currentLine?.quantity || 0) + requestedQuantity > availableStock)) {
      setError(availableStock === 0 ? 'This pack is out of stock.' : `Only ${availableStock} of this pack are available.`)
      setIsOpen(true)
      return
    }

    if (getCustomerSession()?.token && !guestMigrationPending) {
      const operationSignature = `${apiId}:${variantId || sku}:${requestedQuantity}`
      let idempotencyKey = pendingSingleAddKeys.current.get(operationSignature)
      if (!idempotencyKey) {
        try {
          idempotencyKey = window.crypto.randomUUID()
          pendingSingleAddKeys.current.set(operationSignature, idempotencyKey)
        } catch {
          setError('This browser could not prepare a safe cart update. Try a current browser or reload the page.')
          setIsOpen(true)
          return
        }
      }
      const succeeded = await syncRemote(() => customerApi.addCartItem({
        productId: apiId,
        ...(variantId ? { variantId } : {}),
        ...(sku ? { variantSku: sku } : {}),
        title: product.name,
        variantTitle: size || variant?.label || '',
        price: Number(product.price) || variant?.price || 0,
        image: product.image || '',
        imageVariants: product.imageVariants,
        quantity: requestedQuantity,
      }, idempotencyKey))

      if (!succeeded) {
        // Keep signed-in cart state aligned with the server's accepted state.
        setIsOpen(true)
        return
      }

      pendingSingleAddKeys.current.delete(operationSignature)
      setIsOpen(true)
      onAdd?.(product)
      return
    }

    setCart((current) => {
      const match = current.find((item) => sameCartLine(item, product.id, variantId || sku, size))
      const nextCart = match
        ? current.map((item) => item === match ? { ...item, quantity: item.quantity + requestedQuantity } : item)
        : [...current, { ...product, size, quantity: requestedQuantity, apiId, variantId, variantSku: sku, apiVariantKey: variantId || sku }]
      saveGuestCart(nextCart)
      if (guestMigrationPending) clearGuestMigrationKey()
      return nextCart
    })
    setServerTotal(null)
    setIsOpen(true)
    onAdd?.(product)
  }

  async function changeQuantity(id, size, amount, variantKey = '') {
    if (guestMigrationPending && !guestMigrationCanEdit) {
      setError('Finish syncing your saved guest cart before changing cart items.')
      return
    }
    const matchesLine = (entry) => sameCartLine(entry, id, variantKey, size)
    const item = cart.find(matchesLine)
    if (!item) return
    const quantity = item.quantity + amount
    const availableStock = Number(item.availableStock ?? item.stock)
    if (amount > 0 && (!Number.isInteger(availableStock) || availableStock < 0)) {
      setError('We could not confirm stock for this product pack. Refresh your cart and try again.')
      return
    }
    if (quantity > 0 && Number.isFinite(availableStock) && availableStock >= 0 && quantity > availableStock) {
      setError(`Only ${availableStock} of this pack are available.`)
      return
    }

    if (getCustomerSession()?.token && !guestMigrationCanEdit) {
      const key = item.apiVariantKey || item.variantId || item.variantSku
      if (!key) {
        setError('This cart item is missing its variant identifier and cannot be updated on your saved cart.')
        return
      }
      const succeeded = await syncRemote(() => quantity <= 0
        ? customerApi.removeCartItem(key)
        : customerApi.updateCartItem(key, quantity))
      if (succeeded) return
      return
    }

    setCart((current) => {
      const nextCart = current
        .map((entry) => matchesLine(entry) ? { ...entry, quantity: entry.quantity + amount } : entry)
        .filter((entry) => entry.quantity > 0)
      if (!getCustomerSession()?.token) {
        saveGuestCart(nextCart)
      }
      if (guestMigrationCanEdit) {
        saveGuestCart(nextCart)
        clearGuestMigrationKey()
      }
      return nextCart
    })
    setServerTotal(null)
    if (guestMigrationCanEdit && quantity <= 0 && cart.length === 1) {
      setGuestMigrationPending(false)
      setGuestMigrationCanEdit(false)
      setGuestMigrationError('')
      customerApi.getCart().then((response) => {
        const next = getCartFromResponse(response, productsRef.current)
        setCart(next.items); setCouponCode(next.couponCode); setDiscountAmount(next.discountAmount); setServerTotal(next.total); setServerSubtotal(next.subtotal)
      }).catch((requestError) => setError(sanitizeErrorMessage(requestError.message, 'Could not load your saved cart.')))
    }
  }

  async function applyCoupon(couponCode) {
    if (guestMigrationPending) { setError('Finish syncing your guest cart before applying a coupon.'); return false }
    if (!getCustomerSession()?.token) { setError('Sign in to apply a coupon to your saved cart.'); return false }
    if (!couponCode.trim()) { setError('Enter a coupon code.'); return false }
    if (mutationInFlight.current) return false
    mutationInFlight.current = true
    setError('')
    setLoading(true)
    const startingOwner = cartOwner()
    try {
      const normalizedCouponCode = couponCode.trim().toUpperCase()
      const coupon = await customerApi.getCouponByCode(normalizedCouponCode)
      if (cartOwner() !== startingOwner) return false
      if (coupon?.success === false) throw new Error(coupon.message || 'This coupon is not available.')
      const response = await customerApi.applyCoupon(normalizedCouponCode)
      if (cartOwner() !== startingOwner) return false
      const next = getCartFromResponse(response, products)
      setCart(next.items); setCouponCode(next.couponCode); setDiscountAmount(next.discountAmount); setServerTotal(next.total); setServerSubtotal(next.subtotal)
      return true
    } catch (requestError) { setError(requestError.message || 'Could not apply this coupon.'); return false }
    finally { mutationInFlight.current = false; setLoading(false) }
  }

  async function removeCoupon() {
    if (guestMigrationPending) return
    if (!getCustomerSession()?.token) return
    await syncRemote(() => customerApi.removeCoupon())
  }

  async function clear() {
    if (guestMigrationPending) {
      setError('Finish syncing your guest cart before clearing cart data.')
      return
    }
    if (getCustomerSession()?.token) return syncRemote(() => customerApi.clearCart())
    saveGuestCart([])
    setCart([])
    setCouponCode('')
    setDiscountAmount(0)
    setServerTotal(null)
  }

  async function retryGuestMigration() {
    if (!guestMigrationPending) return true
    return migrateGuestItems(loadGuestCart())
  }

  return { cart, count, subtotal, total, totalSavings: ownerMatches ? totalSavings : 0,
    discountAmount: ownerMatches ? discountAmount : 0, couponCode: ownerMatches ? couponCode : '',
    isRemote, loading, error, setError, refresh, applyCoupon, removeCoupon, clear, isOpen, setIsOpen, add, changeQuantity, guestMigrationPending, guestMigrationCanEdit, guestMigrationError, retryGuestMigration }
}
