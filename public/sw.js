
/**
 * ZAM-LEARN Service Worker
 * Required for PWA installation on Android and Chrome.
 */

const CACHE_NAME = 'zam-learn-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // A fetch handler is mandatory for Chrome's "Add to Home Screen" heuristic.
  // Using a simple network-first strategy for the prototype.
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
