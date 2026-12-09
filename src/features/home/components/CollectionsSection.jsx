import ImageCardSection from './ImageCardSection'

export default function CollectionsSection({ collections = [] }) {
  const items = collections.filter(collection => collection.slug !== 'best-sellers' && collection.showInCollections !== false).map((collection) => {
    const slug = collection.slug || collection.id
    return {
      id: collection.id || slug,
      name: collection.name,
      image: collection.bannerImage || collection.image || collection.stripBanner || '',
      href: `/collections/${encodeURIComponent(slug)}`,
    }
  })
  if (!items.length) return null
  return <ImageCardSection id="collections" title="Collections" description="Thoughtful care for every stage of growth." items={items} />
}
