// ZAM-LEARN Progressive Web App Service Worker
const CACHE_NAME = 'zam-learn-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Required by Chrome to enable the "Install App" prompt.
  // This ensures the browser knows the app can handle network requests.
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
