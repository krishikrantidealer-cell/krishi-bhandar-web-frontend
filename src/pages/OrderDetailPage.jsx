import ProductImage from '../features/products/components/ProductImage'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  PackageCheck,
  Package,
  Truck,
  MapPin,
  CreditCard,
  Receipt,
  Calendar,
  Phone,
  XCircle,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react'
import { customerApi } from '../lib/customerApi'
import { getOrderFromResponse } from '../lib/customerAdapters'
import { formatPrice } from '../features/products/formatPrice'
import { getCustomerSession } from '../lib/customerSession'

const STATUS_STEPS = [
  { key: 'ORDER_PLACED', label: 'Order Placed', desc: 'Order received' },
  { key: 'PROCESSING', label: 'Preparing', desc: 'Getting your order ready' },
  { key: 'SHIPPED', label: 'Shipped', desc: 'Handed to carrier / in transit' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Out for delivery' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Delivered' },
]

function normalizeCanonicalStatus(status) {
  const s = String(status || '').trim().toUpperCase()
  if ([
    'ORDER_PLACED',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
  ].includes(s)) {
    return s
  }
  if (s === 'DELIVERY_ISSUE') return 'SHIPPED'
  if (s === 'RTO' || s === 'RETURN_TO_ORIGIN') return 'RETURN_TO_ORIGIN'
  if (s === 'CANCELED') return 'CANCELLED'
  if (s === 'PENDING' || s === 'NOT_CONFIRMED') return 'ORDER_PLACED'
  return 'ORDER_PLACED'
}

function getStepIndex(status) {
  const s = normalizeCanonicalStatus(status)
  if (s === 'CONFIRMED') return 1
  if (s === 'DELIVERY_ISSUE' || s === 'RETURN_TO_ORIGIN') return 2
  return Math.max(0, STATUS_STEPS.findIndex((step) => step.key === s))
}

