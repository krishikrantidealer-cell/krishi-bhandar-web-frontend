import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../../lib/api'

// The public socket sends revision hints only. Blog content is always fetched
// through the normal API, including after a reconnect.
export default function useBlogUpdates() {
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let socket, timer, refreshTimer, stopped = false, attempts = 0, lastBlogRevision
    const refresh = () => {
      window.clearTimeout(refreshTimer)
      refreshTimer = window.setTimeout(() => setRevision(value => value + 1), 150)
    }
    const connect = () => {
      if (stopped || typeof WebSocket === 'undefined') return
      const url = new URL(API_BASE_URL || window.location.origin, window.location.origin)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      url.pathname = `${url.pathname.replace(/\/$/, '')}/api/storefront/ws`
      url.search = ''
      url.hash = ''
      try { socket = new WebSocket(url) } catch { schedule(); return }
      socket.onopen = () => { attempts = 0; refresh() }
      socket.onmessage = event => {
        try {
          const message = JSON.parse(event.data)
          if (message.type !== 'storefront.changed' || !message.revisions) return
          const next = message.revisions.blogs
          if (next !== lastBlogRevision) {
            lastBlogRevision = next
            refresh()
          }
        } catch { /* Ignore malformed notifications. */ }
      }
      socket.onerror = () => socket?.close()
      socket.onclose = schedule
    }
    const schedule = () => {
      if (stopped || timer) return
      const delay = Math.min(30000, 1000 * 2 ** Math.min(attempts++, 5)) + Math.random() * 500
      timer = window.setTimeout(() => { timer = null; connect() }, delay)
    }
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    connect()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      window.clearTimeout(refreshTimer)
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
      if (socket) {
        socket.onclose = null
        socket.onerror = null
        socket.onmessage = null
        socket.close()
      }
    }
  }, [])
  return revision
}
