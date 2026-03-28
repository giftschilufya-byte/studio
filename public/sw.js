// ZAM-LEARN Service Worker
// Essential for PWA installability on Chrome/Android

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Chrome on Android requires a fetch event listener to trigger the "Install" prompt.
  // We can pass the request through to the network directly.
  event.respondWith(fetch(event.request));
});
