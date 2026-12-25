// PROYECTOR POR CABLE (app Android «Lea-Far Visuals»)
// En Android solo las apps nativas pueden usar una pantalla HDMI como segunda pantalla distinta del teléfono (así lo
// hacen la galería y el reproductor de vídeo); un navegador solo puede duplicarla. La app envuelve esta web y, cuando se
// pulsa ⛶ con un proyector conectado, abre en él una «pantalla de presentación» con salida.html. El lienzo se le manda
// por WebRTC entre las dos vistas web del propio teléfono (no sale a la red); si eso no conecta, se mandan fotogramas
// JPEG que la app pinta directamente. El teléfono se queda con los controles y una vista previa de lo que sale.

export const LF = window.LeaFar || null;   // puente de la app Android; en un navegador normal no existe

const send = m => { try { LF.signal(JSON.stringify(m)); } catch {} };
// espera a que estén todos los candidatos (sin servidores STUN solo hay locales: tarda unos milisegundos)
export const gathered = pc => new Promise(res => { if (pc.iceGatheringState === 'complete') return res();
  const t = setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });
// caudal alto desde el primer momento (sin red de por medio el control de congestión arranca demasiado bajo)
function boost(sdp) {
  const pts = [...sdp.matchAll(/a=rtpmap:(\d+) (H264|VP8|VP9|AV1)\/90000/g)].map(m => m[1]), extra = 'x-google-start-bitrate=12000;x-google-min-bitrate=4000;x-google-max-bitrate=30000';
  let out = sdp.split('\r\n');
  for (const pt of pts) { const i = out.findIndex(l => l.startsWith('a=fmtp:' + pt + ' '));
    if (i >= 0) out[i] += ';' + extra; else { const j = out.findIndex(l => l.startsWith('a=rtpmap:' + pt + ' ')); if (j >= 0) out.splice(j + 1, 0, 'a=fmtp:' + pt + ' ' + extra); } }
  const mv = out.findIndex(l => l.startsWith('m=video')); if (mv >= 0) { const c = out.findIndex((l, k) => k > mv && l.startsWith('c=')); if (c >= 0 && !out[c + 1]?.startsWith('b=')) out.splice(c + 1, 0, 'b=AS:30000'); }
  return out.join('\r\n');
}

