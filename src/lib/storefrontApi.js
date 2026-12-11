import { api } from './api'
import { extractBanners, extractCategories, extractCategory, extractCollection, extractCollections, extractPagination, extractProduct, extractProducts } from './catalogAdapter'

export async function getStoreProducts(options = {}) {
  const {
    page,
    limit,
    search,
    category,
    categoryId,
    collection,
    collectionId,
    status = 'active',
    sort,
    featured = false,
    buy1get1,
    technical = false,
    fetchAll = false,
  } = options

  // Full catalog fetch: used when explicitly requested OR called without query options
  // (Preserves exact backwards compatibility with App.jsx initial full catalogue loading)
  const isTargetedQuery = Boolean(
    page !== undefined ||
    limit !== undefined ||
    search ||
    category ||
    categoryId ||
    collection ||
    collectionId ||
    sort ||
    featured ||
    buy1get1 !== undefined ||
    technical
  )

  if (fetchAll || !isTargetedQuery) {
    const products = []
    let currentPage = 1
    let totalPages = 1

    do {
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: '250',
        compact: 'true',
        search: search || '',
        category: category || '',
        collection: collection || '',
        status: status || 'active',
        sort: sort || 'newest',
      })
      if (categoryId) query.set('categoryId', String(categoryId))
      if (collectionId) query.set('collectionId', String(collectionId))
      if (buy1get1) query.set('buy1get1', 'true')
      if (featured) query.set('featured', 'true')
      if (technical) query.set('technical', 'true')

      const response = await api.get(`/api/products?${query}`)
      products.push(...extractProducts(response))
      const pagination = extractPagination(response)
      totalPages = Math.max(currentPage, Number(pagination.pages) || 1)
      currentPage += 1
    } while (currentPage <= totalPages)

    return products
  }

  // Targeted query delegated directly to the backend
  const query = new URLSearchParams()
  if (page !== undefined) query.set('page', String(page))
  if (featured) query.set('featured', 'true')
  if (limit !== undefined) query.set('limit', String(limit))
  if (search) query.set('search', String(search))
  if (category) query.set('category', String(category))
  if (categoryId) query.set('categoryId', String(categoryId))
  if (collection) query.set('collection', String(collection))
  if (collectionId) query.set('collectionId', String(collectionId))
  if (status) query.set('status', String(status))
  if (sort) query.set('sort', String(sort))
  if (buy1get1) query.set('buy1get1', 'true')
  if (technical) query.set('technical', 'true')

  const response = await api.get(`/api/products?${query}`)
  const products = extractProducts(response)
  const pagination = extractPagination(response)

  return {
    products,
    data: products,
    total: Number(pagination.total) || products.length,
    page: Number(pagination.page) || Number(page) || 1,
    pages: Number(pagination.pages) || 1,
  }
}


export async function getStoreProduct(handle) {
  const response = await api.get(`/api/products/${encodeURIComponent(handle)}`)
  return extractProduct(response)
}

export async function getStoreProductsByCategory(categoryId, options = {}) {
  const { page = 1, limit = 50, sort, search, status = 'active' } = options
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  if (sort) query.set('sort', String(sort))
  if (search) query.set('search', String(search))
  if (status) query.set('status', String(status))

  const response = await api.get(`/api/products/category/${encodeURIComponent(categoryId)}?${query}`)
  const products = extractProducts(response)
  const pagination = extractPagination(response)

  products.total = Number(pagination.total) || products.length
  products.page = Number(pagination.page) || Number(page) || 1
  products.pages = Number(pagination.pages) || 1
  products.pagination = pagination

  return products
}

export const storefrontApi = {
  getProducts: getStoreProducts,
  getProduct: getStoreProduct,
  getProductsByCategory: getStoreProductsByCategory,
  getHomeSections: (signal) => api.get('/api/storefront/home-sections', { signal }),
  getCategories: async () => extractCategories(await api.get('/api/categories')),
  getCategory: async (idOrSlug) => extractCategory(await api.get(`/api/categories/${encodeURIComponent(idOrSlug)}`)),
  getCollections: async () => extractCollections(await api.get('/api/collections')),
  getCollection: async (slug) => extractCollection(await api.get(`/api/collections/${encodeURIComponent(slug)}`)),
  getBanners: async (type) => extractBanners(await api.get(`/api/banners${type ? `?type=${encodeURIComponent(type)}` : ''}`)),
  getCoupons: async ({ page = 1, limit = 100, status = 'active', search = '' } = {}) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit), status, search })
    const response = await api.get(`/api/coupons?${query}`)
    const rawRows = Array.isArray(response?.data) ? response.data : Array.isArray(response?.coupons) ? response.coupons : []
    const coupons = rawRows.map((c) => ({
      ...c,
      id: String(c._id || c.id || c.code),
      code: String(c.code || '').toUpperCase(),
      status: String(c.status || 'ACTIVE').toLowerCase(),
      valueType: String(c.valueType || 'PERCENTAGE').toLowerCase(),
      value: Number(c.value) || 0,
      minimumPurchase: Number(c.minimumPurchase) || 0,
      startDate: c.startDate || null,
      endDate: c.endDate || null,
    }))
    return { ...response, coupons, data: coupons }
  },
  getCoupon: (code) => api.get(`/api/coupons/${encodeURIComponent(code)}`),
  getBlogs: async ({ page = 1, size = 10, category, tag, featured } = {}) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) })
    if (category) query.set('category', category)
    if (tag) query.set('tag', tag)
    if (featured !== undefined) query.set('featured', String(featured))
    return api.get(`/api/blogs?${query}`)
  },
  getBlogCategories: () => api.get('/api/blogs/categories'),
  getBlogTags: () => api.get('/api/blogs/tags'),
  getBlog: (slug) => api.get(`/api/blogs/${encodeURIComponent(slug)}`),
  getReviews: (productId, { page = 1, limit = 10, rating, hasImages } = {}) => {
    const query = new URLSearchParams({ productId, page: String(page), limit: String(limit) })
    if (rating) query.set('rating', String(rating))
    if (hasImages !== undefined) query.set('hasImages', String(hasImages))
    return api.get(`/api/reviews?${query}`)
  },
  getSupportAndPolicies: () => api.get('/api/storefront/support'),
}
