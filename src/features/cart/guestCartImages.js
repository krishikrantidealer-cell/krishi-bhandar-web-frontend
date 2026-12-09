function signedExpiry(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.hostname !== 'storage.googleapis.com') return null
    const stamp = url.searchParams.get('X-Goog-Date')
    const expires = Number(url.searchParams.get('X-Goog-Expires'))
    const parts = stamp?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)
    if (!parts || expires <= 0 || !Number.isFinite(expires)) return null
    const [, year, month, day, hours, minutes, seconds] = parts.map(Number)
    return Date.UTC(year, month - 1, day, hours, minutes, seconds) + expires * 1000
  } catch {
    return null
  }
}

export function guestCartImageNeedsRefresh(item, now = Date.now()) {
  const { low, mid, original } = item.imageVariants?.[0] || {}
  const source = low || mid || original || item.image
  const expires = signedExpiry(source)
  return !source || source === '/placeholder.svg' || (expires !== null && expires <= now + 60_000)
}

export function refreshedGuestCartImage(item, product) {
  if (!product) return item
  const image = product.image || ''
  const imageVariants = product.imageVariants || []
  if (item.image === image && JSON.stringify(item.imageVariants || []) === JSON.stringify(imageVariants)) return item
  return { ...item, image, imageVariants }
}
