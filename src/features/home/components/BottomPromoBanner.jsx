import BannerImage from '../../../components/ui/BannerImage'

export default function BottomPromoBanner({ banners = [], onOpenBanner }) {
  const banner = banners
    .filter((item) => item?.isActive !== false && (item.imageUrl || item.imageUrlMedium))
    .slice()
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))[0]

  // This component is one placement. Removing or deactivating its banner
  // removes the section; images assigned to other placements render elsewhere.
  if (!banner) return null

  const altText = banner.title || 'Krishi Bhandar promotional banner'
  const isClickable = Boolean(
    (/^https:\/\//i.test(String(banner.externalUrl || '').trim())) ||
    (banner.linkValue && banner.linkType && banner.linkType !== 'none'),
  )
  const image = (
    <BannerImage
      full={banner.imageUrl}
      medium={banner.imageUrlMedium}
      fallback="/images/bottom-banner.svg"
      alt={altText}
      width={1366}
      height={450}
      loading="lazy"
      decoding="async"
      className="block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
    />
  )

  return (
    <section aria-label="Promotional banner" className="mx-auto max-w-[1680px] px-3 pt-2 pb-10 sm:pt-4 sm:pb-12">
      <div className="bottom-promo-banner group relative overflow-hidden rounded-[16px] bg-transparent aspect-[1366/450] [mask-image:linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.65)_5%,black_13%)]">
        {isClickable ? (
          <button
            type="button"
            onClick={() => onOpenBanner?.(banner)}
            aria-label={altText}
            className="block h-full w-full cursor-pointer border-0 bg-transparent p-0"
          >
            {image}
          </button>
        ) : image}
      </div>
    </section>
  )
}
