// Análisis de audio por bandas en Hz con niveles auto-normalizados y detección de golpe.
export const BAND_NAMES = ['Graves', 'Medios', 'Agudos'];
export const BAND_COLORS = ['#ff3d6e', '#ffb627', '#35d6ff'];

export class AudioEngine {
  constructor() {
    this.ctx = null; this.an = null; this.src = null; this.stream = null; this.media = null;
    this.bands = [[30, 150], [150, 2000], [2000, 12000]];
    this.sens = 1; this.levels = [0, 0, 0]; this.kick = 0; this.attack = 0.6; this.release = 0.6; this.gate = 0.05;
    this.max = [1e-6, 1e-6, 1e-6]; this.min = [1, 1, 1]; this.avg = [0, 0, 0]; this.prev = [0, 0, 0];
    this.lastKick = 0; this.spec = null; this.label = 'Sin audio';
    this.dest = null; this.mediaNodes = new WeakMap();
  }
  async ensure() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.an = this.ctx.createAnalyser(); this.an.fftSize = 4096; this.an.smoothingTimeConstant = 0.55;
      this.spec = new Float32Array(this.an.frequencyBinCount);
      // segundo analizador, rápido y sin suavizar: es el oído del director (director.js)
      this.an2 = this.ctx.createAnalyser(); this.an2.fftSize = 2048; this.an2.smoothingTimeConstant = 0; this.spec2 = new Float32Array(this.an2.frequencyBinCount);
      this.dest = this.ctx.createMediaStreamDestination();
    }
    if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => {});
  }
  disconnect() {
    if (this.src) { try { this.src.disconnect(); } catch {} this.src = null; }
    if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; }
  }
  async useMic() {
    await this.ensure(); this.disconnect();
    // sin cancelación de eco ni control de ganancia: queremos la música tal cual
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.src.connect(this.an); this.src.connect(this.an2); this.src.connect(this.dest);
    this.label = 'Micrófono'; this.reset();
  }
  // sonido que llega de otro aparato (el micrófono del mando a distancia). El <audio> mudo hace que Chrome entregue el sonido remoto a Web Audio
  async useStream(s, label) {
    await this.ensure(); this.disconnect(); this.eco ||= new Audio(); this.eco.muted = true; this.eco.srcObject = s; this.eco.play().catch(() => {});
    this.src = this.ctx.createMediaStreamSource(s); this.src.connect(this.an); this.src.connect(this.an2); this.src.connect(this.dest); this.label = label; this.reset();
  }
  // golpe a mano: actúa como un bombo, haya música o no
  golpe() { this.mano = performance.now(); this.lastKick = performance.now() / 1000; }
  async useMedia(el, audible = true) {
    await this.ensure(); this.disconnect();
    let n = this.mediaNodes.get(el);
    if (!n) { n = this.ctx.createMediaElementSource(el); this.mediaNodes.set(el, n); }
    this.src = n; n.connect(this.an); n.connect(this.an2); n.connect(this.dest); if (audible) n.connect(this.ctx.destination);
    this.label = 'Audio del vídeo'; this.reset();
  }
  reset() { this.max = [1e-6, 1e-6, 1e-6]; this.min = [1, 1, 1]; this.avg = [0, 0, 0]; }
  hzToBin(f) { return Math.max(1, Math.min(this.spec.length - 1, Math.round(f / (this.ctx.sampleRate / 2) * this.spec.length))); }
  update(dt) { this.updateReal(dt); const m = performance.now() - (this.mano ?? -1e9); if (m < 260) { const e = Math.exp(-m / 110); this.levels[0] = Math.max(this.levels[0], e); this.kick = m < 60 ? 1 : Math.max(this.kick, e * 0.45); } }
  updateReal(dt) {
    if (!this.an || !this.src) { this.levels = this.levels.map(v => v * 0.9); this.kick *= 0.9; return; }
    this.an.getFloatFrequencyData(this.spec);
    const raw = this.bands.map(([lo, hi]) => {
      const a = this.hzToBin(lo), b = Math.max(a + 1, this.hzToBin(hi)); let s = 0;
      for (let i = a; i < b; i++) { const m = Math.pow(10, this.spec[i] / 20); s += m * m; }
      return Math.sqrt(s / (b - a));
    });
    const now = (this.ahora ? this.ahora() : performance.now()) / 1000;   // ahora(): reloj propio al calcular un clip fuera de tiempo real
    for (let i = 0; i < 3; i++) {
      const r = raw[i];
      this.max[i] = Math.max(r, this.max[i] * Math.pow(0.5, dt / 4));        // el máximo se olvida en ~4 s
      this.min[i] = Math.min(r, this.min[i] + (r - this.min[i]) * Math.min(1, dt * 0.3));
      let v = (r - this.min[i]) / Math.max(this.max[i] - this.min[i], 1e-6);
      v = Math.min(1, Math.max(0, v * this.sens));
      v = v < this.gate ? 0 : (v - this.gate) / (1 - this.gate);
      // ataque en centésimas y caída de 0,1 a 0,9 s (los graves, más lenta), en segundos: igual a 30 que a 120 fotogramas
      const ts = v > this.levels[i] ? 0.004 + 0.05 * (1 - this.attack) : (0.06 + 0.85 * this.release * this.release) * [1.15, 1, 0.7][i], k = 1 - Math.exp(-dt / ts);
      this.levels[i] += (v - this.levels[i]) * k;
      this.avg[i] += (r - this.avg[i]) * Math.min(1, dt * 2);
    }
    // golpe: subida brusca de los graves sobre su media reciente
    const b = raw[0];
    if (b > this.avg[0] * (1.25 + 0.4 / this.sens) && b > this.prev[0] * 1.08 && now - this.lastKick > 0.17 && this.levels[0] > 0.35) { this.kick = 1; this.lastKick = now; }
    else this.kick *= Math.pow(0.02, dt * 2.2);
    this.prev = raw;
  }
  // espectro crudo para el director: null si no hay sonido abierto
  crudo() { if (!this.an2 || !this.src) return null; this.an2.getFloatFrequencyData(this.spec2); return this.spec2; }
  // «probar»: simula una franja durante un momento para ver qué hace un efecto sin que suene música
  test(k, ms = 1600) { this.fake = { k, t0: performance.now(), t1: performance.now() + ms }; }
  get sources() { const L = this.levels, s = { low: L[0], mid: L[1], high: L[2], kick: this.kick }, now = performance.now();
    if (this.fake) { if (now > this.fake.t1) this.fake = null; else { const x = ((now - this.fake.t0) / 400) % 1; s[this.fake.k] = Math.max(s[this.fake.k], x < 0.12 ? x / 0.12 : Math.pow(1 - (x - 0.12) / 0.88, 1.6)); } }
    // versión suave de cada franja (para las asignaciones «Suave»)
    const dt = Math.min(0.1, (now - (this._sT || now)) / 1000); if (dt > 0.004 || !this._sm) { this._sT = now; const m = this._sm ||= { low: 0, mid: 0, high: 0, kick: 0 }; for (const k in m) m[k] += (s[k] - m[k]) * Math.min(1, dt * (s[k] > m[k] ? 5 : 1.8)); }
    s.sm = this._sm; return s; }
  // espectro completo en n bandas logarítmicas (35 Hz – 14 kHz), cada una con su propia normalización automática
  // (así se mueven también las bandas flojas) y ataque rápido / caída suave. Lo usa el analizador «Espectro»
  bandsN(n, dt = 1 / 60) {
    if (!this._bn || this._bn.length !== n) { this._bn = new Float32Array(n); this._bmax = new Float32Array(n).fill(1e-6); this._bmin = new Float32Array(n).fill(1); }
    if (!this.an || !this.src) { for (let k = 0; k < n; k++) this._bn[k] *= 0.9; return this._bn; }
    const lo = 35, hi = 14000;
    for (let k = 0; k < n; k++) {
      const a = this.hzToBin(lo * Math.pow(hi / lo, k / n)), b = Math.max(a + 1, this.hzToBin(lo * Math.pow(hi / lo, (k + 1) / n))); let s = 0;
      for (let i = a; i < b; i++) { const m = Math.pow(10, this.spec[i] / 20); s += m * m; } const r = Math.sqrt(s / (b - a));
      this._bmax[k] = Math.max(r, this._bmax[k] * Math.pow(0.5, dt / 3)); this._bmin[k] = Math.min(r, this._bmin[k] + (r - this._bmin[k]) * Math.min(1, dt * 0.3));
      let v = (r - this._bmin[k]) / Math.max(this._bmax[k] - this._bmin[k], 1e-6); v = Math.min(1, Math.max(0, v * this.sens)); v = v < this.gate ? 0 : (v - this.gate) / (1 - this.gate);
      const o = this._bn[k]; this._bn[k] = o + (v - o) * Math.min(1, dt * (v > o ? 35 : 7)); }
    return this._bn;
  }
}

