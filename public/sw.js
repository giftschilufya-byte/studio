
// ZAM-LEARN Progressive Web App Service Worker
// Required for Chrome/Android Installability

const CACHE_NAME = 'zam-learn-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Basic fetch handler required by Chrome heuristic for PWA installation
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
