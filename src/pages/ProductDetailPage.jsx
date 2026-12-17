import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Heart, ImagePlus, Minus, Plus, ShieldCheck, ShoppingCart, Star, Trash2, Truck, Video, X, ZoomIn } from 'lucide-react'
import { formatPrice } from '../features/products/formatPrice'
import ProductCarousel from '../features/products/components/ProductCarousel'
import { storefrontApi } from '../lib/storefrontApi'
import SafeHtml from '../components/ui/SafeHtml'
import { customerApi } from '../lib/customerApi'
import { getCustomerSession } from '../lib/customerSession'
import { wishlistItemKey } from '../features/wishlist/hooks/useWishlist'
import AddToCartModal from '../features/products/components/AddToCartModal'
import ProductImage from '../features/products/components/ProductImage'
import './ProductDetailPage.css'

const REVIEW_MB = 1_000_000
const MAX_REVIEW_IMAGE_BYTES = 5 * REVIEW_MB
const MAX_REVIEW_VIDEO_BYTES = 40 * REVIEW_MB
const MAX_REVIEW_MEDIA_BYTES = 15 * REVIEW_MB

function normalizeReview(review, key) {
  return {
    ...review,
    id: review._id || review.id || key,
    name: review.customerName || review.userName || review.name || 'Customer',
    text: review.comment || review.text || '',
    title: review.title || '',
    images: Array.isArray(review.images) ? review.images : [],
    video: review.video || '',
    isVerifiedBuyer: Boolean(review.isVerifiedBuyer),
    isVerifiedCustomer: Boolean(review.isVerifiedCustomer),
    date: review.createdAt ? new Date(review.createdAt).toLocaleDateString('en-IN') : '',
    rating: Math.min(5, Math.max(1, Number(review.rating) || 5)),
  }
}

const RELATED_COLLECTION_LINKS = [
  ['Browse All Micronutrient Fertilizers', ['micronutrients-fertilizers', 'micronutrient-fertilizers', 'micronutrients']],
  ['Shop Water Soluble Fertilizers', ['water-soluble-fertilizers', 'water-soluble-fertilizer']],
  ['Shop All Fertilizers', ['fertilizers', 'fertilizer']],
  ['Shop NPK Fertilizers', ['npk-fertilizers', 'npk']],
  ['Shop Bio Fertilizers', ['bio-fertilizers', 'bio-fertilizer']],
  ['Fertilizers for Tomato', ['fertilizer-for-tomato', 'fertilizers-for-tomato', 'tomato-fertilizers']],
  ['Fertilizers for Paddy', ['fertilizer-for-paddy', 'fertilizers-for-paddy', 'fertilizer-for-rice-paddy', 'paddy-fertilizers', 'rice-paddy']],
  ['Fertilizers for Cotton', ['fertilizer-for-cotton', 'fertilizers-for-cotton', 'cotton-fertilizers']],
  ['Fertilizers for Grapes', ['fertilizer-for-grapes', 'fertilizers-for-grapes', 'fertilizer-for-grape', 'grape-fertilizers']],
  ['Fertilizers for Vegetables', ['fertilizer-for-vegetables', 'fertilizers-for-vegetables', 'vegetable-fertilizers']],
]