// Editor del espectro: eje logarítmico 20 Hz–20 kHz, tres zonas con bordes arrastrables
export class SpectrumEditor {
  constructor(canvas, audio, onChange) {
    this.c = canvas; this.a = audio; this.onChange = onChange; this.drag = null;
    const pos = e => { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left), (e.clientY - r.top), r.width, r.height]; };
    this.c.addEventListener('pointerdown', e => {
      const [x, y, w] = pos(e); let best = null, bd = 22;
      this.a.bands.forEach((bnd, i) => {
        // la fila de cada banda decide cuál se coge cuando se solapan
        const rowHit = Math.abs(y - this.rowY(i)) < 18 ? 0 : 10;
        [0, 1].forEach(j => { const d = Math.abs(this.fx(bnd[j], w) - x) + rowHit; if (d < bd) { bd = d; best = { i, j }; } });
      });
      if (!best) this.a.bands.forEach((bnd, i) => { if (x > this.fx(bnd[0], w) && x < this.fx(bnd[1], w) && Math.abs(y - this.rowY(i)) < 18) best = { i, j: 2, x0: x, b0: [...bnd] }; });
      if (best) { this.drag = best; this.c.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    this.c.addEventListener('pointermove', e => {
      if (!this.drag) return; const [x, , w] = pos(e); const d = this.drag, b = this.a.bands[d.i];
      if (d.j === 2) { const r = this.xf(x, w) / this.xf(d.x0, w); const lo = Math.max(20, Math.min(d.b0[0] * r, 20000 * d.b0[0] / d.b0[1])); b[0] = lo; b[1] = lo * d.b0[1] / d.b0[0]; }
      else { const f = Math.max(20, Math.min(20000, this.xf(x, w))); if (d.j === 0) b[0] = Math.min(f, b[1] / 1.15); else b[1] = Math.max(f, b[0] * 1.15); }
      b[0] = Math.round(b[0]); b[1] = Math.round(b[1]); this.onChange?.();
    });
    const end = () => { this.drag = null; }; this.c.addEventListener('pointerup', end); this.c.addEventListener('pointercancel', end);
  }
  fx(f, w) { return Math.log(f / 20) / Math.log(1000) * w; }
  xf(x, w) { return 20 * Math.pow(1000, x / w); }
  rowY(i) { return 16 + i * 22; }
  draw() {
    const c = this.c, dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = '10px system-ui'; g.textBaseline = 'bottom';
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const x = this.fx(f, w); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.fillText(f >= 1000 ? f / 1000 + 'k' : f, x + 2, h - 2); }
    const s = this.a.spec;
    if (s && this.a.ctx) {
      g.beginPath(); const ny = this.a.ctx.sampleRate / 2;
      for (let x = 0; x <= w; x += 2) { const f = this.xf(x, w); const i = Math.min(s.length - 1, Math.round(f / ny * s.length)); const db = isFinite(s[i]) ? s[i] : -120; const y = h - Math.max(0, Math.min(1, (db + 100) / 80)) * (h - 14); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; g.stroke();
    }
    this.a.bands.forEach(([lo, hi], i) => {
      const x0 = this.fx(lo, w), x1 = this.fx(hi, w), col = BAND_COLORS[i], y = this.rowY(i);
      g.globalAlpha = 0.12 + 0.35 * this.a.levels[i]; g.fillStyle = col; g.fillRect(x0, 0, x1 - x0, h); g.globalAlpha = 1;
      g.fillStyle = col; g.fillRect(x0, y - 3, x1 - x0, 6);
      g.fillRect(x0 - 2, y - 9, 4, 18); g.fillRect(x1 - 2, y - 9, 4, 18);
      g.font = '600 11px system-ui'; g.textBaseline = 'middle';
      const txt = `${Math.round(lo)}–${hi >= 1000 ? (hi / 1000).toFixed(1) + 'k' : Math.round(hi)} Hz`;
      const tw = g.measureText(txt).width; g.fillText(txt, Math.min(Math.max(x0, 2), w - tw - 2), y + 12 > h - 14 ? y - 12 : y + 12);
    });
  }
}
