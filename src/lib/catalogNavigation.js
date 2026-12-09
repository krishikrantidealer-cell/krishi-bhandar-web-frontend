const normalize = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const bioFertilizers = ['Bio Fertilizers', 'bio-fertilizers', 'bio-fertilizer']
const bioFungicides = ['Bio Fungicides', 'bio-fungicides', 'bio-fungicide']
const bioNematicides = ['Bio Nematicides', 'bio-nematicides', 'bio-nematicide']

// Labels/order are storefront presentation; destinations come only from API records.
const groups = [
  { label: 'Fertilizers', items: [
    ['Fertilizers'],
    ['Organic Fertilizers', 'organic-fertilizers', 'organic-fertilizer'],
    ['NPK Fertilizers'],
    ['Plant Growth Regulators', 'plant-growth-regulators', 'pgrs', 'plant-growth-regulator-pgr'],
    bioFertilizers,
    ['Micronutrient Fertilizers'],
    ['Other Fertilizers'],
    ['Hydroponics'],
  ] },
  { label: 'Insecticides / Pesticides', items: [
    ['Organics Insecticides', 'organic-insecticides', 'organic-insecticide'],
    ['Bio Insecticides', 'bio-insecticides', 'bio-insecticide', 'bio-pesticides'],
    bioNematicides,
  ] },
  { label: 'Fungicides', items: [
    ['Organic Fungicide', 'organic-fungicide', 'organic-fungicides'],
    bioFungicides,
    ['Antibiotics'],
  ] },
  { label: 'Herbicides / Weedicides', items: [
    ['Organic Weedicide', 'organic-weedicide', 'organic-weedicides'],
    ['Herbicides'],
  ] },
  { label: 'Bio Products', items: [
    bioFertilizers,
    ['Bio Pesticides', 'bio-pesticides', 'bio-insecticides', 'bio-insecticide'],
    bioFungicides,
    bioNematicides,
  ] },
]

export function buildCatalogNavigation(categories = [], collections = []) {
  const records = []
  for (const [rows, route, children] of [
    [categories, 'categories', 'subCategories'],
    [collections, 'collections', 'subCollections'],
  ]) {
    for (const parent of rows) {
      if (parent.isActive === false) continue
      for (const record of [parent, ...(parent[children] || [])]) {
        if (record.isActive === false) continue
        // Load nested category details through the parent: older API deployments
        // expose children in the list but do not support child detail endpoints.
        const identifier = route === 'categories' ? record.id || record._id || record.slug : record.slug
        if (!identifier) continue
        const parentIdentifier = parent.id || parent._id || parent.slug
        const path = route === 'categories' && record !== parent
          ? `/categories/${encodeURIComponent(parentIdentifier)}?subcategory=${encodeURIComponent(identifier)}`
          : `/${route}/${encodeURIComponent(identifier)}`
        records.push({
          keys: [normalize(record.slug), normalize(record.name)],
          path,
        })
      }
    }
  }

  return groups.map((group) => ({
    label: group.label,
    items: group.items.map(([label, ...aliases]) => {
      const keys = aliases.length ? aliases : [normalize(label)]
      const record = keys.map((key) => records.find((item) => item.keys.includes(key))).find(Boolean)
      return { label, path: record?.path || null }
    }),
  }))
}
