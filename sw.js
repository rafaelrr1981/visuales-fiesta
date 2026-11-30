// Guarda la app para que funcione sin conexión en la fiesta.
const C = 'visuales-app-v5';
const FILES = ['./', './index.html', './app.js', './depth.js', './render.js', './fx.js', './sim.js', './ar.js', './audio.js', './presets.js', './detail.js', './model.json', './weights.js', './manifest.webmanifest', './icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k.startsWith('visuales-app')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); if (u.origin !== location.origin && u.host !== 'cdn.jsdelivr.net') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