function customerStatusLabel(status) {
  if (status === 'CONFIRMED') return 'Preparing'
  if (status === 'RETURN_TO_ORIGIN') return 'Returning to seller'
  if (status === 'DELIVERY_ISSUE') return 'Delivery issue'
  if (status === 'CANCELLED') return 'Cancelled'
  return STATUS_STEPS.find((step) => step.key === status)?.label || 'Order Placed'
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const initialOrder = location.state?.order || null

  const [order, setOrder] = useState(initialOrder)
  const [tracking, setTracking] = useState(initialOrder?.tracking || null)
  const [loading, setLoading] = useState(!initialOrder)
  const [error, setError] = useState('')
  const [actionMode, setActionMode] = useState('') // 'cancel' | 'return' | ''
  const [actionReason, setActionReason] = useState('')
  const [actionSubmitting, setActionSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')

  const session = getCustomerSession()

  useEffect(() => {
    let active = true
    // If we already have full order info from checkout state, we can skip initial blocking loader
    if (!initialOrder) {
      setLoading(true)
    }
    setError('')

    customerApi.getOrder(id)
      .then(async (response) => {
        const parsed = getOrderFromResponse(response)
        if (!active) return
        if (!parsed) throw new Error('Could not load order details.')
        const trackData = parsed.tracking ??
          (await customerApi.getOrderTracking(id).catch(() => null))?.data ?? null
        if (active) {
          setOrder(parsed)
          setTracking(trackData)
        }
      })
      .catch((requestError) => {
        if (active && !initialOrder) {
          setError(requestError.message || 'Could not load order details.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, initialOrder])

  if (loading) {
    return (
      <main className="section-shell py-16" role="status">
        <div className="mx-auto max-w-xl text-center">
          <div className="inline-flex h-12 w-12 animate-spin items-center justify-center rounded-full border-4 border-[var(--color-brand-ink)] border-t-transparent text-[var(--color-brand-ink)]" />
          <h2 className="mt-4 text-lg font-bold text-[var(--color-brand-ink)]">Loading order details…</h2>
          <p className="mt-1 text-sm text-[#4b5c56]">Retrieving real-time dispatch and delivery data.</p>
        </div>
      </main>
    )
  }

  if (error && !order) {
    const isAuthIssue = error.toLowerCase().includes('authorized') || error.toLowerCase().includes('token') || error.toLowerCase().includes('sign in')
    return (
      <main className="section-shell py-16">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#e7e9df] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle size={28} />
          </div>
          <h1 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Unable to View Order</h1>
          <p className="my-3 text-sm text-[#4b5c56]" role="alert">{error}</p>
          {isAuthIssue && (
            <p className="mb-5 text-xs text-[#4b5c56]">
              Orders are protected for your account security. Please sign in with your registered phone number.
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/account"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-brand-ink)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2b533d]"
            >
              Go to Account
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6dacb] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-brand-ink)] transition-colors hover:bg-[#eef1e8]"
            >
              Return to Store
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const shipping = order.shippingAddress || order.billingAddress || {}
  const canonicalStatus = normalizeCanonicalStatus(tracking?.status || order.tracking?.status || order.status)
  const isCancelled = canonicalStatus === 'CANCELLED'
  const shipmentCancelled = tracking?.shipmentCancelled ?? order.tracking?.shipmentCancelled
  const currentStep = shipmentCancelled
    ? getStepIndex('PROCESSING')
    : getStepIndex(canonicalStatus)
  const trackingLabel = shipmentCancelled ? 'Shipment cancelled' : customerStatusLabel(canonicalStatus)
  const trackingMessage = tracking?.message || order.tracking?.message || ''
  const reverseLabel = tracking?.reverseLabel || order.tracking?.reverseLabel
  const trackingTimeline = Array.isArray(tracking?.timeline) ? tracking.timeline : []
  const shipments = tracking?.shipments || order.tracking?.shipments || []
  const cancellationRequest = tracking?.cancellationRequest || order.customerCancellationRequest || null
  const cancelReqStatus = String(cancellationRequest?.status || '').toUpperCase()
  const hasPendingCancelRequest = ['REQUESTED', 'CARRIER_CANCEL_REQUESTED'].includes(cancelReqStatus)
  const canRequestCancellation = !isCancelled
    && !hasPendingCancelRequest
    && ['ORDER_PLACED', 'CONFIRMED', 'PROCESSING', 'PENDING'].includes(canonicalStatus)
  const returnRequest = tracking?.returnRequest || order.customerReturnRequest || null
  const returnReqStatus = String(returnRequest?.status || '').toUpperCase()
  const hasReturnRequest = ['REQUESTED', 'APPROVED', 'REJECTED'].includes(returnReqStatus)
  const canRequestReturn = !isCancelled
    && canonicalStatus === 'DELIVERED'
    && !['REQUESTED', 'APPROVED'].includes(returnReqStatus)

  async function handleOrderAction(event) {
    event.preventDefault()
    if (actionSubmitting || !actionMode) return
    setActionSubmitting(true)
    setActionError('')
    setActionNotice('')
    try {
      const targetId = order._id || order.orderNumber || id
      const reason = actionReason.trim() || 'Requested by customer'
      const response = actionMode === 'return'
        ? await customerApi.requestOrderReturn(targetId, reason)
        : await customerApi.requestOrderCancellation(targetId, reason)
      const updated = getOrderFromResponse(response)
      if (updated) {
        setOrder(updated)
        if (updated.tracking) setTracking(updated.tracking)
      }
      setActionMode('')
      setActionReason('')
      setActionNotice(
        response?.cancellation?.message
          || response?.returnRequest?.message
          || 'Request submitted.',
      )
    } catch (requestError) {
      setActionError(requestError.message || 'Could not submit request.')
    } finally {
      setActionSubmitting(false)
    }
  }
  const financial = order.financialSummary
  const hasDiscountBreakdown = financial &&
    Math.round(((financial.productSavingsTotal ?? 0) + (financial.couponDiscountTotal ?? 0)) * 100) ===
      Math.round((financial.discountTotal ?? 0) * 100)
  const subtotal = hasDiscountBreakdown
    ? Math.max(0, (financial.grossMerchandiseValue ?? 0) - (financial.productSavingsTotal ?? 0))
    : order.subtotal ?? order.total ?? 0
  const discount = hasDiscountBreakdown ? financial.couponDiscountTotal ?? 0 : order.discountAmount ?? 0
  const codFee = financial?.codCharges ?? 0
  const cancelledAmount = financial?.cancelledAmount ?? 0
  const advancePercentage = order.payment?.advancePercentage > 0 ? order.payment.advancePercentage : 10
  const cancelledUnpaidCod = isCancelled && order.paymentMethod === 'COD' &&
    (order.payment?.amountPaid ?? 0) === 0

  return (
    <main className="section-shell py-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Navigation link */}
        <div className="flex items-center justify-between">
          <Link
            to={session?.token ? '/account' : '/'}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-brand-ink)] transition-colors hover:text-[#31583d]"
          >
            <ArrowLeft size={16} />
            {session?.token ? 'Back to My Account' : 'Back to Store'}
          </Link>
        </div>

        {/* Status Confirmation Card */}
        <section className="overflow-hidden rounded-2xl border border-[#e7e9df] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#f0f2eb] pb-6">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  isCancelled ? 'bg-red-100 text-red-600' : 'bg-[#eef1e8] text-[var(--color-brand-ink)]'
                }`}
              >
                {isCancelled ? <XCircle size={28} /> : <PackageCheck size={28} />}
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4b5c56]">
                  {isCancelled ? 'Order Cancelled' : 'Order Status'}
                </span>
                <h1 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">
                  {order.orderNumber || order.name || 'Order details'}
                </h1>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4b5c56]">
                  <Calendar size={13} />
                  Placed on {order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Recently'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  isCancelled
                    ? 'bg-red-100 text-red-800'
                    : currentStep === 5
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {trackingLabel}
              </span>
              <span className="text-xs font-semibold text-[#4b5c56]">
                Payment: <b className="text-[var(--color-brand-ink)]">{order.paymentMethod || 'COD'}</b>
              </span>
            </div>
          </div>

          {/* Stepper (if not cancelled) */}
          {!isCancelled ? (
            <div className="pt-6 space-y-4">
              {trackingMessage && (
                <p className="text-xs font-medium text-[var(--color-brand-muted)]">{trackingMessage}</p>
              )}
              {reverseLabel && <p className="text-sm font-semibold">{reverseLabel}</p>}
              <h2 className="sr-only">Order Progress</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {STATUS_STEPS.map((step, idx) => {
                  const isDone = currentStep >= idx
                  const isCurrent = currentStep === idx
                  return (
                    <div key={step.key} className="relative flex flex-col items-center text-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors ${
                          isDone
                            ? 'border-[var(--color-brand-ink)] bg-[var(--color-brand-ink)] text-white'
                            : 'border-[#d6dacb] bg-white text-[var(--color-brand-muted)]'
                        } ${isCurrent ? 'ring-4 ring-[#eef1e8]' : ''}`}
                      >
                        {isDone ? <CheckCircle2 size={18} /> : <span className="text-xs font-bold">{idx + 1}</span>}
                      </div>
                      <span className={`mt-2 text-xs font-bold ${isDone ? 'text-[#123b2a]' : 'text-[#4b5c56]'}`}>
                        {step.label}
                      </span>
                      <span className="hidden sm:inline mt-0.5 text-[11px] text-[var(--color-brand-muted)]">
                        {step.desc}
                      </span>
                    </div>
                  )
                })}
              </div>
              {shipments.length > 0 && (
                <div className="rounded-xl border border-[#eef1e8] bg-[#fafbf9] p-3 text-xs space-y-1.5">
                  {shipments.map(({ carrier, trackingNumber }) => (
                    <div key={trackingNumber} className="flex flex-wrap justify-between gap-2">
                      <span className="font-semibold">{carrier || 'Courier'}</span>
                      <span>Tracking number: {trackingNumber}</span>
                    </div>
                  ))}
                </div>
              )}
              {trackingTimeline.length > 0 && (
                <div className="rounded-xl border border-[#eef1e8] bg-[#fafbf9] p-3 text-xs space-y-1.5">
                  {trackingTimeline.map((entry, idx) => (
                    <div key={`${entry.status}-${idx}`} className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--color-brand-ink)]">{entry.label || customerStatusLabel(normalizeCanonicalStatus(entry.status))}</span>
                      <span className="text-[#4b5c56]">
                        {entry.occurredAt ? new Date(entry.occurredAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {(hasPendingCancelRequest || actionNotice) && (
                <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-semibold">
                    {actionNotice || 'Cancellation requested. Your order will be cancelled before pickup.'}
                  </p>
                  {cancellationRequest?.reason && (
                    <p className="mt-1 text-amber-800">Reason: {cancellationRequest.reason}</p>
                  )}
                </div>
              )}
              {!hasPendingCancelRequest && cancelReqStatus === 'REJECTED' && (
                <p className="text-xs text-[#4b5c56]">
                  Earlier cancellation request closed because the shipment was already picked up.
                </p>
              )}
              {hasReturnRequest && (
                <div role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                  <p className="font-semibold">
                    Return Request: {returnReqStatus === 'APPROVED' ? 'Approved — Reverse pickup scheduled' : returnReqStatus === 'REJECTED' ? 'Rejected' : 'Requested — Under review'}
                  </p>
                  {returnRequest?.reverseAwb && (
                    <p className="mt-1">Reverse Tracking: {returnRequest.reverseAwb}</p>
                  )}
                  {returnRequest?.resolutionNote && (
                    <p className="mt-1">{returnRequest.resolutionNote}</p>
                  )}
                </div>
              )}
              {actionError && (
                <p role="alert" className="text-xs font-medium text-red-700">{actionError}</p>
              )}
              {(canRequestCancellation || canRequestReturn) && !actionMode && (
                <div className="pt-1 flex flex-wrap gap-2">
                  {canRequestCancellation && (
                    <button
                      type="button"
                      onClick={() => { setActionMode('cancel'); setActionError(''); setActionNotice('') }}
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                    >
                      Request Cancellation
                    </button>
                  )}
                  {canRequestReturn && (
                    <button
                      type="button"
                      onClick={() => { setActionMode('return'); setActionError(''); setActionNotice('') }}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      Request Return
                    </button>
                  )}
                </div>
              )}
              {actionMode && (
                <form onSubmit={handleOrderAction} className="rounded-xl border border-[#e7e9df] bg-[#fafbf9] p-4 space-y-3">
                  <label className="block text-xs font-semibold text-[var(--color-brand-ink)]">
                    {actionMode === 'return' ? 'Reason for return' : 'Reason for cancellation (optional)'}
                    <input
                      type="text"
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      maxLength={500}
                      placeholder={actionMode === 'return' ? 'e.g., Damaged item, wrong product' : 'e.g., Ordered by mistake'}
                      className="mt-1.5 w-full rounded-lg border border-[#d6dacb] bg-white px-3 py-2 text-xs text-[var(--color-brand-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-ink)]"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={actionSubmitting}
                      className="rounded-lg bg-[var(--color-brand-ink)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                    >
                      {actionSubmitting ? 'Submitting…' : (actionMode === 'return' ? 'Submit Return Request' : 'Confirm Cancellation Request')}
                    </button>
                    <button
                      type="button"
                      disabled={actionSubmitting}
                      onClick={() => setActionMode('')}
                      className="rounded-lg border border-[#d6dacb] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-brand-ink)] hover:bg-[#f0f2eb]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-xs text-red-800">
              <p className="font-semibold">This order has been cancelled.</p>
              {(order.paymentMethod === 'PREPAID' || order.paymentMethod === 'PARTIAL') && (
                <p className="mt-0.5">For help with a payment or refund, contact support about this order.</p>
              )}
            </div>
          )}

        </section>

        {/* 2-Column Grid: Order Items & Delivery/Payment Details */}
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* Order Items */}
          <section className="rounded-2xl border border-[#e7e9df] bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--color-brand-ink)] border-b border-[#f0f2eb] pb-3">
              <ShoppingBag size={18} />
              Ordered Items ({(order.lineItems || []).length})
            </h2>

            <div className="divide-y divide-[#f0f2eb]">
              {(order.lineItems || []).map((item, index) => {
                const itemQty = Number(item.quantity || 1)
                const itemPrice = Number(item.price || 0)
                const itemTotal = item.lineTotal ?? itemPrice * itemQty
                return (
                  <div key={item.itemOrderId || item._id || item.sku || index} className="flex gap-4 py-4">
                    {item.image ? (
                      <ProductImage
                        fallback={item.image}
                        usage="thumbnail"
                        alt={item.name || 'Product'}
                        className="h-16 w-16 shrink-0 rounded-xl border border-[#e7e9df] object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#e7e9df] bg-[#f8faf6] text-[var(--color-brand-ink)]">
                        <Package size={24} />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <h3 className="text-[length:var(--type-support)] font-bold text-[var(--color-brand-ink)] leading-[var(--type-support-lh)]">
                          {item.name || item.title || 'Agricultural Product'}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#4b5c56]">
                          {item.sku && <span>SKU: <code className="font-mono font-medium">{item.sku}</code></span>}
                          {item.variantLabel && <span>· Size: {item.variantLabel}</span>}
                          <span>· Qty: <b>{itemQty}</b></span>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-xs text-[#4b5c56]">{formatPrice(itemPrice)} each</span>
                        <span className="font-bold text-[var(--color-brand-ink)]">{formatPrice(itemTotal)}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Price Breakdown */}
            <div className="mt-4 border-t border-[#f0f2eb] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#4b5c56]">
                <span>Items Subtotal</span>
                <span className="font-medium text-[var(--color-brand-ink)]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>{hasDiscountBreakdown ? 'Coupon Discount' : 'Discount Savings'}</span>
                  <span className="font-medium">−{formatPrice(discount)}</span>
                </div>
              )}
              {codFee > 0 && (
                <div className="flex justify-between text-[#4b5c56]">
                  <span>Cash on Delivery Fee</span>
                  <span className="font-medium">{formatPrice(codFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4b5c56]">
                <span>Shipping & Delivery</span>
                <span className="font-medium text-[var(--color-brand-ink)]">
                  {Number(order.shipping ?? 0) === 0 ? 'Free' : formatPrice(order.shipping)}
                </span>
              </div>
              {(isCancelled || cancelledAmount > 0) && (
                <>
                  <div className="flex justify-between text-[#4b5c56]">
                    <span>Original order total</span>
                    <span className="font-medium">{formatPrice(financial?.originalOrderTotal ?? ((order.total ?? 0) + cancelledAmount))}</span>
                  </div>
                  <div className="flex justify-between text-[#4b5c56]">
                    <span>Cancelled items</span>
                    <span className="font-medium">−{formatPrice(cancelledAmount)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-[#f0f2eb] pt-3 text-base font-bold text-[var(--color-brand-ink)]">
                <span>{isCancelled ? 'Amount due' : cancelledAmount > 0 ? 'Current order total' : 'Grand total'}</span>
                <span className="text-lg">{formatPrice(order.total ?? 0)}</span>
              </div>
            </div>
          </section>

          {/* Delivery & Payment Sidebar */}
          <div className="space-y-6">
            {/* Delivery Address */}
            <section className="rounded-2xl border border-[#e7e9df] bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-brand-ink)] border-b border-[#f0f2eb] pb-3">
                <MapPin size={18} />
                Delivery Address
              </h2>
              <div className="mt-3 text-xs leading-relaxed text-[#35473b]">
                <p className="mb-2 text-[11px] text-[#4b5c56]">
                  Delivery address recorded for this order. Changes to your saved addresses will not change this destination.
                </p>
                {shipping.name && <p className="font-bold text-sm text-[var(--color-brand-ink)]">{shipping.name}</p>}
                <p className="mt-1">
                  {[shipping.street, shipping.address1, shipping.address2, shipping.villageArea].filter(Boolean).join(', ') || 'Address on file'}
                </p>
                <p>
                  {[shipping.city, shipping.state, shipping.pincode, shipping.country || 'India'].filter(Boolean).join(', ')}
                </p>
                {shipping.phone && (
                  <p className="mt-2 flex items-center gap-1.5 font-medium text-[var(--color-brand-ink)]">
                    <Phone size={13} />
                    +91 {String(shipping.phone).slice(-10)}
                  </p>
                )}
              </div>
              {order.notes && (
                <div className="mt-3 rounded-xl bg-[#fafbf9] border border-[#e8ece3] p-2.5 text-xs text-[#4b5c56]">
                  <span className="font-bold text-[var(--color-brand-ink)]">Delivery Note: </span>
                  {order.notes}
                </div>
              )}
            </section>

            {/* Payment & Actions */}
            <section className="rounded-2xl border border-[#e7e9df] bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--color-brand-ink)] border-b border-[#f0f2eb] pb-3">
                <CreditCard size={18} />
                Payment Summary
              </h2>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#4b5c56]">Method:</span>
                  <span className="font-bold text-[var(--color-brand-ink)]">
                    {order.paymentMethod === 'PARTIAL'
                      ? `Partial payment (${advancePercentage}% online advance + balance on delivery)`
                      : order.paymentMethod === 'COD'
                        ? 'Cash on delivery'
                        : order.paymentMethod === 'PREPAID' ? 'Online payment' : order.paymentMethod || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4b5c56]">Payment Status:</span>
                  <span
                    className={`font-bold capitalize ${
                      ['PREPAID', 'PARTIALLY_PAID'].includes(String(order.financialStatus || '').toUpperCase())
                        ? 'text-green-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {cancelledUnpaidCod
                      ? 'No payment collected'
                      : ({ PENDING: 'Pending', PREPAID: 'Prepaid', PARTIALLY_PAID: 'Partially paid', FAILED: 'Failed' })[String(order.financialStatus || '').toUpperCase()] || order.financialStatus || 'Pending'}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-6 flex flex-col gap-2">
                <Link
                  to="/"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--color-brand-ink)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#2b533d]"
                  style={{ color: '#ffffff' }}
                >
                  Continue Shopping
                </Link>

                <Link to="/contact" className="text-center text-xs font-semibold text-[var(--color-brand-ink)] underline">
                  Contact support about this order
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
