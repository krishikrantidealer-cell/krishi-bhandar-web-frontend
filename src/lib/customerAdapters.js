import { extractProductImages, extractProductImageVariants } from './catalogAdapter.js'

const amount = (value, fallback = 0) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

export function getResponseData(response) {
  return response?.data ?? response
}

function normalizeAddress(address) {
  if (!address || typeof address !== 'object' || Array.isArray(address)) return address
  const { province, zip, ...canonical } = address
  return {
    ...canonical,
    name: address.name || [address.firstName, address.lastName].filter(Boolean).join(' '),
    phone: address.phoneNumber ?? address.phone ?? '',
    address1: address.addressLine1 ?? address.address1 ?? '',
    address2: address.addressLine2 ?? address.address2 ?? '',
    state: address.state ?? province ?? '',
    pincode: address.pincode ?? zip ?? '',
  }
}

function normalizeCustomer(customer) {
  if (!customer || typeof customer !== 'object' || Array.isArray(customer)) return customer
  return {
    ...customer,
    phone: customer.phoneNumber ?? customer.phone ?? '',
    defaultAddress: normalizeAddress(customer.defaultAddress),
    addresses: Array.isArray(customer.addresses) ? customer.addresses.map(normalizeAddress) : [],
  }
}

export function getCustomerFromResponse(response) {
  if (!response) return null
  const data = getResponseData(response)
  const candidate = response?.customer ?? data?.customer ?? data?.user ?? (data && !Array.isArray(data) ? data : null)
  return candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? normalizeCustomer(candidate) : null
}

function customerFacingOrderStatus(order) {
  if (order.tracking?.shipmentCancelled === true) return 'Shipment cancelled'
  const value = String(order.customerDisplayStatus || order.tracking?.status || order.overallStatus || order.status || 'PENDING')
  const labels = {
    ORDER_PLACED: 'Pending',
    PENDING: 'Pending',
    CONFIRMED: 'Processing',
    PROCESSING: 'Processing',
    SHIPPED: 'Shipped',
    OUT_FOR_DELIVERY: 'Out for delivery',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
    RTO: 'Returning to sender',
    RETURN_TO_ORIGIN: 'Returning to sender',
    DELIVERY_ISSUE: 'Delivery issue',
  }
  return labels[value.toUpperCase()] || value
}

export function getOrderFromResponse(response) {
  const data = getResponseData(response)
  const order = response?.order ?? data?.order ?? data
  if (!order || (!order._id && !order.name)) return null
  if (!order.financialSummary || !Array.isArray(order.items)) {
    return {
      ...order,
      status: customerFacingOrderStatus(order),
      financialStatus: order.customerDisplayPaymentStatus || order.payment?.status || order.financialStatus,
      paymentMethod: ({ PREPAID: 'Online', PARTIAL: 'Partial paid', COD: 'COD' })[String(order.payment?.paymentType || order.paymentMethod || '').toUpperCase()] || order.paymentMethod,
    }
  }
  const address = (snapshot) => snapshot && {
    ...snapshot,
    name: [snapshot.firstName, snapshot.lastName].filter(Boolean).join(' '),
    phone: snapshot.phoneNumber,
    address1: snapshot.addressLine1,
    address2: snapshot.addressLine2,
  }
  return {
    ...order,
    name: order.orderNumber,
    status: customerFacingOrderStatus(order),
    financialStatus: order.customerDisplayPaymentStatus || order.payment?.status,
    paymentMethod: ({ PREPAID: 'Online', PARTIAL: 'Partial paid', COD: 'COD' })[String(order.payment?.paymentType || '').toUpperCase()] || order.payment?.paymentType,
    total: order.financialSummary.currentOrderTotal,
    subtotal: order.financialSummary.grossMerchandiseValue,
    discountAmount: order.financialSummary.discountTotal,
    shipping: order.financialSummary.deliveryCharges,
    taxes: order.financialSummary.taxTotal,
    shippingAddress: address(order.shippingAddress),
    billingAddress: address(order.billingAddress),
    lineItems: order.items.map(item => ({
      ...item,
      name: item.productSnapshot?.title,
      image: item.productSnapshot?.imageObjectName,
      sku: item.variantSku,
      price: item.unitPrice,
      variantLabel: item.variantSnapshot?.label || item.productSnapshot?.variantLabel,
    })),
  }
}

