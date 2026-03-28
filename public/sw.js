// Minimal Service Worker for PWA Installation Support
const CACHE_NAME = 'zam-learn-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// The fetch event handler is a mandatory requirement for Chrome to show the Install prompt
self.addEventListener('fetch', (event) => {
  // Standard network-first strategy for a dynamic app
  event.respondWith(
    fetch(event.request).catch(() => {
      // Offline fallback can be implemented here if needed
      return caches.match(event.request);
    })
  );
});
