import ProductImage from '../../products/components/ProductImage'
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingCart, Tag, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button'
import IconButton from '../../../components/ui/IconButton'
import { formatPrice } from '../../products/formatPrice'

export default function CartDrawer({
  cart,
  subtotal,
  total,
  totalSavings = 0,
  discountAmount = 0,
  couponCode = '',
  error = '',
  loading = false,
  guestMigrationPending = false,
  guestMigrationCanEdit = false,
  guestMigrationError = '',
  onRetryGuestMigration,
  signedIn = false,
  onClose,
  onQuantity,
  onClear,
  onRemoveCoupon,
  onCheckout,
}) {
  const [confirmClear, setConfirmClear] = useState(false)
  const hasUnavailable = cart.some((item) => item.inStock === false)
  const getLineKey = (item) => String(item.variantId || item.variantSku || item.apiVariantKey || item.size || 'default')
  const calculatedSavings = useMemo(() => {
    if (typeof totalSavings === 'number' && totalSavings > 0) return totalSavings
    const catalogSavings = cart.reduce((sum, item) => {
      if (item.inStock === false) return sum
      const mrp = Number(item.mrp || 0)
      const price = Number(item.price || 0)
      return sum + (mrp > price ? (mrp - price) * item.quantity : 0)
    }, 0)
    return catalogSavings + (Number(discountAmount) || 0)
  }, [cart, discountAmount, totalSavings])
  return (
    <motion.div
      className="drawer-layer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button className="drawer-backdrop" onClick={onClose} aria-label="Close cart" />
      <motion.aside
        className="cart-drawer"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
      >
        <div className="drawer-heading">
          <div>
            <h2>
              Your cart <span>({cart.reduce((count, item) => count + item.quantity, 0)})</span>
            </h2>
          </div>
          <IconButton onClick={onClose} aria-label="Close cart">
            <X size={20} />
          </IconButton>
        </div>

        {loading && cart.length === 0 ? <p className="p-4" role="status">Loading cart…</p> : cart.length === 0 ? (
          <div className="cart-empty">
            {error && <p role="alert">{error}</p>}
            <span>
              <ShoppingCart size={25} />
            </span>
            <h3>Your cart is empty.</h3>
            <p>Find something good for your field.</p>
            <Button onClick={onClose}>
              Explore products <ArrowRight size={15} />
            </Button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={`${item.id}-${getLineKey(item)}`}>
                  <div className="cart-item-image-wrap">
                    <ProductImage image={item.imageVariants?.[0]} fallback={item.image} usage="thumbnail" alt={item.name} />
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-header-row">
                      <span className="cart-item-category">{item.category}</span>
                      <strong className="cart-item-price">{item.inStock === false ? 'Unavailable' : formatPrice(item.lineTotal ?? item.price * item.quantity)}</strong>
                    </div>
                    <b className="cart-item-name">{item.name}</b>
                    <div className="cart-item-pack-badge">
                      <span>Pack size:</span>
                      <strong>{item.size}</strong>
                    </div>
                    {item.inStock === false && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-block rounded bg-red-50 px-2 py-0.5 text-xs font-bold text-red-600 border border-red-200 uppercase tracking-wide">
                          Unavailable
                        </span>
                      </div>
                    )}
                    <div className="cart-item-actions-row">
                      <div className="quantity-control">
                        <button
                          onClick={() => onQuantity(item.id, item.size, -1, getLineKey(item))}
                          disabled={loading || (guestMigrationPending && !guestMigrationCanEdit)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={15} strokeWidth={2.4} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          onClick={() => onQuantity(item.id, item.size, 1, getLineKey(item))}
                          aria-label="Increase quantity"
                          disabled={loading || (guestMigrationPending && !guestMigrationCanEdit) || item.inStock === false || (item.availableStock !== undefined && item.quantity >= item.availableStock)}
                          className={(guestMigrationPending && !guestMigrationCanEdit) || item.inStock === false || (item.availableStock !== undefined && item.quantity >= item.availableStock) ? 'opacity-40 cursor-not-allowed' : ''}
                        >
                          <Plus size={15} strokeWidth={2.4} />
                        </button>
                      </div>
                      <button type="button" className="rounded-lg px-2 py-1 text-[13px] font-semibold text-[#9c412b] underline underline-offset-2 hover:bg-[#9c412b]/10 transition-colors"
                        aria-label={`Remove ${item.name}, ${item.size}`}
                        disabled={loading || (guestMigrationPending && !guestMigrationCanEdit)}
                        onClick={() => onQuantity(item.id, item.size, -item.quantity, getLineKey(item))}>Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="drawer-summary">
              {confirmClear ? <div className="mb-2.5 flex flex-wrap gap-3 text-[13px] font-semibold">
                <button type="button" disabled={loading} className="text-[#9c412b] underline underline-offset-2"
                  onClick={async () => { await onClear(); setConfirmClear(false) }}>Confirm clear cart</button>
                <button type="button" className="text-[#4b5c56] underline underline-offset-2" onClick={() => setConfirmClear(false)}>Cancel</button>
              </div> : <button type="button" disabled={loading || guestMigrationPending}
                className="mb-2.5 text-[13px] font-semibold text-[#4b5c56] underline underline-offset-2 hover:text-[#9c412b] transition-colors" onClick={() => setConfirmClear(true)}>Clear cart</button>}
              {discountAmount > 0 && (
                <div className="summary-row flex justify-between text-sm text-green-700">
                  <span className="flex items-center gap-1 font-medium">
                    Coupon discount ({couponCode})
                  </span>
                  <b className="font-semibold">−{formatPrice(discountAmount)}</b>
                </div>
              )}

              {couponCode && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-green-50 px-3.5 py-2 text-xs text-green-800 border border-green-200">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Tag size={13} className="text-green-700" />
                    Applied: <strong>{couponCode}</strong>
                  </span>
                  <button
                    type="button"
                    className="font-semibold text-red-600 underline hover:text-red-800 transition-colors"
                    onClick={onRemoveCoupon}
                    disabled={guestMigrationPending || loading}
                  >
                    Remove
                  </button>
                </div>
              )}

              {error && (
                <p
                  className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700 border border-red-200"
                  role="alert"
                >
                  {error}
                </p>
              )}

              {guestMigrationPending && (
                <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
                  <p className="font-semibold">Your guest cart has not finished syncing.</p>
                  <p className="mt-1">{guestMigrationError || 'Your items are preserved on this device. Complete the sync before checkout.'}</p>
                  {guestMigrationCanEdit && <p className="mt-1">This request was rejected before any items were merged. Adjust or remove items, then retry.</p>}
                  {signedIn ? (
                    <Button className="mt-3" disabled={loading} onClick={onRetryGuestMigration}>
                      Retry cart sync
                    </Button>
                  ) : (
                    <Link to="/login" className="mt-3 inline-flex font-semibold underline">Sign in to safely retry</Link>
                  )}
                </div>
              )}

              {cart.some((item) => item.inStock === false) && (
                <div className="mt-2.5 rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-red-700 border border-red-200">
                  ⚠️ Some items in your cart are currently out of stock. Please remove them before proceeding to checkout.
                </div>
              )}

              <div className={`summary-row cart-total-row flex justify-between text-base font-bold text-[#123b2a] ${discountAmount > 0 ? 'border-t border-[#e7e9df] pt-2.5 mt-2.5' : ''}`}>
                <span>Total</span>
                <span className="cart-total-amount">{hasUnavailable ? 'Unavailable' : formatPrice(total)}</span>
              </div>

              {!hasUnavailable && calculatedSavings > 0 && (
                <div className="cart-savings-badge mt-2.5 flex items-center justify-between rounded-xl bg-[#ecf6ec] px-3.5 py-2.5 border border-[#a8d5ad]">
                  <span className="text-[13px] font-bold text-[#123b2a]">
                    Total Savings
                  </span>
                  <span className="text-[14.5px] font-extrabold text-[#1d422f]">
                    You saved {formatPrice(calculatedSavings)}
                  </span>
                </div>
              )}

              <p className="mt-2 text-[12.5px] text-[#4b5c56]">
                Shipping and taxes calculated during checkout.
              </p>
              <Button
                className="checkout-button"
                disabled={loading || guestMigrationPending || cart.some((item) => item.inStock === false)}
                onClick={onCheckout}
              >
                <span>Continue to checkout</span>
                <ArrowRight size={18} />
              </Button>
              <button className="continue-shopping" onClick={onClose}>
                Continue shopping
              </button>
              <span className="secure-note">
                <ShieldCheck size={14} /> Secure checkout · Delivery across India
              </span>
            </div>
          </>
        )}
      </motion.aside>
    </motion.div>
  )
}
