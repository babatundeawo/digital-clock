/* Digital Clock service worker.
   The build step replaces __BUILD_ID__ on every deploy, so each deploy gets its own cache
   and the browser can tell a new version is available. */
'use strict';

const CACHE_PREFIX = 'digital-clock-';
const CACHE_NAME = CACHE_PREFIX + '__BUILD_ID__';

const PRECACHE = [
  './',
  'index.html',
  'offline.html',
  'manifest.webmanifest',
  'favicon.svg',
  'assets/css/styles.css',
  'assets/js/clock.js',
  'assets/js/pwa.js',
  'assets/fonts/inter-400.woff',
  'assets/fonts/inter-600.woff',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && new URL(request.url).pathname === new URL('./', self.registration.scope).pathname) {
      const cache = await caches.open(CACHE_NAME);
      cache.put('./', response.clone());
    }
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(request, { ignoreSearch: true }))
      || (await cache.match('./'))
      || (await cache.match('offline.html'))
      || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    return Response.error();
  }
}
