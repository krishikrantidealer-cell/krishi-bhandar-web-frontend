import { Fragment, useEffect, useState } from 'react'
import { storefrontApi } from '../lib/storefrontApi'
import ExclusiveSection from '../features/home/components/ExclusiveSection'
import CollectionsSection from '../features/home/components/CollectionsSection'
import HorizontalTrustBanner from '../features/home/components/HorizontalTrustBanner'
import HorizontalStatsBanner from '../features/home/components/HorizontalStatsBanner'
import BottomPromoBanner from '../features/home/components/BottomPromoBanner'
import HomeFooterBanner from '../features/home/components/HomeFooterBanner'
import CategorySection from '../features/home/components/CategorySection'
import HeroSection from '../features/home/components/HeroSection'
import ProductShowcase from '../features/products/components/ProductShowcase'
import ProductCarouselSection from '../features/products/components/ProductCarouselSection'
import BlogSection from '../features/blog/components/BlogSection'
import { useNavigate } from 'react-router-dom'

const featuredCategorySlugs = ['insecticides', 'fungicides', 'herbicides', 'fertilizers', 'pgrs']

const categoryDescriptionFallbacks = {
  herbicides: 'Herbicides & Weed Control Products',
}

export default function HomePage({
  products = [], categories = [], collections = [], banners = [], exclusiveBanners = [], promotionalBanners = [], homeFooterBanners = [], blogPosts = [], blogError = '', blogsLoading = false, filteredProducts = [],
  catalogLoading = false, catalogError = '', catalogMetadataLoading = false, catalogMetadataError = '', activeCategory, setActiveCategory, scrollTo,
  setSearchInput, setQuery, addToCart, wishlist, onToggleWishlist, onOpenCategory, onOpenBanner,
}) {
  const navigate = useNavigate()
  const [sections, setSections] = useState(null)
  useEffect(() => {
    let request
    const load = () => {
      request?.abort()
      const controller = new AbortController()
      request = controller
      storefrontApi.getHomeSections(controller.signal)
        .then(result => {
          if (!controller.signal.aborted && Array.isArray(result?.data?.sections)) setSections(result.data.sections)
        })
        .catch(() => {})
    }
    load()
    window.addEventListener('focus', load)
    return () => {
      request?.abort()
      window.removeEventListener('focus', load)
    }
  }, [])
  const [featuredProducts, setFeaturedProducts] = useState([])
  useEffect(() => {
    let active = true
    storefrontApi.getProducts({ featured: true, sort: 'featured', limit: 10 })
      .then(result => { if (active) setFeaturedProducts(result.products) })
      .catch(() => { if (active) setFeaturedProducts([]) })
    return () => { active = false }
  }, [])
  const categorySections = featuredCategorySlugs
    .map((slug) => categories.find((category) => category.slug === slug))
    .filter(Boolean)
    .map((category) => ({
      category,
      products: products.filter((product) => (
        product.categoryId === category.id ||
        category.subCategories.some((child) => child.id === product.categoryId)
      )),
    }))
  const bogoCollection = collections.find((collection) => collection.slug === 'buy-1-get-1')
  const bogoIds = new Set(bogoCollection ? [bogoCollection.id, ...bogoCollection.subCollections.map((item) => item.id)] : [])
  const bogoProducts = products.filter((product) => product.assignedCollections?.some((id) => bogoIds.has(String(id))))

  const productsById = new Map(products.map(product => [String(product.apiId), product]))
  const bestSellersSection = Array.isArray(sections)
    ? sections.find((section) => section.key === 'best-sellers' || /best\s*sellers?/i.test(String(section.title || '')))
    : null
  const bestSellersProducts = sections === null
    ? filteredProducts
    : bestSellersSection?.enabled
      ? bestSellersSection.productIds.map(id => productsById.get(String(id))).filter(Boolean)
      : []
  const otherManualSections = Array.isArray(sections)
    ? sections.filter((section) => section !== bestSellersSection && section.enabled && (!section.source || section.source === 'manual'))
    : []

  return (
    <main id="home">
      <HeroSection scrollTo={scrollTo} banners={banners} onOpenBanner={onOpenBanner} />
      {(catalogLoading || catalogError) && <div className="section-shell py-4" role={catalogError ? 'alert' : 'status'}>
        <p className={catalogError ? 'rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900' : 'text-sm text-[var(--color-brand-muted)]'}>{catalogError || 'Loading products…'}</p>
      </div>}
      {catalogMetadataError && <div className="section-shell py-3" role="status"><p className="text-sm text-amber-800">{catalogMetadataError}</p></div>}
      {catalogMetadataLoading && <div className="section-shell py-3" role="status"><p className="text-sm text-[var(--color-brand-muted)]">Loading categories…</p></div>}
      {!catalogMetadataLoading && <CategorySection categories={categories} onSelectCategory={onOpenCategory} />}
      <div id="shop" />
      {!catalogLoading && !catalogError && !catalogMetadataLoading && <ProductShowcase
        categories={categories}
        filteredProducts={bestSellersProducts}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onViewAll={bestSellersSection?.enabled && bestSellersProducts.length
          ? () => navigate(`/sections/${encodeURIComponent(bestSellersSection.key)}`)
          : undefined}
        onClearSearch={() => { setQuery(''); setSearchInput(''); setActiveCategory('All products') }}
        onAddToCart={addToCart}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
      />}
      <CollectionsSection collections={collections} />
      <HorizontalTrustBanner />
      {sections !== null && otherManualSections.map(section => (
        <ProductCarouselSection
          key={section.key}
          id={`home-section-${section.key}`}
          title={section.title}
          products={section.productIds.map(id => productsById.get(String(id))).filter(Boolean)}
          viewAllLink={`/sections/${encodeURIComponent(section.key)}`}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={addToCart}
        />
      ))}
      {sections === null && <ProductCarouselSection
        id="featured-products"
        title="Featured Products"
        products={featuredProducts}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={addToCart}
      />}
      {categorySections.map(({ category, products: categoryProducts }) => (
        <Fragment key={category.id}>
        <ProductCarouselSection
          id={category.slug === 'pgrs' ? 'growth-promoters' : category.slug}
          title={category.name}
          description={category.description || categoryDescriptionFallbacks[category.slug] || ''}
          products={categoryProducts}
          viewAllLink={`/categories/${encodeURIComponent(category.slug)}`}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={addToCart}
        />
        {category.slug === 'fungicides' && <ExclusiveSection banners={exclusiveBanners} />}
        </Fragment>
      ))}
      {!categorySections.some(({ category }) => category.slug === 'fungicides') && <ExclusiveSection banners={exclusiveBanners} />}
      {sections === null && bogoCollection && <ProductCarouselSection
        id="bogo"
        title={bogoCollection.name}
        description={bogoCollection.description}
        products={bogoProducts}
        viewAllLink={`/collections/${bogoCollection.slug}`}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={addToCart}
      />}
      <BlogSection
        posts={blogPosts}
        error={blogError}
        loading={blogsLoading}
        onVisitBlog={() => navigate('/blogs')}
      />
      <BottomPromoBanner banners={promotionalBanners} onOpenBanner={onOpenBanner} />
      <HorizontalStatsBanner />
      <HomeFooterBanner banners={homeFooterBanners} onOpenBanner={onOpenBanner} />
    </main>
  )
}
