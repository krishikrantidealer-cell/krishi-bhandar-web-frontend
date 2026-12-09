const toNumber = (value, fallback = 0) => {
  const parsed = Number(String(value ?? '').replace(/,/g, ''))
  return Number.isFinite(parsed) ? parsed : fallback
}

const firstValue = (...values) => {
  const found = values.find((value) => value !== undefined && value !== null && value !== '')
  return found !== undefined ? found : ''
}
const normalizedSlug = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
const hasCollection = (product, slug) => product.assignedCollections?.some?.((collection) =>
  normalizedSlug(typeof collection === 'string' ? collection : collection?.slug || collection?.name) === slug
)

function responseList(payload, resourceName) {
  const candidates = [
    payload?.[resourceName],
    payload?.data?.[resourceName],
    payload?.data,
    payload?.results,
    payload,
  ]
  return candidates.find(Array.isArray) || []
}

function imageUrl(product) {
  const image = firstValue(
    product.image,
    product.productImages?.[0]?.lowObjectName,
    product.productImages?.[0]?.midObjectName,
    product.productImages?.[0]?.originalObjectName,
    product.productImages?.[0]?.url,
    product.productImages?.[0]?.src,
    product.images?.[0]
  )
  if (typeof image === 'string') return image
  return firstValue(
    image?.originalObjectName,
    image?.midObjectName,
    image?.lowObjectName,
    image?.src,
    image?.original,
    image?.medium,
    image?.url,
    image?.low,
    '/placeholder.svg'
  )
}

export function extractProductImages(product) {
  const list = []
  const rawList = Array.isArray(product?.productImages) ? product.productImages : Array.isArray(product?.images) ? product.images : []
  for (const img of rawList) {
    if (typeof img === 'string' && img.trim()) {
      list.push(img.trim())
    } else if (img && typeof img === 'object') {
      const val = firstValue(
        img.midObjectName,
        img.originalObjectName,
        img.lowObjectName,
        img.url,
        img.src,
        img.original,
        img.medium,
        img.low
      )
      if (val) list.push(val)
    }
  }
  if (!list.length && product?.image) {
    const fallback = typeof product.image === 'string' ? product.image : firstValue(product.image?.src, product.image?.url)
    if (fallback) list.push(fallback)
  }
  return list.length ? list : ['/placeholder.svg']
}

export function extractProductImageVariants(product) {
  const entries = Array.isArray(product?.productImages) ? product.productImages
    : Array.isArray(product?.images) ? product.images : []
  return entries.flatMap((entry, index) => {
    const low = entry?.lowObjectName || entry?.low
    const mid = entry?.midObjectName || entry?.medium
    const original = entry?.originalObjectName || entry?.original || entry?.url || entry?.src
      || (typeof entry === 'string' ? entry.trim() : '')
    return low || mid || original
      ? [{ id: entry?._id || String(index), low, mid, original, widths: entry?.imageWidths, alt: entry?.altText }]
      : []
  })
}

export function decodeHtmlEntities(value) {
  const text = String(value ?? '')
  if (!text.includes('&')) return text
  if (typeof DOMParser !== 'undefined') {
    const document = new DOMParser().parseFromString(text, 'text/html')
    return (document.body.textContent || text).replace(/\s+/g, ' ').trim()
  }
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function plainTextFromHtml(value) {
  const html = String(value || '')
  if (typeof DOMParser === 'undefined') {
    return html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\s*(style|script|template|noscript)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim()
  }

  const document = new DOMParser().parseFromString(html, 'text/html')
  document.querySelectorAll('style, script, template, noscript').forEach((node) => node.remove())
  return (document.body.textContent || '').replace(/\s+/g, ' ').trim()
}

function cleanProductLead(html, maxLength = 220) {
  if (!html) return ''
  let text = String(html).replace(/<!--[\s\S]*?-->/g, '')
  text = text.replace(/<\s*(style|script|template|noscript)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, ' ')

  const pMatches = Array.from(text.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)).map((m) => m[1])
  let candidate = ''
  for (const rawP of pMatches) {
    let clean = rawP
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim()
    if (clean.length >= 25) {
      clean = clean.replace(/^(?:What is [^?]+\?|Product Overview:?)\s*/i, '')
      candidate = clean
      break
    }
  }
  if (!candidate) {
    candidate = text
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim()
    candidate = candidate.replace(/^(?:What is [^?]+\?|Product Overview:?)\s*/i, '')
  }
  if (!candidate) return ''
  if (candidate.length <= maxLength) return candidate
  const sentence = candidate.slice(0, maxLength).match(/^.+?[.!?](?:\s|$)/)
  if (sentence && sentence[0].trim().length >= 50) return sentence[0].trim()
  const lastSpace = candidate.slice(0, maxLength - 1).lastIndexOf(' ')
  return (lastSpace > 50 ? candidate.slice(0, lastSpace) : candidate.slice(0, maxLength - 1)).trim() + '…'
}

