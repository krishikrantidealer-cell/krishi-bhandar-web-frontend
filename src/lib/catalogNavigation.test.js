import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCatalogNavigation } from './catalogNavigation.js'

const getItem = (groups, group, label) => groups.find((item) => item.label === group).items.find((item) => item.label === label)

test('resolves nested categories by ID and PGRs by backend identity', () => {
  const groups = buildCatalogNavigation([
    { id: 'fertilizer-id', name: 'Fertilizers', slug: 'fertilizers', subCategories: [
      { id: 'organic-id', name: 'Organic-Fertilizer', slug: 'organic-fertilizer' },
    ] },
    { id: 'pgr-id', name: 'PGRs', slug: 'pgrs' },
  ])
  assert.equal(getItem(groups, 'Fertilizers', 'Organic Fertilizers').path, '/categories/fertilizer-id?subcategory=organic-id')
  assert.equal(getItem(groups, 'Fertilizers', 'Plant Growth Regulators').path, '/categories/pgr-id')
  assert.deepEqual(groups.map((group) => group.label), [
    'Fertilizers', 'Insecticides / Pesticides', 'Fungicides', 'Herbicides / Weedicides', 'Bio Products',
  ])
})

test('missing and inactive categories never receive invented destinations', () => {
  const groups = buildCatalogNavigation([
    { id: 'hidden', slug: 'hydroponics', isActive: false },
    { id: 'parent', isActive: false, subCategories: [{ id: 'child', slug: 'bio-nematicides' }] },
    { id: 'fertilizers', slug: 'fertilizers', subCategories: [{ id: 'organic', slug: 'organic-fertilizer', isActive: false }] },
  ])
  for (const label of ['Hydroponics', 'Micronutrient Fertilizers', 'Organic Fertilizers']) {
    assert.equal(getItem(groups, 'Fertilizers', label).path, null)
  }
  assert.equal(getItem(groups, 'Bio Products', 'Bio Nematicides').path, null)
})

test('uses existing collection slugs when no matching category exists', () => {
  const groups = buildCatalogNavigation([], [{ slug: 'hydroponics', name: 'Hydroponics' }])
  assert.equal(getItem(groups, 'Fertilizers', 'Hydroponics').path, '/collections/hydroponics')
})

test('prefers exact bio categories over singular legacy aliases', () => {
  const groups = buildCatalogNavigation([
    { id: 'parent', subCategories: [{ id: 'legacy', slug: 'bio-fungicide' }] },
    { id: 'current', slug: 'bio-fungicides' },
  ])
  assert.equal(getItem(groups, 'Fungicides', 'Bio Fungicides').path, '/categories/current')
})
