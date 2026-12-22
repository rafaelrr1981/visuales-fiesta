// VISUALES 2 · CÁMARAS DE AMIGOS
// Los móviles de los amigos escanean un QR, abren cam.html (sin instalar nada) y mandan su cámara a esta app por WebRTC:
// el vídeo va cifrado y directo de un móvil a otro por la wifi. Para que los dos móviles se encuentren se usa el servidor
// gratuito de PeerJS, que solo pasa la «tarjeta de visita» de cada uno (el vídeo no pasa por él).
// Aquí se reciben las cámaras y se monta el PROGRAMA: una imagen de 1280×720 que puede ser una cámara, el realizador
// automático (cambia de cámara al ritmo, con corte, fundido o destello) o un mosaico con todas. Esa imagen es la que usan
// la capa principal o las capas de efecto, como si fuera una cámara más.
import qrcode from './lib/peer/qrcode.mjs';

const rand = n => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map(v => a[v % a.length]).join(''); };
// pruebas: ?sig=servidor:puerto/ruta usa un servidor de PeerJS propio en vez del público
export const SIG = (() => { const q = new URLSearchParams(location.search).get('sig'); if (!q) return null; const m = q.match(/^([^:/]+)(?::(\d+))?(\/.*)?$/); if (!m) return null;
  return { host: m[1], port: +(m[2] || 9000), path: m[3] || '/', secure: location.protocol === 'https:' && m[1] !== 'localhost' }; })();
let peerLib = null;
export function loadPeer() { return peerLib ||= new Promise((ok, ko) => { if (window.Peer) return ok(window.Peer); const s = document.createElement('script'); s.src = new URL('./lib/peer/peerjs.min.js', import.meta.url).href; s.onload = () => ok(window.Peer); s.onerror = () => { peerLib = null; ko(new Error('No se pudo cargar el módulo de conexión')); }; document.head.appendChild(s); }); }
const TRANS = ['corte', 'fundido', 'destello'];
const COLS = ['#ff3df0', '#00f0ff', '#ffe600', '#39ff14', '#ff7a00', '#9d6bff', '#ff2d55', '#00ffa3'];

// QR de cualquier texto en un lienzo
export function pintaQR(txt, px = 8) { const q = qrcode(0, 'M'); q.addData(txt); q.make(); const n = q.getModuleCount(), m = 4, c = document.createElement('canvas'); c.width = c.height = (n + m * 2) * px; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * px, (r + m) * px, px, px); return c; }

export class RemoteCams {
  constructor() {
    this.cams = []; this.state = 'off'; this.err = ''; this.subs = new Set(); this.n = 0; this.blocked = new Set();
    try { this.room = localStorage.getItem('vf2.camRoom'); } catch {} if (!this.room || !/^vf2-[a-z0-9]{10}$/.test(this.room)) this.newRoom();
    this.mode = 'auto'; this.sel = null; this.trans = 'mezcla'; this.every = 8; this.useOwn = true; this.own = null;
    this.cv = document.createElement('canvas'); this.cv.width = 1280; this.cv.height = 720; this.x = this.cv.getContext('2d', { alpha: false }); this.x.fillStyle = '#000'; this.x.fillRect(0, 0, 1280, 720);
    this.tiny = document.createElement('canvas'); this.tiny.width = 32; this.tiny.height = 18; this.tx = this.tiny.getContext('2d');
    this.cur = null; this.prev = null; this.tr = null; this.kicks = 0; this.k0 = 0; this.lastKick = -99; this.lastCut = 0; this.lastDraw = 0; this.live = new Set(); this.used = 0;
  }
  newRoom() { this.room = 'vf2-' + rand(10); try { localStorage.setItem('vf2.camRoom', this.room); } catch {} }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  emit() { for (const f of this.subs) try { f(this); } catch (e) { console.warn(e); } }
  // enlace que abre la página de cámara en el móvil del amigo
  get url() { const u = new URL('./cam.html', location.href); u.search = SIG ? '?sig=' + encodeURIComponent(new URLSearchParams(location.search).get('sig')) : ''; u.hash = this.room; return u.href; }
  qr(px = 8) { return pintaQR(this.url, px); }
  get count() { return this.cams.filter(c => c.on).length; }
  status() { return this.state === 'off' ? 'Apagado' : this.state === 'connecting' ? 'Conectando con el servidor de enlace…' : this.state === 'reconnecting' ? 'Sin conexión con el servidor de enlace, reintentando… (las cámaras ya conectadas siguen)' :
    this.state === 'error' ? 'Sin conexión: ' + this.err : this.count ? `${this.count} ${this.count === 1 ? 'cámara conectada' : 'cámaras conectadas'}` : 'Esperando cámaras: que escaneen el QR'; }

