import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react'
import Button from '../../../components/ui/Button'
import { useState, useEffect, useRef } from 'react'

export default function HeroSection({ scrollTo, banners = [], onOpenBanner }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [hasFocus, setHasFocus] = useState(false)
  const touchStartXRef = useRef(null)

  const banner = banners[activeIndex] || banners[0]
  const hasLink = Boolean(banner?.linkValue && banner?.linkType && banner.linkType !== 'none')

  const move = (direction) => {
    if (!banners.length) return
    setActiveIndex((current) => (current + direction + banners.length) % banners.length)
  }

  // Auto-rotate hero banners every 6 seconds when not hovered/touched
  useEffect(() => {
    if (banners.length <= 1 || isPaused || hasFocus) return
    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % banners.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [banners.length, isPaused, hasFocus])

  const handleTouchStart = (e) => {
    setIsPaused(true)
    touchStartXRef.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e) => {
    setIsPaused(false)
    if (touchStartXRef.current === null) return
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current
    if (deltaX > 45) {
      move(-1)
    } else if (deltaX < -45) {
      move(1)
    }
    touchStartXRef.current = null
  }

  const handleVisualClick = (e) => {
    if (e.target.closest('button, a, .hero-banner-controls, .hero-actions')) return
    if (hasLink) {
      onOpenBanner?.(banner)
    }
  }

  const actionButtonText = banner?.linkType === 'url'
    ? (banner?.title?.toLowerCase().includes('play store') || banner?.title?.toLowerCase().includes('app') ? 'Get the App' : 'Visit link')
    : banner?.linkType === 'product'
      ? 'View product'
      : banner?.linkType === 'category' || banner?.linkType === 'collection'
        ? 'Explore collection'
        : 'Explore products'

  if (!banner) return null

  return (
    <section className="hero-section">
      <div
        className={`hero-visual ${hasLink ? 'cursor-pointer' : ''}`}
        onClick={handleVisualClick}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false)
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartXRef.current = null
          setIsPaused(false)
        }}
      >
        {banner && (
          <img
            src={banner.imageUrl || banner.imageUrlMedium}
            srcSet={banner.imageUrlMedium !== banner.imageUrl ? `${banner.imageUrlMedium} 1x, ${banner.imageUrl} 2x` : undefined}
            alt={banner.title || 'Krishi Bhandar promotional banner'}
            fetchPriority="high"
          />
        )}
        <div className="hero-image-wash" />
        {banner?.title && <h1 className="hero-banner-title sr-only">{banner.title}</h1>}
        <div className="hero-actions">
          <Button
            onClick={() => {
              if (hasLink) {
                onOpenBanner?.(banner)
              } else {
                scrollTo('shop')
              }
            }}
          >
            {actionButtonText} <ArrowRight size={17} />
          </Button>
          <button className="button-text" onClick={() => scrollTo('categories')}>
            Find by crop <ArrowDown size={15} />
          </button>
        </div>
        {banners.length > 1 && (
          <div className="hero-banner-controls" aria-label="Home banners">
            <button
              type="button"
              aria-label="Previous banner"
              onClick={(e) => {
                e.stopPropagation()
                move(-1)
              }}
            >
              <ArrowLeft size={18} />
            </button>
            <span>{activeIndex + 1} / {banners.length}</span>
            <button
              type="button"
              aria-label="Next banner"
              onClick={(e) => {
                e.stopPropagation()
                move(1)
              }}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
