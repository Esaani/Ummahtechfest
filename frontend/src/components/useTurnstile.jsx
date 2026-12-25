import { useCallback, useRef } from 'react'

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let scriptPromise = null
function loadTurnstileScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const el = document.createElement('script')
      el.src = SCRIPT_SRC
      el.async = true
      el.onload = () => resolve(window.turnstile)
      el.onerror = () => {
        scriptPromise = null
        reject(new Error('Turnstile failed to load'))
      }
      document.head.appendChild(el)
    })
  }
  return scriptPromise
}

/**
 * Cloudflare Turnstile for a form.
 *   const { widget, getToken, reset } = useTurnstile()
 *   ...render {widget} inside the form...
 *   api.call(data, { turnstileToken: getToken() })   // then reset() after the request
 * With no VITE_TURNSTILE_SITE_KEY the widget is null and the token is '' (dev/test).
 * Tokens are single-use, so call reset() after every submit attempt.
 */
export function useTurnstile() {
  const tokenRef = useRef('')
  const widgetIdRef = useRef(null)
  const nodeRef = useRef(null)

  const containerRef = useCallback((node) => {
    if (!node) {
      if (widgetIdRef.current !== null && window.turnstile) {
        try { window.turnstile.remove(widgetIdRef.current) } catch { /* already gone */ }
      }
      widgetIdRef.current = null
      nodeRef.current = null
      tokenRef.current = ''
      return
    }
    nodeRef.current = node
    loadTurnstileScript()
      .then((turnstile) => {
        if (nodeRef.current !== node) return
        widgetIdRef.current = turnstile.render(node, {
          sitekey: SITE_KEY,
          theme: 'light',
          // Stay invisible unless Cloudflare needs the visitor to do something
          appearance: 'interaction-only',
          callback: (token) => { tokenRef.current = token },
          'expired-callback': () => { tokenRef.current = '' },
          'error-callback': () => { tokenRef.current = '' },
        })
      })
      .catch(() => { /* server will reject the submit with a clear message */ })
  }, [])

  const getToken = useCallback(() => tokenRef.current, [])

  const reset = useCallback(() => {
    tokenRef.current = ''
    if (widgetIdRef.current !== null && window.turnstile) {
      try { window.turnstile.reset(widgetIdRef.current) } catch { /* ignore */ }
    }
  }, [])

  const widget = SITE_KEY ? <div ref={containerRef} data-testid="turnstile" /> : null

  return { widget, getToken, reset }
}
