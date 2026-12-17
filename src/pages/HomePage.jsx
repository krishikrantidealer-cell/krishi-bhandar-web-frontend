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
  const [homeCollections, setHomeCollections] = useState([])
  useEffect(() => {
    let request
    const load = () => {
      request?.abort()
      const controller = new AbortController()
      request = controller
      storefrontApi.getHomeCollections(controller.signal)
        .then(async rows => {
          const loaded = []
          for (let i = 0; i < rows.length; i += 4) {
            const batch = await Promise.all(rows.slice(i, i + 4).map(async collection => {
              const category = activeCategory !== 'All products' && collection.slug === 'best-sellers'
                ? categories.find(item => item.name.toLowerCase() === activeCategory.toLowerCase()) : null
              const result = await storefrontApi.getProducts({ collectionId: collection.id, categoryId: category?.id, limit: 10, sort: 'home' })
              return { ...collection, products: result.products }
            }))
            loaded.push(...batch)
          }
          if (!controller.signal.aborted) setHomeCollections(loaded)
        })
        .catch(() => {})
    }
    load()
    window.addEventListener('focus', load)
    return () => {
      request?.abort()
      window.removeEventListener('focus', load)
    }
  }, [activeCategory, categories])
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
  const bestSellersCollection = homeCollections.find(collection => collection.slug === 'best-sellers')
  const bestSellersProducts = bestSellersCollection?.products ?? []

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
      {!catalogLoading && !catalogError && !catalogMetadataLoading && bestSellersCollection && <ProductShowcase
        categories={categories}
        filteredProducts={bestSellersProducts}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onViewAll={bestSellersProducts.length
          ? () => navigate(`/collections/${encodeURIComponent(bestSellersCollection.slug)}`)
          : undefined}
        onClearSearch={() => { setQuery(''); setSearchInput(''); setActiveCategory('All products') }}
        onAddToCart={addToCart}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
      />}
      <CollectionsSection collections={collections} />
      <HorizontalTrustBanner />
      {homeCollections.filter(collection => collection !== bestSellersCollection).map(collection => (
        <ProductCarouselSection
          key={collection.id}
          id={`home-collection-${collection.slug}`}
          title={collection.name}
          description={collection.description}
          products={collection.products}
          viewAllLink={`/collections/${encodeURIComponent(collection.slug)}`}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={addToCart}
        />
      ))}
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
