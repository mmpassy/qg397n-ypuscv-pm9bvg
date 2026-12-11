const CACHE = 'ma-journee-v20';
const FILES = [
  './',
  'index.html',
  'css/app.css',
  'manifest.webmanifest',
  'robots.txt',
  'fonts/cormorant-garamond-latin-500-normal.woff2',
  'fonts/cormorant-garamond-latin-600-normal.woff2',
  'fonts/cormorant-garamond-latin-500-italic.woff2',
  'js/util.js',
  'js/store.js',
  'js/astro.js',
  'js/data/inspiration.js',
  'js/data/verites.js',
  'js/data/extras.js',
  'js/ui.js',
  'js/engine.js',
  'js/app.js',
  'js/views/today.js',
  'js/views/planning.js',
  'js/views/goals.js',
  'js/views/content.js',
  'js/views/more.js',
  'js/views/journal.js',
  'js/views/history.js',
  'js/views/todo.js',
  'js/views/agenda.js',
  'js/views/culture.js',
  'js/views/strategy.js',
  'js/views/daynote.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow('./');
  }));
});
