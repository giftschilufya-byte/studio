
/**
 * ZAM-LEARN Progressive Web App Service Worker
 * 
 * Required for Chrome/Android "Install" functionality.
 * Satisfies the high-engagement heuristic for installability.
 */

const CACHE_NAME = 'zam-learn-v1';

// Mandatory fetch handler for Chrome installability
self.addEventListener('fetch', (event) => {
  // Let the browser handle the fetch request normally
  // This satisfies the "has a fetch handler" requirement
  return;
});

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});
