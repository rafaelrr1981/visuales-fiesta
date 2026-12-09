// VISUALES 2 · REPETICIÓN INSTANTÁNEA
// Durante la ronda se graban los últimos ~2 s de imagen (ya con esqueletos y efectos, sin los marcadores) a 22 fotogramas por
// segundo y en pequeño. Cuando pasa algo grande (un salto, un perfecto, una eliminación…) y es lo mejor de la ronda hasta
// ahora, se guarda ese trozo con lo que pasa 0,6 s después. Al acabar la ronda se repite a cámara lenta, con zoom al
// protagonista, bandas de cine, grano y el rótulo de lo que hizo.
import { mangaText, PIX, outlined, ease, rgba } from './fx2d.js';

export class Replay {
  constructor() { this.N = 46; this.fps = 22; this.w = 448; this.ring = []; this.head = 0; this.acc = 0; this.best = -1; this.hl = null; this.pending = null; this.buf = []; this.scan = null; }
  reset() { for (const f of this.ring) if (f) f.used = false; this.best = -1; this.hl = null; this.pending = null; this.acc = 0; }
  capture(cv, boxes, dt) {
    this.acc += dt; if (this.acc < 1 / this.fps) return; this.acc = 0;
    const w = this.w, h = Math.max(2, Math.round(w * cv.height / cv.width)); let f = this.ring[this.head];
    if (!f || f.c.width !== w || f.c.height !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; f = this.ring[this.head] = { c, x: c.getContext('2d') }; }
    f.x.drawImage(cv, 0, 0, w, h); f.boxes = boxes; f.sx = w / cv.width; f.used = true; this.head = (this.head + 1) % this.N;
    if (this.pending && --this.pending.after <= 0) this.commit();
  }
  moment(score, id, text, col) { if (score <= this.best) return; this.best = score; this.pending = { id, text, col, after: Math.round(this.fps * 0.6) }; }
  commit() {
    const fr = []; for (let i = 0; i < this.N; i++) { const f = this.ring[(this.head + i) % this.N]; if (f && f.used) fr.push(f); }
    const out = fr.map((f, i) => { let c = this.buf[i]; if (!c || c.width !== f.c.width || c.height !== f.c.height) { c = this.buf[i] = document.createElement('canvas'); c.width = f.c.width; c.height = f.c.height; }
      c.getContext('2d').drawImage(f.c, 0, 0); const b = f.boxes && f.boxes[this.pending.id]; return { c, box: b ? b.map(v => v * f.sx) : null }; });
    this.hl = { frames: out, text: this.pending.text, col: this.pending.col, id: this.pending.id }; this.pending = null;
  }
  has() { if (this.pending) this.commit(); return !!(this.hl && this.hl.frames.length > 10); }
  draw(x, W, H, k, t, u, dur) {
    const hl = this.hl, n = hl.frames.length, speed = 0.42, fi = Math.min(n - 1, Math.floor(u * this.fps * speed)), f = hl.frames[fi], c = f.c;
    // centro del zoom: la caja del protagonista, suavizada entre fotogramas
    let bx = null; for (let j = Math.max(0, fi - 4); j <= Math.min(n - 1, fi + 4); j++) { const b = hl.frames[j].box; if (b) { const m = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; bx = bx ? [bx[0] * 0.5 + m[0] * 0.5, bx[1] * 0.5 + m[1] * 0.5] : m; } }
    const z = 1 + 0.55 * ease.inOut(Math.min(1, u / 1.2)), sw = c.width / z, sh = c.height / z, cx = bx ? bx[0] : c.width / 2, cy = bx ? bx[1] : c.height / 2;
    const sx = Math.max(0, Math.min(c.width - sw, cx - sw / 2)), sy = Math.max(0, Math.min(c.height - sh, cy - sh / 2));
    x.save(); x.imageSmoothingQuality = 'high'; x.filter = 'contrast(1.12) saturate(1.15)'; x.drawImage(c, sx, sy, sw, sh, 0, 0, W, H); x.filter = 'none';
    // viñeta, líneas de barrido y grano
    const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    if (!this.scan) { const s = document.createElement('canvas'); s.width = 4; s.height = 4; const g = s.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, 4, 1); this.scan = x.createPattern(s, 'repeat'); }
    x.fillStyle = this.scan; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 260; i++) x.fillRect(Math.random() * W, Math.random() * H, 2 * k, 2 * k);
    // bandas de cine
    const bh = H * 0.1 * ease.outCubic(Math.min(1, u / 0.3)); x.fillStyle = '#000'; x.fillRect(0, 0, W, bh); x.fillRect(0, H - bh, W, bh);
    x.font = PIX(14, k); x.textAlign = 'left'; x.textBaseline = 'middle'; if (Math.floor(t * 2.5) % 2) { x.fillStyle = '#ff2d55'; x.beginPath(); x.arc(30 * k, bh / 2, 8 * k, 0, 6.28); x.fill(); }
    outlined(x, 'REPETICIÓN', 46 * k, bh / 2, '#fff', '#000', 3 * k); x.textAlign = 'right'; outlined(x, '×0,4', W - 24 * k, bh / 2, '#ffe600', '#000', 3 * k);
    if (u > 0.4) mangaText(x, hl.text, W / 2, H - bh - 46 * k, 46, k, { fill: hl.col || '#ffe600', scale: ease.outBack(Math.min(1, (u - 0.4) / 0.35)), rot: -0.04 });
    const fade = Math.min(1, u / 0.15, (dur - u) / 0.25); if (fade < 1) { x.fillStyle = `rgba(255,255,255,${(1 - fade) * 0.8})`; x.fillRect(0, 0, W, H); }
    x.restore();
  }
}
