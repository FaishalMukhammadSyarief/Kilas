/* global self, caches, fetch, URL, __FILES__ */
// Vite injects this build's asset list. Collection data stays exclusively in IndexedDB.
const files = __FILES__
const cacheKey = 'kilas-static-__VERSION__'

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheKey).then(cache => cache.addAll(files)))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('kilas-static-') && key !== cacheKey) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = request.mode === 'navigate' ? '/index.html' : url.pathname
  if (!files.includes(path)) return
  event.respondWith(caches.open(cacheKey).then(async cache => (await cache.match(path)) ?? fetch(request)))
})
