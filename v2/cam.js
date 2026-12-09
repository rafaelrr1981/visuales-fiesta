// VISUALES 2 · CÁMARA DE UN AMIGO
// Página que abre el QR de la app: coge la cámara del móvil y la manda por WebRTC a la app del organizador.
// La sala (id de la app que recibe) va en el «#» del enlace; si se instala como app, se recuerda la última.
import { loadPeer, SIG } from './remote.js';

const $ = id => document.getElementById(id), v = $('v');
const ls = { get: k => { try { return localStorage.getItem('vf2cam.' + k); } catch { return null; } }, set: (k, x) => { try { localStorage.setItem('vf2cam.' + k, x); } catch {} } };
let room = decodeURIComponent(location.hash.slice(1)) || ls.get('room'); if (room) ls.set('room', room);
const cid = ls.get('cid') || ('c' + Math.random().toString(36).slice(2, 12)); ls.set('cid', cid);
let facing = ls.get('face') || 'environment', qual = +(ls.get('qual') || 720), stream = null, peer = null, call = null, conn = null, want = false, retry = 0, rT = null, wake = null, torchOn = false, statT = null;
$('name').value = ls.get('name') || '';
const seg = (id, val, set) => { for (const b of $(id).children) { b.classList.toggle('on', b.dataset.v === String(val)); b.onclick = () => { set(b.dataset.v); for (const o of $(id).children) o.classList.toggle('on', o === b); }; } };
seg('face', facing, x => { facing = x; ls.set('face', x); }); seg('qual', qual, x => { qual = +x; ls.set('qual', x); });
function status(txt, kind) { $('stt').textContent = txt; $('st').className = 'pill ' + (kind || 'wait'); }
function msg(t) { const m = $('msg'); if (!t) { m.hidden = true; return; } m.textContent = t; m.hidden = false; }
if (!room) { $('go').disabled = true; $('hint').textContent = 'Falta el código de la fiesta: escanea el QR que sale en la app (Fuente → Cámaras de amigos).'; }

const SIZES = { 480: [854, 480, 1.0e6], 720: [1280, 720, 2.5e6], 1080: [1920, 1080, 5e6] };
async function openCam() {
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  const [w, h] = SIZES[qual] || SIZES[720];
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: 30 } }, audio: false });
  const tr = stream.getVideoTracks()[0]; try { tr.contentHint = 'motion'; } catch {}
  v.srcObject = stream; v.classList.toggle('mir', facing === 'user'); await v.play().catch(() => {});
  setupCtl(tr); return tr;
}
function caps(tr) { try { return tr.getCapabilities ? tr.getCapabilities() : {}; } catch { return {}; } }
function setupCtl(tr) {
  const c = caps(tr); torchOn = false; $('torch').hidden = !c.torch; $('torch').classList.remove('on');
  if (c.zoom && c.zoom.max > c.zoom.min) { const z = $('zoom'); z.min = c.zoom.min; z.max = Math.min(c.zoom.max, 10); z.step = c.zoom.step || 0.1; z.value = (tr.getSettings().zoom || c.zoom.min); $('zv').textContent = (+z.value).toFixed(1) + '×'; $('zoomw').hidden = false; }
  else $('zoomw').hidden = true;
}
$('torch').onclick = async () => { const tr = stream && stream.getVideoTracks()[0]; if (!tr) return; torchOn = !torchOn; try { await tr.applyConstraints({ advanced: [{ torch: torchOn }] }); $('torch').classList.toggle('on', torchOn); } catch { torchOn = false; } };
let zq = null, zb = false;
$('zoom').oninput = async e => { $('zv').textContent = (+e.target.value).toFixed(1) + '×'; zq = +e.target.value; if (zb) return; zb = true; const tr = stream && stream.getVideoTracks()[0];
  while (zq != null && tr) { const z = zq; zq = null; try { await tr.applyConstraints({ advanced: [{ zoom: z }] }); } catch {} } zb = false; };
$('flip').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; ls.set('face', facing);
  try { const tr = await openCam(); const s = call && call.peerConnection && call.peerConnection.getSenders().find(s => s.track && s.track.kind === 'video' || !s.track); if (s) { await s.replaceTrack(tr); tune(); } info(); }
  catch (e) { msg('No se pudo cambiar de cámara: ' + e.message); setTimeout(() => msg(''), 3000); } };
$('stop').onclick = () => { want = false; hang(); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; v.srcObject = null; document.body.classList.remove('live'); try { wake && wake.release(); } catch {} $('start').hidden = false; status('Parada', 'bad'); };

// calidad del envío: más bits y prioridad a la fluidez (para visuales importa más que vaya suave que el detalle)
async function tune() { const pc = call && call.peerConnection; if (!pc) return; for (const s of pc.getSenders()) { if (!s.track || s.track.kind !== 'video') continue;
  try { const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; p.encodings[0].maxBitrate = (SIZES[qual] || SIZES[720])[2]; p.encodings[0].maxFramerate = 30; p.degradationPreference = 'maintain-framerate'; await s.setParameters(p); } catch (e) { console.warn(e); } } }