function findCollectionPath(collections, aliases) {
  const targets = new Set(aliases)
  const matching = (item) => [item.slug, item.name, item.title]
    .some((value) => targets.has(String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')))
  for (const collection of collections) {
    if (matching(collection) && collection.slug) return `/collections/${encodeURIComponent(collection.slug)}`
    const subCollection = collection.subCollections?.find((item) => matching(item) && item.slug)
    if (subCollection) return `/collections/${encodeURIComponent(subCollection.slug)}`
  }
  return ''
}

function linkifyRelatedCollectionLabels(html, collections) {
  let output = String(html || '')
  for (const [label, aliases] of RELATED_COLLECTION_LINKS) {
    const href = findCollectionPath(collections, aliases)
    if (!href) continue
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const anchorRegex = new RegExp(`<a\\b[^>]*>\\s*${escaped}\\s*<\\/a>`, 'i')
    if (!anchorRegex.test(output)) {
      const labelRegex = new RegExp(`(?<!>)\\b${escaped}\\b(?!<\\/a>)`, 'g')
      output = output.replace(labelRegex, `<a href="${href}">${label}</a>`)
    }
  }
  return output
}

function extractProductFaqsFromHtml(html) {
  if (typeof DOMParser === 'undefined' || !html) return { html, faqs: [] }

  const parsed = new DOMParser().parseFromString(String(html), 'text/html')
  const candidates = Array.from(parsed.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,div,strong,b'))
    .filter((node) => /\bfaqs?\s*[:：]?\s*$/i.test((node.textContent || '').replace(/\s+/g, ' ').trim()))
    .sort((a, b) => a.textContent.length - b.textContent.length)
  const marker = candidates[0]
  if (!marker) return { html, faqs: [] }

  const markerBlock = marker.closest('h1,h2,h3,h4,h5,h6,p') || marker
  const extracted = []
  const nodesToRemove = [markerBlock]
  let current = null
  let sibling = markerBlock.nextElementSibling
  const flushCurrent = () => {
    if (current?.answer.length) extracted.push({ question: current.question, answer: current.answer.join(' ') })
    current = null
  }

  while (sibling) {
    const text = (sibling.textContent || '').replace(/\s+/g, ' ').trim()
    const isHeading = /^H[1-6]$/.test(sibling.tagName)
    const isQuestion = text.length <= 240 && /[?？]\s*$/.test(text)
      && (isHeading || sibling.querySelector('strong,b') || sibling.matches('p,strong,b'))
    if (isHeading && !isQuestion) break
    nodesToRemove.push(sibling)
    if (isQuestion) {
      flushCurrent()
      current = { question: text, answer: [] }
    } else if (current && text) {
      current.answer.push(text)
    }
    sibling = sibling.nextElementSibling
  }
  flushCurrent()
  if (!extracted.length) return { html, faqs: [] }

  nodesToRemove.forEach((node) => node.remove())
  return { html: parsed.body.innerHTML, faqs: extracted }
}

function RatingBadgeStar({ rating, uniqueId = 'badge' }) {
  const numericRating = Math.max(0, Math.min(5, Number(rating) || 0))
  let fillColor = '#16a34a' // Green
  const emptyColor = '#e5e7eb' // Gray unfilled
  let fillPercent = 100

  if (numericRating >= 4.5) {
    // Best rating: complete green
    fillColor = '#15803d'
    fillPercent = 100
  } else if (numericRating >= 3.0) {
    // Better but not best: partially filled with green based on score
    fillColor = '#16a34a'
    fillPercent = Math.min(100, Math.max(0, Math.round((numericRating / 5) * 100)))
  } else if (numericRating >= 2.0) {
    // Poor: partially filled with red
    fillColor = '#dc2626'
    fillPercent = Math.min(100, Math.max(0, Math.round((numericRating / 5) * 100)))
  } else if (numericRating > 0) {
    // Very poor: complete red
    fillColor = '#b91c1c'
    fillPercent = 100
  } else {
    // Zero / unrated: empty
    fillColor = '#9ca3af'
    fillPercent = 0
  }

  const gradId = `star-grad-${String(uniqueId).replace(/[^a-zA-Z0-9_-]/g, '_')}`

  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="rating-badge-star"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset={`${fillPercent}%`} stopColor={fillColor} />
          <stop offset={`${fillPercent}%`} stopColor={emptyColor} />
        </linearGradient>
      </defs>
      <polygon
        points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
        fill={`url(#${gradId})`}
        stroke={numericRating > 0 ? fillColor : '#d1d5db'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function ProductDetailPage({ products, categories = [], collections = [], cart = [], wishlist, onToggleWishlist, onAddToCart, onChangeQuantity, onBuyNow }) {
  const navigate = useNavigate()
  const { slug } = useParams()
  const location = useLocation()
  const [detail, setDetail] = useState(null)
  const [detailRetry, setDetailRetry] = useState(0)
  const currentDetail = detail?.slug === slug ? detail : null
  const apiProduct = currentDetail?.product
  const product = useMemo(() => {
    if (!apiProduct || apiProduct.category) return apiProduct
    const targetId = String(apiProduct.categoryId || '')
    if (!targetId) return apiProduct
    const category = categories.flatMap((item) => [item, ...(item.subCategories || [])])
      .find((item) => [item.id, item._id, item.slug].filter(Boolean).map(String).includes(targetId))
    return category?.name ? { ...apiProduct, category: category.name } : apiProduct
  }, [apiProduct, categories])
  const [selectedImage, setSelectedImage] = useState(null)
  const zoomDialog = useRef(null)
  const [zoomOpen, setZoomOpen] = useState(false)
  const gallery = product?.imageVariants || []
  const displayImage = gallery.find(image => image.id === selectedImage) || gallery[0]
  const [size, setSize] = useState(product?.size || '')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const [reviews, setReviews] = useState([])
  const [reviewStats, setReviewStats] = useState(null)
  const [reviewPage, setReviewPage] = useState(1)
  const [reviewPages, setReviewPages] = useState(1)
  const [reviewRatingFilter, setReviewRatingFilter] = useState('')
  const [reviewImagesOnly, setReviewImagesOnly] = useState(false)
  const [reviewsRevision, setReviewsRevision] = useState(0)
  const [reviewsListError, setReviewsListError] = useState('')
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [reviewNotice, setReviewNotice] = useState('')
  const [reviewEligibility, setReviewEligibility] = useState(null)
  const [eligibilityRetry, setEligibilityRetry] = useState(0)
  const customerToken = getCustomerSession()?.token
  const currentEligibility = reviewEligibility?.productId === product?.apiId && reviewEligibility?.token === customerToken
    ? reviewEligibility : null
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(0)
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [reviewImages, setReviewImages] = useState([])
  const [reviewVideo, setReviewVideo] = useState(null)
  const [activeReviewMedia, setActiveReviewMedia] = useState(null)
  const [isRatingDropdownOpen, setIsRatingDropdownOpen] = useState(false)
  const ratingDropdownRef = useRef(null)
  const reviewDialogRef = useRef(null)
  const imageInputRef = useRef(null)
  const videoInputRef = useRef(null)
  const reviewPreviewUrls = useRef(new Set())
  const selectedVariant = product?.variants?.[size]
  const selectedWishlistItem = {
    apiId: product?.apiId,
    selectedVariantId: selectedVariant?.id || '',
    selectedVariantSku: selectedVariant?.sku || '',
  }
  const selectedWishlistKey = wishlistItemKey(selectedWishlistItem)
  const isSelectedVariantWishlisted = wishlist.includes(selectedWishlistKey)
  const price = selectedVariant?.price ?? product?.price
  const mrp = selectedVariant?.mrp ?? product?.mrp
  const selectedStock = selectedVariant?.stock ?? product?.stock ?? 0
  const isInStock = selectedVariant ? selectedStock > 0 : product?.inStock !== false
  const activeVariantKey = String(selectedVariant?.id || selectedVariant?.sku || size || '')
  const cartLine = useMemo(() => {
    if (!product || !Array.isArray(cart)) return null
    return cart.find((item) => {
      if (String(item.id) !== String(product.id) && String(item.apiId || '') !== String(product.apiId || '')) {
        return false
      }
      const itemKey = String(item.variantId || item.variantSku || item.apiVariantKey || item.size || '')
      return activeVariantKey ? itemKey === activeVariantKey : item.size === size
    }) || null
  }, [cart, product, activeVariantKey, size])
  const cartQuantity = Number(cartLine?.quantity || 0)
  const relatedProducts = useMemo(() => product?.category
    ? products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 10)
    : [], [products, product])
  const categorySlug = categories.find((category) => category.name.toLowerCase() === product?.category?.toLowerCase())?.slug
    || (product?.category ? product.category.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') : '')

  const calculatedRating = useMemo(() => {
    if (reviewStats && typeof reviewStats.averageRating !== 'undefined') {
      const avg = Number(reviewStats.averageRating)
      const count = Number(reviewStats.totalReviews) || 0
      return {
        rating: isNaN(avg) ? 0 : Number(avg.toFixed(1)),
        count,
      }
    }
    if (reviews && reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0)
      return {
        rating: Number((sum / reviews.length).toFixed(1)),
        count: reviews.length,
      }
    }
    if (product && typeof product.rating !== 'undefined' && product.rating !== null) {
      return {
        rating: Number(Number(product.rating).toFixed(1)),
        count: Number(product.reviewsCount || product.reviewCount || 0),
      }
    }
    return {
      rating: 0,
      count: 0,
    }
  }, [reviewStats, reviews, product])

  const totalReviewCount = Number(reviewStats?.totalReviews ?? calculatedRating.count) || 0
  const averageReviewRating = Number(reviewStats?.averageRating ?? calculatedRating.rating) || 0
  const reviewDistribution = reviewStats?.distribution || {}
  const reviewMediaBytes = reviewImages.reduce((sum, item) => sum + item.file.size, reviewVideo?.file.size || 0)

  useEffect(() => {
    if (!product?.apiId || !customerToken) return undefined
    let active = true
    customerApi.getReviewEligibility(product.apiId)
      .then((response) => {
        if (active) setReviewEligibility({ productId: product.apiId, token: customerToken, canSubmit: response.eligibility?.canSubmit === true })
      })
      .catch(() => {
        if (active) setReviewEligibility({ productId: product.apiId, token: customerToken, error: true })
      })
    return () => { active = false }
  }, [product?.apiId, customerToken, reviewsRevision, eligibilityRetry])

  useEffect(() => {
    let isCurrent = true
    setDetail(null)
    storefrontApi.getProduct(slug)
      .then((item) => {
        if (!item) throw new Error('Invalid product response.')
        if (isCurrent) setDetail({ slug, product: item })
      })
      .catch((error) => {
        if (isCurrent) setDetail({ slug, error: error.status === 404 ? 'Product is no longer available.' : 'Could not load product details.', missing: error.status === 404 })
      })
    return () => { isCurrent = false }
  }, [slug, detailRetry])

  useEffect(() => {
    if (!product) return
    setSize(product.size)
    setSelectedImage(null)
    setDescriptionOpen(false)
  }, [product?.id])

  useEffect(() => {
    if (!product) return undefined
    const previousTitle = document.title
    const description = document.querySelector('meta[name="description"]')
    const previousDescription = description?.getAttribute('content')
    const baseTitle = product.metaTitle || product.name
    document.title = baseTitle.includes('Krishi Bhandar') ? baseTitle : `${baseTitle} – Krishi Bhandar`
    const nextDescription = product.metaDescription || product.summary || product.plainDescription || ''
    if (description && nextDescription) {
      description.setAttribute('content', nextDescription)
    }
    return () => {
      document.title = previousTitle
      if (description && previousDescription !== null) {
        description.setAttribute('content', previousDescription)
      }
    }
  }, [product])

  useEffect(() => {
    if (!product?.apiId) return
    let active = true
    setReviewsLoading(true)
    setReviewsListError('')
    setReviews([])
    storefrontApi.getReviews(product.apiId, {
      page: reviewPage, limit: 10, rating: reviewRatingFilter || undefined,
      hasImages: reviewImagesOnly || undefined,
    })
      .then((response) => {
        if (!active) return
        const rows = Array.isArray(response?.reviews) ? response.reviews : Array.isArray(response?.data?.reviews) ? response.data.reviews : []
        setReviews(rows.map((review, index) => normalizeReview(review, `${product.apiId}-${index}`)))
        setReviewStats(response?.stats || response?.data?.stats || null)
        const total = Number(response?.total ?? response?.data?.total ?? response?.stats?.totalReviews ?? response?.data?.stats?.totalReviews ?? rows.length) || 0
        setReviewPages(Math.max(1, Number(response?.pages ?? response?.data?.pages) || Math.ceil(total / 10)))
      })
      .catch((error) => { if (active) setReviewsListError(error.message || 'Could not load reviews.') })
      .finally(() => { if (active) setReviewsLoading(false) })
    return () => { active = false }
  }, [product?.apiId, reviewPage, reviewRatingFilter, reviewImagesOnly, reviewsRevision, customerToken])

  useEffect(() => {
    if (!isReviewModalOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !reviewSubmitting) setIsReviewModalOpen(false)
      if (event.key === 'Tab') {
        const controls = Array.from(reviewDialogRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])') || [])
          .filter((control) => control.getAttribute('type') !== 'file' && control.offsetParent !== null)
        if (!controls.length) return
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    reviewDialogRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isReviewModalOpen, reviewSubmitting])

  useEffect(() => {
    if (!activeReviewMedia) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActiveReviewMedia(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeReviewMedia])

  useEffect(() => {
    if (!isRatingDropdownOpen) return undefined
    const handleClickOutside = (event) => {
      if (ratingDropdownRef.current && !ratingDropdownRef.current.contains(event.target)) {
        setIsRatingDropdownOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsRatingDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isRatingDropdownOpen])

  useEffect(() => () => {
    reviewPreviewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    reviewPreviewUrls.current.clear()
  }, [])

  if (!currentDetail) {
    return <main className="section-shell py-16 text-center text-[var(--color-brand-muted)]" role="status">Loading product…</main>
  }
  if (!product) return <main className="section-shell py-16 text-center">
    <p role="alert">{currentDetail.error}</p>
    {currentDetail.missing ? <Link to="/#shop">Browse products</Link>
      : <button type="button" className="underline" onClick={() => setDetailRetry((value) => value + 1)}>Try again</button>}
  </main>

  const description = product.description || `${product.summary || product.detail}. Choose the pack size that suits your field and follow the directions, crop guidance, and safety instructions printed on the product label. Store and use the product as directed by the manufacturer.`
  const { html: descriptionWithoutFaq, faqs: embeddedFaqs } = extractProductFaqsFromHtml(linkifyRelatedCollectionLabels(description, collections))
  const specifications = {
    'Product name': product.name,
    Brand: product.brand || 'Not specified',
    ...(product.category ? { Category: product.category } : {}),
    ...(product.productType ? { 'Product type': product.productType } : {}),
    ...(product.subCategory ? { Formulation: product.subCategory } : {}),
    ...(product.targetCrops ? { 'Target crops': product.targetCrops } : {}),
    ...(product.dosage ? { 'Application / Dosage': product.dosage } : {}),
    'Pack sizes': product.sizes.join(', '),
    ...(product.specifications || {}),
  }
  const productFaqs = embeddedFaqs.length ? embeddedFaqs : [
    (() => {
      const overviewSource = (product.plainDescription || product.summary || '').trim()
      if (!overviewSource || overviewSource === product.category) return null
      const sentences = overviewSource.match(/[^.!?]+[.!?]+/g)
      let overviewAnswer = overviewSource
      if (sentences && sentences.length > 0) {
        overviewAnswer = sentences.map((sentence) => sentence.trim()).join(' ')
      }
      return { question: 'What should I know about this product?', answer: overviewAnswer }
    })(),
    product.sizes.length
      ? { question: 'Which pack sizes are available?', answer: product.sizes.join(', ') }
      : null,
    product.dosage
      ? { question: 'What dosage is listed for this product?', answer: product.dosage }
      : null,
    product.targetCrops
      ? { question: 'Which crops are listed for this product?', answer: product.targetCrops }
      : null,
    { question: `Is the ${size || 'selected'} pack in stock?`, answer: isInStock ? 'Yes, this pack is currently shown as in stock.' : 'This pack is currently shown as out of stock.' },
  ].filter(Boolean)
  const selectedProduct = {
    ...product,
    price,
    mrp,
    savings: mrp - price,
    selectedVariantId: selectedVariant?.id || '',
    selectedVariantSku: selectedVariant?.sku || '',
  }

  function handleDirectAdd() {
    if (!isInStock) return
    onAddToCart?.(selectedProduct, size, 1)
  }

  function handleBuyNow() {
    if (!isInStock || !selectedVariant?.id || !product?.apiId) return
    onBuyNow?.({
      productId: product.apiId,
      variantId: selectedVariant.id,
      quantity: cartQuantity > 0 ? cartQuantity : 1,
      name: product.name,
      size,
      price,
      image: product.image,
      imageVariants: product.imageVariants,
      paymentMethod: selectedVariant.paymentMethod,
      isPrepaidAllowed: selectedVariant.isPrepaidAllowed,
      isPartialPaymentAllowed: selectedVariant.isPartialPaymentAllowed,
      minimumPartialPaymentPercentage: selectedVariant.minimumPartialPaymentPercentage,
    })
  }

  function renderPurchaseActions() {
    return (
      <>
        {cartQuantity > 0 ? (
          <div className="detail-cart-stepper" role="group" aria-label="Cart quantity controls">
            <button
              type="button"
              className="detail-cart-step-btn"
              onClick={() => onChangeQuantity?.(cartLine.id || product.id, size, -1, activeVariantKey)}
              aria-label={cartQuantity <= 1 ? 'Remove from cart' : 'Decrease quantity'}
            >
              {cartQuantity <= 1 ? <Trash2 size={16} /> : <Minus size={16} />}
            </button>
            <span className="detail-cart-step-count">{cartQuantity} in cart</span>
            <button
              type="button"
              className="detail-cart-step-btn"
              disabled={selectedStock > 0 && cartQuantity >= selectedStock}
              onClick={() => onChangeQuantity?.(cartLine.id || product.id, size, 1, activeVariantKey)}
              aria-label="Increase quantity"
            >
              <Plus size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="detail-add-button"
            disabled={!isInStock}
            onClick={handleDirectAdd}
          >
            <ShoppingCart size={18} /> {isInStock ? 'Add to cart' : 'Out of stock'}
          </button>
        )}
        <button
          className="detail-buy-now-button"
          type="button"
          disabled={!isInStock || !selectedVariant?.id || !product?.apiId}
          onClick={handleBuyNow}
        >
          {isInStock ? 'Buy it now' : 'Out of stock'}
        </button>
      </>
    )
  }


  function revokeReviewPreview(url) {
    if (!url || !reviewPreviewUrls.current.has(url)) return
    URL.revokeObjectURL(url)
    reviewPreviewUrls.current.delete(url)
  }

  function clearReviewMedia() {
    reviewImages.forEach((item) => revokeReviewPreview(item.preview))
    if (reviewVideo?.preview) revokeReviewPreview(reviewVideo.preview)
    setReviewImages([])
    setReviewVideo(null)
    if (imageInputRef.current) imageInputRef.current.value = ''
    if (videoInputRef.current) videoInputRef.current.value = ''
  }

  function makeReviewPreview(file) {
    const preview = URL.createObjectURL(file)
    reviewPreviewUrls.current.add(preview)
    return preview
  }

  function addReviewImages(event) {
    const selected = Array.from(event.target.files || [])
    event.target.value = ''
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    const currentBytes = reviewImages.reduce((sum, item) => sum + item.file.size, reviewVideo?.file.size || 0)
    const nextImages = [...reviewImages]
    let totalBytes = currentBytes
    const problems = []

    for (const file of selected) {
      if (!allowedTypes.includes(file.type)) { problems.push(`${file.name}: use JPEG, PNG, or WebP.`); continue }
      if (file.size > MAX_REVIEW_IMAGE_BYTES) { problems.push(`${file.name}: image must be 5 MB or smaller.`); continue }
      if (nextImages.length >= 5) { problems.push('A review can include up to 5 images.'); break }
      if (totalBytes + file.size > MAX_REVIEW_MEDIA_BYTES) { problems.push('The total media selection must be 110 MB or smaller.'); break }
      totalBytes += file.size
      nextImages.push({ id: `${Date.now()}-${Math.random()}`, file, preview: makeReviewPreview(file) })
    }
    setReviewImages(nextImages)
    setReviewError(problems.join(' '))
  }

  function selectReviewVideo(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime']
    if (!allowedTypes.includes(file.type)) { setReviewError('Video format must be MP4, WebM, or MOV.'); return }
    if (file.size > MAX_REVIEW_VIDEO_BYTES) { setReviewError('Video must be 40 MB or smaller.'); return }
    const imageBytes = reviewImages.reduce((sum, item) => sum + item.file.size, 0)
    if (imageBytes + file.size > MAX_REVIEW_MEDIA_BYTES) { setReviewError('The total media selection must be 110 MB or smaller.'); return }
    if (reviewVideo?.preview) revokeReviewPreview(reviewVideo.preview)
    setReviewVideo({ file, preview: makeReviewPreview(file) })
    setReviewError('')
  }

  async function submitReview(event) {
    event.preventDefault()
    setReviewError('')
    setReviewNotice('')
    if (!product.apiId) { setReviewError('This product is missing its API ID, so a review cannot be submitted.'); return }
    if (!getCustomerSession()?.token) { setReviewError('Sign in with your verified phone number to submit a review.'); return }
    if (!reviewRating || reviewRating < 1 || reviewRating > 5) {
      setReviewError('Please select a star rating.')
      return
    }
    if (!reviewTitle.trim() || !reviewText.trim() || reviewText.trim().length < 10) {
      setReviewError('Enter a short title and a review of at least 10 characters.')
      return
    }
    if (reviewImages.length > 5 || reviewImages.some((item) => item.file.size > MAX_REVIEW_IMAGE_BYTES) || (reviewVideo && reviewVideo.file.size > MAX_REVIEW_VIDEO_BYTES) || reviewMediaBytes > MAX_REVIEW_MEDIA_BYTES) {
      setReviewError('The selected media exceeds the review upload limits.')
      return
    }
    setReviewSubmitting(true)
    let uploadedMedia = null
    try {
      let images = []
      let video = ''
      if (reviewImages.length || reviewVideo) {
        setReviewNotice('Uploading your review media…')
        const upload = await customerApi.uploadReviewMedia({
          images: reviewImages.map((item) => item.file),
          video: reviewVideo?.file,
        })
        images = Array.isArray(upload?.images) ? upload.images : Array.isArray(upload?.media?.images) ? upload.media.images : []
        video = upload?.video || upload?.media?.video || ''
        if (video && typeof video === 'object') video = video.url || ''
        uploadedMedia = { images, video }
        if (images.length !== reviewImages.length || (reviewVideo && !video)) {
          throw new Error('The upload response did not include every media URL. Please try again.')
        }
      }

      const payload = {
        productId: product.apiId,
        isAnonymous,
        rating: Number(reviewRating),
        title: reviewTitle.trim(),
        comment: reviewText.trim(),
        images,
        video,
      }
      await customerApi.submitReview(payload)
      setReviewEligibility({ productId: product.apiId, token: customerToken, canSubmit: false })
      clearReviewMedia()
      setReviewTitle('')
      setReviewText('')
      setReviewRating(0)
      setIsAnonymous(false)
      setIsReviewModalOpen(false)
      setReviewNotice('Thank you! Your review has been published.')
      setReviewPage(1)
      setReviewsRevision((value) => value + 1)
    } catch (error) {
      setReviewNotice('')
      if (uploadedMedia) {
        if (error.status) {
          try { await customerApi.deleteReviewMedia(uploadedMedia) }
          catch { setReviewError(`${error.message || 'Could not submit your review.'} Uploaded media cleanup failed; please contact support before retrying.`); return }
        } else {
          setReviewError('We could not confirm whether your review was saved. Your uploaded media was kept to avoid breaking a possibly saved review; please reload reviews before retrying.')
          return
        }
      }
      setReviewError(error.message || 'Could not submit your review.')
      if (error.code === 'REVIEW_ALREADY_EXISTS') {
        setReviewEligibility({ productId: product.apiId, token: customerToken, canSubmit: false })
        setIsReviewModalOpen(false)
      }
    } finally {
      setReviewSubmitting(false)
    }
  }

  return (
    <main className="product-detail-page">
      <div className="section-shell product-detail-shell">
        {(location.state?.from || categorySlug) && <Link
          className="collection-back"
          to={location.state?.from || `/collections/${categorySlug}`}
          onClick={(e) => {
            if (window.history.length > 1) {
              e.preventDefault()
              navigate(-1)
            }
          }}
        >
          <ArrowLeft size={17} /> Back{product.category ? ` to ${product.category}` : ''}
        </Link>}
        <div className="product-detail-layout">
          <div className="product-detail-image-wrapper">
            <div className={`product-detail-image product-${product.tone}`}>
              <button
                type="button"
                className={`detail-wishlist detail-wishlist-overlay ${isSelectedVariantWishlisted ? 'is-wishlisted' : ''}`}
                onClick={() => onToggleWishlist(selectedWishlistItem)}
                aria-label={isSelectedVariantWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart size={19} fill={isSelectedVariantWishlisted ? 'currentColor' : 'none'} />
              </button>
              {calculatedRating && (
                <a
                  href="#reviews"
                  className="product-detail-rating-pill"
                  aria-label={calculatedRating.count > 0
                    ? `Rated ${calculatedRating.rating.toFixed(1)} out of 5 stars from ${calculatedRating.count} reviews`
                    : 'No reviews yet. Click to write a review'}
                  onClick={(event) => {
                    event.preventDefault()
                    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                >
                  <span className="rating-pill-score">{calculatedRating.count > 0 ? calculatedRating.rating.toFixed(1) : '0.0'}</span>
                  <RatingBadgeStar rating={calculatedRating.rating} uniqueId={product.id || 'pdp'} />
                  <span className="rating-pill-count">({calculatedRating.count})</span>
                </a>
              )}
              <ProductImage image={displayImage} fallback={product.image} alt={displayImage?.alt || product.name}
                sizes="(max-width: 900px) 94vw, 45vw" fetchPriority="high" />
              {displayImage && <button type="button" className="product-image-zoom-button"
                onClick={() => { zoomDialog.current.showModal(); setZoomOpen(true) }}><ZoomIn size={15} aria-hidden="true" /> Zoom photo</button>}
            </div>
            {gallery.length > 1 && (
              <div className="product-thumbnail-strip mt-3 flex flex-wrap gap-2.5" role="tablist" aria-label="Product image gallery">
                {gallery.map((image, idx) => {
                  const isCurrent = displayImage?.id === image.id
                  return (
                    <button
                      key={image.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition-all duration-200 ${
                        isCurrent
                          ? 'border-[var(--color-brand-forest)] shadow-sm ring-2 ring-[var(--color-brand-forest)]/20'
                          : 'border-[var(--color-brand-border)] opacity-75 hover:opacity-100 hover:border-[var(--color-brand-forest)]/50'
                      }`}
                      onClick={() => setSelectedImage(image.id)}
                      aria-label={`View photo ${idx + 1}`}
                    >
                      <ProductImage image={image} usage="thumbnail" alt="" className="h-full w-full object-cover" />
                    </button>
                  )
                })}
              </div>
            )}
            <dialog ref={zoomDialog} className="product-image-zoom-dialog" aria-label="Enlarged product photo"
              onClose={() => setZoomOpen(false)}>
              <button type="button" autoFocus onClick={() => zoomDialog.current.close()}>Close</button>
              {zoomOpen && <ProductImage image={displayImage} usage="zoom" alt={displayImage?.alt || product.name} />}
            </dialog>
          </div>
          <section className="product-purchase-panel" aria-labelledby="product-detail-title">
            <span className="product-brand">{product.brand || 'KRISHI BHANDAR'}</span>
            {product.category && <span className="product-category">{product.category}</span>}
            <h1 id="product-detail-title">{product.name}</h1>
            <div className="detail-variant-group">
              <span className="detail-variant-title">Pack size</span>
              <div className="detail-variant-chips" role="radiogroup" aria-label="Pack size">
                {product.sizes.map((value) => {
                  const isSelected = value === size
                  const variant = product.variants?.[value]
                  const isVariantInStock = variant ? (variant.stock ?? 1) > 0 : true
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`detail-variant-chip ${isSelected ? 'is-selected' : ''} ${!isVariantInStock ? 'is-out-of-stock' : ''}`}
                      onClick={() => setSize(value)}
                    >
                      <span className="chip-label">{value}</span>
                      {!isVariantInStock && <span className="chip-stock-label">Out of stock</span>}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="detail-price">
              <strong>{formatPrice(price)}</strong>
              <s>{formatPrice(mrp)}</s>
              <span className="rounded-full bg-[#9C412B] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                {product.badge || (product.bogo ? 'BUY 1 GET 1' : `${selectedVariant?.discountPercentage || Math.round((1 - price / mrp) * 100)}% OFF`)}
              </span>
            </div>
            <p className="detail-price-note">
              Price shown for selected pack ({size}).
            </p>
            {selectedVariant && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                {selectedVariant.paymentMethod === 'ONLINE' ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
                    💳 Prepaid Payment Only
                  </span>
                ) : selectedVariant.paymentMethod === 'COD' ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                    💵 Cash on Delivery Available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                    ✓ COD &amp; Online Payment Available
                  </span>
                )}
              </div>
            )}
            <div className="detail-buy-row">
              {renderPurchaseActions()}
            </div>
            <div className="detail-delivery-banner" role="note" aria-label="Delivery information">
              <span className="detail-delivery-icon" aria-hidden="true"><Truck size={21} /></span>
              <span className="detail-delivery-copy">
                <b>Delivery Across India</b>
                <small>Guaranteed Delivery in 7–9 Days</small>
              </span>
            </div>
            <div className="detail-trust-list">
              <div><ShieldCheck /><span><b>Quality You Can Trust</b></span></div>
              <div><CheckCircle2 /><span><b>Secure Payments</b></span></div>
              <div><Truck /><span><b>{isInStock ? 'In stock, Ready to Ship' : 'Currently Out of Stock'}</b></span></div>
            </div>
          </section>
        </div>

        <div className="detail-info-grid">
          <section className="detail-info-section product-info-card">
            <h2>Product Description</h2>
            <SafeHtml className={`detail-description ${descriptionOpen ? 'is-expanded' : ''}`} html={descriptionWithoutFaq} />
            <button className="detail-expand-button" onClick={() => setDescriptionOpen((open) => !open)}>{descriptionOpen ? 'View less' : 'View more'} <ChevronDown className={descriptionOpen ? 'rotate' : ''} size={16} /></button>
          </section>

          <section className="detail-info-section product-info-card">
            <h2>Technical Details &amp; Specifications</h2>
            <dl className="specification-table">{Object.entries(specifications).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            {productFaqs.length > 0 && <section className="product-faq-section" aria-labelledby="product-faq-title">
              <h3 id="product-faq-title">FAQs</h3>
              <div className="product-faq-list">
                {productFaqs.map((faq, index) => <details className="product-faq-item" key={`${faq.question}-${index}`}>
                  <summary><span className="product-faq-label" aria-hidden="true">Q</span><span className="product-faq-question">{faq.question}</span><ChevronDown className="product-faq-chevron" size={18} aria-hidden="true" /></summary>
                  <div className="product-faq-answer"><span className="product-faq-label" aria-hidden="true">A</span><p>{faq.answer}</p></div>
                </details>)}
              </div>
            </section>}
          </section>
        </div>

        <section className="detail-info-section reviews-section" id="reviews">
          <div className="review-section-heading">
            <div><h2>Customer Reviews</h2></div>
            <span>{totalReviewCount} {totalReviewCount === 1 ? 'review' : 'reviews'}</span>
          </div>

          <div className="review-summary-card">
            <div className="review-summary-score">
              <strong>{averageReviewRating.toFixed(1)}</strong>
              <div className="review-summary-stars" aria-label={`${averageReviewRating.toFixed(1)} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={22} fill={star <= Math.round(averageReviewRating) ? 'currentColor' : 'none'} />)}
              </div>
              <span>Based on {totalReviewCount} customer {totalReviewCount === 1 ? 'review' : 'reviews'}</span>
            </div>
            <div className="review-rating-breakdown" aria-label="Review ratings breakdown">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(reviewDistribution[star] || 0)
                const percent = totalReviewCount ? (count / totalReviewCount) * 100 : 0
                const isActive = String(reviewRatingFilter) === String(star)
                return (
                  <button
                    type="button"
                    key={star}
                    className={`review-rating-row ${isActive ? 'is-active' : ''}`}
                    aria-pressed={isActive}
                    aria-label={`Filter by ${star} star reviews (${count})`}
                    onClick={() => {
                      setReviewRatingFilter(isActive ? '' : String(star))
                      setReviewPage(1)
                      setIsRatingDropdownOpen(false)
                    }}
                  >
                    <span>{star} <Star size={13} fill="currentColor" /></span>
                    <div className="review-rating-track" role="progressbar" aria-label={`${star} star reviews`} aria-valuemin="0" aria-valuemax={totalReviewCount} aria-valuenow={count}>
                      <span style={{ width: `${percent}%` }} />
                    </div>
                    <small>{count}</small>
                  </button>
                )
              })}
            </div>
            <button className="review-write-button" type="button"
              disabled={!product.apiId || Boolean(customerToken && (!currentEligibility || currentEligibility.canSubmit === false))}
              onClick={() => {
                if (currentEligibility?.error) {
                  setReviewEligibility(null)
                  setEligibilityRetry((value) => value + 1)
                  return
                }
                setReviewError(''); setReviewNotice(''); setIsReviewModalOpen(true)
              }}>
              {customerToken && currentEligibility?.canSubmit === false ? 'Already reviewed'
                : currentEligibility?.error ? 'Retry review check'
                  : customerToken && !currentEligibility ? 'Checking review…' : 'Write a Review'} <ArrowRight size={16} />
            </button>
          </div>

          {reviewNotice && <p className="review-section-notice" role="status">{reviewNotice}</p>}
          {product.apiId && (
            <div className="my-4 flex flex-wrap items-center gap-4 text-[length:var(--type-body-sm)] font-semibold text-[var(--color-brand-ink)]">
              <div className="review-rating-filter-wrap" ref={ratingDropdownRef}>
                <span className="review-rating-filter-label">Rating</span>
                <div className="review-rating-select">
                  <button
                    type="button"
                    className={`review-rating-trigger ${isRatingDropdownOpen ? 'is-open' : ''}`}
                    aria-haspopup="listbox"
                    aria-expanded={isRatingDropdownOpen}
                    onClick={() => setIsRatingDropdownOpen((open) => !open)}
                  >
                    <span>
                      {reviewRatingFilter
                        ? `${reviewRatingFilter} ${Number(reviewRatingFilter) === 1 ? 'star' : 'stars'}`
                        : 'All ratings'}
                    </span>
                    <ChevronDown size={14} className={isRatingDropdownOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                  </button>
                  {isRatingDropdownOpen && (
                    <ul className="review-rating-menu" role="listbox" aria-label="Filter reviews by rating">
                      {[
                        { value: '', label: 'All ratings' },
                        ...[5, 4, 3, 2, 1].map((rating) => ({
                          value: String(rating),
                          label: `${rating} ${rating === 1 ? 'star' : 'stars'}`,
                        })),
                      ].map((option) => {
                        const isSelected = String(reviewRatingFilter) === option.value
                        return (
                          <li
                            key={option.value || 'all'}
                            role="option"
                            aria-selected={isSelected}
                            tabIndex={0}
                            className={`review-rating-option ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => {
                              setReviewRatingFilter(option.value)
                              setReviewPage(1)
                              setIsRatingDropdownOpen(false)
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                setReviewRatingFilter(option.value)
                                setReviewPage(1)
                                setIsRatingDropdownOpen(false)
                              }
                            }}
                          >
                            {option.label}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-pressed={reviewImagesOnly}
                onClick={() => {
                  setReviewImagesOnly((prev) => !prev)
                  setReviewPage(1)
                }}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  reviewImagesOnly
                    ? 'border-[#1d422f] bg-[#1d422f] text-white'
                    : 'border-[#e2e8df] bg-white text-[#123b2a] hover:border-[#a8d5ad] hover:bg-[#f2f9f2]'
                }`}
              >
                <ImagePlus size={14} aria-hidden="true" />
                With photos
              </button>
            </div>
          )}
          {reviewsListError && <div><p role="alert">{reviewsListError}</p><button type="button" className="underline" onClick={() => setReviewsRevision((value) => value + 1)}>Retry reviews</button></div>}
          {reviewError && !isReviewModalOpen && <p className="review-section-error" role="alert">{reviewError}</p>}
          {reviewsLoading && <p className="reviews-loading" role="status">Loading reviews…</p>}
          {!reviewsLoading && !reviews.length && !reviewsListError && <p className="reviews-empty">{reviewRatingFilter || reviewImagesOnly ? 'No approved reviews match these filters.' : 'No approved reviews yet.'}</p>}
          {reviews.length > 0 && <>
            <div className="customer-review-list">
              {reviews.map((review) => <article key={review.id}>
                <div className="customer-review-meta">
                  <div className="flex flex-wrap items-center gap-2">
                    <b>{review.name}</b>
                    {review.isOwnReview && <span className="text-xs font-semibold">Your review</span>}
                    {review.isVerifiedCustomer && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                        <CheckCircle2 size={11} /> verified
                      </span>
                    )}
                    {review.isVerifiedBuyer && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                        <CheckCircle2 size={11} /> Verified Buyer
                      </span>
                    )}
                  </div>
                  <span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < review.rating ? 'currentColor' : 'none'} />)}</span>
                  <time>{review.date}</time>
                </div>
                {review.title && <h3>{review.title}</h3>}
                <p>{review.text}</p>
                {review.images.length > 0 && (
                  <div className="customer-review-images">
                    {review.images.map((imgUrl, index) => (
                      <button
                        key={`${imgUrl}-${index}`}
                        type="button"
                        className="customer-review-media-trigger"
                        onClick={() => setActiveReviewMedia({ type: 'image', url: imgUrl, alt: `Customer review photo ${index + 1}` })}
                        aria-label={`View customer review photo ${index + 1}`}
                      >
                        <img src={imgUrl} alt={`Customer review photo ${index + 1}`} loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
                {review.video && (
                  <button
                    type="button"
                    className="customer-review-video-trigger"
                    onClick={() => setActiveReviewMedia({ type: 'video', url: review.video, alt: 'Customer review video' })}
                    aria-label="Open customer review video"
                  >
                    <video className="customer-review-video" src={review.video} muted playsInline preload="metadata">
                      Your browser does not support video playback.
                    </video>
                    <span className="customer-review-video-badge">
                      <Video size={14} /> Watch video
                    </span>
                  </button>
                )}
              </article>)}
            </div>
            {reviewPages > 1 && <nav className="review-pagination" aria-label="Customer review pages"><button type="button" onClick={() => setReviewPage(reviewPage - 1)} disabled={reviewsLoading || reviewPage <= 1}>Previous</button><span>Page {reviewPage} of {reviewPages}</span><button type="button" onClick={() => setReviewPage(reviewPage + 1)} disabled={reviewsLoading || reviewPage >= reviewPages}>Next</button></nav>}
          </>}
        </section>

        {isReviewModalOpen && <div className="review-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !reviewSubmitting) setIsReviewModalOpen(false) }}>
          <section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-modal-title" aria-describedby="review-modal-description" tabIndex={-1} ref={reviewDialogRef}>
            <header className="review-modal-header"><div><h2 id="review-modal-title">Write a Review</h2><p id="review-modal-description">Your feedback helps other growers choose with confidence.</p></div><button type="button" className="review-modal-close" onClick={() => setIsReviewModalOpen(false)} disabled={reviewSubmitting} aria-label="Close review form"><X size={20} /></button></header>
            {!getCustomerSession()?.token ? <div className="review-modal-form"><p role="alert">Sign in with your verified phone number to submit a review.</p><button type="button" className="review-submit" onClick={() => navigate('/login')}>Sign in to continue <ArrowRight size={16} /></button></div> : <form className="review-modal-form" onSubmit={submitReview} noValidate>
              <div className="review-rating-picker" role="group" aria-label="Your rating">Your rating <span className="review-stars">{[1, 2, 3, 4, 5].map((star) => <button type="button" key={star} aria-label={`${star} star${star > 1 ? 's' : ''}`} aria-pressed={reviewRating === star} onClick={() => { setReviewRating(star); if (reviewError) setReviewError('') }}><Star size={22} fill={star <= reviewRating ? 'currentColor' : 'none'} /></button>)}</span></div>
              <label className="review-anonymous-option review-anonymous-label"><input type="checkbox" checked={isAnonymous} onChange={(event) => setIsAnonymous(event.target.checked)} /><span className="review-anonymous-text"><span>Post review as <strong>Anonymous</strong></span><small>Your name will not appear publicly. Only title and review are required.</small></span></label>
              {!isAnonymous && <p>Your review will use the name on your customer account.</p>}
              <label className="review-field">Review Title <span>*</span><input required maxLength={120} value={reviewTitle} onChange={(event) => setReviewTitle(event.target.value)} placeholder="What stood out to you?" /></label>
              <label className="review-field">Your Review <span>*</span><textarea required minLength={10} maxLength={2000} rows={4} value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="Share how the product worked for you…" /></label>

              <div className="review-media-picker">
                <div className="review-media-heading"><strong>Add photos or a video</strong><small>Optional · up to 5 photos and 1 video</small></div>
                <input ref={imageInputRef} className="review-file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addReviewImages} aria-label="Choose review photos" />
                <input ref={videoInputRef} className="review-file-input" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={selectReviewVideo} aria-label="Choose a review video" />
                <div className="review-media-actions"><button type="button" onClick={() => imageInputRef.current?.click()} disabled={reviewImages.length >= 5 || reviewSubmitting}><ImagePlus size={17} /> Add photos ({reviewImages.length}/5)</button><button type="button" onClick={() => videoInputRef.current?.click()} disabled={Boolean(reviewVideo) || reviewSubmitting}><Video size={17} /> {reviewVideo ? 'Video added' : 'Add video'}</button></div>
                {(reviewImages.length > 0 || reviewVideo) && <div className="review-media-previews">
                  {reviewImages.map((item, index) => <div className="review-media-preview" key={item.id}><img src={item.preview} alt={`Selected review photo ${index + 1}`} /><span>{(item.file.size / (1024 * 1024)).toFixed(1)} MB</span><button type="button" onClick={() => { revokeReviewPreview(item.preview); setReviewImages((current) => current.filter((image) => image.id !== item.id)) }} aria-label={`Remove photo ${index + 1}`}><Trash2 size={14} /></button></div>)}
                  {reviewVideo && <div className="review-video-preview"><video src={reviewVideo.preview} controls preload="metadata" /><div><span>{reviewVideo.file.name}</span><small>{(reviewVideo.file.size / (1024 * 1024)).toFixed(1)} MB</small></div><button type="button" onClick={() => { revokeReviewPreview(reviewVideo.preview); setReviewVideo(null) }} aria-label="Remove review video"><Trash2 size={14} /></button></div>}
                </div>}
                <small className="review-media-total">Selected media: {(reviewMediaBytes / REVIEW_MB).toFixed(1)} MB. JPEG, PNG, WebP up to 5 MB each. MP4, WebM, MOV up to 40 MB.</small>
              </div>

              {reviewError && <p className="review-modal-error" role="alert">{reviewError}</p>}{reviewNotice && <p className="review-modal-status" role="status">{reviewNotice}</p>}
              <footer className="review-modal-footer"><button type="button" className="review-cancel-button" onClick={() => setIsReviewModalOpen(false)} disabled={reviewSubmitting}>Cancel</button><button className="review-submit" type="submit" disabled={reviewSubmitting || !product.apiId}>{reviewSubmitting ? 'Submitting…' : 'Submit review'} <ArrowRight size={16} /></button></footer>
            </form>}
          </section>
        </div>}

        {relatedProducts.length > 0 && categorySlug && <section className="detail-related-section"><div className="review-section-heading"><div><h2>You may also like</h2></div><Link className="related-category-link" to={`/collections/${categorySlug}`}>More {product.category.toLowerCase()} <ArrowRight size={15} /></Link></div><ProductCarousel products={relatedProducts} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAddToCart={onAddToCart} label={`Related ${product.category} products`} className="detail-related-strip" /></section>}

        {activeReviewMedia && (
          <div
            className="review-media-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={activeReviewMedia.alt || 'Customer review media'}
            onClick={(event) => {
              if (event.target === event.currentTarget) setActiveReviewMedia(null)
            }}
          >
            <div className="review-media-lightbox-content">
              <button
                type="button"
                className="review-media-lightbox-close"
                onClick={() => setActiveReviewMedia(null)}
                aria-label="Close media viewer"
              >
                <X size={20} />
              </button>
              {activeReviewMedia.type === 'video' ? (
                <video
                  src={activeReviewMedia.url}
                  controls
                  autoPlay
                  playsInline
                  className="review-media-lightbox-video"
                >
                  Your browser does not support video playback.
                </video>
              ) : (
                <img
                  src={activeReviewMedia.url}
                  alt={activeReviewMedia.alt || 'Customer review photo'}
                  className="review-media-lightbox-image"
                />
              )}
            </div>
          </div>
        )}

        <AddToCartModal
          key={product.id}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          product={product}
          initialSize={size}
          initialQuantity={1}
          onConfirmAdd={async (items, idempotencyKey) => {
            if (Array.isArray(items)) {
              const result = await onAddToCart(items, idempotencyKey)
              if (result?.ok && items.length > 0) setSize(items[0].size)
              return result
            }
          }}
          onGoToCart={() => {
            setIsModalOpen(false)
            window.dispatchEvent(new CustomEvent('krishi:open-cart'))
          }}
        />
      </div>
      <div className="detail-mobile-sticky-bar" aria-label="Quick purchase actions">
        <div className="detail-mobile-sticky-price">
          <strong>{formatPrice(price)}</strong>
          <span>{size}</span>
        </div>
        <div className="detail-mobile-sticky-actions">
          {renderPurchaseActions()}
        </div>
      </div>
    </main>
  )
}
