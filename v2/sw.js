// Guarda la app para que funcione sin conexión en la fiesta y se actualice sola cuando hay red.
const C = 'visuales2-app-v4';   // Visuales 2: cachés propias, no borra las de Visuales 1
const FILES = ['./', './index.html', './app.js', './v2data.js', './p3d.js', './depth.js', './render.js', './fx.js', './sim.js', './analog.js', './vectors.js', './mesa2.js', './bodyfx.js', './flower.js', './strata.js', './colorflow.js', './mosaic.js', './physics.js', './face.js', './grow.js', './head3d.js', './cloud3d.js', './facemodel.js', './montage.js', './longmovie.js', './projects.js', './gestures.js', './circuit.js', './spectrum.js', './facefx.js', './synth.js', './create.js', './charstyle.js', './worlds.js', './worldgen.js', './worldassets.js', './pixel.js', './dance.js', './proyector.js', './salida.html', './gamepad.js', './fonts/silkscreen-latin-400-normal.woff2', './fonts/silkscreen-latin-700-normal.woff2', './fonts/vt323-latin-400-normal.woff2', './fonts/press-start-2p-latin-400-normal.woff2', './ar.js', './audio.js', './presets.js', './detail.js', './detail-worker.js', './model.json', './weights.js', './manifest.webmanifest', './icon.svg', './logo-leafar.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k.startsWith('visuales2-app')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); const same = u.origin === location.origin;
  if (!same && u.host !== 'cdn.jsdelivr.net') return;
  // la red primero y sin caché HTTP antigua, para que todos los archivos sean de la misma versión
  const req = same ? (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' })) : fetch(e.request);
  e.respondWith(req.then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(() => {}); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
