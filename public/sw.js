
// ZAM-LEARN Service Worker
// Mandatory fetch handler for PWA installability on Chrome/Android
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Required empty fetch handler
});
