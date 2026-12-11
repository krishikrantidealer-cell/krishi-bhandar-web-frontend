import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import SectionHeader from '../../../components/ui/SectionHeader'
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
  showAll = false,
}) {
  const eyebrowText = eyebrow || tag
  const featuredProducts = showAll ? products : products.slice(0, 10)

  if (!products.length && !children) return null

  const actionNode = (viewAllLink || onViewAll) ? (
    <div className="carousel-header-actions flex shrink-0 items-center">
      {viewAllLink ? (
        <Link
          to={viewAllLink}
          className="section-view-all-btn inline-flex items-center justify-center gap-1.5 rounded-full bg-btn-primary font-semibold !text-white whitespace-nowrap transition-colors duration-150 hover:bg-btn-primary-hover"
        >
          View all <ArrowRight size={14} />
        </Link>
      ) : (
        <button
          type="button"
          className="section-view-all-btn inline-flex items-center justify-center gap-1.5 rounded-full bg-btn-primary font-semibold !text-white whitespace-nowrap transition-colors duration-150 hover:bg-btn-primary-hover"
          onClick={onViewAll}
        >
          View all <ArrowRight size={14} />
        </button>
      )}
    </div>
  ) : null

  return (
    <section id={id} className={`section-shell shop-section ${className}`.trim()}>
      <SectionHeader
        eyebrow={eyebrowText}
        title={title}
        description={description}
        action={actionNode}
        className="shop-heading"
      />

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
    </section>
  )
}