function extractTargetCrops(desc) {
  const text = String(desc || '')
  const match = text.match(/<strong>\s*(?:CROPS|Target Crops|Crops)\s*:\s*<\/strong>\s*([^<\n]+)/i)
    || text.match(/(?:CROPS|Target Crops|Crops)\s*:\s*([^<\n]+)/i)
  return match && match[1] ? decodeHtmlEntities(match[1].trim()) : ''
}

function extractDosage(desc) {
  const text = String(desc || '')
  const match = text.match(/<strong>\s*(?:Dosage|Preventive Application|Recommended Dose)\s*:\s*<\/strong>\s*([^<\n]+)/i)
    || text.match(/(?:Dosage|Preventive Application|Recommended Dose)\s*:\s*([^<\n]+)/i)
  return match && match[1] ? decodeHtmlEntities(match[1].trim()) : ''
}

function productSummary(description, maxLength = 148) {
  const text = plainTextFromHtml(description)
  if (text.length <= maxLength) return text

  const firstSentence = text.match(/^.{36,}?[.!?](?:\s|$)/)?.[0]?.trim()
  const summary = firstSentence && firstSentence.length <= maxLength ? firstSentence : text
  return summary.length <= maxLength ? summary : `${summary.slice(0, maxLength - 1).trimEnd()}…`
}

function normalizeVariant(variant = {}, index = 0) {
  const label = decodeHtmlEntities(String(firstValue(variant.label, variant.option, variant.title, variant.name, '')))
  const price = toNumber(firstValue(variant.displayRate, variant.price, variant.rate))
  const mrp = toNumber(firstValue(variant.printedMrp, variant.compare_at_price, variant.compareAtPrice, variant.mrp, variant.compare_at_price_min), price)
  const savings = Math.max(0, mrp - price)
  const percentOff = mrp > 0 ? Math.round((savings / mrp) * 100) : 0
  return {
    id: firstValue(variant._id, variant.id, variant.variantId),
    sku: firstValue(variant.sku, variant.variantSku, ''),
    label,
    price,
    mrp,
    savings,
    discountPercentage: toNumber(firstValue(variant.discountPercentage, percentOff), percentOff),
    discountOnMrpRs: toNumber(firstValue(variant.discountOnMrpRs, savings), savings),
    stock: toNumber(firstValue(variant.stock, variant.inventory_quantity), 0),
    isDefault: Boolean(variant.isDefault),
    isActive: variant.isActive !== false,
    displayOrder: toNumber(variant.displayOrder, index),
    packSize: toNumber(variant.packSize, 0),
    packSizeUnit: String(firstValue(variant.packSizeUnit, '')),
    packQuantity: toNumber(variant.packQuantity, 1),
    productWeight: toNumber(variant.productWeight, 0),
    productWeightUnit: String(firstValue(variant.productWeightUnit, 'g')),
    dimensions: variant.dimensions && typeof variant.dimensions === 'object' ? {
      length: toNumber(variant.dimensions.length, 0),
      width: toNumber(variant.dimensions.width, 0),
      height: toNumber(variant.dimensions.height, 0),
      unit: String(variant.dimensions.unit || 'cm'),
    } : null,
    gstPercentage: toNumber(variant.gstPercentage, 0),
    pricePerBaseUnit: toNumber(variant.pricePerBaseUnit, 0),
    paymentMethod: variant.paymentMethod || 'BOTH',
    isPrepaidAllowed: variant.isPrepaidAllowed !== false,
    isPartialPaymentAllowed: variant.isPartialPaymentAllowed !== false,
    minimumPartialPaymentPercentage: toNumber(variant.minimumPartialPaymentPercentage, 10),
    codCharge: toNumber(variant.codCharge, 0),
  }
}

