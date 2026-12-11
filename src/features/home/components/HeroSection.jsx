import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import BannerImage from '../../../components/ui/BannerImage'

export default function HeroSection({ scrollTo, banners = [], onOpenBanner }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [hasFocus, setHasFocus] = useState(false)
  const [documentVisible, setDocumentVisible] = useState(() => document.visibilityState === 'visible')
  const [slideDirection, setSlideDirection] = useState(1)
  const [outgoingBanner, setOutgoingBanner] = useState(null)
  const touchStartXRef = useRef(null)

  const heroImageUrl = '/images/hero-banner.avif'
  const banner = banners[activeIndex] || banners[0]
  const hasLink = Boolean(
    (banner?.externalUrl && /^https:\/\//i.test(banner.externalUrl)) ||
    (banner?.linkValue && banner?.linkType && banner.linkType !== 'none'),
  )

  const move = (direction) => {
    if (!banners.length) return
    setSlideDirection(direction)
    setOutgoingBanner(banner)
    setActiveIndex((current) => (current + direction + banners.length) % banners.length)
  }

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, Math.max(0, banners.length - 1)))
  }, [banners.length])

  // Auto-rotate hero banners every 6 seconds when not hovered/touched
  useEffect(() => {
    if (banners.length <= 1 || isPaused || hasFocus || !documentVisible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      move(1)
    }, 6000)
    return () => clearInterval(timer)
  }, [banners.length, activeIndex, isPaused, hasFocus, documentVisible])

  useEffect(() => {
    if (!outgoingBanner) return undefined
    const timer = window.setTimeout(() => setOutgoingBanner(null), 520)
    return () => window.clearTimeout(timer)
  }, [outgoingBanner, activeIndex])

  useEffect(() => {
    const updateVisibility = () => setDocumentVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', updateVisibility)
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [])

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

  return (
    <section className="hero-section">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Home promotions"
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
        {outgoingBanner && (
          <div className="hero-banner-slide hero-banner-slide-out" aria-hidden="true"
            style={{ '--slide-out-to': slideDirection > 0 ? '-100%' : '100%' }}>
            <BannerImage full={outgoingBanner.imageUrl} medium={outgoingBanner.imageUrlMedium}
              fallback={heroImageUrl} alt="" />
          </div>
        )}
        <div key={banner?.id || banner?._id || banner?.imageUrl || 'hero-fallback'}
          className={`hero-banner-slide ${outgoingBanner ? 'hero-banner-slide-in' : 'hero-banner-slide-current'}`}
          style={{ '--slide-in-from': slideDirection > 0 ? '100%' : '-100%' }}>
          <BannerImage
            full={banner?.imageUrl}
            medium={banner?.imageUrlMedium}
            fallback={heroImageUrl}
            alt={banner?.title || 'Krishi Bhandar promotional banner'}
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
        </div>
        <div className="hero-image-wash" />
        {banner?.title && <h1 className="hero-banner-title sr-only">{banner.title}</h1>}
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
