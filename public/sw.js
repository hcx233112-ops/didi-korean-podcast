const PREFIX = 'didi-podcast-'
const DATA_CACHE = PREFIX + 'data-v3'
const STATIC_CACHE = PREFIX + 'static-v3'
const ACTIVE_CACHES = new Set([DATA_CACHE, STATIC_CACHE])
const MAX_DATA_ENTRIES = 320

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && !ACTIVE_CACHES.has(key)).map(key => caches.delete(key))))
    .then(() => self.clients.claim()))
})

async function remember(cache, request, response, maxEntries = 0) {
  if (!response.ok) return
  try {
    await cache.put(request, response.clone())
    if (maxEntries > 0) {
      const keys = await cache.keys()
      await Promise.all(keys.slice(0, Math.max(0, keys.length - maxEntries)).map(key => cache.delete(key)))
    }
  } catch { /* A full/disabled cache must not break playback. */ }
}

async function network(request, timeoutMs = 6000) {
  if (!timeoutMs) return fetch(request)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try { return await fetch(request, { signal: controller.signal }) }
  finally { clearTimeout(timeout) }
}

function offline() {
  return new Response(JSON.stringify({ error: 'offline' }), {
    status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const isData = url.pathname.startsWith('/data/')
  const isStatic = url.pathname.startsWith('/_next/static/')
  if (!isData && !isStatic) return
  // Keep /_next/static/* separate so FIFO transcript eviction never drops page bundles.
  const cachePromise = caches.open(isData ? DATA_CACHE : STATIC_CACHE).catch(() => null)
  const fresh = isData ? network(request, 6000).then(async response => {
    const cache = await cachePromise
    if (cache) await remember(cache, request, response, MAX_DATA_ENTRIES)
    return response
  }).catch(() => null) : null
  if (fresh) event.waitUntil(fresh.then(() => undefined))
  event.respondWith((async () => {
    const cache = await cachePromise
    const cached = cache ? await cache.match(request).catch(() => undefined) : undefined
    if (url.pathname.startsWith('/data/videos/')) {
      const response = await fresh
      return response?.ok ? response : cached || response || offline()
    }
    if (cached) return cached
    if (fresh) return await fresh || offline()
    try {
      const response = await network(request, 0)
      if (cache) await remember(cache, request, response, 0)
      return response
    } catch { return offline() }
  })())
})
