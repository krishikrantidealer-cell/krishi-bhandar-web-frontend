import { api } from './api'
import { getCustomerSession } from './customerSession'

const customerApiBaseUrl = import.meta.env.VITE_CUSTOMER_API_BASE_URL !== undefined
  ? import.meta.env.VITE_CUSTOMER_API_BASE_URL
  : (import.meta.env.DEV ? '' : undefined)

const request = (method, path, body, token, headers) => {
  const options = { token, ...(headers ? { headers } : {}), ...(customerApiBaseUrl ? { baseUrl: customerApiBaseUrl } : {}) }
  return method === 'GET' || (method === 'DELETE' && body === undefined)
    ? api[method.toLowerCase()](path, options)
    : method === 'DELETE'
      ? api.delete(path, { ...options, body })
    : api[method.toLowerCase()](path, body, options)
}

const customerRequest = (method, path, body, headers) => request(method, path, body, getCustomerSession()?.token, headers)
const publicCustomerRequest = (method, path, body) => request(method, path, body)

export const customerApi = {
  sendOtp: (phone) => publicCustomerRequest('POST', '/api/auth/send-otp', { phone }),
  verifyOtp: (phone, otp) => publicCustomerRequest('POST', '/api/auth/verify-otp', { phone, otp }),
  loginWithPassword: (email, password) => publicCustomerRequest('POST', '/api/auth/customer-login', { email, password }),
  requestPasswordReset: (email) => publicCustomerRequest('POST', '/api/auth/password-reset/request', { email }),
  confirmPasswordReset: (email, token, password) => publicCustomerRequest('POST', '/api/auth/password-reset/confirm', { email, token, password }),
  logout: () => customerRequest('POST', '/api/auth/logout', {}, { 'X-CSRF-Token': getCustomerSession()?.csrfToken || '' }),
  logoutAll: () => customerRequest('POST', '/api/auth/logout-all', {}),

  getCurrentCustomer: () => customerRequest('GET', '/api/customers/me'),
  getCustomer: (customerId) => customerRequest('GET', `/api/customers/${encodeURIComponent(customerId)}`),
  updateCustomer: (customerId, details) => customerRequest('PUT', `/api/customers/${encodeURIComponent(customerId)}`, details),
  addAddress: (customerId, address) => customerRequest('POST', `/api/customers/${encodeURIComponent(customerId)}/addresses`, address),
  updateAddress: (customerId, addressId, address) => customerRequest('PATCH', `/api/customers/${encodeURIComponent(customerId)}/addresses/${encodeURIComponent(addressId)}`, address),
  deleteAddress: (customerId, addressId) => customerRequest('DELETE', `/api/customers/${encodeURIComponent(customerId)}/addresses/${encodeURIComponent(addressId)}`),

  getWishlist: () => customerRequest('GET', '/api/wishlist'),
  addWishlistProduct: (productId) => customerRequest('POST', '/api/wishlist', { productId }),
  removeWishlistProduct: (productId) => customerRequest('DELETE', `/api/wishlist/${encodeURIComponent(productId)}`),
  addWishlistItem: (item) => customerRequest('PUT', '/api/wishlist/items', item),
  removeWishlistItem: (item) => customerRequest('DELETE', '/api/wishlist/items', item),
  clearWishlist: () => customerRequest('DELETE', '/api/wishlist'),

  getCart: () => customerRequest('GET', '/api/cart'),
  getCartCount: () => customerRequest('GET', '/api/cart/count'),
  addCartItem: (item, idempotencyKey) => idempotencyKey
    ? api.post('/api/cart/items', item, {
      token: getCustomerSession()?.token,
      headers: { 'Idempotency-Key': idempotencyKey },
      ...(customerApiBaseUrl ? { baseUrl: customerApiBaseUrl } : {}),
    })
    : customerRequest('POST', '/api/cart/items', item),
  addCartItemsBulk: (items, idempotencyKey) => api.post('/api/cart/items/bulk', { items }, {
    token: getCustomerSession()?.token,
    headers: { 'Idempotency-Key': idempotencyKey },
    ...(customerApiBaseUrl ? { baseUrl: customerApiBaseUrl } : {}),
  }),
  migrateGuestCart: (items, idempotencyKey) => api.post('/api/cart/migrate', { items }, {
    token: getCustomerSession()?.token,
    headers: { 'Idempotency-Key': idempotencyKey },
    ...(customerApiBaseUrl ? { baseUrl: customerApiBaseUrl } : {}),
  }),
  updateCartItem: (variantIdOrSku, quantity) => customerRequest('PUT', `/api/cart/items/${encodeURIComponent(variantIdOrSku)}`, { quantity }),
  removeCartItem: (variantIdOrSku) => customerRequest('DELETE', `/api/cart/items/${encodeURIComponent(variantIdOrSku)}`),
  applyCoupon: (couponCode) => customerRequest('POST', '/api/cart/apply-coupon', { couponCode }),
  removeCoupon: () => customerRequest('DELETE', '/api/cart/coupon'),
  clearCart: () => customerRequest('DELETE', '/api/cart'),

  createRazorpayOrder: (order) => customerRequest('POST', '/api/orders/razorpay', order),
  createOrder: (order) => customerRequest('POST', '/api/orders', order),
  createCheckoutQuote: (quote) => customerRequest('POST', '/api/checkout/quote', quote),
  createFastrrSession: (quoteId) => customerRequest('POST', '/api/checkout/fastrr/session', { quoteId }),
  getOrder: (orderId) => customerRequest('GET', `/api/orders/${encodeURIComponent(orderId)}`),
  getOrderTracking: (orderId) => customerRequest('GET', `/api/orders/${encodeURIComponent(orderId)}/tracking`),
  requestOrderCancellation: (orderId, reason) => customerRequest('POST', `/api/orders/${encodeURIComponent(orderId)}/cancel-request`, { reason }),
  requestOrderReturn: (orderId, reason) => customerRequest('POST', `/api/orders/${encodeURIComponent(orderId)}/return-request`, { reason }),
  getCustomerOrders: (emailOrPhone, { page = 1, limit = 10 } = {}) => customerRequest(
    'GET',
    `/api/orders/customer/${encodeURIComponent(emailOrPhone)}?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
  ),
  getCouponByCode: (code) => publicCustomerRequest('GET', `/api/coupons/${encodeURIComponent(code)}`),

  getReviews: (productId, { page = 1, limit = 10, rating, hasImages } = {}) => {
    const query = new URLSearchParams({ productId, page: String(page), limit: String(limit) })
    if (rating) query.set('rating', String(rating))
    if (hasImages !== undefined) query.set('hasImages', String(hasImages))
    return publicCustomerRequest('GET', `/api/reviews?${query}`)
  },
  uploadReviewMedia: ({ images = [], video } = {}) => {
    const formData = new FormData()
    formData.append('folder', 'reviews')
    images.forEach((file) => formData.append('reviewImage', file))
    if (video) formData.append('video', video)
    return customerRequest('POST', '/api/upload', formData)
  },
  deleteReviewMedia: ({ images = [], video = '' } = {}) => customerRequest('DELETE', '/api/upload/reviews', { images, video }),
  submitReview: (review) => customerRequest('POST', '/api/reviews', review),
}
