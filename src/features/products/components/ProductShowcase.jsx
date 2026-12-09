import { Search } from 'lucide-react'
import ProductCarouselSection from './ProductCarouselSection'

export default function ProductShowcase({
  categories,
  filteredProducts,
  activeCategory,
  onCategoryChange,
  onViewAll,
  onClearSearch,
  onAddToCart,
  wishlist,
  onToggleWishlist,
}) {
  const title = (
    <>
      Best Sellers<span>.</span>
    </>
  )

  const hasActiveFilter = activeCategory && activeCategory !== 'All products'
  if (!filteredProducts.length && !hasActiveFilter) return null

  return (
    <ProductCarouselSection
      title={title}
      description="Proven choices. Fair prices. Ready when your crops are."
      products={filteredProducts}
      onViewAll={onViewAll}
      wishlist={wishlist}
      onToggleWishlist={onToggleWishlist}
      onAddToCart={onAddToCart}
    >

      {!filteredProducts.length && hasActiveFilter && (
        <div className="empty-search">
          <Search size={24} />
          <h3>No matches just yet</h3>
          <p>Try another product name, ingredient, or category.</p>
          <button onClick={onClearSearch}>Clear search</button>
        </div>
      )}
    </ProductCarouselSection>
  )
}
