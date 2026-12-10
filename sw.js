// Bump this on every deploy so old clients pick up the new app shell.
const CACHE_NAME = 'cr-purchase-offline-v1-1-2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json'
];

// Install: pre-cache core files and wait for user to tap "Update Now"
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
});

// Activate when the app sends SKIP_WAITING (from the "Update Now" button)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: Network-first for HTML, Cache-first for static assets, Network-only for Supabase API
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Never intercept Supabase REST/Realtime calls or non-GET requests
  if (url.hostname.includes('supabase.co') || event.request.method !== 'GET') {
    return;
  }

  // Navigation / index.html: Try network first, fallback to cached index.html when offline
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Scripts, styles, fonts, icons: Cache-first, then network & save to cache
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