  async start() {
    if (this.peer && !this.peer.destroyed) return; this.state = 'connecting'; this.emit();
    let Peer; try { Peer = await loadPeer(); } catch (e) { this.state = 'error'; this.err = e.message; this.emit(); return; }
    const p = this.peer = new Peer(this.room, { debug: 1, ...(SIG || {}) }); this.idTries = this.idTries || 0;
    p.on('open', () => { this.state = 'ready'; this.err = ''; this.idTries = 0; this.emit(); });
    p.on('call', call => this.onCall(call));
    p.on('connection', conn => this.onConn(conn));
    p.on('disconnected', () => { if (p.destroyed) return; this.state = 'reconnecting'; this.emit(); clearTimeout(this.rt); this.rt = setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch {} }, 2000); });
    p.on('error', e => {
      if (e.type === 'unavailable-id') {   // el servidor aún recuerda esta sala de antes: se espera un poco; si no se libera, sala nueva
        p.destroy(); this.peer = null; if (++this.idTries > 10) { this.newRoom(); this.idTries = 0; } this.state = 'connecting'; this.emit(); setTimeout(() => this.start(), 4000); return; }
      if (e.type === 'peer-unavailable') return;
      console.warn('Cámaras de amigos', e.type, e); this.err = e.type === 'network' || e.type === 'socket-error' || e.type === 'socket-closed' || e.type === 'server-error' ? 'no hay internet o el servidor de enlace no responde' : e.type;
      if (p.destroyed || ['network', 'server-error', 'socket-error', 'socket-closed', 'browser-incompatible'].includes(e.type)) { this.state = 'error'; this.emit();
        if (e.type !== 'browser-incompatible') { clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.peer === p) { try { p.destroy(); } catch {} this.peer = null; this.start(); } }, 5000); } } });
  }
  stop() { clearTimeout(this.rt); try { this.peer && this.peer.destroy(); } catch {} this.peer = null; for (const c of this.cams) this.drop(c, true); this.cams = []; this.state = 'off'; this.emit(); }
  camOf(id, meta) {
    let c = this.cams.find(c => c.id === id);
    if (!c) { const el = document.createElement('video'); el.playsInline = true; el.muted = true; el.autoplay = true;
      c = { id, n: ++this.n, name: '', el, stream: null, call: null, conn: null, on: false, live: false, last: 0, frames: 0, fps: 0, bat: null, col: COLS[this.n % COLS.length] }; this.cams.push(c);
      if ('requestVideoFrameCallback' in el) { const cb = (now) => { c.last = performance.now(); c.frames++; el.requestVideoFrameCallback(cb); }; el.requestVideoFrameCallback(cb); } }
    if (meta && meta.name) c.name = String(meta.name).slice(0, 24);
    return c;
  }
  onCall(call) {
    const id = (call.metadata && call.metadata.cid) || call.peer; if (this.blocked.has(id)) { try { call.close(); } catch {} return; }
    const c = this.camOf(id, call.metadata); if (c.call && c.call !== call) try { c.call.close(); } catch {}
    c.call = call; c.peer = call.peer; call.answer();
    call.on('stream', s => { c.stream = s; c.el.srcObject = s; c.el.play().catch(() => {}); c.on = true; c.last = performance.now(); this.emit(); this.sendLive(c, true); });
    call.on('close', () => { if (c.call !== call) return; c.on = false; c.call = null; this.emit(); });
    call.on('error', e => { console.warn('cámara', c.n, e); });
    // estado de la conexión: si cae del todo, la cámara se marca como desconectada (su página reintenta sola)
    const pc = call.peerConnection; if (pc) pc.addEventListener('connectionstatechange', () => { if (c.call !== call) return; if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { c.on = false; this.emit(); } });
  }
  onConn(conn) {
    const id = (conn.metadata && conn.metadata.cid) || conn.peer; if (this.blocked.has(id)) { conn.on('open', () => conn.close()); return; }
    const c = this.camOf(id, conn.metadata); if (c.conn && c.conn !== conn) try { c.conn.close(); } catch {} c.conn = conn;
    conn.on('open', () => { this.sendLive(c, true); });
    conn.on('data', d => { if (!d || typeof d !== 'object') return; if (d.t === 'hello' || d.t === 'info') { if (d.name) c.name = String(d.name).slice(0, 24); if (d.bat != null) c.bat = d.bat; if (d.w) { c.sw = d.w; c.sh = d.h; } this.emit(); } });
    conn.on('close', () => { if (c.conn === conn) c.conn = null; });
  }
  drop(c, quiet) { try { c.call && c.call.close(); } catch {} try { c.conn && c.conn.close(); } catch {} try { c.el.srcObject = null; } catch {} c.on = false; if (!quiet) { this.cams = this.cams.filter(x => x !== c); this.emit(); } }
  remove(id) { const c = this.cams.find(c => c.id === id); if (!c) return; try { c.conn && c.conn.open && c.conn.send({ t: 'bye' }); } catch {} this.blocked.add(id); setTimeout(() => this.drop(c), 150); }
  // piloto rojo en el móvil del amigo cuando su imagen está en pantalla
  sendLive(c, force) { const on = this.live.has(c.id); if (!force && c.live === on) return; c.live = on; try { if (c.conn && c.conn.open) c.conn.send({ t: 'live', on, n: c.n }); } catch {} }
  setLive(ids) { this.live = ids; for (const c of this.cams) this.sendLive(c); }

  // ---------- el programa ----------
  ok(c) { return c.on && c.el.readyState >= 2 && c.el.videoWidth > 0 && performance.now() - c.last < 2500; }
  sources() { const S = this.cams.filter(c => this.ok(c)); if (this.useOwn && this.own && this.own.readyState >= 2 && this.own.videoWidth) S.unshift({ id: 'own', n: 0, el: this.own, name: 'Mi cámara', on: true }); return S; }
  el(sel) { if (!sel || sel === 'program') return this.cv; const c = this.cams.find(c => c.id === sel); return c && this.ok(c) ? c.el : null; }
  cutTo(s, how) { if (!s || s === this.cur) return; this.prev = this.cur; this.cur = s; this.lastCut = performance.now(); const t = how === 'mezcla' ? TRANS[(Math.random() * TRANS.length) | 0] : how || 'corte'; this.tr = t === 'corte' || !this.prev ? null : { t, t0: performance.now() }; }
  next(S) { const i = S.findIndex(s => s === this.cur || (this.cur && s.id === this.cur.id)); let j = (i + 1) % S.length; if (S.length > 2 && Math.random() < 0.35) j = (j + 1) % S.length; return S[j]; }
  // se llama en cada fotograma de la app; lv = niveles de audio (lv[3] = golpe del bombo)
  tick(lv) {
    const now = performance.now(); if (!this.used) return; this.used = Math.max(0, this.used - 1);
    const S = this.sources(), kick = lv && lv[3] > 0.5 && this.k0 <= 0.5; this.k0 = lv ? lv[3] : 0; if (kick) { this.kicks++; this.lastKick = now; }
    if (this.cur && !S.find(s => s.id === this.cur.id)) this.cur = null; else if (this.cur) this.cur = S.find(s => s.id === this.cur.id);
    if (this.mode === 'one') { const s = S.find(s => s.id === this.sel) || S[0]; if (s && (!this.cur || s.id !== this.cur.id)) this.cutTo(s, this.cur ? 'fundido' : 'corte'); }
    else if (this.mode === 'auto') { if (!this.cur && S.length) this.cutTo(S[0]);
      const music = now - this.lastKick < 4000; if (S.length > 1 && ((music && this.kicks >= this.every) || (!music && now - this.lastCut > 6000))) { this.kicks = 0; this.cutTo(this.next(S), this.trans); } }
    if (now - this.lastDraw < 30) return; this.lastDraw = now;
    const x = this.x, W = 1280, H = 720; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.setTransform(1, 0, 0, 1, 0, 0);
    let live = new Set();
    if (this.mode === 'mosaic') { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); const n = S.length;
      if (n) { const cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), g = 6, cw = (W - g * (cols + 1)) / cols, ch = (H - g * (rows + 1)) / rows;
        S.forEach((s, i) => { const r = Math.floor(i / cols), k = i % cols, m = Math.min(cols, n - r * cols), ox = (W - (m * cw + (m - 1) * g)) / 2; this.cover(s.el, ox + k * (cw + g), g + r * (ch + g), cw, ch); live.add(s.id); }); }
      else this.idle(x, W, H); }
    else if (!this.cur) this.idle(x, W, H);
    else { const u = this.tr ? (now - this.tr.t0) / (this.tr.t === 'fundido' ? 450 : 300) : 1; live.add(this.cur.id);
      if (this.tr && u < 1 && this.prev && this.prev.el.readyState >= 2) { live.add(this.prev.id);
        if (this.tr.t === 'fundido') { this.fit(this.prev.el, 0, 0, W, H); x.globalAlpha = u; this.fit(this.cur.el, 0, 0, W, H); x.globalAlpha = 1; }
        else { const s = 1 + 0.06 * (1 - u); x.setTransform(s, 0, 0, s, W / 2 * (1 - s), H / 2 * (1 - s)); this.fit(u < 0.35 ? this.prev.el : this.cur.el, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - Math.abs(u - 0.35) * 2.6)})`; x.fillRect(0, 0, W, H); } }
      else { this.tr = null; this.fit(this.cur.el, 0, 0, W, H); } }
    live.delete('own'); this.progLive = live;
  }
  // llena el recuadro recortando (mosaico)
  cover(el, X, Y, w, h) { const sw = el.videoWidth, sh = el.videoHeight, s = Math.max(w / sw, h / sh), dw = sw * s, dh = sh * s; this.x.save(); this.x.beginPath(); this.x.rect(X, Y, w, h); this.x.clip(); this.x.drawImage(el, X + (w - dw) / 2, Y + (h - dh) / 2, dw, dh); this.x.restore(); }
  // pantalla completa: si el móvil está en vertical, la imagen entera y detrás una copia muy desenfocada (como en la tele)
  fit(el, X, Y, w, h) { const sw = el.videoWidth, sh = el.videoHeight; if (!sw || !sh) return; if (sw / sh > 1.2) return this.cover(el, X, Y, w, h);
    this.tx.drawImage(el, 0, 0, 32, 18); const x = this.x, a = x.globalAlpha; x.imageSmoothingQuality = 'high'; x.drawImage(this.tiny, X - w * 0.05, Y - h * 0.05, w * 1.1, h * 1.1); x.globalAlpha = a * 0.35; x.fillStyle = '#000'; x.fillRect(X, Y, w, h); x.globalAlpha = a;
    const s = Math.min(w / sw, h / sh), dw = sw * s, dh = sh * s; x.drawImage(el, X + (w - dw) / 2, Y + (h - dh) / 2, dw, dh); }
  idle(x, W, H) { const t = performance.now() / 1000; x.fillStyle = '#05000c'; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2, H / 2); x.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2);
    x.strokeStyle = '#ff3df0'; x.lineWidth = 6; x.strokeRect(-90, -60, 180, 120); x.beginPath(); x.arc(0, 0, 38, 0, Math.PI * 2); x.stroke(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '600 30px system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText('Esperando cámaras de amigos…', 0, 120); x.font = '22px system-ui, sans-serif'; x.fillStyle = '#bbb'; x.fillText('Panel → Fuente → Cámaras de amigos: que escaneen el QR', 0, 160); x.restore(); }
}
