import { getCustomerSession, updateCustomerSession, clearCustomerSession } from './customerSession'

const DEFAULT_API_BASE_URL = 'https://backend-bhandar-205278744741.asia-south1.run.app'
let refreshInFlight

function readableHtmlText(html) {
  if (typeof DOMParser === 'undefined') return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const document = new DOMParser().parseFromString(String(html), 'text/html')
  document.querySelectorAll('script,style,template,noscript').forEach((node) => node.remove())
  return (document.body.textContent || '').replace(/\s+/g, ' ').trim()
}

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL
    : import.meta.env.DEV
      ? ''
      : DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

/** Make a request to the deployed Krishi Bhandar API. */
export async function apiRequest(path, { token, headers, body, baseUrl = API_BASE_URL, ...options } = {}) {
  const { allowRefresh = true, ...fetchOptions } = options
  const requestHeaders = new Headers(headers)
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const needsAuthCookie = [
    '/api/auth/verify-otp',
    '/api/auth/customer-login',
    '/api/auth/refresh',
    '/api/auth/logout',
    '/api/auth/logout-all',
  ].includes(normalizedPath)

  if (body !== undefined && !isFormData && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  if (token) requestHeaders.set('Authorization', `Bearer ${token}`)

  let response
  try {
    response = await fetch(`${baseUrl}${normalizedPath}`, {
      ...fetchOptions,
      // Public reads and bearer-token APIs must work with a wildcard CORS origin.
      // Cookies are needed only for the customer refresh-session lifecycle.
      credentials: needsAuthCookie ? 'include' : 'omit',
      headers: requestHeaders,
      body: body === undefined || isFormData || typeof body === 'string'
        ? body
        : JSON.stringify(body),
    })
  } catch (error) {
    throw new Error(`Could not reach the Krishi Bhandar API. ${error.message}`)
  }

  if (response.status === 401 && token && allowRefresh && path !== '/api/auth/refresh'
    && path !== '/api/auth/logout') {
    const current = getCustomerSession()
    if (current?.token === token && current?.csrfToken) {
      refreshInFlight ||= apiRequest('/api/auth/refresh', {
        method: 'POST',
        baseUrl,
        headers: { 'X-CSRF-Token': current.csrfToken },
        body: {},
        allowRefresh: false,
      }).then((result) => {
        const session = result?.data || result
        if (!session?.token || !session?.csrfToken) throw new Error('The API returned an invalid refreshed customer session.')
        if (getCustomerSession()?.token !== token) throw new Error('The customer session changed.')
        updateCustomerSession({ token: session.token, csrfToken: session.csrfToken, customer: session.customer || current.customer })
        return session.token
      }).catch((error) => {
        if ((error.status === 401 || error.status === 403) && getCustomerSession()?.token === token) clearCustomerSession()
        throw error
      }).finally(() => { refreshInFlight = undefined })
      try {
        const refreshedToken = await refreshInFlight
        return apiRequest(path, { token: refreshedToken, headers, body, baseUrl, ...fetchOptions, allowRefresh: false })
      } catch (refreshError) {
        throw refreshError
      }
    }
    if (current?.token === token && !current?.csrfToken) {
      clearCustomerSession()
    }
  }

  const contentType = response.headers.get('content-type') || ''
  const isHtml = contentType.includes('text/html')
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (isHtml || (typeof data === 'string' && /^\s*(?:<!doctype\s+html|<html|<head|<body)/i.test(data))) {
    const message = readableHtmlText(data)
    throw new Error(message || `The API returned an HTML page instead of JSON (HTTP ${response.status}).`)
  }

  if (!response.ok) {
    const message = typeof data === 'object' && data !== null
      ? data.message || data.error
      : data
    const error = new Error(message || `API request failed (${response.status})`)
    error.status = response.status
    if (typeof data === 'object' && data !== null && data.code) error.code = data.code
    if (response.status === 401 && token && !allowRefresh && getCustomerSession()?.token === token) clearCustomerSession()
    throw error
  }

  return data
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
}
