import { useEffect, useRef, useState } from 'react'
import { customerApi } from '../../../lib/customerApi'
import { getCustomerSession } from '../../../lib/customerSession'

export function wishlistItemKey(item) {
  const productId = String(item?.productId || item?.apiId || '')
  const variantKey = String(item?.variantId || item?.selectedVariantId || item?.variantSku || item?.selectedVariantSku || '').trim().toLowerCase()
  return productId && variantKey ? `${productId}::${variantKey}` : ''
}

function customerScope() {
  const session = getCustomerSession()
  return session?.token ? String(session.customer?._id || session.customer?.id || session.token) : ''
}

export default function useWishlist() {
  const [owner, setOwner] = useState(customerScope)
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const ownerRef = useRef(owner)
  const pending = useRef(false)
  const current = result?.owner === owner ? result : null
  const items = current?.items || []
  const wishlist = items.map(wishlistItemKey).filter(Boolean)

  useEffect(() => {
    const update = () => {
      const next = customerScope()
      if (next === ownerRef.current) return
      ownerRef.current = next
      setResult(null)
      setOwner(next)
    }
    window.addEventListener('storage', update)
    window.addEventListener('krishi:customer-session', update)
    return () => {
      window.removeEventListener('storage', update)
      window.removeEventListener('krishi:customer-session', update)
    }
  }, [])

  useEffect(() => {
    if (!owner) return
    let active = true
    customerApi.getWishlist()
      .then((response) => {
        if (!Array.isArray(response?.items)) throw new Error('Invalid wishlist response.')
        if (active) setResult({ owner, items: response.items })
      })
      .catch((error) => {
        if (active) setResult({ owner, items: [], error: error.message || 'Could not load your wishlist.' })
      })
    return () => { active = false }
  }, [owner, revision])

  useEffect(() => {
    if (!owner) return
    const revalidate = () => {
      if (pending.current || customerScope() !== owner || document.visibilityState === 'hidden') return
      setResult(null)
      setRevision(value => value + 1)
    }
    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [owner])

  async function mutate(operation) {
    if (!owner || owner !== customerScope() || pending.current || !current || current.error) return false
    pending.current = true
    setBusy(true)
    try {
      const response = await operation()
      if (!Array.isArray(response?.items)) throw new Error('Invalid wishlist response.')
      if (customerScope() === owner) setResult({ owner, items: response.items })
      return true
    } catch (error) {
      if (customerScope() === owner) {
        // A failed response can follow a successful write. Reload before another toggle.
        setResult(null)
        setRevision(value => value + 1)
        window.dispatchEvent(new CustomEvent('krishi:toast', { detail: error.message || 'Could not update wishlist.' }))
      }
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function toggle(product) {
    if (!owner) {
      window.dispatchEvent(new CustomEvent('krishi:toast', { detail: 'Sign in to save products to your wishlist.' }))
      return false
    }
    const productId = String(product?.apiId || product?.productId || '')
    const variantId = String(product?.selectedVariantId || product?.variantId || '')
    const variantSku = String(product?.selectedVariantSku || product?.variantSku || product?.sku || '')
    if (!productId) return false
    if (!variantId && !variantSku) return mutate(() => customerApi.addWishlistProduct(productId))
    const item = { productId, ...(variantId ? { variantId } : {}), ...(variantSku ? { variantSku } : {}) }
    const exists = items.some(row => wishlistItemKey(row) === wishlistItemKey(item)
      || (row.productId === productId && row.variant?.sku === variantSku))
    return mutate(() => exists ? customerApi.removeWishlistItem(item) : customerApi.addWishlistItem(item))
  }

  return {
    wishlist, items, toggle, busy, loading: Boolean(owner && !current), signedIn: Boolean(owner),
    error: current?.error || '',
    refresh: () => { setResult(null); setRevision((value) => value + 1) },
    removeItem: (item) => mutate(() => customerApi.removeWishlistItem({ productId: item.productId, variantId: item.variantId })),
    removeProduct: (id) => mutate(() => customerApi.removeWishlistProduct(id)),
    clear: () => mutate(() => customerApi.clearWishlist()),
  }
}
