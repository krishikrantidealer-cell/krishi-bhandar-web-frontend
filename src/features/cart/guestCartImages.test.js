import test from 'node:test'
import assert from 'node:assert/strict'
import { guestCartImageNeedsRefresh, refreshedGuestCartImage } from './guestCartImages.js'

const signed = 'https://storage.googleapis.com/bucket/low.webp?X-Goog-Date=20261207T100000Z&X-Goog-Expires=21600'

test('a returning guest refreshes an expired preferred thumbnail even if another version is saved', () => {
  const item = { image: '/old.webp', imageVariants: [{ low: signed, mid: '/other.webp' }] }
  assert.equal(guestCartImageNeedsRefresh(item, Date.parse('2026-12-07T15:58:00Z')), false)
  assert.equal(guestCartImageNeedsRefresh(item, Date.parse('2026-12-07T15:59:30Z')), true)
  assert.equal(guestCartImageNeedsRefresh(item, Date.parse('2026-12-08T10:00:00Z')), true)
  assert.equal(guestCartImageNeedsRefresh({ image: '/static.webp' }), false)
})

test('an image refresh preserves the saved pack, quantity and price', () => {
  const item = { id: 'product', variantId: 'pack', quantity: 2, price: 100, image: signed }
  const current = { image: '/new.webp', imageVariants: [{ low: '/new.webp' }] }
  const updated = refreshedGuestCartImage(item, current)
  assert.deepEqual(updated, { ...item, ...current })
  assert.equal(refreshedGuestCartImage(updated, current), updated)
})
