// Офлайн-режим: спершу мережа, якщо її немає — збережена копія.
const CACHE = 'mydash-v14';
const SHELL = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.destination === 'image' && !req.url.startsWith(self.location.origin)) return; // чужі постери не зберігаємо
  if (req.method !== 'GET' || req.url.includes('bank.gov.ua') || req.url.includes('/api/') || req.url.includes('/work-files/') || /googleapis.com|google.com|gstatic.com|ytimg.com|youtube/.test(req.url)) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