let globalCategoryLookup = new Map()

export function setCategoryLookup(categories = []) {
  globalCategoryLookup = new Map()
  for (const cat of categories) {
    if (!cat) continue
    if (cat.id) globalCategoryLookup.set(String(cat.id), cat)
    if (cat._id) globalCategoryLookup.set(String(cat._id), cat)
    if (cat.slug) globalCategoryLookup.set(String(cat.slug), cat)
    if (Array.isArray(cat.subCategories)) {
      for (const sub of cat.subCategories) {
        if (!sub) continue
        if (sub.id) globalCategoryLookup.set(String(sub.id), sub)
        if (sub._id) globalCategoryLookup.set(String(sub._id), sub)
        if (sub.slug) globalCategoryLookup.set(String(sub.slug), sub)
      }
    }
  }
}

export function normalizeProduct(product) {
  const variants = (Array.isArray(product.variants) ? product.variants : []).map(normalizeVariant)
  const sizes = variants.map((variant) => variant.label).filter(Boolean)
  const primaryVariant = variants.find((variant) => variant.isDefault && variant.label)
    || variants.find((variant) => variant.label)
    || normalizeVariant({
      title: 'Default',
      displayRate: product.displayRate,
      price: product.price,
      printedMrp: product.printedMrp,
      compare_at_price: firstValue(product.compare_at_price, product.compareAtPrice)
    })
  const name = decodeHtmlEntities(String(firstValue(product.title, product.name, product.handle, 'Product')))
  const primaryCategoryId = firstValue(
    product.categoryId?._id,
    product.categoryId?.id,
    typeof product.categoryId === 'string' ? product.categoryId : ''
  )
  const resolvedCategory = globalCategoryLookup.get(String(primaryCategoryId))
  const categoryValue = firstValue(
    resolvedCategory?.name,
    product.categoryId?.name,
    product.product_type,
    product.productType,
    product.category,
    product.categoryName,
    Array.isArray(product.categories) ? product.categories[0] : undefined,
  )
  const category = decodeHtmlEntities(String(typeof categoryValue === 'object'
    ? firstValue(categoryValue?.name, categoryValue?.title, '')
    : firstValue(categoryValue, '')))
  const description = String(firstValue(product.description, product.bodyHtml, product.detail, ''))
  const plainDescription = plainTextFromHtml(description)
  const summary = cleanProductLead(description) || productSummary(plainDescription)
  const targetCrops = extractTargetCrops(description)
  const dosage = extractDosage(description)
  const productType = product.productType && product.productType !== 'General' ? decodeHtmlEntities(product.productType) : ''
  const subCategory = product.subCategory ? decodeHtmlEntities(product.subCategory) : null
  const variantMap = Object.fromEntries(variants.map((variant) => [variant.label, variant]))

  const categoryIds = (Array.isArray(product.categoryIds) ? product.categoryIds : [])
    .map((item) => (typeof item === 'object' ? item?._id || item?.id || item?.slug : String(item)))
    .filter(Boolean)
  if (primaryCategoryId && !categoryIds.includes(primaryCategoryId)) {
    categoryIds.push(primaryCategoryId)
  }
  const categorySlugs = [
    normalizedSlug(resolvedCategory?.slug),
    normalizedSlug(product.categoryId?.slug),
    normalizedSlug(product.categoryId?.name),
    ...((Array.isArray(product.categoryIds) ? product.categoryIds : []).flatMap((item) => [
      normalizedSlug(item?.slug),
      normalizedSlug(item?.name),
      normalizedSlug(typeof item === 'string' ? item : ''),
    ])),
    normalizedSlug(category),
  ].filter(Boolean)

  const brand = decodeHtmlEntities(String(firstValue(product.brandName, product.brand, product.vendor, '')))
  const technicalName = decodeHtmlEntities(String(firstValue(product.technicalName, '')))
  const hsnCode = String(firstValue(product.hsnCode, ''))
  const refundPolicy = product.refundPolicy && typeof product.refundPolicy === 'object' ? {
    isApplicable: Boolean(product.refundPolicy.isApplicable),
    returnWindowDays: toNumber(product.refundPolicy.returnWindowDays, 0),
  } : { isApplicable: false, returnWindowDays: 0 }

  return {
    id: String(firstValue(product.handle, product.slug, product._id, product.id, name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))),
    apiId: String(firstValue(product._id, product.id, product.productId, '')),
    slug: String(firstValue(product.slug, product.handle, '')),
    hsnCode,
    refundPolicy,
    isFeatured: Boolean(product.isFeatured),
    name,
    metaTitle: decodeHtmlEntities(String(firstValue(product.metaTitle, product.seoTitle, ''))),
    metaDescription: decodeHtmlEntities(String(firstValue(product.metaDescription, product.seoDescription, ''))),
    detail: summary,
    summary,
    plainDescription,
    description,
    category,
    categoryId: primaryCategoryId || '',
    categoryIds,
    categorySlugs: [...new Set(categorySlugs)],
    brand,
    technicalName,
    specifications: {
      ...(technicalName ? { 'Active ingredient': technicalName } : {}),
      ...(brand ? { Brand: brand } : {}),
      ...(hsnCode ? { 'HSN code': hsnCode } : {}),
      ...(refundPolicy.isApplicable ? { 'Return policy': `${refundPolicy.returnWindowDays} Days Returnable` } : { 'Return policy': 'Non-returnable' }),
      ...(product.specifications || {})
    },
    averageRating: toNumber(firstValue(product.averageRating, product.rating), 0),
    rating: toNumber(firstValue(product.averageRating, product.rating), 0),
    totalReviews: toNumber(firstValue(product.totalReviews, product.reviewsCount, product.reviewCount), 0),
    reviewsCount: toNumber(firstValue(product.totalReviews, product.reviewsCount, product.reviewCount), 0),
    productType,
    subCategory,
    targetCrops,
    dosage,
    image: imageUrl(product),
    images: extractProductImages(product),
    imageVariants: extractProductImageVariants(product),
    tone: 'sage',
    price: primaryVariant.price,
    mrp: primaryVariant.mrp,
    savings: primaryVariant.savings,
    size: primaryVariant.label || 'Default',
    pack: primaryVariant.label || 'Default',
    sizes: sizes.length ? [...new Set(sizes)] : ['Default'],
    variants: variantMap,
    variantsList: variants,
    bestSeller: Boolean(
      product.bestSeller ||
      product.best_seller ||
      product.tags?.some?.((tag) => String(tag).toLowerCase() === 'bestseller') ||
      hasCollection(product, 'best-sellers')
    ),
    bogo: Boolean(product.buy1get1 || product.bogo || hasCollection(product, 'buy-1-get-1')),
    badge: product.badge || '',
    tags: Array.isArray(product.tags) ? product.tags : [],
    assignedCollections: Array.isArray(product.assignedCollections) ? product.assignedCollections : [],
    stock: primaryVariant.stock,
    inStock: product.inStock ?? primaryVariant.stock > 0,
  }
}

