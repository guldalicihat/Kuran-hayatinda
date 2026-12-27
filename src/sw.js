import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'

const manifest = self.__WB_MANIFEST
const version = manifest.filter(x => /(?:^|\/)index\.html$/.test(x.url)).map(x => x.revision).join(':')
const scope = new URL(self.registration.scope)
self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()

// Always seek fresh navigation HTML first; precache is the same-build offline fallback.
registerRoute(({ request, url }) => request.mode === 'navigate' && url.origin === scope.origin && url.pathname.startsWith(scope.pathname), async ({ request, url }) => {
  const part = url.pathname.slice(scope.pathname.length)
  const isDiscovery = /^kesif(?:\/|$)/.test(part)
  const known = isDiscovery || part === '' || part === 'index.html'
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 5000)
  try {
    const response = await fetch(request, { cache: 'no-store', signal: abort.signal })
    if (response.ok) return response
    if (!known || response.status < 500) return response
  } catch {
    // A lost connection or temporarily unavailable origin can still use the installed app.
  } finally { clearTimeout(timer) }
  if (isDiscovery && part === 'kesif') return Response.redirect(new URL('kesif/', scope), 302)
  if (known) {
    const fallback = await matchPrecache(new URL(isDiscovery ? 'kesif/index.html' : 'index.html', scope).href)
    if (fallback) return fallback
  }
  return new Response('Bağlantı yok. İnternet bağlantınızı kontrol edip tekrar deneyin.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
})

// Registered after navigation so pre-cached HTML never shadows an online update.
precacheAndRoute(manifest)
registerRoute(({ url }) => url.origin === scope.origin && url.pathname.startsWith(scope.pathname) && (url.pathname.includes('/data/') || url.pathname.includes('/content/')), new NetworkFirst({
  cacheName: 'kuran-data',
  networkTimeoutSeconds: 4,
  plugins: [new ExpirationPlugin({ maxEntries: 400 })],
}))
self.addEventListener('message', event => {
  if (event.data?.type === 'KH_VERSION') event.ports?.[0]?.postMessage({ version })
})
