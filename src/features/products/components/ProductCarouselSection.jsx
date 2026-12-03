import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button'
import ProductCard from './ProductCard'

/**
 * Reusable horizontal product carousel / scroll row component.
 * Replicates the layout, typography, animations, and functionality
 * of the core catalog showcase sections.
 */
export default function ProductCarouselSection({
  tag,
  eyebrow,
  title = 'Best Sellers',
  description,
  products = [],
  viewAllLink,
  onViewAll,
  wishlist = [],
  onToggleWishlist,
  onAddToCart,
  id,
  className = '',
  children,
}) {
  const eyebrowText = eyebrow || tag
  const featuredProducts = products.slice(0, 10)

  if (!products.length && !children) return null

  return (
    <section id={id} className={`section-shell shop-section ${className}`.trim()}>
      <div className="section-heading shop-heading">
        <div>
          {eyebrowText && <span className="eyebrow">{eyebrowText}</span>}
          <h2>
            {typeof title === 'string' ? (
              <>
                {title}
                <span>.</span>
              </>
            ) : (
              title
            )}
          </h2>
          {description && <p>{description}</p>}
        </div>

        <div className="carousel-header-actions flex items-center gap-3">
          {viewAllLink ? (
            <Link
              to={viewAllLink}
              className="desktop-view-all text-link inline-flex items-center gap-1.5 font-bold text-sm text-[#1B3B2B] hover:text-[#288e51] transition-colors"
            >
              View all {typeof title === 'string' ? title.toLowerCase() : ''} <ArrowRight size={16} />
            </Link>
          ) : onViewAll ? (
            <Button variant="link" className="desktop-view-all" onClick={onViewAll}>
              View all {typeof title === 'string' ? title.toLowerCase() : 'products'} <ArrowRight size={16} />
            </Button>
          ) : null}
        </div>
      </div>

      {children}

      {featuredProducts.length > 0 && (
        <div
          className="product-strip"
          tabIndex={0}
          aria-label={`${typeof title === 'string' ? title : 'Product'} collection`}
        >
          {featuredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              onAdd={onAddToCart}
              wishlist={wishlist}
              onWishlist={(_, item) => onToggleWishlist?.(item)}
            />
          ))}
        </div>
      )}

      {viewAllLink && (
        <div className="mobile-view-all-row sm:hidden mt-3 text-right">
          <Link
            to={viewAllLink}
            className="inline-flex items-center gap-1.5 font-bold text-xs text-[#1B3B2B] hover:text-[#288e51] transition-colors"
          >
            View all {typeof title === 'string' ? title.toLowerCase() : ''} <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </section>
  )
}