function info() { if (!conn || !conn.open) return; const tr = stream && stream.getVideoTracks()[0], s = tr ? tr.getSettings() : {}; const send = bat => { try { conn.send({ t: 'info', name: $('name').value.trim(), w: s.width, h: s.height, bat }); } catch {} };
  if (navigator.getBattery) navigator.getBattery().then(b => send(Math.round(b.level * 100))).catch(() => send(null)); else send(null); }
function hang() { clearTimeout(rT); clearInterval(statT); const a = call, b = conn; call = conn = null; try { a && a.close(); } catch {} try { b && b.close(); } catch {} }
function again(why) { if (!want) return; hang(); retry++; const d = Math.min(10, 1 + retry * 1.5); status(why + ' · reintento en ' + Math.round(d) + ' s', 'wait'); rT = setTimeout(dial, d * 1000); }

async function ensurePeer() {
  if (peer && !peer.destroyed && !peer.disconnected && peer.open) return peer;
  if (peer && !peer.destroyed && peer.disconnected) { try { peer.reconnect(); } catch {} }
  else { const Peer = await loadPeer(); peer = new Peer({ debug: 1, ...(SIG || {}) });
    peer.on('error', e => { console.warn(e.type, e); if (e.type === 'peer-unavailable') again('La app de la fiesta no está abierta o no tiene activadas las cámaras'); else if (e.type === 'browser-incompatible') { status('Este navegador no sirve: usa Chrome o Safari', 'bad'); want = false; }
      else if (['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(e.type)) { try { peer.destroy(); } catch {} peer = null; again('Sin internet o sin servidor de enlace'); } });
    peer.on('disconnected', () => { if (want) setTimeout(() => { try { peer && !peer.destroyed && peer.reconnect(); } catch {} }, 1500); }); }
  if (peer.open) return peer;
  await new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('tiempo agotado')), 12000); peer.once('open', () => { clearTimeout(t); ok(); }); peer.once('error', e => { clearTimeout(t); ko(e); }); });
  return peer;
}
async function dial() {
  if (!want) return; status('Conectando con la fiesta…', 'wait');
  try { await ensurePeer(); } catch (e) { return again('Sin conexión con el servidor de enlace'); }
  const meta = { cid, name: $('name').value.trim() };
  conn = peer.connect(room, { metadata: meta, reliable: true });
  conn.on('open', () => { info(); });
  conn.on('data', d => { if (!d || typeof d !== 'object') return;
    if (d.t === 'live') { document.body.classList.toggle('live', !!d.on); if (d.n) $('num').textContent = 'CÁMARA ' + d.n; if (d.on && navigator.vibrate) navigator.vibrate(60); }
    if (d.t === 'bye') { want = false; hang(); status('El organizador ha quitado esta cámara', 'bad'); document.body.classList.remove('live'); } });
  conn.on('close', () => { if (want && call) again('Se cortó la conexión'); });
  call = peer.call(room, stream, { metadata: meta }); const my = call;
  const pc = call.peerConnection;
  if (pc) pc.addEventListener('connectionstatechange', () => { if (my !== call) return; const s = pc.connectionState;
    if (s === 'connected') { retry = 0; status('Conectada · enviando', 'ok'); tune(); stats(); }
    else if (s === 'failed') again('No hay camino entre los móviles: ¿estáis en la misma wifi?'); else if (s === 'disconnected') status('Conexión inestable…', 'wait'); });
  call.on('close', () => { if (my === call) again('Se cortó la conexión'); });
  call.on('error', () => { if (my === call) again('Error de conexión'); });
  setTimeout(() => { if (my === call && pc && pc.connectionState !== 'connected') again('No responde'); }, 20000);
}
// fotogramas y velocidad reales del envío, para saber si va bien
function stats() { clearInterval(statT); let last = null; statT = setInterval(async () => { const pc = call && call.peerConnection; if (!pc) return; try { const r = await pc.getStats(); r.forEach(s => {
  if (s.type === 'outbound-rtp' && s.kind === 'video') { if (last) { const kb = (s.bytesSent - last.b) * 8 / 1000 / ((s.timestamp - last.t) / 1000); $('stats').textContent = `${s.framesPerSecond || 0} fps · ${(kb / 1000).toFixed(1)} Mb/s` + (s.frameHeight ? ` · ${s.frameHeight}p` : ''); }
    last = { b: s.bytesSent, t: s.timestamp }; } }); } catch {} }, 1500); }
async function keepAwake() { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && want) { keepAwake(); if (stream && stream.getVideoTracks()[0].readyState === 'ended') openCam().then(tr => { const s = call && call.peerConnection && call.peerConnection.getSenders().find(s => !s.track || s.track.kind === 'video'); s && s.replaceTrack(tr); }).catch(() => {}); } });
$('go').onclick = async () => {
  ls.set('name', $('name').value.trim()); $('go').disabled = true;
  try { await openCam(); } catch (e) { $('go').disabled = false; msg('No se pudo abrir la cámara: ' + (e.name === 'NotAllowedError' ? 'hay que dar permiso a la cámara' : e.message)); setTimeout(() => msg(''), 4000); return; }
  $('start').hidden = true; $('go').disabled = false; want = true; retry = 0; keepAwake(); dial();
};
if (!room) status('Falta el código de la fiesta', 'bad'); else status('Lista para empezar', 'wait');
