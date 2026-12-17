const SDK_URL = 'https://fastrr-boost-ui.pickrr.com/assets/js/channels/custom.js'
const STYLE_URL = 'https://fastrr-boost-ui.pickrr.com/assets/styles/shopify.css'

let sdkLoad

function loadSdk() {
  if (typeof window.HeadlessCheckout?.addToCart === 'function') return Promise.resolve(window.HeadlessCheckout)
  sdkLoad ||= new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-fastrr-styles]')) {
      const styles = document.createElement('link')
      styles.rel = 'stylesheet'
      styles.href = STYLE_URL
      styles.dataset.fastrrStyles = ''
      document.head.appendChild(styles)
    }

    const script = document.createElement('script')
    script.src = SDK_URL
    script.async = true
    const finish = () => {
      clearTimeout(timeout)
      script.onload = null
      script.onerror = null
      if (typeof window.HeadlessCheckout?.addToCart === 'function') resolve(window.HeadlessCheckout)
      else {
        script.remove()
        reject(new Error('Fastrr checkout could not load'))
      }
    }
    const timeout = setTimeout(finish, 12000)
    script.onload = finish
    script.onerror = finish
    document.head.appendChild(script)
  }).catch(error => {
    sdkLoad = undefined
    throw error
  })
  return sdkLoad
}

export async function openFastrrCheckout(token, signal) {
  const sdk = await loadSdk()
  signal.throwIfAborted()
  const { origin, pathname, hash } = window.location

  return new Promise((resolve, reject) => {
    let settled = false
    let modalSeen = false
    const finish = (error, result) => {
      if (settled) return
      settled = true
      observer.disconnect()
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
      if (error) reject(error)
      else resolve(result)
    }
    const abort = () => finish(signal.reason)
    const observer = new MutationObserver(checkModal)
    const timeout = setTimeout(() => {
      if (!modalSeen) finish(new Error('Fastrr checkout did not open'))
    }, 15000)

    function checkModal() {
      if (document.getElementById('headless-container')) modalSeen = true
      else if (modalSeen) finish(null, 'closed')
    }

    signal.addEventListener('abort', abort, { once: true })
    observer.observe(document.body, { childList: true, subtree: true })
    try {
      sdk.addToCart(null, token, { fallbackUrl: origin + pathname + hash }, () => finish(null, 'returned'))
      checkModal()
    } catch (error) {
      finish(error)
    }
  })
}
