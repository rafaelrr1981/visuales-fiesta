import './v2data.js';
import { CAB } from './cabeza-viva.js';
import { RemoteCams } from './remote.js';
import { Deslizar } from './deslizar.js';
import { Places, makePlace, STYLES, styleOpts, learnStyle, thumb } from './lugares.js';
import { CLIMAS } from './diorama.js';
import { Bandas } from './bandas.js';
import { LM_FX } from './longfx.js';
import { V3, V3_STYLES, V3_DIRS, V3_SRCS, V3_PALS, V3_PAL_NAMES, v3SetPhoto, v3SetGLB } from './vec3d.js';
import { V3_PARAMS, V3_LOOKS, FL_PARAMS, TT_PARAMS, MN_PARAMS, Q3_PARAMS, DL_PARAMS, DN_PARAMS, CN_PARAMS, RX_PARAMS, MD_PARAMS, FO_PARAMS, AP_PARAMS, MC_PARAMS, TZ_PARAMS, AN_PARAMS, CO_PARAMS, IO_PARAMS, RE_PARAMS, CB_PARAMS, IA_PARAMS, EU_PARAMS, MT_PARAMS, MT_ANTES, PP_PARAMS, P2_PARAMS, NV_PARAMS, CU_PARAMS, BANDA_F } from './presets.js';
import { montaMC } from './multicam-ui.js';
import { montaMulti } from './multi-ui.js';
import { montaPila } from './pila-ui.js';
import { montaMotion } from './motion-ui.js';
import { montaDMX } from './dmx-ui.js';
import { Q3_SYS, Q3_PALS, Q3_SYSPAL } from './part3.js';
import { MN_STYLES } from './manos.js';
import { ride } from './coche.js';
import { activa, activosDef } from './activos.js';
import { Oido, Director, ESTADOS } from './director.js';
import { ENERGIA } from './energia.js';
import { fxHasText } from './facefx.js';
import { RIDE_PARAMS } from './presets.js';
import { mandosDe } from './mandos.js';
import { FL_KINDS, FL_VIEWS, FL_PALS } from './filamentos.js';
import { RG_PALS, RG_PAL_NAMES, RG_PATS, RG_WMODES, RG_AUD } from './anillos.js';
import { FM_AUD } from './facefx.js';
import { AN_PALS } from './anemonas.js';
import { CO_MUES } from './cordillera.js';
import { IO_MUES, Idolo } from './idolo.js';
import { RECIEN } from './recien.js';
import { montaIdolo } from './idolo-ui.js';
import { RE_MUES } from './recinto.js';
import { CB_MUES } from './cabina.js';
import { RC_K, RC_NOM, RC_MUES, RC_PALS } from './cabina-retro.js';
import { DL_MUES } from './doble.js';
import { TZ_PALS } from './trazos.js';
import { EU_PALS } from './esculturas.js';
import { MT_COL, MateriaFX } from './materia.js';
import { montaMateria } from './materia-ui.js';
import { PP_NOM, muestra } from './palpito.js';
import { montaPalpito } from './palpito-ui.js';
import { Fuentes, esFuente } from './fuentes.js';
import { Foco } from './foco.js';
import { focusDist, focusDe, focusLabel } from './foco-escala.js';
import { montaGente } from './gente-ui.js';
import { montaGenteTab } from './gente-tab.js';
import { montaMapa } from './mapa-ui.js';
import { campo, TONOS } from './quien.js';
import { montaCuerpo } from './cuerpo-ui.js';
import { Gente } from './gente.js';
import { AP_MUES } from './apariciones.js';
import { CU_MUES } from './cuerpofx.js';
import { P2_PALS } from './pixel2.js';
import { CLIMA, RAFAGAS } from './pfx.js';
import { PFX_CATS } from './pfxcat.js';
import { Hondura } from './hondo.js';
import { DetailDepth } from './detail.js';
import { ARMode } from './ar.js';
import { Personas, PARTES, PARTE_NOM } from './personas.js';
import { Renderer, P3_ENGINES, SOLOS, fxOrden } from './render.js';
import { Ritmo, Registro } from './ritmo.js';
import { Nitidez } from './nitidez.js';
import { Foto3D } from './foto3d.js';
import { AudioEngine, SpectrumEditor, BAND_COLORS } from './audio.js';
import { CON_MATE } from './contorno.js';
import { CARAS_N, MOSH_PARAMS, MOD_INFO, PARAMS, TARGETS, SOURCES, PALETTES, FACTORY, VIEWS, DEFAULTS, MESA_PARAMS, VEC_PARAMS, MESA2_PARAMS, M2_OPTS, BODY_PARAMS, FLOWER_PARAMS, STRATA_PARAMS, CFLOW_PARAMS, MOSAIC_PARAMS, PHYS_PARAMS, FACE_PARAMS, GROW_PARAMS, HEAD_PARAMS, LONG_PARAMS, CIRC_PARAMS, WORLD_PARAMS, SPECTRO_PARAMS, SYN_PARAMS, SY_PALS, CREATE_PARAMS, P3D_PARAMS, DIO_PARAMS, SKEL_PARAMS, RING_PARAMS, MESH_PARAMS, TRIGGERS, EVO_KEYS, applyMods } from './presets.js';
import { SY_SRC } from './synth.js';
import { CR_STYLES } from './create.js';
import { CH_STYLES } from './charstyle.js';
import { VMODES } from './vectors.js';
import { BMODES, BAXES } from './bodyfx.js';
import { FSHAPES, FRENDER, FCOMP } from './flower.js';
import { SSRC } from './strata.js';
import { CF_PALS } from './colorflow.js';
import { MZ_PALS } from './mosaic.js';
import { PH_MODES } from './physics.js';
import { FA_PALS } from './face.js';
import { GR_PALS, GR_PATTERNS } from './grow.js';
import { HD_PALS, HD_MODES } from './head3d.js';
import { LM_PALS } from './longmovie.js';
import { CR_PALS, CR_MODES } from './circuit.js';
import { SX_PALS, SX_MODES, SX_NB } from './spectrum.js';
import { OBJ_CATS } from './worlds.js';
import { setFaceDetector, fileCanvas, canvasOf, makeCharacter, makeObject, makeLandscape, saveItem, deleteItem, loadItems, findMouth } from './worldassets.js';
import { GameInput, mountTouchPad } from './gamepad.js';
import { analyzeVideo, planMontage, Player } from './montage.js';
import { projects, media, collectGarbage, exportProject, importProject, storageInfo, askPersist } from './projects.js';
import { Gestures, gestureSpec, GESTURE_NAMES, LUZ_SITIO } from './gestures.js';
import { IA_FAB } from './ia.js';
import { iaUI } from './ia-ui.js';
import { montaMando } from './mando.js';
import { Projector, LF, lfDownloads } from './proyector.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('vf2.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('vf2.' + k, JSON.stringify(v)); } catch {} },
};
// ajustes de cosas que ya no existen en la app
for (const k of ['gestures', 'hair', 'hdEngine', 'ltHint', 'ltHint2', 'ltHint3', 'snapMenu', 'snapMenu2', 'ppNube', 'ppNubeOK', 'tabPre', 'dirOn', 'lastProject']) try { localStorage.removeItem('vf2.' + k); } catch {}
let toastT; function toast(msg) { if (document.getElementById('start')) return;   // en la portada no sale ningún aviso encima
  const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- estado ----------
let userPresets = store.get('presets', []);
// la lista se crea una vez: antes copiaba los 350 presets en cada llamada (unos 100 ms en un móvil). Quien vaya a cambiar uno, que use clone()
const FAB0 = FACTORY.map(p => ({ ...clone(p), factory: true })); let allC = null, allU = null, allN = -1;
// ajustes guardados en un preset de fábrica (disquete → «Guardar preset»; lo pidió el usuario, 30-dic-2026): solo lo que cambia, por nombre. all() ya los trae puestos, así valen igual en la capa, en Dope!, en Multi y en la Pila
let ajPre = store.get('ajPre', {}) || {}; const fabCon = () => FAB0.map(p => ajPre[p.name] ? { ...p, ...clone(ajPre[p.name]), ajus: true } : p); let FAB = fabCon();
if (new URLSearchParams(location.search).has('test')) for (const p of FAB) Object.freeze(p);   // en las pruebas, un cambio por error salta a la vista
const ESPEJO = new URLSearchParams(location.search).has('espejo');   /* mando avanzado: la app sin dibujar nada (espejo.js) */
const all = () => { if (allU !== userPresets || allN !== userPresets.length) { allC = [...FAB, ...userPresets]; allU = userPresets; allN = userPresets.length; } return allC; };
let cur = clone(all()[0]); let curIdx = 0;
const audio = new AudioEngine();
audio.bands = store.get('bands', audio.bands); audio.sens = store.get('sens', 1);
/* calidad de serie: la misma cantidad de píxeles en cualquier aparato, la del S23 a 0,7 (unos 0,65 megapíxeles de escena). Antes era 0,7 en el móvil y 1 en el ordenador: con una pantalla de portátil
   eran casi tres veces más píxeles para una gráfica integrada, y en el portátil iba más lento que en el teléfono (31-dic-2026). El gobernador baja desde aquí si hace falta */
const qSerie = () => { const d = Math.min(devicePixelRatio || 1, 2), px = Math.max(screen.width * screen.height, innerWidth * innerHeight) * d * d; return Math.max(0.3, Math.min(1, Math.round(Math.sqrt(0.65e6 / px) * 20) / 20)); };
const PC = !matchMedia('(pointer: coarse)').matches;   /* ordenador: la salida, en HD como mucho (lo pidió el usuario, 31-dic-2026: su Intel Iris Xe es más floja que la gráfica del S23) */
let quality = store.get('quality', PC ? qSerie() : 0.7);   /* el teléfono, exactamente como siempre */
let fpsCap = store.get('fpsCap', 60), autoQ = store.get('autoQ', true), qAuto = 1, nitidez = store.get('nitidez', true), nitP = null;

// ---------- WebGL ----------
const canvas = $('gl');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance', xrCompatible: true });
// el móvil puede quitarle los gráficos a la app al minimizarla: se recuperan en el sitio, sin recargar ni perder nada
let glDead = false, glLostAt = 0, visAt = performance.now();
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glDead = true; glLostAt = performance.now(); try { saveSession(); } catch {}
  // si se acaba de arrancar el detector de esqueletos en la tarjeta gráfica, es él quien se ha llevado los gráficos: la próxima vez, procesador
  if (performance.now() - (globalThis.__mpGpuAt || -1e9) < 20000) try { localStorage.setItem('vf2.mpDlg', 'CPU'); localStorage.setItem('vf2.mpHilo', JSON.stringify({ dlg: 'CPU', t: Date.now() })); } catch {} });
canvas.addEventListener('webglcontextrestored', () => { try { rebuildGL(); glDead = false; } catch (err) { console.warn('Gráficos', err); reloadResume(); } });
let R, RM = null;   // RM: motor de la capa principal; R: el de la capa que se edita
async function initGL() {
  if (!gl) throw new Error('Este navegador no tiene WebGL2.');
  window.__ld?.set(70); R = RM = new Renderer(gl, new Hondura(gl)); window.__ld?.set(95);
}
// un efecto que no se puede dibujar en esta gráfica: la app sigue, se dice cuál y por qué, y queda apuntado («fallo») para poder arreglarlo
Renderer.fallo = (v, e) => { const n = cur.name, m = String(e && e.message || e).replace(/\s+/g, ' ').slice(0, 140); store.set('fallo', { v, n: cur.name, m: String(e && e.stack || e).slice(0, 1500), t: Date.now(), gpu: (() => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch { return ''; } })() }); toast('«' + n + '» no se puede dibujar en este aparato: ' + m); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 9000); };
const ready = initGL().catch(e => { $('err').textContent = 'No se pudo iniciar el motor: ' + e.message; window.__ld?.done(); throw e; });
// al 100 %: motor listo y letras cargadas (si algo tarda más de 4 s, se entra igual)
ready.then(() => Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 4000))])).then(() => window.__ld?.done(), () => {});

// ---------- fuentes ----------
const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.loop = true; video.crossOrigin = 'anonymous';
let image = null, camStream = null, hasSource = false, newFrame = false, fileURL = null, srcKind = 'none', srcFile = null;
function watchFrames() {
  if ('requestVideoFrameCallback' in video) { const cb = () => { newFrame = true; video.nf = (video.nf || 0) + 1; video.requestVideoFrameCallback(cb); }; video.requestVideoFrameCallback(cb); }
}
watchFrames();
function stopCam() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } document.body.classList.remove('cam'); if (RC) RC.own = null; }
const RC = new RemoteCams();

async function listCams() {
  try {
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    const sel = $('cams'), keep = sel.value; sel.innerHTML = '<option value="">Cámara trasera (automática)</option>';
    devs.forEach((d, i) => { const o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || 'Cámara ' + (i + 1); sel.appendChild(o); });
    sel.value = keep;
  } catch {}
}
let camFacing = 'environment';
async function startCamera(facing) {
  await ready; stopCam(); image = null;
  if (facing) $('cams').value = '';
  const id = $('cams').value; camFacing = facing || 'environment';
  const v = facing ? { facingMode: { ideal: facing } } : id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } };
  camStream = await navigator.mediaDevices.getUserMedia({ video: { ...v, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
  if (fileURL) { URL.revokeObjectURL(fileURL); fileURL = null; }
  video.srcObject = camStream; video.muted = true; await video.play();
  hasSource = true; srcKind = 'camera'; srcFile = null; listCams(); setupCamCtl(); try { renderGestList(); } catch {}
  store.set('cam', id);
}
// la capa principal ve el PROGRAMA de las cámaras de amigos (una cámara, el realizador o el mosaico)
async function useRemoteMain() {
  await ready; RC.start(); store.set('rcOn', true); image = null;
  if (fileURL) { URL.revokeObjectURL(fileURL); fileURL = null; }
  rcOwn(); if (!RC.stream) RC.stream = RC.cv.captureStream(30);
  RC.used = 3; RC.tick(null); video.srcObject = RC.stream; video.muted = true; await video.play().catch(() => {});
  hasSource = true; srcKind = 'remote'; srcFile = null; mainInput = 'remote'; renderRC();
}
// mi cámara también puede entrar en el realizador: otra vista del mismo vídeo (no abre la cámara otra vez)
function rcOwn() { if (!camStream) { RC.own = null; return; } if (!RC.ownEl) { const e = RC.ownEl = document.createElement('video'); e.playsInline = true; e.muted = true; }
  if (RC.ownEl.srcObject !== camStream) { RC.ownEl.srcObject = camStream; RC.ownEl.play().catch(() => {}); } RC.own = RC.ownEl; }
async function openFile(f) {
  await ready; stopCam();
  if (fileURL) URL.revokeObjectURL(fileURL); fileURL = URL.createObjectURL(f); srcKind = 'file'; srcFile = f;
  if (f.type.startsWith('image/')) {
    image = new Image(); image.src = fileURL; await image.decode(); video.pause(); newFrame = true; hasSource = true; return;
  }
  image = null; video.srcObject = null; video.src = fileURL;   // sin sonido, como todos (mudo.js): la música entra por el micrófono
  if (!audio.src) audio.useMic().then(updateAudioLabel).catch(() => {});
  try { await video.play(); } catch { toast('Toca la pantalla para empezar'); addEventListener('pointerdown', () => { video.play().catch(() => {}); audio.ensure(); }, { once: true }); }
  hasSource = true; updateAudioLabel(); try { renderGestList(); } catch {}
}

// ---------- controles de cámara en el visor: objetivo 1×/3×, enfoque y exposición ----------
function camTrack() { return camStream && camStream.getVideoTracks()[0]; }
function camCaps() { try { const t = camTrack(); return t && t.getCapabilities ? t.getCapabilities() : {}; } catch { return {}; } }
// aplica restricciones sin atascarse: si llegan varias seguidas, solo se envía la última
const camQ = {};
async function camApply(key, cons) {
  const tr = camTrack(); if (!tr) return;
  const q = camQ[key] ||= { busy: false, want: null }; q.want = cons; if (q.busy) return; q.busy = true;
  try { while (q.want) { const c = q.want; q.want = null; await tr.applyConstraints({ advanced: [c] }); } }
  catch (e) { toast('La cámara no aceptó el ajuste: ' + e.message); }
  q.busy = false;
}
// enfoque: la barra va de 0,5 m a ∞ (foco-escala.js)
// La misma barra decide qué parte de la escena ve el preset (foco.js, notas/foco.md): a d metros, solo lo que está ahí, con un 15 % por delante y por detrás; en AF y en ∞, todo
let focusPos = store.get('focus3', null);
// «Frente» y «Fondo» encendidos (de serie) = esa parte se quita; apagado = se ve
let foco = null, focoFr = store.get('focoFrente', true), focoFo = store.get('focoFondo', true), focoTx = '';
const focoOn = () => focusPos !== null && focusDist(focusPos) !== Infinity && !!camTrack() && !image && (focoFr || focoFo);
function showFocus() { const on = focoOn(), F = foco, e = F?.estado; $('focusv').textContent = focusPos === null ? 'AF' : on && e === 'baja' ? Math.round(F.baja * 100) + ' %' : on && e === 'mal' ? 'sin red' : focusLabel(focusPos); $('afbtn').classList.toggle('on', focusPos === null); if (focusPos !== null && +$('focus').value !== focusPos) $('focus').value = focusPos;
  for (const [k, v] of [['fofre', focoFr], ['fofon', focoFo]]) { $(k).classList.toggle('on', v); $(k).setAttribute('aria-pressed', v); } $('camb').classList.toggle('foco', on);
  // un punto en la barra por cada persona, a la distancia a la que está; tocarlo la enfoca
  const G = on && F?.estado === 'va' ? F.gente.filter(g => g.n > 0.004) : [], tx = G.map(g => Math.round(focusDe(g.z) / 3) + (g.si ? '+' : '-')).join(); if (tx !== focoTx) { focoTx = tx; $('fpts').innerHTML = G.map(g => `<i${g.si ? ' class="si"' : ''} style="left:calc(9px + (100% - 18px) * ${(focusDe(g.z) / 500).toFixed(3)})"></i>`).join(''); } }
// distancia focal de la cámara puesta, en anchos de imagen: sin ella no hay metros. S23 Ultra: 23 mm la principal, 69 mm la de 3×, 26 mm la de delante
let focoL = { t: -1e9, f: 0.7 };
function focoFx() { const n = performance.now(); if (n - focoL.t < 600) return focoL.f; focoL.t = n; let s = {}; try { s = camTrack()?.getSettings() || {}; } catch {} const movil = /Android|iPhone|iPad/i.test(navigator.userAgent), del = (s.facingMode || camFacing) === 'user'; focoL.f = +((movil ? del ? 0.75 : 0.664 : 0.72) * (del ? 1 : lens === 3 && teleId && s.deviceId === teleId ? 3 : s.zoom > 0.3 ? s.zoom : 1)).toFixed(3); return focoL.f; }
const FOCO_EL = new Set(['skel', 'manos', 'mate', 'aura', 'esfera', 'apar', 'v3d', 'cuer']);   // buscan cuerpos o manos en la imagen por su cuenta: que tampoco vean lo recortado
// la cámara recortada por el foco, una vez por fotograma aunque la usen varias capas. null = sin foco, aún se está preparando, o el preset no mira la cámara
function focoPaso(el, Rl, P) { if (el !== video || Rl.vid === false && !FOCO_EL.has(P.view) || !focoOn() || !video.videoWidth || video.readyState < 2) return null; foco ||= new Foco(gl, showFocus); if (foco.tF !== tFr) { foco.tF = tFr; const nuevo = video.nf === undefined || foco.nf !== video.nf; foco.nf = video.nf; try { foco.da = foco.paso(video, video.videoWidth, video.videoHeight, { f: focusDist(focusPos), frente: focoFr, fondo: focoFo, fx: focoFx() }, nuevo); } catch (e) { foco.da = null; if (!foco.err) { foco.err = String(e.message || e); console.warn('Foco', e); } } } return foco.da; }
function focoPon(F, Rl, P, t) { if (Rl.focoN !== F.n || !Rl.rangoF) { Rl.focoN = F.n; F.pon(Rl, P); Rl.updateDepth(P); } if (FOCO_EL.has(P.view)) P.srcEl = F.lienzo(t) || P.srcEl; }
function applyFocus() {
  const c = camCaps(); if (!c.focusDistance) return;
  if (focusPos === null) { camApply('focus', { focusMode: 'continuous' }); return; }
  const fd = c.focusDistance, d = focusDist(focusPos);
  // si el mínimo es 0, la cámara usa dioptrías (0 = infinito, más = más cerca); si no, metros
  const raw = fd.min === 0 ? (d === Infinity ? 0 : 1 / d) : (d === Infinity ? fd.max : d);
  camApply('focus', { focusMode: 'manual', focusDistance: Math.min(fd.max, Math.max(fd.min, raw)) });
}
// la barra se pega a las personas: cerca de uno de sus puntos, se queda justo en su distancia
function ponFoco(p) { if (focoOn() && foco?.estado === 'va') for (const g of foco.gente) if (g.n > 0.004) { const q = focusDe(g.z); if (Math.abs(q - p) < 7) { p = Math.round(q); break; } } focusPos = p; showFocus(); store.set('focus3', focusPos); applyFocus(); }
$('focus').oninput = () => ponFoco(+$('focus').value);
for (const [k, f] of [['fofre', () => store.set('focoFrente', focoFr = !focoFr)], ['fofon', () => store.set('focoFondo', focoFo = !focoFo)]]) $(k).onclick = () => { f(); showFocus(); };
// lo mismo desde el mando del otro teléfono
const focoMando = { vista: () => camTrack() ? { p: focusPos, fr: focoFr, fo: focoFo, e: focoOn() ? foco?.estado === 'baja' ? Math.round(foco.baja * 100) : foco?.estado === 'mal' ? -1 : 100 : 100, G: focoOn() && foco?.estado === 'va' ? foco.gente.filter(g => g.n > 0.004).map(g => Math.round(focusDe(g.z) / 6) * 6).sort((a, b) => a - b) : [] } : null, orden: d => { if (!camTrack()) return; if (d.af) $('afbtn').click(); else if (d.k === 'fr') $('fofre').click(); else if (d.k === 'fo') $('fofon').click(); else if (isFinite(d.p)) ponFoco(Math.min(500, Math.max(0, +d.p))); } };
$('afbtn').onclick = () => { focusPos = null; showFocus(); store.set('focus3', null); applyFocus(); };
// exposición (compensación en EV, manteniendo la exposición automática)
let expo = store.get('expo', 0);
function showExpo() { $('expov').textContent = (expo > 0 ? '+' : expo < 0 ? '−' : '') + Math.abs(expo).toFixed(1).replace('.', ',') + ' EV'; $('expo').value = expo; }
function applyExpo() { if (camCaps().exposureCompensation) camApply('expo', { exposureMode: 'continuous', exposureCompensation: expo }); }
$('expo').oninput = () => { expo = +$('expo').value; showExpo(); store.set('expo', expo); applyExpo(); };
$('expo').ondblclick = () => { expo = 0; showExpo(); store.set('expo', 0); applyExpo(); };
// objetivo: 3× usa el zoom de la cámara si lo permite (en muchos Android cambia solo al teleobjetivo);
// si no, prueba las otras cámaras traseras de una en una y recuerda la que elijas
let lens = 1, teleId = store.get('teleId', '');
function markLens() { $('lens1').classList.toggle('on', lens === 1); $('lens3').classList.toggle('on', lens === 3); }
async function setLens(n) {
  if (!camTrack()) { toast('Abre antes la cámara'); return; }
  const c = camCaps(), cur = camTrack().getSettings().deviceId;
  if (c.zoom && c.zoom.max >= n && !(n === 1 && teleId && cur === teleId)) {
    lens = n; markLens(); camApply('zoom', { zoom: Math.max(c.zoom.min, n) }); toast(n + '× (zoom de la cámara)'); return;
  }
  if (n === 1) { lens = 1; markLens(); $('cams').value = store.get('mainId', ''); await startCamera(); toast('Objetivo principal 1×'); return; }
  const backs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && !/front|frontal|user|delantera/i.test(d.label));
  if (backs.length < 2) { toast('Este navegador no deja elegir el 3× en este teléfono'); return; }
  if (cur !== teleId) store.set('mainId', store.get('mainId', '') || cur);
  let next = cur === teleId || !teleId ? backs[(backs.findIndex(d => d.deviceId === cur) + 1) % backs.length] : backs.find(d => d.deviceId === teleId) || backs[0];
  if (next.deviceId === store.get('mainId', '')) next = backs[(backs.indexOf(next) + 1) % backs.length];
  teleId = next.deviceId; store.set('teleId', teleId); lens = 3; markLens();
  $('cams').value = teleId; await startCamera();
  toast('Objetivo: ' + (next.label || 'cámara trasera') + ' · si no es el 3×, vuelve a pulsar 3×');
}
$('lens1').onclick = () => setLens(1).catch(e => toast(e.message));
$('lens3').onclick = () => setLens(3).catch(e => toast(e.message));
function setupCamCtl() {
  const tr = camTrack(); document.body.classList.toggle('cam', !!tr); if (!tr) return;
  const c = camCaps();
  const okF = !!(c.focusDistance && (c.focusMode || []).includes('manual'));
  // la barra también decide la franja del efecto: funciona aunque la cámara no deje enfocar a mano
  $('focus').disabled = false; $('afbtn').disabled = false; showFocus();
  const ec = c.exposureCompensation; $('expo').disabled = !ec;
  if (ec) { $('expo').min = ec.min; $('expo').max = ec.max; $('expo').step = ec.step || 0.1; expo = Math.min(ec.max, Math.max(ec.min, expo)); } else $('expov').textContent = '—';
  if (okF) { showFocus(); if (focusPos !== null) applyFocus(); }
  if (ec) { showExpo(); if (expo) applyExpo(); }
  if (lens === 3 && c.zoom && c.zoom.max >= 3 && tr.getSettings().deviceId !== teleId) camApply('zoom', { zoom: 3 });
  markLens();
}
showFocus(); showExpo();

// ---------- interfaz: presets ----------
// iconos de píxel (estándar reconocibles), dibujados como SVG nítido
const ICONS = {"books":["##.##....","##.##.##.","##.##.##.","#..#..##.","##.##.##.","##.##.##.","##.##.##.","##.##.##.","#########"],"spark":["...#.....","...#.....","..###....","#######..","..###....","...#...#.","...#..###",".......#.","........."],"clap":["#..#..#..","##.##.##.","#########",".........","#########","#.......#","#.......#","#.......#","#########"],"folder":[".........","####.....","#...####.","#########","#.......#","#.......#","#.......#","#########","........."],"heart":[".##.##.","#######","#######",".#####.","..###..","...#..."],"grid":["####.####","####.####","####.####","####.####",".........","####.####","####.####","####.####","####.####"],"sliders":["..##.....","#########","..##.....",".....##..","#########",".....##..",".##......","#########",".##......"],"layers":["....#....","..##.##..","##.....##","..##.##..","##..#..##","..##.##..","##..#..##","..##.##..","....#...."],"camera":[".........","######...","#....#..#","#....#.##","#....####","#....#.##","#....#..#","######...","........."],"speaker":["...#.....","..##...#.","###.#...#","#...#.#.#","#...#.#.#","#...#.#.#","###.#...#","..##...#.","...#....."],"close":["#.......#",".#.....#.","..#...#..","...#.#...","....#....","...#.#...","..#...#..",".#.....#.","#.......#"],"save":["##....#.","##..#.##","##....##","########","########","#......#","#.####.#","#......#"],"saveas":["##....#.","##..#.##","##....##","########","########","#..#...#","#.###..#","#..#...#"],"new":["#####...","#...##..","#...#.#.","#...####","#..#...#","#.###..#","#..#...#","#......#","########"],"import":["....#....","....#....","....#....","..#####..","...###...","....#....","#.......#","#.......#","#########"],"export":["....#....","...###...","..#####..","....#....","....#....","....#....","#.......#","#.......#","#########"],"pencil":["......##.",".....#..#","....#..#.","...#..#..","..#..#...",".#..#....","##.#.....","###......","........."],"copy":["...######","...#....#","######..#","#....#..#","#....#..#","#....####","#....#...","#....#...","######..."],"trash":["...###...","#########",".#.....#.",".#.#.#.#.",".#.#.#.#.",".#.#.#.#.",".#.#.#.#.",".#.....#.",".#######."],"invert":["..#####..",".#..####.","#...#####","#...#####","#...#####","#...#####","#...#####",".#..####.","..#####.."],"play":["##.......","####.....","######...","########.","#########","########.","######...","####.....","##......."],"fold":["#########",".........","....#....","...###...","..#####..",".........","..#####..","...###...","....#...."],"plus":["....#....","....#....","....#....","....#....","#########","....#....","....#....","....#....","....#...."]};
// iconos de las familias del desplegable de presets (9 × 9, como los demás)
Object.assign(ICONS, {"fIo": ["..#####..", ".#.....#.", "#.##.##.#", "#.......#", "#..###..#", "##.....##", "..#####..", ".#.#.#.#.", "#########"], "fDl": ["..#####..", ".#.....#.", "#.......#", "#.##.##.#", ".........", "#..###..#", "#.......#", ".#.###.#.", "..#####.."], "fCb": [".........", ".#.....#.", "..#...#..", "...#.#...", "#########", "...#.#...", ".........", "..#...#..", "........."], "fRe": ["#########", "#.......#", "#.##.##.#", "#.#...#.#", "#...#...#", "#.#...#.#", "#.##.##.#", "#.......#", "#########"], "fCo": [".........", "...##....", "..#..#...", ".#.##.#.#", "#.#..#.#.", ".#....#.#", "#..##..#.", ".##..##.#", "#......#."], "fCu3": ["...##....", "...##....", ".######..", "#.####.#.", "#.####.#.", "..####...", "..#..#...", "..#..#...", ".##..##.."], "cuerpo": ["...##....", "...##....", ".######..", "#.####.#.", "#.####.#.", "..####...", "..#..#...", "..#..#...", ".##..##.."], "fPp": ["..##.##..", ".#######.", "#########", "##.##.###", "#.#.#.###", ".####.##.", "..#####..", "...###...", "....#...."], "fRecientes": ["..#####..", ".#.....#.", "#...#...#", "#...#...#", "#...###.#", "#.......#", "#.......#", ".#.....#.", "..#####.."], "fFavoritos": [".##...##.", "#########", "#########", "#########", ".#######.", "..#####..", "...###...", "....#....", "........."], "fNube": [".........", "...#.#...", "..#.#.#..", ".#.#.#.#.", "#.#.#.#.#", ".#.#.#.#.", "#.#.#.#.#", ".#.#.#.#.", "........."], "fMesa": [".#.....#.", "..#...#..", "#########", "#.......#", "#.#####.#", "#.......#", "#.#####.#", "#.......#", "#########"], "fMesa2": ["#########", "#.......#", "#..###..#", "#....#..#", "#..###..#", "#..#....#", "#..###..#", "#.......#", "#########"], "fVectors": [".........", "#...#...#", "#..#.#..#", ".#.#.#.#.", ".#.#.#.#.", "..#...#..", "..#...#..", ".........", "........."], "fTz": ["#########", "#.......#", ".#.....#.", "..#####..", ".........", "..#####..", ".#.....#.", "#.......#", "#########"], "fAn": ["#...#...#", ".#..#..#.", ".#..#..#.", "..#.#.#..", "#..###..#", ".##...##.", "...###...", "..#...#..", ".#.....#."], "fIa": ["....#....", "....#....", "...###...", "..#####..", "#########", "..#####..", "...###...", "....#....", "....#...."], "fMt": ["#...#...#", "..#...#..", "#...#...#", "..#.#.#..", ".#.###.#.", "..#####..", ".#######.", "#########", "#########"], "fEu": ["...###...", "..#####..", "..#####..", "...###...", "....#....", "..#####..", ".#######.", ".#######.", "#.#.#.#.#"], "fP2": ["##.##.##.", "#...#...#", "..#...#..", "###.#.###", "....#....", "###.#.###", "..#...#..", "#...#...#", ".##.##.##"], "fNv": ["....#....", "....#....", "..#.#.#..", "...###...", "#########", "...###...", "..#.#.#..", "....#....", "....#...."], "fMulti": ["####.####", "#..#.#..#", "#..#.#..#", "####.####", ".........", "####.####", "#..#.####", "#..#.####", "####.####"], "fApar": ["..#.#.#..", ".#.#.#.#.", "..#.#.#..", "....#....", ".#.#.#.#.", "#.#.#.#.#", ".#.#.#.#.", "#.#.#.#.#", ".#.#.#.#."], "fFoto": ["#########", "#.......#", "#.#.#.#.#", "#.......#", "#.#.###.#", "#...###.#", "#.#.###.#", "#.......#", "#########"], "fMotion": ["#...#...#", ".#.###.#.", "..#####..", "...###...", "#..###..#", ".#.###.#.", "...#.#...", "..##.##..", "#.#...#.#"], "fCuerpo": ["...###...", "...###...", "....#....", ".#######.", "....#....", "....#....", "...#.#...", "..#...#..", ".#.....#."], "fFlor": ["...###...", "..#####..", "##..#..##", "###...###", "##..#..##", "..#####..", "...###...", "....#....", "...###..."], "fEstratos": ["#########", ".........", ".########", ".........", "#######..", ".........", ".########", ".........", "#########"], "fFiesta": [".........", "#...#...#", "##.###.##", "#########", "#########", "#.......#", "#########", ".........", "........."], "fCrecer": [".......##", ".##...###", "###...##.", ".###.##..", "..####...", "....#....", "....#....", "....#....", "..#####.."], "fFisica": ["....#....", "....#....", "...###...", "..#####..", ".#######.", ".#####.#.", ".####..#.", "..#...#..", "...###..."], "fMosaico": ["#.#.#.#.#", ".........", "#.#.#.#.#", ".........", "#.#.#.#.#", ".........", "#.#.#.#.#", ".........", "#.#.#.#.#"], "fFlujo": [".........", ".##...##.", "#..#.#..#", "....#....", ".........", ".##...##.", "#..#.#..#", "....#....", "........."], "fCircuito": [".#.#.#.#.", "#########", ".#.....#.", "##.###.##", ".#.#.#.#.", "##.###.##", ".#.....#.", "#########", ".#.#.#.#."], "fCreate": [".......##", "......###", ".....###.", "....###..", "...###...", "..###....", ".###.....", ".##......", "#........"], "fMundos": ["..#####..", ".#..#..#.", "#..#.#..#", "#########", "#..#.#..#", "#########", "#..#.#..#", ".#..#..#.", "..#####.."], "fEspectro": ["........#", "......#.#", "....#.#.#", "..#.#.#.#", "..#.#.#.#", "#.#.#.#.#", "#.#.#.#.#", "#.#.#.#.#", "#########"], "fSinte": ["#########", "##.#.##.#", "##.#.##.#", "##.#.##.#", "#.#.#.#.#", "#.#.#.#.#", "#.#.#.#.#", "#.#.#.#.#", "#########"], "fP3D": ["...###...", "..#...#..", ".#.....#.", "#...#...#", "#..###..#", "#...#...#", ".#.....#.", "..#...#..", "...###..."], "fQ3": ["#.......#", ".........", "...#.....", "..###..#.", "...#..###", ".......#.", ".#.......", "###......", ".#......."], "fFil": ["#........", ".#....##.", ".#...#..#", "..#.#....", "...#.....", "..#.#....", ".#...#..#", ".#....##.", "#........"], "fLugares": ["....#....", "...###...", "..#####..", ".#######.", "#########", ".#.....#.", ".#.##..#.", ".#.##..#.", ".#######."], "fOtro": ["#########", "#.......#", "#.......#", "#.......#", "#.......#", "#.......#", "#.......#", "#.......#", "#########"]});
function icoSVG(n) { const R = ICONS[n]; if (!R) return ''; let d = '';
  R.forEach((row, y) => { let x = 0; while (x < row.length) { if (row[x] === '#') { let w = 1; while (row[x + w] === '#') w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } else x++; } });
  return `<svg viewBox="0 0 ${R[0].length} ${R.length}" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`; }
function iconize(root = document) { root.querySelectorAll('[data-ico]').forEach(b => { if (b.dataset.icoDone === b.dataset.ico) return; b.innerHTML = icoSVG(b.dataset.ico); b.dataset.icoDone = b.dataset.ico; if (!b.title && b.getAttribute('aria-label')) b.title = b.getAttribute('aria-label'); }); }
iconize();
function presetName() { $('pname').textContent = cur.name.replace(/^(Mesa|Vec|M2|Cuerpo|Flor|Estratos|Flujo|Mosaico|Física|Rostro|Crecer|Cara|Long|Espectro|Mundo|Circuito|Sinte|Create|Partículas|Vector 3D|Partículas3|Manos|Rayos X|Motion Detect|Nuevos|Pixel 2|Materia|Esculturas|IA|Doble|Recinto|Cabina|Ídolo|Cordillera|Anémonas|Trazos|Multicámara|Apariciones|Foto 3D|Filamentos|Cuerpo 3D) · /, '') + (cur.dirty ? ' •' : ''); markFav(); }
// ---------- favoritos: corazón junto al nombre del efecto abierto ----------
const nomHoy = n => { const m = /^Materia · (.+)$/.exec(n || ''); return m && MT_ANTES[m[1]] ? 'Materia · ' + MT_ANTES[m[1]] : n; };   // presets que cambiaron de nombre
let favs = [...new Set(store.get('favs', []).map(nomHoy))];
const HEART_ON = 'M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z';
const HEART_OFF = 'M1 0h2v1H1zM4 0h2v1H4zM0 1h1v2H0zM3 1h1v1H3zM6 1h1v2H6zM1 3h1v1H1zM5 3h1v1H5zM2 4h1v1H2zM4 4h1v1H4zM3 5h1v1H3z';
function heartSVG(on) { return `<svg viewBox="0 0 7 6" aria-hidden="true"><path fill="currentColor" d="${on ? HEART_ON : HEART_OFF}"/></svg>`; }
function isFav(name) { return favs.includes(name); }
function markFav() { const on = !!cur && isFav(cur.name);
  for (const id of ['fav2']) { const b = $(id); if (!b) continue; if (b.dataset.on !== String(on)) { b.innerHTML = heartSVG(on); b.dataset.on = String(on); }
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Añadir a favoritos'); } }
function toggleFav() { if (!cur || !cur.name) return; const on = !isFav(cur.name);
  favs = on ? [...favs, cur.name] : favs.filter(n => n !== cur.name); store.set('favs', favs);
  markFav(); toast(on ? '♥ Añadido a Favoritos' : 'Quitado de Favoritos');
  for (const id of ['fav2']) { const b = $(id); b.classList.remove('pop'); void b.offsetWidth; if (on) b.classList.add('pop'); } }
$('fav2').onclick = toggleFav;
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) toggleFav(); });
function selectPreset(i) {
  try { const h = (RM || R)?.head; if (h) h.lmOn = false; } catch {}   // Long Movie: al abrir o reiniciar un preset, planos barajados de nuevo
  if (activeL && activeL.removed) unremoveMain();
  const list = all(), era = cur; curIdx = (i + list.length) % list.length; cur = { ...clone(DEFAULTS), ...clone(list[curIdx]) }; moshSigue(list[curIdx]); if (cur.cab) ponCara(cur.cab.c, cur.cab.f);   // un preset propio vuelve con la cabeza con la que se guardó
 
  if (isMt(cur) && era && isMt(era) && Math.round(cur.mtEsc ?? 5) === 5) { cur.mtEsc = era.mtEsc; cur.mtId = era.mtId; }   // Materia: cambia el aspecto y se queda tu escena
  if (isDl(cur) && era && isDl(era) && era.dlFoto > 0.5) cur.dlFoto = 1;   // Doble: «Tu cara de verdad» se queda puesta al pasar de un preset a otro
  if (activeL?.mcP === 'mapa') { activeL.name = cur.name; activeL.ctx.input = { type: !SOLOS.has(cur.view) || camaraDe(cur) || cur.view === 'manos' ? 'escena' : 'nada' }; }   // el preset de una zona del mapping recibe la escena
  else if (activeL && activeL.kind === 'fx' && activeL.ctx.input.type === 'nada' && (!SOLOS.has(cur.view) || cur.view === 'palp' && Math.round(cur.ppSrc || 0) === 1)) setFxInput(activeL, 'layer', 'below');   // el preset nuevo sí necesita una imagen
  refreshUI(); if (cur.view === 'head' && cur.hdFx === 'coche') rideEnter();
  if (cur.view.startsWith('ar-') && !inAR && typeof inAR !== 'undefined') toast('Efecto AR: pulsa «AR» y mueve el móvil por la sala'); if (activeL?.mcP !== 'mapa') store.set('last', curIdx);
}
// fila «Variante» de Partículas 3D: el mismo atractor con otro motor u otra óptica
function markVar() { const w = $('p3varw'), box = $('p3var'); if (!w || !box) return; const list = all(), g = cur.grupo; w.hidden = !g || !isP3D(cur); box.innerHTML = ''; if (w.hidden) return;
  list.forEach((p, i) => { if (p.grupo !== g) return; const b = document.createElement('button'); b.type = 'button'; b.textContent = p.variante || p.name; b.className = p.name === cur.name ? 'on' : ''; b.onclick = () => selectPreset(i); box.appendChild(b); }); }
function refreshUI() { try { markVar(); } catch {} try { markIa(); } catch {} try { markHdLM(); } catch {} moshB = moshSnap(); try { markMosh(); } catch {} thumbWant = performance.now() + 2500; buildParams(); buildMods(); buildMesa(); markPal(); markView(); markEngine(); markBlend(); presetName(); $('mirror').checked = !!cur.mirror; try { renderGestList(); } catch {} try { markSynth(); } catch {} try { syncFxPane(); } catch {} try { markRings(); } catch {} try { markMesh(); } catch {} try { renderLayers(); } catch {} try { markP3D(); } catch {} try { markFil(); } catch {} try { markRide(); } catch {} try { markMn(); } catch {} try { markQ3(); markOpb(); } catch {} try { markV3(); if (isV3(cur)) v3Restore(); } catch {} try { markSkel(); } catch {} try { markDio(); } catch {} syncSoon(0); }
// miniaturas: las de fábrica vienen hechas (thumbs/); las tuyas se capturan solas de la pantalla al usarlas
const slug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let liveThumbs = store.get('thumbs', {});
const isVec = p => p.view === 'vec';
const isM2 = p => !!p.mesa2;
const isBody = p => p.view === 'body';
const isFlor = p => p.view === 'flor';
const isStrata = p => p.view === 'strata';
const isCflow = p => p.view === 'cflow';
const isMosaic = p => p.view === 'mosaic';
const isPhys = p => p.view === 'phys';
const isFace = p => p.view === 'face';
const isGrow = p => p.view === 'grow';
const isHead = p => p.view === 'head' || p.view === 'skel';
const isSkel = p => p.view === 'skel';
const isLong = p => p.view === 'long';
const isCirc = p => p.view === 'circ';
const isWorld = p => p.view === 'world';
const isCreate = p => p.view === 'world' && p.wWorld === 'create';
const isSpectro = p => p.view === 'spectro';
const isSynth = p => p.view === 'synth';
const isP3D = p => p.view === 'p3d';
const isDio = p => p.view === 'dio';
const isV3 = p => p.view === 'v3d';
const isQ3 = p => p.view === 'part3';
const isMn = p => p.view === 'manos', isRx = p => p.view === 'rx', isDl = p => p.view === 'doble', isMd = p => p.view === 'aura' || p.view === 'esfera', isFo = p => p.view === 'foto', isAp = p => p.view === 'apar', isAn = p => p.view === 'anem', isCo = p => p.view === 'cord', isIo = p => p.view === 'idol', isRe = p => p.view === 'reci', isCb = p => p.view === 'cabi', isIa = p => p.view === 'iag', isEu = p => p.view === 'escu', isMt = p => p.view === 'mate', isPp = p => p.view === 'palp', isP2 = p => p.view === 'pix2', isNv = p => p.view === 'nuev', isMc = p => p.view === 'mc', isTz = p => p.view === 'trazo', isCu = p => p.view === 'cuer';
const isFil = p => p.view === 'fil' || p.view === 'techo', isTec = p => p.view === 'techo';
const isMesa = p => !!p.mesa && !(p.view || '').startsWith('ar-') && !isVec(p);
function famOf(p) { return isIo(p) ? 'Ídolo' : isDl(p) ? 'Doble' : isRe(p) ? 'Recinto' : isCb(p) ? 'Cabina' : isCo(p) ? 'Cordillera' : isCu(p) ? 'Cuerpo 3D' : isNv(p) ? 'Nuevos' : isP2(p) ? 'Pixel 2' : isPp(p) ? 'Pálpito' : isMt(p) ? 'Materia' : isEu(p) ? 'Esculturas' : isIa(p) ? 'IA' : isAn(p) ? 'Anémonas' : isTz(p) ? 'Trazos' : isMc(p) ? 'Multicámara' : isAp(p) ? 'Apariciones' : isFo(p) ? 'Foto 3D' : isMd(p) ? 'Motion Detect' : isRx(p) ? 'Rayos X' : isQ3(p) ? 'Partículas3' : isMn(p) ? 'Manos' : isFil(p) ? 'Filamentos' : isV3(p) ? 'Vector 3D' : isDio(p) ? 'Lugares' : isP3D(p) ? 'Partículas 3D' : isSynth(p) ? 'Sintetizador' : isSpectro(p) ? 'Espectro' : isCreate(p) ? 'Create' : isWorld(p) ? 'Mundos' : isCirc(p) ? 'Circuito' : isLong(p) ? 'Long Movie' : isHead(p) ? 'Cara 3D' : isGrow(p) ? 'Crecer' : isFace(p) ? 'Rostro 3D' : isPhys(p) ? 'Física' : isMosaic(p) ? 'Mosaico LED' : isCflow(p) ? 'Flujo de color' : isStrata(p) ? 'Estratos' : isFlor(p) ? 'Flor 3D' : isBody(p) ? 'Cuerpo' : isM2(p) ? 'Mesa 2' : isVec(p) ? 'Vectors' : isMesa(p) ? 'Mesa' : 'Nube 3D'; }
function thumbOf(p) { return liveThumbs[p.name] || (p.factory && !(p.view || '').startsWith('ar-') ? 'thumbs/' + slug(p.name) + '.webp' : ''); }
// captura la miniatura de un preset tuyo (o AR) tras unos segundos en pantalla
let thumbWant = 0;
function grabThumb() {
  if (!thumbWant || performance.now() < thumbWant || !hasSource || inAR) return; thumbWant = 0;
  if (cur.factory && !(cur.view || '').startsWith('ar-')) return;
  try { const c = document.createElement('canvas'); c.width = 192; c.height = 144; const x = c.getContext('2d');
    const [w, h] = escena2D, a = w / h, sw = a > 4 / 3 ? h * 4 / 3 : w, sh = sw * 3 / 4;
    x.drawImage(canvas, (w - sw) / 2, canvas.height - h + (h - sh) / 2, sw, sh, 0, 0, 192, 144);
    liveThumbs[cur.name] = c.toDataURL('image/jpeg', 0.7); store.set('thumbs', liveThumbs); } catch {}
}
function dirty() { cur.dirty = true; presetName(); moshNota(); }
// ---------- Flujo líquido y Mosh en 3D: filtros para cualquier preset (mosh.js) ----------
// Lo que se pone a mano se queda puesto al cambiar de preset (con el botón «Fijo»), también cuando cambia Dope!. Un preset guardado
// con su propio filtro conserva el suyo. Solo dura la sesión: lo que no se guarda en un preset o en un proyecto no vuelve al reabrir.
var moshB, moshG = null, moshFijo = store.get('moshFijo', true), moshUlt = { lq: 0.7, mh: 0.6 };
function moshSnap() { const o = {}; for (const q of MOSH_PARAMS) o[q.k] = cur[q.k] ?? q.d; return o; }
function moshNota() { const s = moshSnap(); if (moshB && MOSH_PARAMS.some(q => moshB[q.k] !== s[q.k])) { moshB = s; if (!activeL || activeL.kind === 'main') moshG = s; markMosh(); } }
function moshSigue(p) { if (moshFijo && moshG && !(p.lq > 0) && !(p.mh > 0) && (!activeL || activeL.kind === 'main')) Object.assign(cur, moshG); }
function markMosh() { for (const [id, k] of [['lqon', 'lq'], ['mhon', 'mh']]) { const b = $(id); if (!b) return; const on = (cur[k] || 0) > 0.004; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) moshUlt[k] = cur[k]; }
  const f = $('moshfijo'); f.classList.toggle('on', moshFijo); f.setAttribute('aria-pressed', moshFijo); f.hidden = !((cur.lq || 0) > 0.004 || (cur.mh || 0) > 0.004); }
function moshPon(k) { cur[k] = (cur[k] || 0) > 0.004 ? 0 : Math.max(0.15, moshUlt[k]); for (const q of MOSH_PARAMS) if (knobUI[q.k]) drawKnob(q.k); dirty(); syncSoon(0); if (cur[k] && $('p-mosh')) for (const s of $('p-mosh').querySelectorAll('.lr')) if (s.querySelector(`[data-k="${k}"]`) && !s.classList.contains('open')) s.setOpen(true); }
// ---------- desplegable de presets (arriba, al tocar el nombre) ----------
// Índice (22-dic-2026, lo pidió el usuario): el botón de arriba a la izquierda (#pidx) lo abre siempre. Una sola miniatura por familia, la del último
// subtipo que usó (o la elegida en FAM_CARA). Al tocarla entra en ella; el nombre del preset (#pbtn), a su derecha, abre los subtipos de su familia.
// Las dos ventanas ocupan toda la pantalla, sin título, solo con la ×. «Favoritos» y «Recientes» abren la suya. Mantener el dedo en cualquier
// miniatura la añade como capa nueva encima.
const FAM_ICO = { 'Ídolo': 'fIo', 'Doble': 'fDl', 'Recinto': 'fRe', 'Cabina': 'fCb', 'Cordillera': 'fCo', 'Cuerpo 3D': 'fCu3', Recientes: 'fRecientes', 'Recién creados': 'fRecientes', Favoritos: 'fFavoritos', 'Nube 3D': 'fNube', Mesa: 'fMesa', 'Mesa 2': 'fMesa2', Vectors: 'fVectors', 'Motion Detect': 'fMotion', 'Foto 3D': 'fFoto', 'Apariciones': 'fApar', 'Multicámara': 'fMulti', 'Nuevos': 'fNv', 'Pixel 2': 'fP2', 'Esculturas': 'fEu', 'Pálpito': 'fPp', 'Materia': 'fMt', 'IA': 'fIa', 'Anémonas': 'fAn', 'Trazos': 'fTz', Cuerpo: 'fCuerpo', 'Flor 3D': 'fFlor',
  Estratos: 'fEstratos', 'Long Movie': 'long', 'Cara 3D': 'head', Fiesta: 'fFiesta', Crecer: 'fCrecer', 'Física': 'fFisica', 'Mosaico LED': 'fMosaico', 'Flujo de color': 'fFlujo',
  Circuito: 'fCircuito', Create: 'fCreate', Mundos: 'fMundos', Espectro: 'fEspectro', Sintetizador: 'fSinte', 'Partículas 3D': 'fP3D', 'Partículas3': 'fQ3', Filamentos: 'fFil', Lugares: 'fLugares' };
// lo que se ve en el índice. famOf es la familia de dentro (panel, mandos, gestos); famUI, la categoría: «Rostro 3D» no existe como categoría, sus presets van en «Crecer» (lo pidió el usuario, 29-dic-2026)
function famUI(p) { return isSkel(p) ? 'Fiesta' : isFace(p) ? 'Crecer' : famOf(p); }
// la cara de cada familia en el índice mientras no se haya usado ninguno de sus presets
const FAM_CARA = ['Cuerpo 3D · Vóxel', 'Pálpito · Magenta', 'Nuevos · Estallido polar', 'Pixel 2 · Fábrica', 'Neón escaneado', 'Mesa · Relieve iridiscente', 'Long · Cebra térmica', 'Cara · Líneas · Arcoíris líquido', 'Cara · Esqueletos neón', 'Crecer · Neuronas', 'Física · Coral', 'Mosaico · Neón', 'Sinte · Barras de neón', 'Flujo · Ártico',
  'Cuerpo · Ola de tiempo radial', 'Vec · Campo eléctrico', 'Mundo · Templo synthwave', 'Create · Vaporwave', 'Circuito · Laberinto neón', 'Partículas · Galaxia', 'Lugares · Aurora', 'Motion Detect · Esfera', 'Foto 3D · Dentro de la foto', 'Trazos · Alhambra',
  'Anémonas · Orquídea', 'Cordillera · Marejada', 'Doble · Arcilla', 'Recinto · Murallas', 'Cabina · Basalto', 'Ídolo · Xochipilli', 'IA · Metal líquido', 'Materia · Brasas', 'Esculturas · Pan de oro', 'Multicámara · Mosaico', 'Apariciones · Exposición múltiple', 'Filamentos · Planeta de oro', 'Partículas3 · Cinta plegada'];
let famUlt = store.get('famUlt', {}) || {}; if (famUlt.Materia) famUlt.Materia = nomHoy(famUlt.Materia);
const famCara = (g, ids) => { const L = all(), de = n => ids.find(i => L[i].name === n); return de(famUlt[g]) ?? ids.find(i => FAM_CARA.includes(L[i].name)) ?? ids[0]; };
// apartados dentro de las familias grandes
const SUBSEC = { 'Cuerpo 3D': p => Math.round(p.cuEstilo || 0) === 7 ? 'Tu esqueleto' : Math.round(p.cuEstilo || 0) > 3 ? 'Baila solo' : p.cuCab ? 'Con tu cara o un personaje' : 'Lo mueves tú', 'Doble': p => p.dlDen ? 'Dentro de la cara' : p.dlEsc > 14 ? 'Vigías' : p.dlEsc > 13 ? 'De granos' : p.dlEsc > 7 ? 'Una idea' : p.dlEsc ? 'Se multiplica' : p.dlCara ? 'Personajes' : 'Tu cabeza', 'Pálpito': p => Math.round(p.ppSrc || 0) ? 'Con la cámara, en vivo' : 'Con vídeo procesado', 'Pixel 2': p => ['Arena', 'Ficha', 'Taller', 'Cebra', 'Mosaico'][Math.round(p.p2Modo || 0)], 'Cara 3D': p => !p.hdFx ? 'La cabeza' : /^ln/.test(p.hdFx) ? 'Líneas' : p.hdFx === 'mesh' ? 'Red de colores' : 'Efectos', 'Fiesta': p => /Esqueletos/.test(p.name) ? 'Esqueletos' : 'Juegos', 'Mesa': p => p.view === 'rings' ? 'Anillos' : 'Con tu imagen', 'Partículas 3D': p => ['three.js', 'Babylon', 'PlayCanvas', 'WebGPU', 'OGL'][Math.round(p.p3Engine || 0)] };
const shortName = p => p.name.replace(/^(Nube|Mesa|Vec|M2|Cuerpo|Flor|Estratos|Flujo|Mosaico|Física|Rostro|Crecer|Cara|Long|Espectro|Mundo|Circuito|Sinte|Create|Partículas|Vector 3D|Partículas3|Manos|Rayos X|Motion Detect|Nuevos|Pixel 2|Materia|Esculturas|IA|Doble|Recinto|Cabina|Ídolo|Cordillera|Anémonas|Trazos|Multicámara|Apariciones|Foto 3D|Filamentos|Cuerpo 3D|Lugares) · /, '') + (p.factory ? '' : ' ★');
let recientes = [...new Set(store.get('recientes', []).map(nomHoy))], dropMode = null, dropPara = null;   // dropPara: el preset que se elija no es para la capa, sino para quien lo pidió ({ t: título, f(i) })
let escena2D = [2, 2];   // tamaño de la escena dentro del lienzo (con el mapping, el lienzo puede ser más grande)
function notaReciente(name) { const q = all().find(p => p.name === name); if (q) { famUlt[famUI(q)] = name; store.set('famUlt', famUlt); } recientes = [name, ...recientes.filter(n => n !== name)].slice(0, 12); store.set('recientes', recientes); }
function dropGroups() { const list = all(), G = new Map();
  // Favoritos siempre el primero, a su lado lo recién creado y después lo último usado (lo pidió el usuario, 29-dic-2026)
  const fv = list.map((p, i) => i).filter(i => isFav(list[i].name)), de = L => L.map(n => list.findIndex(p => p.name === n)).filter(i => i >= 0), nu = de(RECIEN), rc = de(recientes); if (fv.length) G.set('Favoritos', fv); if (nu.length) G.set('Recién creados', nu); if (rc.length) G.set('Recientes', rc);
  const byF = {}; list.forEach((p, i) => { if (p.oculto) return; if (!(p.view || '').startsWith('ar-') || inAR) (byF[famUI(p)] ||= []).push(i); });
  for (const f of Object.keys(byF).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true }))) G.set(f, byF[f]);   // las categorías, por orden alfabético
  return G; }
const ESPE = new Set(['Favoritos', 'Recién creados', 'Recientes']);
let dropSub = null;   // familia abierta en la ventana de subtipos (null = índice)
function dropCab(txt) { const x = document.createElement('button'); x.type = 'button'; x.className = 'pdx'; x.textContent = '×'; x.setAttribute('aria-label', 'Cerrar'); x.onclick = closeDrop; if (!txt) return [x]; const t = document.createElement('p'); t.className = 'pdt'; t.textContent = txt; return [t, x]; }
function dropCard(p, txt, n) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pdc'; b.setAttribute('role', 'option'); const th = thumbOf(p);
  if (th) { const im = document.createElement('img'); im.src = th; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.onerror = () => { im.replaceWith(swatch(p)); }; b.appendChild(im); } else b.appendChild(swatch(p)); const s = document.createElement('span'); s.textContent = txt; b.appendChild(s);
  if (n > 1) { const e = document.createElement('em'); e.textContent = n; b.appendChild(e); b.setAttribute('aria-label', txt + ', ' + n + ' presets'); } return b; }
function dropGrid() { const g = document.createElement('div'); g.className = 'pdgrid'; g.setAttribute('role', 'listbox'); return g; }
function renderDrop() {
  const box = $('pdrop'), G = dropGroups(), list = all(), de = dropPara ? dropPara.p : dropMode === 'add' ? null : cur, yo = de && famUI(de), grid = dropGrid(); let onEl = null; box.innerHTML = ''; box.classList.remove('sub'); box.classList.toggle('adding', dropMode === 'add'); grid.setAttribute('aria-label', 'Familias de presets');
  for (const [g, ids] of G) { const esp = ESPE.has(g), i = esp ? ids[0] : famCara(g, ids), b = dropCard(list[i], g, ids.length); if (esp) b.classList.add('esp');
    if (!esp && g === yo) { b.classList.add('on'); b.setAttribute('aria-selected', true); onEl = b; }
    // tocar una categoría abre su selector de presets (lo pidió el usuario, 29-dic-2026: antes ponía uno directamente). Mantenerla pone el de la miniatura como capa nueva encima
    dropHold(b, i, ids.length > 1 ? () => { dropSub = g; renderSub(); } : null); grid.appendChild(b); }
  box.append(...dropCab(dropPara ? dropPara.t : dropMode === 'add' ? 'Capa nueva encima: elige' : ''), grid); if (onEl) requestAnimationFrame(() => { grid.scrollTop = Math.max(0, onEl.offsetTop - grid.clientHeight / 2 + onEl.offsetHeight / 2); });
}
// los subtipos de una familia: seis a la vez en pantalla (2 × 3 de pie, 3 × 2 tumbado)
function renderSub() {
  const box = $('pdrop'), G = dropGroups(), ids = G.get(dropSub) || gtab?.ids(dropSub), list = all(), de = dropPara ? dropPara.p || {} : cur; if (!ids) { dropSub = null; renderDrop(); return; } const grid = dropGrid(); let onEl = null; box.innerHTML = ''; box.classList.add('sub'); box.classList.toggle('adding', dropMode === 'add'); grid.setAttribute('aria-label', dropSub);
  const sec = SUBSEC[dropSub], S = new Map(); for (const i of ids) { const k = sec ? sec(list[i]) : ''; if (!S.has(k)) S.set(k, []); S.get(k).push(i); }
  for (const [k, L] of S) { if (k && S.size > 1) { const h = document.createElement('h4'); h.className = 'pdsec'; h.textContent = k; grid.appendChild(h); }
    for (const i of L) { const p = list[i], b = dropCard(p, ESPE.has(dropSub) && p.factory ? p.name : shortName(p)), on = p.name === de.name || (!!de.grupo && p.grupo === de.grupo); b.dataset.i = i; b.setAttribute('aria-selected', on); if (on) { b.classList.add('on'); onEl ||= b; } if (isFav(p.name)) b.classList.add('isfav'); dropHold(b, i); grid.appendChild(b); } }
  const at = document.createElement('button'); at.type = 'button'; at.className = 'pdx pdb'; at.textContent = '‹'; at.setAttribute('aria-label', 'Volver al índice'); at.onclick = () => { dropSub = null; renderDrop(); }; box.append(...dropCab(dropPara ? dropPara.t : ''), at, grid); if (onEl) requestAnimationFrame(() => { grid.scrollTop = Math.max(0, onEl.offsetTop - grid.clientHeight / 2 + onEl.offsetHeight / 2); });
}
function swatch(p) { const x = document.createElement('i'); x.style.background = `linear-gradient(135deg,${(p.palette || ['#222', '#444']).join(',')})`; return x; }
// un toque: este preset en la capa que se edita; mantener 0,55 s: capa nueva encima con este preset
function dropHold(b, i, toca) { let t = 0, x0 = 0, y0 = 0, held = false;
  b.addEventListener('pointerdown', e => { held = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(t); b.classList.add('press');
    t = setTimeout(() => { held = true; b.classList.remove('press'); try { navigator.vibrate?.(15); } catch {} const f = dropPara?.f; closeDrop(); notaReciente(all()[i].name); if (f) Promise.resolve(f(i)).then(aPreset); else addPresetLayer(i); }, 550); });
  b.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) { clearTimeout(t); b.classList.remove('press'); } });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { clearTimeout(t); b.classList.remove('press'); });
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.onclick = () => { if (held) { held = false; return; } if (toca) { toca(); return; } const add = dropMode === 'add', ya = b.classList.contains('on') && dropSub, f = dropPara?.f; closeDrop(); notaReciente(all()[i].name); if (f) { Promise.resolve(f(i)).then(aPreset); return; } if (add) { addPresetLayer(i); return; } if (ya) { aPreset(); return; } const L = activeL;
    if (L && L.removed) unremoveMain(); selectPreset(i); aPreset(); }; }
// al elegir un preset, la hoja pasa sola a la pestaña Preset (lo pidió el usuario, 25-dic-2026). Solo cambia de pestaña: si está cerrada, sigue cerrada. Plegada (Mapping y DMX a pantalla completa) no hay
// pestaña a la vista y cambiarla quitaría lo que se está editando
function aPreset() { if (!pleg && curSec !== 'pre') showSec('pre'); }
function addPresetLayer(i) {
  const top = layers.find(x => !x.removed && x.kind !== 'mask'), q = all()[i];
  // los presets que se dibujan solos van encima con el fondo transparente; los que tratan una imagen procesan la capa de debajo
  // Doble encima de otra cosa: tu cabeza sola, con la cámara que esté puesta (o la frontal) y sin su imagen detrás
  if (q.view === 'doble') { makeFxLayer(srcKind === 'camera' && camStream && camFacing !== 'user' ? 'cam-back' : 'cam-front', null, i).then(L => { L.mode = 14; L.ctx.cur.dlCam = 0; layers.unshift(L); activateLayer(L, true); renderLayers(); aPreset(); }).catch(e => toast('No se pudo crear la capa: ' + (e.message || e))); return; }
  if (SOLOS.has(q.view) && (!camaraDe(q) || isMt(q) && MateriaFX.que(q, true).e !== 3) && q.view !== 'manos' && q.view !== 'mc') { makeFxLayer('nada', null, i).then(L => { L.mode = 14; layers.unshift(L); activateLayer(L, true); renderLayers(); aPreset(); }).catch(e => toast('No se pudo crear la capa: ' + (e.message || e))); return; }
  makeFxLayer('layer', top ? top.id : 'below', i).then(L => { L.mode = 0; layers.unshift(L); if (top) setLayerSrc(L, top.id, true); activateLayer(L, true); renderLayers(); aPreset(); askLayerSrc(L); })
    .catch(e => toast('No se pudo crear la capa: ' + (e.message || e)));
}
function closeDrop() { $('pdrop').hidden = true; dropMode = null; dropSub = null; dropPara = null; for (const id of ['pbtn', 'pidx']) $(id).setAttribute('aria-expanded', 'false'); }
const dropVe = () => { $('pdrop').hidden = false; for (const id of ['pbtn', 'pidx']) $(id).setAttribute('aria-expanded', (id === 'pbtn') === !!dropSub); };
function openSub(g = famUI(cur)) { if ((dropGroups().get(g) || []).length < 2) { openDrop(); return; } dropMode = null; dropSub = g; renderSub(); dropVe(); }
function openDrop(mode) { dropMode = mode || null; dropSub = null; renderDrop(); dropVe(); }
const paraZona = () => { if (!mapa?.elegida()) return false; mapa.eligePre(); return true; };   // en Mapping con una zona elegida, el índice es para ella
$('pbtn').onclick = e => { e.stopPropagation(); if (!paraZona()) openSub(); }; $('pidx').onclick = e => { e.stopPropagation(); if (!paraZona()) openDrop(); };
addEventListener('pointerdown', e => { const d = $('pdrop'); if (!d.hidden && !d.contains(e.target) && e.target !== $('pbtn') && !$('pbtn').contains(e.target)) { closeDrop(); if (e.target === canvas) gs.traga = e.pointerId; } }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') closeDrop(); });
// icono de la cámara: abre o cierra la segunda línea con objetivo, enfoque y exposición
$('camb').onclick = () => { const on = !document.body.classList.contains('camopen'); document.body.classList.toggle('camopen', on); $('camb').setAttribute('aria-expanded', on ? 'true' : 'false'); store.set('camopen', on);
  if (on && !document.body.classList.contains('cam')) toast('Los mandos de la cámara funcionan con la cámara abierta'); };
if (store.get('camopen', false)) $('camb').click();
$('psave').onclick = () => {
  const p = clone(cur); delete p.factory; delete p.dirty;
  p.name = (cur.factory ? cur.name.replace(/ \(\d+\)$/, '') : cur.name.replace(/ \(\d+\)$/, '')) + ' (' + (userPresets.length + 1) + ')';
  if (usaCab(p)) p.cab = cabDe(); userPresets.push(p); store.set('presets', userPresets); selectPreset(FACTORY.length + userPresets.length - 1); toast('Guardado como «' + p.name + '»');
};
// «Guardar preset»: en uno de fábrica guarda lo que has cambiado y se abrirá así a partir de ahora; en uno tuyo, lo actualiza. «Volver al original» lo deja como venía
function guardaPreset() { if (!cur.factory) { $('pupd').click(); return; } const b = FAB0.find(p => p.name === cur.name); if (!b) return; const base = { ...clone(DEFAULTS), ...clone(b) }, d = {};
  for (const k of Object.keys(cur)) { if (['name', 'factory', 'dirty', 'ajus'].includes(k)) continue; if (JSON.stringify(cur[k]) !== JSON.stringify(base[k])) d[k] = clone(cur[k]); }
  if (usaCab(cur)) d.cab = cabDe(); if (Object.keys(d).length) ajPre[cur.name] = d; else delete ajPre[cur.name]; store.set('ajPre', ajPre); FAB = fabCon(); allN = -1; cur.dirty = false; cur.ajus = !!ajPre[cur.name]; presetName();
  toast(ajPre[cur.name] ? 'Guardado: «' + shortName(cur) + '» se abrirá así a partir de ahora' : '«' + shortName(cur) + '» ya estaba como venía'); }
function presetOriginal() { if (!cur.factory || !ajPre[cur.name]) return; const n = cur.name; delete ajPre[n]; store.set('ajPre', ajPre); FAB = fabCon(); allN = -1; const i = all().findIndex(p => p.name === n); if (i >= 0) selectPreset(i); toast('«' + shortName({ name: n }) + '» vuelve a estar como venía'); }
$('pupd').onclick = () => {
  if (cur.factory) { toast('Los presets de fábrica no se sobrescriben: usa «Guardar como nuevo»'); return; }
  const i = curIdx - FACTORY.length; const p = clone(cur); delete p.dirty; if (usaCab(p)) p.cab = cabDe(); userPresets[i] = p; allN = -1; store.set('presets', userPresets); cur.dirty = false; presetName(); toast('Preset actualizado');
};
$('pdel').onclick = () => {
  if (cur.factory) { toast('Los presets de fábrica no se borran'); return; }
  userPresets.splice(curIdx - FACTORY.length, 1); store.set('presets', userPresets); selectPreset(0); toast('Preset borrado');
};
$('pcopy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify({ presets: userPresets, bands: audio.bands }, null, 1)); toast('Presets copiados'); } catch { toast('No se pudo copiar'); } };
$('ppaste').onclick = async () => {
  try { const d = JSON.parse(await navigator.clipboard.readText()); if (Array.isArray(d.presets)) { userPresets = d.presets; store.set('presets', userPresets); } if (Array.isArray(d.bands)) { audio.bands = d.bands; store.set('bands', audio.bands); } selectPreset(0); toast('Presets importados'); }
  catch { toast('No hay presets válidos en el portapapeles'); }
};
function markPal() { [...$('pals').children].forEach(b => b.classList.toggle('on', JSON.stringify(PALETTES[b.dataset.p]) === JSON.stringify(cur.palette))); }
Object.entries(PALETTES).forEach(([n, cols]) => {
  const b = document.createElement('button'); b.className = 'card'; b.dataset.p = n;
  const t = document.createElement('span'); t.textContent = n; b.appendChild(t);
  const s = document.createElement('div'); s.className = 'swatch'; cols.forEach(c => { const x = document.createElement('b'); x.style.background = c; s.appendChild(x); }); b.appendChild(s);
  b.onclick = () => { cur.palette = [...cols]; markPal(); dirty(); }; $('pals').appendChild(b);
});
function markEngine() { [...$('engines').children].forEach(b => b.classList.toggle('on', b.dataset.m === (cur.model || 'fast'))); }
[...document.querySelectorAll('#engines button')].forEach(b => b.onclick = () => { cur.model = b.dataset.m; markEngine(); dirty(); });
VIEWS.forEach(([v, l]) => { const b = document.createElement('button'); b.dataset.v = v; b.textContent = l; $('views').appendChild(b); });
function markBlend() { [...$('blends').children].forEach(b => b.classList.toggle('on', b.dataset.b === (cur.blend || 'add'))); }
[...$('blends').children].forEach(b => b.onclick = () => { cur.blend = b.dataset.b; markBlend(); dirty(); });
function markView() { [...$('views').children].forEach(b => b.classList.toggle('on', b.dataset.v === cur.view)); }
[...$('views').children].forEach(b => b.onclick = () => { cur.view = b.dataset.v; markView(); dirty(); });

// ---------- interfaz: ajustes ----------
function fmt(p, v) { return (p.step >= 1 ? Math.round(v) : (+v).toFixed(2)) + (p.u || ''); }
const FINISH_G = ['Color', 'Posprocesado', 'Master'], DEPTH_K = ['near', 'far', 'gamma', 'smooth', 'sharp'];
const CLOUD_PARAMS = PARAMS.filter(p => !FINISH_G.includes(p.g) && !DEPTH_K.includes(p.k)).map(p => ({ ...p, g: p.k === 'cut' ? 'Recorte' : p.g, d: DEFAULTS[p.k] }));
function buildParams() {
  sliderRows('p-params', PARAMS.filter(p => FINISH_G.includes(p.g)), true);
  sliderRows('depthparams', PARAMS.filter(p => DEPTH_K.includes(p.k)), false);
}
function sliderRows(boxId, list, heads) {
  const el = $(boxId); if (!el) return; unreg(el); el.innerHTML = ''; let g = null, body = el, n = 0;
  for (const p of list) {
    if (heads && p.g !== g) { g = p.g; const sc = mkSec('Imagen · ' + g, boxId + '/' + g, n++ < 1); el.appendChild(sc.s); body = sc.b; }
    const d = DEFAULTS[p.k] ?? p.d ?? p.min;
    const sl = mkSlider({ label: p.l, min: p.min, max: p.max, step: p.step, def: d, get: () => cur[p.k] ?? d, set: v => { cur[p.k] = v; drawKnob(p.k); dirty(); }, fmt: v => fmt(p, v) });
    sl.el.dataset.k = p.k; body.appendChild(sl.el); knobUI[p.k] = { p, draw: sl.draw, box: el, next: knobUI[p.k] };
  }
}

// ---------- interfaz: mesa analógica ----------
const knobUI = {};
function kfmt(p, v) { return p.opts ? p.opts[Math.round(v)] : (p.step >= 1 ? String(Math.round(v)) : (+v).toFixed(2)) + (p.u || ''); }
// un mismo mando puede estar en dos sitios (Mundos y Create): se dibujan todos
function drawKnob(k) { for (let o = knobUI[k]; o; o = o.next) o.draw(); }
// al reconstruir una caja de mandos se olvidan los suyos de antes
function unreg(box) { for (const k of Object.keys(knobUI)) { const L = []; for (let o = knobUI[k]; o; o = o.next) if (o.box !== box) L.push(o);
  L.forEach((o, i) => o.next = L[i + 1] || null); if (L.length) knobUI[k] = L[0]; else delete knobUI[k]; } }
// grupos plegables (como los paneles de Lightroom): cada uno se abre y se cierra por su cuenta y se recuerda
const lrOpen = store.get('lrOpen', {});
function mkSec(title, key, def = true) {
  const s = document.createElement('section'); s.className = 'lr'; s.dataset.key = key;
  const h = document.createElement('button'); h.type = 'button'; h.className = 'lrh'; h.innerHTML = '<span></span><i aria-hidden="true"></i>'; h.firstChild.textContent = title.replace(/\s*\(.*\)\s*$/, ''); h.title = title;
  const b = document.createElement('div'); b.className = 'lrb'; s.append(h, b);
  const set = o => { s.classList.toggle('open', o); h.setAttribute('aria-expanded', o); };
  set(lrOpen[key] ?? def); s.setOpen = o => { set(o); lrOpen[key] = o; store.set('lrOpen', lrOpen); if (o && s.querySelector('#sypad')) setTimeout(() => { try { drawPad(); } catch {} }, 30); };
  h.onclick = () => s.setOpen(!s.classList.contains('open'));
  return { s, b };
}
// deslizador: nombre · barra · valor. Arrastrar en horizontal mueve el valor (relativo, sin saltos); en vertical deja hacer scroll;
// un toque en la barra salta a ese punto; doble toque devuelve el valor inicial. Los bipolares se rellenan desde el cero.
function mkSlider(o) {
  const el = document.createElement('div'); el.className = 'sl'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', o.label);
  el.setAttribute('aria-valuemin', o.min); el.setAttribute('aria-valuemax', o.max);
  const lab = document.createElement('span'); lab.className = 'sll'; lab.textContent = o.label; lab.title = o.label;
  const tr = document.createElement('span'); tr.className = 'slt'; const fill = document.createElement('i'), knob = document.createElement('b'); tr.append(fill, knob);
  const val = document.createElement('output'); val.className = 'slv'; el.append(lab, tr, val);
  const span = (o.max - o.min) || 1, bip = o.min < 0 && o.max > 0, z = bip ? -o.min / span : 0; if (bip) tr.classList.add('bip');
  const clamp = v => { v = Math.min(o.max, Math.max(o.min, v)); return o.step >= 1 ? Math.round(v) : v; };
  const draw = () => { const v = +o.get(), f = Math.min(1, Math.max(0, (v - o.min) / span));
    fill.style.left = Math.min(f, z) * 100 + '%'; fill.style.width = Math.abs(f - z) * 100 + '%'; knob.style.left = f * 100 + '%';
    val.textContent = o.fmt(v); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', val.textContent); };
  const put = v => { o.set(clamp(v)); draw(); };
  let st = null, lastTap = 0;
  el.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('button')) return; st = { x: e.clientX, y: e.clientY, v: +o.get(), id: e.pointerId, t: performance.now(), m: 0 }; });
  el.addEventListener('pointermove', e => { if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.m) { if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) { st.m = 1; st.x = e.clientX; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('act'); } else if (Math.abs(dy) > 8) st = null; return; }
    e.preventDefault(); const w = tr.getBoundingClientRect().width || 100; put(st.v + (e.clientX - st.x) / (w * 1.25) * span); });
  const end = e => { if (!st || e.pointerId !== st.id) return; el.classList.remove('act');
    if (!st.m && e.type === 'pointerup' && performance.now() - st.t < 400) { const now = performance.now();
      if (now - lastTap < 330) { put(o.def); lastTap = 0; }
      else { lastTap = now; const r = tr.getBoundingClientRect(); if (e.clientX >= r.left - 8 && e.clientX <= r.right + 8) put(o.min + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * span); } }
    st = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => { const d = o.step >= 1 ? 1 : span / 100;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { put(+o.get() + d); e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { put(+o.get() - d); e.preventDefault(); }
    if (e.key === 'Home' || e.key === 'Delete') { put(o.def); e.preventDefault(); } });
  draw(); return { el, draw };
}
function buildKnobs(boxId = 'knobs', list = MESA_PARAMS) {
  const box = $(boxId); unreg(box); box.innerHTML = ''; box.classList.add('kbox'); let g, body = null, n = 0;
  for (const p of list) {
    if (!body || p.g !== g) { g = p.g; const sc = mkSec(g || 'Ajustes', boxId + '/' + (g || ''), n++ < 2); if (p.eng) sc.s.dataset.eng = p.eng; box.appendChild(sc.s); body = sc.b; }
    const sl = mkSlider({ label: p.l, min: p.min, max: p.max, step: p.step, def: p.d, get: () => cur[p.k] ?? p.d, set: v => { cur[p.k] = v; drawKnob(p.k); dirty(); }, fmt: v => kfmt(p, v) });
    sl.el.dataset.k = p.k; if (p.st) sl.el.dataset.st = p.st.join(' '); if (p.fx) sl.el.dataset.fx = p.fx.join(' '); if (p.sys) sl.el.dataset.sys = p.sys.join(' ');
    body.appendChild(sl.el); knobUI[p.k] = { p, draw: sl.draw, box, next: knobUI[p.k] };
  }
}
const trig = { held: {}, env: {}, rnd: [0, 0, 0, 0, 0, 0], rt: 0, kick: 0 };
function buildTriggers() {
  const box = $('trigs'); box.innerHTML = '';
  for (const [k, l] of TRIGGERS) {
    const row = document.createElement('div'); row.className = 'trig';
    const f = document.createElement('button'); f.className = 'fire'; f.textContent = l; f.setAttribute('aria-label', 'Disparar ' + l);
    const on = e => { e.preventDefault(); trig.held[k] = true; f.classList.add('held'); try { f.setPointerCapture(e.pointerId); } catch {} };
    const off = () => { trig.held[k] = false; f.classList.remove('held'); };
    f.addEventListener('pointerdown', on); f.addEventListener('pointerup', off); f.addEventListener('pointercancel', off); f.addEventListener('contextmenu', e => e.preventDefault());
    const a = document.createElement('button'); a.className = 'auto'; a.textContent = '♪'; a.setAttribute('aria-label', l + ' con el bombo');
    a.dataset.k = k; a.onclick = () => { cur.auto = { ...(cur.auto || {}) }; cur.auto[k] = !cur.auto[k]; a.classList.toggle('on', cur.auto[k]); dirty(); };
    row.append(f, a); box.appendChild(row);
  }
}
buildTriggers(); buildKnobs(); buildKnobs('vknobs', VEC_PARAMS);
// pestaña Vectors: algoritmo, semilla, reinicio, pulso y disparos con el bombo
VMODES.forEach(([k, l]) => { const b = document.createElement('button'); b.dataset.m = k; b.textContent = l; b.onclick = () => { cur.view = 'vec'; cur.vmode = k; markVec(); markView(); dirty(); }; $('vmodes').appendChild(b); });
function markVec() {
  [...$('vmodes').children].forEach(b => b.classList.toggle('on', cur.view === 'vec' && b.dataset.m === cur.vmode));
  $('vapulse').classList.toggle('on', !!cur.vAutoPulse); $('vaseed').classList.toggle('on', !!cur.vAutoSeed); $('vbg').value = cur.vBg || '#050507';
}
$('vseed').onclick = () => { cur.vSeed = 1 + Math.floor(Math.random() * 999); drawKnob('vSeed'); dirty(); };
$('vrestart').onclick = () => R && R.vec && R.vec.restart();
$('vpulse').onclick = () => R && R.vec && R.vec.pulse();
$('vapulse').onclick = () => { cur.vAutoPulse = !cur.vAutoPulse; markVec(); dirty(); };
$('vaseed').onclick = () => { cur.vAutoSeed = !cur.vAutoSeed; markVec(); dirty(); };
$('vbg').oninput = () => { cur.vBg = $('vbg').value; dirty(); };
let vKick = 0;
// ---------- pestaña Cuerpo ----------
buildKnobs('bknobs', BODY_PARAMS);
BMODES.forEach(([k, l]) => { const b = document.createElement('button'); b.dataset.m = k; b.textContent = l; b.onclick = () => { cur.view = 'body'; cur.bmode = k; markBody(); markView(); dirty(); }; $('bmodes').appendChild(b); });
BAXES.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { cur.bAxis = i; if (cur.view === 'body') cur.bmode = 'slit'; markBody(); dirty(); }; $('baxes').appendChild(b); });
function markBody() {
  [...$('bmodes').children].forEach(b => b.classList.toggle('on', cur.view === 'body' && b.dataset.m === cur.bmode));
  [...$('baxes').children].forEach((b, i) => b.classList.toggle('on', Math.round(cur.bAxis || 0) === i));
  $('bauto').classList.toggle('on', !!cur.bAutoRel); $('bonly').classList.toggle('on', cur.bBodyOnly !== 0);
  $('bbg').value = cur.bBgCol || '#000000'; $('bink').value = cur.bInk || cur.palette[3];
}
const relOn = e => { e.preventDefault(); bodyHold = true; $('brel').classList.add('held'); }, relOff = () => { bodyHold = false; $('brel').classList.remove('held'); };
let bodyHold = false;
$('brel').addEventListener('pointerdown', relOn); $('brel').addEventListener('pointerup', relOff); $('brel').addEventListener('pointercancel', relOff); $('brel').addEventListener('pointerleave', relOff);
$('bgather').onclick = () => R && R.body && R.body.regroup();
$('bauto').onclick = () => { cur.bAutoRel = !cur.bAutoRel; markBody(); dirty(); };
$('bonly').onclick = () => { cur.bBodyOnly = cur.bBodyOnly === 0 ? 1 : 0; markBody(); dirty(); };
$('bbg').oninput = () => { cur.bBgCol = $('bbg').value; dirty(); };
$('bink').oninput = () => { cur.bInk = $('bink').value; dirty(); };
// ---------- pestaña Flor 3D ----------
buildKnobs('fknobs', FLOWER_PARAMS);
FSHAPES.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { cur.view = 'flor'; cur.fShape = i; markFlor(); markView(); dirty(); }; $('fshapes').appendChild(b); });
FRENDER.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { cur.fRender = i; markFlor(); dirty(); }; $('frender').appendChild(b); });
FCOMP.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { cur.fComp = i; markFlor(); dirty(); }; $('fcomp').appendChild(b); });
function markFlor() {
  [...$('fshapes').children].forEach((b, i) => b.classList.toggle('on', cur.view === 'flor' && Math.round(cur.fShape || 0) === i));
  [...$('frender').children].forEach((b, i) => b.classList.toggle('on', Math.round(cur.fRender ?? 0) === i));
  [...$('fcomp').children].forEach((b, i) => b.classList.toggle('on', Math.round(cur.fComp || 0) === i));
  $('fmutk').classList.toggle('on', !!cur.fMutKick);
  $('fbg').value = cur.fBg || '#000000'; $('fl1').value = cur.fL1 || '#ffe6f2'; $('fl2').value = cur.fL2 || cur.palette[1]; $('fl3').value = cur.fL3 || '#7dffd0';
}
$('fmut').onclick = () => { if (cur.view !== 'flor') { toast('Elige antes un preset de Flor 3D'); return; } R && R.flower && R.flower.mutate(); };
$('fmutk').onclick = () => { cur.fMutKick = !cur.fMutKick; markFlor(); dirty(); };
$('freset').onclick = () => { if (R && R.flower) { R.flower.off = {}; R.flower.mut = null; } };
// ---------- pestaña Cara 3D ----------
buildKnobs('cloudknobs', CLOUD_PARAMS);
buildKnobs('hdknobs', HEAD_PARAMS.filter(q => q.g !== 'Long Movie'));
buildKnobs('hdlmknobs', HEAD_PARAMS.filter(q => q.g === 'Long Movie'));
// Long Movie de Cara 3D: botón arriba del panel en todos los presets de la cabeza 3D
// también sale en la pestaña IN cuando la cabeza 3D es la entrada de otro efecto
const HDLM = $('hdlmtop'); let HDLM_HOME = null;
function markHdLM() { const w = HDLM, want = cur.view === 'head' ? 'head' : headSrc ? 'src' : null; w.hidden = !want;
  if (want === 'src') { const box = $('p-src2'); if (box && w.parentElement !== box) { if (w.parentElement) HDLM_HOME = { p: w.parentElement, n: w.nextSibling }; box.appendChild(w); } }
  else if (want === 'head' && HDLM_HOME && w.parentElement !== HDLM_HOME.p) HDLM_HOME.p.insertBefore(w, HDLM_HOME.n && HDLM_HOME.n.parentElement === HDLM_HOME.p ? HDLM_HOME.n : HDLM_HOME.p.firstChild);
  const on = !!cur.hdLM, b = w.querySelector('#hdlm');
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '🎬 Long Movie · encendido' : '🎬 Long Movie';
  w.querySelector('#hdlmknobs').hidden = !on; const n = Math.round(cur.hdLMN ?? 4), T = Math.round(cur.hdLMT ?? 14);
  w.querySelector('#hdlmnote').textContent = on ? `${n} ${n > 1 ? 'planos' : 'plano'} en ${T} s, con cortes secos; la secuencia se repite. Más tiempo = más tiempo en cada plano.` : 'Secuencia de planos de cámara sobre la cabeza, con cortes secos.'; }
$('hdlm').onclick = () => { try { const h = (RM || R)?.head; if (h) h.lmOn = false; } catch {} cur.hdLM = cur.hdLM ? 0 : 1; dirty(); markHdLM(); try { syncSoon(0); } catch {} toast(cur.hdLM ? 'Long Movie: ' + Math.round(cur.hdLMN ?? 4) + ' planos en ' + Math.round(cur.hdLMT ?? 14) + ' s' : 'Long Movie apagado: vuelve el giro del preset'); };
HD_MODES.forEach(([m, l]) => { const b = document.createElement('button'); b.textContent = l; b.dataset.m = m; b.onclick = () => { cur.hdMode = m; if (cur.view !== 'head') { const i = all().findIndex(isHead); if (i >= 0) selectPreset(i); cur.hdMode = m; } markHead(); dirty(); }; $('hdmodes').appendChild(b); });
Object.keys(HD_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  b.innerHTML = HD_PALS[name].map(c => `<i style="display:inline-block;width:8px;height:12px;background:${c}"></i>`).join('') + ' ' + name;
  b.onclick = () => { cur.hdPal = name; if ((cur.hdMode || 'foto') === 'foto') cur.hdMode = 'liso'; markHead(); dirty(); }; $('hdpals').appendChild(b); });
// fotos guardadas en el teléfono (IndexedDB) para no tener que subirlas otra vez
const kv = { db: null, open() { return this.db ||= new Promise((res, rej) => { const r = indexedDB.open('visuales2-kv', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async get(k) { try { const db = await this.open(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch { return null; } },
  async set(k, v) { try { const db = await this.open(); await new Promise(res => { const tx = db.transaction('kv', 'readwrite'); v == null ? tx.objectStore('kv').delete(k) : tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }); } catch {} } };
// ---------- la cabeza (cabeza-viva.js): una sola para toda la app. Quién es (tú o un personaje) se elige en Cara 3D y vale también para Esculturas, Vector 3D y «Usar en todos los efectos»
// escena con su propia profundidad como entrada de la capa principal: 'palpito' o '' (fuentes.js)
let escSrc = store.get('escSrc', '') || '', FU = null; if (!esFuente(escSrc)) escSrc = ''; const fuentes = () => FU ||= new Fuentes(gl), setEsc = v => { escSrc = v || ''; store.set('escSrc', escSrc); };
let headSrc = false;
// LAS CARAS GUARDADAS (el usuario, 30-dic-2026: «las que haga de ahora en adelante sí deben guardarse»): cada una se añade a las demás y solo se borra con su ✕. hdCaras = la lista { id, nombre, mini }; hdC_<id> = su forma y el mapa de su piel, comprimido
let headLib = [], headOk = false; const gzip = async (b, no) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(no ? new DecompressionStream('gzip') : new CompressionStream('gzip'))).arrayBuffer());
CAB.trae = async id => { await headLista; const f = id ? headLib.find(x => x.id === id) : headLib[0], d = f && await kv.get('hdC_' + f.id); return d ? { be: d.be, mapa: await gzip(d.z, true) } : null; };
CARAS_N.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i ? n : 'La tuya'; b.dataset.v = i; b.onclick = () => { ponCara(i); markHead(); }; $('hdcaras').appendChild(b); });
function ponCara(i, id = '') { if (id && headOk && !headLib.some(f => f.id === id)) id = ''; CAB.pon(i, id); store.set('hdCara', [CAB.cara, CAB.cara ? '' : CAB.fija]); }
function headGaleria() { const box = $('cabgal'), sel = $('hdcaras'); box.innerHTML = ''; sel.querySelectorAll('[data-f]').forEach(b => b.remove()); let tras = sel.firstChild;
  for (const f of headLib) { const pon = () => { ponCara(0, f.id); markHead(); }, b = document.createElement('button'), n = document.createElement('span'), o = document.createElement('button'); b.type = o.type = 'button'; b.className = 'cabt'; b.dataset.f = o.dataset.f = f.id; if (f.mini) { b.style.backgroundImage = `url(${f.mini})`; o.dataset.img = f.mini; } n.textContent = o.textContent = f.nombre; b.append(n); b.onclick = o.onclick = pon; tras.after(o); tras = o;
    const x = document.createElement('u'); x.textContent = '✕'; x.title = 'Borrar esta cara'; x.onclick = async e => { e.stopPropagation(); if (!await ask({ title: '¿Borrar «' + f.nombre + '»?', ok: 'Borrar', cancel: 'No' })) return; headLib = headLib.filter(q => q !== f); await kv.set('hdCaras', headLib); await kv.set('hdC_' + f.id, null); if (CAB.fija === f.id) ponCara(CAB.cara); headGaleria(); markHead(); }; b.append(x); box.append(b); } }
async function headAlta(d, nombre, mini, id) { let k = headLib.length + 1; while (headLib.some(f => f.nombre === 'Cara ' + k)) k++; const f = { id: id || Date.now().toString(36) + Math.floor(Math.random() * 1e3), nombre: nombre || 'Cara ' + k, mini }; await kv.set('hdC_' + f.id, d); headLib = [f, ...headLib]; await kv.set('hdCaras', headLib); headGaleria(); return f; }
$('cabfija').onclick = async () => { const d = await CAB.captura(); if (!d) { toast('Aún no veo bien tu cara'); return; } let mini = null; try { mini = R.ensureHead().retrato(); } catch (e) { console.warn('Miniatura', e); } try { const f = await headAlta({ be: d.be, z: await gzip(d.mapa) }, null, mini); markHead(); toast('«' + f.nombre + '» guardada'); } catch (e) { toast('No se pudo guardar: ' + e.message); } };
function markHead() {
  [...$('hdcaras').children, ...$('cabgal').children].forEach(b => b.classList.toggle('on', b.dataset.f ? !CAB.cara && CAB.fija === b.dataset.f : +b.dataset.v === CAB.cara && (!!CAB.cara || !CAB.fija)));
  [...$('hdmodes').children].forEach(b => b.classList.toggle('on', (cur.hdMode || 'foto') === b.dataset.m));
  [...$('hdpals').children].forEach(b => b.classList.toggle('on', (cur.hdMode || 'foto') !== 'foto' && (cur.hdPal || 'Mármol') === b.dataset.p));
  $('cabaca').hidden = !!cur.hdFx; $('hdsrc').classList.toggle('on', headSrc); $('cabtu').hidden = !!CAB.cara; if (document.activeElement !== $('fxstr')) $('fxstr').value = cur.fxStr ?? ''; headEstado(); }
// quién está moviendo la cabeza ahora mismo
function headEstado() { const v = CAB.caras > 0, t = CAB.err ? 'La cabeza no ha podido cargar: ' + CAB.err.message : !CAB.listo && CAB.uso ? 'Cargando la cabeza…' : CAB.cara ? v ? 'Hace tus gestos.' : 'Sin nadie delante: se mueve con la música.' : CAB.fija ? v ? 'Una cara guardada, con los gestos de quien está delante.' : 'Una cara guardada. Sin nadie delante, se mueve con la música.' : v ? 'Eres tú, en directo. Gira la cabeza para que vea también los lados.' : CAB.be ? 'Nadie delante: sale la última cara guardada.' : 'Ponte delante de la cámara, o elige una foto o un vídeo.'; if ($('hdstatus').textContent !== t) $('hdstatus').textContent = t; $('cabfija').disabled = !CAB.sePuede; }
setInterval(() => { if (!document.hidden && cur.view === 'head' && curSec === 'pre' && !$('sheet').classList.contains('closed')) headEstado(); }, 700);
// de dónde sale la cara: la imagen de la capa (la misma que en IN). Si la cabeza está haciendo de cámara para los demás efectos, sigue haciéndolo
const conCara = async f => { const era = headSrc; if (CAB.cara || CAB.fija) { ponCara(0); markHead(); } await f(); if (era && !headSrc) setHeadSrc(true, true); };
$('cabcam').onclick = () => conCara(() => srcPick('cam-front')); $('cabfile').onclick = () => $('cabf').click();
$('cabf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) conCara(() => srcFichero(f)); };
function setHeadSrc(on, quiet) { headSrc = on; kv.set('hdSrc', on); markHead(); try { markHdLM(); } catch {}
  if (!quiet) toast(on ? 'La cabeza 3D sustituye a la cámara en todos los efectos' : 'Vuelve la cámara'); }
$('hdsrc').onclick = () => setHeadSrc(!headSrc);
// la clave de Hugging Face (panel de IA) se guarda solo en este dispositivo
$('hdtok').value = store.get('hfToken', ''); $('hdtok').onchange = () => { store.set('hfToken', $('hdtok').value.trim()); };
$('fxstr').oninput = () => { cur.fxStr = $('fxstr').value; dirty(); };
// en los proyectos: quién era la cabeza y si hacía de cámara. Los de antes del 30-dic-2026 guardaban una cabeza hecha de fotos: se abren con la tuya
const cabDe = () => ({ c: CAB.cara, f: CAB.cara ? '' : CAB.fija }), usaCab = p => p.view === 'head' || p.view === 'escu' && !Math.round(p.euFig || 0) || p.view === 'v3d' && p.v3Src === 'cabeza';
// una cara guardada viaja dentro del proyecto: si aquí no está (otro teléfono, o se borró), se vuelve a añadir a la galería
async function headProy(put) { const f = !CAB.cara && headLib.find(x => x.id === CAB.fija), o = { cara: CAB.cara, src: headSrc }; if (f) { const d = await kv.get('hdC_' + f.id); if (d) { o.ficha = f; o.datos = await put(new Blob([new Uint32Array([d.be.length]), d.be, d.z], { type: 'application/octet-stream' }), 'cara.leafar'); } } return o; }
async function headDeProy(st, get) { await headLista; let id = ''; const f = !st.cara && st.datos ? st.ficha : null; if (f) { id = f.id; if (!headLib.some(x => x.id === id)) { const b = await get(st.datos), a = b && await b.arrayBuffer(), n = a && new Uint32Array(a, 0, 1)[0]; if (a) await headAlta({ be: new Float32Array(a.slice(4, 4 + n * 4)), z: new Uint8Array(a.slice(4 + n * 4)) }, f.nombre, f.mini, id); } } ponCara(st.cara || 0, id); if (!!st.src !== headSrc) setHeadSrc(!!st.src, true); markHead(); }
// al abrir la app. Las cabezas de los generadores antiguos y la foto plana se borran del teléfono, una vez (lo pidió el usuario, 30-dic-2026); las nuevas (hdCaras, hdC_…) no se tocan nunca
const headLista = (async () => { headLib = (await kv.get('hdCaras')) || []; headOk = true; const c = [].concat(store.get('hdCara', 0)); ponCara(c[0] || 0, c[1] || ''); headGaleria(); markHead(); })();
(async () => { if (await kv.get('hdLib') || await kv.get('fx_still')) for (const k of ['hdLib', 'fx_still']) await kv.set(k, null); for (const k of ['hdAct', 'hdMala', 'hdPaso', 'hdViejas', 'hd_side', 'hd_front', 'hd_glb', 'hdKind', 'hdRot', 'hdFlip']) kv.set(k, null); if (await kv.get('hdSrc')) { await ready; headSrc = true; } markHead(); })();
// ---------- pestaña Crecimiento ----------
buildKnobs('grknobs', GROW_PARAMS);
GR_PATTERNS.forEach((pt, i) => { const b = document.createElement('button'); b.textContent = (i + 1) + ' ' + pt.name; b.dataset.v = i; b.onclick = () => { cur.view = 'grow'; cur.grPat = i; markGrow(); markView(); dirty(); }; $('grpats').appendChild(b); });
Object.keys(GR_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  b.innerHTML = GR_PALS[name].slice(1).map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('') + ' ' + name;
  b.onclick = () => { cur.grPal = name; markGrow(); dirty(); }; $('grpals').appendChild(b); });
for (const [id, key] of [['grsrc', 'grSrc'], ['grcam', 'grCam']]) [...$(id).children].forEach(b => { b.onclick = () => { cur[key] = b.dataset.v; markGrow(); dirty(); }; });
function markGrow() {
  [...$('grpats').children].forEach(b => b.classList.toggle('on', +b.dataset.v === (cur.grPat || 0)));
  [...$('grpals').children].forEach(b => b.classList.toggle('on', (cur.grPal || 'Hueso') === b.dataset.p));
  [...$('grsrc').children].forEach(b => b.classList.toggle('on', (cur.grSrc || 'music') === b.dataset.v));
  [...$('grcam').children].forEach(b => b.classList.toggle('on', (cur.grCam || 'framed') === b.dataset.v));
  $('grinv').classList.toggle('on', !!cur.invert);
}
$('grclear').onclick = () => R && R.grow && R.grow.clear();
$('grburst').onclick = () => R && R.grow && R.grow.burst(2);
$('grinv').onclick = () => { cur.invert = cur.invert ? 0 : 1; markGrow(); dirty(); };
$('grsurprise').onclick = () => {   // combinación al azar, dentro de rangos que siempre quedan bien
  const r = (a, b) => a + Math.random() * (b - a);
  Object.assign(cur, { view: 'grow', grPat: (Math.random() * 5) | 0, grPal: Object.keys(GR_PALS)[(Math.random() * Object.keys(GR_PALS).length) | 0],
    grSize: Math.round(r(10, 40)), grDepth: Math.round(r(4, 11)), grSpread: r(0.2, 1), grBranch: r(0.5, 2), grAngle: r(0.6, 1.5), grCurl: r(0.4, 2), grGrav: r(-1, 1.6),
    grThick: r(0.6, 2), grDecay: r(0.1, 0.8), grGlow: r(0.5, 1.8), grFolds: Math.random() < 0.25 ? Math.round(r(3, 7)) : 1,
    grCam: ['framed', 'orbit', 'director', 'flight'][(Math.random() * 4) | 0] });
  R && R.grow && R.grow.clear(); markGrow(); markView(); dirty(); for (const k in knobUI) drawKnob(k);
};
// ---------- pestaña Long Movie ----------
buildKnobs('lmknobs', LONG_PARAMS);
LM_FX.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = i; b.onclick = () => { cur.lmFx = i; if (i && (cur.lmGrade ?? 1) > 0.5) { cur.lmGrade = 0; cur.lmPaint = 0; cur.lmFlat = 0; cur.lmTint = 0; } if (!i && !cur.lmGrade) { cur.lmGrade = 1; cur.lmPaint = 3; } refreshUI(); dirty(); }; $('lmfxs').appendChild(b); });
P3_ENGINES.forEach((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e.label; b.dataset.v = i; b.onclick = () => { cur.p3Engine = i; if (!(cur.lmPart > 0.05)) { cur.lmPart = 0.6; drawKnob('lmPart'); } markLong(); dirty(); }; $('lmengs').appendChild(b); });
Object.keys(LM_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  b.innerHTML = LM_PALS[name].map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('') + ' ' + name;
  b.onclick = () => { if (cur.view !== 'long') { const i = all().findIndex(isLong); if (i >= 0) selectPreset(i); } cur.lmPal = name; markLong(); dirty(); }; $('lmpals').appendChild(b); });
const lm = { file: null, A: null, M: null, player: null, src: false, busy: false, seed: 1, order: store.get('lmOrder', 'impacto'), sync: store.get('lmSync', true), exporting: false, opt: null, userPaused: false, tlT: 0 };
window.__lm = lm;
function lmStatus(t, f) { $('lmstatus').textContent = t; if (f != null) $('lmprog').firstElementChild.style.width = Math.round(f * 100) + '%'; }
function markLong() { try { renderGestList(); } catch {}
  { const fx = Math.round(cur.lmFx || 0); [...$('lmfxs').children].forEach(b => b.classList.toggle('on', +b.dataset.v === fx)); [...$('lmengs').children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur.p3Engine || 0))); const e = $('lmengs').closest('.dd') || $('lmengs'); e.hidden = !fx; $('lmpals').closest('.dd') && ($('lmpals').closest('.dd').hidden = !!fx);
    $('lmknobs').querySelectorAll('[data-fx]').forEach(x => { x.hidden = !x.dataset.fx.split(' ').includes(String(fx)); }); const w = P3_ENGINES[Math.round(cur.p3Engine || 0)], bad = w && Renderer.p3Fail[w.id]; $('lmengst').textContent = fx && bad ? w.label + ' no arranca en este aparato: las partículas van con three.js.' : ''; }
  [...$('lmpals').children].forEach(b => b.classList.toggle('on', (cur.lmPal || 'Noche magenta') === b.dataset.p));
  [...$('lmorder').children].forEach(b => b.classList.toggle('on', lm.order === b.dataset.v));
  $('lmsync').classList.toggle('on', lm.sync); $('lmsrc').classList.toggle('on', lm.src);
  // el montaje corre solo mientras se ve (pestaña Long o «Usar en todos los efectos»)
  if (lm.M && (cur.view === 'long' || lm.src) && !lm.userPaused && !lm.busy) { if (!lm.player) lmStart(); else if (lm.player.paused) lm.player.resume(); }
  $('lmplay').textContent = lm.player && lm.player.playing ? 'Pausa' : 'Reproducir';
}
const fmtT = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
function lmSummary() { const M = lm.M, A = lm.A; if (!M) return;
  const used = new Set(M.plan.map(p => A.S[p.si].shot)).size;
  lmStatus(`Montaje de ${fmtT(M.total)} sacado de ${fmtT(A.dur)}: ${M.loops} ${M.loops === 1 ? 'vuelta' : 'vueltas'} del guion de ${M.loopLen.toFixed(1)} s, ${M.plan.length} cortes de ${used} planos distintos (${A.shots} detectados)${M.bpm ? `, música a ${Math.round(M.bpm)} BPM` : ''}.`, 1); }
function lmPlan() { lm.opt = { len: cur.lmLen ?? 0.5, vari: cur.lmVar ?? 0.3, order: lm.order, sync: lm.sync, seed: lm.seed };
  lm.M = planMontage(lm.A, lm.opt); if (R) R.lmLoop = lm.M.loopLen; lmSummary(); drawTL(); }
async function lmStart() { if (!lm.M || !lm.file) return; await ready;
  if (!lm.player) lm.player = new Player(lm.file, lm.M);
  await lm.player.restart(lm.M);
  if (!audio.src) audio.useMic().then(updateAudioLabel).catch(() => {});
  R.lmPlayer = lm.player; R.lmLoop = lm.M.loopLen; lm.userPaused = false; hideStart(); $('lmplay').textContent = 'Pausa'; }
async function lmLoad(file, cachedA) {
  if (lm.busy) return; lm.busy = true; $('lmup').classList.add('on');
  try {
    if (lm.player) { lm.player.dispose(); lm.player = null; if (R) R.lmPlayer = null; }
    lm.file = file; lm.A = null; lm.M = null; drawTL();
    if (cachedA) lm.A = cachedA;
    else {
      lmStatus('Abriendo el vídeo…', 0);
      let fdOk = true; try { await loadFD(); } catch { fdOk = false; }
      const face = fdOk ? async v => { const d = await detectFace(v); return d ? Math.max(0.02, d.boundingBox.width * d.boundingBox.height) : 0; } : null;
      lm.A = await analyzeVideo(file, { face }, (t, f) => lmStatus(t + '… ' + Math.round(f * 100) + '%', f * 0.95));
      lmSave();
    }
    lm.seed = 1; lmPlan();
    if (cur.view !== 'long' && !lm.src) { const i = all().findIndex(isLong); if (i >= 0) selectPreset(i); }
    lm.busy = false; await lmStart();
  } catch (e) { lmStatus(e.message || String(e), 0); console.warn(e); }
  lm.busy = false; $('lmup').classList.remove('on'); markLong();
}
// el vídeo y su análisis se guardan en el teléfono: al volver a abrir la app no hay que analizar otra vez
async function bitmapBlob(src) { if (!src) return null; let c = src; if (!c.toBlob) { c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); }
  const b = await new Promise(r => c.toBlob(r, 'image/webp', 0.8)); return b && new File([b], 'tira.webp', { type: 'image/webp' }); }
async function lmSave() { try { const tb = await bitmapBlob(lm.A.thumbs), id = await media.put(lm.file), tid = await media.put(tb);
  lm.ref = { id, tid }; await kv.set('lm_A', { ...lm.A, thumbs: null }); await kv.set('lm_ref', lm.ref); await kv.set('lm_file', null); } catch (e) { console.warn(e); } }
$('lmup').onclick = () => $('lmf').click();
$('lmf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) lmLoad(f); };
[...$('lmorder').children].forEach(b => b.onclick = () => { lm.order = b.dataset.v; store.set('lmOrder', lm.order); if (lm.A) { lmPlan(); lmStart(); } markLong(); });
$('lmsync').onclick = () => { lm.sync = !lm.sync; store.set('lmSync', lm.sync); if (lm.A) { lmPlan(); lmStart(); } markLong(); };
$('lmredo').onclick = () => { if (!lm.A) { toast('Sube antes un vídeo largo'); return; } lm.seed++; lmPlan(); lmStart(); };
$('lmplay').onclick = () => { if (!lm.M) { toast('Sube antes un vídeo largo'); return; }
  if (lm.player && lm.player.playing) { lm.player.pause(); lm.userPaused = true; } else { lm.userPaused = false; if (lm.player && lm.player.paused) lm.player.resume(); else lmStart(); } markLong(); };
$('lmsrc').onclick = () => { if (!lm.M) { toast('Sube antes un vídeo largo'); return; } lm.src = !lm.src; toast(lm.src ? 'El montaje sustituye a la cámara en todos los efectos' : 'Vuelve la cámara'); markLong(); };
$('lmexp').onclick = async () => {
  if (!lm.M) { toast('Sube antes un vídeo largo'); return; } if (lm.exporting) { lm.exporting = false; if (rec) $('rec').click(); return; }
  if (rec) $('rec').click();
  if (cur.view !== 'long' && !lm.src) { const i = all().findIndex(isLong); if (i >= 0) selectPreset(i); }
  await lmStart(); lm.exporting = true; $('lmexp').classList.add('on'); $('rec').click(); toast('Grabando el montaje entero (' + fmtT(lm.M.total) + ')…'); };
// línea de tiempo: miniatura de cada corte, color del hueco del guion y cabeza de reproducción
const SLOT_COL = ['#ff5ad0', '#3173d0', '#00f0ff', '#e46bde', '#d7ff3a', '#ff8a1a'];
let tlBase = null;
function drawTL() {
  const c = $('lmtl'), W = c.width, H = c.height; tlBase ||= document.createElement('canvas'); tlBase.width = W; tlBase.height = H;
  const x = tlBase.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  if (lm.M && lm.A) { const M = lm.M, A = lm.A, sx = W / M.total, th = H - 22, tw = th * 16 / 9;
    for (const p of M.plan) { const x0 = Math.round(p.start * sx), w = Math.max(1, Math.round((p.start + p.dur) * sx) - x0);
      x.save(); x.beginPath(); x.rect(x0, 4, w - 1, th); x.clip();
      if (A.thumbs) x.drawImage(A.thumbs, p.si * 48, 0, 48, 27, x0 + (w - tw) / 2, 4, tw, th); x.restore();
      x.fillStyle = SLOT_COL[p.k]; x.fillRect(x0, H - 16, w - 1, 5); }
    x.fillStyle = '#9ffbff'; for (let L = 1; L < M.loops; L++) x.fillRect(Math.round(L * M.loopLen * sx), 0, 2, H);
    x.font = '14px VT323, monospace'; x.fillStyle = '#3fa9bb'; x.fillText('0:00', 2, H - 1); x.fillText(fmtT(M.total), W - 30, H - 1); }
  else { x.font = '16px VT323, monospace'; x.fillStyle = '#3fa9bb'; x.fillText('Aquí verás los cortes del montaje', 10, H / 2 + 5); }
  drawHead();
}
function drawHead() { const c = $('lmtl'), x = c.getContext('2d'); if (tlBase) x.drawImage(tlBase, 0, 0);
  if (lm.M && lm.player) { const px = Math.round(lm.player.lastTau / lm.M.total * c.width); x.fillStyle = '#fff'; x.fillRect(px - 1, 0, 3, c.height); } }
drawTL(); markLong();
setInterval(() => { if (lm.A && lm.opt && !lm.busy && (cur.lmLen !== lm.opt.len || cur.lmVar !== lm.opt.vari) && cur.view === 'long') { lmPlan(); if (lm.player && lm.player.playing) lmStart(); } }, 800);
(async () => { const A = await kv.get('lm_A'), ref = await kv.get('lm_ref'); let f = null, tb = A && A.thumbs;
  if (ref) { f = await media.get(ref.id); tb = await media.get(ref.tid); lm.ref = ref; } else { f = await kv.get('lm_file'); }
  if (!f || !A || !A.S) return;
  try { A.thumbs = tb ? await createImageBitmap(tb) : null; } catch { A.thumbs = null; }
  lm.file = f; lm.A = A; await ready; lmPlan(); if (!ref) lmSave(); })();
// ---------- pestaña Rostro 3D ----------
buildKnobs('faknobs', FACE_PARAMS);
Object.keys(FA_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  b.innerHTML = FA_PALS[name].slice(1, 5).map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('') + ' ' + name;
  b.onclick = () => { cur.faPal = name; markFace(); dirty(); }; $('fapals').appendChild(b); });
for (const [id, key] of [['famode', 'faStill'], ['faloop', 'faLoop'], ['fadir', 'faDir']])
  [...$(id).children].forEach(b => { if (!b.dataset.v) return; b.onclick = () => { cur[key] = key === 'faStill' ? b.dataset.v === '1' : +b.dataset.v; markFace(); dirty(); }; });
$('fainv').onclick = () => { cur.faInv = !cur.faInv; markFace(); dirty(); };
function markFace() {
  [...$('fapals').children].forEach(b => b.classList.toggle('on', (cur.faPal || 'Violeta') === b.dataset.p));
  [...$('famode').children].forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === !!cur.faStill));
  [...$('faloop').children].forEach(b => b.classList.toggle('on', +b.dataset.v === (cur.faLoop || 0)));
  [...$('fadir').children].forEach(b => b.dataset.v && b.classList.toggle('on', +b.dataset.v === (cur.faDir || 0)));
  $('fainv').classList.toggle('on', !!cur.faInv); $('faauto').classList.toggle('on', faArmed);
}
// detección de rostro (MediaPipe, se carga solo la primera vez que hace falta) y distancia estimada por el tamaño de la cara
let fdLoad = null, fdLast = null, faArmed = false, faHoldT = 0;
function loadFD() {
  return fdLoad ||= (async () => {
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'third_party/mediapipe-fd/face_detection.js'; s.onload = res; s.onerror = () => rej(new Error('no se pudo cargar el detector')); document.head.appendChild(s); });
    const fd = new window.FaceDetection({ locateFile: f => 'third_party/mediapipe-fd/' + f });
    fd.setOptions({ model: 'short', minDetectionConfidence: 0.55 });
    fd.onResults(r => { fdLast = { t: performance.now(), dets: r.detections || [] }; });
    if (fd.initialize) await fd.initialize(); return fd; })();
}
async function detectFace(el) { const fd = await loadFD(); fdLast = null; await fd.send({ image: el }); return fdLast && fdLast.dets[0]; }
function srcSize() { return image ? [image.naturalWidth, image.naturalHeight] : [video.videoWidth, video.videoHeight]; }
function faceDist(det) { const [vw, vh] = srcSize(), fl = (cur.faFovCam ?? 74) * Math.PI / 360, fov = 2 * Math.atan(Math.tan(fl) * vw / Math.max(vw, vh));
  return 14.5 / (2 * Math.tan(fov / 2) * Math.max(0.01, det.boundingBox.width)); }
function faceCrop(det) {
  const [vw, vh] = srcSize(), b = det.boundingBox, bh = b.height * vh, ch = Math.min(vh, bh * (cur.faFrame ?? 3.2)), cw = Math.min(vw, ch * 0.75);
  let cx = b.xCenter * vw, cy = b.yCenter * vh + bh * 0.45; cx = Math.min(vw - cw / 2, Math.max(cw / 2, cx)); cy = Math.min(vh - ch / 2, Math.max(ch / 2, cy));
  return [(cx - cw / 2) / vw, (cy - ch / 2) / vh, cw / vw, ch / vh];
}
function faCapture(crop) {
  if (!R) return; if (!R.face) { toast('Elige antes Bloque violeta, Iridiscente, Perfil o Torre, en Crecer'); return; }
  R.face.onDone = n => { toast(n > 1 ? 'Capturado: ' + n + ' fotogramas en bucle' : 'Capturado: foto fija'); $('fastatus').textContent = n > 1 ? 'Bucle de ' + (n / 20).toFixed(1) + ' s capturado. «En vivo» vuelve a la cámara.' : 'Foto fija capturada. «En vivo» vuelve a la cámara.'; };
  R.face.capture(crop, cur.faDur ?? 3, !!cur.faStill); $('fastatus').textContent = cur.faStill ? 'Capturando foto…' : 'Grabando ' + (cur.faDur ?? 3).toFixed(1) + ' s…';
}
async function faLoop() {
  const hud = $('fahud');
  while (faArmed) {
    if (cur.view !== 'face' || !hasSource) { await new Promise(r => setTimeout(r, 300)); continue; }
    let det = null; try { det = await detectFace(image || video); } catch (e) { toast('Detector de rostro: ' + e.message); faArmed = false; break; }
    const want = cur.faDist ?? 60, tol = cur.faTol ?? 12;
    if (det) { const d = faceDist(det), ok = Math.abs(d - want) <= tol;
      hud.textContent = 'ROSTRO · ' + Math.round(d) + ' CM' + (ok ? ' · QUIETO…' : d > want ? ' · ACÉRCATE' : ' · ALÉJATE'); hud.classList.add('on'); hud.classList.toggle('ok', ok);
      if (ok) { if (!faHoldT) faHoldT = performance.now(); if (performance.now() - faHoldT > 600) { faArmed = false; faHoldT = 0; faCapture(faceCrop(det)); hud.textContent = '¡CAPTURA!'; setTimeout(() => hud.classList.remove('on', 'ok'), 1400); break; } }
      else faHoldT = 0;
    } else { faHoldT = 0; hud.textContent = 'BUSCANDO ROSTRO…'; hud.classList.add('on'); hud.classList.remove('ok'); }
    await new Promise(r => setTimeout(r, 90));
  }
  markFace(); if (!faArmed && !hud.textContent.startsWith('¡')) hud.classList.remove('on', 'ok');
}
$('faauto').onclick = () => { faArmed = !faArmed; faHoldT = 0; markFace();
  if (faArmed) { if (cur.view !== 'face') { const i = all().findIndex(isFace); if (i >= 0) selectPreset(i); } $('fastatus').textContent = 'Cargando el detector y buscando un rostro a ' + (cur.faDist ?? 60) + ' cm…'; faLoop(); }
  else { $('fahud').classList.remove('on', 'ok'); $('fastatus').textContent = 'Detección parada.'; } };
$('fanow').onclick = async () => { let crop = null; try { const det = hasSource ? await detectFace(image || video) : null; if (det) crop = faceCrop(det); } catch {} faCapture(crop); };
$('falive').onclick = () => { faArmed = false; markFace(); R && R.face && R.face.goLive(); $('fahud').classList.remove('on', 'ok'); $('fastatus').textContent = 'En vivo: el relieve sigue a la imagen actual.'; };
$('faimg').onclick = () => $('faimgf').click(); $('favid').onclick = () => $('favidf').click();
async function faFromFile(f) {
  if (!f) return; if (cur.view !== 'face') { const i = all().findIndex(isFace); if (i >= 0) selectPreset(i); }
  await openFile(f); $('fastatus').textContent = 'Buscando el rostro en el archivo…';
  await new Promise(r => setTimeout(r, 500));
  let crop = null; try { const det = await detectFace(image || video); if (det) crop = faceCrop(det); } catch {}
  if (!crop) toast('No se encontró un rostro: uso la imagen entera');
  faCapture(crop);
}
$('faimgf').onchange = e => { cur.faStill = true; markFace(); faFromFile(e.target.files[0]); e.target.value = ''; };
$('favidf').onchange = e => { cur.faStill = false; markFace(); faFromFile(e.target.files[0]); e.target.value = ''; };
// ---------- pestaña Física ----------
for (const [m] of PH_MODES) buildKnobs('phk_' + m, PHYS_PARAMS.filter(p => p.m === m));
buildKnobs('phk_all', PHYS_PARAMS.filter(p => !p.m));
PH_MODES.forEach(([m, l]) => { const b = document.createElement('button'); b.textContent = l; b.dataset.m = m; b.onclick = () => { cur.view = 'phys'; cur.phMode = m; markPhys(); markView(); dirty(); }; $('phmodes').appendChild(b); });
function markPhys() {
  const m = cur.phMode || 'memb';
  [...$('phmodes').children].forEach(b => b.classList.toggle('on', cur.view === 'phys' && b.dataset.m === m));
  for (const [k] of PH_MODES) $('phk_' + k).style.display = k === m ? '' : 'none';
}
$('phshake').onclick = () => R && R.phys && R.phys.shake();
$('phreset').onclick = () => R && R.phys && R.phys.reset();
canvas.addEventListener('pointerdown', e => { if (cur.view !== 'phys' || !R || !R.phys) return; const r = canvas.getBoundingClientRect();
  R.phys.poke((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); });
// ---------- pestaña Mosaico LED ----------
buildKnobs('mzknobs', MOSAIC_PARAMS);
Object.keys(MZ_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  const sw = MZ_PALS[name].map(c => `<i style="display:inline-block;width:6px;height:12px;background:${c}"></i>`).join('');
  b.innerHTML = sw + ' ' + name; b.onclick = () => { cur.view = 'mosaic'; cur.mzPal = name; markMosaic(); markView(); dirty(); }; $('mzpals').appendChild(b); });
function markMosaic() {
  [...$('mzpals').children].forEach(b => b.classList.toggle('on', cur.view === 'mosaic' && (cur.mzPal || 'Original') === b.dataset.p));
  $('mzkick').classList.toggle('on', !!cur.mzKick);
}
$('mzshuffle').onclick = () => { if (R && R.mosaic) R.mosaic.shuffle(); };
$('mzkick').onclick = () => { cur.mzKick = !cur.mzKick; markMosaic(); dirty(); };
// ---------- pestaña Mundos ----------
buildKnobs('wknobs', WORLD_PARAMS);
let wItems = [], wBusy = false, wDrag = null;
const gin = new GameInput();
const syncWorld = () => { if (R) { R.worldItems = wItems; R.gameInput = gin; if (R.world) { R.world.items = wItems; R.world.onItemMove = it => saveItem(it).catch(() => {}); } } };
// detector propio para las fotos de Mundos: modelo de largo alcance (caras pequeñas en fotos de cuerpo entero) y más exigente,
// para no confundir caras de animales con caras de personas
let wfd = null;
async function fullFace(cv) {
  wfd ||= (async () => { await loadFD(); const fd = new window.FaceDetection({ locateFile: f => 'third_party/mediapipe-fd/' + f });
    fd.setOptions({ model: 'full', minDetectionConfidence: 0.6 }); const o = { fd, r: null }; fd.onResults(r => { o.r = r; }); if (fd.initialize) await fd.initialize(); return o; })().catch(e => { wfd = null; throw e; });
  const o = await wfd; o.r = null; await o.fd.send({ image: cv }); const d = o.r && o.r.detections && o.r.detections[0];
  if (!d) return null; const b = d.boundingBox; if (!(b.width > 0.02 && b.height > 0.02)) return null;
  // los perros de frente a veces pasan por cara: se confirma con la malla de cara humana (468 puntos) en un recorte de la cara
  try { const W = cv.width, H = cv.height, s = Math.max(b.width * W, b.height * H) * 2.2, c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(cv, b.xCenter * W - s / 2, b.yCenter * H - s / 2, s, s, 0, 0, 256, 256);
    const { faceMeshPoints } = await import('./head3d.js'), lm = await faceMeshPoints(c);
    if (!lm || lm.length < 400) return null;
    // proporciones humanas: ojos (33, 263) a la altura de arriba, boca (13) bastante por debajo de la nariz (1), barbilla (152) debajo
    const p = i => lm[i], eye = Math.hypot(p(33).x - p(263).x, p(33).y - p(263).y), face = Math.hypot(p(10).x - p(152).x, p(10).y - p(152).y);
    if (!(eye > 0.05 && face > eye * 1.4 && face < eye * 3.6 && p(13).y > p(1).y && p(152).y > p(13).y)) return null;
  } catch (e) { console.warn('Mundos: sin comprobación de malla', e); }
  return d;
}
setFaceDetector(fullFace);
loadItems().then(async it => { wItems = it; syncWorld(); renderWItems();
  // los invitados añadidos antes de medir la boca: se mide ahora una vez (para las caras de sorpresa, alegría y grito)
  for (const c of it) if (c.type === 'char' && c.sub === 'person' && c.head && !c.mouth) { try { c.mouth = await findMouth(c); saveItem(c).catch(() => {}); } catch {} }
});
function wStatus(s) { $('wstatus').textContent = s || ''; }
function wName(it) { const n = wItems.filter(i => i.type === it.type && i.sub === it.sub).length + 1; return it.type === 'part' ? 'Pieza ' + n : it.type === 'scene' ? 'Escena' : it.type === 'char' ? (it.sub === 'dog' ? 'Perro ' : 'Invitado ') + n : it.type === 'obj' ? 'Objeto ' + n : 'Paisaje'; }
async function addWorldItem(kind, cv, opt = {}) {
  if (wBusy) return null; wBusy = true; let hecho = null; wStatus('Procesando la foto… (la primera vez carga el recorte, unos segundos)');
  try {
    const it = kind === 'char' || kind === 'dog' ? await makeCharacter(cv, kind === 'dog' ? 'dog' : undefined) : kind === 'obj' || kind === 'part' ? await makeObject(cv) : kind === 'scene' ? { type: 'scene', image: canvasOf(cv, 1600), thumb: cv } : makeLandscape(cv);
    if (kind === 'part') { it.type = 'part'; it.slot = opt.slot || 'suelo'; it.size = 1; delete it.cat; }
    if (it.type === 'char' && cur.wWorld === 'create' && $('cconly').checked) it.cstyle = cur.wCStyle || '';
    it.id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); it.created = Date.now(); it.name = wName(it); it.seed = (Math.random() * 1e9) | 0;
    for (const one of ['land', 'scene']) if (it.type === one) { for (const o of wItems.filter(i => i.type === one)) deleteItem(o.id); wItems = wItems.filter(i => i.type !== one); }
    if (opt.persona && it.sub !== 'person') throw new Error('no encuentro una cara');
    if (opt.nombre) it.name = opt.nombre; wItems.push(it); hecho = it; syncWorld(); renderWItems(); saveItem(it).catch(e => console.warn(e));
    if (opt.quieto) { wBusy = false; return it; }
    if ((it.type === 'scene' || it.type === 'part') && !isCreate(cur)) { const i = all().findIndex(isCreate); if (i >= 0) selectPreset(i); }
    else if (!isWorld(cur)) { const i = all().findIndex(p => p.view === 'world'); if (i >= 0) selectPreset(i); }
    if (it.type === 'scene' || it.type === 'part') toast(it.type === 'scene' ? 'Escena convertida en pixel art' : 'Pieza recortada: arrástrala para colocarla');
    wStatus(it.type === 'char' ? (it.sub === 'dog' ? 'Entra como perro (o animal) completo, a cuatro patas. Si era una persona, toca «⇄ Persona».' : 'Cara detectada: ya pasea con su cuerpo estándar. Si era un perro, toca «⇄ Perro».') : it.type === 'obj' ? 'Objeto recortado. Elige qué es para que lo usen con lógica.' : 'Paisaje aplicado al mundo.');
  } catch (e) { console.error(e); wStatus('No se pudo procesar la foto: ' + (e.message || e)); }
  wBusy = false; return hecho;
}
// un personaje que salió como persona y es un perro (o al revés): se vuelve a recortar desde su foto
async function convertChar(it) {
  if (wBusy || !it.src) return; wBusy = true; wStatus('Rehaciendo «' + it.name + '»…');
  try { const nw = await makeCharacter(it.src, it.sub === 'dog' ? 'person' : 'dog');
    if (it.sub === 'dog' && nw.sub !== 'person') { wStatus('No encuentro una cara de persona en esa foto: se queda como perro.'); wBusy = false; return; }
    for (const k of ['head', 'sprite', 'colors', 'mouth', 'thumb']) delete it[k]; Object.assign(it, nw, { id: it.id, created: it.created, seed: it.seed });
    it.name = it.sub === 'dog' ? it.name.replace(/^Invitado/, 'Perro') : it.name.replace(/^Perro/, 'Invitado');
    if (R && R.world) { R.world.chars = R.world.chars.filter(c => c.item.id !== it.id); R.world.itemsKey = ''; }
    syncWorld(); renderWItems(); saveItem(it).catch(() => {}); wStatus(it.sub === 'dog' ? 'Ahora es un perro (entero, a cuatro patas).' : 'Ahora es una persona con cuerpo estándar.');
  } catch (e) { console.error(e); wStatus('No se pudo cambiar: ' + (e.message || e)); }
  wBusy = false;
}
function removeWorldItem(id) { wItems = wItems.filter(i => i.id !== id); deleteItem(id); syncWorld(); renderWItems(); renderCItems(); }
function renderWItems() {
  const box = $('witems'); box.innerHTML = '';
  for (const it of wItems) { if (it.type === 'scene' || it.type === 'part') continue;
    const d = document.createElement('div'); d.className = 'witem'; const th = document.createElement('canvas'); th.width = 40; th.height = 40; const tc = th.getContext('2d'); tc.imageSmoothingEnabled = false;
    const src = it.thumb || it.head || it.sprite || it.image; if (src) { const k = Math.min(40 / src.width, 40 / src.height); tc.drawImage(src, (40 - src.width * k) / 2, (40 - src.height * k) / 2, src.width * k, src.height * k); }
    const nm = document.createElement('span'); nm.textContent = it.name + (it.type === 'char' ? (it.sub === 'dog' ? ' · perro' : ' · persona') : '');
    d.append(th, nm);
    if (it.type === 'obj') { const sel = document.createElement('select'); for (const [k, l] of OBJ_CATS) { const o = document.createElement('option'); o.value = k; o.textContent = l; sel.appendChild(o); } sel.value = it.cat || 'sorpresa';
      sel.onchange = () => { it.cat = sel.value; syncWorld(); if (R && R.world) R.world.itemsKey = ''; saveItem(it).catch(() => {}); }; d.appendChild(sel); }
    if (it.type === 'char' && it.src) { const sw = document.createElement('button'); sw.className = 'wsw'; sw.textContent = it.sub === 'dog' ? '⇄ Persona' : '⇄ Perro'; sw.title = 'Cambiar entre persona y perro';
      sw.onclick = () => convertChar(it); d.appendChild(sw); }
    const x = document.createElement('button'); x.className = 'wx'; x.textContent = '✕'; x.title = 'Quitar'; x.onclick = () => removeWorldItem(it.id); d.appendChild(x);
    box.appendChild(d);
  }
  $('wempty').style.display = wItems.length ? 'none' : '';
  renderCItems();
}
for (const [btn, inp, kind] of [['waddchar', 'wfchar', 'char'], ['wadddog', 'wfdog', 'dog'], ['waddobj', 'wfobj', 'obj'], ['waddland', 'wfland', 'land']]) {
  $(btn).onclick = () => $(inp).click();
  $(inp).onchange = async e => { for (const f of [...e.target.files]) await addWorldItem(kind, await fileCanvas(f, kind === 'land' ? 2048 : 1280)); e.target.value = ''; };
}
for (const [btn, kind] of [['wcapchar', 'char'], ['wcapdog', 'dog'], ['wcapobj', 'obj'], ['wcapland', 'land']]) $(btn).onclick = () => {
  const el = image || video; if (!hasSource || !el || (!image && !video.videoWidth)) { toast('Abre la cámara (o un vídeo) para capturar desde ella'); return; }
  addWorldItem(kind, canvasOf(el, kind === 'land' ? 2048 : 1280)); };
// 🎲 otro diseño: semilla nueva → el mundo se vuelve a generar con otra composición (posiciones, formas, colores)
$('wseed').onclick = () => { if (cur.view !== 'world') return; cur.wSeed = 2 + Math.floor(Math.random() * 99990); syncParam('wSeed'); toast('Diseño nº ' + cur.wSeed); };
$('wseed1').onclick = () => { if (cur.view !== 'world') return; cur.wSeed = 1; syncParam('wSeed'); toast('Diseño original'); };
let tpad = null;
$('wpad').onclick = () => { tpad ||= mountTouchPad(document.body, gin); const on = !tpad.classList.contains('on'); tpad.classList.toggle('on', on); $('wpad').classList.toggle('on', on); store.set('wpad', on); };
function markWorld() {
  gin.enabled = isWorld(cur) && cur.wWorld === 'arcade'; syncWorld();
  if (tpad) tpad.style.display = gin.enabled ? '' : 'none';
  if (gin.enabled && store.get('wpad', false) && !tpad) $('wpad').click();
}
gin.onchange = () => { $('wgp').textContent = gin.label(); if (gin.padId) toast(gin.label()); };
setInterval(() => { if (isWorld(cur)) $('wgp').textContent = gin.label(); }, 1500);
// arrastrar personajes y objetos por el mundo
canvas.addEventListener('pointerdown', e => { if (!isWorld(cur) || !R || !R.world) return; const r = canvas.getBoundingClientRect();
  wDrag = R.world.dragStart((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) ? e.pointerId : null; });
canvas.addEventListener('pointermove', e => { if (wDrag !== e.pointerId || !R.world) return; const r = canvas.getBoundingClientRect(); R.world.dragMove((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (wDrag === e.pointerId) { R.world && R.world.dragEnd(); wDrag = null; } });
// el sol del horizonte retro de Cabina: se coge con el dedo y se arrastra (lo pidió el usuario)
let solDrag = null;
canvas.addEventListener('pointerdown', e => { if (cur.view !== 'cabi' || Math.round(cur.cbModo || 0) !== 3) return; const ret = R && R.cabi && R.cabi.retro; if (!ret) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height; if (!ret.solEn(x, y)) return; solDrag = { id: e.pointerId, dx: x - ret.sol.x, dy: y - ret.sol.y }; gs.traga = e.pointerId; });
canvas.addEventListener('pointermove', e => { if (!solDrag || solDrag.id !== e.pointerId) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - solDrag.dx, y = 1 - (e.clientY - r.top) / r.height - solDrag.dy; cur.cbSolX = Math.max(-1, Math.min(1, (x - .5) * 2)); cur.cbSolY = Math.max(-.2, Math.min(.5, y - .5 - Math.max(-.45, Math.min(.45, cur.cbHor ?? -.04)))); syncParam('cbSolX'); syncParam('cbSolY'); dirty(); });
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (solDrag && solDrag.id === e.pointerId) solDrag = null; });
// ---------- pestaña Create: escena desde una foto, estilo de píxel, piezas que se funden y estilo de los personajes ----------
const toCreate = () => { if (!isCreate(cur)) { const i = all().findIndex(isCreate); if (i >= 0) selectPreset(i); } };
buildKnobs('cknobs', CREATE_PARAMS.concat(WORLD_PARAMS.filter(p => ['wGrid', 'wCharScale', 'wLocals', 'wSpeed', 'wMusic', 'wAmb', 'wScan', 'wFaces'].includes(p.k))));
$('cscene').onclick = () => $('cfscene').click();
$('cfscene').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await addWorldItem('scene', await fileCanvas(f, 2048)); };
$('ccapscene').onclick = () => { const el = image || video; if (!hasSource || !el || (!image && !video.videoWidth)) { toast('Abre la cámara (o un vídeo) para capturar desde ella'); return; } addWorldItem('scene', canvasOf(el, 2048)); };
$('cscene0').onclick = () => { for (const o of wItems.filter(i => i.type === 'scene')) deleteItem(o.id); wItems = wItems.filter(i => i.type !== 'scene'); syncWorld(); renderCItems(); toCreate(); toast('Sala de ejemplo'); };
let cSlot = 'suelo';
for (const sl of ['techo', 'pared', 'suelo']) $('cpart-' + sl).onclick = () => { cSlot = sl; $('cfpart').click(); };
$('cfpart').onchange = async e => { for (const f of [...e.target.files]) await addWorldItem('part', await fileCanvas(f, 1280), { slot: cSlot }); e.target.value = ''; };
$('cchar').onclick = () => { toCreate(); $('wfchar').click(); };
$('ccapchar').onclick = () => { toCreate(); $('wcapchar').click(); };
CR_STYLES.forEach(([k, l]) => { const b = document.createElement('button'); b.dataset.v = k; b.textContent = l; b.onclick = () => { toCreate(); cur.wPix = k; markCreate(); dirty(); toast('Estilo ' + l); }; $('cstyles').appendChild(b); });
CH_STYLES.forEach(([k, l]) => { const b = document.createElement('button'); b.dataset.v = k; b.textContent = l;
  b.onclick = () => { toCreate();
    // «solo a los nuevos»: los que ya están se quedan con el estilo que tenían
    if ($('cconly').checked) { for (const it of wItems) if (it.type === 'char' && it.cstyle === undefined) { it.cstyle = cur.wCStyle || ''; saveItem(it).catch(() => {}); } }
    else { for (const it of wItems) if (it.type === 'char' && it.cstyle !== undefined) { delete it.cstyle; saveItem(it).catch(() => {}); } }
    cur.wCStyle = k; syncWorld(); markCreate(); renderCItems(); dirty(); toast('Personajes: ' + l + ($('cconly').checked ? ' (los nuevos)' : ' (todos)')); };
  $('ccstyles').appendChild(b); });
function markCreate() { if (!isCreate(cur)) return; [...$('cstyles').children].forEach(b => b.classList.toggle('on', b.dataset.v === (cur.wPix || '8bit')));
  [...$('ccstyles').children].forEach(b => b.classList.toggle('on', b.dataset.v === (cur.wCStyle || ''))); }
function itemThumb(it) { const th = document.createElement('canvas'); th.width = 40; th.height = 40; const tc = th.getContext('2d'); tc.imageSmoothingEnabled = false;
  const src = it.thumb || it.head || it.sprite || it.image; if (src) { const k = Math.min(40 / src.width, 40 / src.height); tc.drawImage(src, (40 - src.width * k) / 2, (40 - src.height * k) / 2, src.width * k, src.height * k); } return th; }
function mkSelect(opts, v, on) { const s = document.createElement('select'); for (const [k, l] of opts) { const o = document.createElement('option'); o.value = k; o.textContent = l; s.appendChild(o); } s.value = v; s.onchange = () => on(s.value); return s; }
function renderCItems() {
  const box = $('cparts'), cb = $('cchars'); if (!box) return; box.innerHTML = ''; cb.innerHTML = '';
  const sc = wItems.find(i => i.type === 'scene'); if (sc) { const d = document.createElement('div'); d.className = 'witem'; const nm = document.createElement('span'); nm.textContent = 'Escena (tu foto)';
    const x = document.createElement('button'); x.className = 'wx'; x.textContent = '✕'; x.onclick = () => removeWorldItem(sc.id); d.append(itemThumb(sc), nm, x); box.appendChild(d); }
  for (const it of wItems.filter(i => i.type === 'part')) { const d = document.createElement('div'); d.className = 'witem'; const nm = document.createElement('span'); nm.textContent = it.name;
    const upd = () => { syncWorld(); if (R && R.world) R.world.itemsKey = ''; saveItem(it).catch(() => {}); };
    const ss = mkSelect([['techo', 'Techo'], ['pared', 'Pared'], ['suelo', 'Suelo / mesa']], it.slot || 'suelo', v => { it.slot = v; delete it.pos; upd(); });
    const mn = document.createElement('button'); mn.textContent = '−'; mn.onclick = () => { it.size = Math.max(0.3, +((it.size || 1) / 1.2).toFixed(2)); upd(); };
    const pl = document.createElement('button'); pl.textContent = '＋'; pl.onclick = () => { it.size = Math.min(4, +((it.size || 1) * 1.2).toFixed(2)); upd(); };
    const x = document.createElement('button'); x.className = 'wx'; x.textContent = '✕'; x.onclick = () => removeWorldItem(it.id); d.append(itemThumb(it), nm, ss, mn, pl, x); box.appendChild(d); }
  for (const it of wItems.filter(i => i.type === 'char' && i.sub === 'person')) { const d = document.createElement('div'); d.className = 'witem'; const nm = document.createElement('span'); nm.textContent = it.name;
    const ss = mkSelect([['*', 'Como todos'], ...CH_STYLES], it.cstyle === undefined ? '*' : it.cstyle, v => { if (v === '*') delete it.cstyle; else it.cstyle = v; syncWorld(); saveItem(it).catch(() => {}); });
    d.append(itemThumb(it), nm, ss); cb.appendChild(d); }
}
// ---------- pestaña Circuito ----------
buildKnobs('crknobs', CIRC_PARAMS);
// ---------- pestaña Sintetizador: mezclador de 4 esquinas, mutar/nuevo, paletas y faders con música ----------
const toSynth = () => { if (cur.view !== 'synth') { const i = all().findIndex(isSynth); if (i >= 0) selectPreset(i); } };
const syRows = {}, SYCOL = ['syC1', 'syC2', 'syC3', 'syC4', 'syBg'];
const syFmt = (p, v) => p.step ? String(Math.round(v)) : p.max - p.min >= 20 ? (+v).toFixed(0) : (+v).toFixed(2);
function syncRow(k) { const o = syRows[k]; if (!o) return; o.draw();
  const m = (cur.syMod || {})[k]; o.mb.textContent = m ? '♪' + SY_SRC[m[0]][0] : '♪'; o.mb.classList.toggle('on', !!m); o.amt.hidden = !m; if (m) o.adraw(); }
(function buildSynth() {
  const box = $('syfaders'); let g = null, wrap; const DEF_OPEN = ['Forma', 'Líneas', 'Moiré'];
  for (const p of SYN_PARAMS) {
    if (p.g !== g) { g = p.g; const sc = mkSec(g, 'syfaders/' + g, DEF_OPEN.includes(g)); box.appendChild(sc.s); wrap = sc.b; }
    const sl = mkSlider({ label: p.l, min: p.min, max: p.max, step: p.step || 0, def: p.d, get: () => cur[p.k] ?? p.d, set: v => { toSynth(); cur[p.k] = v; dirty(); }, fmt: v => syFmt(p, v) });
    sl.el.classList.add('sym');
    const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'mb'; mb.setAttribute('aria-label', 'Música para ' + p.l);
    mb.onclick = () => { toSynth(); const M = cur.syMod = { ...(cur.syMod || {}) }, m = M[p.k] || [0, 0.4], n = (m[0] + 1) % SY_SRC.length;
      if (n === 0) delete M[p.k]; else M[p.k] = [n, m[1] || 0.4]; syncRow(p.k); dirty(); toast(p.l + ': ' + SY_SRC[n][1]); };
    sl.el.appendChild(mb);
    const am = mkSlider({ label: '♪ cantidad', min: -1, max: 1, step: 0, def: 0.4, get: () => ((cur.syMod || {})[p.k] || [0, 0])[1],
      set: v => { const M = cur.syMod = { ...(cur.syMod || {}) }; if (!M[p.k]) return; M[p.k] = [M[p.k][0], v]; dirty(); }, fmt: v => Math.round(v * 100) + '%' });
    am.el.classList.add('syamt'); am.el.setAttribute('aria-label', 'Cantidad de música para ' + p.l);
    wrap.append(sl.el, am.el); syRows[p.k] = { draw: sl.draw, mb, amt: am.el, adraw: am.draw };
  }
  Object.entries(SY_PALS).forEach(([name, c]) => { const b = document.createElement('button'); b.dataset.p = name;
    b.innerHTML = c.slice(0, 4).map(x => `<i style="display:inline-block;width:7px;height:12px;background:${x}"></i>`).join('') + ' ' + name;
    b.onclick = () => { toSynth(); cur.syPal = name; SYCOL.forEach((k, i) => cur[k] = c[i]); markSynth(); dirty(); }; $('sypals').appendChild(b); });
  document.querySelectorAll('.sycols input').forEach(i => i.oninput = () => { toSynth(); cur[i.dataset.k] = i.value; cur.syPal = ''; markSynth(); dirty(); });
})();
// mezclador: cada esquina guarda un juego completo de mandos; el punto los mezcla (bilineal; colores en RGB)
const snapSy = p => { const o = { name: p.name, syMod: clone(p.syMod || {}) }; for (const q of SYN_PARAMS) o[q.k] = p[q.k] ?? q.d; for (const k of SYCOL) o[k] = p[k] || '#000000'; return o; };
let syCorners = store.get('syCorners', null), syPad = { x: 0.5, y: 0.5 };
if (!syCorners || syCorners.length !== 4) syCorners = FACTORY.filter(isSynth).slice(0, 4).map(snapSy);
const hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, xh = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
function padMix() { const { x, y } = syPad, w = [(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y], top = w.indexOf(Math.max(...w));
  for (const q of SYN_PARAMS) cur[q.k] = q.step ? syCorners[top][q.k] : w.reduce((s, wi, i) => s + wi * syCorners[i][q.k], 0);
  for (const k of SYCOL) cur[k] = xh([0, 1, 2].map(c => w.reduce((s, wi, i) => s + wi * hx(syCorners[i][k])[c], 0)));
  cur.syMod = clone(syCorners[top].syMod); cur.syPal = ''; markSynth(); dirty(); }
function drawPad() { const c = $('sypad'), r = c.getBoundingClientRect(); if (!r.width) return; const d = devicePixelRatio || 1, W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (c.width !== W) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.clearRect(0, 0, W, H);
  const pos = [[0, 0], [1, 0], [0, 1], [1, 1]];
  syCorners.forEach((k, i) => { const g = x.createRadialGradient(pos[i][0] * W, pos[i][1] * H, 0, pos[i][0] * W, pos[i][1] * H, W * 0.75);
    const cs = [k.syC1, k.syC2, k.syC3, k.syC4]; g.addColorStop(0, cs[1] + 'aa'); g.addColorStop(0.5, cs[2] + '33'); g.addColorStop(1, cs[3] + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
  x.strokeStyle = 'rgba(0,240,255,.25)'; x.lineWidth = d; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * W / 8, 0); x.lineTo(i * W / 8, H); x.moveTo(0, i * H / 8); x.lineTo(W, i * H / 8); x.stroke(); }
  const px = syPad.x * W, py = syPad.y * H; x.strokeStyle = '#00f0ff'; x.lineWidth = 2 * d; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.moveTo(0, py); x.lineTo(W, py); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 9 * d, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(px, py, 4 * d, 0, 7); x.fill();
  document.querySelectorAll('.sycor').forEach(b => b.textContent = 'ABCD'[+b.dataset.c] + ' · ' + syCorners[+b.dataset.c].name.replace(/^Sinte · /, '')); }
{ const c = $('sypad'); let on = false; const mv = e => { const r = c.getBoundingClientRect(); syPad = { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; padMix(); };
  c.addEventListener('pointerdown', e => { on = true; c.setPointerCapture(e.pointerId); toSynth(); mv(e); e.stopPropagation(); });
  c.addEventListener('pointermove', e => { if (on) { mv(e); e.stopPropagation(); } }); c.addEventListener('pointerup', () => on = false); c.addEventListener('pointercancel', () => on = false); }
document.querySelectorAll('.sycor').forEach(b => { let tm = 0, long = false; const i = +b.dataset.c;
  b.addEventListener('pointerdown', () => { long = false; tm = setTimeout(() => { long = true; syCorners[i] = snapSy(cur); syCorners[i].name = cur.dirty || !isSynth(cur) ? 'Mezcla ' + 'ABCD'[i] : cur.name; store.set('syCorners', syCorners); drawPad(); toast('Esquina ' + 'ABCD'[i] + ': guardado lo que se ve'); }, 600); });
  b.addEventListener('pointerup', () => clearTimeout(tm)); b.addEventListener('pointerleave', () => clearTimeout(tm));
  b.onclick = () => { if (long) return; toSynth(); syPad = { x: i % 2, y: i >> 1 }; padMix(); }; });
// mutar: todos los mandos se mueven un poco; nuevo: un patrón al azar con proporciones que suelen funcionar
const rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
$('symut').onclick = () => { toSynth(); const m = +$('symutamt').value;
  for (const q of SYN_PARAMS) { if (q.step) { if (Math.random() < m * 0.25) cur[q.k] = Math.round(rr(q.min, q.max + 0.99)); continue; }
    const v = (cur[q.k] ?? q.d) + (Math.random() * 2 - 1) * (q.max - q.min) * m * 0.5; cur[q.k] = Math.max(q.min, Math.min(q.max, v)); }
  markSynth(); dirty(); toast('Mutado'); };
$('syrnd').onclick = () => { toSynth(); const P0 = Object.fromEntries(SYN_PARAMS.map(q => [q.k, q.d])), c = pick(Object.entries(SY_PALS));
  Object.assign(cur, P0, { syPal: c[0], syC1: c[1][0], syC2: c[1][1], syC3: c[1][2], syC4: c[1][3], syBg: c[1][4],
    syLines: pick([0, rr(25, 60), rr(80, 160), rr(160, 280)]), syLAng: pick([0, 0, 90, 45, -30, rr(-90, 90)]), syLDepth: rr(1, 18), syLSharp: rr(0.5, 1), syLCurve: Math.random() < 0.25 ? rr(-2, 2) : 0,
    syMo: Math.random() < 0.5 ? 0 : rr(0.3, 1), syMoAng: pick([rr(2, 9), rr(85, 90), rr(-9, -2)]), syMoDf: rr(-0.1, 0.1),
    syAx: rr(0, 1), syFx: rr(0.15, 3), syAy: rr(0, 1), syFy: rr(0.15, 3), syAr: Math.random() < 0.4 ? rr(0.3, 1) : 0, syFr: rr(0.3, 2), syAn: Math.random() < 0.5 ? 0 : rr(0.4, 1.4), syNs: rr(0.6, 3),
    sySkew: Math.random() < 0.3 ? rr(-1.5, 1.5) : 0, syFold: Math.random() < 0.5 ? 0 : rr(0.5, 3),
    syKey: Math.random() < 0.45 ? -1.5 : rr(-0.3, 0.6), syKeySoft: rr(0.02, 0.35), syOut: rr(0, 0.6), syOutL: rr(0, 1), syEdge: Math.random() < 0.5 ? 0 : rr(0.4, 1.4),
    syMirX: Math.random() < 0.25 ? 1 : 0, syMirY: Math.random() < 0.2 ? 1 : 0, syKal: Math.random() < 0.15 ? Math.round(rr(3, 8)) : 0, syWarp: Math.random() < 0.3 ? rr(0.2, 1) : 0,
    syFb: Math.random() < 0.4 ? rr(0.3, 0.85) : 0, syFbMode: Math.round(rr(0, 2)), syColS: rr(0.3, 2), syColL: rr(0, 0.4), syFringe: rr(0.2, 1.2), sySpeed: rr(0.15, 0.45), syGamma: rr(1, 1.6),
    syMod: { syLDepth: [1, 0.12] } });
  markSynth(); dirty(); toast('Patrón nuevo'); };
$('sysave').onclick = () => $('psave').click();
addEventListener('resize', () => { try { drawPad(); } catch {} });
function markSynth() { if (!syRows.syZoom) return; for (const k in syRows) syncRow(k);
  document.querySelectorAll('.sycols input').forEach(i => i.value = cur[i.dataset.k] || '#000000');
  [...$('sypals').children].forEach(b => b.classList.toggle('on', cur.syPal === b.dataset.p)); drawPad(); }
// ---------- pestaña Espectro ----------
buildKnobs('sxknobs', SPECTRO_PARAMS);
// ---------- Partículas 3D (Visuales 2) ----------
const P3_MODES = ['Flujo', 'Lorenz', 'Aizawa', 'Thomas', 'Halvorsen', 'Galaxia', 'Formas', 'Fuegos', 'Túnel', 'Cuerpo'], P3_RENDERS = ['Puntos', 'Estelas', 'Cubos', 'Esferas'],
  P3_SHAPES = ['Esfera', 'Toro', 'Cubo', 'Hélice', 'Anillos'], P3_CBY = ['Velocidad', 'Vida', 'Altura', 'Azar'];
const p3T = { on: false, x: 0.5, y: 0.5 };   // el dedo sobre la imagen (atrae o repele)
buildKnobs('p3knobs', P3D_PARAMS);
function p3Btns(id, list, key) { list.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = i; b.onclick = () => { cur[key] = i; markP3D(); dirty(); }; $(id).appendChild(b); }); }
p3Btns('p3engines', P3_ENGINES.map(e => e.label), 'p3Engine'); p3Btns('p3modes', P3_MODES, 'p3Mode'); p3Btns('p3renders', P3_RENDERS, 'p3Render'); p3Btns('p3shapes', P3_SHAPES, 'p3Shape'); p3Btns('p3cby', P3_CBY, 'p3ColorBy');
Object.entries(PALETTES).forEach(([name, cols]) => { const b = document.createElement('button'); b.dataset.p = name;
  b.innerHTML = cols.map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('') + ' ' + name;
  b.onclick = () => { cur.palette = [...cols]; markP3D(); try { markPal(); } catch {} dirty(); }; $('p3pals').appendChild(b); });
$('p3auto').onchange = () => { cur.p3Auto = $('p3auto').checked; dirty(); };
$('p3mkick').onchange = () => { cur.p3MorphKick = $('p3mkick').checked; dirty(); };
$('p3reset').onclick = () => { if (R && R.p3d && typeof R.p3d === 'object') { R.p3d.modeNow = -1; toast('Partículas reiniciadas'); } };
function p3Status() { const st = R && R.p3d, want = P3_ENGINES[Math.round(cur.p3Engine || 0)] || P3_ENGINES[0], fail = Renderer.p3Fail[want.id];
  $('p3status').textContent = (fail ? want.label + ' no arranca en este aparato (' + fail + '): se usa three.js. ' : '') + (st === 'error' ? 'No se pudo arrancar el motor 3D: ' + ((R.p3dErr && R.p3dErr.message) || '') :
  st && typeof st === 'object' ? 'Motor: ' + (st.engineLabel || 'three.js') + ' sobre ' + (st.gpu ? 'WebGPU' : 'WebGL2') + (st.readback ? ' (imagen leída de la GPU)' : '') + ' · ' + Math.round(st.N / 1024) + ' mil partículas' : 'Cargando ' + (fail ? 'three.js' : want.label) + '…'); }
function markP3D() { if (!isP3D(cur)) return;
  for (const [id, k] of [['p3engines', 'p3Engine'], ['p3modes', 'p3Mode'], ['p3renders', 'p3Render'], ['p3shapes', 'p3Shape'], ['p3cby', 'p3ColorBy']]) [...$(id).children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur[k] || 0)));
  [...$('p3pals').children].forEach(b => b.classList.toggle('on', JSON.stringify(PALETTES[b.dataset.p]) === JSON.stringify(cur.palette)));
  $('p3auto').checked = !!cur.p3Auto; $('p3mkick').checked = !!cur.p3MorphKick;
  const eng = (P3_ENGINES[Math.round(cur.p3Engine || 0)] || P3_ENGINES[0]).id; $('p3knobs').querySelectorAll('[data-eng]').forEach(s => { s.hidden = s.dataset.eng !== eng; });   // solo el acabado del motor elegido
  const forms = Math.round(cur.p3Mode || 0) === 6; for (const el of [$('p3shapes').closest('.dd') || $('p3shapes'), $('p3auto').closest('label'), $('p3mkick').closest('label')]) if (el) el.hidden = !forms;
  p3Status(); }
setInterval(() => { if (isP3D(cur) && !$('sheet').classList.contains('closed')) p3Status(); }, 1500);
// ---------- Vector 3D: modelo o foto recortada, tipo de partícula, aspecto y paleta ----------
buildKnobs('v3knobs', V3_PARAMS);
{ const mk = (id, list, set) => list.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = v; b.onclick = () => { set(v); markV3(); dirty(); }; $(id).appendChild(b); });
  mk('v3srcs', V3_SRCS, v => { cur.v3Src = v; if (v === 'foto' && !V3.photo) $('v3foto').click(); if (v === 'glb' && !V3.glb) $('v3glb').click(); });
  mk('v3styles', V3_STYLES.map((n, i) => [i, n]), v => { cur.v3Style = +v; if (+v === 2 && (cur.v3Body ?? 0) < 0.3) cur.v3Body = 0.95; if (+v !== 2 && cur.v3Body > 0.5) cur.v3Body = 0.1; refreshUI(); });
  mk('v3looks', V3_LOOKS.map(([n], i) => [i, n]), v => { Object.assign(cur, clone(V3_LOOKS[v][1]), { v3Look: +v }); refreshUI(); });
  mk('v3dirs', V3_DIRS.map((n, i) => [i, n]), v => { cur.v3Dir = +v; });
  V3_PAL_NAMES.forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = n; b.innerHTML = V3_PALS[n].map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('') + ' ' + n; b.onclick = () => { cur.v3Pal = n; cur.palette = V3_PALS[n].slice(0, 5); markV3(); dirty(); }; $('v3pals').appendChild(b); }); }
V3.depthFn = cv => dioDepth(cv); V3.onStatus = t => { $('v3status').textContent = t; };
async function v3Photo(src, save) { if (!isV3(cur)) { const i = all().findIndex(isV3); if (i >= 0) selectPreset(i); } cur.v3Src = 'foto'; markV3(); toast('Recortando el sujeto…'); await ready; await v3SetPhoto(src); if (V3.photo) { if (save) kv.set('v3_photo', save); toast('Listo: el sujeto ya es un modelo 3D'); } markV3(); dirty(); }
$('v3foto').onclick = () => { $('v3fotof').value = ''; $('v3fotof').click(); }; $('v3fotof').onchange = e => { const f = e.target.files[0]; if (f) v3Photo(f, f); };
$('v3cam').onclick = () => { const el = hasSource ? (image || video) : null, w = el && (el.videoWidth || el.naturalWidth), h = el && (el.videoHeight || el.naturalHeight); if (!w) { toast('Abre antes la cámara, un vídeo o una foto'); return; }
  const c = document.createElement('canvas'), k = Math.min(1, 1280 / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); c.toBlob(b => v3Photo(b, b), 'image/jpeg', 0.92); };
async function v3Model(f, save) { try { const g = await v3SetGLB(f); cur.v3Src = 'glb'; $('v3status').textContent = `Modelo cargado: ${Math.round(g.tris).toLocaleString('es')} triángulos.`; if (save) kv.set('v3_glb', f); markV3(); dirty(); } catch (e) { $('v3status').textContent = e.message || String(e); toast(e.message || 'No se pudo abrir el modelo'); } }
$('v3glb').onclick = () => { $('v3glbf').value = ''; $('v3glbf').click(); }; $('v3glbf').onchange = e => { const f = e.target.files[0]; if (f) v3Model(f, true); };
$('v3full').onchange = () => { cur.v3Full = $('v3full').checked; dirty(); };
function markV3() { if (!isV3(cur)) return; const on = (id, v) => [...$(id).children].forEach(b => b.classList.toggle('on', String(b.dataset.v) === String(v)));
  on('v3srcs', cur.v3Src || 'auto'); on('v3styles', Math.round(cur.v3Style || 0)); on('v3dirs', Math.round(cur.v3Dir || 0)); on('v3looks', cur.v3Look ?? -1); [...$('v3pals').children].forEach(b => b.classList.toggle('on', b.dataset.p === (cur.v3Pal || 'Neón')));
  $('v3full').checked = !!cur.v3Full; const lam = Math.round(cur.v3Style || 0) === 0; for (const id of ['v3looks', 'v3dirs']) { const el = $(id).closest('.dd') || $(id); el.hidden = !lam; }
  $('v3knobs').querySelectorAll('[data-st]').forEach(e => { e.hidden = !e.dataset.st.split(' ').includes(String(Math.round(cur.v3Style || 0))); }); }
// al abrir la app: recupera la última foto recortada y el último modelo
let v3Boot = false; async function v3Restore() { if (v3Boot) return; v3Boot = true; const f = await kv.get('v3_photo'), g = await kv.get('v3_glb'); if (g && !V3.glb) v3SetGLB(g).catch(() => {}); if (f && !V3.photo && cur.v3Src === 'foto') { await ready; v3SetPhoto(f); } }
// ---------- Filamentos: materia, forma y paleta ----------
buildKnobs('filknobs', FL_PARAMS); buildKnobs('ttknobs', TT_PARAMS);
{ const mk = (id, list, set) => list.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = i; b.onclick = () => { set(i); markFil(); dirty(); }; $(id).appendChild(b); });
  mk('filkinds', FL_KINDS.map(k => k[0]), i => { cur.flKind = i; }); mk('filviews', FL_VIEWS, i => { cur.flView = i; });
  FL_PALS.forEach(n => { const b = document.createElement('button'), c = V3_PALS[n] || ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f']; b.type = 'button'; b.dataset.p = n; b.innerHTML = c.map(x => `<i style="display:inline-block;width:7px;height:12px;background:${x}"></i>`).join('') + ' ' + n; b.onclick = () => { cur.flPal = n; markFil(); dirty(); }; $('filpals').appendChild(b); }); }
$('filnew').onclick = () => { if (isTec(cur)) { if (R && R.techo) R.techo.reset(); } else if (R && R.fil) R.fil.reset(); };
$('filcam').onclick = () => { cur.flCam = cur.flCam > 0.05 ? 0 : 0.8; drawKnob('flCam'); markFil(); dirty(); if (cur.flCam && !hasSource) toast('Abre la cámara, un vídeo o una foto para que los hilos crezcan encima'); };
function markFil() { if (!isFil(cur)) return; for (const [id, k] of [['filkinds', 'flKind'], ['filviews', 'flView']]) [...$(id).children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur[k] || 0))); [...$('filpals').children].forEach(b => b.classList.toggle('on', b.dataset.p === (cur.flPal || 'Arcoíris'))); $('filcam').classList.toggle('on', cur.flCam > 0.05); }
// ---------- Partículas3: sistema, paleta y solo los mandos que actúan en él ----------
buildKnobs('q3knobs', Q3_PARAMS);
Q3_SYS.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = i; b.onclick = () => { cur.q3Sys = i; markQ3(); markOpb(); dirty(); }; $('q3syss').appendChild(b); });
Object.entries(Q3_PALS).forEach(([n, c]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = n; b.innerHTML = (c || Q3_SYSPAL[0]).map(x => `<i style="display:inline-block;width:7px;height:12px;background:${x}"></i>`).join('') + ' ' + n; b.onclick = () => { cur.q3Pal = n; markQ3(); markOpb(); dirty(); }; $('q3pals').appendChild(b); });
// botones para un mando de opciones (se mantienen al día solos con el preset abierto)
// colores de cada paleta: el desplegable de colores enseña una línea de cuadraditos por opción
const MUES = { iopals: IO_MUES, dlpals: Object.values(DL_MUES), repals: RE_MUES, cbpals: CB_MUES, cbrpals: RC_MUES, copals: CO_MUES, cupals: CU_MUES, ppcols: PP_NOM.map((_, i) => muestra(i)), mtcols: MT_COL, anpals: Object.values(AN_PALS), iapals: Object.values(AN_PALS), tzpals: Object.values(TZ_PALS), eupals: Object.values(EU_PALS).map(c => c || ['#5a3826', '#8a5a3c', '#c98f6b', '#e8c9a8', '#f3e3d0']), appals: AP_MUES, p2pals: P2_PALS.map(p => p.slice(1, 9)),
  nvpals: [['#19c04a', '#ff2f9a', '#3a4cff', '#ffb43c', '#f4f4f4', '#21d0e0'], ['#3a4cff', '#ffb43c', '#19c04a', '#21d0e0', '#f4f4f4', '#ff2f9a'], ['#ff5a2a', '#3ad8c0', '#e02a6a', '#8a4cff', '#f4f4f4', '#d0d020'], ['#e62fb0', '#00d065', '#ffd000', '#2a6cff', '#f4f4f4', '#ff4a2a'], ['#1c1c1c', '#5a5a5a', '#9a9a9a', '#ffffff'], ['#3a0a02', '#b83608', '#ff7a1a', '#ffdb8c'], ['#04143c', '#1450e0', '#58b0ff', '#d8ffff'], ['#300010', '#ff0d59', '#9a80a0', '#5affd8']] };
const OPB = []; function opBtns(id, key, opts) { opts.forEach((n, i) => { const b = document.createElement('button'), mu = MUES[id]?.[i]; b.type = 'button'; if (mu) { b.dataset.p = n; b.innerHTML = mu.map(x => `<i style="background:${x}"></i>`).join('') + ' ' + n; } else b.textContent = n; b.dataset.v = i; b.onclick = () => { cur[key] = i; if (key === 'cbPal') cur.cbA = cur.cbB = ''; if (key === 'cbRPal') for (const c of RC_K) cur['cbc' + c] = ''; markOpb(); try { syncParam(key); syncKnobs(); } catch {} dirty(); }; $(id).appendChild(b); }); OPB.push([id, key]); }
// botones de sí o no de cualquier mando 0-1: data-alterna="clave"
document.querySelectorAll('[data-alterna]').forEach(b => b.onclick = () => { const k = b.dataset.alterna; cur[k] = (cur[k] ?? ALLP[k].d) > 0.5 ? 0 : 1; markOpb(); try { syncParam(k); syncKnobs(); } catch {} dirty(); });
function markAlt() { document.querySelectorAll('[data-alterna]').forEach(b => { const on = (cur[b.dataset.alterna] ?? ALLP[b.dataset.alterna]?.d) > 0.5; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = b.dataset.t + (on ? ': sí' : ': no'); }); }
// Cabina: sus dos colores, uno a uno. Al elegir una paleta mandan otra vez los suyos
function cbCol() { const q = CB_MUES[Math.round(cur.cbPal || 0)] || CB_MUES[0]; $('cbcolA').value = cur.cbA || q[0]; $('cbcolB').value = cur.cbB || q[1]; const r = Object.values(RC_PALS)[Math.round(cur.cbRPal || 0)] || Object.values(RC_PALS)[0]; RC_K.forEach((c, i) => { const e = $('cbc' + c); if (e) e.value = cur['cbc' + c] || r[i]; }); }
// los diez colores del horizonte retro, uno a uno
for (const c of RC_K) { const d = document.createElement('div'); d.className = 'row'; d.innerHTML = `<label for="cbc${c}">${RC_NOM[c]}</label><span></span><input type="color" id="cbc${c}">`; $('cbrcols').append(d); $('cbc' + c).oninput = e => { cur['cbc' + c] = e.target.value; dirty(); }; }
for (const [i, k] of [['cbcolA', 'cbA'], ['cbcolB', 'cbB']]) $(i).oninput = e => { cur[k] = e.target.value; dirty(); };
function markOpb() { markAlt(); cbCol(); for (const [id, k] of OPB) [...$(id).children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur[k] || 0))); }
function markQ3() { if (!isQ3(cur)) return; const s = Math.round(cur.q3Sys || 0); $('q3pals').firstChild.querySelectorAll('i').forEach((e, i) => { e.style.background = Q3_SYSPAL[s][i]; }); [...$('q3pals').children].forEach(b => b.classList.remove('on')); [...$('q3syss').children].forEach(b => b.classList.toggle('on', +b.dataset.v === s)); [...$('q3pals').children].forEach(b => b.classList.toggle('on', b.dataset.p === (cur.q3Pal || 'Original'))); $('q3knobs').querySelectorAll('[data-sys]').forEach(e => { e.hidden = !e.dataset.sys.split(' ').includes(String(s)); }); $('q3status').textContent = R && R.part3 && R.part3.status || ''; }
setInterval(() => { if (isQ3(cur) && !$('sheet').classList.contains('closed')) $('q3status').textContent = R && R.part3 && R.part3.status || ''; }, 1000);
setInterval(() => { const e = $('custatus'); if (e && isCu(cur)) { const c = R && R.cuer, m = c && c.mar, d = m && m.det; e.textContent = !c ? '' : c.estado || (Math.round(cur.cuQuien || 0) === 1 || Math.round(cur.cuEstilo || 0) === 7 ? c.info || '' : '') || (c.info && m && m.hay > 0.5 ? c.info : '') || (d && d.state === 'loading' ? 'Preparando la cámara… ' + Math.round((d.prog || 0) * 100) + ' %' : d && d.state === 'error' ? (d.poseModel === 'pose_landmarker_lite.task' && (d.tries || 0) > 1 ? 'La detección no arranca' : 'Preparando la cámara…') : m && m.hay > 0.5 || Math.round(cur.cuQuien || 0) === 1 ? '' : 'Ponte delante de la cámara'); } }, 700);
// ---------- Cara · Coche en llamas: el vídeo se elige una vez ----------
const isRide = p => p.view === 'head' && p.hdFx === 'coche';
buildKnobs('rdknobs', RIDE_PARAMS);
$('rdpick').onclick = () => $('rdfile').click();
$('rdfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('rdstatus').textContent = 'Abriendo el vídeo…'; try { await ride.set(f); toast(ride.msg); } catch (x) { ride.msg = 'No se pudo abrir: ' + x.message; toast(ride.msg); } markRide(); };
function markRide() { const on = isRide(cur); $('rdbox').hidden = !on; if (!on) return; $('rdstatus').textContent = ride.msg; $('rdpick').textContent = ride.el ? 'Cambiar el vídeo' : 'Elegir el vídeo del coche'; $('rdpick').classList.toggle('primary', !ride.el); }
// al entrar sin vídeo se abre el selector solo (si el navegador lo permite) y, si no, se avisa
async function rideEnter() { if (!isRide(cur)) return; await ride.init(); for (let i = 0; i < 40 && ride.state === 'busca'; i++) await new Promise(r => setTimeout(r, 50)); markRide(); if (ride.el || !isRide(cur)) return; toast('Elige el vídeo del coche: solo hace falta una vez'); try { $('rdfile').click(); } catch {} }
// ---------- el panel solo enseña lo que actúa en este preset ----------
// Recorre los deslizadores del panel del efecto: fuera los que no cambian nada (activos.js) y los grupos que se quedan vacíos.
const pfxHere = () => isWorld(cur) && !isCreate(cur) || isDio(cur);   // Pixel FX y su galería: solo en Mundos y en Lugares (paisajes)
const OPC = { cbpals: () => Math.round(cur.cbModo || 0) !== 3, cbtrs: () => Math.round(cur.cbModo || 0) !== 3, cbcolA: () => Math.round(cur.cbModo || 0) !== 3, cbcolB: () => Math.round(cur.cbModo || 0) !== 3, cbformas: () => activa('cbForma', cur), cbtipos: () => activa('cbTipo', cur), cbsoles: () => activa('cbSol', cur), cbhexs: () => activa('cbHex', cur), cbfiltros: () => activa('cbFiltro', cur), cbrpals: () => activa('cbRPal', cur), cusemb: () => Math.round(cur.cuEstilo || 0) !== 7, dlpintb: () => activa('dlPint', cur), cucabs: () => activa('cuCab', cur), cuformas: () => activa('cuForma', cur), cusuelos: () => activa('cuSuelo', cur), cuencs: () => activa('cuEnc', cur), cubailes: () => activa('cuBaile', cur), cuborras: () => activa('cuBorra', cur), cuhilos: () => activa('cuHilo', cur), cumanoss: () => activa('cuManos', cur), cucaras: () => activa('cuCara', cur), cumodelos: () => activa('cuModelo', cur), cucns: () => Math.round(cur.cuEstilo || 0) < 5, dlpals: () => activa('dlPal', cur), dldens: () => (cur.dlEsc || 0) < 8, dldenb: () => (cur.dlEsc || 0) < 8 && (cur.dlDen || 0) > 0, dlgras: () => activa('dlGra', cur), dlplas: () => activa('dlPla', cur), dlmats: () => activa('dlMat', cur), dlcns: () => ![10, 12, 14].includes(Math.round(cur.dlEsc || 0)), hdcns: () => cur.view === 'head' && !isRide(cur), hddens: () => activa('dlDen', cur), hddenb: () => activa('dlDenV', cur), dlfotob: () => activa('dlFoto', cur), dlyob: () => (cur.dlEsc || 0) > 0 && cur.dlEsc < 8, reformas: () => (cur.reMorph ?? 1) < 0.5, ppsents: () => Math.round(cur.ppSrc || 0) === 1, p2cortes: () => Math.round(cur.p2Modo || 0) === 3, p2mallas: () => Math.round(cur.p2Modo || 0) === 4, p2azares: () => Math.round(cur.p2Modo || 0) === 4, iatejs: () => cur.iaTipo === 'viva',   // botones, textos y colores que dependen del modo
  hdmodes: () => !cur.hdFx, hdpals: () => !cur.hdFx && (cur.hdMode || 'foto') !== 'foto', fxstr: () => !!cur.hdFx && fxHasText(cur.hdFx),
  blends: () => cur.view === 'cloud', vapulse: () => ['ribbons', 'field'].includes(cur.vmode || 'field'), vpulse: () => ['ribbons', 'field'].includes(cur.vmode || 'field'), vseed: () => cur.vmode !== 'ribbons', vaseed: () => cur.vmode !== 'ribbons',
  baxes: () => (cur.bmode || 'slit') === 'slit', bonly: () => (cur.bmode || 'slit') === 'slit', brel: () => ['flock', 'swarm'].includes(cur.bmode), bgather: () => ['flock', 'swarm'].includes(cur.bmode), bauto: () => ['flock', 'swarm'].includes(cur.bmode), bink: () => ['flock', 'swarm'].includes(cur.bmode),
  m2wipe: () => Math.round(cur.m2mode || 0) === 1, m2bcol: () => Math.round(cur.m2mode || 0) === 1, m2kcol: () => Math.round(cur.m2mode || 0) === 3, m2kinv: () => [2, 3].includes(Math.round(cur.m2mode || 0)), m2vid: () => Math.round(cur.m2src || 0) === 0, wmode: () => cur.w1amt > 0 || cur.w2amt > 0, wmirror: () => cur.w1amt > 0 || cur.w2amt > 0, nTape: () => !!cur.ntsc, nLines: () => !!cur.ntsc, nVBlend: () => !!cur.ntsc,
  filkinds: () => !isTec(cur), filviews: () => !isTec(cur), filpals: () => !isTec(cur), filcam: () => !isTec(cur),
  bgcol: () => cur.bgFlat > 0, edgecol: () => cur.edges > 0 };
for (const c of RC_K) OPC['cbc' + c] = () => Math.round(cur.cbModo || 0) === 3;   // los colores del horizonte retro
const PADRES_MOSH = new Set(['lq', 'mh']);
function syncKnobs() {
  const ids = paneIds('fx'), box = ids.map($).filter(Boolean), ok = new Set(famAll().map(q => q.k)), img = new Set([...$('p-params').querySelectorAll('.sl[data-k]')].map(e => e.dataset.k));
  for (const p of box) for (const e of p.querySelectorAll('.sl[data-k]')) { const k = e.dataset.k; e.hidden = (isRide(cur) && !!e.closest('#hdknobs')) || !((ok.has(k) || p.id === 'p-mosh' && (PADRES_MOSH.has(k) ? (cur[k] || 0) > 0.004 : true) || (p.id === 'p-params' && img.has(k))) && activa(k, cur, MESA_K) && !(e.dataset.sys && !e.dataset.sys.split(' ').includes(String(Math.round(cur.q3Sys || 0)))) && !(e.dataset.fx && !e.dataset.fx.split(' ').includes(String(Math.round(cur.lmFx || 0)))) && !(e.dataset.st && !e.dataset.st.split(' ').includes(String(Math.round(cur.v3Style || 0))))); }
  for (const [id, f] of Object.entries(OPC)) { const el = $(id); if (!el || !box.some(p => p.contains(el))) continue; const t = el.closest('.dd') || el.closest('.row') || el; t.hidden = !f(); t.dataset.opc = 1; }
  // grupos sin nada dentro (de dentro afuera)
  const vis = e => !e.hidden && !(e.style && e.style.display === 'none');
  for (const p of box) for (const s of [...p.querySelectorAll('.lr')].reverse()) { if (s.classList.contains('help') || !s.querySelector('.sl[data-k],[data-opc]')) continue; if (s.dataset.eng && !s.hidden && isP3D(cur)) continue; if (s.dataset.eng) continue;
    const b = s.querySelector('.lrb'), some = [...b.querySelectorAll('.sl,button,input,select,canvas,.dd')].some(e => { if (e.closest('.ddo')) return false; for (let x = e; x && x !== b; x = x.parentElement) if (!vis(x)) return false; return true; }); s.hidden = !some; }
}
// al soltar un mando (no mientras se arrastra, para que nada se mueva bajo el dedo) puede aparecer o irse alguno
let skT = 0; function syncSoon(ms = 120) { clearTimeout(skT); skT = setTimeout(() => { try { syncKnobs(); } catch (e) { console.warn('Mandos', e); } }, ms); }
$('sheet').addEventListener('pointerup', () => syncSoon()); $('sheet').addEventListener('click', () => syncSoon()); $('sheet').addEventListener('change', () => syncSoon());
// ---------- Manos en directo ----------
buildKnobs('cuknobs', CU_PARAMS.filter(q => !q.opts && q.k !== 'cuSem')); for (const [id, k] of [['cuformas', 'cuForma'], ['cucabs', 'cuCab'], ['cuests', 'cuEstilo'], ['cupals', 'cuPal'], ['cusuelos', 'cuSuelo'], ['cuencs', 'cuEnc'], ['cuquiens', 'cuQuien'], ['cubailes', 'cuBaile'], ['cuborras', 'cuBorra'], ['cuhilos', 'cuHilo'], ['cumanoss', 'cuManos'], ['cucaras', 'cuCara'], ['cumodelos', 'cuModelo'], ['cumallas', 'cuMalla'], ['curess', 'cuRes'], ['cuaas', 'cuAA']]) opBtns(id, k, CU_PARAMS.find(q => q.k === k).opts); { const b = $('cuformas')?.querySelector('[data-v="0"]'); if (b) b.hidden = true; }   /* Humano: fuera del selector (lo pidió el usuario), sigue en los presets antiguos */ buildKnobs('mnknobs', MN_PARAMS); buildKnobs('rxknobs', RX_PARAMS); buildKnobs('dlknobs', DL_PARAMS.filter(q => !q.opts && q.k !== 'dlSola' && q.k !== 'dlYo' && q.k !== 'dlPint' && q.k !== 'dlFoto')); for (const q of ['dl', 'hd', 'cu', 'fa']) { buildKnobs(q + 'cnknobs', CN_PARAMS.filter(q => !q.opts)); opBtns(q + 'cns', 'cnT', CN_PARAMS[0].opts); } buildKnobs('hddenknobs', DN_PARAMS.filter(q => !q.opts)); opBtns('hddens', 'dlDen', DN_PARAMS[0].opts); opBtns('dlcaras', 'dlCara', DL_PARAMS.find(q => q.k === 'dlCara').opts); opBtns('dlescs', 'dlEsc', DL_PARAMS.find(q => q.k === 'dlEsc').opts); opBtns('dldens', 'dlDen', DL_PARAMS.find(q => q.k === 'dlDen').opts); opBtns('dlgras', 'dlGra', DL_PARAMS.find(q => q.k === 'dlGra').opts); opBtns('dlplas', 'dlPla', DL_PARAMS.find(q => q.k === 'dlPla').opts); opBtns('dlmats', 'dlMat', DL_PARAMS.find(q => q.k === 'dlMat').opts); opBtns('dlpals', 'dlPal', DL_PARAMS.find(q => q.k === 'dlPal').opts); buildKnobs('mdknobs', MD_PARAMS); buildKnobs('foknobs', FO_PARAMS.filter(q => q.k !== 'foMode' && q.k !== 'foSrc')); opBtns('fomodes', 'foMode', FO_PARAMS.find(q => q.k === 'foMode').opts); buildKnobs('tzknobs', TZ_PARAMS.filter(q => !q.opts)); opBtns('tztraz', 'tzTrazado', TZ_PARAMS.find(q => q.k === 'tzTrazado').opts); opBtns('tzpals', 'tzPal', TZ_PARAMS.find(q => q.k === 'tzPal').opts); buildKnobs('cbknobs', CB_PARAMS.filter(q => !q.opts && q.k !== 'cbSigue')); for (const [id, k] of [['cblentos', 'cbLento'], ['cbtrs', 'cbTrans'], ['cbpals', 'cbPal'], ['cbformas', 'cbForma'], ['cbtipos', 'cbTipo'], ['cbsoles', 'cbSol'], ['cbhexs', 'cbHex'], ['cbfiltros', 'cbFiltro'], ['cbrpals', 'cbRPal']]) opBtns(id, k, CB_PARAMS.find(q => q.k === k).opts); buildKnobs('reknobs', RE_PARAMS.filter(q => !q.opts && !['reMorph', 'reSim'].includes(q.k))); for (const [id, k] of [['reescs', 'reEsc'], ['reformas', 'reForma'], ['repals', 'rePal']]) opBtns(id, k, RE_PARAMS.find(q => q.k === k).opts); buildKnobs('ioknobs', IO_PARAMS.filter(q => !q.opts && q.k !== 'ioAzar')); opBtns('iopals', 'ioPal', IO_PARAMS.find(q => q.k === 'ioPal').opts); buildKnobs('coknobs', CO_PARAMS.filter(q => !q.opts)); opBtns('copals', 'coPal', CO_PARAMS.find(q => q.k === 'coPal').opts); buildKnobs('anknobs', AN_PARAMS.filter(q => !q.opts)); opBtns('anpals', 'anPal', AN_PARAMS.find(q => q.k === 'anPal').opts); buildKnobs('iaknobs', IA_PARAMS.filter(q => !q.opts)); opBtns('iapals', 'iaPal', IA_PARAMS.find(q => q.k === 'iaPal').opts); opBtns('iatejs', 'iaTej', IA_PARAMS.find(q => q.k === 'iaTej').opts); buildKnobs('ppknobs', PP_PARAMS.filter(q => !q.opts)); for (const [i, k] of [['ppsrcs', 'ppSrc'], ['ppcols', 'ppCol'], ['ppsents', 'ppSent'], ['ppencs', 'ppEnc']]) opBtns(i, k, PP_PARAMS.find(q => q.k === k).opts); buildKnobs('mtknobs', MT_PARAMS.filter(q => !q.opts)); for (const [i, k] of [['mtmats', 'mtMat'], ['mtcols', 'mtCol']]) opBtns(i, k, MT_PARAMS.find(q => q.k === k).opts); buildKnobs('euknobs', EU_PARAMS.filter(q => !q.opts)); opBtns('eufigs', 'euFig', EU_PARAMS.find(q => q.k === 'euFig').opts); opBtns('eucuer', 'euCuerpo', EU_PARAMS.find(q => q.k === 'euCuerpo').opts); opBtns('eugran', 'euGrano', EU_PARAMS.find(q => q.k === 'euGrano').opts); opBtns('eupals', 'euPal', EU_PARAMS.find(q => q.k === 'euPal').opts); opBtns('euluz', 'euLuz', EU_PARAMS.find(q => q.k === 'euLuz').opts); opBtns('euurn', 'euUrna', EU_PARAMS.find(q => q.k === 'euUrna').opts); buildKnobs('p2knobs', P2_PARAMS.filter(q => !q.opts)); opBtns('p2modos', 'p2Modo', P2_PARAMS.find(q => q.k === 'p2Modo').opts); opBtns('p2pals', 'p2Pal', P2_PARAMS.find(q => q.k === 'p2Pal').opts); opBtns('p2cortes', 'p2Corte', P2_PARAMS.find(q => q.k === 'p2Corte').opts); opBtns('p2mallas', 'p2Malla', P2_PARAMS.find(q => q.k === 'p2Malla').opts); opBtns('p2azares', 'p2Azar', P2_PARAMS.find(q => q.k === 'p2Azar').opts); buildKnobs('nvknobs', NV_PARAMS.filter(q => !q.opts)); opBtns('nvpals', 'nvPal', NV_PARAMS.find(q => q.k === 'nvPal').opts); buildKnobs('mcknobs', MC_PARAMS.filter(q => !q.opts)); for (const [id, k] of [['mcdirs', 'mcDir'], ['mcviss', 'mcVis'], ['mcpasos', 'mcPaso'], ['mcquiens', 'mcQuien']]) opBtns(id, k, MC_PARAMS.find(q => q.k === k).opts); buildKnobs('apknobs', AP_PARAMS.filter(q => q.k !== 'apSrc' && q.k !== 'apPal')); opBtns('appals', 'apPal', AP_PARAMS.find(q => q.k === 'apPal').opts); opBtns('apsrcs', 'apSrc', AP_PARAMS.find(q => q.k === 'apSrc').opts); opBtns('fosrcs', 'foSrc', FO_PARAMS.find(q => q.k === 'foSrc').opts);
function markRx() { if (!isRx(cur)) return; const r = (RM || R) && (RM || R).rx; $('rxstatus').textContent = r ? r.status() : 'Cargando…'; }
function markDl() { if (!isDl(cur)) return; const r = (RM || R)?.doble; $('dlstatus').textContent = r ? r.status() : 'Cargando…'; }
setInterval(() => { if (isDl(cur) && !$('sheet').classList.contains('closed')) markDl(); }, 1000);
setInterval(() => { if (isRx(cur) && !$('sheet').classList.contains('closed')) markRx(); }, 1000);
MN_STYLES.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = i; b.onclick = () => { cur.mnStyle = i; markMn(); dirty(); }; $('mnstyles').appendChild(b); });
$('mncam').onclick = async () => { try { await startCamera('environment'); hideStart(); } catch (e) { toast('Cámara no disponible: ' + e.message); } };
function markMn() { if (!isMn(cur)) return; [...$('mnstyles').children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur.mnStyle || 0))); $('mncam').parentElement.hidden = hasSource && srcKind === 'camera'; $('mnstatus').textContent = R && R.manos ? R.manos.status() : ''; }
setInterval(() => { if (isMn(cur) && !$('sheet').classList.contains('closed')) markMn(); }, 1000);
// ---------- Esqueletos y Batalla de baile (Cara 3D, Visuales 2) ----------
const SK_STYLES = ['Mocap', 'Neón', 'Huesos', 'Marcadores', 'Manga', 'Robot'], SK_BGS = ['Cámara', 'Cámara oscura', 'Negro', 'Cómic'],
  SK_ACCS = ['Sin accesorios', 'Corona', 'Aureola', 'Gorro de fiesta', 'Gafas pixel', 'Orejas de gato', 'Cuernos', 'Alas', 'Uno distinto a cada uno'],
  SK_COOL = ['Fuego', 'Líquido', 'Electricidad', 'Aura de color', 'Al azar'];
buildKnobs('skknobs', SKEL_PARAMS);
function skBtns(id, list, key) { list.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.dataset.v = i; b.onclick = () => { cur[key] = i; markSkel(); dirty(); }; $(id).appendChild(b); }); }
skBtns('skcools', SK_COOL, 'skCoolFx'); $('skcoolpfx').onchange = () => { cur.skCoolPfx = $('skcoolpfx').checked ? 1 : 0; dirty(); };
skBtns('skstyles', SK_STYLES, 'skStyle'); skBtns('skbgs', SK_BGS, 'skBg'); skBtns('skaccs', SK_ACCS, 'skAcc'); skBtns('skmodes', ['Batalla libre', 'Imita la pose', 'Congelados', 'Limbo', 'Rey de la pista', 'Ninja de frutas', 'Duelo de Kamehameha', 'Muro imposible', 'Caras locas', 'Simón dice', 'Golpes al ritmo', 'Tira y afloja', 'Esquiva', 'Foto de grupo', 'Pintores de luz', 'Fiesta automática'], 'skMode'); skBtns('skauras', ['Sin auras', 'Auras en el juego', 'Auras siempre'], 'skAura');
for (const [id, k] of [['skhands', 'skHands'], ['sklabels', 'skLabels'], ['skgame', 'skGame'], ['skauto', 'skAuto']]) $(id).onchange = () => { cur[k] = $(id).checked; markSkel(); dirty(); };
const skFx = () => R && R.skel && typeof R.skel === 'object' ? R.skel : null;
$('skstart').onclick = () => { if (!cur.skGame) { cur.skGame = true; markSkel(); dirty(); } setTimeout(() => { const s = skFx(); if (s) { s.startRound(); toast('¡Ronda en marcha!'); } }, 60); };
$('skreset').onclick = () => { const s = skFx(); if (s) s.resetGame(); toast('Puntos a cero'); };
$('skfame').onclick = async () => { const s = skFx(); if (!s) return toast('Abre primero un preset de Esqueletos'); toast('Preparando la imagen…'); try { toast(await s.exportFame()); } catch (e) { toast('No se pudo exportar: ' + e.message); } };
$('skfameclr').onclick = async () => { const s = skFx(); if (!s) return; if (!confirm('¿Vaciar el Salón de la fama? Se borran todas las cartas.')) return; await s.clearFame(); toast('Salón de la fama vacío'); };
function skStatus() { const s = R && R.skel, t = s === 'error' ? 'No se pudo cargar: ' + ((R.skelErr && R.skelErr.message) || '') : s && typeof s === 'object' ? s.status() : 'Cargando…';
  $('skstatus').textContent = t; $('skstat2').textContent = t;
  const d = s && typeof s === 'object' ? s.det : null; $('skdlg').textContent = d && d.dlg === 'CPU' ? 'Usar la tarjeta gráfica' : 'Usar el procesador';
  $('skplay').textContent = cur.skGame ? '■ Dejar de jugar' : '▶ Jugar'; $('skstart2').hidden = !cur.skGame; }
// arriba del todo al entrar en Esqueletos: estado del detector y los botones de arrancar, sin tener que bajar
$('skretry').onclick = () => { const s = skFx(); if (!s) { if (R && R.skel === 'error') { R.skel = null; toast('Cargando Esqueletos…'); } return; } s.det.tries = 0; s.det.restart(); toast('Reiniciando el detector…'); skStatus(); };
$('skdlg').onclick = () => { const s = skFx(); if (!s) return; const to = s.det.dlg === 'CPU' ? 'GPU' : 'CPU'; s.det.tries = 0; s.det.restart(to); toast(to === 'CPU' ? 'Detector con el procesador' : 'Detector con la tarjeta gráfica'); skStatus(); };
$('skplay').onclick = () => { cur.skGame = !cur.skGame; markSkel(); dirty(); };
$('skstart2').onclick = () => $('skstart').click();
function markSkel() { const on = isSkel(cur); $('skbox').hidden = !on; $('sktop').hidden = !on; $('hdbox').hidden = on; if (!on) return;
  $('skcoolpfx').checked = (cur.skCoolPfx ?? 1) > 0.5;
  for (const [id, k] of [['skstyles', 'skStyle'], ['skbgs', 'skBg'], ['skaccs', 'skAcc'], ['skmodes', 'skMode'], ['skauras', 'skAura'], ['skcools', 'skCoolFx']]) [...$(id).children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur[k] ?? DEFAULTS[k] ?? 0)));
  $('skhands').checked = cur.skHands !== false; $('sklabels').checked = cur.skLabels !== false; $('skgame').checked = !!cur.skGame; $('skauto').checked = cur.skAuto !== false; skStatus(); }
setInterval(() => { if (isSkel(cur) && !$('sheet').classList.contains('closed')) skStatus(); }, 1000);
const toSpectro = () => { if (cur.view !== 'spectro') { const i = all().findIndex(isSpectro); if (i >= 0) selectPreset(i); } };
Object.keys(SX_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  b.innerHTML = SX_PALS[name].map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('') + ' ' + name;
  b.onclick = () => { toSpectro(); cur.sxPal = name; markSpectro(); dirty(); }; $('sxpals').appendChild(b); });
SX_MODES.forEach(([m, l]) => { const b = document.createElement('button'); b.textContent = l; b.dataset.m = m; b.onclick = () => { toSpectro(); cur.sxColor = m; markSpectro(); dirty(); }; $('sxmodes').appendChild(b); });
function markSpectro() { [...$('sxpals').children].forEach(b => b.classList.toggle('on', (cur.sxPal || 'Original') === b.dataset.p));
  [...$('sxmodes').children].forEach(b => b.classList.toggle('on', (cur.sxColor || 'peak') === b.dataset.m)); }
Object.keys(CR_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  const sw = CR_PALS[name].map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('');
  b.innerHTML = sw + ' ' + name; b.onclick = () => { cur.view = 'circ'; cur.crPal = name; if (cur.crCol === 1) cur.crCol = 0; markCirc(); markView(); dirty(); }; $('crpals').appendChild(b); });
CR_MODES.forEach(([name, tip], i) => { const b = document.createElement('button'); b.textContent = name; b.title = tip; b.dataset.m = i;
  b.onclick = () => { cur.view = 'circ'; cur.crCol = i; markCirc(); markView(); dirty(); }; $('crmodes').appendChild(b); });
function markCirc() {
  [...$('crpals').children].forEach(b => b.classList.toggle('on', cur.view === 'circ' && (cur.crPal || 'Cobre') === b.dataset.p && (cur.crCol || 0) !== 1));
  [...$('crmodes').children].forEach(b => b.classList.toggle('on', cur.view === 'circ' && (cur.crCol || 0) === +b.dataset.m));
}
$('crshuffle').onclick = () => { if (R && R.circ) R.circ.shuffle(); };
$('crsvg').onclick = async () => {
  if (!R || !R.circ || !R.circ.n || cur.view !== 'circ') { toast('Abre un preset de Circuito para exportar el fotograma'); return; }
  const svg = R.circ.svg(cur); await saveBlob(new Blob([svg], { type: 'image/svg+xml' }), slug(cur.name) + '-' + new Date().toISOString().slice(11, 19).replace(/:/g, '') + '.svg');
  toast('SVG exportado · ' + R.circ.n + ' trazos');
};
// ---------- pestaña Flujo de color ----------
buildKnobs('cfknobs', CFLOW_PARAMS);
Object.keys(CF_PALS).forEach(name => { const b = document.createElement('button'); b.dataset.p = name;
  const sw = CF_PALS[name].slice(0, 6).map(c => `<i style="display:inline-block;width:7px;height:12px;background:${c}"></i>`).join('');
  b.innerHTML = sw + ' ' + name; b.onclick = () => { cur.cfPal = name; cur.cfNCol = CF_PALS[name].length; drawKnob('cfNCol'); markCflow(); dirty(); }; $('cfpals').appendChild(b); });
function markCflow() {
  [...$('cfpals').children].forEach(b => b.classList.toggle('on', (cur.cfPal || 'Original') === b.dataset.p));
  $('cffinger').classList.toggle('on', !!cur.cfFinger); $('cfbg').value = cur.cfBg || '#050505';
}
$('cffinger').onclick = () => { cur.cfFinger = !cur.cfFinger; markCflow(); dirty(); if (cur.cfFinger) toast('Arrastra el dedo sobre la imagen'); };
$('cfrev').onclick = () => { cur.cfFlow = -(cur.cfFlow ?? 0.08); drawKnob('cfFlow'); dirty(); };
$('cfwave').onclick = () => R && R.cflow && R.cflow.poke(0.5, 0.5, 3, 1);
$('cfshuffle').onclick = () => { const k = Object.keys(CF_PALS); cur.cfPal = k[Math.floor(Math.random() * k.length)]; cur.cfHue = Math.round(Math.random() * 360 - 180); cur.cfAngle = Math.round(Math.random() * 120 - 60); cur.cfBands = 2 + Math.round(Math.random() * 14);
  ['cfHue', 'cfAngle', 'cfBands'].forEach(drawKnob); markCflow(); dirty(); };
$('cfbg').oninput = () => { cur.cfBg = $('cfbg').value; dirty(); };
// pintar con el dedo: cada movimiento sobre la imagen empuja la tela y desvía el color
const fingerOn = () => cur.view === 'cflow' && cur.cfFinger && R && R.cflow;
canvas.addEventListener('pointermove', e => { if (!fingerOn() || !(e.buttons || e.pointerType === 'touch')) return; const r = canvas.getBoundingClientRect();
  R.cflow.poke((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, 1.2, 1); });
canvas.addEventListener('pointerdown', e => { if (!fingerOn()) return; const r = canvas.getBoundingClientRect();
  R.cflow.poke((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, 2, 1); });
// ---------- pestaña Estratos ----------
buildKnobs('sknobs', STRATA_PARAMS);
SSRC.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { cur.view = 'strata'; cur.sSrc = i; markStrata(); markView(); dirty(); }; $('ssrc').appendChild(b); });
function markStrata() {
  [...$('ssrc').children].forEach((b, i) => b.classList.toggle('on', cur.view === 'strata' && Math.round(cur.sSrc || 0) === i));
  $('skick').classList.toggle('on', !!cur.sKickLvl); $('stint').value = cur.sTint || '#ffffff'; $('sbg').value = cur.sBg || '#000000';
}
$('skick').onclick = () => { cur.sKickLvl = !cur.sKickLvl; markStrata(); dirty(); };
$('stint').oninput = () => { cur.sTint = $('stint').value; dirty(); };
$('sbg').oninput = () => { cur.sBg = $('sbg').value; dirty(); };
for (const [id, k] of [['fbg', 'fBg'], ['fl1', 'fL1'], ['fl2', 'fL2'], ['fl3', 'fL3']]) $(id).oninput = () => { cur[k] = $(id).value; dirty(); };
// ---------- pestaña Mesa 2 ----------
buildKnobs('m2knobs', MESA2_PARAMS);
const m2groups = {};
for (const [key, opts] of Object.entries(M2_OPTS)) { const box = $(key); m2groups[key] = box;
  opts.forEach((l, i) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { cur[key] = i; markM2(); dirty(); }; box.appendChild(b); }); }
const M2_TOGGLES = ['m2nega', 'm2mono', 'm2still', 'm2kinv', 'm2fadeW', 'nVBlend'];
M2_TOGGLES.forEach(k => { $(k).onclick = () => { cur[k] = cur[k] ? 0 : 1; markM2(); dirty(); }; });
function markM2() {
  for (const [key, box] of Object.entries(m2groups)) [...box.children].forEach((b, i) => b.classList.toggle('on', Math.round(cur[key] || 0) === i));
  M2_TOGGLES.forEach(k => $(k).classList.toggle('on', !!cur[k]));
  $('m2on').classList.toggle('on', !!cur.mesa2); $('m2on').textContent = cur.mesa2 ? 'MESA 2: encendida' : 'MESA 2: apagada';
  $('ntscon').classList.toggle('on', !!cur.ntsc); $('ntscon').textContent = cur.ntsc ? 'Señal NTSC/VHS: sí' : 'Señal NTSC/VHS: no';
  $('m2t').value = cur.m2t ?? 0; $('m2takek').classList.toggle('on', !!cur.m2autoKick);
  $('m2bcol').value = cur.m2bcol || '#ffffff'; $('m2kcol').value = cur.m2kcol || '#00ff00';
}
$('m2on').onclick = () => { cur.mesa2 = !cur.mesa2; markM2(); dirty(); };
$('ntscon').onclick = () => { cur.ntsc = !cur.ntsc; if (cur.ntsc) cur.mesa2 = true; markM2(); dirty(); };
$('m2t').oninput = () => { cur.m2t = +$('m2t').value; take = null; dirty(); };
$('m2bcol').oninput = () => { cur.m2bcol = $('m2bcol').value; dirty(); };
$('m2kcol').oninput = () => { cur.m2kcol = $('m2kcol').value; dirty(); };
// AUTO TAKE: la T-BAR viaja sola de A a B (o al revés) en «Auto (s)» segundos
let take = null;
function startTake() { const from = cur.m2t ?? 0; take = { from, to: from < 0.5 ? 1 : 0, t0: performance.now(), dur: Math.max(0.2, cur.m2auto || 1.5) * 1000 }; }
function stepTake() { if (!take) return; const k = Math.min(1, (performance.now() - take.t0) / take.dur), e = k * k * (3 - 2 * k);
  cur.m2t = take.from + (take.to - take.from) * e; $('m2t').value = cur.m2t; if (k >= 1) take = null; }
$('m2take').onclick = () => { if (!cur.mesa2) { cur.mesa2 = true; markM2(); } startTake(); };
$('m2takek').onclick = () => { cur.m2autoKick = !cur.m2autoKick; markM2(); dirty(); };
// vídeo (o imagen) para el bus B
let vidBImg = null;
$('m2vid').onclick = () => $('m2file').click();
$('m2file').onchange = () => { const f = $('m2file').files[0]; if (!f) return; const url = URL.createObjectURL(f);
  if (f.type.startsWith('image/')) { vidBImg = new Image(); vidBImg.onload = () => { vidBImg.dirty = true; }; vidBImg.src = url; $('vidB').removeAttribute('src'); }
  else { vidBImg = null; const v = $('vidB'); v.src = url; v.play().catch(() => {}); }
  cur.m2src = 0; cur.mesa2 = true; markM2(); dirty(); toast('Vídeo B cargado: ' + f.name); };
function uploadB() {
  if (!cur.mesa2 || Math.round(cur.m2src || 0) !== 0 || !R || !R.mesa2) return;
  if (vidBImg) { if (!R.mesa2.vbW) vidBImg.dirty = true; if (vidBImg.dirty && vidBImg.complete) { vidBImg.dirty = false; R.mesa2.uploadB(Object.assign(vidBImg, { readyState: 4 })); } }
  else if ($('vidB').src) R.mesa2.uploadB($('vidB'));
}
function buildMesa() {
  for (const k in knobUI) drawKnob(k); markVec(); markM2(); markBody(); markFlor(); markStrata(); markCflow(); markMosaic(); markPhys(); markFace(); markGrow(); markHead(); markLong(); markCirc(); markWorld(); markCreate(); markSpectro(); if (R && R.flower) { R.flower.off = {}; R.flower.mut = null; } take = null;
  [...$('trigs').querySelectorAll('.auto')].forEach(a => a.classList.toggle('on', !!(cur.auto || {})[a.dataset.k]));
  $('mesaon').classList.toggle('on', !!cur.mesa); $('mesaon').textContent = cur.mesa ? 'MESA: encendida' : 'MESA: apagada';
  $('keyon').checked = cur.keyOn !== false; $('tbar').value = cur.tbar ?? 1; $('bgcol').value = cur.bgColor || cur.palette[2]; $('edgecol').value = cur.edgeColor || cur.palette[3]; evoS.hue = 0; evoS.bgHue = 0;
}
$('mesaon').onclick = () => { cur.mesa = !cur.mesa; buildMesa(); dirty(); };
$('keyon').onchange = () => { cur.keyOn = $('keyon').checked; dirty(); };
$('tbar').oninput = () => { cur.tbar = +$('tbar').value; dirty(); };
$('bgcol').oninput = () => { cur.bgColor = $('bgcol').value; dirty(); };
$('edgecol').oninput = () => { cur.edgeColor = $('edgecol').value; dirty(); };
// evolución automática: los mandos principales respiran despacio, el tono deriva y el fondo cambia de color con el bombo
const evoS = { t: 0, hue: 0, bgHue: 0, kick: 0 };
const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function hueRot([r, g, b], f) { // gira el tono una fracción f de vuelta
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = ((h / 6 + f) % 1 + 1) % 1; const s = mx ? d / mx : 0, v = mx;
  const k = n => (n + h * 6) % 6, c = n => v - v * s * Math.max(0, Math.min(k(n), 4 - k(n), 1));
  return [c(5), c(3), c(1)];
}
function evolve(P, dt, src) {
  evoS.t += dt;
  if (cur.mesa2 && cur.m2autoKick && src.kick > 0.5 && vKick <= 0.5 && !take) startTake();
  if (take) { stepTake(); P.m2t = cur.m2t; }
  if (bodyHold && R && R.body) R.body.release();
  if (cur.view === 'vec' && cur.vAutoSeed && src.kick > 0.5 && vKick <= 0.5) { cur.vSeed = 1 + Math.floor(Math.random() * 999); P.vSeed = cur.vSeed; } vKick = src.kick;
  if (P.evo > 0) { const per = Math.max(1, P.evoPer || 12);
    EVO_KEYS.forEach((k, i) => { if (P[k]) P[k] *= 1 - P.evo + P.evo * (0.5 + 0.5 * Math.sin(evoS.t * 2 * Math.PI / per * (0.7 + (i % 5) * 0.15) + i * 1.7)); }); }
  if (P.hueDrift) { evoS.hue = (evoS.hue + dt * P.hueDrift) % 360; if (P.mesa) P.hueA = evoS.hue; else P.hue = (P.hue || 0) + evoS.hue; }
  const edge = src.kick > 0.5 && evoS.kick <= 0.5; evoS.kick = src.kick;
  if (P.bgCycle > 0) { if (edge) evoS.bgHue = (evoS.bgHue + 0.12 + 0.5 * P.bgCycle * Math.random()) % 1; P.bgRGB = hueRot(hexRGB(P.bgColor || P.palette[2]), evoS.bgHue); }
  return P;
}
// aplica los disparos (a mano o con el bombo) sobre los parámetros de este fotograma
function applyTriggers(P, dt, src) {
  const edge = src.kick > 0.5 && trig.kick <= 0.5; trig.kick = src.kick;
  const auto = cur.auto || {}, E = trig.env; let any = false;
  for (const [k] of TRIGGERS) { E[k] = trig.held[k] ? 1 : edge && auto[k] ? 1 : Math.max(0, (E[k] || 0) - dt * 4); if (E[k] > 0) any = true; }
  if (!any) return P;
  if (!P.mesa) { P.mesa = true; for (const k of ['scanl', 'mask', 'curve', 'halo', 'conv', 'flicker', 'bleed', 'ring', 'fold', 'colorize', 'bgFlat', 'fb', 'melt', 'stutter', 'phos']) P[k] = 0; P.tbar = 1; }
  const mx = (k, v) => { P[k] = Math.max(P[k] || 0, v); };
  if (E.tear) { mx('tear', E.tear); mx('sync', E.tear * 0.6); }
  if (E.roll) mx('roll', E.roll * 1.2);
  P.freeze = E.freeze > 0.5; P.neg = E.neg || 0;
  if (E.swap) mx('swap', E.swap); if (E.mosh) mx('mosh', E.mosh);
  if (E.snow) { mx('snow', E.snow * 0.8); mx('dropout', E.snow); mx('tracking', E.snow * 0.6); }
  if (E.black) P.master = (P.master ?? 1) * (1 - E.black);
  if (E.bend) { trig.rt -= dt; if (trig.rt <= 0) { trig.rt = 0.08; trig.rnd = trig.rnd.map(Math.random); } const r = trig.rnd, e = E.bend;
    mx('tear', r[0] * e); P.conv = (P.conv || 0) + r[1] * e * 2; P.fbHue = (P.fbHue || 0) + (r[2] - 0.5) * e; P.foldKick = (r[3] - 0.5) * e * 0.4;
    mx('mosh', r[4] * e * 0.7); mx('swap', r[5] * e * 0.5); if (r[0] > 0.8) mx('roll', e); }
  return P;
}

// ---------- Dope!, el director automático (director.js) ----------
// En pantalla se llama «Dope!» (lo eligió el usuario). Con el botón DOPE! encendido, la app escucha en qué parte de la canción está y lleva luz, cantidad, velocidad y cámara de
// cualquier preset, y cambia de preset en los momentos que lo piden. No toca los valores guardados: solo lo que se ve.
const dir = { oi: new Oido(), d: new Director(), on: false, reloj: 0, cfg: Object.assign({ cambia: true, cual: 'auto', fuerza: 1, compases: 32 }, store.get('director', {})), sig: null, prep: 0, foto: null, tr: null, toque: -1e9, malos: new Set(), hist: [], hT: 0, uiT: 0, sucia: false };
const dirSave = () => store.set('director', dir.cfg);
// el parámetro que hace de «cantidad» en cada efecto y cuánto queda de él en la calma más vacía
const DIR_DENS = { mate: ['mtSue', 0.3], escu: ['euHumo', 0.35], techo: ['ttDens', 0.3], fil: ['flPens', 0.4], rings: ['rgWhite', 0.3], mosaic: ['mzSpark', 0.25], cflow: ['cfSpark', 0.25], dio: ['dioParty', 0.2], world: ['wActivity', 0.4] };
// Dope! por bandas: cada banda se compara con su propia media (así se nota igual con música baja o alta) y mueve algo distinto de la imagen.
// Graves = golpe de exposición, contraste, brillo difuso y un acercamiento corto; medios = color (saturación y un giro de tono pequeño);
// agudos = aberración cromática y grano que chispea. Cuánto, según la parte de la canción (poco en calma, mucho en estallido) y la fuerza.
const DIR_GAN = { escucha: 0.5, silencio: 0, calma: 0.45, subida: 0.55, hueco: 0.15, estallido: 1.35, pleno: 1.05 };
function dirBandas(P) { const S = dir.bs ||= { t: performance.now(), m: [0, 0, 0], p: [0.05, 0.05, 0.05], e: [0, 0, 0], g: 0 }, now = performance.now(), dt = Math.min(0.1, (now - S.t) / 1000); S.t = now;
  const lv = P.lv, on = dir.on && lv && audio.src; const gT = on ? (DIR_GAN[dir.oi.estado] ?? 0.5) * (dir.oi.estado === 'subida' ? 0.6 + 0.8 * dir.oi.u : 1) * (dir.cfg.fuerza ?? 1) : 0;
  S.g += (gT - S.g) * Math.min(1, dt * 3);
  for (let i = 0; i < 3; i++) { const v = on ? Math.max(0, lv[i] || 0) : 0; S.m[i] += (v - S.m[i]) * Math.min(1, dt * 0.8); S.p[i] = Math.max(S.p[i] * Math.exp(-dt * 0.35), v - S.m[i], 0.05);
    const n = Math.min(1, Math.max(0, (v - S.m[i]) / (S.p[i] * 0.7))) ** 1.15; S.e[i] += (n - S.e[i]) * Math.min(1, dt * (n > S.e[i] ? [26, 14, 30][i] : [5, 3, 7][i])); }
  return S.g < 0.01 ? null : S.e.map(x => x * S.g); }
function dirAplica(P) { const o = dir.d.o, B = dirBandas(P);
  if (B && !P.mesa && !P.mesa2) { const [b, m, h] = B; P.contrast = (P.contrast ?? 1) * (1 + 0.32 * b); P.bloom = (P.bloom || 0) + 0.55 * b; P.dirPunch = 0.055 * b; P.dirExp = 1 + 0.38 * b;
    P.saturation = (P.saturation ?? 1) * (1 + 0.7 * m); P.hue = (P.hue || 0) + 14 * m * Math.sin(performance.now() / 2300);
    P.chroma = (P.chroma || 0) + 2.2 * h; P.grain = (P.grain || 0) + 0.12 * h; }
  if (!dir.on && Math.abs(o.luz - 1) + Math.abs(o.zoom - 1) + o.negro + o.tunel < 0.01) return;
  P.dir = o; P.dirDens = o.dens; if (dir.on && audio.src) { P.dirEst = dir.oi.estado; P.dirU = dir.oi.u; } if (!P.mesa && !P.mesa2) P.black = Math.min(0.9, (P.black || 0) + o.negro); const D = DIR_DENS[P.view]; if (D && P[D[0]] != null) P[D[0]] *= D[1] + (1 - D[1]) * Math.min(1, o.dens); }
const dirCompat = p => { const v = p.view || 'cloud'; if (v.startsWith('ar-') || v === 'long' || v === 'mc' || p.hdFx === 'coche' || isCreate(p) || dir.malos.has(p.name)) return false; if (p.skGame) return false;
  if (v === 'p3d') { const E = P3_ENGINES[Math.round(p.p3Engine || 0)] || P3_ENGINES[0]; return !Renderer.p3Fail[E.id] && (E.id === 'three' || Renderer.p3Va.has(E.id)); }
  if (v === 'palp' && Math.round(p.ppSrc || 0) === 1) return hasSource; return v === 'skel' || v === 'manos' ? hasSource || !!escSrc : SOLOS.has(v) || hasSource || !!escSrc; };
function dirLista() { const A = all().map((p, i) => ({ p, i, nombre: p.name, fam: isFace(p) ? 'Crecer' : famOf(p), vista: p.view || 'cloud', e: ENERGIA[p.name] ?? 0.55, fav: isFav(p.name) })).filter(x => dirCompat(x.p)), F = A.filter(x => x.fav), q = dir.cfg.cual;
  if (q === 'fam') { const f = isFace(cur) ? 'Crecer' : famOf(cur), L = A.filter(x => x.fam === f); if (L.length > 1) return L; } return (q === 'fav' && F.length > 1) || (q === 'auto' && F.length >= 5) ? F : A; }
const dirLibre = () => dir.cfg.cambia && !pila?.activa() && cur.view !== 'long' && cur.view !== 'mc' && !layers.some(L => L.kind === 'fx' || L.kind === 'video' || L.kind === 'mask') && activeL && activeL.kind === 'main' && !activeL.removed && !inAR && $('sheet').classList.contains('closed') && document.getElementById('start')?.hidden !== false && performance.now() - dir.toque > 25000;
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('#dirb')) dir.toque = performance.now(); }, { capture: true, passive: true });
// prepara el siguiente: lo dibuja fuera de la vista para que sus programas estén compilados antes del golpe, y comprueba que se ve algo
const dirGrupo = v => SOLOS.has(v) || ['circ', 'mosaic', 'cflow', 'strata', 'grow', 'phys', 'flower', 'vec', 'body', 'face'].includes(v) ? v : 'nube';
function dirElige(tipo) { const L = dirLista().filter(x => x.nombre !== cur.name), x = dir.d.elige(L, tipo, Math.random, cur.view); dir.sig = x && { ...x, tipo, n: 0, lista: dirGrupo(x.vista) === dirGrupo(cur.view || 'cloud') }; dir.prep = performance.now(); return dir.sig; }
function dirPrepara() { const S = dir.sig, t = performance.now(); if (!S || S.lista || !RM || t - dir.prep < (S.n < 2 ? 260 : 500)) return; dir.prep = t; const [W, H] = escena2D, P = { ...clone(DEFAULTS), ...clone(S.p), fit: FIT, lv: [0.5, 0.4, 0.4, 0], p3T, srcEl: hasSource ? (image || video) : null }; if (P.view === 'spectro' || P.view === 'part3') P.spec = audio.bandsN(SX_NB, 0.016);
  try { RM.ensureOut(W, H); RM.cargando = 0; RM.drawScene(P, W, H, performance.now() / 1000 + dir.reloj); S.n++; const l = RM.cargando ? 0 : RM.brillo(W, H); if (l > 0.006) S.lista = true; else if (S.n > 14) { dir.malos.add(S.nombre); dirElige(S.tipo); } } catch (e) { console.warn('Director: ' + S.nombre, e); dir.malos.add(S.nombre); dirElige(S.tipo); } }
// el oído va aparte del dibujo, a 50 veces por segundo: aunque un efecto pesado baje los fotogramas, no pierde el compás
let dirT0 = performance.now(); setInterval(() => { const t = performance.now(), d = (t - dirT0) / 1000; dirT0 = t; if (!dir.on && !(typeof mcui !== 'undefined' && mcui && mcui.oye()) && !(typeof multi !== 'undefined' && multi && multi.oye()) && !(typeof pila !== 'undefined' && pila && pila.oye()) || !audio.ctx || audio.ctx.state !== 'running') return; const sp = audio.crudo(); if (sp) dir.oi.oye(sp, audio.ctx.sampleRate, d); }, 20);
function dirFrame(dt) {
  const sp = audio.src; dir.d.paso(dir.oi, dt, dir.cfg.fuerza, dir.on && !!sp); dir.reloj += dt * (dir.d.o.vel - 1);
  if (dir.on && sp) { const oi = dir.oi, c = dir.cfg.compases, libre = dirLibre(), q = dir.d.toca(oi, c);
    if (libre) { if ((oi.estado === 'calma' && oi.t - oi.desde > 0.5 && !dir.d.hecho && oi.t - dir.d.ult > 18) && (!dir.sig || dir.sig.tipo !== 'calma')) dirElige('calma');
      else if ((oi.estado === 'subida' || oi.estado === 'calma' && (dir.d.hecho || oi.t - dir.d.ult <= 18) && oi.t - oi.desde > 5) && (!dir.sig || dir.sig.tipo !== 'estallido')) dirElige('estallido');
      else if (dir.d.cerca(oi, c) && (!dir.sig || dir.sig.tipo !== 'frase')) dirElige('frase'); dirPrepara(); }
    if (q && libre) { if (!dir.sig || dir.sig.tipo !== q && !dir.sig.lista) dirElige(q); if (dir.sig) dir.foto = { x: dir.sig, q }; } else if (q) { dir.d.ult = oi.t - (q === 'frase' ? c : 0); dir.d.hecho = true; } }
  if (performance.now() - dir.uiT > 120) { dir.uiT = performance.now(); dirUI(); }
}
// después de dibujar: guarda la imagen y cambia (el nuevo entra en el fotograma siguiente), o sigue deshaciendo la anterior
function dirPinta(W, H, now) {
  if (dir.foto) { const { x, q } = dir.foto; dir.foto = null; dir.sig = null; RM.foto(W, H); dirPon(x.i); dir.d.cambiado(dir.oi, x.nombre, x.fam); const b = dir.oi.bpm ? 60 / dir.oi.bpm : 0.5; dir.tr = { t0: 0, d: (q === 'estallido' ? 0.45 : q === 'calma' ? 2.2 : b * 2) * 1000, modo: q === 'estallido' ? 1 : 0, W, H }; dir.hist.length && (dir.hist[dir.hist.length - 1].c = 1); return; }
  const T = dir.tr; if (!T) return; T.t0 ||= performance.now();   // cuenta desde que el nuevo ya se ha dibujado una vez
  const p = Math.max(0, performance.now() - T.t0) / T.d; if (p >= 1 || T.W !== W || T.H !== H) { dir.tr = null; return; } RM.funde(p, T.modo, W, H);
}
// cambio ligero: sin rehacer el panel en pleno golpe (se rehace al abrirlo)
function dirPon(i) { const L = all(); curIdx = i; cur = { ...clone(DEFAULTS), ...clone(L[i]) }; if (cur.cab) ponCara(cur.cab.c, cur.cab.f); presetName(); dir.sucia = true; store.set('last', i); }
new MutationObserver(() => { if (dir.sucia && !$('sheet').classList.contains('closed')) { dir.sucia = false; refreshUI(); } }).observe($('sheet'), { attributes: true, attributeFilter: ['class'] });
async function dirPulsa(on = !dir.on) { if (on && !audio.src) { try { await audio.useMic(); updateAudioLabel(); } catch (e) { toast('Dope! necesita oír la música: ' + e.message); return; } }
  dir.on = on; if (on) { dir.oi.reset(); dir.d.ult = 0; dir.d.vistos = [cur.name]; dir.d.est = ''; dir.hist = []; toast(dir.cfg.cambia ? 'Dope! encendido: sigue la canción y cambia de preset solo' : 'Dope! encendido: sigue la canción con este preset'); } else { dir.sig = null; toast('Dope! apagado'); } dirUI(); }
const DIR_COL = { calma: '#2a6cff', subida: '#ffb627', hueco: '#555', estallido: '#ff3d6e', pleno: '#00f0ff', escucha: '#1a4a5c', silencio: '#1a2a33' };
function dirUI() { const b = $('dirb'), oi = dir.oi, oye = dir.on && !!audio.src, e = oye ? oi.estado : ''; const tx = !dir.on ? 'DOPE!' : 'DOPE! ' + (!oye ? 'SIN SONIDO' : ESTADOS[e]); if (b.textContent !== tx) b.textContent = tx; b.classList.toggle('on', dir.on); b.setAttribute('aria-pressed', dir.on); b.style.setProperty('--c', DIR_COL[e] || 'var(--acc)'); b.style.setProperty('--u', (!oye ? 0 : e === 'subida' ? oi.u : oi.I).toFixed(2));
  if (dir.on && oi.t - dir.hT > 0.25) { dir.hT = oi.t; dir.hist.push({ e, v: e === 'subida' ? 0.35 + 0.6 * oi.u : oi.I }); if (dir.hist.length > 360) dir.hist.shift(); } if (oi.t < dir.hT) dir.hT = oi.t;
  const c = $('dirgraf'); if (!c || !c.offsetParent) return; $('diron').classList.toggle('on', dir.on); $('diron').textContent = dir.on ? 'Dope! encendido' : 'Encender Dope!'; $('dirst').textContent = !dir.on ? 'Apagado.' : !oye ? 'Encendido, pero no hay sonido abierto.' : `${ESTADOS[e]}${oi.conf > 0.2 ? ' · ' + Math.round(oi.bpm) + ' golpes por minuto' : ''}${!dir.cfg.cambia ? '' : layers.length > 1 ? ' · con varias capas no cambia de preset' : dir.sig ? ' · prepara: ' + dir.sig.nombre : ''}`;
  const w = c.clientWidth, h = c.clientHeight; if (c.width !== w * 2) { c.width = w * 2; c.height = h * 2; } const g = c.getContext('2d'), n = 360; g.clearRect(0, 0, c.width, c.height); dir.hist.forEach((q, i) => { const x = (n - dir.hist.length + i) / n * c.width, y = Math.max(2, q.v * (c.height - 6)); g.fillStyle = DIR_COL[q.e] || '#0af'; g.fillRect(x, c.height - y, Math.ceil(c.width / n), y); if (q.c) { g.fillStyle = '#fff'; g.fillRect(x, 0, 2, c.height); } }); }
$('dirb').onclick = () => dirPulsa(); $('diron').onclick = () => dirPulsa();
{ const marca = () => { $('dircam').classList.toggle('on', dir.cfg.cambia); $('dircam').textContent = dir.cfg.cambia ? 'Cambia de preset: sí' : 'Cambia de preset: no'; [...$('dircual').children].forEach(b => b.classList.toggle('on', b.dataset.v === dir.cfg.cual)); for (const [id, k, f] of [['dirfz', 'fuerza', v => Math.round(v * 100) + '%'], ['dircp', 'compases', v => v + ' compases']]) { $(id).value = dir.cfg[k]; $(id + 'v').textContent = f(dir.cfg[k]); } };
  $('dircam').onclick = () => { dir.cfg.cambia = !dir.cfg.cambia; dirSave(); marca(); }; for (const [v, l] of [['auto', 'Automático'], ['fav', 'Favoritos'], ['fam', 'Esta pestaña'], ['todo', 'Todos']]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = l; b.onclick = () => { dir.cfg.cual = v; dir.sig = null; dirSave(); marca(); }; $('dircual').appendChild(b); }
  $('dirfz').oninput = () => { dir.cfg.fuerza = +$('dirfz').value; dirSave(); marca(); }; $('dircp').oninput = () => { dir.cfg.compases = +$('dircp').value; dirSave(); marca(); }; marca(); }

// ---------- interfaz: audio ----------
const spec = new SpectrumEditor($('spec'), audio, () => { store.set('bands', audio.bands); if (cur) delete cur.aBands; });
function updateAudioLabel() { $('alabel').textContent = 'Fuente de audio: ' + audio.label; $('amic').classList.toggle('on', audio.label === 'Micrófono'); }
$('amic').onclick = async () => { try { await audio.useMic(); updateAudioLabel(); toast('Escuchando el micrófono'); } catch (e) { toast('Micrófono no disponible: ' + e.message); } };
$('sens').value = audio.sens; $('sensv').textContent = audio.sens.toFixed(2);
$('sens').oninput = () => { audio.sens = +$('sens').value; $('sensv').textContent = audio.sens.toFixed(2); store.set('sens', audio.sens); };
// ---------- música → movimiento: en cualquier efecto, cada banda (graves, medios, agudos, golpe) mueve el parámetro que
// elijas de ese efecto o del acabado de imagen. El mismo editor aparece en la pestaña de cada efecto y en Audio
const MOD_SKIP = new Set(['sxPeaks', 'sxSeed', 'sxWidth', 'wSeed', 'wGrid', 'wCharScale', 'wObjScale', 'wLocals', 'wWorld', 'crCells', 'grFolds', 'lmLen', 'lmVar', 'fxScene', 'fxAuto', 'fxBeat', 'fxText', 'v3Rows', 'v3Asp', 'v3Warp', 'v3Spk', 'v3SpkR', 'v3SpkZ', 'flRes']);   // los que obligan a recalcular el modelo entero no van con la música
const MOD_IMG = ['barre', 'bright', 'black', 'hue', 'saturation', 'contrast', 'bloom', 'chroma', 'strobe', 'vignette', 'master'];
function famParams(p = cur) { return famAll(p).filter(q => !MOD_SKIP.has(q.k) && activa(q.k, p, MESA_K)); }
const MESA_K = new Set(MESA_PARAMS.map(q => q.k)); activosDef(DEFAULTS);
function famAll(p = cur) { const f = famOf(p); let L = { 'Nube 3D': CLOUD_PARAMS, 'Mesa': MESA_PARAMS, 'Mesa 2': MESA2_PARAMS, 'Vectors': VEC_PARAMS, 'Cuerpo': BODY_PARAMS, 'Flor 3D': FLOWER_PARAMS,
    'Estratos': STRATA_PARAMS, 'Long Movie': LONG_PARAMS, 'Cara 3D': HEAD_PARAMS, 'Crecer': GROW_PARAMS, 'Rostro 3D': FACE_PARAMS, 'Física': PHYS_PARAMS.filter(q => !q.m || q.m === (p.phMode || 'memb')),
    'Mosaico LED': MOSAIC_PARAMS, 'Flujo de color': CFLOW_PARAMS, 'Circuito': CIRC_PARAMS, 'Mundos': WORLD_PARAMS, 'Create': CREATE_PARAMS.concat(WORLD_PARAMS), 'Espectro': SPECTRO_PARAMS, 'Sintetizador': SYN_PARAMS, 'Partículas 3D': P3D_PARAMS, 'Lugares': DIO_PARAMS, 'Vector 3D': V3_PARAMS, 'Partículas3': Q3_PARAMS, 'Manos': MN_PARAMS, 'Doble': DL_PARAMS, 'Rayos X': RX_PARAMS, 'Motion Detect': MD_PARAMS, 'Pálpito': PP_PARAMS, 'Foto 3D': FO_PARAMS, 'Apariciones': AP_PARAMS, 'Cuerpo 3D': CU_PARAMS, 'Multicámara': MC_PARAMS, 'Nuevos': NV_PARAMS, 'Pixel 2': P2_PARAMS, 'Materia': MT_PARAMS, 'Esculturas': EU_PARAMS, 'IA': IA_PARAMS, 'Anémonas': AN_PARAMS, 'Ídolo': IO_PARAMS, 'Cordillera': CO_PARAMS, 'Recinto': RE_PARAMS, CB_PARAMS, 'Cabina': CB_PARAMS, 'Trazos': TZ_PARAMS, 'Filamentos': FL_PARAMS }[f] || PARAMS; if (isSkel(p)) L = SKEL_PARAMS; if (isTec(p)) L = TT_PARAMS; if (p.view === 'rings') L = RING_PARAMS.concat(MESA_PARAMS); if (p.view === 'head' && p.hdFx === 'mesh') L = MESH_PARAMS.concat(L); if (p.view === 'head' && p.hdFx === 'coche') L = RIDE_PARAMS;
  if (CON_MATE.has(p.view) && !isRide(p)) L = L.concat(CN_PARAMS); if (p.view === 'head' && !isRide(p)) L = L.concat(DN_PARAMS);
  if (p.view === 'long') L = L.filter(q => !q.fx || q.fx.includes(Math.round(p.lmFx || 0)));
  if (p.view === 'v3d') L = L.filter(q => !q.st || q.st.includes(Math.round(p.v3Style || 0)));
  return L.filter(q => q && q.min != null && q.max != null); }
for (const L of [MOSH_PARAMS, CN_PARAMS, DN_PARAMS, Q3_PARAMS, AP_PARAMS, CU_PARAMS, MC_PARAMS, NV_PARAMS, P2_PARAMS, EU_PARAMS, MT_PARAMS, PP_PARAMS, IA_PARAMS, AN_PARAMS, CO_PARAMS, IO_PARAMS, RE_PARAMS, CB_PARAMS, TZ_PARAMS, FO_PARAMS, MD_PARAMS, DL_PARAMS, RX_PARAMS, MN_PARAMS, TT_PARAMS, FL_PARAMS, V3_PARAMS, MESH_PARAMS, RING_PARAMS, DIO_PARAMS, PARAMS, CLOUD_PARAMS, MESA_PARAMS, MESA2_PARAMS, VEC_PARAMS, BODY_PARAMS, FLOWER_PARAMS, STRATA_PARAMS, LONG_PARAMS, HEAD_PARAMS, GROW_PARAMS, FACE_PARAMS, PHYS_PARAMS, MOSAIC_PARAMS, CFLOW_PARAMS, CIRC_PARAMS, WORLD_PARAMS, CREATE_PARAMS, SPECTRO_PARAMS, SYN_PARAMS, P3D_PARAMS, SKEL_PARAMS])
  for (const q of L || []) if (q && q.min != null && q.max != null && !MOD_INFO.has(q.k)) MOD_INFO.set(q.k, { r: (q.max - q.min) * 0.5, min: q.min, max: q.max, d: q.d, l: q.l });
function modTargets() { const own = famParams(), ownK = new Set(own.map(q => q.k));
  const img = MOD_IMG.filter(k => !ownK.has(k)).map(k => { const T = TARGETS.find(t => t.k === k); const I = MOD_INFO.get(k); return { k, l: (T || I || { l: k }).l }; });
  return [['Este efecto · ' + famUI(cur), own.map(q => ({ k: q.k, l: q.l, g: q.g }))], ['Flujo líquido y Mosh 3D', moshLista()], ['Imagen', img]]; }
// los dos filtros salen siempre (son de todos los presets); sus ajustes, solo con el filtro puesto
function moshLista() { return MOSH_PARAMS.filter(q => !q.opts && (q.k === 'lq' || q.k === 'mh' || activa(q.k, cur, MESA_K))); }
// «Otra semilla»: cualquier botón con data-semilla cambia ese mando por un número al azar
document.querySelectorAll('[data-semilla]').forEach(b => b.onclick = () => { const k = b.dataset.semilla; cur[k] = 1 + (Math.random() * 999 | 0); try { drawKnob(k); } catch {} dirty(); if (ALLP[k] || k === 'reSem') toast('Semilla ' + cur[k]); });
// ---------- franjas de audio de cada preset (bandas.js): bloque al final de la pestaña Preset de todos los efectos ----------
var bandas; const gBands = audio.bands.map(b => [...b]);
function useBands() { const b = cur && Array.isArray(cur.aBands) && cur.aBands.length === 3 ? cur.aBands : store.get('bands', gBands); audio.bands = b.map(x => [...x]); }
function bandNative() { return cur.view === 'rings' ? { list: RG_AUD, keys: ['rgABass', 'rgAMid', 'rgAHigh'] } : cur.view === 'head' && cur.hdFx === 'mesh' ? { list: FM_AUD, keys: ['fmABass', 'fmAMid', 'fmAHigh'] } : null; }
function modHosts() { return [$('mods'), ...document.querySelectorAll('.modlist')]; }
function buildMods() {
  if (bandas) { useBands(); bandas.build(); }
  const groups = modTargets();
  for (const el of modHosts()) { if (!el) continue; el.innerHTML = '';
    if (!(cur.mods || []).length && el.classList.contains('modlist')) { const n = document.createElement('p'); n.className = 'note'; n.textContent = 'Sin asignaciones: el efecto solo usa su reacción propia a la música.'; el.appendChild(n); }
    (cur.mods || []).forEach((m, i) => {
      const row = document.createElement('div'); row.className = 'mod';
      const s1 = document.createElement('select'); SOURCES.forEach(([k, l]) => { const o = document.createElement('option'); o.value = k; o.textContent = l; s1.appendChild(o); }); s1.value = m.s; s1.setAttribute('aria-label', 'Banda');
      const s2 = document.createElement('select'); s2.setAttribute('aria-label', 'Parámetro'); let has = false;
      for (const [gl, items] of groups) { if (!items.length) continue; const og = document.createElement('optgroup'); og.label = gl;
        for (const t of items) { const o = document.createElement('option'); o.value = t.k; o.textContent = t.l; og.appendChild(o); if (t.k === m.t) has = true; } s2.appendChild(og); }
      if (!has) { const T = TARGETS.find(t => t.k === m.t) || MOD_INFO.get(m.t); const o = document.createElement('option'); o.value = m.t; o.textContent = (T && T.l) || m.t; s2.prepend(o); }
      s2.value = m.t;
      const r = document.createElement('input'); r.type = 'range'; r.min = -1; r.max = 1; r.step = 0.01; r.value = m.a; r.setAttribute('aria-label', 'Cantidad');
      const o = document.createElement('output'); o.textContent = Math.round(m.a * 100) + '%';
      const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Quitar'); x.style.padding = '0';
      s1.onchange = () => { m.s = s1.value; dirty(); }; s2.onchange = () => { m.t = s2.value; dirty(); };
      r.oninput = () => { m.a = +r.value; o.textContent = Math.round(m.a * 100) + '%'; dirty(); };
      x.onclick = () => { cur.mods.splice(i, 1); buildMods(); dirty(); };
      const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '2px'; wrap.append(r, o);
      row.append(s1, s2, wrap, x); el.appendChild(row);
    });
  }
}
function addMod() { const own = famParams(), pick = [/bright|brillo|glow|resplandor/i, /amp|altura|relieve|width|grosor/i, /zoom|speed|velocidad|flow|flujo/i].map(re => own.find(q => re.test(q.k + ' ' + q.l))).find(Boolean) || own[0];
  const used = new Set((cur.mods || []).map(m => m.s)), s = ['low', 'mid', 'high', 'kick'].find(b => !used.has(b)) || 'low';
  (cur.mods ||= []).push({ t: pick ? pick.k : 'bright', s, a: 0.5 }); buildMods(); dirty(); }
$('addmod').onclick = addMod;
// ---------- panel apilable (tipo Lightroom) ----------
// Tres módulos: Biblioteca (presets y proyectos), Efecto (todo lo del preset que se ve, en una columna: los mandos de su efecto,
// la imagen y la música) y Escena (capas, cámara/fuente y audio). Ya no hay pestañas de efecto: el panel enseña siempre el efecto
// del preset actual, que se elige en el desplegable de arriba. Cada grupo se pliega por su cuenta y se recuerda.
const sheetBody = document.querySelector('#sheet .body');
(() => { const pane = document.createElement('section'); pane.className = 'pane'; pane.id = 'p-music';
  pane.dataset.lr = 1; sheetBody.appendChild(pane);
  bandas = new Bandas(pane, { audio, cur: () => cur, dirty, groups: modTargets, native: bandNative, useBands, label: k => (TARGETS.find(t => t.k === k) || MOD_INFO.get(k) || {}).l, preview: k => audio.test(k), fuerza: () => BANDA_F[cur.view] || null, knob: k => { try { drawKnob(k); } catch {} }, refresh: () => { try { markRings(); } catch {} try { markMesh(); } catch {} } }); })();
for (const id of ['p-params', 'p-source', 'p-audio']) sheetBody.appendChild($(id));
// filas de botones excluyentes → desplegable (o conmutador si son 2-3 opciones cortas); las paletas, solo con sus tiras de color
const DDL = { dlcns: 'Contorno', dldens: 'Dentro', hdcns: 'Contorno', hddens: 'Dentro', cucns: 'Contorno', facns: 'Contorno', dlcaras: 'Cara', dlescs: 'Escena', dlgras: 'Granos', dlplas: 'Plano', dlmats: 'Materia', dlpals: 'Colores', cucabs: 'Cabeza', cuformas: 'Cuerpo', cuests: 'Estilo', cupals: 'Colores', cusuelos: 'Suelo', cuencs: 'Encuadre', cuquiens: 'Quién lo mueve', cubailes: 'Qué baila', cuborras: 'Tu cuerpo', cuhilos: 'Detector aparte', cumanoss: 'Seguir las manos', cucaras: 'Seguir la cara', cumodelos: 'Detector del cuerpo', cumallas: 'Detalle de la malla', curess: 'Resolución', cuaas: 'Bordes suaves', nvpals: 'Color', p2modos: 'Mundo', p2pals: 'Colores', p2cortes: 'Banda nueva cada… (semicorcheas)', p2mallas: 'Malla', p2azares: 'Los recuadros cambian cada…', ppsrcs: 'Imagen', ppcols: 'Color', ppsents: 'Hacia dónde va', ppencs: 'Encuadre', mtmats: 'Materia', mtcols: 'Color', eufigs: 'Figura', eucuer: 'Por dentro', eugran: 'Granos', eupals: 'Color', euluz: 'Luz', euurn: 'Urna', iapals: 'Colores', iatejs: 'Tejido', iopals: 'Colores', copals: 'Colores', reescs: 'Composición', reformas: 'Cómo se forma', repals: 'Colores', cbpals: 'Colores', cbformas: 'Horizonte', cbtipos: 'Líneas', cbsoles: 'Sol', cbhexs: 'Hexágonos', cbfiltros: 'Filtro', cbrpals: 'Colores', cblentos: 'Velocidad', cbtrs: 'Cómo entran y salen', anpals: 'Colores', tztraz: 'Trazado', tzpals: 'Colores', mcdirs: 'Quién pincha', mcviss: 'Reparto', mcpasos: 'Paso', mcquiens: 'Qué cámara elige', appals: 'Colores', apsrcs: 'Sujeto', fomodes: 'Qué se ve', fosrcs: 'De dónde salen', q3syss: 'Sistema', q3pals: 'Paleta', mnstyles: 'Manos', filkinds: 'Materia', filviews: 'Forma', filpals: 'Paleta', v3srcs: 'Modelo', v3styles: 'Partículas', v3looks: 'Aspecto', v3dirs: 'Líneas', v3pals: 'Paleta', skstyles: 'Estilo', skbgs: 'Fondo', skaccs: 'Accesorios', skmodes: 'Juego', skauras: 'Auras', skcools: 'Movimiento chulo', p3modes: 'Modo', p3renders: 'Render', p3cby: 'Color según', p3pals: 'Paleta', p3shapes: 'Figura', views: 'Vista', pals: 'Paleta', blends: 'Mezcla', m2src: 'Fuente B', m2mode: 'Mezcla', m2wipe: 'Cortinilla', wmode: 'Retardo', wmirror: 'Espejo',
  nTape: 'Cinta', nLines: 'Líneas', lmorder: 'Orden', lmpals: 'Guion', lmfxs: 'Acabado', lmengs: 'Motor 3D', fxsrc: 'Cara', hdcaras: 'Quién es', hdmodes: 'Acabado', hdpals: 'Colores', grpats: 'Patrón',
  grpals: 'Paleta', grsrc: 'Fuente', grcam: 'Cámara', famode: 'Captura', faloop: 'Bucle', fadir: 'Líneas', fapals: 'Color', phmodes: 'Motor', mzpals: 'Paleta',
  cfpals: 'Paleta', cstyles: 'Estilo', ccstyles: 'Personajes', sxpals: 'Paleta', sxmodes: 'Color', sypals: 'Paleta', crpals: 'Paleta', crmodes: 'Trazo',
  ssrc: 'Relieve', fshapes: 'Forma', frender: 'Render', fcomp: 'Combinar', bmodes: 'Efecto', baxes: 'Eje', vmodes: 'Algoritmo', engines: 'Modelo' };
const isKbox = el => el && (el.classList.contains('kbox') || /(knobs|faders)$|^phk_/.test(el.id));
function swStrip(btn) { const w = document.createElement('span'); w.className = 'ddsw';
  if (btn) for (const e of btn.querySelectorAll('i[style], .swatch b')) { const x = document.createElement('b'); x.style.background = e.style.background; w.appendChild(x); }
  return w; }
function closeDD(menos) { document.querySelectorAll('.dd.open').forEach(x => { if (x !== menos) { x.classList.remove('open'); x.querySelector('.ddb').setAttribute('aria-expanded', 'false'); } }); }   // solo se abren en el panel los de colores
// Los colores (lo pidió el usuario): un desplegable pequeño con una línea de cuadraditos por paleta, sin capturas ni nombres.
// Cada uno de los demás grupos de opciones es una ficha con la captura de la que está puesta; al tocarla se abre una ventana a pantalla completa con la captura de
// todas. Las capturas están en v2/opts/<grupo>-<opción>.webp (tools/miniaturas/capturas.py); si falta alguna, sale su nombre (o su paleta) en grande.
const opSrc = (id, x) => 'opts/' + id.replace(/^(dl|hd|cu|fa)cns$/, 'cns').replace(/^(mu|pi)pasos$/, 'pasos').replace(/^hdcaras$/, 'dlcaras').replace(/^hddens$/, 'dldens') + '-' + slug(x.dataset.p || x.textContent) + '.webp';
function opImg(id, x) { const cae = () => { const d = document.createElement('i'), w = swStrip(x); d.className = 'optx'; if (w.children.length) d.append(w); else d.textContent = (x.dataset.p || x.textContent).trim(); return d; }; const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.onerror = () => im.replaceWith(cae()); im.src = x.dataset.img || opSrc(id, x); return im; }
function openOpc(c, label) { const box = $('pdrop'), grid = dropGrid(); dropMode = null; dropSub = null; box.innerHTML = ''; box.classList.add('sub'); box.classList.remove('adding'); grid.setAttribute('aria-label', label); let onEl = null;
  for (const x of [...c.children].filter(x => !x.id && !x.hidden)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pdc'; b.setAttribute('role', 'option'); const on = x.classList.contains('on'), t = document.createElement('span'); t.textContent = (x.dataset.p || x.textContent).trim(); b.setAttribute('aria-selected', on); if (on) { b.classList.add('on'); onEl = b; }
    b.append(opImg(c.id, x), t); b.onclick = () => { closeDrop(); if (!on) x.click(); }; grid.append(b); }
  box.append(...dropCab(''), grid); box.hidden = false; if (onEl) requestAnimationFrame(() => { grid.scrollTop = Math.max(0, onEl.offsetTop - grid.clientHeight / 2 + onEl.offsetHeight / 2); }); }
function ddify(id, label) {
  const c = $(id); if (!c || c.closest('.dd')) return;
  const prev = c.previousElementSibling, nx = c.nextElementSibling;
  if (prev && prev.matches('p.note') && !prev.id && prev.textContent.trim().length < 40) prev.remove();
  else if (prev && prev.tagName === 'H3' && (prev.textContent.trim().toLowerCase() === label.toLowerCase() || !nx || nx.tagName === 'H3' || isKbox(nx) || DDL[nx.id] || (nx.matches('p.note') && DDL[nx.nextElementSibling?.id]))) prev.remove();
  const dd = document.createElement('div'); dd.className = 'dd'; c.before(dd); dd.dataset.l = label;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ddb'; b.setAttribute('aria-haspopup', 'listbox'); b.innerHTML = '<span class="ddl"></span><span class="ddv"></span>'; b.firstChild.textContent = label; dd.append(b, c); c.classList.add('ddo');
  const tog = [...c.children].filter(x => x.id); if (tog.length) { const t = document.createElement('div'); t.className = 'btns'; t.append(...tog); dd.after(t); }
  let ult = null; const refresh = () => { const os = [...c.children].filter(x => !x.id), pal = os.some(x => x.dataset.p), tl = os.reduce((a, x) => a + x.textContent.trim().length, 0); dd.classList.toggle('pal', pal); dd.classList.toggle('seg', !pal && (os.length === 2 && tl <= 18 || os.length === 3 && tl <= 13));
    const on = os.find(x => x.classList.contains('on')), t = on ? (on.dataset.p || on.textContent).trim() : '—'; if (pal) { b.querySelector('img,.optx')?.remove(); b.lastChild.replaceChildren(swStrip(on)); b.setAttribute('aria-label', label + ': ' + t); for (const x of os) if (x.title !== x.dataset.p) { x.title = x.dataset.p; x.setAttribute('aria-label', x.dataset.p); } return; } if (ult === t) return; ult = t; b.querySelector('img,.optx')?.remove(); if (on) b.prepend(opImg(id, on)); b.lastChild.textContent = t; b.setAttribute('aria-label', label + ': ' + t); };
  b.onclick = e => { e.stopPropagation(); if (!dd.classList.contains('pal')) { closeDD(); openOpc(c, label); return; } const o = !dd.classList.contains('open'); closeDD(dd); dd.classList.toggle('open', o); b.setAttribute('aria-expanded', o); if (o) requestAnimationFrame(() => (c.querySelector('.on') || c).scrollIntoView({ block: 'nearest' })); };
  c.addEventListener('click', e => { if (dd.classList.contains('open') && e.target.closest('button')) setTimeout(() => closeDD(), 0); });
  new MutationObserver(refresh).observe(c, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); refresh();
}
// las fichas de opciones van lo primero de su panel (o del recuadro del que dependen, si solo sale en algún modo)
function opArriba(pane) { const G = new Map(); for (const d of pane.querySelectorAll('.dd:not(.seg)')) { let e = d.parentElement; while (e !== pane && !e.id) e = e.parentElement; if (!G.has(e)) G.set(e, []); G.get(e).push(d); }
  for (const [e, L] of G) { const g = document.createElement('div'); g.className = 'opg'; const sec = new Set(L.map(d => d.closest('.lr')).filter(Boolean)); g.append(...L.filter(d => d.classList.contains('pal')), ...L.filter(d => !d.classList.contains('pal'))); const t = [...e.children].find(x => x.classList.contains('topact')); if (t) t.after(g); else e.prepend(g);
    for (const s of sec) if (e.contains(s) && ![...s.querySelector('.lrb').children].some(x => !x.matches('.note:not([id])'))) { s.classList.add('vacia'); } } }
for (const [id, l] of Object.entries(DDL)) ddify(id, l);
// cada pestaña → grupos plegables: cada título abre un grupo; las explicaciones largas van juntas al final, en «Cómo funciona» (plegado)
function lrify(pane, title, keyBase = pane.id, nOpen = 2) {
  if (pane.dataset.lr) return; pane.dataset.lr = 1; let cs = null, n = 0; const help = [];
  const sec = t => mkSec(t, keyBase + '/' + t, n++ < nOpen);
  for (const kid of [...pane.children]) {
    if (kid.tagName === 'H3') { cs = sec(kid.textContent.trim()); kid.replaceWith(cs.s); continue; }
    if (kid.id === 'pptop' || (kid.tagName === 'INPUT' && kid.type === 'file')) continue;
    if (isKbox(kid) || kid.querySelector('.lr, h3')) { if (kid.querySelector('h3') && !kid.querySelector('.lr')) lrify(kid, title, keyBase, 0); cs = null; continue; }
    if (kid.matches('p.note') && !kid.id && kid.textContent.length > 150) { help.push(kid); continue; }
    if (!cs) { cs = sec(n === 0 ? title : kid.querySelector('input[type=color]') || kid.matches('.row:has(input[type=color])') ? 'Colores' : 'Más opciones'); kid.before(cs.s); }
    cs.b.appendChild(kid);
  }
  if (help.length) { const h = mkSec('Cómo funciona', keyBase + '/help', false); h.s.classList.add('help'); h.b.append(...help); pane.appendChild(h.s); }
  if (nOpen) mergeDup(pane);
}
function mergeDup(pane) { const seen = {}; const tt = s => s.querySelector('.lrh span').textContent.trim().toLowerCase();
  for (const s of [...pane.querySelectorAll('.lr')]) { if (s.closest('.phk')) continue; const t = tt(s), f = seen[t]; if (!f) { seen[t] = s; continue; }
    f.querySelector('.lrb').append(...s.querySelector('.lrb').childNodes); s.remove(); } }
const FXTAB = { 'Cuerpo 3D': 'cuer', 'Nube 3D': 'cloud', Mesa: 'mesa', 'Mesa 2': 'mesa2', Vectors: 'vec', Cuerpo: 'body', 'Flor 3D': 'flor', Estratos: 'strata', 'Long Movie': 'long', 'Cara 3D': 'head', Crecer: 'grow', 'Rostro 3D': 'face', Física: 'phys', 'Mosaico LED': 'mosaic', 'Flujo de color': 'cflow', Circuito: 'circ', Create: 'create', Mundos: 'world', Espectro: 'spectro', Sintetizador: 'synth', 'Partículas 3D': 'p3d', Lugares: 'dio', 'Vector 3D': 'v3d', Partículas3: 'q3', Manos: 'mn', 'Rayos X': 'rx', 'Doble': 'dl', Trazos: 'tz', Anémonas: 'an', 'Ídolo': 'io', Cordillera: 'co', Recinto: 're', Cabina: 'cb', IA: 'ia', Pálpito: 'pp', Materia: 'mt', Esculturas: 'eu', 'Pixel 2': 'p2', Nuevos: 'nv', Multicámara: 'mc', Apariciones: 'apar', 'Foto 3D': 'foto', 'Motion Detect': 'mdfx', Filamentos: 'fil' };   // panel de cada familia (p-…)
for (const [fam, tab] of Object.entries(FXTAB)) { const p = $('p-' + tab); if (p) { lrify(p, fam); opArriba(p); } }
$('p-params').dataset.lr = 1;
{ const pane = document.createElement('section'); pane.className = 'pane'; pane.id = 'p-mosh'; pane.dataset.lr = 1;
  pane.innerHTML = '<div class="topact"><div class="btns"><button type="button" id="lqon">Flujo líquido</button><button type="button" id="mhon">Mosh en 3D</button><button type="button" id="moshfijo" title="Sigue puesto al cambiar de preset">Fijo</button></div></div><div id="moshknobs"></div>';
  sheetBody.prepend(pane); buildKnobs('moshknobs', MOSH_PARAMS); $('lqon').onclick = () => moshPon('lq'); $('mhon').onclick = () => moshPon('mh');
  $('moshfijo').onclick = () => { moshFijo = !moshFijo; store.set('moshFijo', moshFijo); markMosh(); toast(moshFijo ? 'El filtro sigue puesto al cambiar de preset' : 'El filtro se queda solo en este preset'); }; markMosh(); }
lrify($('p-projects'), 'Proyectos'); lrify($('p-source'), 'Opciones', 'p-source', 1); lrify($('p-audio'), 'Audio', 'p-audio', 1);
{ const m = $('mods')?.closest('.lr'); if (m) m.hidden = true; }   // las asignaciones de música ya están en Efecto
// Visuales 2 · hoja de la capa: IN · Preset · Ajustes; el menú ☰ de la hoja lleva Proyectos, Audio, Salida y App
{ const mkPane = id => { const p = document.createElement('section'); p.className = 'pane'; p.id = id; sheetBody.appendChild(p); return p; };
  const sal = mkPane('p-salida'), ap = mkPane('p-app'), src = $('p-source');
  for (const s of [...src.querySelectorAll(':scope > .lr')]) { const k = s.dataset.key || ''; if (/Proyector/.test(k)) sal.appendChild(s); else if (!/\/Opciones$/.test(k)) ap.appendChild(s); }
  for (const s of [...sal.querySelectorAll('.lr'), ...ap.querySelectorAll(':scope > .lr')]) if (!s.classList.contains('open')) s.setOpen?.(true);
  mkPane('p-multi'); mkPane('p-pila'); const s2 = document.createElement('section'); s2.className = 'pane'; s2.id = 'p-src2'; src.before(s2); }
const MODS = { mando: ['p-mando'], local: ['p-local'], pila: ['p-pila'], proy: ['p-projects'], audio: ['p-audio'], salida: ['p-salida'], app: ['p-app'] };
const famPane = () => 'p-' + (FXTAB[famOf(cur)] || 'cloud');
let curSec = null, lastFamPane = null; const secScroll = {};
function paneIds(sec) { if (sec === 'fx') return [...paneIds('pre'), ...paneIds('aj')];   // todo lo del efecto (Preset y Ajustes)
  return sec === 'pre' ? ['p-mosh', famPane(), 'p-music'] : sec === 'multi' ? ['p-multi'] : sec === 'aj' ? [...(cur.view === 'rings' ? ['p-rings'] : []), 'p-params', ...(pfxHere() ? ['p-pfx'] : [])] : sec === 'src' ? ['p-src2', 'p-source'] : sec === 'md' ? ['p-md'] : sec === 'dmx' ? ['p-dmx'] : sec === 'map' ? ['p-map'] : MODS[sec] || []; }
function showSec(sec, boot) {
  if (curSec) secScroll[curSec] = sheetBody.scrollTop;
  if (!['src', 'pre', 'multi', 'aj', 'md', 'dmx', 'map', ...Object.keys(MODS)].includes(sec)) sec = 'pre';
  if (!boot) mapa?.alPanel(sec);   // con una zona del mapping elegida, Preset y Ajustes son los suyos; en las demás pestañas manda la escena
  curSec = sec; store.set('lrSec', sec); closeDD(); $('smenulist').hidden = true; $('smenu').classList.toggle('on', !!MODS[sec] || sec === 'aj');
  document.querySelectorAll('.secs button[data-sec], .smenu button').forEach(x => { x.classList.toggle('on', x.dataset.sec === sec); x.setAttribute('aria-selected', x.dataset.sec === sec); });
  const ids = paneIds(sec); document.querySelectorAll('#sheet .pane').forEach(p => p.classList.toggle('on', ids.includes(p.id)));
  if (sec === 'proy') renderProjects();
  if (sec === 'md' && !boot) { md?.pinta(); gtab?.pinta(); }
  if (sec === 'dmx' && !boot) dmx?.pinta();
  if (sec === 'map' && !boot) mapa?.pinta();
  if (sec === 'multi' && !boot) multi?.pinta();
  if (sec === 'pila' && !boot) pila?.pinta();
  if (!boot && dir.sucia && (sec === 'pre' || sec === 'aj')) { dir.sucia = false; refreshUI(); }   // la escena cambió sola mientras se miraba otra pestaña
  if (sec === 'src' && !boot) renderSrc2();   // al arrancar se pinta al final del módulo: necesita las capas, que se crean más abajo
  if (sec === 'pre' || sec === 'aj') { buildMods(); lastFamPane = sec + famPane() + (cur.view === 'rings' ? '+r' : '') + (pfxHere() ? '+p' : ''); if (cur.view === 'synth' && sec === 'pre') setTimeout(() => { try { drawPad(); } catch {} }, 60); }
  sheetBody.scrollTop = secScroll[sec] || 0;
}
// al cambiar de preset (desde arriba o con gestos) el módulo Efecto enseña el efecto nuevo
function syncFxPane() { if (curSec === 'md') { md?.pinta(); gtab?.pinta(); return; } if (curSec === 'src') { try { renderSrc2(); } catch {} return; } if (curSec !== 'pre' && curSec !== 'aj') return; const id = curSec + famPane() + (cur.view === 'rings' ? '+r' : '') + (pfxHere() ? '+p' : ''); if (id === lastFamPane) return; lastFamPane = id; closeDD();
  const ids = paneIds(curSec); document.querySelectorAll('#sheet .pane').forEach(p => p.classList.toggle('on', ids.includes(p.id))); sheetBody.scrollTop = 0;
  if (cur.view === 'synth') setTimeout(() => { try { drawPad(); } catch {} }, 60); }
document.querySelectorAll('.secs button[data-sec], .smenu button').forEach(b => b.onclick = () => showSec(b.dataset.sec));
$('smenu').onclick = e => { e.stopPropagation(); const m = $('smenulist'); m.hidden = !m.hidden; $('smenu').setAttribute('aria-expanded', !m.hidden); };
addEventListener('pointerdown', e => { if (!$('smenulist').hidden && !e.target.closest('#smenulist,#smenu')) $('smenulist').hidden = true; }, true);
showSec(store.get('lrSec', 'pre'), true);
// plegar o desplegar todos los grupos del módulo abierto
$('lrfold').onclick = () => { const L = [...document.querySelectorAll('#sheet .pane.on .lr:not([hidden])')]; if (!L.length) return;
  const any = L.some(x => x.classList.contains('open')); L.forEach(x => x.setOpen(!any)); closeDD(); if (any) sheetBody.scrollTop = 0; };
// ---------- ayuda (botón «?», a la izquierda de la ×) ----------
// Las explicaciones siguen escritas junto a lo que explican, pero no se ven en los paneles (clase «ay»): «?» junta las de la pestaña abierta.
// Los párrafos cortos (menos de 40 letras) son rótulos y se quedan; los que tienen id son avisos de estado y también.
const AY_ID = ['hdlmnote', 'wempty', 'projnote', 'gestlist'], AY_INI = ['lmstatus', 'hdstatus', 'fastatus', 'engine', 'rcstat'], ayIni = {};
function ayMarca(raiz) { for (const n of raiz.querySelectorAll('.note')) if (!n.id && n.textContent.trim().length >= 40) n.classList.add('ay'); }
for (const id of AY_ID) $(id)?.classList.add('ay'); for (const id of AY_INI) { const e = $(id); if (e) { ayIni[id] = e.innerHTML; e.textContent = ''; } }
ayMarca($('sheet')); ayMarca($('rcbox')); new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches('.note')) ayMarca(n.parentElement || sheetBody); else if (n.querySelector?.('.note')) ayMarca(n); } }).observe(sheetBody, { childList: true, subtree: true });
function ayuda() { const w = $('ayw'), b = $('aywb'); b.innerHTML = ''; const T = (t, L) => { if (!L.length) return; const h = document.createElement('h4'); h.textContent = t; b.append(h, ...L); }, P = html => { const p = document.createElement('p'); p.innerHTML = html; return p; };
  const grupos = new Map(), pon = (t, html) => { if (!grupos.has(t)) grupos.set(t, []); if (!grupos.get(t).includes(html)) grupos.get(t).push(html); }, nombre = { src: 'IN', pre: famUI(cur), multi: 'Multi', aj: 'Ajustes', md: 'Gente', dmx: 'DMX', map: 'Mapping', proy: 'Proyectos', mando: 'Mando a distancia', audio: 'Audio', salida: 'Salida (proyector)', app: 'App' }[curSec] || '';
  for (const id of paneIds(curSec)) { const p = $(id); if (!p) continue; for (const n of p.querySelectorAll('.ay')) { if (n.id === 'gestlist' || !n.innerHTML.trim()) continue; const o = n.closest('[hidden]'); if (o && p.contains(o)) continue; const g = n.closest('.lr:not(.help)'); pon(g ? g.querySelector('.lrh span').textContent : nombre, n.innerHTML); }
    for (const k in ayIni) { const e = $(k); if (e && p.contains(e)) pon(nombre, ayIni[k]); } }
  if (curSec === 'src') for (const n of $('rcbox').querySelectorAll('.ay')) pon('Cámaras de amigos', n.innerHTML);
  if (grupos.has(nombre)) { T(nombre, grupos.get(nombre).map(P)); grupos.delete(nombre); } for (const [t, L] of grupos) T(t, L.map(P));
  const g = document.createElement('div'); g.className = 'glist'; g.innerHTML = gestRows().map(([a, l]) => `<div><b>${a}</b><span>${l}</span></div>`).join(''); T('Con los dedos, sobre la imagen', [g]);
  T('Capas', [P('Arriba, la que se pinta encima; arrastra ⠿ para ordenar. Mantén el dedo en un preset del índice para ponerlo como capa nueva. Una capa sangrada hacia la derecha es la que recibe el efecto de la que tiene encima.')]);
  w.hidden = false; b.scrollTop = 0; }
$('ayb').onclick = e => { e.stopPropagation(); $('ayw').hidden ? ayuda() : $('ayw').hidden = true; }; $('aywx').onclick = () => { $('ayw').hidden = true; };
addEventListener('pointerdown', e => { const w = $('ayw'); if (!w.hidden && !w.contains(e.target) && !e.target.closest('#ayb')) w.hidden = true; }, true);
let pleg = false; function syncPanel() { if (!$('sheet').classList.contains('closed')) pleg = false; document.body.classList.toggle('panel', !$('sheet').classList.contains('closed')); }
// PLEGAR y CERRAR son dos cosas (el usuario lo quiere así, 25-dic-2026). La flecha del borde (Mapping y DMX) pliega: el panel se aparta y se sigue editando a pantalla completa.
// La × y el ☰ cierran: fuera contornos y barras, modo visualización. pliega(true) = plegar · pliega(false) = volver · pliega(null) = cerrar del todo
const abierto = () => !$('sheet').classList.contains('closed'), editaSec = s => curSec === s && (pleg || abierto());
function pliega(v) { pleg = v === true; $('sheet').classList.toggle('closed', v !== false); syncPanel(); asaVe(); }
$('close').onclick = () => pliega(null); $('menu').onclick = () => pliega(abierto() ? null : false);
const asa = $('asa'), asaVe = () => { const h = !(editaSec('map') && mapa?.hay() || editaSec('dmx') && dmx?.hay()) || document.body.classList.contains('escan'), p = !abierto(); if (asa.hidden !== h) asa.hidden = h; if (asa.dataset.p !== String(p)) { asa.dataset.p = p; asa.textContent = p ? '‹' : '›'; asa.setAttribute('aria-label', p ? 'Volver al panel' : 'Plegar el panel y seguir editando'); } };
asa.onclick = () => pliega(abierto()); setInterval(asaVe, 300);
new MutationObserver(syncPanel).observe($('sheet'), { attributes: true, attributeFilter: ['class'] });
for (const [id, key, def] of [['atk', 'attack', 0.6], ['rel', 'release', 0.6], ['gate', 'gate', 0.05]]) {
  audio[key] = store.get(key, def); $(id).value = audio[key]; $(id + 'v').textContent = (+audio[key]).toFixed(2);
  $(id).oninput = () => { audio[key] = +$(id).value; $(id + 'v').textContent = audio[key].toFixed(2); store.set(key, audio[key]); };
}
$('camgo').onclick = async () => { try { await startCamera(); toast('Cámara activa'); } catch (e) { toast('Cámara no disponible: ' + e.message); } };
$('cams').onchange = () => { if (camStream) startCamera().catch(e => toast(e.message)); };
$('filego').onclick = () => $('file').click();
$('file').onchange = async () => { const f = $('file').files[0]; if (f) { try { await openFile(f); hideStart(); } catch (e) { toast('No se pudo abrir: ' + e.message); } } };
$('mirror').onchange = () => { cur.mirror = $('mirror').checked; dirty(); };
let tvMode = store.get('tv', false); $('tv').checked = tvMode; $('tv').onchange = () => { tvMode = $('tv').checked; store.set('tv', tvMode); poke(); };
$('hudchk').onchange = () => { document.querySelector('.hud').style.display = $('hudchk').checked ? '' : 'none'; };
$('fpscap').value = String(fpsCap); $('fpscap').onchange = () => { fpsCap = +$('fpscap').value; store.set('fpsCap', fpsCap); };
$('autoq').checked = autoQ; $('autoq').onchange = () => { autoQ = $('autoq').checked; qAuto = 1; self.__justo = 0; store.set('autoQ', autoQ); };
$('nitchk').checked = nitidez; $('nitchk').onchange = () => { nitidez = $('nitchk').checked; store.set('nitidez', nitidez); };
// lo que ha medido Registro en este aparato: los seis que peor van
function pintaRend() { const L = registro.peores().filter(q => q.v === registro.ver && q.s >= 5).slice(0, 6), B = $('rendl'); B.textContent = ''; for (const q of L) { const k = q.fps / q.m, c = k < 0.75 ? 'mal' : k < 0.92 || q.ti > 6 ? 'reg' : ''; for (const [e, t] of [['b', q.k], ['i', Math.round(q.fps) + ' fps'], ['i', q.ti + ' %']]) { const x = document.createElement(e); x.textContent = t; x.className = c; B.append(x); } } }
setInterval(() => { if ($('rendcopia').offsetParent) pintaRend(); }, 2500);
$('rendcopia').onclick = async () => { const n = navigator, g = (() => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch { return ''; } })(); const t = registro.informe([n.userAgentData?.model || '', g, 'memoria ' + (n.deviceMemory || '?') + ' GB', 'núcleos ' + n.hardwareConcurrency, 'pantalla ' + innerWidth + '×' + innerHeight + ' ×' + devicePixelRatio, 'calidad ' + quality, 'nitidez ' + nitidez, 'límite ' + fpsCap, foco?.informe() || 'sin foco', LF ? 'app Android ' + (LF.version?.() || '') : 'navegador'].join(' · ')); try { await n.clipboard.writeText(t); toast('Informe copiado: pégaselo a Claude'); } catch { toast('No se pudo copiar'); } };
$('quality').value = quality; $('qualityv').textContent = Math.round(quality * 100) + '%';
$('quality').oninput = () => { quality = +$('quality').value; $('qualityv').textContent = Math.round(quality * 100) + '%'; store.set('quality', quality); };
// proyector por cable (app Android): ⛶ manda los visuales al proyector y el teléfono se queda con los controles
const APK = 'https://github.com/rafaelrr1981/visuales-fiesta/releases/download/android/LeaFar-Visuals.apk';
// la app Android instalada es más antigua que la publicada (el icono y lo nativo van dentro del instalador; la web se pone al día sola). Sube APK_V al número de compilación cada vez que cambie android/app
const APK_V = 18;
function avisaApk() { let v = 0; try { v = +(LF?.version?.() || '').split('.').pop() || 0; } catch {} if (!v || v >= APK_V || Date.now() - store.get('apkNo', 0) < 864e5) return; const e = $('apkav'); $('apkavt').textContent = 'App nueva, con el icono de LEA-FAR'; e.hidden = false; $('apkavb').onclick = () => { e.hidden = true; store.set('apkNo', Date.now()); location.href = APK; }; $('apkavx').onclick = () => { e.hidden = true; store.set('apkNo', Date.now()); }; }
{ const t = setInterval(() => { if (document.getElementById('start')) return; clearInterval(t); setTimeout(avisaApk, 1500); }, 1000); }
const proj = new Projector(canvas, {
  toast,
  state(on, p) { document.body.classList.toggle('proj', on); if (on) { const z = p.size(); document.body.style.setProperty('--pa', (z.w / z.h).toFixed(4)); document.body.classList.remove('hidden'); }
    $('fs').classList.toggle('on', on); $('fs').setAttribute('aria-label', on ? 'Dejar de proyectar' : 'Pantalla completa');
    $('projbadge').textContent = !on ? '' : p.mode === 'jpeg' ? '● EN EL PROYECTOR (modo básico)' : p.live ? '● EN EL PROYECTOR' : '● CONECTANDO CON EL PROYECTOR…'; },
});
$('projnote').innerHTML = LF ? 'Conecta el proyector por USB-C → HDMI (si el teléfono pregunta, elige duplicar la pantalla, no DeX) y pulsa ⛶: los visuales salen solo por el proyector y el teléfono se queda con los controles y una vista previa. Vuelve a pulsar ⛶ para dejar de proyectar. Deja la app abierta en el teléfono mientras proyectas.'
  : 'En Android el navegador solo puede duplicar la pantalla por HDMI. Para mandar los visuales al proyector y quedarte con los controles en el teléfono (como la galería o el reproductor de vídeo), instala la app <a href="' + APK + '">Lea-Far Visuals para Android (.apk)</a>: es esta misma web, siempre actualizada.';
$('fs').onclick = async () => {
  if (proj.on) { proj.stop(); return; }
  if (!LF && screen.isExtended) { proj.start(); return; }   // ordenador con el proyector como segunda pantalla: los visuales allí y los controles aquí
  if (LF) { if (proj.available) proj.start(); else { try { LF.immersive(!LF.isImmersive()); } catch {} toast('No hay proyector conectado: conéctalo por USB-C → HDMI y vuelve a pulsar ⛶'); } return; }
  try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); try { await screen.orientation.lock?.('landscape'); } catch {} } }
  catch { toast('Pantalla completa no disponible aquí'); }
};

// ocultar controles (modo TV) y gestos sobre la imagen
let idleT; function poke() { document.body.classList.remove('hidden'); clearTimeout(idleT); if (tvMode && !proj.on) idleT = setTimeout(() => { document.body.classList.add('hidden'); $('sheet').classList.add('closed'); }, 3000); }
// tocar la imagen ya no muestra los controles por sí solo: lo decide el toque (los gestos no deben destapar la interfaz)
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, e => { if (e.target !== canvas) poke(); }, { passive: true }));

// ---------- gestos táctiles sobre la imagen ----------
const ALLP = {};
for (const L of [MOSH_PARAMS, CN_PARAMS, DN_PARAMS, Q3_PARAMS, AP_PARAMS, CU_PARAMS, MC_PARAMS, NV_PARAMS, P2_PARAMS, EU_PARAMS, MT_PARAMS, PP_PARAMS, IA_PARAMS, AN_PARAMS, CO_PARAMS, IO_PARAMS, RE_PARAMS, CB_PARAMS, TZ_PARAMS, FO_PARAMS, MD_PARAMS, DL_PARAMS, RX_PARAMS, MN_PARAMS, TT_PARAMS, FL_PARAMS, V3_PARAMS, MESH_PARAMS, RING_PARAMS, DIO_PARAMS, P3D_PARAMS, SKEL_PARAMS, WORLD_PARAMS, CREATE_PARAMS, SPECTRO_PARAMS, SYN_PARAMS, CIRC_PARAMS, MESA_PARAMS, MESA2_PARAMS, VEC_PARAMS, BODY_PARAMS, FLOWER_PARAMS, STRATA_PARAMS, CFLOW_PARAMS, MOSAIC_PARAMS, PHYS_PARAMS, FACE_PARAMS, GROW_PARAMS, HEAD_PARAMS, LONG_PARAMS, PARAMS])
  for (const p of L) if (!ALLP[p.k]) ALLP[p.k] = { ...p, d: p.d ?? DEFAULTS[p.k] };
ALLP.gYaw = { k: 'gYaw', l: 'Girar', min: -180, max: 180, d: 0 }; ALLP.gPit = { k: 'gPit', l: 'Inclinar', min: -80, max: 80, d: 0 }; ALLP.gZoom = { k: 'gZoom', l: 'Zoom', min: 0.4, max: 3, d: 1 };   // giro con el dedo en los motores que no tenían mando propio
ALLP.tbar = { k: 'tbar', l: 'T-BAR', min: 0, max: 1, d: 1 }; ALLP.m2t = { k: 'm2t', l: 'T-BAR', min: 0, max: 1, d: 0 };
let gestOn = store.get('gestos3', true);   // clave nueva (22-dic-2026): vuelve a estar encendido para todos
const gs = { slot: null, base: 0, seekT: 0 };
const vidMode = () => lm.player && lm.M && (cur.view === 'long' || lm.src) ? 'montage' : srcKind === 'file' && !image && video.src && !lm.src ? 'file' : null;
// DMX: la pestaña y las luces (dmx-ui.js, dmx.js, dmx-lee.js y dmx-salida.js)
var gtab = null;
var dmx = montaDMX({ $, store, toast, canvas, gl, kv, sec: mkSec, visible: () => editaSec('dmx'), abierto, pliega, deshaz: (m, f) => ltUndo(m, f),
  dope: () => { const o = dir.oi; return { on: dir.on && !!audio.src, estado: o.estado, t: o.t, desde: o.desde, u: o.u, fase: o.fase, pulso: o.pulso, bpm: o.bpm }; }, sonido: () => { if (!window.__lv) return audio.sources; const [low, mid, high, kick] = window.__lv(performance.now() / 1000); return { low, mid, high, kick }; }, paleta: () => cur.palette });
// Motion Detect: la pestaña y el motor (motion-ui.js y motion.js)
var md = montaMotion({ $, sec: mkSec, pide: () => typeof layers !== 'undefined' && !!layers && layers.some(L => L.pp && L.visible !== false && !L.removed && (L.kind === 'main' ? escSrc : L.ctx?.input?.type) !== 'gente'), store, slug, toast, cur: () => cur, dirty, info: k => ALLP[k], mandos: () => modTargets(), curSpec: () => curSpec(), hay: () => hasSource || !!escSrc, src: () => (typeof mcui !== 'undefined' && mcui && mcui.srcMD()) || (escSrc ? (Gente.pide = performance.now(), FU?.el || null) : null) || (hasSource ? (image || video) : null), camara: () => startCamera(camFacing || 'environment'), dope: () => dirPulsa(),
  presets: () => all().filter(isMd).map(p => p.name), elige: n => selectPreset(all().findIndex(p => p.name === n)), salta: d => { const f = famOf(cur), L = all(), n = L.length; let i = curIdx; do i = (i + d + n) % n; while (famOf(L[i]) !== f && i !== curIdx); selectPreset(i); },
  vistas: () => { const w = p => p && (p.view === 'escu' && (Math.round(p.euFig || 0) === 1 || p.euManos > 0.01) ? 'apar' : p.view); return typeof layers === 'undefined' || !layers ? [w(cur)] : [w(cur), ...layers.filter(L => L.visible !== false && !L.removed).map(L => L.kind === 'main' ? w(mainCur()) : L.ctx && w(L.ctx.cur))]; }, visible: () => curSec === 'md' && !$('sheet').classList.contains('closed'), aviso: (a, b) => ghud(a || 'Gesto', b || '') });
const GEN_G = new Set(['gYaw', 'gPit', 'gZoom', 'contrast', 'saturation', 'bloom', 'kaleido', 'barre', 'barreV', 'black', 'hue', 'crLo']);   // valen en cualquier familia
const specOf = p => { const L = new Set(famAll(p).map(q => q.k)); return gestureSpec(isSkel(p) ? 'Esqueletos' : famOf(p), p, p === cur ? vidMode() : null, k => !!ALLP[k] && (L.has(k) || GEN_G.has(k)) && activa(k, p, MESA_K)); };
let specC = null; const curSpec = () => { const t = performance.now(), v = vidMode(); if (!specC || specC.p !== cur || specC.v !== v || t - specC.t > 400) specC = { p: cur, v, t, s: specOf(cur) }; return specC.s; };
const gval = k => cur[k] ?? ALLP[k]?.d ?? 0;
function syncParam(k) {
  const v = cur[k], p = ALLP[k]; if (knobUI[k]) drawKnob(k);
  const r = $('prm-' + k); if (r) { r.value = v; if (r.previousElementSibling) r.previousElementSibling.textContent = fmt(p, v); }
  if (k === 'tbar' || k === 'm2t') $(k).value = v; if (k === 'm2t') take = null;
}
// el aviso de cualquier gesto sin menú: siempre arriba, en el centro de lo que se ve (si el panel está abierto, del trozo que deja libre). Lo pidió el usuario, 30-dic-2026
function ghud(label, value, f, z) { if (!gs.menu) dz.avisa(label, value, f, z, gs.live); }
function dzZona(e) { const s = $('sheet'), x = s.classList.contains('closed') ? innerWidth : Math.max(90, innerWidth - s.offsetWidth); e.style.setProperty('--dzx', Math.round(x / 2) + 'px'); e.style.setProperty('--dzw', Math.round(x - 14) + 'px'); }
const cero = p => p.min < 0 && p.max > 0 ? -p.min / (p.max - p.min) : 0;
function showParam(k, l) { const p = ALLP[k]; ghud(l || p.l, LUZ_SITIO.has(k) ? Math.round(cur[k]) + '°' : kfmt(p, cur[k]), (cur[k] - p.min) / (p.max - p.min), cero(p)); }
// Recinto: el pellizco acerca hacia donde están los dedos y mantener y arrastrar mueve el visor, los dos sin topes
function visor(r, x, y) { const e = R && R.reci; if (!e) return; const z = e.pellizca(r, x, y); ghud('Zoom', z >= 1e4 ? '×10' + [...String(Math.round(Math.log10(z)))].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('') : '×' + (z < 0.1 ? z.toPrecision(1) : z < 10 ? z.toFixed(1) : Math.round(z)).toString().replace('.', ','), Math.max(0, Math.min(1, (Math.log2(z) + 3) / 9))); }
function gApply(slot, g, d) {
  const p = ALLP[slot.k], span = p.max - p.min, sg = slot.inv ? -1 : 1, b = gs.base; let v;
  if ((g === 'r2' || g === 'r3') && slot.k === 'hue') v = b + d * 180 / Math.PI * 1.25;   // girar los dedos = girar el color (un grado por grado)
  else if (g === 'r2' || g === 'r3') v = b + d / Math.PI * span * 0.9;                                       // media vuelta de muñeca ≈ todo el recorrido                                        // media vuelta de muñeca ≈ media vuelta de color
  else if (g[0] === 'p') v = slot.mul ? (slot.inv ? b / d : b * d) : b + Math.log2(d) * span * 0.6 * sg;
  else if (slot.st) v = b + Math.trunc(d / slot.st) * sg;                                  // a saltos (escenas)
  else v = b + d * span * (g[1] === '1' && g[0] === 'v' ? 1.1 : 1) * sg;
  v = slot.wrap || LUZ_SITIO.has(slot.k) ? ((v - p.min) % span + span) % span + p.min : Math.min(p.max, Math.max(p.min, v));
  if (p.step >= 1) v = Math.round(v);
  cur[slot.k] = v; syncParam(slot.k); showParam(slot.k, slot.luz && LUZ_SITIO.has(slot.k) ? 'De dónde viene la luz' : '');
}
const tfmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function scrub(d, end) {
  const vm = vidMode(), now = performance.now();
  if (vm === 'montage') { const M = lm.M, span = Math.min(60, Math.max(8, M.total * 0.5)), t = ((gs.base + d * span) % M.total + M.total) % M.total;
    if (end || now - gs.seekT > 80) { gs.seekT = now; lm.player.seek(t); } ghud(d < 0 ? '◀◀ Rebobinar' : 'Avanzar ▶▶', tfmt(t) + ' / ' + tfmt(M.total), t / M.total); return; }
  if (vm === 'file' && video.duration) { const T = video.duration, span = Math.min(60, Math.max(8, T * 0.5)), t = Math.min(T - 0.05, Math.max(0, gs.base + d * span));
    if (end || now - gs.seekT > 70) { gs.seekT = now; video.currentTime = t; } ghud(d < 0 ? '◀◀ Rebobinar' : 'Avanzar ▶▶', tfmt(t) + ' / ' + tfmt(T), t / T); }
}
function playPause() {
  const vm = vidMode();
  if (vm === 'montage') { $('lmplay').click(); ghud('Montaje', lm.player && lm.player.playing ? '▶ Reproducir' : '❚❚ Pausa'); return; }
  if (vm === 'file') { if (video.paused) video.play().catch(() => {}); else video.pause(); ghud('Vídeo', video.paused ? '❚❚ Pausa' : '▶ Reproducir'); }
}
function resetGestures() {
  const orig = all()[curIdx] || {}, sp = curSpec();
  for (const g of ['v1', 'h1', 'p2', 'p3', 'v2', 'h2', 'v3', 'r2', 'r3']) { const k = sp[g] && sp[g].k; if (!k) continue; cur[k] = orig[k] ?? ALLP[k]?.d ?? cur[k]; syncParam(k); }
  if (sp.xy1?.act === 'cam') for (const k of [sp.xy1.x, sp.xy1.y]) if (k) { cur[k] = orig[k] ?? ALLP[k]?.d ?? 0; syncParam(k); }
  if (isRe(cur) && R?.reci) cur.reVuelve = 1 + (Math.random() * 999 | 0); dirty(); ghud('Gestos', 'Valores del preset');
}
// leyenda: qué hace cada gesto en el preset abierto (panel y al mantener pulsado)
function gestRows() {
  const sp = curSpec(), N = GESTURE_NAMES, lab = s => s.act === 'cam' ? 'Girar el elemento 3D' : s.act === 'scrub' ? 'Rebobinar / avanzar' : s.act === 'visor' ? 'Zoom hacia los dedos' : ALLP[s.k]?.l || s.k;
  const rows = [['Un toque', 'Abre el menú de ajustes; otro toque lo cierra'], ['Con el menú, 1 dedo ↕', 'Elegir el ajuste'], ['Con el menú, 1 dedo ↔', 'Cambiar su valor']];
  if (sp.xy1) rows.push(['Mantener 1 s y mover', sp.xy1.act === 'mix' ? 'Mezclador de las 4 esquinas (A·B·C·D)' : sp.xy1.act === 'visor' ? 'Mover el visor: hacia donde vayas, se construye' : sp.xy1.act === 'p3' ? 'Atraer o repeler las partículas' : 'Girar el elemento 3D']);
  if (ltOn) rows.push(['Mantener 3 s', 'Menú de la capa: mover, girar, tamaño, opacidad, fusión y eliminar']);
  rows.push(['Dos toques', 'Mostrar u ocultar los botones']);
  for (const g of ['h1', 'v1', 'h2', 'v2', 'v3', 'r2', 'p2', 'p3', 'r3']) if (sp[g]) rows.push([N[g], lab(sp[g])]);
  rows.push([N.t2, sp.t2 === 'play' ? 'Reproducir / pausa' : 'Volver a los valores del preset']);
  return rows;
}
function renderGestList() {
  const html = gestRows().map(([g, l]) => `<div><b>${g}</b><span>${l}</span></div>`).join('');
  $('gestlist').innerHTML = html; $('gestchk').checked = gestOn;
}
window.__dir = dir; window.__R = () => R; window.__g = { ff: cv => fullFace(cv), cur: () => cur, spec: () => curSpec(), specs: () => all().map(p => { const s = specOf(p); return [p.name, isSkel(p) ? 'Esqueletos' : famOf(p), Object.fromEntries(Object.entries(s).map(([g, x]) => [g, typeof x === 'string' ? x : x.k || x.act]))]; }), sel: i => selectPreset(i), names: () => all().map(p => p.name), vid: () => ({ t: video.currentTime, paused: video.paused }), gest: () => gest, R: () => R,
  wAdd: async (kind, url) => { const b = await (await fetch(url)).blob(); await addWorldItem(kind, await fileCanvas(b)); return wItems.map(i => [i.type, i.sub || i.cat, i.name]); }, wItems: () => wItems };   // para las pruebas automáticas
$('gestchk').onchange = () => { gestOn = $('gestchk').checked; store.set('gestos3', gestOn); if (!gestOn) dz.cierra(); };
// mezclador sobre la imagen: ligero mientras se arrastra (solo los valores), y al soltar se refresca el panel
function padLive() { const { x, y } = syPad, w = [(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y], top = w.indexOf(Math.max(...w));
  for (const q of SYN_PARAMS) cur[q.k] = q.step ? syCorners[top][q.k] : w.reduce((s, wi, i) => s + wi * syCorners[i][q.k], 0);
  for (const k of SYCOL) cur[k] = xh([0, 1, 2].map(c => w.reduce((s, wi, i) => s + wi * hx(syCorners[i][k])[c], 0)));
  cur.syMod = clone(syCorners[top].syMod); cur.syPal = ''; }
function mixHud() { const { x, y } = syPad, w = [(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y];
  ghud('Mezclador', w.map((v, i) => 'ABCD'[i] + ' ' + Math.round(v * 100)).join(' · '), x); }
var mandoToca = false;   // el toque viene del mando a distancia: no abre ni esconde los menús
const gest = new Gestures(canvas, ev => {
  if (ev.type === 'tap') {
    if (ev.n === 2) { const sp = curSpec(); if (sp.t2 === 'play') playPause(); else if (gestOn) resetGestures(); return; }
    if (ev.n !== 1) return; if (gs.traga != null) { gs.traga = null; return; }   // ese toque solo cerraba la ventana de presets
    const r = canvas.getBoundingClientRect(), fx = (ev.x - r.left) / r.width, fy = (ev.y - r.top) / r.height, oculto = document.body.classList.contains('hidden');
    if (!dz.on && isWorld(cur) && R && R.world) { const res = R.world.hit(fx, fy); if (res) { if (res.remove) removeWorldItem(res.remove.id); return; } }
    if (mandoToca) return;   // el mando tiene su propio menú
    if (!$('sheet').classList.contains('closed')) { $('sheet').classList.add('closed'); return; }
    if (!gestOn) { menusVe(); return; }
    // dos toques seguidos: los botones de la app aparecen o se esconden. El primero abre el menú sin esperar, para que responda al momento
    if (ev.t - (gs.tapT || 0) < 330) { gs.tapT = 0; dz.cierra(); menusVe(); return; } gs.tapT = ev.t;
    if (dz.on) { dz.toca(ev.x, ev.y); return; }
    if (oculto && fy < 0.09) { poke(); return; }   // con los botones escondidos, tocar donde estaban los trae de vuelta
    // Pixel FX encendido y el panel escondido: el toque lanza el efecto donde está el dedo (el menú sale igual al deslizar)
    if (oculto && pfxHere() && pfxCfg.tap && pfxCfg.on) { pfxFire(pfxCfg.pick, fx, fy); return; }
    dz.abre(ev.x, ev.y); return;
  }
  gs.traga = null; if (ev.type === 'hold') { if (gestOn && !(R && R.world && R.world.drag)) try { navigator.vibrate?.(10); } catch {} return; }
  if (ev.type === 'holdend') return;
  if (ev.type === 'wheel') { if (!gestOn) return; const s = curSpec().p2; if (s && s.act === 'visor') { visor(ev.s); return; } if (!s || !s.k) return; gs.base = gval(s.k); gApply(s, 'p2', ev.s); dirty(); return; }
  const g = ev.g;
  if (ev.type === 'start') gs.live = true;
  if (ev.type === 'end') { gs.live = false; dz.avisaFin(); }
  if (!gestOn) return;
  if (ev.type === 'start' && R && R.world && R.world.drag) { gs.slot = null; return; }   // arrastrando algo en un mundo
  if (ev.type === 'start' && solDrag) { gs.slot = null; return; }   // arrastrando el sol de Cabina
  if (ev.type === 'start') {
    if ((g === 'v1' || g === 'h1') && (dz.on || dz.sigue())) { gs.slot = null; dz.empieza(g === 'v1' ? 'v' : 'h', gest.b.cx, gest.b.cy); return; }   // menú de deslizar
    const s = curSpec()[g]; gs.slot = s || null; if (!s) return;
    if ((g === 'v1' || g === 'h1') && cur.view === 'cflow' && cur.cfFinger) { gs.slot = null; return; }   // pintando con el dedo
    if (s.act === 'scrub') { const vm = vidMode(); gs.base = vm === 'montage' ? lm.player.lastTau : video.currentTime; scrub(0); return; }
    if (s.act === 'mix') { gs.base = { ...syPad }; mixHud(); return; }
    if (s.act === 'visor') { dz.cierra(); gs.base = g === 'p2' ? 1 : [0, 0]; const r = gest.el.getBoundingClientRect(); gs.foco = [(gest.b.cx - r.left) / r.width, (gest.b.cy - r.top) / r.height]; return; }
    if (s.act === 'cam') { dz.cierra(); gs.base = [s.x && gval(s.x), s.y && gval(s.y)]; if (s.p3) { const r = gest.el.getBoundingClientRect(); gs.p3 = [(gest.b.cx - r.left) / r.width, (gest.b.cy - r.top) / r.height]; Object.assign(p3T, { x: gs.p3[0], y: gs.p3[1], on: true }); } return; }
    if (s.act === 'p3') { const r = gest.el.getBoundingClientRect(); gs.base = { x: (gest.b.cx - r.left) / r.width, y: (gest.b.cy - r.top) / r.height }; Object.assign(p3T, gs.base, { on: true }); return; }
    if (s.k === 'fxScene' && cur.hdFx && R && R.head && R.head.fx) { cur.fxScene = R.head.fx.lastSP = R.head.fx.sc; }   // las escenas siguen desde la que se ve
    gs.base = gval(s.k); if (cur[s.k] === undefined) cur[s.k] = gs.base; showParam(s.k, s.luz && LUZ_SITIO.has(s.k) ? 'De dónde viene la luz' : ''); return;
  }
  if (dz.S) { dz.mueve(ev.dx, ev.dy); if (ev.type === 'end') dz.acaba(); return; }
  const s = gs.slot; if (!s) return;
  if (s.act === 'scrub') { scrub(ev.d, ev.type === 'end'); return; }
  if (s.act === 'p3') { if (ev.type === 'end') { gs.slot = null; p3T.on = false; return; } p3T.x = gs.base.x + ev.d[0]; p3T.y = gs.base.y + ev.d[1]; return; }
  if (s.act === 'visor') { if (ev.type === 'end') { gs.slot = null; return; } if (g === 'p2') { visor(ev.d / gs.base, ...gs.foco); gs.base = ev.d; } else { R?.reci?.mueve(ev.d[0] - gs.base[0], ev.d[1] - gs.base[1]); gs.base = [...ev.d]; } return; }
  if (s.act === 'cam') { if (ev.type === 'end') { gs.slot = null; if (s.p3) p3T.on = false; dirty(); return; } if (s.p3) { p3T.x = gs.p3[0] + ev.d[0]; p3T.y = gs.p3[1] + ev.d[1]; }
    const D = Array.isArray(ev.d) ? ev.d : [ev.d, 0]; [s.x, s.y].forEach((k, i) => { if (!k) return; const p = ALLP[k], n = p.max - p.min; let v = gs.base[i] + D[i] * n * (i ? 0.7 : n >= 300 ? 0.75 : 0.9); if (!i && n >= 300) v = p.min + ((v - p.min) % n + n) % n; cur[k] = Math.max(p.min, Math.min(p.max, v)); syncParam(k); });
    const k = s.x || s.y, q = ALLP[k], gr = v => q.max - q.min > 20 ? Math.round(v) + '°' : (+v).toFixed(2); ghud('Girar', [s.x, s.y].filter(Boolean).map(k => gr(cur[k])).join(' · '), (cur[k] - q.min) / (q.max - q.min), cero(q)); return; }
  if (s.act === 'mix') { if (ev.type === 'end') { gs.slot = null; padMix(); return; } syPad = { x: Math.max(0, Math.min(1, gs.base.x + ev.d[0] * 1.3)), y: Math.max(0, Math.min(1, gs.base.y + ev.d[1] * 1.3)) }; padLive(); mixHud(); return; }
  gApply(s, g, ev.d);
  if (ev.type === 'end') { gs.slot = null; dirty(); }
});
gest.freeHold = () => gestOn && !dz.on && !dz.sigue() && !!curSpec().xy1; gest.uno = () => dz.on ? 2 : dz.sigue() ? 1 : 0; gest.lado = () => dz.sigue() ? 1.12 : 1;   // el dedo libre del preset (mezclador, atraer partículas, girar la cámara) es «mantener y arrastrar»

// ---------- menú de deslizar (como Snapseed; deslizar.js, el mismo que usa el mando a distancia) ----------
// Un toque en la imagen lo abre; dedo ↕ elige el ajuste, ↔ lo cambia y al levantar se cierra. Con el menú cerrado, un dedo ↔ gira el objeto y ↕
// es la velocidad (gestures.js). Se recuerda el último ajuste de cada familia.
var snapSel = store.get('snapSel', {}) || {};
// temperatura, tono, saturación y contraste ya no salen en el menú de deslizar (lo pidió el usuario, 30-dic-2026); siguen en el panel
const SNAP_IMG = ['barre', 'black', 'bloom', 'vignette', 'chroma'], SNAP_FUERA = /^(Tono|Saturación|Contraste|Temperatura)( \(.*\))?$/;
const PIMG = Object.fromEntries(PARAMS.filter(q => SNAP_IMG.includes(q.k)).map(q => [q.k, q]));
const snapFam = () => isSkel(cur) ? 'Esqueletos' : famOf(cur);
function snapList() {
  const out = [], seen = new Set(), sp = curSpec(), eng = isP3D(cur) ? (P3_ENGINES[Math.round(cur.p3Engine || 0)] || P3_ENGINES[0]).id : null;
  const add = q => { if (!q || seen.has(q.k) || SNAP_FUERA.test(q.l || '')) return; seen.add(q.k); out.push(q); };
  if (sp.h1 && sp.h1.act === 'scrub') add({ k: '@scrub', l: 'Rebobinar / avanzar', rel: true });
  for (const q of famParams()) if ((!q.eng || q.eng === eng) && (!q.sys || q.sys.includes(Math.round(cur.q3Sys || 0)))) add(q);
  for (const q of moshLista()) add(q);
  for (const k of SNAP_IMG) add(PIMG[k]);
  return out;
}
// los que más cambian el preset (cantidad, velocidad y los dos medidos en imágenes) van los primeros
const snapTop = () => (curSpec().top || []).filter(Boolean);
function snapOrden() { const L = snapList(), T = snapTop(), top = T.map(k => L.find(q => q.k === k)).filter(Boolean); return [...L.filter(q => q.rel), ...top, ...L.filter(q => !q.rel && !top.includes(q))]; }
const dz = new Deslizar($('snap'), { lista: snapOrden, val: gval, texto: (q, v) => kfmt(ALLP[q.k] || q, v), elegido: () => snapSel[snapFam()], elige: k => { if (snapSel[snapFam()] !== k) { snapSel[snapFam()] = k; store.set('snapSel', snapSel); } },
  pon: (k, v, fin) => { if (cur[k] !== v) { cur[k] = v; syncParam(k); } if (fin) dirty(); }, ancho: () => gest.size()[0], zona: dzZona, cambia: on => { gs.menu = on; },
  rel: (q, d, fase) => { if (!fase) { const vm = vidMode(); gs.base = vm === 'montage' ? lm.player.lastTau : video.currentTime; return; } scrub(d, fase === 2); } });
function menusVe(on = document.body.classList.contains('hidden')) { if (on) poke(); else { document.body.classList.add('hidden'); $('sheet').classList.add('closed'); } }
canvas.addEventListener('pointerdown', e => { if (gestOn && !dz.on && !LT.sel && !mandoToca) try { dz.prepara(); } catch (e) { console.warn('Menú', e); } });
// los botones de arrancar de cada efecto (los principales), arriba del todo de su panel: se ven al entrar sin bajar
for (const t of new Set(Object.values(FXTAB))) (p => { if (!p || t === 'head') return;
  let c = $('pptop')?.parentElement === p ? $('pptop').nextElementSibling : p.firstElementChild, hd = null;
  for (let k = 0; c && k < 3; k++, c = c.nextElementSibling) { if (c.tagName === 'H3') { hd = c; continue; } if (c.classList.contains('btns') && c.querySelector('button.primary')) break; if (c.tagName !== 'P') { c = null; break; } }
  if (!c || !c.classList.contains('btns')) return;
  const box = document.createElement('div'); box.className = 'topact'; if (hd && hd.nextElementSibling === c) box.append(hd); box.append(c); p.prepend(box); })($('p-' + t));
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '') || $('dlg').open) return; if (e.key === 'ArrowRight') selectPreset(curIdx + 1); if (e.key === 'ArrowLeft') selectPreset(curIdx - 1); if (e.key === 'h') document.body.classList.toggle('hidden'); });

// ---------- capas (como en Photoshop) ----------
const BLENDS = ['Normal', 'Oscurecer', 'Multiplicar', 'Subexposición de color', 'Aclarar', 'Trama', 'Sobreexposición de color', 'Sobreexposición lineal (añadir)',
  'Superponer', 'Luz suave', 'Luz fuerte', 'Diferencia', 'Exclusión', 'Restar', 'Sin fondo negro'];
let layers = [{ id: 'main', kind: 'main', name: 'Efecto principal', mode: 0, opacity: 1, visible: true, ctx: {} }];
let layerSeq = 0;
// ---------- Visuales 2 · capas de efecto ----------
// Cada capa de efecto tiene su preset, su entrada (cámara, vídeo corto, foto fija, Long Movie o cabeza 3D) y su propio motor.
// La capa «activa» es la que edita el panel: sus ajustes viven en las variables de siempre (cur, curIdx y R).
const IN_LABEL = { nada: 'Se dibuja solo', mc: 'Cámara de Multicámara', layer: 'Otra capa', remote: 'Cámaras de amigos', 'cam-back': 'Cámara trasera', 'cam-front': 'Cámara frontal', video: 'Vídeo corto', long: 'Long Movie', photo: 'Foto fija', head: 'Cabeza 3D', palpito: 'Pálpito', gente: 'Gente bailando', cuerpo: 'Cuerpo 3D', idolo: 'Ídolo' };
let activeL = layers[0], mainInput = escSrc || 'cam-back';
const rPool = [];
function mainCur() { const m = layers.find(L => L.kind === 'main'); return !m || activeL === m || !m.ctx.cur ? cur : m.ctx.cur; }
function curOf(L) { return L === activeL ? cur : (L.ctx && L.ctx.cur) || cur; }
function inputOf(L) { return L.kind === 'main' ? mainInput : L.ctx.input.type; }
function fxUsesLong() { return layers.some(L => L.kind === 'fx' && L.visible && (L.ctx.input.type === 'long' || curOf(L).view === 'long')); }
function newRenderer() { return rPool.pop() || new Renderer(gl, new Hondura(gl)); }
function camShared(facing) { return srcKind === 'camera' && camStream && camFacing === facing ? video : srcKind === 'remote' && camStream && camFacing === facing && RC.own ? RC.own : null; }
function inputEl(c) { const i = c.input;
  if (i.type === 'photo') return i.img && i.img.complete ? i.img : null;
  if (i.type === 'video') return i.el && i.el.readyState >= 2 ? i.el : null;
  if (i.type === 'cam-front' || i.type === 'cam-back') { const sh = camShared(i.type === 'cam-front' ? 'user' : 'environment');
    if (sh) return sh.readyState >= 2 ? sh : null; return i.el && i.el.readyState >= 2 ? i.el : null; }
  if (i.type === 'mc') { const S = mcui?.MC.de(i.slot); return S ? mcui.MC.el(S) : null; }
  if (i.type === 'remote') return RC.el(i.sel || 'program');
  return null; }
function releaseInput(c) { const i = c.input || {};
  if (i.stream) i.stream.getTracks().forEach(t => t.stop()); if (i.url) URL.revokeObjectURL(i.url); if (i.el) { try { i.el.pause(); i.el.removeAttribute('src'); i.el.srcObject = null; } catch {} } }
// cambia la entrada de una capa de efecto: vídeo o foto (archivo), cámara frontal/trasera, Long Movie o cabeza 3D
async function setFxInput(L, type, file) {
  const c = L.ctx; releaseInput(c); c.input = { type }; c.fresh = true; c.n = 0; const i = c.input;
  if (type === 'remote') { i.sel = typeof file === 'string' ? file : 'program'; RC.start(); store.set('rcOn', true); rcOwn(); return; }
  if (type === 'mc') { i.slot = file; return; }   // la cámara de un hueco de Multicámara
  if (type === 'layer') { i.src = typeof file === 'string' ? file : 'below'; return; }   // anidada: procesa otra capa (su id) o todo lo de debajo
  if ((type === 'video' || type === 'photo') && file) { i.file = file; i.url = URL.createObjectURL(file);
    if (type === 'photo') { i.img = new Image(); i.img.src = i.url; await i.img.decode().catch(() => {}); }
    else { const el = i.el = document.createElement('video'); el.playsInline = true; el.muted = true; el.loop = true; el.src = i.url;
      if ('requestVideoFrameCallback' in el) { const cb = () => { c.fresh = true; el.requestVideoFrameCallback(cb); }; el.requestVideoFrameCallback(cb); }
      el.play().catch(() => addEventListener('pointerdown', () => el.play().catch(() => {}), { once: true })); } }
  if (type === 'cam-front' || type === 'cam-back') { const facing = type === 'cam-front' ? 'user' : 'environment';
    if (!camShared(facing)) {
      try { i.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        const el = i.el = document.createElement('video'); el.playsInline = true; el.muted = true; el.srcObject = i.stream; await el.play();
        if ('requestVideoFrameCallback' in el) { const cb = () => { c.fresh = true; el.requestVideoFrameCallback(cb); }; el.requestVideoFrameCallback(cb); } }
      catch (e) { toast('El teléfono no deja abrir dos cámaras a la vez: esta capa usará la de la capa principal'); i.type = srcKind === 'camera' ? (camFacing === 'user' ? 'cam-front' : 'cam-back') : type; } } }
}
async function makeFxLayer(type, file, presetI, saved) {
  await ready; const p = saved || all()[presetI] || all()[0];
  const L = { id: 'F' + (++layerSeq), kind: 'fx', name: p.name, mode: 5, opacity: 1, visible: true,   // «Trama»: deja ver las capas de debajo
    ctx: { cur: saved ? clone(saved) : { ...clone(DEFAULTS), ...clone(p) }, curIdx: Math.max(0, presetI ?? 0), R: newRenderer(), input: { type }, fresh: true, n: 0 } };
  await setFxInput(L, type, file);
  return L;
}
function disposeFx(L) { if (L.kind !== 'fx' || !L.ctx) return; releaseInput(L.ctx); if (L.ctx.R) { L.ctx.R.redirect = null; L.ctx.R.adelgaza(); if (rPool.length < 2) rPool.push(L.ctx.R); } L.ctx.R = null; }
// el panel pasa a editar otra capa: guarda los ajustes de la que deja y carga los de la nueva
function activateLayer(L, quiet) {
  if (!L || L === activeL || (L.kind !== 'main' && L.kind !== 'fx')) return;
  if (activeL && activeL.ctx) { activeL.ctx.cur = cur; activeL.ctx.curIdx = curIdx; }
  activeL = L; cur = L.ctx.cur || cur; curIdx = L.ctx.curIdx || 0; R = L.kind === 'main' ? RM : L.ctx.R;
  refreshUI(); renderLayers(); if (!quiet) toast('Editando: ' + layerTitle(L));
}
function layerTitle(L) { return L.kind === 'video' ? L.name : (curOf(L).name || L.name).replace(/^[^·]+ · /, ''); }
// dibuja una capa de efecto en su propia textura con su entrada
function drawFx(L, P, W, H, now, lmEl) {
  const c = L.ctx, Rl = c.R, i = c.input; if (!Rl) return { t: null };
  const view = P.view; P.entra = i.type !== 'nada'; P.sinNegro = L.mode === 14; Rl.toca(P);
  if (i.type === 'layer') { const t = layerSrcTex(L, W, H); if (t) { Rl.uploadTex(t, W, H); Rl.updateDepth(P); c.has = true; } P.srcEl = null; P.mirror = false; if (!c.has && !SOLOS.has(view)) return Rl.clearLayer(W, H); }
  else if (i.type === 'long') { P.mirror = false; if (lmEl) { Rl.uploadVideo(lmEl, lmEl.videoWidth, lmEl.videoHeight); Rl.updateDepth(P); } else if (view !== 'long') return Rl.clearLayer(W, H); }
  else if (esFuente(i.type)) { P.mirror = false; P.srcEl = null; if (fuentes().pon(Rl, i.type, now / 1000, P, W, H)) { P.srcEl = FU.el; Rl.updateDepth(P); c.has = true; } if (!c.has && !SOLOS.has(view)) return Rl.clearLayer(W, H); }
  else if (i.type !== 'head') { const el = inputEl(c), F = focoPaso(el, Rl, P); P.srcEl = el; if (F) { focoPon(F, Rl, P, now / 1000); c.has = true; }
    else if (el) { const w = el.videoWidth || el.naturalWidth || el.width, h = el.videoHeight || el.naturalHeight || el.height, sh = el === video || i.type === 'remote' || i.type === 'mc';
      if (w && h && (c.fresh || sh || !('requestVideoFrameCallback' in el) && el.tagName === 'VIDEO' || i.type === 'photo' && c.n++ % 3 === 0)) { c.fresh = false; Rl.uploadVideo(el, w, h); Rl.updateDepth(P); c.has = true; } }
    if (!c.has && !SOLOS.has(view)) return Rl.clearLayer(W, H); }
  return Rl.drawLayer(P, W, H, now / 1000);
}
// imagen que recibe una capa anidada: la capa elegida tal como se ve (encaje, posición y máscara) o la mezcla de todo lo de debajo
function layerSrcTex(F, W, H) {
  const RA = RM || R, s = F.ctx.input.src, i = layers.indexOf(F);
  if (s === 'below') { const below = layers.slice(i + 1).filter(x => !x.removed); return below.length ? RA.composite([...below].reverse(), W, H).t : null; }
  const T = layers.find(x => x.id === s); if (!T || T === F) { F.ctx.input.src = 'below'; return null; }
  if ((T.kind === 'fx' || T.kind === 'main') && !T.outTex) return null;
  return RA.composite([{ kind: T.kind, outTex: T.outTex, tex: T.tex, w: T.w, h: T.h, fit: T.fit, xf: T.xf, maskTex: T.maskTex, maskFollow: T.maskFollow, ppTex: T.ppTex, ppA: T.ppA, visible: true, opacity: 1, mode: 0 }], W, H).t;
}
function addLayerFromFile(f, quiet) {
  const url = URL.createObjectURL(f); const isImg = f.type.startsWith('image/');
  const el = isImg ? new Image() : document.createElement('video');
  const L = { id: 'L' + (++layerSeq), kind: 'video', name: f.name.replace(/\.[^.]+$/, ''), mode: 5, opacity: 1, visible: true, fit: 'cover', el, img: isImg, tex: gl.createTexture(), w: 0, h: 0, file: f };
  gl.bindTexture(gl.TEXTURE_2D, L.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (isImg) { el.onload = () => { L.dirty = true; }; el.src = url; }
  else { el.src = url; el.loop = true; el.muted = true; el.playsInline = true; el.play().catch(() => addEventListener('pointerdown', () => el.play().catch(() => {}), { once: true })); }
  if (quiet) return L;
  layers.unshift(L); renderLayers(); hideStart(); return L;
}
function disposeLayer(L) { try { L.el.pause?.(); URL.revokeObjectURL(L.el.src); L.el.removeAttribute('src'); gl.deleteTexture(L.tex); if (L.maskTex) gl.deleteTexture(L.maskTex); } catch {} }
function renderLayers() {
  try { renderLPanel(); } catch (e) { console.warn('panel de capas', e); }
  updateMasks();
}
// quitar la capa principal: si hay otra capa de efecto, esa ocupa su sitio (su preset, su entrada, su fusión, opacidad, posición y
// máscara); si no queda ninguna, la principal se esconde y vuelve en cuanto se añade una capa o se elige un preset
async function removeMain(M) {
  const iM = layers.indexOf(M); if (iM > 0 && layers[iM - 1].kind === 'mask') layers.splice(iM - 1, 1);   // su máscara se va con ella
  const F = layers.find(x => x.kind === 'fx' && !x.mcP);
  if (!F) { M.removed = true; M.visible = false; if (LT.sel === M) ltSelect(null); renderLayers(); dirty();
    toast(layers.some(x => x.kind === 'video') ? 'Capa principal quitada' : 'Sin capas: añade una con ← ← ← y ＋ capa, o elige un preset'); return; }
  const fc = clone(curOf(F)), fi = F.ctx.curIdx || 0, inp = F.ctx.input || { type: 'cam-back' }, file = inp.file || (inp.type === 'remote' ? inp.sel : null);
  activateLayer(M, true);
  Object.assign(M, { mode: F.mode, opacity: F.opacity, visible: F.visible, xf: F.xf, removed: false });
  layers = layers.filter(x => x !== M); layers[layers.indexOf(F)] = M;   // en el sitio de la otra (con la máscara que tuviera)
  disposeFx(F); if (LT.sel === F || LT.sel === M) ltSelect(null);
  cur = fc; curIdx = fi; M.ctx.cur = cur; refreshUI();
  if (inp.type === 'long' || inp.type === 'head') mainInput = inp.type; else if (esFuente(inp.type)) { mainInput = inp.type; setEsc(inp.type); } else if (inp.type !== mainInput || file) await applyInput(M, inp.type, file);
  renderLayers(); dirty(); toast('Capa quitada: «' + layerTitle(M) + '» es ahora la principal');
}
function unremoveMain() { const M = layers.find(x => x.kind === 'main'); if (M && M.removed) { M.removed = false; M.visible = true; renderLayers(); } }
// ---------- capas anidadas: una capa de efecto procesa otra capa (o todo lo de debajo) ----------
// La capa procesada va justo debajo de la que la procesa y se ve metida hacia la derecha en el panel. La de encima entra en Normal:
// su opacidad decide cuánto queda del original (al 100 % solo se ve el resultado).
function childOf(F) { return F && F.kind === 'fx' && F.ctx && F.ctx.input.type === 'layer' && F.ctx.input.src !== 'below' ? layers.find(x => x.id === F.ctx.input.src) || null : null; }
function parentOf(T) { return T && T.mcP ? layers.find(F => F.id === T.mcP) || null : layers.find(F => childOf(F) === T) || null; }
const hijasDe = F => { const c = childOf(F); return [...(c ? [c] : []), ...layers.filter(x => x.mcP && F && x.mcP === F.id)]; };   // la que procesa y las cámaras de Multicámara
function blockOf(L, seen = new Set()) { if (!L || seen.has(L)) return []; seen.add(L); const M = maskOf(L); return [...(M ? [M] : []), L, ...hijasDe(L).flatMap(c => blockOf(c, seen))]; }
function setLayerSrc(F, src, quiet) {
  if (F.ctx.input.type !== 'layer') setFxInput(F, 'layer', src); else F.ctx.input.src = src;
  F.ctx.has = false; F.mode = 0; F.autoMode = false; MTU.vivo(F); if (src !== 'below') autoBlend(F);   // si lo que dibuja es casi todo negro, sin fondo: se siguen viendo las demás capas
  const T = src === 'below' ? null : layers.find(x => x.id === src);
  if (T) { const blk = blockOf(T); layers = layers.filter(x => !blk.includes(x)); layers.splice(layers.indexOf(F) + 1, 0, ...blk); }
  renderLayers(); if (!quiet) toast('«' + layerTitle(F) + '» procesa ' + (T ? '«' + layerTitle(T) + '»' : 'todo lo de debajo'));
}
// fusión que se pone sola: si lo que pinta tiene mucho negro, Aclarar (deja ver lo de debajo); si llena la pantalla, Normal
function autoBlend(L, tries = 0) { L.autoMode = true;
  setTimeout(() => { if (!L.autoMode || !layers.includes(L)) return; if (!L.outTex) { if (tries < 8) autoBlend(L, tries + 1); return; }
    const n = 16, g = (RM || R).sampleGrid(L.outTex, ...escena2D, n); if (!g) return; let k = 0;
    for (let j = 0; j < n * n; j++) if (0.2126 * g[j * 4] + 0.7152 * g[j * 4 + 1] + 0.0722 * g[j * 4 + 2] < 16) k++;
    L.mode = k / (n * n) > 0.35 ? 14 : 0; renderLayers(); }, 1200); }
// pregunta qué procesa una capa: cualquiera de las de debajo, todo lo de debajo o nada (su propia cámara)
function askLayerSrc(F) {
  $('lask')?.remove(); const i = layers.indexOf(F);
  const cand = layers.slice(i + 1).filter(x => !x.removed && x.kind !== 'mask' && (!parentOf(x) || parentOf(x) === F));
  const box = document.createElement('div'); box.id = 'lask'; box.className = 'lask ui'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Qué procesa la capa');
  const h = document.createElement('p'); h.textContent = '¿Qué procesa «' + layerTitle(F) + '»?'; box.appendChild(h);
  const now = F.ctx.input.type === 'layer' ? F.ctx.input.src : null;
  const opt = (label, sub, on, fn, th) => { const b = document.createElement('button'); b.type = 'button'; b.className = on ? 'on' : '';
    if (th) { const t = document.createElement('span'); t.className = 'lpt'; t.appendChild(th); b.appendChild(t); }
    const tx = document.createElement('span'); tx.className = 'tx'; const bb = document.createElement('b'); bb.textContent = label; tx.appendChild(bb);
    if (sub) { const s = document.createElement('small'); s.textContent = sub; tx.appendChild(s); } b.appendChild(tx);
    b.onclick = () => { box.remove(); fn(); }; box.appendChild(b); };
  for (const L of cand) opt(layerTitle(L), (L.visible ? '' : 'oculta · ') + (L.kind === 'video' ? (L.img ? 'Imagen' : 'Vídeo') : IN_LABEL[inputOf(L)] || ''), now === L.id, () => setLayerSrc(F, L.id), lpThumb(L));
  const nB = layers.slice(i + 1).filter(x => !x.removed && x.kind !== 'mask').length;
  if (nB > 1) opt('Todo lo de debajo', 'Las ' + nB + ' capas ya mezcladas', now === 'below', () => setLayerSrc(F, 'below'));
  const M = layers.find(x => x.kind === 'main');
  opt('Nada: su propia cámara', 'Se mezcla encima, sin procesar otra capa', !now, async () => { const t = M ? inputOf(M) : 'cam-back'; await setFxInput(F, t === 'layer' ? 'cam-back' : t, t === 'video' || t === 'photo' ? srcFile : null); autoBlend(F); renderLayers(); });
  document.body.appendChild(box);
  setTimeout(() => addEventListener('pointerdown', function out(e) { if (!box.isConnected) { removeEventListener('pointerdown', out, true); return; } if (!box.contains(e.target)) { box.remove(); removeEventListener('pointerdown', out, true); } }, true), 50);
}
// ---------- panel de capas (icono arriba, entra por la derecha) ----------
// Sustituye a la hoja de ajustes: abrir uno cierra el otro. Filas compactas: asa ⠿, miniatura fija, nombre y fuente, ojo, ×; debajo,
// fusión, opacidad y la máscara de esa capa. Arriba la capa que se pinta encima. Tocar una fila la elige y el panel sigue abierto.
function maskOf(L) { const i = layers.indexOf(L); const M = i > 0 ? layers[i - 1] : null; return M && M.kind === 'mask' ? M : null; }
function lpThumb(L) { const fxk = L.kind === 'main' || L.kind === 'fx';
  if (fxk) { const u = thumbOf(curOf(L)); if (u) { const im = new Image(); im.alt = ''; im.src = u; im.onerror = () => im.replaceWith(swatch(curOf(L))); return im; } return swatch(curOf(L)); }
  const c = document.createElement('canvas'); c.width = 64; c.height = 48; try { const src = L.img || L.el; if (src) c.getContext('2d').drawImage(src, 0, 0, 64, 48); } catch {} return c; }
function lpOpen(on) { const p = $('lpanel'); if (!p) return; on = on ?? p.hidden; p.hidden = !on; $('laybtn').setAttribute('aria-expanded', on);
  if (on) { mapa?.olvida(); $('sheet').classList.add('closed'); syncPanel(); closeDrop(); renderLPanel(); } }
function renderLPanel() {
  const box = $('lplist'); const n = layers.filter(L => !L.removed && L.kind !== 'mask' && L.mcP !== 'mapa').length, c = $('laycount');
  if (c) { c.hidden = n < 2; c.textContent = n; }
  if (!box || $('lpanel').hidden) return;
  box.innerHTML = '';
  for (const L of layers) {
    if (L.removed || L.kind === 'mask' || L.mcP === 'mapa') continue;   // los presets de las zonas se llevan en la pestaña Mapping
    const fxk = L.kind === 'main' || L.kind === 'fx', M = maskOf(L); let depth = 0; for (let p = parentOf(L); p && depth < 8; p = parentOf(p)) depth++;
    const row = document.createElement('div'); row.className = 'lprow' + (L === activeL ? ' act' : '') + (L.visible ? '' : ' off') + (depth ? ' child' : ''); row.dataset.id = L.id;
    if (depth) row.style.paddingLeft = (6 + depth * 18) + 'px';
    const grip = document.createElement('button'); grip.type = 'button'; grip.className = 'grip'; grip.textContent = '⠿'; grip.setAttribute('aria-label', 'Arrastrar para ordenar');
    const th = document.createElement('button'); th.type = 'button'; th.className = 'lpt'; th.setAttribute('aria-label', 'Elegir ' + layerTitle(L)); th.appendChild(lpThumb(L));
    const nm = document.createElement('button'); nm.type = 'button'; nm.className = 'lpn';
    const t1 = document.createElement('b'), t2 = document.createElement('small'); t1.textContent = layerTitle(L);
    t2.textContent = fxk ? IN_LABEL[inputOf(L)] || '' : (L.img ? 'Imagen' : 'Vídeo'); if (depth) t2.textContent = L.mcP ? '↳ ' + mcui.titulo(L) : '↳ procesada · ' + t2.textContent; nm.append(t1, t2);
    th.onclick = nm.onclick = () => { if (fxk) activateLayer(L, true); else { try { ltSelect(L); } catch {} } renderLPanel(); };
    const eye = document.createElement('button'); eye.type = 'button'; eye.textContent = L.visible ? '👁' : '—'; eye.setAttribute('aria-label', L.visible ? 'Ocultar capa' : 'Mostrar capa');
    eye.onclick = () => { L.visible = !L.visible; renderLayers(); };
    const del = document.createElement('button'); del.type = 'button'; del.textContent = '×'; del.setAttribute('aria-label', 'Quitar capa'); del.onclick = () => removeLayer(L);
    const ctl = document.createElement('div'); ctl.className = 'lpc';
    const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Fusión');
    BLENDS.forEach((b, i) => { const o = document.createElement('option'); o.value = i; o.textContent = b; sel.appendChild(o); }); sel.value = L.mode; sel.onchange = () => { L.mode = +sel.value; L.autoMode = false; };
    const opr = document.createElement('input'); opr.type = 'range'; opr.min = 0; opr.max = 1; opr.step = 0.01; opr.value = L.opacity; opr.setAttribute('aria-label', 'Opacidad');
    const opl = document.createElement('output'); opl.textContent = Math.round(L.opacity * 100) + '%';
    opr.oninput = () => { L.opacity = +opr.value; opl.textContent = Math.round(L.opacity * 100) + '%'; try { syncLayerOp(L); } catch {} };
    const mk = document.createElement('button'); mk.type = 'button'; mk.className = 'lpm' + (M ? ' on' : ''); mk.textContent = M ? (MK_NOM[M.type || 'nodes'] + ' ✎') : '＋ Máscara';
    mk.onclick = () => { if (M) { lpOpen(false); editMask(M); } else askMaskType(L); };
    ctl.append(sel, opr, opl, mk);
    if (depth) grip.style.visibility = 'hidden';   // va pegada a la capa que la procesa
    if (L.mcP) { eye.style.visibility = 'hidden'; ctl.hidden = true; }
    row.append(grip, th, nm, eye, del, ctl);
    if (fxk) row.append(lpFiltros(L));
    if (L.kind === 'fx' && L.ctx.input.type === 'layer') { const v = document.createElement('div'); v.className = 'lpv'; const T = childOf(L);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lps'; b.textContent = '↳ Procesa: ' + (T ? layerTitle(T) : 'todo lo de debajo') + ' ▾';
      b.onclick = () => askLayerSrc(L); v.append(b); row.append(v); }
    if (L.kind === 'video') { const v = document.createElement('div'); v.className = 'lpv';
      const fit = document.createElement('select'); fit.setAttribute('aria-label', 'Encaje');
      [['cover', 'Llenar pantalla'], ['contain', 'Ajustar sin recortar']].forEach(([k, l]) => { const o = document.createElement('option'); o.value = k; o.textContent = l; fit.appendChild(o); });
      fit.value = L.fit; fit.onchange = () => { L.fit = fit.value; }; v.append(fit);
      row.append(v); }
    lpDrag(row, grip, box);
    box.appendChild(row);
  }
}
// filtros de la capa como fichas: tocar enciende o apaga; arrastrar a los lados cambia el orden (de izquierda a derecha)
const FX_NOM = { lq: 'Flujo líquido', mh: 'Mosh en 3D', img: 'Imagen' };
function lpFiltros(L) {
  const c = curOf(L), box = document.createElement('div'); box.className = 'lpf'; box.setAttribute('aria-label', 'Filtros de la capa, en orden');
  for (const k of fxOrden(c)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = FX_NOM[k];
    const on = k === 'img' || (c[k] || 0) > 0.004; b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on);
    b.addEventListener('pointerdown', e => { const x0 = e.clientX; let drag = false;
      // escucha en la ventana: al mover la ficha dentro de la fila se pierde la captura del puntero
      const move = ev => { if (!drag && Math.abs(ev.clientX - x0) > 8) { drag = true; b.classList.add('drag'); }
        if (!drag) return; const sib = [...box.children].filter(x => x !== b); let before = null;
        for (const x of sib) { const r = x.getBoundingClientRect(); if (ev.clientX < r.left + r.width / 2) { before = x; break; } }
        if (before) { if (b.nextSibling !== before) box.insertBefore(b, before); } else if (box.lastChild !== b) box.appendChild(b); };
      const up = ev => { removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); b.classList.remove('drag');
        if (ev.type === 'pointercancel') return;
        if (drag) { c.fxOrd = [...box.children].map(x => x.dataset.k).join(','); if (L === activeL) dirty(); toast('Orden: ' + [...box.children].map(x => FX_NOM[x.dataset.k]).join(' → ')); return; }
        if (k === 'img') { toast('Imagen: color, brillo, halo… en Ajustes de la capa'); return; }
        c[k] = (c[k] || 0) > 0.004 ? 0 : Math.max(0.15, moshUlt[k] || 0.6);
        if (L === activeL) { for (const q of MOSH_PARAMS) if (knobUI[q.k]) drawKnob(q.k); try { markMosh(); } catch {} dirty(); try { syncSoon(0); } catch {} }
        renderLPanel(); };
      addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); });
    box.appendChild(b); }
  return box;
}
// arrastrar para ordenar; cada máscara viaja pegada encima de su capa
function lpDrag(row, grip, box) {
  grip.addEventListener('pointerdown', e => { e.preventDefault(); row.classList.add('dragging');
    const move = ev => { const rows = [...box.children].filter(x => x !== row); let before = null;
      for (const x of rows) { const r = x.getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { before = x; break; } }
      if (before) box.insertBefore(row, before); else box.appendChild(row); };
    const up = () => { removeEventListener('pointermove', move); row.classList.remove('dragging');
      const order = [...box.children].map(x => x.dataset.id), rest = layers.filter(L => L.removed), out = [];
      for (const id of order) { const L = layers.find(x => x.id === id); if (!L || parentOf(L) || out.includes(L)) continue; out.push(...blockOf(L).filter(x => !out.includes(x))); }
      for (const L of rest) if (!out.includes(L)) out.push(...blockOf(L).filter(x => !out.includes(x)));
      for (const L of layers) if (!out.includes(L)) out.push(L);
      layers = out; const main = layers.find(x => x.kind === 'main'), mi = layers.indexOf(main);
      if (main && main.mode === 0 && layers.slice(mi + 1).some(x => x.kind === 'video' || x.kind === 'fx')) { main.mode = 5; toast('Lo de arriba tiene fondo negro: lo paso a «Trama» para que se vea lo de debajo'); }
      renderLayers(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up, { once: true }); addEventListener('pointercancel', up, { once: true }); });
}
$('laybtn').onclick = e => { e.stopPropagation(); lpOpen(); };
$('lpx').onclick = () => lpOpen(false);
$('lpadd').onclick = () => { openDrop('add'); };
// abrir la hoja de ajustes cierra el panel de capas
new MutationObserver(() => { if (!$('sheet').classList.contains('closed') && !$('lpanel').hidden) { $('lpanel').hidden = true; $('laybtn').setAttribute('aria-expanded', 'false'); } })
  .observe($('sheet'), { attributes: true, attributeFilter: ['class'] });
// ---------- máscaras de nodos (afectan a la capa de debajo) ----------
let maskSeq = 0, mkEd = null;
function maskTarget(M) { const i = layers.indexOf(M); for (let j = i + 1; j < layers.length; j++) if (layers[j].kind !== 'mask') return layers[j]; return null; }
function addMask(target, type = 'nodes') {
  const old = maskOf(target); if (old) layers = layers.filter(x => x !== old);   // una máscara por capa
  const M = { id: 'M' + (++maskSeq), kind: 'mask', name: 'Máscara', type, visible: true, nodes: [], closed: false, invert: false, width: 24, feather: type === 'people' ? 6 : type === 'free' ? 4 : 0, strokes: [], follow: type === 'people', part: 'all' };
  layers.splice(layers.indexOf(target), 0, M); renderLayers(); editMask(M);
}
const MK_NOM = { people: 'Personas', free: 'A mano', nodes: 'Nodos' };
// tipo de máscara nueva: personas, a mano alzada o nodos
function askMaskType(L) {
  $('lask')?.remove(); const box = document.createElement('div'); box.id = 'lask'; box.className = 'lask ui'; box.setAttribute('role', 'dialog');
  const h = document.createElement('p'); h.textContent = 'Máscara de «' + layerTitle(L) + '»'; box.appendChild(h);
  for (const [t, d] of [['people', 'Recorta a la gente de la imagen: entera, o solo el pelo, la piel o la ropa'], ['free', 'Dibuja sin levantar el dedo: al soltar se cierra la zona; cada trazo suma'], ['nodes', 'Toca para poner puntos; el primero cierra la forma']]) {
    const b = document.createElement('button'); b.type = 'button'; const tx = document.createElement('span'); tx.className = 'tx'; const bb = document.createElement('b'); bb.textContent = MK_NOM[t];
    const s = document.createElement('small'); s.textContent = d; tx.append(bb, s); b.appendChild(tx); b.onclick = () => { box.remove(); lpOpen(false); addMask(L, t); }; box.appendChild(b); }
  document.body.appendChild(box);
  setTimeout(() => addEventListener('pointerdown', function out(e) { if (!box.isConnected) { removeEventListener('pointerdown', out, true); return; } if (!box.contains(e.target)) { box.remove(); removeEventListener('pointerdown', out, true); } }, true), 50);
}
// dibuja una máscara (blanco = se ve) en coordenadas de la pantalla
function drawMask(ctx, M, w, h, k) {
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  if (M.feather > 0) ctx.filter = `blur(${M.feather * k}px)`;
  ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, M.width * k);
  if (M.type === 'free') { for (const st of M.strokes || []) { if (st.length < 3) continue; ctx.beginPath(); ctx.moveTo(st[0][0] * w, st[0][1] * h); for (let i = 1; i < st.length; i++) ctx.lineTo(st[i][0] * w, st[i][1] * h); ctx.closePath(); ctx.fill(); }
    ctx.restore(); return; }
  const P = M.nodes.map(([x, y]) => [x * w, y * h]);
  if (P.length) { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
    if (M.closed && P.length >= 3) { ctx.closePath(); ctx.fill(); } else { if (P.length === 1) ctx.lineTo(P[0][0] + 0.01, P[0][1]); ctx.stroke(); } }
  ctx.restore();
  if (M.invert) { ctx.save(); ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.restore(); }
}
let mkTmp = null, mkTrazo = null;
// ---------- máscara de personas (personas.js): se pinta en cada fotograma, a unas 15 veces por segundo ----------
const personas = new Personas(true); let segT = 0, segI = 0, segR = null, segCv = null;
function segSrcEl(L, d = 0) { if (!L || d > 6) return null;
  if (L.kind === 'main') { if (escSrc) { Gente.pide = performance.now(); return FU?.f?.[escSrc] ? FU.el || null : null; } return hasSource ? (image || video) : null; }
  if (L.kind === 'video') return L.img ? (L.el.complete ? L.el : null) : (L.el.readyState >= 2 ? L.el : null);
  if (L.kind === 'fx') { if (esFuente(L.ctx.input.type)) { Gente.pide = performance.now(); return FU?.el || null; } return L.ctx.input.type === 'layer' ? segSrcEl(childOf(L), d + 1) : inputEl(L.ctx); }
  return null; }
function segFrame(now) {
  const ms = layers.filter(M => M.kind === 'mask' && M.type === 'people' && M.visible); if (!ms.length) return;
  if (personas.state === 'off') { personas.start().then(() => { if (mkEd && mkEd.type === 'people') drawMkEdit(); }); return; }
  if (personas.state !== 'ready') return;
  // lo que contestó el otro hilo se pinta aquí, dentro del fotograma
  if (segR) { const { P, r, el } = segR; segR = null; for (const [L, M] of P) if (layers.includes(L) && layers.includes(M)) pintaPersonas(L, M, r, el); }
  const G = new Map(); for (const M of ms) { const L = maskTarget(M), el = segSrcEl(L); if (L && el) { if (!G.has(el)) G.set(el, []); G.get(el).push([L, M]); } }
  if (!G.size || now - segT < 40) return; segT = now; const K = [...G.keys()], el = K[segI++ % K.length], P = G.get(el); personas.mira(el, r => { segR = { P, r, el }; });
}
// «Un color por persona»: qué zona de la pantalla es de quién, en una imagen pequeña que se rehace cuando el detector ve algo nuevo (vale para cualquier capa, con máscara o sin ella)
const bailan = L => (L.kind === 'main' ? escSrc : L.ctx?.input?.type) === 'gente' && FU?.f?.gente?.VP ? FU.f.gente : null;   // los bailarines: se sabe dónde está cada uno
function tinteFrame(W, H, dt) { for (const L of layers) { if (!L.pp) { if (L.ppTex) { gl.deleteTexture(L.ppTex); L.ppTex = null; L.ppA = 0; } continue; } if (!md) continue; const M = md.M, bai = bailan(L), asp = W / H, w = asp > 1 ? 96 : 54, h = asp > 1 ? 54 : 96, now = performance.now(), mem = L.ppM || (L.ppM = new Map()); if (bai) { if (now - (L.ppT || 0) < 45) continue; L.ppT = now; L.ppN = -1; mem.clear(); for (const b of bai.cuerpos()) mem.set(b.id, { ...b, at: now }); } else if (L.ppN !== M.cuN) { L.ppN = M.cuN; for (const b of M.cuerpos) mem.set(b.id, { k: b.k, col: b.col, at: now }); } for (const [id, m] of mem) if (now - m.at > 1200) mem.delete(id);   // quien se pierde un instante conserva su sitio: si no, el color parpadea
    const hay = mem.size > 0; L.ppA = Math.min(1, Math.max(0, (L.ppA || 0) + (hay ? dt * 4 : -dt * 1.5)));
    const k = [bai ? now : M.cuN, mem.size, w, h, asp.toFixed(2)].join(); if (!hay || L.ppK === k && L.ppTex) continue; L.ppK = k; const a = bai ? bai.w / bai.h : (M.vw || 1) / (M.vh || 1), fw = a > asp ? a / asp : 1, fh = a > asp ? 1 : asp / a, esp = L.kind !== 'video' && !!curOf(L)?.mirror && !(L.kind === 'main' ? escSrc : esFuente(L.ctx.input.type));
    const G = [...mem.values()].map(b => ({ rgb: TONOS[b.col % TONOS.length], z: b.z || 0, r: b.z ? 0.06 * Math.abs(b.k[34] - b.k[49]) : 0, p: Array.from({ length: 17 }, (_, i) => { const x = esp ? 1 - b.k[i * 3] : b.k[i * 3]; return [(1 - fw) / 2 + x * fw, (1 - fh) / 2 + b.k[i * 3 + 1] * fh, b.k[i * 3 + 2]]; }) })), n = w * h * 4; const o = campo(G, asp, w, h, L.ppO?.length === n ? L.ppO : (L.ppO = new Uint8ClampedArray(n)));
    if (L.ppB?.length !== n || L.ppA < 0.1) L.ppB = Uint8ClampedArray.from(o); else for (let i = 0; i < n; i++) L.ppB[i] += (o[i] - L.ppB[i]) * (bai ? 0.8 : 0.55);
    if (!L.ppTex) { L.ppTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, L.ppTex); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); }
    gl.bindTexture(gl.TEXTURE_2D, L.ppTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(L.ppB.buffer)); } }
// con «Lo demás: la imagen», debajo de la capa recortada se ve la cámara (o el vídeo, o los bailarines) sin efecto
function conResto(ls) { const ms = layers.filter(M => M.kind === 'mask' && M.type === 'people' && M.visible && M.resto); if (!ms.length) return ls; const out = ls.slice();
  for (const M of ms) { const L = maskTarget(M), i = L ? out.findIndex(x => x.id === L.id) : -1, Rl = L && (L.kind === 'main' ? RM || R : L.ctx?.R); if (i < 0 || !Rl?.vw || !L.maskTex) continue; out.splice(i + 1, 0, { id: 'resto' + L.id, kind: 'video', tex: Rl.vidRaw, w: Rl.vw, h: Rl.vh, fit: 'cover', espejo: !!curOf(L).mirror && !(L.kind === 'main' ? escSrc : esFuente(L.ctx.input.type)), xf: L.xf, visible: L.visible, opacity: 1, mode: 0 }); } return out; }
function pintaPersonas(L, M, r, el) {
  const set = new Set(PARTES[personas.multi ? M.part || 'all' : 'all']), id = new ImageData(r.w, r.h), d = id.data;
  const si = M.invert ? 0 : 255, no = 255 - si; for (let i = 0; i < r.a.length; i++) { const v = set.has(r.a[i]) ? si : no; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  segCv ||= document.createElement('canvas'); if (segCv.width !== r.w || segCv.height !== r.h) { segCv.width = r.w; segCv.height = r.h; } segCv.getContext('2d').putImageData(id, 0, 0);
  const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, k = Math.min(1, 640 / Math.max(cw, ch)), w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
  L.maskCv ||= document.createElement('canvas'); const cv = L.maskCv; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d');
  x.save(); x.fillStyle = M.invert ? '#fff' : '#000'; x.fillRect(0, 0, w, h);
  // la gente cae donde la pinta la capa: la imagen de la cámara llena la pantalla (o se encaja entera en los vídeos con «Ajustar»)
  const a = r.w / r.h, c = w / h, cont = L.kind === 'video' && L.fit === 'contain'; let dw = w, dh = h;
  if (cont ? a > c : a < c) dh = w / a; else dw = h * a;
  if ((L.kind === 'main' || L.kind === 'fx') && curOf(L).mirror && !(L.kind === 'main' ? escSrc : esFuente(L.ctx.input.type))) { x.translate(w, 0); x.scale(-1, 1); }
  if (M.feather > 0) x.filter = `blur(${M.feather * k * 0.8}px)`; x.imageSmoothingEnabled = true; x.drawImage(segCv, (w - dw) / 2, (h - dh) / 2, dw, dh); x.restore();
  if (!L.maskTex) { L.maskTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, L.maskTex);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); }
  gl.bindTexture(gl.TEXTURE_2D, L.maskTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); L.maskFollow = true;
}
function updateMasks() {
  const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, k = Math.min(1, 1280 / Math.max(cw, ch)), w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
  const by = new Map();
  const vivas = new Set();
  layers.forEach(M => { if (M.kind !== 'mask' || !M.visible) return; const T = maskTarget(M); if (!T) return; if (M.type === 'people') { vivas.add(T); return; }
    if (M.type === 'free' ? !(M.strokes || []).some(s => s.length >= 3) : !M.nodes.length) return; (by.get(T) || by.set(T, []).get(T)).push(M); });
  for (const L of layers) {
    const ms = by.get(L);
    if (vivas.has(L)) { L.maskFollow = true; continue; }   // la de personas la pinta segFrame en cada fotograma
    if (!ms) { if (L.maskTex) { gl.deleteTexture(L.maskTex); L.maskTex = null; } L.maskFollow = false; continue; }
    L.maskFollow = ms.length === 1 && ms[0].type === 'free' && !!ms[0].follow;
    L.maskCv ||= document.createElement('canvas'); const cv = L.maskCv; cv.width = w; cv.height = h; const x = cv.getContext('2d');
    if (ms.length === 1) drawMask(x, ms[0], w, h, k);
    else { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); mkTmp ||= document.createElement('canvas'); mkTmp.width = w; mkTmp.height = h; const tx = mkTmp.getContext('2d');
      for (const M of ms) { drawMask(tx, M, w, h, k); x.globalCompositeOperation = 'multiply'; x.drawImage(mkTmp, 0, 0); x.globalCompositeOperation = 'source-over'; } }
    if (!L.maskTex) { L.maskTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, L.maskTex);
      for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); }
    gl.bindTexture(gl.TEXTURE_2D, L.maskTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  }
}
addEventListener('resize', () => { if (layers.some(L => L.kind === 'mask')) updateMasks(); });
// editor de nodos sobre la imagen: toca para poner nodos, toca el primero para cerrar, arrastra para mover
// editor de máscaras sobre los visuales en vivo; una barra pequeña abajo: Listo, Deshacer y Suave (y lo propio de cada tipo)
function editMask(M) {
  M.type ||= 'nodes'; mkEd = M; $('sheet').classList.add('closed'); try { lpOpen(false); } catch {} document.body.classList.remove('hidden'); const ed = $('mkedit'); ed.hidden = false;
  ed.className = 'm-' + M.type; $('mkw').value = M.width; $('mkwv').textContent = M.width + ' px'; $('mkf').value = M.feather || 0; $('mkfv').textContent = (M.feather || 0) + ' px';
  if (M.type === 'people') { const box = $('mkparts'); box.innerHTML = '';
    for (const k of Object.keys(PARTE_NOM)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = PARTE_NOM[k]; b.dataset.k = k; b.className = (M.part || 'all') === k ? 'on' : '';
      b.onclick = () => { M.part = k; for (const x of box.children) x.classList.toggle('on', x.dataset.k === k); drawMkEdit(); }; box.appendChild(b); } }
  drawMkEdit(); updateMasks();
}
function mkDone() { if (!mkEd) return; mkEd = null; $('mkedit').hidden = true; updateMasks(); renderLayers(); lpOpen(true); }
function drawMkEdit() {
  const M = mkEd; if (!M) return; const r = canvas.getBoundingClientRect(), svg = $('mksvg'), NS = 'http://www.w3.org/2000/svg';
  svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`); svg.innerHTML = '';
  $('mkfol').textContent = M.follow ? 'Se mueve con la capa' : 'Fija en la pantalla'; $('mkfol').classList.toggle('on', !!M.follow);
  if (M.type === 'people') { const s = personas.state, nota = !personas.multi && M.part !== 'all' && s === 'ready' ? ' · sin el modelo de partes se recorta la persona entera' : '';
    $('mkinfo').textContent = s === 'error' ? 'No se pudo arrancar: ' + personas.err : s !== 'ready' ? 'Preparando el detector de personas…' : 'Recortando: ' + PARTE_NOM[M.part || 'all'] + nota; return; }
  if (M.type === 'free') { const mkp = (pts, fill) => { if (pts.length < 2) return; const e = document.createElementNS(NS, 'polygon'); e.setAttribute('points', pts.map(([x, y]) => (r.left + x * r.width) + ',' + (r.top + y * r.height)).join(' '));
      e.setAttribute('fill', fill); e.setAttribute('stroke', '#00f0ff'); e.setAttribute('stroke-width', 2); e.setAttribute('stroke-dasharray', '6 4'); svg.appendChild(e); };
    for (const st of M.strokes || []) mkp(st, 'rgba(0,240,255,.10)'); if (mkTrazo) mkp(mkTrazo, 'rgba(255,46,106,.12)');
    $('mkinfo').textContent = (M.strokes || []).length ? (M.strokes.length + (M.strokes.length > 1 ? ' zonas' : ' zona') + ' · dibuja otra para sumarla') : 'Dibuja sin levantar el dedo: al soltar se cierra la zona'; return; }
  const P = M.nodes.map(([x, y]) => [r.left + x * r.width, r.top + y * r.height]), pts = P.map(p => p.join(',')).join(' ');
  const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
  if (P.length > 1) { const tag = M.closed ? 'polygon' : 'polyline';
    if (!M.closed) mk(tag, { points: pts, fill: 'none', stroke: 'rgba(0,240,255,.18)', 'stroke-width': M.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    mk(tag, { points: pts, fill: M.closed ? 'rgba(0,240,255,.08)' : 'none', stroke: '#000', 'stroke-width': 4 });
    mk(tag, { points: pts, fill: 'none', stroke: '#00f0ff', 'stroke-width': 2, 'stroke-dasharray': '6 4' }); }
  P.forEach(([x, y], i) => mk('rect', { x: x - 7, y: y - 7, width: 14, height: 14, fill: i === 0 && !M.closed && P.length >= 3 ? '#ff2e6a' : '#000', stroke: i === 0 ? '#ff2e6a' : '#00f0ff', 'stroke-width': 2 }));
  $('mkinfo').textContent = !P.length ? 'Toca la imagen para poner el primer nodo' : M.closed ? 'Forma cerrada: arrastra los nodos o toca una línea para añadir uno' : P.length < 3 ? 'Sigue poniendo nodos (abiertos son líneas)' : 'Toca el nodo rosa para cerrar la forma, o «Listo» para dejar líneas';
  $('mkinv').classList.toggle('on', M.invert); $('mkwrap').style.opacity = M.closed ? 0.45 : 1;
}
{ let drag = -1, raf = 0;
  const pos = e => { const r = canvas.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  const refresh = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; drawMkEdit(); updateMasks(); }); };
  $('mksvg').addEventListener('pointerdown', e => { const M = mkEd; if (!M) return; e.preventDefault();
    if (M.type === 'free') { mkTrazo = [pos(e)]; $('mksvg').setPointerCapture(e.pointerId); refresh(); return; }
    if (M.type === 'people') return;
    const r = canvas.getBoundingClientRect(), p = pos(e);
    const px = n => [n[0] * r.width, n[1] * r.height], q = px(p); let hit = -1, bd = 26;
    M.nodes.forEach((n, i) => { const a = px(n), d = Math.hypot(a[0] - q[0], a[1] - q[1]); if (d < bd) { bd = d; hit = i; } });
    if (hit === 0 && !M.closed && M.nodes.length >= 3) { M.closed = true; refresh(); return; }
    if (hit >= 0) drag = hit;
    else if (!M.closed) { M.nodes.push(p); drag = M.nodes.length - 1; }
    else { let bs = -1, bdist = 24; for (let i = 0; i < M.nodes.length; i++) { const a = px(M.nodes[i]), b = px(M.nodes[(i + 1) % M.nodes.length]), dx = b[0] - a[0], dy = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(a[0] + t * dx - q[0], a[1] + t * dy - q[1]); if (d < bdist) { bdist = d; bs = i; } }
      if (bs >= 0) { M.nodes.splice(bs + 1, 0, p); drag = bs + 1; } }
    $('mksvg').setPointerCapture(e.pointerId); refresh(); });
  $('mksvg').addEventListener('pointermove', e => { if (mkTrazo && mkEd) { const p = pos(e), l = mkTrazo.at(-1), r = canvas.getBoundingClientRect(); if (Math.hypot((p[0] - l[0]) * r.width, (p[1] - l[1]) * r.height) > 4) { mkTrazo.push(p); refresh(); } return; }
    if (drag < 0 || !mkEd) return; mkEd.nodes[drag] = pos(e); refresh(); });
  const end = () => { drag = -1; if (mkTrazo && mkEd) { if (mkTrazo.length >= 3) (mkEd.strokes ||= []).push(mkTrazo.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)])); mkTrazo = null; refresh(); } }; $('mksvg').addEventListener('pointerup', end); $('mksvg').addEventListener('pointercancel', end);
  $('mkundo').onclick = () => { const M = mkEd; if (!M) return; if (M.type === 'free') { (M.strokes || []).pop(); refresh(); return; } if (M.closed) M.closed = false; else M.nodes.pop(); refresh(); };
  $('mkf').oninput = () => { if (!mkEd) return; mkEd.feather = +$('mkf').value; $('mkfv').textContent = mkEd.feather + ' px'; refresh(); };
  $('mkfol').onclick = () => { if (!mkEd) return; mkEd.follow = !mkEd.follow; refresh(); };
  $('mkdel').onclick = () => { const M = mkEd; if (!M) return; const T = maskTarget(M); layers = layers.filter(x => x !== M); if (T && T.maskTex) { gl.deleteTexture(T.maskTex); T.maskTex = null; T.maskFollow = false; } mkDone(); };
  $('mkinv').onclick = () => { if (!mkEd) return; mkEd.invert = !mkEd.invert; refresh(); };
  $('mkw').oninput = () => { if (!mkEd) return; mkEd.width = +$('mkw').value; $('mkwv').textContent = mkEd.width + ' px'; refresh(); };
  $('mkok').onclick = mkDone;
  addEventListener('resize', () => mkEd && refresh()); }
renderLayers();
function uploadLayers() {
  for (const L of layers) {
    if (L.kind !== 'video' || !L.visible) continue;
    const el = L.el;
    if (L.img) { if (!L.dirty) continue; L.dirty = false; L.w = el.naturalWidth; L.h = el.naturalHeight; }
    else { if (el.readyState < 2) continue; L.w = el.videoWidth; L.h = el.videoHeight; }
    gl.bindTexture(gl.TEXTURE_2D, L.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
  }
}

// ---------- proyectos (disquete): la escena entera guardada en el dispositivo ----------
let curProject = null, savedSig = '', projThumbWant = null;
const FLOPPY = 'M0 0h7l1 1v7H0zM2 0h4v3H2zM4 1h1v1H4zM1 5h6v3H1zM2 6h4v1H2z';
for (const id of ['save2']) $(id).innerHTML = `<svg viewBox="0 0 8 8" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${FLOPPY}"/></svg>`;
function ask({ title, msg = '', value = null, ok = 'Aceptar', cancel = 'Cancelar' }) {
  const d = $('dlg'); $('dlgt').textContent = title; $('dlgm').textContent = msg; $('dlgi').hidden = value == null; $('dlgi').value = value ?? '';
  $('dlgo').textContent = ok; $('dlgc').textContent = cancel || ''; $('dlgc').hidden = !cancel; d.returnValue = ''; d.showModal();
  if (value != null) setTimeout(() => { $('dlgi').focus(); $('dlgi').select(); }, 60);
  return new Promise(res => { d.onclose = () => res(d.returnValue === 'ok' ? (value == null ? true : ($('dlgi').value.trim() || value)) : null); });
}
const asFile = (b, name) => b ? (b instanceof File ? b : new File([b], b.name || name, { type: b.type || '' })) : null;
// lo que define la escena (para saber si hay cambios sin guardar)
function sceneSig() {
  try { const c = { ...mainCur() }; delete c.dirty;
    return JSON.stringify([c, layers.map(L => L.kind === 'fx' ? [L.kind, curOf(L).name, L.mode, L.opacity, L.visible, L.ctx.input.type, L.xf, L.muNo, L.muF] : L.kind === 'video' ? [L.kind, L.file && L.file.size, L.file && L.file.name, L.mode, L.opacity, L.visible, L.fit, L.xf] : L.kind === 'mask' ? [L.kind, L.nodes, L.closed, L.invert, L.width, L.feather, L.visible] : [L.kind, L.mode, L.opacity, L.visible, L.xf]),
      srcKind, srcKind === 'camera' ? $('cams').value : srcFile && [srcFile.name, srcFile.size], lm.file && [lm.file.size, lm.seed, lm.order, lm.sync, lm.src], [CAB.cara, CAB.fija, headSrc], escSrc, multi?.estado()]); } catch { return ''; }
}
function markSave() { const d = !!curProject && sceneSig() !== savedSig; for (const id of ['save2']) { $(id).classList.toggle('dirty', d); $(id).title = curProject ? 'Guardar «' + curProject.name + '»' + (d ? ' (cambios sin guardar)' : '') : 'Guardar como proyecto'; }
  $('prcur').textContent = curProject ? 'Proyecto abierto: «' + curProject.name + '»' + (d ? ' · cambios sin guardar' : ' · guardado') : 'Ningún proyecto abierto: el disquete guarda la escena actual como proyecto nuevo.'; }
setInterval(markSave, 1500); setInterval(() => FU?.barre(), 2000);
// foto de la escena para la galería de proyectos
function grabProjThumb() { if (!projThumbWant) return; const done = projThumbWant; projThumbWant = null;
  try { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'), [w, h] = escena2D, a = w / h, sw = a > 4 / 3 ? h * 4 / 3 : w, sh = sw * 3 / 4;
    x.drawImage(canvas, (w - sw) / 2, canvas.height - h + (h - sh) / 2, sw, sh, 0, 0, 320, 240); c.toBlob(b => done(b), 'image/webp', 0.8); } catch { done(null); } }
const sceneThumb = () => new Promise(res => { projThumbWant = res; setTimeout(() => { if (projThumbWant === res) { projThumbWant = null; res(null); } }, 1500); });
async function captureState() {
  const ids = new Set(), put = async (b, name) => { const f = asFile(b, name); if (!f) return null; const id = await media.put(f); ids.add(id); return id; };
  const c = MTU.fija(clone(mainCur())); delete c.dirty;
  const opt = $('cams').selectedOptions[0];
  const st = { v: 1, cur: c,
    source: srcKind === 'camera' ? { kind: 'camera', id: $('cams').value, label: opt ? opt.textContent : '', facing: $('cams').value ? undefined : camFacing } : srcKind === 'remote' ? { kind: 'remote' } : srcKind === 'file' && srcFile ? { kind: 'file', media: await put(srcFile) } : { kind: 'none' },
    layers: [] }, LS = layers.filter(L => !L.mcP);   // las cámaras de Multicámara van en st.mc
  if (mcui.anfitrion()) st.mc = mcui.guarda(); { const q = dmx.estado(); if (q) st.dmx = q; }
  for (const L of LS) {
    if (L.kind === 'main') st.layers.push({ kind: 'main', muF: L.muF || undefined, mode: L.mode, opacity: L.opacity, visible: L.visible, xf: L.xf, removed: !!L.removed, pp: !!L.pp });
    else if (L.kind === 'video') st.layers.push({ kind: 'video', muF: L.muF || undefined, name: L.name, mode: L.mode, opacity: L.opacity, visible: L.visible, fit: L.fit, xf: L.xf, media: await put(L.file) });
    else if (L.kind === 'mask') st.layers.push({ kind: 'mask', type: L.type || 'nodes', nodes: L.nodes, closed: L.closed, invert: L.invert, width: L.width, feather: L.feather, visible: L.visible, strokes: L.strokes || [], follow: !!L.follow, part: L.part || 'all', resto: L.resto ? 1 : 0 });
    else if (L.kind === 'fx') { const fc = MTU.fija(clone(curOf(L)), L.ctx.input.type !== 'nada'); delete fc.dirty; st.layers.push({ kind: 'fx', mode: L.mode, opacity: L.opacity, visible: L.visible, xf: L.xf, pp: !!L.pp, cur: fc, muNo: !!L.muNo, muF: L.muF || undefined, input: { type: L.ctx.input.type, sel: L.ctx.input.type === 'remote' ? L.ctx.input.sel : undefined, media: L.ctx.input.file ? await put(L.ctx.input.file) : null, src: L.ctx.input.type === 'layer' ? (L.ctx.input.src === 'below' ? 'below' : LS.findIndex(x => x.id === L.ctx.input.src)) : undefined } }); }
  }
  if (lm.file && lm.A) st.long = { media: await put(lm.file), thumbs: await put(await bitmapBlob(lm.A.thumbs), 'tira.webp'), A: { ...lm.A, thumbs: null }, seed: lm.seed, order: lm.order, sync: lm.sync, src: lm.src };
  { const m = mapa?.estado(); if (m) st.mapa = m; } { const m = multi?.estado(); if (m) st.multi = m; }
  st.head = await headProy(put); if (escSrc) { st.esc = escSrc; } if (escSrc === 'gente' || layers.some(L => L.ctx?.input?.type === 'gente')) st.gente = GEN.estado(); if (escSrc === 'cuerpo' || layers.some(L => L.ctx?.input?.type === 'cuerpo')) st.cuerpo = CUF.estado();
  const parts = [st.source.kind === 'camera' ? (/front|frontal|user/i.test(st.source.label) ? 'cámara frontal' : 'cámara') : st.source.kind === 'file' ? (srcFile.type.startsWith('image/') ? 'foto' : 'vídeo') : null,
    (n => n ? n + (n === 1 ? ' capa' : ' capas') : null)(layers.filter(L => L.kind === 'video').length), layers.some(L => L.kind === 'mask') ? 'máscaras' : null, st.long ? 'Long Movie' : null, st.head ? 'Cara 3D' : null].filter(Boolean);
  return { st, ids: [...ids], summary: [cur.name, ...parts].join(' · ') };
}
async function saveProject(asNew) {
  let name = curProject && !asNew ? curProject.name : null;
  if (!name) { name = await ask({ title: asNew && curProject ? 'Guardar como' : 'Guardar proyecto', msg: 'Nombre del proyecto', value: (curProject ? curProject.name + ' (2)' : cur.name.replace(/^[^·]*· /, '') + ' · ' + new Date().toLocaleDateString('es', { day: 'numeric', month: 'short' })), ok: 'Guardar' }); if (!name) return; }
  toast('Guardando…');
  try { const [{ st, ids, summary }, thumb] = await Promise.all([captureState(), sceneThumb()]);
    const P = { ...(curProject && !asNew ? curProject : { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now() }), name, updated: Date.now(), state: st, media: ids, summary, thumb: thumb || (curProject && !asNew ? curProject.thumb : null) };
    P.bytes = 0; for (const id of ids) { const m = await media.meta(id); if (m) P.bytes += m.size; }
    await projects.put(P); curProject = P; savedSig = sceneSig(); askPersist();
    collectGarbage([lm.ref && lm.ref.id, lm.ref && lm.ref.tid]).catch(() => {});
    toast('💾 Guardado «' + name + '»'); for (const id of ['save2']) { const b = $(id); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    markSave(); renderProjects();
  } catch (e) { toast('No se pudo guardar: ' + (e.message || e)); console.warn(e); }
}
// ---------- las piezas de una escena guardada (las usan los proyectos y la Pila) ----------
// las capas, hechas pero sin poner. Los identificadores son nuevos: las que procesan a otra se vuelven a atar por su puesto en la lista
async function capasDe(st) { const out = [], nuevas = [];
  for (const d of st.layers || []) { let L = null;
    if (d.kind === 'main') L = { id: 'main', kind: 'main', name: 'Efecto principal', mode: d.mode, opacity: d.opacity, visible: d.visible, xf: d.xf, removed: !!d.removed, pp: !!d.pp, muF: d.muF, ctx: {} };
    else if (d.kind === 'fx') { const f = d.input && d.input.media ? await media.get(d.input.media) : d.input?.sel || null; L = Object.assign(await makeFxLayer(d.input.type, f, all().findIndex(p => p.name === d.cur.name), { ...clone(DEFAULTS), ...d.cur }), { mode: d.mode, opacity: d.opacity, visible: d.visible, xf: d.xf, pp: !!d.pp, muNo: !!d.muNo, muF: d.muF }); }
    else if (d.kind === 'video') { const f = await media.get(d.media); if (f) L = Object.assign(addLayerFromFile(f, true), { name: d.name, mode: d.mode, opacity: d.opacity, visible: d.visible, fit: d.fit, xf: d.xf, muF: d.muF }); }
    else if (d.kind === 'mask') L = { id: 'M' + (++maskSeq), kind: 'mask', name: 'Máscara', type: d.type || 'nodes', resto: d.resto ? 1 : 0, visible: d.visible, nodes: d.nodes || [], closed: d.closed, invert: d.invert, width: d.width, feather: d.feather, strokes: d.strokes || [], follow: !!d.follow, part: d.part || 'all' };
    if (L) out.push(L); nuevas.push(L); }
  st.layers?.forEach((d, k) => { const L = nuevas[k]; if (L && d.kind === 'fx' && d.input && d.input.type === 'layer') L.ctx.input.src = typeof d.input.src === 'number' ? nuevas[d.input.src]?.id || 'below' : 'below'; });
  if (!out.some(L => L.kind === 'main')) out.push({ id: 'main', kind: 'main', name: 'Efecto principal', mode: 0, opacity: 1, visible: true, ctx: {} });
  return out; }
const tiraCapas = Ls => Ls.forEach(L => L.kind === 'video' ? disposeLayer(L) : disposeFx(L));
// cambia las capas de golpe. Las zonas del Mapping se quedan: son de la pared
function ponCapas(Ls) { const viejas = layers, zonas = viejas.filter(L => L.mcP === 'mapa'); layers = [...Ls, ...zonas]; activeL = Ls.find(L => L.kind === 'main'); R = RM; tiraCapas(viejas.filter(L => L.mcP !== 'mapa')); }
// la fuente: la misma cámara (o la frontal o trasera equivalente) o el archivo guardado. sigue = si ya está puesta, no se toca
async function fuenteDe(s, sigue) {
  if (s.kind === 'camera') { const del = s.facing ? s.facing === 'user' : /front|frontal|user/i.test(s.label || ''), ya = srcKind === 'camera' && camStream?.active, opt = $('cams').selectedOptions[0];
    if (sigue && ya && ($('cams').value ? $('cams').value === s.id || del === /front|frontal|user/i.test(opt?.textContent || '') && !s.id : del === (camFacing === 'user'))) return;
    await listCams(); const sel = $('cams'), opts = [...sel.options], o = opts.find(x => x.value && x.value === s.id) || (del && !s.facing ? opts.find(x => /front|frontal|user/i.test(x.textContent)) : null);
    sel.value = o ? o.value : ''; try { await startCamera(o ? undefined : s.facing); } catch (e) { toast('Cámara no disponible: ' + e.message); } }
  else if (s.kind === 'remote') { if (!sigue || srcKind !== 'remote') await useRemoteMain(); }
  else if (s.kind === 'file') { const f = await media.get(s.media); if (f && !(sigue && srcKind === 'file' && srcFile && srcFile.size === f.size && srcFile.name === f.name)) await openFile(f); } }
async function longDe(st) {
  if (!st.long) return; const f = await media.get(st.long.media), tb = await media.get(st.long.thumbs);
      if (f) { const A = { ...st.long.A }; try { A.thumbs = tb ? await createImageBitmap(tb) : null; } catch { A.thumbs = null; }
        lm.order = st.long.order || 'impacto'; lm.sync = st.long.sync !== false; lm.src = !!st.long.src; lm.ref = { id: st.long.media, tid: st.long.thumbs };
        await lmLoad(f, A); lm.seed = st.long.seed || 1; lmPlan(); if (lm.player) lmStart(); kv.set('lm_A', { ...st.long.A }); kv.set('lm_ref', lm.ref); }
}
// ---------- la Pila: cambiar de escena sin parones ----------
// dibuja un fotograma de la escena que viene fuera de la vista, cada vez una pieza (la capa principal o una de efecto), hasta que todas dan imagen
function templaEscena(S) { const t = performance.now(); if (S.lista || t - S.t < 90) return S.lista; S.t = t; const [W, H] = escena2D; if (!S.cola) { const m = S.capas.find(L => L.kind === 'main'), v = S.cur.view || 'cloud', dep = L => L.visible || S.capas.some(F => F.visible && F.ctx?.input?.src === L.id); S.cola = S.capas.filter(L => L.kind === 'fx' && dep(L)).slice(0, 6).reverse().map(L => ({ L, n: 0 })); if (m && m.visible && !m.removed && dirGrupo(v) !== dirGrupo(cur.view || 'cloud')) S.cola.unshift({ m: 1, n: 0 }); }
  const q = S.cola.find(x => x.n < 2); if (!q) return S.lista = true; if ((q.v = (q.v || 0) + 1) > 24) { q.n = 9; return false; }
  const Q = { ...clone(DEFAULTS), ...clone(q.m ? S.cur : q.L.ctx.cur) }, antes = layers; try { if (q.m) { const P = { ...Q, fit: FIT, lv: [0.5, 0.4, 0.4, 0], p3T, srcEl: hasSource ? (image || video) : null }; if (P.view === 'spectro' || P.view === 'part3') P.spec = audio.bandsN(SX_NB, 0.016); RM.ensureOut(W, H); RM.cargando = 0; RM.drawScene(P, W, H, t / 1000 + dir.reloj); if (!RM.cargando) q.n++; } else { layers = S.capas; const R2 = q.L.ctx.R; R2.cargando = 0; q.L.outTex = drawFx(q.L, frameP(paramsFor(q.L.ctx.cur, 0.016)), W, H, t + dir.reloj * 1000, null).t; if (!R2.cargando) q.n++; } } catch (e) { console.warn('Pila', e); q.n = 9; } finally { layers = antes; } return false; }
// ¿la escena puesta ya da imagen, o algún motor sigue cargando?
function escenaDaImagen() { const n = performance.now(), car = x => x?.cargando && n - x.cargando < 150, m = layers.find(L => L.kind === 'main'); if (m?.visible && !m.removed && (car(RM) || !SOLOS.has(cur.view) && !escSrc && srcKind && srcKind !== 'none' && !(image || video.readyState >= 2))) return false; return !layers.some(L => L.kind === 'fx' && L.visible && !L.mcP && car(L.ctx.R)); }
const USA_CAB = new Set(['head', 'escu', 'doble', 'cuer', 'rx']);
async function ponEscena(S) { const st = S.st; mcui.vacia(); if (st.mc) store.set('mc', st.mc); if (LT.sel) ltSelect(null); if (activeL?.mcP === 'mapa') mapa.alPanel('pila'); ponCapas(S.capas); cur = S.cur; const i = all().findIndex(p => p.name === cur.name); if (i >= 0) curIdx = i; curProject = null; savedSig = '';
  setEsc(esFuente(st.esc) ? st.esc : ''); if (escSrc) mainInput = escSrc; if (st.gente) GEN.pon(st.gente); if (st.cuerpo) CUF.pon(st.cuerpo); presetName(); multi?.pon(st.multi); dir.sucia = true; if (!$('sheet').classList.contains('closed') && (curSec === 'pre' || curSec === 'aj')) { dir.sucia = false; refreshUI(); } renderLayers();
  const h = st.head, usa = h && (h.src || USA_CAB.has(cur.view) || S.capas.some(L => USA_CAB.has(L.ctx?.cur?.view))), misma = h && (h.cara || 0) === CAB.cara && (!!CAB.cara || (h.datos ? h.ficha.id : '') === CAB.fija) && !!h.src === headSrc; if (usa && !misma) await headDeProy(h, k => media.get(k)); else if (!h?.src && headSrc) setHeadSrc(false, true);
  await fuenteDe(st.source || { kind: 'none' }, true); if (st.long && !(lm.ref && lm.ref.id === st.long.media)) await longDe(st); markView(); markLong(); markHead(); hideStart(); }
async function openProject(id) {
  if (curProject && sceneSig() !== savedSig && !(await ask({ title: 'Cambios sin guardar', msg: '«' + curProject.name + '» tiene cambios sin guardar. ¿Abrir el otro proyecto igualmente?', ok: 'Abrir' }))) return;
  const P = await projects.get(id); if (!P) { toast('Ese proyecto ya no existe'); return; }
  toast('Abriendo «' + P.name + '»…'); await ready; const st = P.state;
  try {
    // 1) efecto y ajustes (de la capa principal)
    activateLayer(layers.find(L => L.kind === 'main'), true);
    const i = all().findIndex(p => p.name === st.cur.name); if (i >= 0) curIdx = i; cur = { ...clone(DEFAULTS), ...clone(st.cur) }; refreshUI();
    // 2) capas y máscaras
    mcui.vacia(); if (st.mc) store.set('mc', st.mc); if (st.dmx) dmx.pon(st.dmx);
    ponCapas(await capasDe(st)); if (st.mapa) mapa.pon(st.mapa);   // un proyecto sin zonas no toca las que hay: son de la pared, no de la escena
    renderLayers(); multi?.pon(st.multi);
    // 3) Cara 3D
    if (st.head) await headDeProy(st.head, k => media.get(k));
    else if (headSrc) setHeadSrc(false, true);
    setEsc(esFuente(st.esc) ? st.esc : ''); if (escSrc) mainInput = escSrc; if (st.gente) GEN.pon(st.gente); if (st.cuerpo) CUF.pon(st.cuerpo);
    // 4) fuente: la misma cámara (o la frontal/trasera equivalente) o el archivo guardado
    const s = st.source || { kind: 'none' }; await fuenteDe(s);
    await longDe(st);   // 5) Long Movie con su montaje
    // Rostro 3D sobre un archivo: se vuelve a capturar
    if (cur.view === 'face' && s.kind === 'file' && srcFile) setTimeout(async () => { let crop = null; try { const det = await detectFace(image || video); if (det) crop = faceCrop(det); } catch {} faCapture(crop); }, 600);
    hideStart(); curProject = P; markView(); markLong(); markHead();
    setTimeout(() => { savedSig = sceneSig(); markSave(); }, 300); renderProjects(); toast('Abierto «' + P.name + '»');
  } catch (e) { toast('No se pudo abrir del todo: ' + (e.message || e)); console.warn(e); }
}
const fmtBytes = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? Math.round(n / 1e6) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
async function renderProjects() {
  const box = $('prlist'); if (!box) return; let list = [];
  try { list = (await projects.list()).filter(P => P.pila == null).sort((x, y) => y.updated - x.updated); } catch { box.textContent = 'No se pueden guardar proyectos en este navegador.'; return; }
  box.innerHTML = list.length ? '' : '<p class="note">Todavía no hay proyectos. Monta una escena y pulsa el disquete.</p>';
  for (const P of list) {
    const row = document.createElement('div'); row.className = 'prj' + (curProject && curProject.id === P.id ? ' on' : '');
    const im = document.createElement('img'); im.className = 'pth'; im.alt = ''; if (P.thumb) { im.src = URL.createObjectURL(P.thumb); im.onload = () => URL.revokeObjectURL(im.src); } im.onclick = () => openProject(P.id);
    const info = document.createElement('div'), nm = document.createElement('b'), sm = document.createElement('small'), pa = document.createElement('div'); pa.className = 'pa';
    nm.textContent = P.name; nm.onclick = () => openProject(P.id);
    sm.textContent = new Date(P.updated).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · ' + fmtBytes(P.bytes || 0) + (P.summary ? '\n' + P.summary : ''); sm.style.whiteSpace = 'pre-line';
    const btn = (t, f) => { const b = document.createElement('button'); b.className = 'ib'; b.dataset.ico = ({ Abrir: 'folder', Exportar: 'export', Renombrar: 'pencil', Duplicar: 'copy', Borrar: 'trash' })[t]; b.setAttribute('aria-label', t); b.title = t; b.innerHTML = icoSVG(b.dataset.ico); b.onclick = f; pa.appendChild(b); };
    btn('Abrir', () => openProject(P.id));
    btn('Exportar', async () => { toast('Preparando el archivo…');
      try { const { blob, name } = await exportProject(P, f => $('prstore').textContent = 'Exportando… ' + Math.round(f * 100) + '%'); await saveBlob(blob, name); toast('Exportado: ' + name); }
      catch (e) { toast('No se pudo exportar: ' + e.message); } renderStore(); });
    btn('Renombrar', async () => { const n = await ask({ title: 'Renombrar', value: P.name, ok: 'Guardar' }); if (!n) return; P.name = n; await projects.put(P); if (curProject && curProject.id === P.id) curProject.name = n; renderProjects(); markSave(); });
    btn('Duplicar', async () => { const Q = { ...P, id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: P.name + ' (copia)', created: Date.now(), updated: Date.now() }; await projects.put(Q); renderProjects(); });
    btn('Borrar', async () => { if (!(await ask({ title: 'Borrar proyecto', msg: '¿Borrar «' + P.name + '»? No se puede deshacer (si lo exportaste, el archivo sigue sirviendo).', ok: 'Borrar' }))) return;
      await projects.del(P.id); if (curProject && curProject.id === P.id) { curProject = null; markSave(); } await collectGarbage([lm.ref && lm.ref.id, lm.ref && lm.ref.tid]); renderProjects(); });
    info.append(nm, sm, pa); row.append(im, info); box.appendChild(row);
  }
  renderStore();
}
async function renderStore() { const e = await storageInfo(); let per = false; try { per = await navigator.storage.persisted(); } catch {}
  $('prstore').textContent = e ? 'Espacio usado por la app: ' + fmtBytes(e.usage || 0) + ' de ' + fmtBytes(e.quota || 0) + ' disponibles' + (per ? ' · protegido para que el sistema no lo borre' : '') + '.' : ''; }
async function saveBlob(blob, name) {
  if (downloads) { await downloads.save({ filename: name, data: blob }); return; }
  try { if (navigator.canShare && /Android|iPhone|iPad/i.test(navigator.userAgent)) { const f = new File([blob], name, { type: 'application/zip' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; } } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000);
}
// disquete: toque = guardar; pulsación larga (o clic derecho) = guardar como
for (const id of ['save2']) { const b = $(id); let t = null, long = false;
  b.addEventListener('pointerdown', () => { long = false; t = setTimeout(() => { long = true; saveProject(true); }, 550); });
  const clear = () => clearTimeout(t); b.addEventListener('pointerup', clear); b.addEventListener('pointerleave', clear); b.addEventListener('pointercancel', clear);
  b.addEventListener('contextmenu', e => { e.preventDefault(); clear(); if (!long) { long = true; saveProject(true); } });
  b.onclick = e => { e.stopPropagation(); if (long) { long = false; return; } const m = $('savemenu'); $('smorig').hidden = !(cur.factory && ajPre[cur.name]); m.hidden = !m.hidden; }; }
$('smpre').onclick = () => { $('savemenu').hidden = true; guardaPreset(); }; $('smorig').onclick = () => { $('savemenu').hidden = true; presetOriginal(); };
$('smguarda').onclick = () => { $('savemenu').hidden = true; saveProject(false); }; $('smpila').onclick = () => { $('savemenu').hidden = true; pila.anade(); };
addEventListener('pointerdown', e => { if (!$('savemenu').hidden && !e.target.closest('#savemenu,#save2')) $('savemenu').hidden = true; }, true);
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(e.shiftKey); } });
$('prsave').onclick = () => saveProject(false); $('prsaveas').onclick = () => saveProject(true);
$('prnew').onclick = async () => {
  if (curProject && sceneSig() !== savedSig && !(await ask({ title: 'Cambios sin guardar', msg: '«' + curProject.name + '» tiene cambios sin guardar. ¿Empezar uno nuevo igualmente?', ok: 'Nuevo' }))) return;
  activateLayer(layers.find(L => L.kind === 'main'), true); layers.forEach(L => L.kind === 'video' && disposeLayer(L)); layers.forEach(disposeFx);
  layers = [activeL = { id: 'main', kind: 'main', name: 'Efecto principal', mode: 0, opacity: 1, visible: true, ctx: {} }]; renderLayers();
  curProject = null; savedSig = ''; markSave(); renderProjects(); toast('Escena nueva: sin capas ni máscaras');
};
$('primport').onclick = () => $('primportf').click();
$('primportf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; toast('Importando…');
  try { const P = await importProject(f, p => $('prstore').textContent = 'Importando… ' + Math.round(p * 100) + '%'); toast('Importado «' + P.name + '»'); renderProjects(); }
  catch (err) { toast(err.message); renderStore(); } };
markSave();
// ---------- modo AR (ARCore) ----------
let ar = null, inAR = false, camWasOn = false, arHintT = null;
function arError(msg) {
  $('arhint').textContent = msg; $('arhint').style.display = ''; document.body.classList.add('inar-msg');
  toast(msg); setTimeout(() => { if (!inAR) { $('arhint').style.display = 'none'; document.body.classList.remove('inar-msg'); } }, 9000);
}
function enterAR() {
  if (!navigator.xr) { arError('Este navegador no tiene WebXR. Abre la app en Chrome (no en Samsung Internet).'); return; }
  if (!R) { arError('El motor aún se está cargando. Espera un segundo y vuelve a pulsar AR.'); return; }
  // liberar la cámara para ARCore y pedir la sesión en el mismo toque (Chrome lo exige)
  camWasOn = !!camStream; stopCam(); video.srcObject = null;
  let req;
  try { req = ARMode.request(navigator.xr, $('overlay')); } catch (e) { arError('No se pudo pedir la sesión AR: ' + e.message); return; }
  if (!cur.view.startsWith('ar-')) { const i = all().findIndex(p => p.view === 'ar-scan'); if (i >= 0) selectPreset(i); }
  try {
    if (!ar) ar = new ARMode(gl, dt => tickParams(dt), () => {
      inAR = false; document.body.classList.remove('inar'); $('ar').classList.remove('on'); clearInterval(arHintT);
      if (camWasOn) startCamera().catch(() => {});
    });
  } catch (e) { req.then(s => s.end()).catch(() => {}); arError('Error interno del modo AR: ' + e.message); return; }
  ar.start(req).then(() => {
    inAR = true; document.body.classList.add('inar'); $('ar').classList.add('on'); hideStart();
    arHintT = setInterval(() => { $('arhint').textContent = ar.status || ''; $('arhint').style.display = ar.status ? '' : 'none'; }, 400);
  }).catch(e => {
    const n = e && e.name, m = (e && e.message) || String(e);
    let hint = '';
    if (n === 'NotSupportedError') hint = ' · Instala o actualiza «Servicios de Google Play para RA» en la Play Store.';
    else if (n === 'SecurityError' || n === 'NotAllowedError') hint = ' · Acepta el permiso de cámara y de RA, y vuelve a pulsar AR.';
    else if (/camera|cámara|busy/i.test(m)) hint = ' · La cámara estaba ocupada: vuelve a pulsar AR.';
    arError('No se pudo iniciar AR (' + (n || 'error') + '): ' + m + hint);
    if (camWasOn) startCamera().catch(() => {});
  });
}
$('ar').onclick = () => inAR ? ar.stop() : enterAR();

// ---------- grabación de clips ----------
let rec = null, chunks = [];
let downloads = lfDownloads; if (!downloads) try { window.claude?.use?.('downloads').then(d => downloads = d).catch(() => {}); } catch {}
$('rec').onclick = async () => {
  if (rec) { rec.stop(); return; }
  if (inAR) { toast('En modo AR no se puede grabar desde la app: usa la grabación de pantalla del móvil'); return; }
  try {
    const vs = canvas.captureStream(30); const tracks = [...vs.getVideoTracks()];
    if (audio.dest && audio.src) tracks.push(...audio.dest.stream.getAudioTracks());
    const types = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
    const mime = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
    rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 12e6 }); chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      const blob = new Blob(chunks, { type: rec.mimeType }); rec = null; $('rec').classList.remove('live'); $('rec').textContent = '● REC';
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm'; const name = 'visuales-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.' + ext;
      try {
        if (downloads) { await downloads.save({ filename: name, data: blob }); }
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
        toast('Clip guardado: ' + name);
      } catch (e) { toast('No se pudo guardar el clip'); }
    };
    rec.start(1000); $('rec').classList.add('live'); $('rec').textContent = '■ STOP';
  } catch (e) { rec = null; toast('No se puede grabar aquí: ' + e.message); }
};

// ---------- pantalla de inicio ----------
function hideStart() { $('start')?.remove(); }
$('s-live').onclick = async () => {
  $('err').textContent = '';
  try { await startCamera(); } catch (e) { $('err').textContent = 'No se pudo abrir la cámara (' + e.message + '). Prueba con un vídeo del teléfono.'; return; }
  try { await audio.useMic(); } catch (e) { toast('Sin micrófono: ' + e.message); }
  updateAudioLabel(); hideStart();
};
$('s-file').onclick = () => $('file').click();
// Pálpito: subir o grabar un vídeo, procesarlo y elegir cuál suena
const GEN = montaGente({ store, toast });
const CUF = montaCuerpo({ store, toast, fuentes: () => FU });
var IOU = montaIdolo({ $, store, toast, dirty, ask, es: isIo, cur: () => cur, R: () => R, guarda: saveBlob, corto: () => shortName(cur), proporcion: () => canvas.width / Math.max(1, canvas.height), fuente: k => srcPick(k), abre: () => openPanelAt('pre'), camara: () => { if (srcKind !== 'camera' || camFacing !== 'user') srcPick('cam-front'); }, marca: () => { markOpb(); try { syncKnobs(); } catch {} }, ve: () => { if (!isIo(cur)) { const i = all().findIndex(isIo); if (i >= 0) selectPreset(i); } } });
const PPU = montaPalpito({ $, cur: () => cur, es: isPp, store, gl, dioDepth, toast, dirty, marca: () => { markOpb(); try { syncKnobs(); } catch {} }, apaga: async () => { const si = !!camStream; await ready; stopCam(); return si; }, enciende: di => startCamera(camFacing).then(() => { try { hideStart(); } catch {} }).catch(e => { if (di) toast('Cámara no disponible: ' + e.message); }), camara: () => camStream, imagen: () => hasSource, guarda: saveBlob, ask, abre: () => openPanelAt('pre'), ve: () => { if (!isPp(cur) || Math.round(cur.ppSrc)) { const i = all().findIndex(p => isPp(p) && !Math.round(p.ppSrc)); if (i >= 0) selectPreset(i); } } });
// Materia (carpeta materia/): escenas en 3D hechas de granos. Otra app, en la misma ventana; desde ella se vuelve con «Ir a Visuales»
var MTU = montaMateria({ $, store, toast, es: isMt, cur: () => cur, curOf, activa: () => activeL, capas: () => layers, R: () => R, hayImagen: () => hasSource || !!escSrc || headSrc || lm.src, abierto: () => !$('sheet').classList.contains('closed') && curSec === 'pre', camara: () => srcPick(camFacing === 'user' ? 'cam-front' : 'cam-back'), deshaz: (m, f, fin) => ltUndo(m, f, fin), cambia: () => { try { syncKnobs(); } catch {} dirty(); } });
$('s-mat').onclick = $('irmateria').onclick = $('mtabre').onclick = () => { const u = new URL(/\/v2\/[^/]*$/.test(location.pathname) ? '../materia/' : './materia/', location.href); u.search = u.hash = ''; location.href = u.href; };

// ---------- bucle principal ----------
const FIT = new URLSearchParams(location.search).get('fit') || 'stretch';
const DSIGN = +(new URLSearchParams(location.search).get('dsign') || -1);
const detail = new DetailDepth(); let detailN = 0, detailWarned = false;
async function wantDetail() {
  if (detail.state !== 'off') return;
  $('engine').textContent = 'Descargando el modelo de detalle…';
  try { await detail.load((f, b) => { $('engine').textContent = 'Descargando el modelo de detalle: ' + (f ? Math.round(f * 100) + ' %' : Math.round(b / 1e6) + ' MB'); }); $('engine').textContent = 'Detalle activo (' + detail.ep.toUpperCase() + ')'; toast('Modo detalle listo'); }
  catch (e) { $('engine').textContent = 'Modo detalle no disponible aquí: se usa el rápido (' + detail.msg + ')'; if (!detailWarned) { detailWarned = true; toast('Modo detalle no disponible: uso el rápido'); } }
}
function runDetail(el, w, h) {
  if (detail.state !== 'ready' || detail.busy) return;
  detail.busy = true;
  detail.infer(el, w, h, cur.mirror).then(r => { R.setDetail(r, DSIGN); detailN++; }).catch(e => { console.warn(e); }).finally(() => { detail.busy = false; });
}
const meters = [...$('meters').children]; meters.forEach((m, i) => m.style.background = BAND_COLORS[i]); const kickE = $('kickdot'); let kickOn = null;
let last = performance.now(), fpsAcc = 0, fpsN = 0, depthN = 0, fpsT = 0;
function tickParams(dt) {
  audio.update(dt);
  if (!$('sheet').classList.contains('closed') && document.querySelector('#p-audio.on')) spec.draw();
  const src0 = audio.sources; if (bandas && (curSec === 'pre' || curSec === 'aj' || curSec === 'audio') && !$('sheet').classList.contains('closed')) bandas.tick(src0); if (!document.body.classList.contains('hidden')) { meters.forEach((m, i) => { const h = Math.round(2 + 20 * audio.levels[i]); if (h !== m.h) { m.h = h; m.style.transform = `scaleY(${(h / 22).toFixed(3)})`; } }); const k = src0.kick > 0.3; if (k !== kickOn) { kickOn = k; kickE.style.background = k ? '#fff' : '#333'; } }   // con transform y solo si cambian: la altura recolocaba la página
  return paramsFor(cur, dt);
}
// parámetros de este fotograma para el preset de una capa (la que se edita o cualquier otra capa de efecto)
function paramsFor(c, dt) {
  const keep = cur; cur = c; try {
  let src = audio.sources; const vu = mando?.vuelo, mv = vu && !vu.quieto; if (mv && window.__lv) { const [low, mid, high, kick] = window.__lv(performance.now() / 1000); src = { ...src, low, mid, high, kick }; } if (vu) src = vu.oido(src);   // moviendo el teléfono que hace de mando (vuelo.js)
  const P = applyTriggers(evolve(applyMods(cur, cur.mods, src, mandosDe(cur, DEFAULTS)), dt, src), dt, src); if (mv) vu.aplica(keep === cur ? cur : null, P); P.lv = window.__lv && !mv ? window.__lv(performance.now() / 1000) : [src.low, src.mid, src.high, src.kick];   // __lv: música simulada en las pruebas automáticas
  if (cur.view === 'spectro' || cur.view === 'part3' || cur.view === 'cord') P.spec = audio.bandsN(SX_NB, dt);
  dirAplica(P); if (md) md.aplica(P); return P; } finally { cur = keep; }
}
// con el foco en ∞, toda la escena, sin recortes de fondo; con el foco a una distancia, solo se quita lo recortado (cercanía 0): el corte propio de cada preset se llevaría el fondo cuando el usuario quiere verlo
function focoP(Q) { if (focusPos === null || !camTrack()) return; if (focusDist(focusPos) === Infinity) { Q.near = 0; Q.far = 0; Q.cut = 0; } else if (focoOn()) Q.cut = 0.015; }
function frameP(Q) { Q.fit = FIT; Q.useDetail = false; focoP(Q); return Q; }
let perfT = 0, perfN = 0, perfAcc = 0, cpuAcc = 0, tFr = 0; const guardaR = { lee: (k, d) => store.get(k, d), pon: (k, v) => store.set(k, v) }, ritmo = new Ritmo(guardaR), registro = new Registro(guardaR); registro.ver = 'v?'; fetch('./sw.js').then(r => r.text()).then(t => { const v = /visuales2-app-(v\d+)/.exec(t)?.[1]; if (v) registro.ver = v; }).catch(() => {});   // la versión publicada, para no mezclar medidas de antes y de después de un arreglo
addEventListener('visibilitychange', () => { if (document.hidden) registro.cierra(); });
// Pixel 2 y Pálpito con un vídeo procesado no miran la cámara: solo, sin otras capas, no hace falta subir la imagen ni calcular su profundidad
const ligero = () => (cur.view === 'pix2' || cur.view === 'palp' && !Math.round(cur.ppSrc || 0)) && !(cur.bgReal > 0) && layers.length < 2;
let pixart = false;
// el tamaño del lienzo se apunta cuando cambia. Preguntarlo en cada fotograma (clientWidth) después de tocar cualquier estilo obligaba a recolocar la página entera 60 veces por segundo (30-dic-2026)
let anC = canvas.clientWidth, alC = canvas.clientHeight; new ResizeObserver(() => { anC = canvas.clientWidth; alC = canvas.clientHeight; }).observe(canvas);
function frame(now) {
  requestAnimationFrame(frame);
  if (glDead) { glWatch(now); return; }
  // límite de fotogramas: en pantallas de 120 Hz evita hacer el doble de trabajo
  // el Mosaico de Pixel 2 pesa muy poco: si nadie ha tocado el límite, va a lo que dé la pantalla (120 en el S23)
  const cap = ligero() && cur.p2Modo === 4 && store.get('fpsCap', null) == null ? 0 : self.__lento || fpsCap; if (cap && now - last < 1000 / cap - 2) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (inAR || self.__quieto) return;   // mientras se escanea una cara, todo el móvil para el detector
  const c0 = performance.now();
  try { dirFrame(dt); } catch (e) { if (!window.__dirErr) { window.__dirErr = 1; console.warn('Director', e); } }
  const tv = now / 1000 + dir.reloj;   // reloj de los efectos: el director lo acelera o lo frena sin saltos
  if (md) try { md.paso(tv); } catch (e) { if (!window.__mdErr) { window.__mdErr = 1; console.warn('Motion Detect', e); } }
  if (R && pila) try { pila.paso(dt, audio.levels ? [...audio.levels, audio.kick] : [0, 0, 0, 0]); } catch (e) { if (!window.__piErr) { window.__piErr = 1; console.warn('Pila', e); } }
  const P0 = tickParams(dt);
  if (!R) return;
  try { segFrame(now); } catch (e) { if (!window.__segErr) { window.__segErr = 1; console.warn('Máscara de personas', e); } }
  try { tinteFrame(escena2D[0], escena2D[1], dt); } catch (e) { if (!window.__ppErr) { window.__ppErr = 1; console.warn('Color por persona', e); } }
  // Mundos y Circuito siempre a la resolución nativa de la pantalla (píxeles y trazos nítidos); el resto, hasta 3× con la calidad elegida
  /* tope para el lienzo y la escena (31-dic-2026): en un ordenador, HD (0,92 MP); en el teléfono, 3,2 MP, que el S23 no alcanza. en un portátil 4K con escala 200 % el lienzo salía a 3840×2012 (7,7 MP) y, aunque el gobernador bajara la escena, ese lienzo
     se seguía pintando y componiendo entero: la Intel Iris no llegaba ni a 40 imágenes. El S23 tiene unos 3 MP y no cambia */
  const lim = Math.sqrt((PC ? 0.92e6 : 3.2e6) / Math.max(1, anC * alC)), dpr = Math.min(lim, cur.view === 'world' ? (devicePixelRatio || 1) : cur.view === 'circ' ? Math.min(devicePixelRatio || 1, 3) * (autoQ ? qAuto : 1) : ligero() && cur.p2Modo === 4 ? Math.min(devicePixelRatio || 1, 3) * (autoQ ? qAuto : 1) : Math.min(devicePixelRatio || 1, 2) * quality * (autoQ ? qAuto : 1));
  if (pixart !== (cur.view === 'world')) document.body.classList.toggle('pixelart', pixart = cur.view === 'world');
  // proyectando: la imagen se dibuja al tamaño y forma del proyector (el teléfono enseña una vista previa)
  const mapOn = !!mapa?.activo(); if (mapOn !== document.body.classList.contains('mapf')) { document.body.classList.toggle('mapf', mapOn); } const sal = mapOn ? salidaMapa() : null; if (mapOn && !proj.on) document.body.style.setProperty('--pa', (sal.w / sal.h).toFixed(4));
  if (mapa?.escanea()) { if (canvas.width !== sal.w || canvas.height !== sal.h) { canvas.width = sal.w; canvas.height = sal.h; } if (mapa.rayas(sal.w, sal.h, performance.now())) { if (proj.on) proj.afterDraw(); mapa.capa(now); return; } }   // el escáner del mapping: la salida entera son sus rayas
  const pz = proj.on ? proj.size() : sal, hd = PC && proj.on ? Math.min(1, Math.sqrt(0.92e6 / (pz.w * pz.h))) : 1, pk = pz ? (cur.view === 'world' || cur.view === 'circ' ? hd : Math.min(hd, Math.max(quality, 0.7) * 1.3 * (autoQ ? qAuto : 1))   /* al proyector, nunca por debajo de lo del S23 aunque la calidad de serie sea menor en una pantalla grande */) : 0;
  const W = pz ? Math.round(pz.w * pk) : Math.max(2, Math.round(anC * dpr)), H = pz ? Math.round(pz.h * pk) : Math.max(2, Math.round(alC * dpr));
  // nitidez.js: sin proyector ni grabación, el lienzo es más grande que la escena (hasta el doble) y la última pasada la amplía; así el gobernador puede bajar la escena sin que se vea borrosa
  const k0 = nitidez && !pz && !rec && !inAR && cur.view !== 'world' && !(cur.view === 'pix2') ? Math.min(lim, devicePixelRatio || 1, Math.min(devicePixelRatio || 1, 2) * quality * 2) : 0, nit = k0 && anC * k0 > W * 1.12;
  const CW = sal ? Math.max(W, sal.w) : nit ? Math.round(anC * k0) : W, CH = sal ? Math.max(H, sal.h) : nit ? Math.round(alC * k0) : H;   // con mapping el lienzo va siempre a la resolución del proyector: los bordes de las zonas tienen que salir nítidos aunque la escena se dibuje más pequeña
  if (canvas.width !== CW || canvas.height !== CH) { canvas.width = CW; canvas.height = CH; } escena2D = [W, H];
  const P = P0; P.fit = FIT; P.useDetail = cur.model === 'detail' && detail.state === 'ready';
  focoP(P);
  if (cur.model === 'detail' && detail.state === 'off' && R.hon) wantDetail();
  const mL = layers.find(L => L.kind === 'main'), mc = mainCur(), Pm = mc === cur ? P : frameP(paramsFor(mc, dt)), RA = RM || R;
  const hon = RA.toca(Pm); P.p3T = p3T; Pm.srcEl = hasSource ? (image || video) : null; Pm.entra = false; rcFrame(P);
  // Multicámara: el realizador decide y se dibujan antes las cámaras con preset que hacen falta ahora
  let mcN = null; try { mcN = mcui && mcui.paso(dt, now, H => H === activeL ? P : H === mL ? Pm : { ...DEFAULTS, ...curOf(H), lv: P.lv }); } catch (e) { if (!window.__mcErr) { window.__mcErr = 1; console.warn('Multicámara', e); } }
  if (mcN) { for (const L of layers) if (L.mcP && L.ctx.R && mcN.has(L)) L.outTex = drawFx(L, L === activeL ? P : frameP(paramsFor(L.ctx.cur, dt)), W, H, tv * 1000, null).t; mcui.tras(); }
  const headOn = headSrc && mc.view !== 'head';
  // Long Movie: el montaje (dos vídeos que se turnan) es la imagen de entrada (de la capa principal o de una capa de efecto)
  const lmWant = mc.view === 'long' || lm.src || fxUsesLong();
  if (lm.player && lm.player.playing && !lmWant && !lm.exporting) { lm.player.pause(); markLong(); }
  const lmPlay = !!(lm.player && lm.player.playing), lmOn = lmPlay && (mc.view === 'long' || !!lm.src);
  let lmEl = null;
  if (lmPlay && lmWant) { const r = lm.player.tick(), el = r && r.el; if (el && el.readyState >= 2 && el.videoWidth) lmEl = el;
    if (lm.exporting && (lm.player.wraps > 0 || !rec)) { lm.exporting = false; $('lmexp').classList.remove('on'); if (rec) $('rec').click(); }
    if (now - lm.tlT > 90 && document.querySelector('#p-long.on')) { lm.tlT = now; drawHead(); } }
  if (lmOn) { Pm.mirror = false; if (lmEl) { RA.uploadVideo(lmEl, lmEl.videoWidth, lmEl.videoHeight); RA.updateDepth(Pm); depthN++; } }
  else if (escSrc) { Pm.mirror = false; if (fuentes().pon(RA, escSrc, tv, Pm, W, H)) { Pm.srcEl = FU.el || Pm.srcEl; RA.updateDepth(Pm); depthN++; newFrame = true; } }
  else if (headOn) { Pm.espejo = Pm.mirror; Pm.mirror = false; if (RA.ensureHead().renderSource(Pm, tv, W, H)) { RA.updateDepth(Pm); depthN++; newFrame = true; } }
  else if (hasSource && !ligero()) {
    const el = image || video, F = focoPaso(el, RA, Pm);
    const ok = image ? image.complete : video.readyState >= 2;
    if (!('requestVideoFrameCallback' in video) && !image) newFrame = true;
    if (F) { newFrame = false; focoPon(F, RA, Pm, tv); depthN++; }
    else if (ok && newFrame) {
      newFrame = false;
      const w = image ? image.naturalWidth : video.videoWidth, h = image ? image.naturalHeight : video.videoHeight;
      if (w && h) { RA.uploadVideo(el, w, h); if (Pm.useDetail && hon) { detail.uso = now; runDetail(el, w, h); } RA.updateDepth(Pm); depthN++; if (image) newFrame = true; }
    }
  }
  const hasLayers = layers.some(L => L.kind === 'video'), fxL = layers.filter(L => L.kind === 'fx' && L.mcP !== 'mapa');
  const mainLive = hasSource || !!escSrc || headOn || lmOn || SOLOS.has(mc.view);
  // Multi: solo se dibujan la cámara que está en el aire, la que va a entrar y las capas fijas
  let muN = null; try { muN = multi && multi.paso(dt, now, P.lv); } catch (e) { if (!window.__muErr) { window.__muErr = 1; console.warn('Multi', e); } }
  if (muN) { uploadLayers(); uploadB(); const ve = new Set(), dib = L => { if (ve.has(L)) return; ve.add(L); if (L.kind === 'main') L.outTex = (mainLive ? RA.drawLayer(Pm, W, H, tv) : RA.clearLayer(W, H)).t; else if (L.kind === 'fx' && L.ctx.R) { const s = L.ctx.input.type === 'layer' && L.ctx.input.src !== 'below' && layers.find(x => x.id === L.ctx.input.src); if (s) dib(s); L.outTex = drawFx(L, L === activeL ? P : frameP(paramsFor(L.ctx.cur, dt)), W, H, tv * 1000, lmEl).t; } };
    multi.dibuja(muN, { RA, gl, W, H, tv, dt, dib, presenta: q => RA.present(conResto(q), W, H, tv) }); grabProjThumb(); }
  else if (!fxL.length) {
    if (mL) mL.outTex = null;
    if (!mainLive && !hasLayers) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    else { uploadLayers(); uploadB(); RA.draw(Pm, W, H, tv, conResto(layers)); dirPinta(W, H, now); grabThumb(); grabProjThumb(); }
  } else {
    // Visuales 2: varias capas de efecto, cada una con su preset, su entrada y su motor; luego se mezclan como las capas de siempre
    uploadLayers(); uploadB();
    // capas anidadas: la que se procesa se dibuja aunque esté oculta, y se dibuja de abajo arriba para que cada una tenga ya lo de debajo
    const usado = new Set(fxL.filter(L => L.visible && L.ctx.input.type === 'layer').map(L => L.ctx.input.src));
    // la capa que se está editando con los dedos se queda en su último fotograma: las demás siguen y la edición va ligera
    const hl = LT.hielo && LT.hielo.L === LT.sel ? LT.sel : null;
    if (mL && mL === hl) mL.outTex = LT.hielo.t.t; else if (mL) mL.outTex = mL.visible || usado.has(mL.id) ? (mainLive ? RA.drawLayer(Pm, W, H, tv) : RA.clearLayer(W, H)).t : null;
    for (const L of [...fxL].reverse()) if (!L.mcP) L.outTex = L === hl ? LT.hielo.t.t : L.visible || usado.has(L.id) ? drawFx(L, L === activeL ? P : frameP(paramsFor(L.ctx.cur, dt)), W, H, tv * 1000, lmEl).t : null;
    if (LT.sel && !LT.hielo && LT.sel.outTex && LT.sel.kind !== 'video' && layers.filter(L => L.visible && !L.removed && L.kind !== 'mask').length > 1) LT.hielo = { L: LT.sel, t: RA.congela(LT.sel.outTex, W, H) };
    // una capa sangrada con «Sin fondo» sustituye a la que procesa (si no, se verían las dos); bajar su opacidad va devolviendo la original
    let pila = layers; for (const F of fxL) if (F.visible && F.mode === 14 && F.ctx.input.type === 'layer' && F.ctx.input.src !== 'below') { const id = F.ctx.input.src; pila = pila.map(x => x.id === id && x.visible ? { ...x, opacity: x.opacity * (1 - F.opacity) } : x); }
    RA.present(conResto(pila), W, H, tv); grabProjThumb();
  }
  try { pfxFrame(W, H, P0.lv); } catch (e) { if (!window.__pfxErr) { window.__pfxErr = 1; console.warn('Pixel FX', e); } }
  if (pila) try { pila.pintaPaso(W, H, tv, dt); } catch (e) { if (!window.__piErr) { window.__piErr = 1; console.warn('Pila', e); } }
  if (mapOn) try { mapaFrame(W, H, CW, CH, tv, dt, P0.lv, P); } catch (e) { if (!window.__mapErr) { window.__mapErr = 1; console.warn('Mapping', e); } }
  if (nit && !mapOn) try { (nitP ||= new Nitidez(gl)).pinta(W, H, CW, CH); } catch (e) { nitidez = false; console.warn('Nitidez', e); }
  try { mapa?.capa(now); } catch (e) { if (!window.__mapErr) { window.__mapErr = 1; console.warn('Mapping', e); } }
  if (dmx) try { dmx.paso(dt, CW, CH, now); } catch (e) { if (!window.__dmxErr) { window.__dmxErr = 1; console.warn('DMX', e); } }
  if (proj.on) proj.afterDraw();
  if (bakeShot) { const f = bakeShot; bakeShot = null; canvas.toBlob(f, 'image/png'); }
  const js = performance.now() - c0, dms = tFr ? now - tFr : 16; tFr = now; cpuAcc += js; perfAcc += dt; perfN++;
  { const meta = self.__meta = Math.min(self.__lento || cap || 60, 60); if (autoQ && !self.__lento) { ritmo.preset(cur.name || '?', now); ritmo.paso(now, dms, meta); qAuto = ritmo.q; self.__justo = ritmo.justo; } registro.paso(cur.name || '?', dms, js, W, H, autoQ ? ritmo.n : 0, self.__justo || 0, meta); registro.marca(gl, now); }
  if (now - perfT > 2000) { window.__perf = { fps: perfN / perfAcc, cpu: cpuAcc / perfN, q: qAuto, W, H, justo: self.__justo || 0 }; perfT = now; perfN = 0; perfAcc = 0; cpuAcc = 0; }
  fpsAcc += dt; fpsN++;
  if (mando) try { mando.paso(now); } catch (e) { if (!window.__maErr) { window.__maErr = 1; console.warn('Mando', e); } }
  if (now - fpsT > 1000) { $('fps').textContent = Math.round(fpsN / fpsAcc) + ' fps · ' + (P.useDetail ? 'detalle ' + (detailN / fpsAcc).toFixed(1) : 'rápido ' + Math.round(depthN / fpsAcc)) + '/s · ' + W + '×' + H + (window.__perf ? ' · CPU ' + window.__perf.cpu.toFixed(1) + ' ms' : ''); fpsAcc = 0; fpsN = 0; depthN = 0; detailN = 0; fpsT = now; }
  window.__dbg = { lv: audio.levels.map(v => +v.toFixed(2)).concat(+audio.kick.toFixed(2)), fps: $('fps').textContent, range: R.range, grid: R.grid && [R.grid.w, R.grid.h] };
}
if (!ESPEJO) requestAnimationFrame(frame);

// arranque
try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {}); } catch {}
selectPreset(Math.min(store.get('last', 0), all().length - 1));
updateAudioLabel(); listCams();
if (store.get('cam', '')) setTimeout(() => { $('cams').value = store.get('cam', ''); }, 500);
poke();
// modo de prueba automática: ?test=archivo.mp4
const q = new URLSearchParams(location.search).get('test');
const lq = new URLSearchParams(location.search).get('lm');
if (lq) ready.then(async () => { const pv = new URLSearchParams(location.search).get('p'); if (pv) selectPreset(+pv); hideStart(); const b = await (await fetch(lq)).blob(); await lmLoad(new File([b], lq.split('/').pop(), { type: 'video/mp4' })); });
if (q) ready.then(async () => { const pv = new URLSearchParams(location.search).get('p'); if (pv) selectPreset(+pv); const b = await (await fetch(q)).blob(); await openFile(new File([b], q, { type: b.type || (q.endsWith('.png') ? 'image/png' : 'video/mp4') })); hideStart(); const pi = new URLSearchParams(location.search).get('p'); if (pi) selectPreset(+pi); });


// ---------- capas con los dedos, sobre la imagen ----------
// Mantener un dedo quieto 3 s sobre el contenido de una capa la elige (un aro se va llenando bajo el dedo). Se queda en su último fotograma, con
// su transparencia, mientras las demás siguen moviéndose. Dos dedos: sitio, tamaño y giro a la vez. Un dedo a los lados: opacidad (o lo que diga
// el menú de abajo, LT.tool: mover o fusión). La × blanca de la derecha la elimina (con deshacer); «Listo», o tocar donde no hay nada, la suelta.
// Doble toque: a su sitio. Mientras no hay capa elegida, los dedos mandan en el efecto.
var ltOn = store.get('layerTouch', true);
const LT = { sel: null, ptr: new Map(), mode: null, base: null, moved: 0, t0: 0, lastTap: 0, wait: false, cand: null, holdT: 0, ringT: 0, idleT: 0, boxT: 0, box: [0, 0, 1, 1], undo: null, tool: 'o', hielo: null };
const LT_HOLD = 3000, LT_ID = () => ({ x: 0, y: 0, r: 0, s: 1 });
const ltXf = L => L.xf || (L.xf = LT_ID());
function ltList() { return layers.filter(L => L.visible && !L.removed && L.kind !== 'mask' && (L.kind !== 'video' || L.w) && (L.kind !== 'fx' || L.outTex)); }
const ltActive = () => ltOn && ltList().length >= 1 && !(cur.view === 'cflow' && cur.cfFinger);
function ltFit(L) { if (L.kind !== 'video') return [0, 0, 1, 1]; const a = L.w / L.h, c = canvas.width / canvas.height; let fw = 1, fh = 1;
  if (L.fit === 'contain') { if (a > c) fh = c / a; else fw = a / c; } else { if (a > c) fw = a / c; else fh = c / a; } return [(1 - fw) / 2, (1 - fh) / 2, fw, fh]; }
// imagen pequeña de la capa (LTN × LTN, de abajo a arriba) para saber dónde tiene contenido
const LTN = 48, ltCv = document.createElement('canvas'); ltCv.width = ltCv.height = LTN; const ltX = ltCv.getContext('2d', { willReadFrequently: true });
function ltGrid(L) {
  try {
    if (L.kind === 'video') { ltX.clearRect(0, 0, LTN, LTN); ltX.save(); ltX.translate(0, LTN); ltX.scale(1, -1); ltX.drawImage(L.el, 0, 0, LTN, LTN); ltX.restore(); return ltX.getImageData(0, 0, LTN, LTN).data; }
    const RA = RM || R, tex = L.outTex || (L.kind === 'main' && RA.outT ? (RA.viewT || RA.outT).t : null); return tex ? RA.sampleGrid(tex, ...escena2D, LTN) : null;
  } catch (e) { return null; }
}
// ¿se ve esa capa en ese punto? Depende del modo de fusión: en los que aclaran, el negro no se ve; en los que oscurecen, el blanco
function ltShows(L, g, k) { if (L.kind === 'video' && g[k + 3] < 40) return false; const l = (g[k] * 0.3 + g[k + 1] * 0.59 + g[k + 2] * 0.11) / 255, m = L.mode || 0;
  if (m >= 1 && m <= 3) return l < 0.9; if ((m >= 4 && m <= 7) || m >= 11 || !m) return l > 0.06; if (m >= 8 && m <= 10) return Math.abs(l - 0.5) > 0.08; return true; }
// near: si el dedo cae en un hueco, la capa cuyo contenido queda más cerca
function ltHit(cx, cy, near) { let best = null, bd = 1e9;
  const r = canvas.getBoundingClientRect(), ux = (cx - r.left) / r.width, uy = 1 - (cy - r.top) / r.height, asp = canvas.width / canvas.height;
  for (const L of ltList()) {
    if (L.opacity < 0.03) continue;
    const t = L.xf || LT_ID(), px = (ux - 0.5 - t.x) * asp, py = uy - 0.5 - t.y, c = Math.cos(-t.r), s = Math.sin(-t.r);
    const f = ltFit(L), qx = ((c * px - s * py) / t.s / asp + 0.5 - f[0]) / f[2], qy = ((s * px + c * py) / t.s + 0.5 - f[1]) / f[3];
    const out = qx < 0 || qx > 1 || qy < 0 || qy > 1; if (out && !near) continue;
    const g = ltGrid(L); if (!g) { if (out) continue; return L; }
    // un dedo tapa más que un punto: vale el contenido de alrededor
    const X = Math.floor(qx * LTN), Y = Math.floor(qy * LTN); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = X + i, b = Y + j; if (a >= 0 && b >= 0 && a < LTN && b < LTN && ltShows(L, g, (b * LTN + a) * 4)) return L; }
    if (near) for (let b = 0; b < LTN; b++) for (let a = 0; a < LTN; a++) { const d = Math.hypot((a - X) * f[2] * asp, (b - Y) * f[3]) * t.s; if (d < bd && ltShows(L, g, (b * LTN + a) * 4)) { bd = d; best = L; } }
  }
  return best || (near ? ltList()[0] || null : null);
}
// caja que ocupa lo que se ve de la capa (para que el marco y la × queden pegados al contenido, no a la pantalla entera)
function ltBounds(L, soft) {
  const g = ltGrid(L); let x0 = LTN, y0 = LTN, x1 = -1, y1 = -1; if (g) for (let y = 0; y < LTN; y++) for (let x = 0; x < LTN; x++) if (ltShows(L, g, (y * LTN + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const b = x1 < 0 ? [0, 0, 1, 1] : [x0 / LTN, y0 / LTN, (x1 + 1) / LTN, (y1 + 1) / LTN]; // mientras está elegida la caja solo crece: si siguiera al contenido, la × y el ✓ se moverían bajo el dedo
  LT.box = soft ? LT.box.map((v, i) => i < 2 ? Math.min(v, b[i]) : Math.max(v, b[i])) : b;
}
// marco de la capa elegida, con la × y el ✓ en sus esquinas y una etiqueta con lo que se está cambiando
function ltDraw() {
  const el = $('lsel'), lb = $('lsell'), dx = $('lseldel'), L = LT.sel; if (!L || !layers.includes(L)) { el.hidden = lb.hidden = dx.hidden = true; LT.sel = null; return; }
  const r = canvas.getBoundingClientRect(), t = ltXf(L), f = ltFit(L), B = LT.box, w = f[2] * (B[2] - B[0]) * r.width * t.s, h = f[3] * (B[3] - B[1]) * r.height * t.s;
  // centro del contenido, llevado por el giro y la escala de la capa (px, con la y hacia abajo)
  const ox = (f[0] + f[2] * (B[0] + B[2]) / 2 - 0.5) * r.width * t.s, oy = -(f[1] + f[3] * (B[1] + B[3]) / 2 - 0.5) * r.height * t.s, c = Math.cos(t.r), s = Math.sin(t.r);
  const cx = r.left + (0.5 + t.x) * r.width + ox * c + oy * s, cy = r.top + (0.5 - t.y) * r.height - ox * s + oy * c;
  el.hidden = false; el.style.cssText = `left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${-t.r}rad)`;
  const ex = Math.abs(w / 2 * c) + Math.abs(h / 2 * s), ey = Math.abs(w / 2 * s) + Math.abs(h / 2 * c), top = Math.max(r.top, 0) + 104, K = (v, a, b) => Math.max(a, Math.min(b, v));
  const L0 = Math.max(r.left, 0) + 8, R0 = Math.min(r.right, innerWidth) - 48; dx.hidden = lb.hidden = false; dx.style.left = K(cx + ex - 22, L0, R0) + 'px'; dx.style.top = K(cy - ey - 22, top - 40, innerHeight - 140) + 'px';
  let a = Math.round(-t.r * 180 / Math.PI) % 360; if (a > 180) a -= 360; if (a < -180) a += 360;
  lb.textContent = LT.mode === 'b' ? `Fusión: ${BLENDS[L.mode || 0]}` : LT.mode === 'o' ? `Opacidad ${Math.round(L.opacity * 100)} %` : LT.mode === 't' ? `${Math.round(t.s * 100)} % · ${a}°` : `${layerTitle(L)} · ${Math.round(L.opacity * 100)} %`;
  lb.style.left = K(cx - ex, L0, innerWidth - 150) + 'px'; lb.style.top = K(cy + ey + 8, top + 56, innerHeight - 40) + 'px';
}
function ltSelect(L) { if (L) dz.cierra(); if (L !== LT.sel) { LT.tool = 'o'; if (LT.hielo) { (RM || R).free(LT.hielo.t); LT.hielo = null; } } LT.sel = L; LT.mode = null; clearInterval(LT.boxT); ltBarra(); if (L) { ltBounds(L); LT.boxT = setInterval(() => { if (!LT.ptr.size && LT.sel) { ltBounds(LT.sel, true); ltDraw(); } }, 400); } ltDraw(); ltIdle();
  if (L && !store.get('ltHint4', false)) { store.set('ltHint4', true); toast('Dos dedos: tamaño, giro y sitio, todo a la vez. Un dedo a los lados: opacidad'); } }
function ltIdle() { clearTimeout(LT.idleT); if (LT.sel) LT.idleT = setTimeout(() => { if (!LT.ptr.size) ltSelect(null); else ltIdle(); }, 12000); }
function ltStats() { const a = [...LT.ptr.values()], n = a.length, mx = a.reduce((s, p) => s + p.x, 0) / n, my = a.reduce((s, p) => s + p.y, 0) / n; return { n, mx, my, d: Math.max(1, a.reduce((s, p) => s + Math.hypot(p.x - mx, p.y - my), 0) / n) }; }
function ltBase() {   // punto de partida del gesto con los dedos que hay ahora
  const L = LT.sel, s = ltStats(); LT.base = { ...s, xf: { ...ltXf(L) }, op: L.opacity }; LT.rot = 0; for (const p of LT.ptr.values()) p.a = Math.atan2(p.y - s.my, p.x - s.mx);
}
// giro + escala + desplazamiento alrededor de los dedos: lo que hay debajo de ellos se queda debajo
function ltApply(L, k, da, mx, my) {
  const r = canvas.getBoundingClientRect(), B = LT.base, asp = r.width / r.height, N = (x, y) => [((x - r.left) / r.width - 0.5) * asp, 0.5 - (y - r.top) / r.height], a = N(B.mx, B.my), b = N(mx, my);
  const s1 = Math.max(0.05, Math.min(10, B.xf.s * k)); k = s1 / B.xf.s; let R1 = B.xf.r - da; if (da) { const q = Math.PI / 2, n = Math.round(R1 / q) * q; if (Math.abs(R1 - n) < 0.05) R1 = n; } const rot = R1 - B.xf.r, c = Math.cos(rot) * k, s = Math.sin(rot) * k;
  const x = B.xf.x * asp - a[0], y = B.xf.y - a[1], t = ltXf(L); t.s = s1; t.r = R1; t.x = Math.max(-1.5, Math.min(1.5, (b[0] + c * x - s * y) / asp)); t.y = Math.max(-1.5, Math.min(1.5, b[1] + s * x + c * y));
}
function ltCancelHold() { clearTimeout(LT.holdT); clearTimeout(LT.ringT); LT.cand = null; $('lring').hidden = true; }
canvas.addEventListener('pointerdown', e => {
  if (e.ltSkip || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (!LT.sel) {   // sin capa elegida: el dedo es para el efecto, pero si se queda quieto 3 s elige la capa que hay debajo
    LT.downs = (LT.downs || new Set()).add(e.pointerId); if (LT.downs.size > 1 || dz.on || !ltActive()) { ltCancelHold(); return; }
    const x = e.clientX, y = e.clientY, id = e.pointerId; LT.cand = { x, y, id };
    const ya = e.antes || 0;   // el mando a distancia avisa de cuánto lleva ya el dedo quieto
    LT.ringT = setTimeout(() => { if (!LT.cand) return; const g = $('lring'); g.style.left = x + 'px'; g.style.top = y + 'px'; g.hidden = false; }, Math.max(0, 600 - ya));
    // un fotograma más: si la app iba atascada, llegan antes los movimientos del dedo
    LT.holdT = setTimeout(() => requestAnimationFrame(() => { const c = LT.cand; if (gest.g || !c || c.id !== id) { ltCancelHold(); return; } ltCancelHold(); c.L = ltHit(x, y, true); if (!c.L) return; LT.downs.clear();
      // el efecto suelta el dedo: desde aquí es de la capa
      const ev = new PointerEvent('pointercancel', { pointerId: id, clientX: x, clientY: y, bubbles: true }); ev.ltSkip = true; canvas.dispatchEvent(ev);
      try { navigator.vibrate && navigator.vibrate(30); } catch {} ltSelect(c.L); LT.ptr.set(id, { x, y }); LT.moved = 0; LT.t0 = -1e9; LT.wait = false; ltBase(); try { canvas.setPointerCapture(id); } catch {} }), Math.max(300, LT_HOLD - ya));
    return;
  }
  if (!LT.ptr.size) { LT.t0 = performance.now(); LT.moved = 0; LT.wait = false; LT.max = 0; }
  e.stopImmediatePropagation(); try { canvas.setPointerCapture(e.pointerId); } catch {}
  LT.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); LT.max = Math.max(LT.max || 0, LT.ptr.size); LT.mode = null; ltBase(); clearTimeout(LT.idleT);
}, { capture: true });
canvas.addEventListener('pointermove', e => {
  if (LT.cand && e.pointerId === LT.cand.id && Math.hypot(e.clientX - LT.cand.x, e.clientY - LT.cand.y) > 12) ltCancelHold();
  const p = LT.ptr.get(e.pointerId); if (!p) return; e.stopImmediatePropagation();
  LT.moved += Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY;
  const L = LT.sel, B = LT.base; if (!L || !B || LT.wait) return; const S = ltStats(), dx = S.mx - B.mx, dy = S.my - B.my, lk = Math.log(S.d / B.d);
  if (S.n >= 2) { let da = 0; for (const q of LT.ptr.values()) { const a = Math.atan2(q.y - S.my, q.x - S.mx); da += Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)); q.a = a; } LT.rot += da / S.n; }
  if (!LT.mode) {
    if (S.n === 1) { if (Math.hypot(dx, dy) > 6) LT.mode = LT.tool; }
    else if (Math.hypot(dx, dy) > 5 || Math.abs(lk) > 0.02 || Math.abs(LT.rot) > 0.03) LT.mode = 't';
    if (!LT.mode) return; ltBase(); LT.base.m = L.mode || 0; LT.rot = 0; return;
  }
  if (LT.mode === 'b') { const n = BLENDS.length; L.mode = ((B.m + Math.trunc(dx / 34)) % n + n) % n; }
  else if (LT.mode === 'o') { L.opacity = Math.max(0.05, Math.min(1, B.op + dx / (canvas.getBoundingClientRect().width * 0.55))); syncLayerOp(L); }
  else ltApply(L, LT.mode === 't' ? S.d / B.d : 1, LT.mode === 't' ? LT.rot : 0, S.mx, S.my);   // con dos dedos, sitio, tamaño y giro a la vez
  ltDraw();
}, { capture: true });
const ltUp = e => {
  if (e.ltSkip) return; if (LT.downs) LT.downs.delete(e.pointerId); if (LT.cand) ltCancelHold();
  if (!LT.ptr.has(e.pointerId)) return; e.stopImmediatePropagation(); LT.ptr.delete(e.pointerId);
  if (LT.ptr.size) { LT.wait = true; return; }   // al levantar dedos no salta: espera a soltarlos todos
  const tap = LT.moved < 12 && performance.now() - LT.t0 < 450 && LT.max === 1; if (LT.mode === 'b') renderLayers(); LT.mode = null; LT.base = null;
  if (tap && e.type === 'pointerup') { const h = ltHit(e.clientX, e.clientY), now = performance.now();
    if (!h) ltSelect(null); else if (h !== LT.sel) ltSelect(h);
    else if (now - LT.lastTap < 350) { h.xf = LT_ID(); toast('Capa a su sitio'); LT.lastTap = 0; } else LT.lastTap = now; }
  ltDraw(); ltIdle(); dirty();
};
canvas.addEventListener('pointerup', ltUp, { capture: true }); canvas.addEventListener('pointercancel', ltUp, { capture: true });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', () => { if (LT.sel) ltDraw(); });
$('lseldel').onclick = () => { const L = LT.sel; if (L) removeLayer(L); };
// el menú de la capa: qué hace un dedo a los lados mientras está elegida
const LT_TOOLS = [['o', 'Opacidad'], ['m', 'Mover'], ['b', 'Fusión'], ['ok', 'Listo']];
function ltTool(k) { if (!LT.sel) return; if (k === 'x') { removeLayer(LT.sel); return; } if (k === 'ok') { ltSelect(null); return; } LT.tool = k; ltBarra(); ltIdle(); }
function ltBarra() { const b = $('lbar'); b.hidden = !LT.sel; for (const e of b.children) { const on = e.dataset.k === LT.tool; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); } }
for (const [k, n] of LT_TOOLS) { const e = document.createElement('button'); e.type = 'button'; e.dataset.k = k; e.textContent = n; e.onclick = () => ltTool(k); $('lbar').append(e); }
// quitar una capa de cualquier tipo; las de efecto, vídeo e imagen se pueden recuperar durante 7 s
function removeLayer(L) {
  if (LT.sel === L) ltSelect(null);
  if (L.kind === 'main') { const F = layers.some(x => x.kind === 'fx' && !x.mcP); removeMain(L); if (!F) ltUndo('Capa quitada', () => unremoveMain()); return; }
  const before = layers.slice(), i = layers.indexOf(L), mask = i > 0 && layers[i - 1].kind === 'mask' ? layers[i - 1] : null, act = activeL === L;
  layers = layers.filter(x => x !== L && x !== mask);
  if (L.kind === 'fx' && act) activateLayer(layers.find(x => x.kind === 'main'), true);
  renderLayers(); dirty(); if (L.el && L.el.pause) L.el.pause();
  if (L.kind === 'mask') return;
  ltUndo('«' + layerTitle(L) + '» quitada', () => { const k = before.filter(x => x === L || x === mask || layers.includes(x)); for (const x of layers) if (!k.includes(x)) k.unshift(x); layers = k; if (L.el && L.el.play && !L.img) L.el.play().catch(() => {}); renderLayers(); dirty(); },
    () => { if (L.kind === 'fx') disposeFx(L); else if (L.kind === 'video') disposeLayer(L); });
}
function ltUndo(msg, back, end) {
  if (LT.undo) LT.undo.done(); const b = $('lundo'); $('lundot').textContent = msg; b.hidden = false;
  const U = LT.undo = { done: () => { clearTimeout(U.t); if (LT.undo === U) { LT.undo = null; b.hidden = true; } end && end(); } }; U.t = setTimeout(U.done, 7000);
  $('lundob').onclick = () => { clearTimeout(U.t); LT.undo = null; b.hidden = true; back(); };
}
function syncLayerOp(L) { document.querySelectorAll(`[data-id="${L.id}"] .op input[type=range]`).forEach(i => { i.value = L.opacity; const o = i.parentNode.querySelector('output'); if (o) o.textContent = Math.round(L.opacity * 100) + '%'; }); }
window.__g.layers = () => layers; window.__g.addLayer = f => addLayerFromFile(f); window.__g.lt = () => LT; window.__g.addFx = (i, f) => makeFxLayer(f ? 'photo' : 'cam-back', f, i).then(L => { layers.unshift(L); renderLayers(); return L.id; }); window.__g.act = () => activeL && activeL.id; window.__g.plist = () => snapList(); window.__g.dz = dz; window.__g.fam = () => famOf(cur);
$('ltchk').checked = ltOn;
$('ltchk').onchange = () => { ltOn = $('ltchk').checked; store.set('layerTouch', ltOn); if (!ltOn) ltSelect(null); };

// ---------- Visuales 2 · índice táctil ----------
// Cuatro pantallas en fila, de izquierda a derecha: Índice → Entrada → Presets → Visuales. La flecha fija de arriba a la
// izquierda va un paso hacia la izquierda (todo el interfaz se desliza a la derecha); al elegir, se avanza hacia la derecha
// hasta los visuales, con el panel abierto en el preset elegido.
Object.assign(ICONS, {
  layer: ['############', '#..........#', '#.########.#', '#.#......#.#', '#.#.####.#.#', '#.#.#..#.#.#', '#.#.####.#.#', '#.#......#.#', '#.########.#', '############'],
  back: ['....#....', '...##....', '..#######', '.########', '..#######', '...##....', '....#....'],
  'cam-back': ['....####....', '############', '#..........#', '#...####...#', '#..#....#..#', '#..#....#..#', '#...####...#', '#..........#', '############'],
  'cam-front': ['..########..', '..#......#..', '..#..##..#..', '..#.####.#..', '..#..##..#..', '..#.####.#..', '..#.####.#..', '..#......#..', '..########..'],
  video: ['############', '#.#.#.#.#.##', '############', '#..........#', '#...##.....#', '#...####...#', '#...##.....#', '############', '#.#.#.#.#.##', '############'],
  long: ['####.####.##', '............', '############', '#..........#', '#.##.##.##.#', '#.##.##.##.#', '#..........#', '############', '#.#.#.#.#.##', '############'],
  photo: ['############', '#..........#', '#.......##.#', '#.......##.#', '#...#......#', '#..###..#..#', '#.#####.##.#', '############'],
  head: ['....####....', '...######...', '..########..', '..##.##.##..', '..########..', '...######...', '....####....', '...######...', '.##########.', '############'],
  multi: ['############', '#....##....#', '#.##.##.##.#', '#.##.##.##.#', '#....##....#', '############', '#....##....#', '#.##.##.##.#', '#.##.##.##.#', '#....##....#', '############'],
  gente: ['.##......##.', '.##......##.', '#.......#...', '.####.####..', '..##...##...', '..##...##.#.', '.#..#.#..#..', '#...#.#...#.', '#...#..#..#.'],
  idolo: ['...######...', '..#......#..', '.#.##..##.#.', '.#........#.', '.#..####..#.', '..##....##..', '...######...', '..#.#..#.#..', '.##########.'],
  palpito: ['....###.....', '.###...###..', '#...###...#.', '#..#...#..#.', '#.#..#..#.#.', '#..#...#..#.', '#...###...#.', '.###...###..', '....###.....'],
  remote: ['.##......##.', '#..#....#..#', '.#..#..#..#.', '..#......#..', '....####....', '....#..#....', '....#..#....', '....#..#....', '....#..#....', '....####....'],
});
function openPanelAt(sec) { if (sec === 'layers') { lpOpen(true); return; } $('sheet').classList.remove('closed'); syncPanel(); showSec(['src', 'pre', 'multi'].includes(sec) ? sec : 'aj'); }
// cambia la entrada de una capa que ya existe (en la principal, la fuente de siempre: cámara, archivo, Long Movie o cabeza)
async function applyInput(L, type, file) {
  if (L.kind === 'main') {
    mainInput = type;
    if (type === 'cam-back' || type === 'cam-front') { try { await startCamera(type === 'cam-front' ? 'user' : 'environment'); if (!audio.label || audio.label === 'Sin audio') audio.useMic().then(updateAudioLabel).catch(() => {}); } catch (e) { toast('Cámara no disponible: ' + e.message); } }
    else if ((type === 'video' || type === 'photo') && file) { try { await openFile(file); } catch (e) { toast('No se pudo abrir: ' + e.message); } }
    else if (type === 'remote') { try { await useRemoteMain(); } catch (e) { toast('Cámaras de amigos: ' + e.message); } }
    hideStart();
  } else await setFxInput(L, type, file);
  renderLayers();
}
renderLayers();

// ---------- Visuales 2 · cámaras de amigos (panel) ----------
const RC_MODES = [['one', 'Una cámara'], ['auto', 'Realizador al ritmo'], ['mosaic', 'Mosaico']], RC_TRANS = [['mezcla', 'Mezcla'], ['corte', 'Corte'], ['fundido', 'Fundido'], ['destello', 'Destello']], RC_EVERY = [4, 8, 16, 32];
{ const o = store.get('rc', {}); if (o.mode) RC.mode = o.mode; if (o.trans) RC.trans = o.trans; if (o.every) RC.every = o.every; if (o.own != null) RC.useOwn = o.own; }
const rcSave = () => store.set('rc', { mode: RC.mode, trans: RC.trans, every: RC.every, own: RC.useOwn });
function rcBtns(id, list, get, set) { const box = $(id); box.innerHTML = ''; for (const [v, t] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.classList.toggle('on', get() === v);
  b.onclick = () => { set(v); rcSave(); for (const x of box.children) x.classList.toggle('on', x === b); }; box.appendChild(b); } }
rcBtns('rcmodes', RC_MODES, () => RC.mode, v => { RC.mode = v; if (v === 'one' && !RC.sel) RC.sel = (RC.sources()[0] || {}).id; renderRC(); });
rcBtns('rctrans', RC_TRANS, () => RC.trans, v => RC.trans = v);
rcBtns('rcevery', RC_EVERY.map(n => [n, n + ' golpes']), () => RC.every, v => RC.every = v);
$('rcown').checked = RC.useOwn; $('rcown').onchange = e => { RC.useOwn = e.target.checked; rcSave(); };
const rcPanelOpen = () => !$('rcwin').hidden;
let rcThumbT = 0, rcQrRoom = null;
function rcQR() { if (rcQrRoom === RC.room + RC.state) return; rcQrRoom = RC.room + RC.state; const c = RC.qr(4), d = $('rcqr'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); d.classList.toggle('off', RC.state === 'off');
  $('rcurl').textContent = RC.state === 'off' ? '' : RC.url; }
function renderRC() {
  if (!$('rcbox')) return; rcQR(); $('rcstat').textContent = RC.status(); $('rcon').textContent = RC.state === 'off' ? 'Activar' : 'Apagar';
  const box = $('rclist'); box.innerHTML = '';
  for (const c of RC.cams) { const d = document.createElement('div'); d.className = 'rcc' + (c.on ? '' : ' off') + (RC.live.has(c.id) ? ' air' : ''); d.dataset.id = c.id;
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; c.thumb = cv;
    const info = document.createElement('div'), row = document.createElement('div'), b = document.createElement('b'), sm = document.createElement('small'); b.textContent = `CÁM ${c.n}` + (c.name ? ' · ' + c.name : '');
    sm.textContent = !c.on ? 'Desconectada (vuelve sola si su móvil sigue en la página)' : [c.el.videoHeight ? c.el.videoWidth + '×' + c.el.videoHeight : 'conectando…', c.bat != null ? 'batería ' + c.bat + ' %' : '', RC.live.has(c.id) ? 'EN DIRECTO' : ''].filter(Boolean).join(' · ');
    info.className = 'rci'; row.className = 'rcb'; info.append(b, sm);
    const air = document.createElement('button'); air.textContent = 'Al aire'; air.onclick = () => { RC.mode = 'one'; RC.sel = c.id; rcSave(); rcBtns('rcmodes', RC_MODES, () => RC.mode, v => { RC.mode = v; renderRC(); }); if (srcKind !== 'remote' && !layers.some(L => L.kind === 'fx' && L.ctx && L.ctx.input.type === 'remote')) useRemoteMain(); };
    const lay = document.createElement('button'); lay.textContent = 'Capa'; lay.title = 'Capa de efecto nueva con esta cámara'; lay.onclick = () => makeFxLayer('remote', c.id, curIdx).then(L => { layers.unshift(L); activateLayer(L, true); renderLayers(); toast('Capa nueva con la cámara ' + c.n); });
    const del = document.createElement('button'); del.textContent = '✕'; del.title = 'Quitar esta cámara'; del.onclick = () => RC.remove(c.id);
    del.style.flex = '0 0 auto'; row.append(air, lay, del); d.append(cv, info, row); box.appendChild(d); }
  rcThumbs();
}
function rcThumbs() { for (const c of RC.cams) { if (!c.thumb) continue; const g = c.thumb.getContext('2d'); if (c.on && c.el.readyState >= 2 && c.el.videoWidth) { const s = Math.max(160 / c.el.videoWidth, 90 / c.el.videoHeight), w = c.el.videoWidth * s, h = c.el.videoHeight * s; g.drawImage(c.el, (160 - w) / 2, (90 - h) / 2, w, h); }
  else { g.fillStyle = '#111'; g.fillRect(0, 0, 160, 90); } } }
RC.on(() => renderRC());
const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
function rcFrame(P) {
  if (RC.state === 'off' && !RC.cams.length) return;
  const fxR = layers.filter(L => L.kind === 'fx' && L.visible && L.ctx && L.ctx.input && L.ctx.input.type === 'remote'), prog = srcKind === 'remote' || fxR.some(L => (L.ctx.input.sel || 'program') === 'program');
  if (prog) { RC.used = 3; if (RC.useOwn) rcOwn(); } RC.tick(P.lv);
  const live = new Set([...(prog ? RC.progLive || [] : []), ...(mcui?.directo() || [])]); for (const L of fxR) { const s = L.ctx.input.sel; if (s && s !== 'program') live.add(s); }
  const air = multi?.aire(); if (air) { live.clear(); for (const s of air) live.add(s); }   // con Multi, solo la que está en el aire
  if (!sameSet(live, RC.live)) { RC.setLive(live); renderRC(); }
  if (performance.now() - rcThumbT > 500 && rcPanelOpen()) { rcThumbT = performance.now(); rcThumbs(); }
}
function showRemotePanel() { if (RC.state === 'off') { RC.start(); store.set('rcOn', true); } $('rcwin').hidden = false; renderRC(); }
$('rcwinx').onclick = () => { $('rcwin').hidden = true; };
addEventListener('pointerdown', e => { const w = $('rcwin'); if (!w.hidden && !w.contains(e.target) && !e.target.closest('#rcover,#dlg')) w.hidden = true; }, true);
$('rcon').onclick = () => { if (RC.state === 'off') { RC.start(); store.set('rcOn', true); } else { RC.stop(); store.set('rcOn', false); } renderRC(); };
const rcBig = () => { if (RC.state === 'off') { RC.start(); store.set('rcOn', true); } const c = RC.qr(10), d = $('rcbigqr'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); $('rcbigurl').textContent = RC.url; $('rcover').hidden = false; };
$('rcbig').onclick = rcBig; $('rcqr').onclick = rcBig; $('rcover').onclick = () => { $('rcover').hidden = true; };
$('rcshare').onclick = async () => { if (RC.state === 'off') { RC.start(); store.set('rcOn', true); } const url = RC.url;
  try { if (navigator.share) await navigator.share({ title: 'Cámara para la fiesta', text: 'Abre esto en el móvil y manda tu cámara a la pantalla de la fiesta:', url }); else { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } } catch {} };
$('rcmain').onclick = () => { useRemoteMain(); toast('Capa principal: programa de las cámaras de amigos'); };
if (store.get('rcOn', false)) RC.start();
if (new URLSearchParams(location.search).has('sig')) Object.assign(window, { __RC: RC, __rcMain: useRemoteMain });   // pruebas
renderRC();

// ---------- Visuales 2 · Multicámara: la mesa (multicam-ui.js) ----------
const camaraDe = p => { const v = p.view || 'cloud'; return !p.oculto && !v.startsWith('ar-') && v !== 'long' && v !== 'mc' && v !== 'skel' && !p.skGame && (!SOLOS.has(v) || v === 'aura' || v === 'apar' || v === 'cuer' || v === 'doble' || v === 'mate' && [3, 5].includes(Math.round(p.mtEsc ?? 5)) || v === 'palp' && Math.round(p.ppSrc || 0) === 1); };   // presets que tratan la imagen de una cámara
var mcui = montaMC({ $, store, toast, RC, audio, all, thumbOf, swatch, corto: shortName, inputEl, setFxInput, releaseInput, makeFxLayer, disposeFx, activateLayer, selectPreset, renderLayers, openPanelAt, curOf, dirty, mando: k => drawKnob(k), info: k => ALLP[k], nuevo: p => ({ ...clone(DEFAULTS), ...clone(p) }),
  activa: () => activeL, principal: () => layers.find(L => L.kind === 'main'), anfitrion: () => layers.find(L => (L.kind === 'main' || L.kind === 'fx') && !L.removed && !L.mcP && curOf(L).view === 'mc') || null, esta: L => layers.includes(L), hijos: () => layers.filter(L => L.mcP), saca: L => { layers = layers.filter(x => x !== L); }, mete: (L, H) => { layers = layers.filter(x => x !== L); layers.splice(layers.indexOf(H) + 1, 0, L); },
  encima: H => layers.find(F => childOf(F) === H) || null, pega: (L, H) => { L.mode = 0; layers.splice(layers.indexOf(H), 0, L); setLayerSrc(L, H.id, true); }, cierraPanel: () => { $('sheet').classList.add('closed'); syncPanel(); closeDrop(); $('lpanel').hidden = true; },
  hayCamara: () => srcKind === 'camera' && camStream ? (camFacing === 'user' ? 'cam-front' : 'cam-back') : null, arrancada: () => !$('start'), mic: async () => { await audio.useMic(); updateAudioLabel(); }, oido: () => audio.src ? dir.oi : null, muestra: (t, n) => (RM || R).sampleGrid(t, canvas.width, canvas.height, n), tam: () => [canvas.width, canvas.height], icono: g => icoSVG(FAM_ICO[g] || 'fOtro'),
  familias: () => { const G = dropGroups(), O = new Map(); for (const [g, L] of G) { const q = L.filter(i => camaraDe(all()[i])); if (q.length) O.set(g, q); } return O; } });
// ---------- Visuales 2 · Multi: las cámaras de los amigos se turnan (multi-ui.js) ----------
// a quien entra por el QR se le pone un preset: uno suyo de favoritos que trate la cámara o, si no hay, uno de estos (ligeros y muy distintos entre sí)
const MU_PRE = ['Cuerpo · Eco blanco', 'Vec · Venas', 'Flujo · Neón diagonal', 'Nube · Color real', 'Mosaico · Cuerpo LED', 'Cuerpo · Ola de tiempo radial', 'Circuito · Relámpago', 'Estratos · Cuerpo en roca', 'Create · Synthwave', 'Vec · Red celular']; let muI = 0;
const muPreset = () => { const L = all(), F = L.map((p, i) => [p, i]).filter(([p]) => isFav(p.name) && camaraDe(p)).map(q => q[1]), Q = F.length > 1 ? F : MU_PRE.map(n => L.findIndex(p => p.name === n)).filter(i => i >= 0); return Q[muI++ % Q.length] ?? curIdx; };
var multi = montaMulti({ $, store, toast, RC, sec: mkSec, slider: mkSlider, capas: () => layers, hijaDe: childOf, nombre: L => layerTitle(L), mini: L => L.kind === 'video' ? '' : thumbOf(curOf(L)), qr: () => rcBig(), oido: () => audio.src ? dir.oi : null, visible: () => curSec === 'multi' && !$('sheet').classList.contains('closed'),
  capaNueva: async sel => { const L = await makeFxLayer('remote', sel, muPreset()); L.mode = 0; L.visible = false; layers.unshift(L); renderLayers(); return L; } }); ddify('mupasos', 'Transición'); $('p-multi').querySelectorAll('.dd').forEach(d => d.classList.add('mudd'));
// ---------- Visuales 2 · Pila: escenas guardadas que se pasan solas (pila-ui.js) ----------
var pila = montaPila({ $, store, gl, deshaz: (m, f, fin) => ltUndo(m, f, fin), projects, sec: mkSec, slider: mkSlider, toast, oido: () => audio.src ? dir.oi : null, visible: () => curSec === 'pila' && !$('sheet').classList.contains('closed'), persiste: askPersist, basura: () => collectGarbage([lm.ref && lm.ref.id, lm.ref && lm.ref.tid]).catch(() => {}), pregunta: v => ask({ title: 'Renombrar', value: v, ok: 'Guardar' }),
  captura: async () => { const [{ st, ids, summary }, thumb] = await Promise.all([captureState(), sceneThumb()]); return { name: layers.find(L => L.kind === 'main')?.removed && layers.some(L => L.kind === 'fx' && !L.mcP) ? layerTitle(layers.find(L => L.kind === 'fx' && !L.mcP)) : shortName(mainCur()), state: st, media: ids, summary, thumb, e: Math.min(1, (ENERGIA[st.cur.name] ?? 0.55) + 0.06 * layers.filter(L => L.kind === 'fx' && L.visible).length) }; },
  hazEscena: async st => { await ready; const S = { st, cur: { ...clone(DEFAULTS), ...clone(st.cur) }, capas: await capasDe(st), t: 0, lista: false }; S.capas.find(L => L.kind === 'main').ctx.cur = S.cur; return S; }, tiraEscena: S => tiraCapas(S.capas), templa: templaEscena, daImagen: escenaDaImagen, ponEscena,
  deja: async () => { if (curProject && sceneSig() !== savedSig && !(await ask({ title: 'Cambios sin guardar', msg: '«' + curProject.name + '» tiene cambios sin guardar. ¿Seguir con la pila igualmente?', ok: 'Seguir' }))) return false; curProject = null; savedSig = ''; markSave(); return true; } }); ddify('pipasos', 'Transición'); $('p-pila').querySelectorAll('.dd').forEach(d => d.classList.add('mudd'));
// ---------- Visuales 2 · Mapping: la pestaña y sus zonas (mapa-ui.js, mapa.js) ----------
function salidaMapa() { if (proj.on) return proj.size(); const a = mapa?.asp() || 16 / 9, w = Math.min(1920, Math.max(640, Math.round(Math.min(innerWidth, innerHeight * a) * (devicePixelRatio || 1)))); return { w, h: Math.round(w / a) }; }
// la escena se guarda, se dibujan los presets propios de las zonas y se reparte todo
let mapaN = 0; function mapaFrame(W, H, CW, CH, tv, dt, lv, P) { const es = mapa.M.copia(W, H), LZ = layers.filter(L => mapa.usa(L) && L.ctx.R), cada = Math.ceil(LZ.length / 3); mapaN++; for (let j = 0; j < LZ.length; j++) { const L = LZ[j]; L.dtz = (L.dtz || 0) + dt; if (L !== activeL && L.outTex && (j + mapaN) % cada) continue; const Pz = L === activeL ? P : frameP(paramsFor(L.ctx.cur, Math.min(0.1, L.dtz))), Rl = L.ctx.R; let nada = false; Pz.srcEl = null; L.dtz = 0;
    Pz.entra = L.ctx.input.type === 'escena';
    if (L.ctx.input.type === 'escena') { if (escSrc) { Pz.mirror = false; if (fuentes().pon(Rl, escSrc, tv, Pz, W, H)) { Pz.srcEl = FU.el; Rl.updateDepth(Pz); } else nada = !SOLOS.has(Pz.view); } else { const el = hasSource ? image || video : null, F = focoPaso(el, Rl, Pz), w = el && (el.videoWidth || el.naturalWidth || el.width), h = el && (el.videoHeight || el.naturalHeight || el.height); if (F) { Pz.srcEl = el; focoPon(F, Rl, Pz, tv); } else if (w && h && (el.readyState == null || el.readyState >= 2)) { Rl.uploadVideo(el, w, h); Pz.srcEl = el; } else { Pz.mirror = false; Rl.uploadTex(es, W, H); } if (!F) Rl.updateDepth(Pz); } }
    L.outTex = (nada ? Rl.clearLayer(W, H) : Rl.drawLayer(Pz, W, H, tv)).t; }
  mapa.dibuja(W, H, CW, CH, tv, lv); }
var mapa = montaMapa({ $, store, toast, canvas, gl, kv, sec: mkSec, visible: () => editaSec('map'), abierto, pliega, sube: s => { sheetBody.scrollTop += s.getBoundingClientRect().top - sheetBody.getBoundingClientRect().top - 6; }, seccion: () => curSec, activa: () => activeL, manda: L => activateLayer(L || layers.find(x => x.kind === 'main'), true), deshaz: (m, f) => ltUndo(m, f), salida: salidaMapa, zoom: () => proj.on || !document.fullscreenElement,
  proyecta: v => { if (v) proj.on ? proj.stop() : proj.start(); return { on: proj.on, puede: LF ? proj.available : !/Android|iPhone|iPad/i.test(navigator.userAgent) }; },
  capas: () => layers, curDe: L => L ? curOf(L) : null, cur: () => mainCur(), all, nuevo: p => ({ ...clone(DEFAULTS), ...clone(p) }), mete: L => { layers.push(L); renderLayers(); }, saca: L => { if (activeL === L) activateLayer(layers.find(x => x.kind === 'main'), true); layers = layers.filter(x => x !== L); disposeFx(L); },
  capa: async (cu, i) => { const L = await makeFxLayer('nada', null, i, cu); if (!SOLOS.has(cu.view) || camaraDe(cu) || cu.view === 'manos') L.ctx.input = { type: 'escena' }; L.name = cu.name; return L; },
  cambia: (L, i) => { const p = all()[i], c = { ...clone(DEFAULTS), ...clone(p) }; if (activeL === L) activateLayer(layers.find(x => x.kind === 'main'), true); L.ctx.cur = c; L.ctx.curIdx = i; L.name = p.name; L.ctx.input = { type: !SOLOS.has(p.view) || camaraDe(p) || p.view === 'manos' ? 'escena' : 'nada' }; },
  elige: (t, f, p) => { openDrop('add'); dropPara = { t, f, p }; renderDrop(); }, mini: c => c ? thumbOf(c) : '', muestra: swatch, nombre: c => c ? shortName(c) : '',
  color: () => { const L = (mainCur().palette || []).filter(c => /^#[0-9a-f]{6}$/i.test(c)).map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)); if (!L.length) return null; const v = c => (Math.max(...c) - Math.min(...c)) * 0.8 + Math.max(...c) * 0.5, m = L.sort((a, b) => v(b) - v(a))[0], k = Math.max(...m, 0.01); return m.map(x => x / k); },
  // la cámara para escanear: la que esté puesta o la trasera, con toda la resolución que dé
  camara: async () => { if (!(srcKind === 'camera' && camStream)) await startCamera('environment'); const t = camStream?.getVideoTracks()[0]; if (!t) throw new Error('no hay cámara'); try { await t.applyConstraints({ width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }); } catch {} for (let i = 0; i < 40 && video.readyState < 2; i++) await new Promise(r => setTimeout(r, 100)); return video; },
  // luz y enfoque quietos mientras duran las rayas; después, como estaban
  fija: async on => { const t = camStream?.getVideoTracks()[0]; if (!t) return; const c = t.getCapabilities?.() || {}, a = {}; for (const k of ['exposureMode', 'focusMode', 'whiteBalanceMode']) if (c[k]?.includes(on ? 'manual' : 'continuous')) a[k] = on ? 'manual' : 'continuous'; try { if (Object.keys(a).length) await t.applyConstraints({ advanced: [a] }); } catch {} if (!on) try { await t.applyConstraints({ width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }); applyExpo(); } catch {} } });
$('irvideo').onclick = () => { const u = new URL(/\/v2\/[^/]*$/.test(location.pathname) ? '../video/' : './video/', location.href); u.search = u.hash = ''; if (!open(u.href, '_blank')) location.href = u.href; };
$('mcabre').onclick = () => { if (cur.view !== 'mc') selectPreset(all().findIndex(isMc)); mcui.abre(); };
if (new URLSearchParams(location.search).has('test') || new URLSearchParams(location.search).has('sig')) window.__mc = mcui;

// ---------- Visuales 2 · Foto 3D: tus fotos, guardadas en el aparato con su profundidad ----------
const foDB = (mode, f) => new Promise((ok, ko) => { const r = indexedDB.open('visuales2-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }); r.onerror = () => ko(r.error); r.onsuccess = () => { const d = r.result, x = d.transaction('fotos', mode); let v; const q = f(x.objectStore('fotos')); if (q) q.onsuccess = () => { v = q.result; }; x.oncomplete = () => { d.close(); ok(v); }; x.onerror = () => { d.close(); ko(x.error); }; }; });
let foList = [], foBusy = false; const foDi = t => { $('fostatus').textContent = t || (foList.length ? foList.length + (foList.length === 1 ? ' foto tuya' : ' fotos tuyas') : 'Ahora se ven escenas de muestra. Añade tus fotos y se cambian por las tuyas.'); };
function foSet(L) { foList = L; Foto3D.pon(L); const box = $('folist'); box.innerHTML = ''; for (const f of L) { const d = document.createElement('div'), x = document.createElement('button'), c = document.createElement('canvas'); d.className = 'dc'; const a = f.cv.width / f.cv.height; c.width = 160; c.height = 120; const h = Math.max(120, 160 / a); c.getContext('2d').drawImage(f.cv, 80 - h * a / 2, 60 - h / 2, h * a, h);
    x.type = 'button'; x.className = 'dx'; x.textContent = '×'; x.setAttribute('aria-label', 'Quitar la foto'); x.onclick = async e => { e.stopPropagation(); await foDB('readwrite', s => s.delete(f.id)).catch(() => {}); foSet(foList.filter(q => q !== f)); }; d.append(c, x); box.appendChild(d); } foDi(); }
async function foHaz(src, W, H) { const s = Math.min(1, 1280 / Math.max(W, H)), cv = document.createElement('canvas'); cv.width = Math.round(W * s); cv.height = Math.round(H * s); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); const dep = await dioDepth(cv); if (!dep) throw new Error('no se pudo calcular la profundidad');
  const f = { id: 'F' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), dep: { data: Float32Array.from(dep.data), w: dep.w, h: dep.h } }; f.blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9)); await foDB('readwrite', q => q.put(f)).catch(e => console.warn('Foto 3D: sin guardar', e)); return { ...f, cv }; }
async function foAdd(files) { if (!files.length || foBusy) return; foBusy = true; let n = 0; for (const q of files) { foDi(`Calculando la profundidad de la foto ${++n} de ${files.length}…`); try { const b = await createImageBitmap(q, { imageOrientation: 'from-image' }), f = await foHaz(b, b.width, b.height); b.close?.(); foSet([...foList, f]); } catch (e) { console.warn(e); toast('No se pudo añadir ' + (q.name || 'la foto') + ': ' + e.message); } } foBusy = false; foDi(); }
$('foadd').onclick = () => $('fofile').click(); $('eufot').onclick = () => { cur.euFig = 2; markOpb(); dirty(); $('fofile').click(); }; $('eucab').onclick = () => { cur.euFig = 0; markOpb(); dirty(); $('cabcam').click(); }; $('fofile').onchange = e => { const L = [...e.target.files]; e.target.value = ''; foAdd(L); };
$('fonow').onclick = async () => { if (foBusy) return; const v = video; if (!hasSource || !v.videoWidth) { toast('Enciende antes la cámara o abre un vídeo (pestaña IN)'); return; } foBusy = true; foDi('Calculando la profundidad…'); try { foSet([...foList, await foHaz(v, v.videoWidth, v.videoHeight)]); } catch (e) { toast(e.message); } foBusy = false; foDi(); };
$('foclear').onclick = async () => { if (!foList.length) return; if ($('foclear').dataset.si !== '1') { $('foclear').dataset.si = '1'; $('foclear').textContent = 'Toca otra vez para quitarlas todas'; setTimeout(() => { $('foclear').dataset.si = ''; $('foclear').textContent = 'Quitar todas'; }, 3000); return; } await foDB('readwrite', s => s.clear()).catch(() => {}); foSet([]); };
foDi(); (async () => { try { const L = (await foDB('readonly', s => s.getAll()) || []).sort((a, b) => a.t - b.t), out = []; for (const f of L) try { const b = await createImageBitmap(f.blob), cv = document.createElement('canvas'); cv.width = b.width; cv.height = b.height; cv.getContext('2d').drawImage(b, 0, 0); b.close?.(); out.push({ ...f, cv }); } catch {} if (out.length) foSet(out); } catch (e) { console.warn('Foto 3D', e); } })();

// ---------- Visuales 2 · Lugares (dioramas de pixel art) ----------
const DIO_CAMS = ['Automática', 'Avance', 'Deslizar', 'Giro', 'Grúa', 'Maqueta', 'Quieta'], DIO_TRANS = ['Mezcla', 'Píxeles', 'Tramado', 'Puerta', 'Barrido', 'Iris', 'Estrella', 'Diamantes', 'Bloques', 'Cristal', 'Tajo', 'Tele', 'Persianas', 'Fuego', 'Glitch'], DIO_COLS = [[128, 'Grueso'], [160, 'Medio'], [192, 'Normal'], [240, 'Fino'], [288, 'Muy fino']];
let dioList = [], dioBusy = false, dioLive = null;
const dioSet = list => { dioList = list; Renderer.places = list.length ? list : dioLive ? [dioLive] : []; renderDioList(); };
const dioFx = () => (R && R.dio) || null;
const dioCfg = () => store.get('dioCfg', { style: 'auto', cols: 192 });
buildKnobs('dioknobs', DIO_PARAMS);
function dioBtns(id, list, set) { const box = $(id); box.innerHTML = ''; list.forEach(([v, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = v; b.onclick = () => { set(v); markDio(); }; box.appendChild(b); }); }
dioBtns('diocams', DIO_CAMS.map((n, i) => [i, n]), v => { cur.dioCam = +v; dirty(); });
dioBtns('diotrans', DIO_TRANS.map((n, i) => [i, n]), v => { cur.dioTrans = +v; dirty(); });
dioBtns('dioclima', CLIMAS.map(([, n], i) => [i, n]), v => { cur.dioClima = +v; dirty(); });
dioBtns('diostyles', STYLES.map(s => [s.id, s.name]), v => { if (v === 'propio' && !store.get('dioStyle', null)) { toast('Primero: «Aprender un estilo de mis imágenes»'); return; } store.set('dioCfg', { ...dioCfg(), style: v }); toast('Estilo para las fotos nuevas. «Volver a pixelar todo» lo aplica a las que ya tienes'); });
dioBtns('diocols', DIO_COLS, v => { store.set('dioCfg', { ...dioCfg(), cols: +v }); toast('Detalle para las fotos nuevas. «Volver a pixelar todo» lo aplica a las que ya tienes'); });
$('dioauto').onchange = () => { cur.dioAuto = $('dioauto').checked ? 1 : 0; dirty(); };
function markDio() { if (!isDio(cur)) return; const c = dioCfg();
  [...$('diocams').children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur.dioCam || 0)));
  [...$('diotrans').children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur.dioTrans || 0)));
  [...$('dioclima').children].forEach(b => b.classList.toggle('on', +b.dataset.v === Math.round(cur.dioClima || 0)));
  [...$('diostyles').children].forEach(b => b.classList.toggle('on', b.dataset.v === c.style));
  [...$('diocols').children].forEach(b => b.classList.toggle('on', +b.dataset.v === c.cols));
  $('dioauto').checked = (cur.dioAuto ?? 1) > 0.5; renderDioList(); }
function dioStatus(msg) { const el = $('diostatus'); if (!el) return; el.textContent = msg || (dioList.length ? `${dioList.length} ${dioList.length === 1 ? 'lugar' : 'lugares'}` + (dioBusy ? ' · procesando…' : '') : dioLive ? 'Sin fotos: uso lo que ve la cámara (cambia cada poco). Añade fotos para tener tus lugares.' : 'Añade fotos de casas, salas o la calle para empezar.'); }
function renderDioList() { const box = $('diolist'); if (!box) return; box.innerHTML = ''; const cur0 = dioFx() ? dioFx().cur : -1;
  dioList.forEach((p, i) => { const d = document.createElement('div'); d.className = 'dc' + (i === cur0 ? ' on' : ''); d.appendChild(thumb(p));
    const x = document.createElement('button'); x.className = 'dx'; x.textContent = '✕'; x.title = 'Quitar este lugar'; x.onclick = async e => { e.stopPropagation(); await Places.del(p.id); dioSet(dioList.filter(q => q.id !== p.id)); toast('Lugar quitado'); };
    d.appendChild(x); d.onclick = () => { const f = dioFx(); if (f) f.go(p.id); setTimeout(renderDioList, 1800); }; box.appendChild(d); });
  dioStatus(); }
// profundidad de una foto: Depth Anything (modo detalle) si se puede; si no, la red rápida de la app
async function dioDepth(cv) {
  try { if (detail.state === 'off') await Promise.race([detail.load(() => dioStatus('Descargando el modelo de profundidad (una sola vez)…')), new Promise((_, ko) => setTimeout(() => ko(new Error('lento')), 90000))]);
    if (detail.state === 'ready') { while (detail.busy) await new Promise(r => setTimeout(r, 30)); detail.busy = true;
      try { const r = await detail.infer(cv, cv.width, cv.height, false); return { data: r.data, w: r.w, h: r.h }; } finally { detail.busy = false; } } } catch (e) { console.warn('Lugares: sin modo detalle', e.message); }
  if (!R || !await R.net.lista2()) return null; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  try { R.net.run(t, [0, 0, 1, 1], 0); const m = R.net.read(), o = R.net.out, d = new Float32Array(m.length); for (let i = 0; i < m.length; i++) d[i] = 1 / Math.max(0.05, m[i]); return { data: d, w: o.w, h: o.h }; }
  finally { gl.deleteTexture(t); } }
async function dioMake(src, name, opts = {}) { const c = dioCfg(), st = styleOpts(c.style, store.get('dioStyle', null)); return makePlace(src, { cols: c.cols, style: st, depthFn: dioDepth, name, ...opts }); }
// guarda la foto reducida para poder volver a pixelarla con otro estilo
async function dioSrcBlob(f) { try { const b = await createImageBitmap(f); const s = Math.min(1, 1280 / Math.max(b.width, b.height)), c = new OffscreenCanvas(Math.round(b.width * s), Math.round(b.height * s)); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close?.(); return await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 }); } catch { return f; } }
async function dioAddFiles(files) { if (!files.length || dioBusy) return; dioBusy = true; let n = 0;
  for (const f of files) { dioStatus(`Convirtiendo ${++n} de ${files.length} en pixel art…`); try { const b = await createImageBitmap(f); const p = await dioMake(b, (f.name || 'Lugar').replace(/\.[^.]+$/, '')); b.close?.();
    p.src = await dioSrcBlob(f); p.order = Date.now(); await Places.put(p); dioSet([...dioList, p]); const fx = dioFx(); if (fx) fx.go(p.id); } catch (e) { console.warn(e); toast('No se pudo convertir ' + (f.name || '') + ': ' + e.message); } }
  dioBusy = false; dioStatus(); toast(files.length === 1 ? 'Lugar añadido' : files.length + ' lugares añadidos'); }
$('dioadd').onclick = () => $('diofile').click();
$('diofile').onchange = () => { const files = [...$('diofile').files]; $('diofile').value = ''; dioAddFiles(files); };
$('diorepix').onclick = async () => { if (!dioList.length) return toast('Aún no hay lugares'); if (dioBusy) return; dioBusy = true; let n = 0; const out = [];
  for (const p of dioList) { dioStatus(`Volviendo a pixelar ${++n} de ${dioList.length}…`); try { if (!p.src) { out.push(p); continue; } const b = await createImageBitmap(p.src); const q = await dioMake(b, p.name); b.close?.();
    Object.assign(q, { id: p.id.replace(/r\d+$/, '') + 'r' + Date.now().toString(36).slice(-4), src: p.src, order: p.order ?? p.t, name: p.name }); await Places.del(p.id); await Places.put(q); out.push(q); } catch (e) { console.warn(e); out.push(p); } }
  dioBusy = false; dioSet(out); toast('Listo'); };
$('diolearn').onclick = () => $('diolearnfile').click();
$('diolearnfile').onchange = async () => { const files = [...$('diolearnfile').files]; $('diolearnfile').value = ''; if (!files.length) return; dioStatus('Aprendiendo el estilo de tus imágenes…');
  try { const s = await learnStyle(files); store.set('dioStyle', s); const cols = s.rows ? Math.max(96, Math.min(320, Math.round(s.rows * 16 / 9 / 16) * 16)) : dioCfg().cols; store.set('dioCfg', { ...dioCfg(), style: 'propio', cols }); markDio();
    toast(`Estilo aprendido: ${s.palette.length / 3} colores` + (s.rows ? ` y unas ${s.rows} filas de píxeles` : '') + '. «Volver a pixelar todo» lo aplica a tus lugares'); } catch (e) { toast('No se pudo aprender el estilo: ' + e.message); } dioStatus(); };
// sin fotos: lo que ve la cámara se convierte en un lugar cada pocos segundos
$('diolive').onclick = () => dioSnap(true);
async function dioSnap(save) { if (dioBusy) return; if (!hasSource) { if (save) toast('No hay cámara ni vídeo abiertos'); return; } const el = image || video; if (!el || (el.readyState != null && el.readyState < 2)) return;
  dioBusy = true; try { const p = await dioMake(el, 'Cámara ' + new Date().toLocaleTimeString().slice(0, 5)); if (save) { p.order = Date.now(); await Places.put(p); dioSet([...dioList, p]); toast('Lugar guardado'); } else { dioLive = p; if (!dioList.length) dioSet(dioList); }
    const fx = dioFx(); if (fx) fx.go(p.id); } catch (e) { console.warn(e); } finally { dioBusy = false; dioStatus(); } }
setInterval(() => { if (!isDio(cur) || dioList.length || !hasSource) return; if (!dioLive || Date.now() - dioLive.t > Math.max(8000, (cur.dioSecs ?? 10) * 1000)) dioSnap(false); }, 1500);
Places.list().then(dioSet).catch(e => console.warn('Lugares', e));
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { __dio: { make: dioMake, set: dioSet, list: () => dioList, put: p => Places.put(p), fx: dioFx, snap: dioSnap, add: dioAddFiles } });
// ---------- Pixel FX: los 244 efectos de pixel art de pixelfx (patch-gg, MIT) encima de cualquier visual ----------
// Se calculan en segundo plano (pfxworker.js) y se dibujan al final, sin pasar por los filtros: píxeles nítidos.
const PFX_DEF = { on: false, clima: 0, beat: 0, every: 4, grid: 180, tint: 0, tap: 1, pick: 'explosions/firework-burst' };
let pfxCfg = { ...PFX_DEF, ...store.get('pfx', {}) };
const pfxS = { amb: [], key: '', kicks: 0, k0: 0, cat: 'explosions' };
const PFX_BEAT = [['', 'Nada'], ['fuegos', 'Fuegos artificiales'], ['fiesta', 'Fiesta'], ['explosiones', 'Explosiones'], ['rayos', 'Rayos'], ['magia', 'Magia'], ['monedas', 'Monedas y premios']];
const PFX_GRID = [[120, 'Píxel grande'], [180, 'Normal'], [270, 'Píxel fino']];
const pfxEng = () => (R && R.pfx) || null;
function pfxRamp() { const L = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
  const c = (cur.palette || []).filter(x => /^#[0-9a-f]{6}$/i.test(x)).sort((a, b) => L(a) - L(b)); return c.length ? [...c, '#ffffff'] : null; }
const pfxOpts = (o = {}) => { if (pfxCfg.tint) { const r = pfxRamp(); if (r) o.palette = r; } o.seed = o.seed ?? ((Math.random() * 999) | 0); return o; };
const pfxGridSize = (W, H) => { const gh = pfxCfg.grid || 180; return [Math.max(64, Math.round(gh * W / H)), gh]; };
// lanza un efecto: en (fx, fy) (0..1 de la pantalla) o en su sitio natural; el clima se pone de fondo y las transiciones tapan la pantalla
function pfxFire(id, fx, fy) { const X = pfxEng(); if (!X || !id) return;
  if (id.startsWith('weather/')) { const i = CLIMA.findIndex(c => c[0] === id); pfxCfg.clima = pfxCfg.clima === i ? 0 : i; if (pfxCfg.clima) pfxCfg.on = true; pfxSave(); return; }
  if (id.startsWith('transitions/')) { X.size('screenT', 320, 180); X.play(id, pfxOpts({ x: 0, y: 0, focus: [Math.round((fx ?? 0.5) * 320), Math.round((fy ?? 0.5) * 180)] }), 'screenT'); return; }
  const [gw, gh] = pfxGridSize(canvas.width || 16, canvas.height || 9); X.size('screen', gw, gh);
  const rocket = /firework-rocket|rocket-launcher/.test(id), x = (fx ?? (0.15 + 0.7 * Math.random())) * gw, y = rocket && fy == null ? gh : (fy ?? (0.28 + 0.3 * Math.random())) * gh;
  const crit = id.startsWith('critters/'); X.play(id, pfxOpts({ x, y }), 'screen', crit ? { life: 6 } : {}); }
function pfxFrame(W, H, lv) { const X = Renderer._pfx || (pfxCfg.on ? pfxEng() : null); if (!X) return;
  if (!pfxHere()) { if (pfxS.key) { for (const h of pfxS.amb) X.stop(h); pfxS.amb = []; pfxS.key = ''; X.clear('screen'); X.clear('screenT'); } return; }   // fuera de Mundos y Lugares no se dibuja: allí está su menú
  const [gw, gh] = pfxGridSize(W, H); X.size('screen', gw, gh); X.size('screenT', 320, 180);
  const cl = pfxCfg.on ? (CLIMA[pfxCfg.clima] || CLIMA[0])[0] : '', key = cl + '|' + gw + 'x' + gh;
  if (key !== pfxS.key) { for (const h of pfxS.amb) X.stop(h); pfxS.amb = cl ? X.tile(cl, 'screen', gw, gh, pfxOpts({ seed: 3, haze: 0.3 }), { z: -1 }) : []; pfxS.key = key; }
  const k = lv && lv[3] || 0, hit = k > 0.5 && pfxS.k0 <= 0.5; pfxS.k0 = k;
  if (hit && pfxCfg.on && pfxCfg.beat) { pfxS.kicks++; const set = RAFAGAS[PFX_BEAT[pfxCfg.beat][0]];
    if (set && pfxS.kicks % Math.max(1, Math.round(pfxCfg.every || 4)) === 0) pfxFire(set[(Math.random() * set.length) | 0]); }
  X.tick(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); X.drawOver('screen', null, W, H); X.drawOver('screenT', null, W, H); }
function pfxSave() { store.set('pfx', pfxCfg); markPfx(); }
(() => { const pane = document.createElement('section'); pane.className = 'pane'; pane.id = 'p-pfx';
  pane.innerHTML = `<h3>Pixel FX</h3><div class="mtop"><button id="pfxon">PIXEL FX: apagado</button><button id="pfxstop">Quitar efectos</button></div>
    <p class="note" style="margin:6px 0 2px">Clima de fondo</p><div class="btns" id="pfxclima"></div>
    <p class="note" style="margin:6px 0 2px">Con el bombo</p><div class="btns" id="pfxbeat"></div><div id="pfxevery"></div>
    <p class="note" style="margin:6px 0 2px">Tamaño del píxel</p><div class="btns" id="pfxgrid"></div>
    <label class="chk"><input type="checkbox" id="pfxtint"> Con los colores de la paleta del preset</label>
    <label class="chk"><input type="checkbox" id="pfxtap"> Tocar la pantalla lanza el efecto elegido (con el panel escondido; para volver a ver el panel, toca arriba del todo)</label>
    <h3>Galería de efectos</h3><div class="btns" id="pfxcats"></div><div class="btns pfxg" id="pfxlist"></div>
    <p class="note">244 efectos de pixel art de pixelfx (código abierto, licencia MIT) calculados en segundo plano y dibujados encima de cualquier visual, sin pasar por los filtros, con los píxeles nítidos. El clima se repite en mosaico hasta cubrir la pantalla; «Con el bombo» lanza una ráfaga cada pocos golpes; en la galería cada botón lanza su efecto al momento y lo deja elegido para tocar la pantalla. Funciona sin conexión.</p>`;
  sheetBody.appendChild(pane);
  const btns = (id, list, get, set) => { const box = pane.querySelector('#' + id); list.forEach(([v, n], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.i = i; b.dataset.v = v;
    b.onclick = () => { set(v, i); pfxSave(); }; box.appendChild(b); }); box._get = get; };
  btns('pfxclima', CLIMA, () => pfxCfg.clima, (v, i) => { pfxCfg.clima = i; if (i) pfxCfg.on = true; });
  btns('pfxbeat', PFX_BEAT, () => pfxCfg.beat, (v, i) => { pfxCfg.beat = i; if (i) pfxCfg.on = true; });
  btns('pfxgrid', PFX_GRID.map(([v, n]) => [v, n]), () => PFX_GRID.findIndex(g => g[0] === pfxCfg.grid), v => { pfxCfg.grid = +v; });
  btns('pfxcats', PFX_CATS.map(c => [c.id, c.name]), () => PFX_CATS.findIndex(c => c.id === pfxS.cat), v => { pfxS.cat = v; pfxList(); });
  const ev = mkSlider({ label: 'Ráfaga cada (golpes)', min: 1, max: 16, step: 1, def: 4, get: () => pfxCfg.every, set: v => { pfxCfg.every = v; store.set('pfx', pfxCfg); }, fmt: v => Math.round(v) });
  pane.querySelector('#pfxevery').appendChild(ev.el); pfxS.evDraw = ev.draw;
  pane.querySelector('#pfxon').onclick = () => { pfxCfg.on = !pfxCfg.on; pfxSave(); };
  pane.querySelector('#pfxstop').onclick = () => { const X = pfxEng(); if (X) { X.clear('screen'); X.clear('screenT'); } pfxS.key = ''; pfxCfg.clima = 0; pfxCfg.beat = 0; pfxSave(); };
  pane.querySelector('#pfxtint').onchange = e => { pfxCfg.tint = e.target.checked ? 1 : 0; pfxS.key = ''; pfxSave(); };
  pane.querySelector('#pfxtap').onchange = e => { pfxCfg.tap = e.target.checked ? 1 : 0; pfxSave(); };
  pfxS.cat = PFX_CATS.find(c => c.fx.some(f => f[0] === pfxCfg.pick))?.id || 'explosions';
})();
function pfxList() { const box = $('pfxlist'); box.innerHTML = ''; const c = PFX_CATS.find(x => x.id === pfxS.cat) || PFX_CATS[0];
  for (const [id, n] of c.fx) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = id; b.title = id;
    b.onclick = () => { if (!id.startsWith('weather/')) pfxCfg.pick = id; pfxFire(id); pfxSave(); }; box.appendChild(b); } markPfx(); }
function markPfx() { const on = !!pfxCfg.on; $('pfxon').classList.toggle('on', on); $('pfxon').textContent = on ? 'PIXEL FX: encendido' : 'PIXEL FX: apagado';
  for (const id of ['pfxclima', 'pfxbeat', 'pfxgrid', 'pfxcats']) { const box = $(id), k = box._get(); [...box.children].forEach((b, i) => b.classList.toggle('on', i === k)); }
  [...$('pfxlist').children].forEach(b => b.classList.toggle('on', b.dataset.v === pfxCfg.pick || (b.dataset.v.startsWith('weather/') && CLIMA[pfxCfg.clima] && CLIMA[pfxCfg.clima][0] === b.dataset.v)));
  $('pfxtint').checked = !!pfxCfg.tint; $('pfxtap').checked = !!pfxCfg.tap; if (pfxS.evDraw) pfxS.evDraw(); }
sheetBody.appendChild($('p-music')); pfxList(); lrify($('p-pfx'), 'Pixel FX', 'p-pfx', 0);
if (new URLSearchParams(location.search).has('test')) window.__pfx = { cfg: () => pfxCfg, set: o => { Object.assign(pfxCfg, o); pfxS.key = ''; pfxSave(); }, fire: pfxFire, eng: pfxEng };


// ---------- ＋ arriba en el centro: entrada del preset en el que estás ----------
// Foto fija, vídeo o cámara frontal, y se aplica a la capa que se está viendo y editando. Es el único sitio para adjuntar fotos
// y vídeos.
const SRC_OPTS = [['cam-back', 'Cámara trasera'], ['cam-front', 'Cámara frontal'], ['remote', 'Cámaras de amigos'], ['multi', 'Multicámara'], ['photo', 'Foto fija'], ['video', 'Vídeo'], ['long', 'Long Movie'], ['head', 'Cabeza 3D'], ['gente', 'Gente bailando'], ['idolo', 'Ídolo']];   // bailarines, Cuerpo 3D y Pálpito van juntos: se eligen en la pestaña Gente
function srcOpts(L) { return [...SRC_OPTS, ...(L && L.kind === 'fx' ? [['layer', 'Otra capa']] : [])]; }
// pestaña IN de la hoja: las mismas entradas que el «+», para la capa que se edita
function renderSrc2() { const box = $('p-src2'); if (!box) return; const L = srcTarget(), now = inputOf(L); if (HDLM.parentElement === box) HDLM.remove(); box.innerHTML = '';
  const t = document.createElement('p'); t.className = 'srct'; t.textContent = 'Entrada de «' + layerTitle(L) + '»'; const g = document.createElement('div'); g.className = 'srcg';
  for (const [k, n] of srcOpts(L)) { const b = document.createElement('button'); b.type = 'button'; b.className = k === now || k === 'gente' && esFuente(now) && now !== 'idolo' ? 'on' : ''; b.innerHTML = icoSVG(k) + '<span></span>'; b.querySelector('span').textContent = n; b.onclick = () => { if (k !== 'gente') { srcPick(k); return; } if (!esFuente(now)) srcPick(genteVar()); showSec('md'); }; g.appendChild(b); }
  box.append(t, g); if (headSrc && cur.view !== 'head') box.appendChild(HDLM); try { markHdLM(); } catch {} }
const genteVar = () => { const v = store.get('genteVar', 'gente'); return esFuente(v) ? v : 'gente'; };
function srcTarget() { return activeL && (activeL.kind === 'main' || activeL.kind === 'fx') ? activeL : layers.find(L => L.kind === 'main'); }
function srcPick(type) {
  unremoveMain(); const L = srcTarget(), name = curOf(L).name.replace(/^[^·]+ · /, '');
  if (type === 'multi') { hideStart(); if (cur.view === 'mc') mcui.abre(); else { if (L !== activeL) activateLayer(L, true); selectPreset(all().findIndex(isMc)); } return; }   // la escena con todas las cámaras y su director
  if (type === 'layer') { if (L.kind === 'fx') askLayerSrc(L); return; }
  const wasLayer = L.kind === 'fx' && L.ctx.input.type === 'layer';
  const fin = () => { MTU.vivo(L); if (wasLayer) autoBlend(L); toast(IN_LABEL[type] + ' en «' + name + '»'); renderLayers(); try { renderSrc2(); } catch {} };
  // la capa principal deja el montaje o la cabeza 3D si se elige otra entrada
  if (L.kind === 'main') { if (type !== 'long' && lm.src) { lm.src = false; try { markLong(); } catch {} } if (type !== 'head' && headSrc) setHeadSrc(false, true); if (type !== escSrc && escSrc) setEsc(''); }
  if (esFuente(type)) { if (L.kind === 'main') { mainInput = type; setEsc(type); hideStart(); } else setFxInput(L, type); fin(); return; }
  const done = async f => { await applyInput(L, type, f); fin(); };
  if (type === 'cam-back' || type === 'cam-front') return done(null);
  if (type === 'remote') { done(null).then(() => setTimeout(showRemotePanel, 200)); return; }
  if (type === 'long') { if (L.kind === 'main') { mainInput = 'long'; lm.src = true; try { markLong(); } catch {} } else setFxInput(L, 'long');
    if (!lm.M && !lm.file) { $('lmf').click(); toast('Elige el vídeo largo para el montaje'); } fin(); return; }
  if (type === 'head') { if (L.kind === 'main') { mainInput = 'head'; setHeadSrc(true); } else setFxInput(L, 'head');
    fin(); return; }
  const f = $('nvfile'); f.accept = type === 'video' ? 'video/*' : 'image/*'; f.value = '';
  f.onchange = () => { const x = f.files[0]; if (x) done(x); }; f.click();
}
// una foto o un vídeo ya elegidos, sin pasar por la pestaña IN
async function srcFichero(f) { const L = srcTarget(), type = f.type.startsWith('video') ? 'video' : 'photo'; if (L.kind === 'main') { if (headSrc) setHeadSrc(false, true); if (escSrc) setEsc(''); } await applyInput(L, type, f); MTU.vivo(L); toast(IN_LABEL[type] + ' en «' + curOf(L).name.replace(/^[^·]+ · /, '') + '»'); renderLayers(); try { renderSrc2(); } catch {} }
// pestaña «Gente»: quién sale, dónde se ve el efecto y los presets hechos para personas (gente-tab.js)
gtab = montaGenteTab({ $, store, sec: mkSec, ico: icoSVG, all, thumb: dropCard, short: shortName, capa: srcTarget, titulo: layerTitle, cur: () => cur, partes: PARTE_NOM, personas, gente: L => bailan(L)?.cuerpos().length ?? md.M.cuerpos.length,
  fuente: () => inputOf(srcTarget()), elige: k => { if (esFuente(k)) store.set('genteVar', k); srcPick(k); }, camara: () => camFacing === 'user' ? 'cam-front' : 'cam-back', hayImagen: () => hasSource || !!escSrc, panel: k => k === 'gente' ? GEN.fuente() : k === 'cuerpo' ? CUF.fuente() : k === 'idolo' ? IOU.fuente() : k === 'palpito' ? PPU.fuente() : null,
  mascara: L => { const M = maskOf(L); return M && M.type === 'people' ? M : null; }, pon: L => { const old = maskOf(L); if (old) { quitaMk(old, L); } const M = { id: 'M' + (++maskSeq), kind: 'mask', name: 'Máscara', type: 'people', visible: true, nodes: [], closed: false, invert: false, width: 24, feather: 6, strokes: [], follow: true, part: 'all', resto: 0 }; layers.splice(layers.indexOf(L), 0, M); updateMasks(); renderLayers(); dirty(); return M; }, quita: (M, L) => { quitaMk(M, L); updateMasks(); renderLayers(); dirty(); }, sucia: () => dirty(),
  abre: g => { dropMode = null; dropSub = g; renderSub(); dropVe(); $('pdrop').querySelector('.pdgrid')?.addEventListener('click', () => setTimeout(() => { if (!hasSource && !escSrc) startCamera(camFacing || 'environment').catch(() => {}); }, 60)); } });
function quitaMk(M, L) { layers = layers.filter(x => x !== M); if (L?.maskTex) { gl.deleteTexture(L.maskTex); L.maskTex = null; L.maskFollow = false; } }
if (curSec === 'md') gtab.pinta();
var bakeShot = null;   // quien quiera una foto de lo que se ve deja aquí una función (la usa la IA)

// ---------- volver a la app al instante: gráficos, cámara, micrófono y la sesión ----------
// 1) gráficos perdidos (Android los libera al minimizar): se rehace el motor con el mismo preset, capas y fuentes
function rebuildGL() {
  FU?.cierra(); FU = null; dmx?.olvida(); const old = RM, keep = ['skel', 'p3d', 'gameInput', 'lmPlayer', 'lmLoop', 'worldItems', 'redirect'];
  const mk = o => { const r = new Renderer(gl, new Hondura(gl)); if (o) for (const k of keep) if (o[k] != null && (typeof o[k] === 'object' || k === 'lmLoop')) r[k] = o[k]; if (o?.mem) { o.mem.L.delete('p3d'); if (r.p3d) r.mem.con('p3d', () => {}); r.dejo = o.dejo; if (o.head) r.dejo = { ...r.dejo, head: o.head.recuerda() }; } return r; };   // las partículas siguen vivas (llevan su propia gráfica): pasan a la lista de memoria del motor nuevo
  Hondura.olvida(); rPool.length = 0; RM = mk(old);
  for (const L of layers) {
    if (L.kind === 'video') { L.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, L.tex);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      L.dirty = true; }
    if (L.kind === 'fx' && L.ctx && L.ctx.R) L.ctx.R = mk(L.ctx.R);
    L.maskTex = null; L.outTex = null; L.ppTex = null; L.ppK = ''; L.ppM = L.ppO = L.ppB = null; L.ppN = -1;
  }
  R = activeL && activeL.kind === 'fx' && activeL.ctx && activeL.ctx.R ? activeL.ctx.R : RM;
  nitP = null; registro.s = null; if (Renderer._pfx) Renderer._pfx.resetGL(); pfxS.key = '';
  CAB.cae(); Foco.olvida(foco);
  newFrame = true; console.info('Gráficos recuperados');
}
// si los gráficos no vuelven solos en unos segundos con la app a la vista, se recarga y se sigue donde estaba (sin portada)
function glWatch(now) { if (document.visibilityState !== 'visible') return; if (now - Math.max(visAt, glLostAt) > 3500) reloadResume(); }
let reloading = false;
function reloadResume() { if (reloading) return; reloading = true; saveSession(true); location.reload(); }
// 2) la sesión: dónde estaba trabajando (se guarda al irse y cada 15 s); si Android cierra la app, al volver se reanuda
function saveSession(force) { try { if (!force && $('start')) return; const m = mainCur(), c = clone(m); delete c.dirty;
  store.set('session', { t: Date.now(), cur: c, src: srcKind, facing: camFacing, camId: $('cams').value || '', mic: audio.label === 'Micrófono', project: curProject ? curProject.id : null,
    started: !$('start'), head: !!headSrc, pfx: !!pfxCfg.on }); } catch (e) { console.warn(e); } }
setInterval(() => saveSession(), 15000);
const media0 = new Map();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { saveSession(); media0.clear(); for (const el of [video, ...layers.filter(L => L.kind === 'video' && !L.img).map(L => L.el)]) if (el && !el.paused) media0.set(el, true); return; }
  visAt = performance.now(); resumeMedia();
});
addEventListener('pagehide', () => saveSession());
addEventListener('pageshow', e => { if (e.persisted) resumeMedia(); });
// 3) al volver: la cámara y el micrófono que Android cortó se vuelven a abrir, el audio sigue y los vídeos siguen sonando
async function resumeMedia() {
  try { if (audio.ctx && audio.ctx.state !== 'running') await audio.ctx.resume(); } catch {}
  try { if (srcKind === 'camera') { const t = camStream && camStream.getVideoTracks()[0];
      if (!t || t.readyState === 'ended') await startCamera($('cams').value ? undefined : camFacing); else if (video.paused) await video.play().catch(() => {}); } } catch (e) { console.warn('Cámara', e); }
  try { const a = audio.stream && audio.stream.getAudioTracks()[0]; if (audio.label === 'Micrófono' && (!a || a.readyState === 'ended')) { await audio.useMic(); updateAudioLabel(); } } catch (e) { console.warn('Micrófono', e); }
  for (const el of media0.keys()) if (el.paused) el.play().catch(() => {}); media0.clear(); newFrame = true;
}
// 4) arranque: si la app se cerró hace poco mientras se usaba, se reanuda sin portada, con su preset y su fuente
async function autoResume() {
  const s = store.get('session', null), Q = new URLSearchParams(location.search);
  if (!s || !s.started || Date.now() - s.t > 4 * 3600e3 || !$('start') || Q.has('test') || Q.has('lm') || Q.has('fresh') || ESPEJO) return;
  const own = s.src === 'camera' || s.src === 'remote' || s.head || s.project;
  try {
    if (s.project) await openProject(s.project);
    if (s.cur && s.cur.name) { const i = all().findIndex(p => p.name === s.cur.name); if (i >= 0) curIdx = i; cur = { ...clone(DEFAULTS), ...clone(s.cur) }; refreshUI(); }
    if (!own) return;   // era un archivo suelto: se queda la portada para volver a elegirlo, con el preset ya puesto
    hideStart();
    if (!s.project && s.src === 'camera') { await listCams(); if (s.camId && [...$('cams').options].some(o => o.value === s.camId)) $('cams').value = s.camId; else $('cams').value = '';
      await startCamera($('cams').value ? undefined : s.facing).catch(e => toast('Cámara: ' + e.message)); }
    else if (!s.project && s.src === 'remote') await useRemoteMain().catch(() => {});
    if (s.mic) audio.useMic().then(updateAudioLabel).catch(() => {});
    if (s.pfx) { pfxCfg.on = true; markPfx(); }
    addEventListener('pointerdown', () => { try { audio.ensure(); } catch {} }, { once: true });
  } catch (e) { console.warn('Reanudar', e); }
}
ready.then(autoResume);

// ---------- Mesa · Anillos: paleta, patrón, comportamiento de las blancas y qué hace cada banda de audio ----------
function rgBtns(id, list, key, num = true) { const box = $(id); box.innerHTML = ''; list.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = num ? i : n;
  b.onclick = () => { cur[key] = num ? i : n; if (key === 'rgPal') { cur.palette = RG_PALS[n].slice(0, 5); } dirty(); markRings(); try { markMesh(); } catch {} }; box.appendChild(b); }); }
rgBtns('rgpals', RG_PAL_NAMES, 'rgPal', false); rgBtns('rgpats', RG_PATS, 'rgPat'); rgBtns('rgwmodes', RG_WMODES, 'rgWMode');
rgBtns('rgabass', RG_AUD, 'rgABass'); rgBtns('rgamid', RG_AUD, 'rgAMid'); rgBtns('rgahigh', RG_AUD, 'rgAHigh');
buildKnobs('rgknobs', RING_PARAMS);
function markRings() { if (cur.view !== 'rings') return;
  for (const [id, k, d] of [['rgpals', 'rgPal', 'Medusa'], ['rgpats', 'rgPat', 0], ['rgwmodes', 'rgWMode', 1], ['rgabass', 'rgABass', 1], ['rgamid', 'rgAMid', 2], ['rgahigh', 'rgAHigh', 12]])
    [...$(id).children].forEach(b => b.classList.toggle('on', String(b.dataset.v) === String(cur[k] ?? d))); }
lrify($('p-rings'), 'Anillos', 'p-rings', 1);

// ---------- Cara · Red de colores: qué hace cada banda de audio y sus mandos (solo con ese efecto) ----------
rgBtns('fmabass', FM_AUD, 'fmABass'); rgBtns('fmamid', FM_AUD, 'fmAMid'); rgBtns('fmahigh', FM_AUD, 'fmAHigh');
buildKnobs('fmknobs', MESH_PARAMS);
function markMesh() { const on = cur.view === 'head' && cur.hdFx === 'mesh'; $('fmbox').hidden = !on; if (!on) return;
  for (const [id, k, d] of [['fmabass', 'fmABass', 1], ['fmamid', 'fmAMid', 5], ['fmahigh', 'fmAHigh', 4]]) [...$(id).children].forEach(b => b.classList.toggle('on', String(b.dataset.v) === String(cur[k] ?? d))); }

// ---------- IA: crear visuales y vídeos con modelos abiertos (ia-ui.js) ----------
const IA_MN = { mente: ['Escala y complejidad', 'Cuánto se transforma', 'Líneas', 'Estela · desde la mitad, simetría'], viva: ['Tamaño del tejido', 'Teñir con los colores', 'Heridas del bombo', 'Relieve'] };
function markIa() { if (cur.view !== 'iag') return; const n = cur.iaTipo && cur.iaTipo !== 'cod' ? IA_MN[cur.iaTipo] : cur.iaCod ? cur.iaMn || [] : (IA_FAB[cur.iaId] || IA_FAB.metal).m; document.querySelectorAll('#iaknobs .sl').forEach(e => { const m = /^iaM([1-4])$/.exec(e.dataset.k); if (m) { const t = n[m[1] - 1] || 'Mando ' + m[1]; e.querySelector('.sll').textContent = t; e.setAttribute('aria-label', t); } }); try { iaui?.marca(); } catch {} }
const iaui = iaUI({ $, toast, kv, cur: () => cur, codigo: c => (IA_FAB[c.iaId] || IA_FAB.metal).cod, alto: () => canvas.height >= canvas.width, foto: () => new Promise(ok => { bakeShot = ok; setTimeout(() => ok(null), 4000); }),
  abre: () => { hideStart(); const i = all().findIndex(p => p.view === 'iag'); if (cur.view !== 'iag') selectPreset(i); openPanelAt('pre'); },
  nuevo: (o, nombre) => { const p = { ...clone(all().find(q => q.name === 'IA · Metal líquido')), ...o, iaTipo: 'cod', iaId: '', iaPal: cur.view === 'iag' ? cur.iaPal : 0, iaSeed: 1 + (Math.random() * 99 | 0) }; delete p.factory; let n = 'IA · ' + nombre, k = 2; while (all().some(q => q.name === n)) n = 'IA · ' + nombre + ' ' + k++; p.name = n; userPresets.push(p); store.set('presets', userPresets); selectPreset(FACTORY.length + userPresets.length - 1); },
  ponVideo: async f => { const L = activeL; if (!camaraDe(cur) && cur.view !== 'iag') selectPreset(all().findIndex(p => p.name === 'IA · Vídeo con vida')); else if (cur.view === 'iag' && cur.iaId !== 'video' && !/camara\s*\(/.test(cur.iaCod || '')) selectPreset(all().findIndex(p => p.name === 'IA · Vídeo con vida')); await applyInput(L, 'video', f); toast('El vídeo ya es tu fuente'); } });
markIa();

// ---------- mando a distancia (mando.js): otro teléfono o tableta controla la app ----------
const haySemilla = () => { const p = $(famPane()); return p && [...p.querySelectorAll('[data-semilla]')].find(b => !b.hidden && !/^(coTiro|coVuelve|reTiro|reVuelve|cuTiro)$/.test(b.dataset.semilla)) || null; };
var mando = montaMando({ $, dmx, foco: focoMando, gtab: () => gtab, mapa: () => mapa, materia: () => MTU, multi: () => multi, pila: () => pila, store, toast, RC, mcui, audio, canvas, updateAudioLabel, all, corto: shortName, famUI, thumbOf, isFav, dropGroups, famCara, notaReciente, addPresetLayer, selectPreset, curOf, curSpec, gval, syncParam: k => { syncParam(k); try { syncKnobs(); } catch {} dirty(); }, info: k => ALLP[k], mandos: () => snapList().filter(q => q.k[0] !== '@'),
  cur: () => cur, layers: () => layers, activa: () => activeL, titulo: L => layerTitle(L), activateLayer: (L, q) => { activateLayer(L, q); renderLayers(); }, removeLayer, renderLayers, syncLayerOp: L => { try { syncLayerOp(L); renderLPanel(); } catch {} }, dir, dirPulsa, dopeFuerza: v => { dir.cfg.fuerza = v; $('dirfz').value = v; $('dirfz').oninput(); }, dopeCambia: v => { if (!!dir.cfg.cambia !== v) $('dircam').click(); },
  hud: () => dz.avi && dz.H.t ? [dz.H.t, dz.H.v || '', dz.H.f ?? '', dz.H.z || 0].join('|') : '', tocando: v => { mandoToca = v; }, top: () => snapTop(), capaSel: () => LT.sel ? LT.tool : '', capaTool: k => ltTool(k), semilla: () => haySemilla()?.click(), haySemilla: () => !!haySemilla(), menus: on => document.body.classList.toggle('hidden', !on), favorito: n => { const i = all().findIndex(p => p.name === n); if (i < 0) return; if (n === cur.name) { toggleFav(); return; } favs = isFav(n) ? favs.filter(x => x !== n) : [n, ...favs]; store.set('favs', favs); },
  lv: () => [...audio.levels, audio.kick], recientes: () => recientes, favs: () => favs, nUser: () => userPresets.map(p => p.name).join('|').length + userPresets.length, caras: () => wItems.filter(i => i.type === 'char' && i.sub === 'person'), quitaCara: id => removeWorldItem(id), cara: async (cv, nombre) => { for (let i = 0; wBusy && i < 60; i++) await new Promise(r => setTimeout(r, 500)); return addWorldItem('char', cv, { quieto: true, persona: true, nombre }); } });
// ensayo: el mando abre esta misma app dentro, sin menús, para ver un preset antes de lanzarlo
import('./sincon.js').then(m => m.monta()).catch(() => {});   /* ☰ → Sin internet: guardar todo */
if (ESPEJO) ready.then(() => { try { hideStart(); } catch {} import('./espejo.js').then(m => { const E = m.montaEspejo({ all, cur: () => cur, selectPreset, syncParam, info: k => ALLP[k], toast, dope: () => dir.on, dirPulsa }); const ap = addPresetLayer, sp = selectPreset; addPresetLayer = i => { ap(i); E.elige(all()[i].name, 'capa'); }; selectPreset = i => { sp(i); E.elige(cur.name); }; }); });
{ const en = new URLSearchParams(location.search).get('ensayo'); if (en) ready.then(() => { try { hideStart(); } catch {} const i = all().findIndex(p => p.name === en); if (i >= 0) selectPreset(i); document.body.classList.add('hidden'); }); }

// ---------- arranque terminado ----------
// la pestaña IN guardada se pinta ahora, con las capas ya creadas; la portada sabe que la app ha arrancado entera
try { if (curSec === 'src') renderSrc2(); } catch (e) { console.warn('Fuente', e); }
window.__appOK = true; try { sessionStorage.removeItem('vf2.rescate'); } catch {}
