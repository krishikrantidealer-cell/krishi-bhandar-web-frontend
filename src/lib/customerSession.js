const SESSION_KEY = 'krishi-bhandar-customer-session'

export function saveCustomerSession(session) {
  if (typeof window === 'undefined') return
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  window.dispatchEvent(new CustomEvent('krishi:customer-session'))
}

export function getCustomerSession() {
  if (typeof window === 'undefined') return null
  try {
    const session = window.sessionStorage.getItem(SESSION_KEY)
    return session ? JSON.parse(session) : null
  } catch {
    return null
  }
}

export function clearCustomerSession() {
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(SESSION_KEY)
    window.dispatchEvent(new CustomEvent('krishi:customer-session'))
  }
}

export function updateCustomerSession(patch) {
  const session = getCustomerSession()
  if (!session) return null
  const updated = { ...session, ...patch }
  saveCustomerSession(updated)
  return updated
}
