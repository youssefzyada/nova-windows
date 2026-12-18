/* NOVA Desktop offline shell cache. Remote APIs remain online-only.
   v27.14: the page asks for style.css?v=27.14 and app.js?v=27.14, so the cache is filled with
   those exact URLs and matched exactly first. A loose (query-ignoring) match is only used as a
   last resort when the network is gone, so a new version never serves the previous version's code. */
const VERSION = '27.74';
const CACHE_NAME = 'nova-desktop-shell-v' + VERSION + '-r62';   /* r2: bump whenever any asset changes */
const V = '?v=' + VERSION;
const CORE = [
  './', './index.html', './desktop.html',
  './style.css' + V, './v2.css' + V, './nova-studio.css' + V, './nova-ultimate.css' + V, './nova-browser.css' + V, './nova-phone.css' + V, './nova-install.css' + V, './nova-ai.css' + V, './nova-messages.css' + V, './nova-auth.css' + V, './nova-v7.css' + V, './nova-files.css' + V, './nova-downloads.css' + V, './nova-offline.css' + V, './nova-page.css' + V, './nova-sync.css' + V,
  './app.js' + V, './apps.js' + V, './apps2.js' + V, './v2.js' + V,
  './nova-studio.js' + V, './nova-ultimate.js' + V, './nova-browser.js' + V, './nova-websearch.js' + V, './nova-phone.js' + V, './nova-install.js' + V, './nova-ai.js' + V, './nova-messages.js' + V, './nova-auth.js' + V, './nova-v7.js' + V, './nova-files.js' + V, './nova-downloads.js' + V, './nova-offline.js' + V, './nova-page.js' + V, './nova-sync.js' + V, './nova-version.js' + V,
  './manifest.webmanifest', './nova-mark.png', './nova-mark-192.png',
  './nova-mark-64.png', './nova-mark-32.png', './nova-mark-16.png', './nova-splash.webp',
  './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('nova-desktop-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* a page load: fresh when the network answers, the cached shell when it does not */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
          return response;
        }
        throw new Error('navigation ' + (response ? response.status : 'failed'));
      }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./index.html', { ignoreSearch: true })))
    );
    return;
  }

  /* assets: this version's copy first, network next, and only then any older cached copy */
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const exact = await cache.match(request);
    if (exact) return exact;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') cache.put(request, response.clone());
      return response;
    } catch (err) {
      const loose = await cache.match(request, { ignoreSearch: true });
      if (loose) return loose;
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});

/* v27.52 — let the page ask a waiting worker to take over immediately */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'NOVA_SKIP_WAITING') self.skipWaiting();
});