export function extractProducts(payload) {
  return responseList(payload, 'products').map(normalizeProduct)
}

export function extractProduct(payload) {
  const product = payload?.product || payload?.data?.product || payload?.data || payload
  return product && typeof product === 'object' && !Array.isArray(product)
    ? normalizeProduct(product)
    : null
}

export function extractPagination(payload) {
  return payload?.pagination || payload?.data?.pagination || payload?.meta || {
    page: payload?.page ?? payload?.data?.page,
    pages: payload?.pages ?? payload?.data?.pages,
    total: payload?.total ?? payload?.data?.total,
  }
}

export function extractCategories(payload) {
  return responseList(payload, 'categories').map((category) => {
    const rawImg = typeof category.image === 'string' ? category.image : category.image?.src || category.image?.original || category.image?.url
    const mainImage = firstValue(category.mainImage, category.iconImage, '')
    const image = firstValue(rawImg, category.imageUrl, mainImage, category.bannerImage, '')
    const bannerImage = firstValue(category.bannerImage, category.imageUrl, rawImg, '')
    const title = decodeHtmlEntities(String(firstValue(category.title, category.bannerTitle, category.name, 'Category')))
    const name = decodeHtmlEntities(String(firstValue(category.name, category.title, category.handle, 'Category')))

    return {
      ...category,
      id: String(firstValue(category._id, category.id, category.handle, '')),
      name,
      title,
      slug: String(firstValue(category.slug, category.handle, category._id, '')),
      description: decodeHtmlEntities(String(firstValue(category.description, ''))),
      image,
      imageUrl: image,
      mainImage,
      bannerImage,
      cataloguePdf: firstValue(category.cataloguePdf, ''),
      displayOrder: toNumber(category.displayOrder, 0),
      isActive: category.isActive !== false,
      productsCount: toNumber(firstValue(category.productsCount, category.products_count), 0),
      subCategories: Array.isArray(category.subCategories) ? category.subCategories.map((sub) => ({
        ...sub,
        id: String(firstValue(sub._id, sub.id, sub.slug, '')),
        name: decodeHtmlEntities(String(sub.name || '')),
        slug: String(firstValue(sub.slug, sub.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-'), '')),
        displayOrder: toNumber(sub.displayOrder, 0),
        isActive: sub.isActive !== false,
        bannerTitle: decodeHtmlEntities(String(sub.bannerTitle || sub.name || '')),
        bannerImage: firstValue(sub.bannerImage, ''),
      })) : [],
    }
  })
}

export function extractCategory(payload) {
  const category = payload?.category || payload?.data?.category || payload?.data || payload
  if (!category?._id && !category?.id) return null
  const parent = extractCategories({ categories: [category] })[0]
  const selected = parent.subCategories.find((item) => item.id === String(payload?.subCategory?._id))
  return selected ? { ...selected, title: selected.name, parent } : parent
}

export function extractCollections(payload) {
  return responseList(payload, 'collections').filter((item) => item.isActive !== false).map((collection) => ({
    ...collection,
    id: String(firstValue(collection._id, collection.id, collection.slug, '')),
    name: decodeHtmlEntities(String(firstValue(collection.name, collection.title, collection.slug, 'Collection'))),
    title: decodeHtmlEntities(String(firstValue(collection.bannerTitle, collection.name, collection.title, collection.slug, 'Collection'))),
    slug: String(firstValue(collection.slug, collection.handle, collection._id, '')),
    description: decodeHtmlEntities(String(firstValue(collection.description, ''))),
    image: firstValue(collection.bannerImage, collection.stripBanner, ''),
    bannerImage: firstValue(collection.bannerImage, collection.stripBanner, ''),
    priority: toNumber(collection.priority, 0),
    isActive: collection.isActive !== false,
    productsCount: toNumber(collection.productsCount, 0),
    count: collection.count || `${toNumber(collection.productsCount, 0)} Products`,
    subCollections: Array.isArray(collection.subCollections) ? collection.subCollections.filter((sub) => sub.isActive !== false).map((sub) => ({
      ...sub,
      id: String(firstValue(sub._id, sub.id, sub.slug, '')),
      name: decodeHtmlEntities(String(sub.name || '')),
      slug: String(firstValue(sub.slug, sub.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-'), '')),
      image: firstValue(sub.image, sub.bannerImage, ''),
      productsCount: toNumber(firstValue(sub.productsCount, sub.count), 0),
      count: sub.count || `${toNumber(firstValue(sub.productsCount, sub.count), 0)} Products`,
      isActive: sub.isActive !== false,
    })) : [],
  }))
}

export function extractCollection(payload) {
  const collection = payload?.collection || payload?.data?.collection || payload?.data || payload
  if (!collection?._id && !collection?.id) return null
  const parent = extractCollections({ collections: [collection] })[0]
  const selected = parent?.subCollections.find((item) => item.id === String(payload?.subCollection?._id))
  return selected ? { ...selected, title: selected.name, parent } : parent
}

export function extractBanners(payload) {
  return responseList(payload, 'banners')
    .filter((banner) => banner.isActive !== false)
    .sort((a, b) => toNumber(a.displayOrder ?? a.order) - toNumber(b.displayOrder ?? b.order))
    .map((banner) => {
      const img = firstValue(banner.imageUrl, banner.image, banner.imageUrlMedium, '')
      const imgMedium = firstValue(banner.imageUrlMedium, banner.imageUrl, banner.image, '')
      return {
        ...banner,
        id: String(firstValue(banner._id, banner.id, '')),
        linkType: String(banner.linkType || 'NONE').toLowerCase(),
        externalUrl: String(banner.externalUrl || '').trim(),
        title: decodeHtmlEntities(String(firstValue(banner.title, banner.name, ''))),
        imageUrl: img,
        imageUrlMedium: imgMedium,
      }
    })
}
