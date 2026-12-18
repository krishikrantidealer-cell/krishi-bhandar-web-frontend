const SESSION_KEY = 'krishi-bhandar-customer-session'

export function saveCustomerSession(session) {
  if (typeof window === 'undefined') return
  const serialized = JSON.stringify(session)
  window.localStorage.setItem(SESSION_KEY, serialized)
  window.sessionStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new CustomEvent('krishi:customer-session'))
}

export function getCustomerSession() {
  if (typeof window === 'undefined') return null
  try {
    let session = window.localStorage.getItem(SESSION_KEY)
    if (!session) {
      session = window.sessionStorage.getItem(SESSION_KEY)
      if (session) {
        window.localStorage.setItem(SESSION_KEY, session)
        window.sessionStorage.removeItem(SESSION_KEY)
      }
    }
    return session ? JSON.parse(session) : null
  } catch {
    return null
  }
}

export function clearCustomerSession() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SESSION_KEY)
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
