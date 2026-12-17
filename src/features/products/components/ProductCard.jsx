import ProductImage from './ProductImage'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { Check, ChevronDown, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLocation } from 'react-router-dom'
import { formatPrice } from '../formatPrice'
import Badge from '../../../components/ui/Badge'
import AddToCartModal from './AddToCartModal'
import './ProductCard.css'
import { wishlistItemKey } from '../../wishlist/hooks/useWishlist'

export default function ProductCard({ product, index, onAdd, wishlist, onWishlist }) {
  const location = useLocation()
  const listboxId = useId()
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const [size, setSize] = useState(product.size)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [menuCoords, setMenuCoords] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const selectedVariant = product.variants?.[size]
  const price = selectedVariant?.price ?? product.price
  const mrp = selectedVariant?.mrp ?? product.mrp
  const savings = selectedVariant?.savings ?? (product.savings ?? (mrp - price))
  const percentOff = selectedVariant?.discountPercentage ?? (mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0)
  const selectedVariantStock = Number(selectedVariant?.stock)
  const isInStock = selectedVariant
    ? (Number.isFinite(selectedVariantStock) && selectedVariantStock > 0)
    : product.inStock !== false
  const pack = selectedVariant?.label || size || product.size || 'Default'
  const selectedProduct = {
    ...product,
    price,
    mrp,
    savings,
    selectedVariantId: selectedVariant?.id || '',
    selectedVariantSku: selectedVariant?.sku || '',
  }
  const isWishlisted = Array.isArray(wishlist)
    ? wishlist.includes(wishlistItemKey(selectedProduct))
    : Boolean(wishlist)

  const updateMenuPosition = () => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const cardRect = triggerRef.current.closest('.product-card')?.getBoundingClientRect() || rect
    const optionsCount = (product.sizes || []).length || 1
    // Estimate menu height: ~38px per option + 10px container padding
    const estimatedHeight = Math.min(optionsCount * 38 + 12, 450)
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow

    setMenuCoords({
      top: openUpward ? Math.max(8, rect.top - estimatedHeight - 4) : rect.bottom + 4,
      left: cardRect.left,
      width: cardRect.width,
      maxHeight: Math.min(Math.max(openUpward ? spaceAbove - 16 : spaceBelow - 16, 220), 450),
      openUpward,
    })
  }

  const toggleDropdown = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDropdownOpen) {
      updateMenuPosition()
      setIsDropdownOpen(true)
    } else {
      setIsDropdownOpen(false)
    }
  }

  useEffect(() => {
    if (!isDropdownOpen) return
    const handleScrollOrResize = () => {
      setIsDropdownOpen(false)
    }
    const handleClickOutside = (event) => {
      if (
        triggerRef.current && !triggerRef.current.contains(event.target) &&
        menuRef.current && !menuRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false)
      }
    }

    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isDropdownOpen])

  return (
    <>
      <motion.article
        className={`product-card ${isDropdownOpen ? 'has-open-dropdown' : ''}`}
        whileHover={{ y: -4, transition: { duration: 0.16, delay: 0 } }}
      >
        <Link
          className={`product-visual product-${product.tone}`}
          to={`/products/${product.id}`}
          state={{ from: `${location.pathname}${location.search}${location.hash}` }}
          aria-label={`View ${product.name} details`}
        >
          <ProductImage image={product.imageVariants?.[0]} fallback={product.image} usage="card" alt={product.name}
            sizes="auto, (max-width: 640px) 50vw, 320px" width="600" height="450" loading="lazy" />
          <Badge variant="discount" size="sm" className="product-badge absolute top-3 left-3 z-10 pointer-events-none">
            {product.badge || (product.bogo ? 'BUY 1 GET 1' : `${percentOff}% OFF`)}
          </Badge>
          <button
            type="button"
            className={`wishlist-button absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-md transition-transform duration-200 hover:scale-105 active:scale-95 ${
              isWishlisted ? 'is-wishlisted' : ''
            }`}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onWishlist(e, selectedProduct)
            }}
            aria-label={`${isWishlisted ? 'Remove' : 'Add'} ${product.name} ${isWishlisted ? 'from' : 'to'} wishlist`}
          >
            <Heart
              size={18}
              strokeWidth={2}
              className={isWishlisted ? 'text-[#9C412B]' : 'text-[#2D4836]'}
              fill={isWishlisted ? 'currentColor' : 'none'}
            />
          </button>
        </Link>
        <div className="product-content">
          <span className="product-brand">{product.brand || 'EBS'}</span>
          <Badge variant="category" className={`product-category ${product.category ? '' : 'product-category-placeholder'}`}
            aria-hidden={!product.category || undefined}>
            {product.category ? product.category.toUpperCase() : '\u00a0'}
          </Badge>
          <h3 className="product-card-title">
            <Link
              to={`/products/${product.id}`}
              state={{ from: `${location.pathname}${location.search}${location.hash}` }}
              className="product-title-link"
            >
              {product.name}
            </Link>
          </h3>
          <div className="custom-size-select-wrapper" onClick={(e) => e.stopPropagation()}>
            <button
              ref={triggerRef}
              type="button"
              className={`size-select-trigger ${isDropdownOpen ? 'is-open' : ''}`}
              onClick={toggleDropdown}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  updateMenuPosition()
                  setIsDropdownOpen(true)
                }
              }}
              aria-haspopup="listbox"
              aria-expanded={isDropdownOpen}
              aria-controls={listboxId}
              aria-label={`Select pack size for ${product.name}, currently ${pack}`}
              title={pack}
            >
              <span className="size-select-text">{pack}</span>
              <ChevronDown size={14} className={`size-select-chevron ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isDropdownOpen && menuCoords && typeof document !== 'undefined' && createPortal(
              <ul
                ref={menuRef}
                id={listboxId}
                className={`size-select-menu size-select-menu-portal ${menuCoords.openUpward ? 'is-upward' : ''}`}
                role="listbox"
                aria-label={`Available pack sizes for ${product.name}`}
                style={{
                  top: `${menuCoords.top}px`,
                  left: `${menuCoords.left}px`,
                  width: `${menuCoords.width}px`,
                  maxHeight: `${menuCoords.maxHeight}px`,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {(product.sizes || []).map((value) => {
                  const isSelected = value === size
                  return (
                    <li
                      key={value}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={0}
                      className={`size-select-option ${isSelected ? 'is-selected' : ''}`}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setSize(value)
                        setIsDropdownOpen(false)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          e.stopPropagation()
                          setSize(value)
                          setIsDropdownOpen(false)
                        }
                      }}
                    >
                      <span className="option-label">{value}</span>
                      {isSelected && <Check size={14} className="option-check" strokeWidth={2.5} />}
                    </li>
                  )
                })}
              </ul>,
              document.body
            )}
          </div>
          <div className="product-price-row"><b>{formatPrice(price)}</b></div>
          <div className="product-saving">
            <span>MRP <s>{formatPrice(mrp)}</s></span>
            <b>Save {formatPrice(savings)} ({percentOff}%)</b>
          </div>
          <button className="add-button" onClick={() => setIsModalOpen(true)} disabled={!isInStock}>
            {isInStock ? 'Add to cart' : 'Out of stock'}
          </button>
        </div>
      </motion.article>

      <AddToCartModal
        key={product.id}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={product}
        initialSize={size}
        onConfirmAdd={async (items, idempotencyKey) => {
          if (Array.isArray(items)) {
            const result = await onAdd(items, idempotencyKey)
            if (result?.ok && items.length > 0) setSize(items[0].size)
            return result
          }
        }}
        onGoToCart={() => {
          setIsModalOpen(false)
          window.dispatchEvent(new CustomEvent('krishi:open-cart'))
        }}
      />
    </>
  )
}
