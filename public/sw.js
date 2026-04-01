// ZAM-LEARN Official Service Worker
// This file is required for Chrome/Android to enable PWA installation.

const CACHE_NAME = 'zam-learn-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// The fetch handler is mandatory for the "Install" prompt to appear in Chrome
self.addEventListener('fetch', (event) => {
  // For this portal, we prefer a network-first approach to ensure AI content is fresh
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
