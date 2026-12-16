/* NOVA Desktop offline shell cache. Remote APIs remain online-only. */
const CACHE_NAME = 'nova-desktop-shell-v27.14';
const CORE = [
  './', './index.html', './style.css', './v2.css', './nova-studio.css',
  './app.js', './apps.js', './apps2.js', './v2.js', './nova-studio.js', './nova-ultimate.js', './nova-ultimate.css',
  './manifest.webmanifest', './nova-mark.png', './nova-mark-192.png',
  './nova-mark-64.png', './nova-mark-32.png', './nova-mark-16.png', './nova-splash.webp',
  './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('nova-desktop-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy)); return response;
    }).catch(() => caches.match('./index.html', { ignoreSearch: true })));
    return;
  }
  event.respondWith(caches.match(request, { ignoreSearch: true }).then(cached => cached || fetch(request).then(response => {
    if (response.ok) { const copy=response.clone(); caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)); }
    return response;
  })));
});
