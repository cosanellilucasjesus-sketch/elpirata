/* Development Push Service Worker (NO fetch caching so Vite preview never serves stale bundles) */
importScripts('/push-handlers.js');

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