export function getOrdersFromResponse(response) {
  const data = getResponseData(response)
  const orders = Array.isArray(response?.orders) ? response.orders
    : Array.isArray(data?.orders) ? data.orders
      : Array.isArray(data?.data) ? data.data
        : Array.isArray(data) ? data : []
  return orders.map(order => getOrderFromResponse({ order })).filter(Boolean)
}

export function checkoutOrderPayload({ items, shippingAddress, couponCode, note, paymentType, idempotencyKey, checkoutMode = 'CART', quoteId }) {
  return {
    paymentType,
    idempotencyKey,
    checkoutMode,
    ...(quoteId ? { quoteId } : {}),
    items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
    shippingAddress,
    billingAddress: { ...shippingAddress },
    couponCode,
    note,
  }
}

export function getCartFromResponse(response, products = []) {
  const data = getResponseData(response)
  const cart = response?.cart ?? data?.cart ?? data ?? {}
  const items = Array.isArray(cart.items) ? cart.items : []
  const normalizedItems = items.map((item) => {
    const productId = String(typeof item.productId === 'object' ? item.productId?._id || item.productId?.id || '' : item.productId || '')
    const product = products.find((entry) => entry.apiId === productId || entry.id === productId)
    const variantId = String(typeof item.variantId === 'object' ? item.variantId?._id || item.variantId?.id || '' : item.variantId || '')
    const variantSku = String(item.variant?.sku || item.variantSku || item.sku || '')
    const variants = Object.values(product?.variants || {})
    const variant = variantId
      ? variants.find((entry) => String(entry.id) === variantId)
      : variantSku
        ? variants.find((entry) => entry.sku === variantSku)
        : undefined
    const quantity = Math.max(1, amount(item.quantity, 1))
    const hasVariantIdentifier = Boolean(variantId || variantSku)
    const livePrice = item.available !== undefined ? amount(item.price) : variant?.price !== undefined
      ? Number(variant.price)
      : (hasVariantIdentifier ? amount(item.price) : (product?.price !== undefined ? Number(product.price) : amount(item.price)))
    const liveMrp = item.variant?.printedMrp !== undefined ? amount(item.variant.printedMrp) : variant?.mrp !== undefined
      ? Number(variant.mrp)
      : (hasVariantIdentifier ? 0 : (product?.mrp !== undefined ? Number(product.mrp) : 0))
    // Cart stock must be resolved from the exact catalog variant. A product-level
    // inStock flag or an invented fallback quantity cannot establish pack stock.
    const variantStock = Number(item.variant?.stock ?? variant?.stock)
    const hasKnownVariantStock = Number.isInteger(variantStock) && variantStock >= 0
    const inStock = item.available ?? (hasKnownVariantStock && variantStock >= quantity)
    const availableStock = hasKnownVariantStock ? variantStock : 0

    return {
      ...(product || {}),
      id: product?.id || productId || String(item._id || item.id || variantSku),
      apiId: productId || product?.apiId || '',
      name: item.product?.title || item.name || item.title || product?.name || 'Unavailable product',
      category: item.category || product?.category || '',
      image: item.product ? extractProductImages(item.product)[0] : item.image || product?.image || '',
      imageVariants: item.product ? extractProductImageVariants(item.product) : item.imageVariants || product?.imageVariants,
      size: item.variant?.label || item.variantTitle || item.option || item.pack || variant?.label || product?.size || 'Pack',
      price: livePrice,
      mrp: liveMrp,
      inStock,
      availableStock,
      lineTotal: item.lineTotal,
      quantity,
      variantId: variantId || variant?.id || '',
      variantSku: variantSku || variant?.sku || '',
      apiVariantKey: variantId || variantSku || variant?.id || '',
    }
  })

  return {
    items: normalizedItems,
    customerId: cart.customerId || '',
    couponCode: cart.couponCode || '',
    subtotal: cart.subtotal === null ? null : amount(cart.subtotal, normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)),
    discountAmount: amount(cart.discountAmount),
    total: cart.total === null ? null : amount(cart.total, normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)),
  }
}
