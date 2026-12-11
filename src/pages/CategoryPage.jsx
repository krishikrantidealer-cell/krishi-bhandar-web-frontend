import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Leaf } from 'lucide-react'
import Button from '../components/ui/Button'
import ProductGrid from '../features/products/components/ProductGrid'
import { storefrontApi } from '../lib/storefrontApi'
import BannerImage from '../components/ui/BannerImage'

const normalized = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
const legacyCategorySlugs = { 'growth-promoters': 'pgrs', 'bio-fungicide': 'bio-fungicides', 'buy-one-get-one-free': 'buy-1-get-1', bogo: 'buy-1-get-1' }

export default function CategoryPage({ banners = [], ProductCard, wishlist, onToggleWishlist, onAddToCart }) {
  const { pathname } = useLocation()
  const { slug } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const pageValue = Number(searchParams.get('page'))
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1
  const sort = 'newest'
  const requestedCategory = searchParams.get('category')
  const requestedSubcategory = searchParams.get('subcategory')
  const canonicalSlug = legacyCategorySlugs[slug] || slug
  const bestSellers = canonicalSlug === 'best-sellers'
  const bogoCollection = canonicalSlug === 'buy-1-get-1'
  const collectionRoute = pathname.startsWith('/collections/')
  const routeKey = `${pathname}:${canonicalSlug}:${requestedSubcategory || ''}`
  const [detail, setDetail] = useState(null)
  const [detailRetry, setDetailRetry] = useState(0)
  const currentDetail = detail?.key === routeKey ? detail : null
  const pageData = currentDetail?.data
  const detailType = currentDetail?.type
  const detailId = pageData?.id
  const subCollection = detailType === 'collection' ? pageData?.parent : null
  const [categoryApiProducts, setCategoryApiProducts] = useState(null)
  const [categoryProductsLoading, setCategoryProductsLoading] = useState(false)
  const [productError, setProductError] = useState('')
  const [retry, setRetry] = useState(0)
  const [pagination, setPagination] = useState(null)

  useEffect(() => {
    let active = true
    setDetail(null)
    async function loadDetail() {
      let type = collectionRoute ? 'collection' : 'category'
      try {
        let data
        if (collectionRoute) {
          try {
            data = await storefrontApi.getCollection(canonicalSlug)
          } catch (error) {
            if (error.status !== 404) throw error
            type = 'category' // Older storefront links used /collections for categories.
          }
        }
        if (type === 'category') data = await storefrontApi.getCategory(canonicalSlug)
        if (!data) throw new Error('Invalid catalog detail response')
        if (type === 'category' && requestedSubcategory) {
          const child = data.subCategories?.find((item) => item.isActive !== false &&
            (item.id === requestedSubcategory || item.slug === requestedSubcategory))
          if (!child) throw Object.assign(new Error('Subcategory not found'), { status: 404 })
          data = { ...child, title: child.name, parent: data }
        }
        if (active) setDetail({ key: routeKey, type, data })
      } catch (error) {
        if (active) setDetail({ key: routeKey, error: error.status === 404 ? 'Catalog page not found.' : 'Could not load this catalog page.' })
      }
    }
    loadDetail()
    return () => { active = false }
  }, [collectionRoute, canonicalSlug, requestedSubcategory, routeKey, detailRetry])

  useEffect(() => {
    if (!detailId) return
    let active = true
    setCategoryApiProducts(null)
    setCategoryProductsLoading(true)
    setProductError('')
    setPagination(null)

    const request = detailType === 'collection'
      ? storefrontApi.getProducts({
          collectionId: detailId,
          category: requestedCategory || undefined,
          buy1get1: bogoCollection || undefined,
          page, limit: 20, sort,
        })
      : storefrontApi.getProductsByCategory(detailId, { page, limit: 20, sort })

    request
      .then((res) => {
        if (!active) return
        const items = Array.isArray(res) ? res : (Array.isArray(res?.products) ? res.products : [])
        setCategoryApiProducts(items)
        setPagination({ total: res.total, pages: res.pages })
      })
      .catch(() => { if (active) setProductError('Could not load catalog products.') })
      .finally(() => {
        if (active) setCategoryProductsLoading(false)
      })
    return () => { active = false }
  }, [detailType, detailId, bogoCollection, requestedCategory, page, sort, retry])

  if (currentDetail?.error) return <main className="section-shell py-16"><p role="alert" className="mb-4">{currentDetail.error}</p><Button variant="outline" size="sm" onClick={() => setDetailRetry((value) => value + 1)}>Try again</Button></main>
  if (!pageData) return <main className="section-shell py-16" role="status">Loading catalog…</main>

  const collectionProducts = categoryApiProducts || []
  const banner = banners.find((item) => item.linkType === detailType && [pageData.slug, detailId].includes(item.linkValue))
  const bannerImg = banner?.imageUrl || banner?.imageUrlMedium || (detailType === 'collection' ? (pageData.stripBanner || pageData.bannerImage) : pageData.bannerImage) || (typeof pageData.image === 'string' ? pageData.image : pageData.image?.src)

  return (
    <main className="collection-page">
      {bannerImg && (
        <div className="section-shell collection-banner">
          {/^https:\/\//i.test(String(banner?.externalUrl || '').trim()) ? (
            <a href={banner.externalUrl} target="_blank" rel="noopener noreferrer" aria-label={banner.title || `Explore ${pageData.title || pageData.name}`}>
              <BannerImage
                full={bannerImg}
                medium={banner?.imageUrlMedium}
                alt={banner?.title || pageData.title || pageData.name || 'Category banner'}
                loading="lazy"
              />
            </a>
          ) : (
            <BannerImage
              full={bannerImg}
              medium={banner?.imageUrlMedium}
              alt={banner?.title || pageData.title || pageData.name || 'Category banner'}
              loading="lazy"
            />
          )}
        </div>
      )}
      <section className="section-shell collection-shell" aria-labelledby="collection-heading">
        <Link
          className="collection-back"
          to={pageData.parent ? `/${detailType === 'collection' ? 'collections' : 'categories'}/${pageData.parent.slug}` : "/#categories"}
        >
          <ArrowLeft size={17} /> Back to {pageData.parent?.name || 'categories'}
        </Link>
        <header className="collection-heading">
          <span className="category-kicker">
            <Leaf size={16} /> {bestSellers ? 'Grower favourites' : bogoCollection ? 'Special Double Deals' : subCollection ? subCollection.name : 'What does your field need?'}
          </span>
          <h1 id="collection-heading">{pageData.title || pageData.name}<span>.</span></h1>
          {pageData.description ? <p>{pageData.description}</p> : bestSellers ? <p>Browse our most popular and grower-trusted agricultural inputs.</p> : null}
        </header>
        {pageData.subCollections?.length > 0 && <nav className="collection-subcategories" aria-label="Shop by crop">
          {pageData.subCollections.filter((item) => item.isActive !== false).map((item) => <Link key={item._id || item.slug || item.name} to={`/collections/${item.slug || normalized(item.name)}`}>
            {item.image && <img src={item.image} alt="" loading="lazy" />}
            <span>{item.name}</span><small>{item.productsCount ?? 0} products</small>
          </Link>)}
        </nav>}
        {categoryProductsLoading ? (
          <p className="py-10 text-center text-[var(--color-brand-muted)]" role="status">Loading products…</p>
        ) : productError ? (
          <div className="py-10 text-center"><p role="alert" className="mb-4">{productError}</p><Button variant="outline" size="sm" onClick={() => setRetry((value) => value + 1)}>Try again</Button></div>
        ) : collectionProducts.length ? (
          <ProductGrid key={slug} products={collectionProducts} ProductCard={ProductCard} wishlist={wishlist} onToggleWishlist={onToggleWishlist} onAddToCart={onAddToCart} className="collection-product-grid" />
        ) : (
          <div className="collection-empty">
            <h2>{pagination?.total > 0 ? 'No products on this page' : 'No products found'}</h2>
            <p>{pagination?.total > 0 ? 'Go back to see available products.' : 'There are no products matching the current catalog filters.'}</p>
            <Link to="/#shop">Explore available products <ArrowRight size={16} /></Link>
          </div>
        )}
        {pagination && (pagination.pages > 1 || page > 1) && (
          <nav className="product-pagination" aria-label="Catalog pages">
            {[['Previous', Math.min(page - 1, pagination.pages)], ['Next', page + 1]].map(([label, target]) => (
              <button key={label} type="button" disabled={label === 'Previous' ? page === 1 : page >= pagination.pages}
                onClick={() => setSearchParams((current) => {
                  const next = new URLSearchParams(current)
                  next.set('page', String(Math.max(1, target)))
                  return next
                })}>{label}</button>
            ))}
            <span aria-live="polite">{page > pagination.pages ? `Page ${page} is unavailable` : `Page ${page} of ${pagination.pages}`}</span>
          </nav>
        )}
      </section>
    </main>
  )
}
