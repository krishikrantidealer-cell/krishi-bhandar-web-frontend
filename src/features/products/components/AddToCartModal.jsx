import ProductImage from './ProductImage'
import { useState, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, ShoppingCart, Plus, Minus, ArrowRight } from 'lucide-react'
import { formatPrice } from '../formatPrice'
import './AddToCartModal.css'

export default function AddToCartModal({
  isOpen,
  onClose,
  product,
  initialSize,
  initialQuantity = 1,
  onConfirmAdd,
  onGoToCart,
}) {
  // Mapping of sizeOption -> quantity
  const [quantities, setQuantities] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [retryLocked, setRetryLocked] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState('')

  // Initialize quantities when modal opens
  // Initialize the selected pack before the dialog can paint. A passive effect
  // briefly showed zero packs and could turn a quick first increment into two.
  useLayoutEffect(() => {
    if (isOpen && product) {
      const initial = {}
      const sizes = product.sizes || []
      const defaultActiveSize = initialSize && sizes.includes(initialSize) ? initialSize : sizes[0]
      const defaultQty = typeof initialQuantity === 'number' && initialQuantity > 0 ? initialQuantity : 1
      sizes.forEach((sizeOption) => {
        initial[sizeOption] = sizeOption === defaultActiveSize ? defaultQty : 0
      })
      if (!retryLocked) {
        setQuantities(initial)
        setIdempotencyKey('')
        setSubmitError('')
      }
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen, initialSize, initialQuantity, product, retryLocked])

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, submitting])

  if (!isOpen || !product) return null

  const updateQuantity = (sizeOption, newQty) => {
    if (submitting || retryLocked) return
    const variant = product.variants?.[sizeOption]
    const stock = Number(variant?.stock)
    const hasKnownStock = Boolean(variant && Number.isFinite(stock))
    const inStock = hasKnownStock && stock > 0
    if (!inStock) return

    const maxStock = stock
    const clamped = Math.max(0, Math.min(maxStock, newQty))
    setQuantities((prev) => ({
      ...prev,
      [sizeOption]: clamped,
    }))
    setSubmitError('')
    setIdempotencyKey('')
  }

  // Calculate items with quantity > 0
  const selectedItems = (product.sizes || [])
    .map((sizeOption) => {
      const qty = quantities[sizeOption] || 0
      if (qty <= 0) return null
      const variant = product.variants?.[sizeOption]
      const price = variant?.price ?? product.price
      const mrp = variant?.mrp ?? product.mrp
      const savings = variant?.savings ?? Math.max(0, mrp - price)
      return {
        size: sizeOption,
        quantity: qty,
        price,
        mrp,
        savings,
        variantProduct: {
          ...product,
          price,
          mrp,
          savings,
          selectedVariantId: variant?.id || '',
          selectedVariantSku: variant?.sku || '',
        },
      }
    })
    .filter(Boolean)

  const totalQuantity = selectedItems.reduce((sum, item) => sum + item.quantity, 0)
  const totalAmount = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const totalSavings = selectedItems.reduce((sum, item) => sum + item.savings * item.quantity, 0)

  const submitSelection = async () => {
    if (selectedItems.length === 0 || submitting) return false
    let key = idempotencyKey
    if (!key) {
      try {
        key = window.crypto.randomUUID()
        setIdempotencyKey(key)
      } catch {
        setSubmitError('This browser could not prepare a safe cart update. Try a current browser or reload the page.')
        return false
      }
    }
    setSubmitting(true)
    setSubmitError('')
    try {
      const result = await onConfirmAdd(selectedItems, key)
      if (result === false || result?.ok === false) {
        setSubmitError(result?.message || 'The selected packs could not be added. Your cart has not been changed.')
        setRetryLocked(result?.canEdit === false)
        return false
      }
      setRetryLocked(false)
      setIdempotencyKey('')
      return true
    } catch (error) {
      setSubmitError(error?.message || 'The selected packs could not be added. Retry the same selection safely.')
      setRetryLocked(true)
      return false
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoToCart = async () => {
    if (!await submitSelection()) return
    onClose()
    if (typeof onGoToCart === 'function') {
      onGoToCart()
    } else {
      window.dispatchEvent(new CustomEvent('krishi:open-cart'))
    }
  }

  const handleAddMore = async () => {
    if (!await submitSelection()) return
    onClose()
  }

  return createPortal(
    <div
      className="cart-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-modal-title"
    >
      <div className="cart-modal-dialog">
        <header className="cart-modal-header">
          <h2 id="cart-modal-title" className="cart-modal-title">
            Select Pack Sizes & Quantity
          </h2>
          <button
            type="button"
            className="cart-modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </header>

        <div className="cart-modal-body">
          {/* Product basic summary */}
          <div className="cart-modal-product-summary">
            <ProductImage
              image={product.imageVariants?.[0]}
              fallback={product.image}
              usage="thumbnail"
              alt={product.name}
              className="cart-modal-thumb"
              loading="lazy"
            />
            <div className="cart-modal-product-info">
              <span className="cart-modal-brand">{product.brand || 'Krishi Bhandar'}</span>
              <h3 className="cart-modal-name">{product.name}</h3>
              {product.category && <span className="text-[12px] text-gray-500">{product.category}</span>}
            </div>
          </div>

          <label className="cart-modal-section-label">
            Available Pack Sizes:
          </label>

          {/* Multi-variant list */}
          <div className="cart-modal-variant-list">
            {(product.sizes || []).map((sizeOption) => {
              const variant = product.variants?.[sizeOption]
              const stock = Number(variant?.stock)
              const hasKnownStock = Boolean(variant && Number.isFinite(stock))
              const inStock = hasKnownStock && stock > 0
              const price = variant?.price ?? product.price
              const mrp = variant?.mrp ?? product.mrp
              const savings = variant?.savings ?? Math.max(0, mrp - price)
              const percentOff = mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0
              const qty = quantities[sizeOption] || 0
              const maxStock = hasKnownStock ? stock : 0

              return (
                <div
                  key={sizeOption}
                  className={`cart-modal-variant-card ${qty > 0 ? 'is-selected' : ''}`}
                >
                  <div className="cart-modal-variant-info">
                    <div className="cart-modal-variant-title-row">
                      <span className="cart-modal-variant-name">{sizeOption}</span>
                      {!inStock && <span className="cart-modal-stock-badge">Out of Stock</span>}
                    </div>
                    <div className="cart-modal-variant-price-row">
                      <b className="cart-modal-variant-price">{formatPrice(price)}</b>
                      {mrp > price && <s className="cart-modal-variant-mrp">{formatPrice(mrp)}</s>}
                      {(savings > 0 || product.bogo) && (
                        <span className="cart-modal-variant-badge">
                          {product.bogo ? 'BUY 1 GET 1' : `${percentOff}% OFF`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="cart-modal-stepper">
                    <button
                      type="button"
                      onClick={() => updateQuantity(sizeOption, qty - 1)}
                      disabled={submitting || retryLocked || qty <= 0}
                      aria-label={`Decrease ${sizeOption} quantity`}
                    >
                      <Minus size={14} />
                    </button>
                    <output>{qty}</output>
                    <button
                      type="button"
                      onClick={() => updateQuantity(sizeOption, qty + 1)}
                      disabled={submitting || retryLocked || !inStock || (maxStock > 0 && qty >= maxStock)}
                      aria-label={`Increase ${sizeOption} quantity`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Total summary bar */}
          <div className="cart-modal-total-bar">
            <div className="cart-modal-total-count">
              <span>Selected:</span>
              <strong>{totalQuantity} {totalQuantity === 1 ? 'pack' : 'packs'}</strong>
            </div>
            <div className="cart-modal-total-price">
              <span>Total:</span>
              <strong>{formatPrice(totalAmount)}</strong>
              {totalSavings > 0 && (
                <small className="text-emerald-700 font-semibold">
                  (Save {formatPrice(totalSavings)})
                </small>
              )}
            </div>
          </div>
          {submitError && <p className="cart-modal-submit-error" role="alert">{submitError}{retryLocked && <span> Keep this selection unchanged and retry.</span>}</p>}
        </div>

        {/* Footer with direct Go to Cart and Add More Products options */}
        <footer className="cart-modal-footer">
          <button
            type="button"
            className="cart-modal-primary-btn"
            onClick={handleGoToCart}
            disabled={totalQuantity === 0 || submitting}
          >
            <ShoppingCart size={18} />
            {submitting ? 'Adding packs…' : `Go to Cart ${totalQuantity > 0 ? `(${formatPrice(totalAmount)})` : ''}`}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="cart-modal-secondary-btn"
            onClick={handleAddMore}
            disabled={totalQuantity === 0 || submitting}
          >
            <Plus size={16} />
            {submitting ? 'Adding packs…' : `Add More Products ${totalQuantity > 0 ? `(${totalQuantity} selected)` : ''}`}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  )
}
