// Guarda la app para que funcione sin conexión en la fiesta y se actualice sola cuando hay red.
const C = 'visuales2-app-v65';   // Visuales 2: cachés propias (Visuales 1 vive ahora en /v1/ y conserva las suyas)
const FILES = ['./', './index.html', './app.js', './rayosx.js', './craneo.js', './motion.js', './foto3d.js', './apariciones.js', './multicam.js', './anemonas.js', './trazo.js', './trazos.js', './multicam-ui.js', './fotodemo.js', './impacto.js', './motionfx.js', './motion-ui.js', './motion-worker.js', './v2data.js', './p3d.js', './headfit.js', './skel.js', './personas.js', './batalla.js', './fx2d.js', './fama.js', './replay.js', './modos.js', './modos2.js', './anillos.js', './vec3d.js', './filamentos.js', './techotree.js', './director.js', './luces.js', './energia.js', './techotree.bin', './manos.js', './part3.js', './coche.js', './activos.js', './bandas.js', './vec3dgeo.js', './vec3dmodels.js', './vec3dworker.js', './vec3dphoto.js', './fxpro.js', './hair.js', './pfx.js', './pfxworker.js', './pfxcat.js', './pfxfiles.js', './poses.js', './remote.js', './pixelart.js', './lugares.js', './diorama.js', './cam.html', './cam.js', './cam.webmanifest', './lib/peer/peerjs.min.js', './lib/peer/qrcode.mjs', './lib/fonts/bangers.woff2', './lib/head/head_template.bin', './lib/head/skin.jpg', './depth.js', './render.js', './mosh.js', './fx.js', './sim.js', './analog.js', './vectors.js', './mesa2.js', './bodyfx.js', './flower.js', './strata.js', './colorflow.js', './mosaic.js', './physics.js', './face.js', './grow.js', './head3d.js', './cloud3d.js', './facemodel.js', './montage.js', './longmovie.js', './longfx.js', './projects.js', './gestures.js', './circuit.js', './spectrum.js', './facefx.js', './synth.js', './create.js', './charstyle.js', './worlds.js', './worldgen.js', './worldassets.js', './pixel.js', './dance.js', './proyector.js', './salida.html', './gamepad.js', './fonts/silkscreen-latin-400-normal.woff2', './fonts/silkscreen-latin-700-normal.woff2', './fonts/vt323-latin-400-normal.woff2', './fonts/press-start-2p-latin-400-normal.woff2', './ar.js', './audio.js', './presets.js', './detail.js', './detail-worker.js', './model.json', './weights.js', './manifest.webmanifest', './icon.svg', './logo-leafar.png'];
// motores 3D opcionales (grandes): se guardan después, sin bloquear la instalación
const LAZY = ['./craneo.bin', './p3db.js', './p3dp.js', './p3dw.js', './p3do.js'];
// Esqueletos (MediaPipe y sus modelos, unos 33 MB): caché propia que sobrevive a las actualizaciones de la app, para que en la
// fiesta funcione sin internet aunque sea la primera vez que se abre Esqueletos allí. Si cambia la versión, cambia el nombre.
const MP = 'visuales2-mp-1.3.0', MPF = ['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm', 'pose_landmarker_lite.task', 'hand_landmarker.task', 'face_landmarker.task'].map(f => './lib/mpt/' + f);
// motores de Motion Detect (MoveNet y ONNX Runtime, unos 39 MB): se guardan al usarlos la primera vez, en su propia caché
const PO = 'visuales2-pose-1';
const mpFill = () => caches.open(MP).then(c => Promise.all(MPF.map(f => c.match(f).then(m => m || c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
try { importScripts('./pfxfiles.js'); } catch (e) {}   // Pixel FX: sus 280 archivos (núcleo y efectos), guardados uno a uno sin bloquear la instalación
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))
  .then(() => Promise.all((self.PFX_FILES || []).concat(LAZY).map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))).then(() => mpFill()).then(() => self.skipWaiting())));
// al pasar la raíz de Visuales 1 a Visuales 2: se borra de las cachés antiguas de Visuales 1 todo lo que no sea de /v1/
const clean1 = k => caches.open(k).then(c => c.keys().then(rs => Promise.all(rs.filter(r => !new URL(r.url).pathname.includes('/v1/')).map(r => c.delete(r)))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => k.startsWith('visuales2-app') || k.startsWith('visuales2-mp') ? (k !== C && k !== MP ? caches.delete(k) : 0) : k.startsWith('visuales-app') ? clean1(k) : 0))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); const same = u.origin === location.origin;
  if (!same && u.host !== 'cdn.jsdelivr.net') return;
  if (same && u.pathname.includes('/lib/mpt/')) {   // Esqueletos: primero lo guardado (no cambia nunca dentro de una versión)
    e.respondWith(caches.open(MP).then(c => c.match(e.request, { ignoreSearch: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; })))); return; }
  if (same && u.pathname.includes('/lib/pose/')) { e.respondWith(caches.open(PO).then(c => c.match(e.request, { ignoreSearch: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()).catch(() => {}); return r; })))); return; }
  // la red primero y sin caché HTTP antigua, para que todos los archivos sean de la misma versión
  const req = same ? (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' })) : fetch(e.request);
  e.respondWith(req.then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(() => {}); return r; }).catch(() => caches.open(C).then(c => c.match(e.request, { ignoreSearch: true }))));
});