export class Projector {
  // ui: { toast(msg), state(on, info) }
  constructor(canvas, ui) {
    this.canvas = canvas; this.ui = ui; this.on = false; this.pc = null; this.mode = ''; this.live = false; this.stream = null; this.jp = null; this.known = new Set();
    window.__lfSig = s => { try { this.signal(JSON.parse(s)); } catch {} };
    window.__lfDisplay = s => { try { this.displaysChanged(JSON.parse(s)); } catch {} };
    if (LF) for (const d of this.displays()) this.known.add(d.id);
  }
  displays() { if (!LF) return []; try { return JSON.parse(LF.displays()) || []; } catch { return []; } }
  get available() { return this.displays().length > 0; }
  // tamaño de la imagen que sale: el del proyector, apaisado y como mucho 1920×1080
  size() { const d = this.disp || { w: 1920, h: 1080 }; let w = Math.max(d.w, d.h), h = Math.min(d.w, d.h); const k = Math.min(1, 1920 / w, 1080 / h); return { w: Math.round(w * k), h: Math.round(h * k) }; }
  start() {
    if (!LF) return this.ventana();
    const d = this.displays()[0]; if (!d) { this.ui.toast('No hay ningún proyector conectado por cable'); return false; }
    this.disp = d; this.on = true; this.live = false; this.mode = 'webrtc'; this.ui.state(true, this);
    try { LF.present(true, d.id); } catch { this.stop(); return false; }
    clearTimeout(this.wd); this.wd = setTimeout(() => { if (this.on && !this.live) this.fallback(); }, 9000);
    return true;
  }
  // en el ordenador: los visuales van a una ventana en la otra pantalla (el proyector) y los controles se quedan aquí. El lienzo pasa directo de una ventana a la otra
  ventana() {
    const v = window.open('salida.html?ventana', 'leafar-salida', 'popup,width=960,height=540'); if (!v) { this.ui.toast('El navegador ha bloqueado la ventana del proyector: permite las ventanas emergentes de esta página'); return false; }
    this.v = v; this.disp = { w: 1920, h: 1080 }; this.on = true; this.live = false; this.mode = 'ventana'; this.ui.state(true, this);
    const mide = () => { try { const s = v.screen, k = v.devicePixelRatio || 1; if (s?.width) { this.disp = { w: Math.round(s.width * k), h: Math.round(s.height * k) }; this.ui.state(true, this); } } catch {} };
    window.__lfVentana = w => { if (w !== this.v) return; this.stream?.getTracks().forEach(t => t.stop()); this.stream = this.canvas.captureStream(60); w.__pon(this.stream); this.live = true; mide(); };
    (async () => { try { if (window.getScreenDetails) { const D = await getScreenDetails(), s = D.screens.find(s => s !== D.currentScreen); if (s && !v.closed) { v.moveTo(s.availLeft, s.availTop); v.resizeTo(s.availWidth, s.availHeight); setTimeout(mide, 400); } } } catch {} })();
    clearInterval(this.vt); this.vt = setInterval(() => { if (this.on && this.mode === 'ventana' && v.closed) this.stop(); }, 700); return true;
  }
  stop() {
    if (this.mode === 'ventana') { clearInterval(this.vt); try { this.v?.close(); } catch {} this.v = null; this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; }
    this.on = false; this.live = false; clearTimeout(this.wd); this.closePc(); this.jp = null; this.mode = '';
    try { LF.frameMode(false); } catch {} try { LF.present(false, 0); } catch {}
    this.ui.state(false, this);
  }
  closePc() { if (this.pc) { try { this.pc.close(); } catch {} this.pc = null; } }
  signal(m) {
    if (m.t === 'closed') { if (this.on) { this.stop(); this.ui.toast('Se ha cerrado la imagen del proyector'); } return; }
    if (!this.on) return;
    if (m.t === 'ready') { if (this.mode === 'jpeg') { try { LF.frameMode(true); } catch {} } else this.connect(); }   // la página del proyector está lista (también si se recarga)
    else if (m.t === 'answer' && this.pc) this.pc.setRemoteDescription({ type: 'answer', sdp: boost(m.sdp) }).catch(() => this.fallback());   // el emisor toma el caudal de la respuesta
    else if (m.t === 'live') { this.live = true; clearTimeout(this.wd); this.ui.state(true, this); }
    else if (m.t === 'fail') this.fallback();
  }
  async connect() {
    this.closePc(); this.live = false;
    if (!window.RTCPeerConnection || !this.canvas.captureStream) return this.fallback();
    try {
      const pc = this.pc = new RTCPeerConnection({ iceServers: [] });
      if (!this.stream || this.stream.getVideoTracks()[0]?.readyState !== 'live') this.stream = this.canvas.captureStream();
      const tr = this.stream.getVideoTracks()[0]; try { tr.contentHint = 'motion'; } catch {}
      const tx = pc.addTransceiver(tr, { direction: 'sendonly', streams: [this.stream] });
      // H.264 primero: en los Samsung lo codifica el chip, sin gastar procesador
      try { const cs = RTCRtpSender.getCapabilities('video').codecs, h = cs.filter(c => /h264/i.test(c.mimeType)); if (h.length) tx.setCodecPreferences([...h, ...cs.filter(c => !/h264/i.test(c.mimeType))]); } catch {}
      pc.onconnectionstatechange = () => { if (pc === this.pc && pc.connectionState === 'failed') this.fallback(); };
      const off = await pc.createOffer(); await pc.setLocalDescription({ type: 'offer', sdp: boost(off.sdp) }); await gathered(pc);
      try { const p = tx.sender.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; Object.assign(p.encodings[0], { maxBitrate: 30e6, maxFramerate: 60 }); p.degradationPreference = 'maintain-framerate'; await tx.sender.setParameters(p); } catch {}
      if (pc !== this.pc) return; send({ t: 'offer', sdp: pc.localDescription.sdp });
    } catch { this.fallback(); }
  }
  // plan B: fotogramas JPEG por el puente de la app (menos fluido, pero no depende de WebRTC)
  fallback() {
    if (!this.on || this.mode === 'jpeg') return; this.closePc(); this.mode = 'jpeg'; this.live = true; clearTimeout(this.wd);
    try { LF.frameMode(true); } catch {} this.jp = { busy: false, t: 0, c: document.createElement('canvas') }; this.ui.state(true, this);
  }
  // se llama justo después de dibujar cada fotograma (el lienzo WebGL solo se puede copiar en ese momento)
  afterDraw() {
    const J = this.jp; if (!this.on || this.mode !== 'jpeg' || !J || J.busy) return; const now = performance.now(); if (now - J.t < 45) return; J.t = now;
    const s = this.size(), k = Math.min(1, 1280 / s.w), c = J.c; c.width = Math.round(s.w * k); c.height = Math.round(s.h * k);
    try { c.getContext('2d').drawImage(this.canvas, 0, 0, c.width, c.height); } catch { return; }
    J.busy = true; c.toBlob(b => { if (!b) { J.busy = false; return; } const r = new FileReader(); r.onload = () => { try { if (this.on) LF.frame(String(r.result).slice(String(r.result).indexOf(',') + 1)); } catch {} J.busy = false; }; r.onerror = () => { J.busy = false; }; r.readAsDataURL(b); }, 'image/jpeg', 0.8);
  }
  displaysChanged(list) {
    const ids = new Set(list.map(d => d.id));
    if (this.on && this.disp && !ids.has(this.disp.id)) { this.stop(); this.ui.toast('Proyector desconectado'); }
    for (const d of list) if (!this.known.has(d.id) && !this.on) this.ui.toast('Proyector conectado: pulsa ⛶ para mandarle los visuales');
    this.known = ids;
  }
}

// guardar archivos (clips, proyectos) desde la app Android: el puente los escribe en Descargas o Películas/LeaFar
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const s = String(r.result); res(s.slice(s.indexOf(',') + 1)); }; r.onerror = rej; r.readAsDataURL(blob); });
export const lfDownloads = LF && LF.saveBegin ? { async save({ filename, data }) {
  const id = LF.saveBegin(filename, data.type || 'application/octet-stream'); if (!id) throw new Error('no se pudo crear el archivo');
  const CH = 1536 * 1024; for (let o = 0; o < data.size; o += CH) if (!LF.saveChunk(id, await b64(data.slice(o, o + CH)))) throw new Error('error al escribir');
  const where = LF.saveEnd(id); if (!where) throw new Error('error al cerrar'); return where; } } : null;
