export function safeTelHref(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '')
  return /^\+?\d{10,15}$/.test(cleaned) ? `tel:${cleaned}` : ''
}

export function safeMailtoHref(email) {
  const cleaned = String(email || '').trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) ? `mailto:${cleaned}` : ''
}

export function safeWhatsappHref(link, number) {
  const raw = String(link || '').trim()
  if (raw) {
    try {
      const parsed = new URL(raw)
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
        return parsed.href
      }
    } catch {
      return ''
    }
    return ''
  }
  const digits = String(number || '').replace(/\D/g, '')
  return /^\d{10,15}$/.test(digits) ? `https://wa.me/${digits}` : ''
}
