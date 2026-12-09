import ImageCardSection from './ImageCardSection'

const routes = { product: 'products', category: 'categories', collection: 'collections' }

export default function ExclusiveSection({ banners = [] }) {
  const items = banners.filter(banner => banner.isActive !== false)
    .slice().sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
    .flatMap(banner => {
      const type = String(banner.linkType || '').toLowerCase()
      const target = String(banner.linkValue || '').trim()
      const externalUrl = String(banner.externalUrl || '').trim()
      const external = type === 'url'
      const href = /^https:\/\//i.test(externalUrl) ? externalUrl
        : routes[type] && target ? `/${routes[type]}/${encodeURIComponent(target)}`
          : external && /^https:\/\//i.test(target) ? target : ''
      const image = banner.imageUrl || banner.imageUrlMedium
      return href && image ? [{ id: banner.id || banner._id, name: banner.title || 'Exclusive', image, imageMedium: banner.imageUrlMedium, href, external: external || /^https:\/\//i.test(externalUrl) }] : []
    }).slice(0, 4)
  return <ImageCardSection id="exclusive" title="Exclusive" description="Discover something special for your farm." items={items} />
}
