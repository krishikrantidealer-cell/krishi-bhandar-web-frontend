import BannerImage from '../../../components/ui/BannerImage'

export default function HomeFooterBanner({ banners = [], onOpenBanner }) {
  const banner = banners
    .filter((item) => item?.isActive !== false && (item.imageUrl || item.imageUrlMedium))
    .slice()
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))[0]

  if (!banner) return null

  const altText = banner.title || 'Krishi Bhandar home footer banner'
  const isClickable = Boolean(
    (/^https:\/\//i.test(String(banner.externalUrl || '').trim())) ||
    (banner.linkValue && banner.linkType && banner.linkType !== 'none'),
  )
  const image = (
    <BannerImage
      full={banner.imageUrl}
      medium={banner.imageUrlMedium}
      alt={altText}
      width={2170}
      height={475}
      loading="lazy"
      decoding="async"
      className="block h-full w-full object-cover"
    />
  )

  return (
    <section aria-label="Home footer promotional banner" className="home-footer-banner mx-auto w-full max-w-[1680px] px-3 py-5 sm:py-8">
      <div className="relative aspect-[2170/475] w-full overflow-hidden rounded-xl bg-[#ecf6ec]">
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
