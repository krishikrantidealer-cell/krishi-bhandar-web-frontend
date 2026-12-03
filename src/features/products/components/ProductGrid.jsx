import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export default function ProductGrid({
  products,
  ProductCard,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  className = '',
  pageSize,
}) {
  const [page, setPage] = useState(1)
  const pageCount = pageSize ? Math.max(1, Math.ceil(products.length / pageSize)) : 1

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, pageCount))
  }, [pageCount])

  const visibleProducts = pageSize
    ? products.slice((page - 1) * pageSize, page * pageSize)
    : products

  return (
    <>
      <div className={`product-grid ${className}`.trim()}>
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

      {pageSize && pageCount > 1 && (
        <nav className="product-pagination" aria-label="Product pages">
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
            disabled={page === 1}
          >
            <ArrowLeft size={16} /> Previous
          </button>
          <span aria-live="polite">Page {page} of {pageCount}</span>
          <button
            type="button"
            onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))}
            disabled={page === pageCount}
          >
            Next <ArrowRight size={16} />
          </button>
        </nav>
      )}
    </>
  )
}
