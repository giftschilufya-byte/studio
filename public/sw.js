// ZAM-LEARN Progressive Web App Service Worker
const CACHE_NAME = 'zam-learn-v1';

// Mandatory fetch listener for PWA installability in Chrome/Android
self.addEventListener('fetch', (event) => {
  // Simple pass-through for now, required by Chrome installation heuristics
  event.respondWith(fetch(event.request));
});

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});
