import ProductCard from './ProductCard'

export default function ProductCarousel({ products, wishlist, onToggleWishlist, onAddToCart, label, maxItems = 10, className = '' }) {
  const visibleProducts = products.slice(0, maxItems)
  if (!visibleProducts.length) return null

  return (
    <div className={`product-strip ${className}`.trim()} tabIndex={0} aria-label={label}>
      {visibleProducts.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          index={index}
          onAdd={onAddToCart}
          wishlist={wishlist}
          onWishlist={(_, item) => onToggleWishlist(item)}
        />
      ))}
    </div>
  )
}
