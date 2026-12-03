import ImageCardSection from './ImageCardSection'

const collections = [
  { slug: 'bio-products', name: 'Bio Products' },
  { slug: 'insecticides-pesticides', name: 'Insecticides & Pesticides' },
  { slug: 'fungicides', name: 'Fungicides' },
  { slug: 'plant-growth-regulator-pgr', name: 'Plant Growth Regulators' },
]

export default function CollectionsSection() {
  const items = collections.map(({ slug, name }) => ({
    id: slug, name, image: `/images/collections/${slug}.webp`, href: `/collections/${slug}`,
  }))
  return <ImageCardSection id="collections" title="Collections" description="Thoughtful care for every stage of growth." items={items} />
}
