import { Fragment, useEffect, useState } from 'react'
import { storefrontApi } from '../lib/storefrontApi'
import ExclusiveSection from '../features/home/components/ExclusiveSection'
import CollectionsSection from '../features/home/components/CollectionsSection'
import CategorySection from '../features/home/components/CategorySection'
import HeroSection from '../features/home/components/HeroSection'
import StoreBenefits from '../features/home/components/StoreBenefits'
import ProductShowcase from '../features/products/components/ProductShowcase'
import ProductCarouselSection from '../features/products/components/ProductCarouselSection'
import BlogSection from '../features/blog/components/BlogSection'
import { useNavigate } from 'react-router-dom'

const featuredCategorySlugs = ['insecticides', 'fungicides', 'herbicides', 'fertilizers', 'pgrs']

export default function HomePage({
  products = [], categories = [], collections = [], banners = [], exclusiveBanners = [], blogPosts = [], blogError = '', blogsLoading = false, filteredProducts = [],
  catalogLoading = false, catalogError = '', catalogMetadataLoading = false, catalogMetadataError = '', activeCategory, setActiveCategory, scrollTo,
  setSearchInput, setQuery, addToCart, wishlist, onToggleWishlist, onOpenCategory, onOpenBanner,
}) {
  const navigate = useNavigate()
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

  return (
    <main id="home">
      <HeroSection scrollTo={scrollTo} banners={banners} onOpenBanner={onOpenBanner} />
      {(catalogLoading || catalogError) && <div className="section-shell py-4" role={catalogError ? 'alert' : 'status'}>
        <p className={catalogError ? 'rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900' : 'text-sm text-[var(--color-brand-muted)]'}>{catalogError || 'Loading products…'}</p>
      </div>}
      <StoreBenefits />
      {catalogMetadataError && <div className="section-shell py-3" role="status"><p className="text-sm text-amber-800">{catalogMetadataError}</p></div>}
      {catalogMetadataLoading && <div className="section-shell py-3" role="status"><p className="text-sm text-[var(--color-brand-muted)]">Loading categories…</p></div>}
      {!catalogMetadataLoading && <CategorySection categories={categories} onSelectCategory={onOpenCategory} />}
      {!catalogLoading && !catalogError && !catalogMetadataLoading && <ProductShowcase
        categories={categories}
        filteredProducts={filteredProducts}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onViewAll={() => navigate('/collections/best-sellers')}
        onClearSearch={() => { setQuery(''); setSearchInput(''); setActiveCategory('All products') }}
        onAddToCart={addToCart}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
      />}
      <CollectionsSection />
      <ProductCarouselSection
        id="featured-products"
        title="Featured Products"
        products={featuredProducts}
        wishlist={wishlist}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={addToCart}
      />
      {categorySections.map(({ category, products: categoryProducts }) => (
        <Fragment key={category.id}>
        <ProductCarouselSection
          id={category.slug === 'pgrs' ? 'growth-promoters' : category.slug}
          title={category.name}
          description={category.description}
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
      {bogoCollection && <ProductCarouselSection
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
    </main>
  )
}
