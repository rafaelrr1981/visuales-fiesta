// VISUALES 2 · GRÁFICOS DE LOS JUEGOS
// Todo lo que comparten los juegos de la pista: tipografía de manga (Bangers, SIL OFL), texto con contorno, degradado y sombra,
// bocadillos de estrella, líneas de acción, partículas (chispas que brillan, confeti que gira en 3D, esquirlas, ondas,
// destellos), coronas de metal con piedras y las coronas especiales de cada premio, cartas coleccionables para el podio y el
// Salón de la fama, marco de escarcha y curvas de animación.
export const FONT = '"Bangers", "Arial Black", Impact, sans-serif';
let fontP = null;
export function loadFonts() {
  if (fontP) return fontP;
  try { const f = new FontFace('Bangers', `url(${new URL('lib/fonts/bangers.woff2', location.href).href})`); document.fonts.add(f); fontP = f.load().catch(e => console.warn('Fuente manga', e)); }
  catch (e) { fontP = Promise.resolve(); }
  return fontP;
}
export const MANGA = (px, k) => `${Math.round(px * k)}px ${FONT}`;
export const PIX = (px, k) => `${Math.round(px * k)}px "Press Start 2P", monospace`;
export const fmt = n => Math.round(n).toLocaleString('es-ES');
export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const ease = {
  outCubic: t => 1 - Math.pow(1 - clamp01(t), 3),
  inCubic: t => Math.pow(clamp01(t), 3),
  outBack: t => { t = clamp01(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  outElastic: t => { t = clamp01(t); return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
  inOut: t => { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
};
const hex = h => { const n = parseInt((h || '#ffffff').slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
export const shade = (h, f) => { const [r, g, b] = hex(h), m = v => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)); return `rgb(${m(r)},${m(g)},${m(b)})`; };

// ---------- texto ----------
export function outlined(x, txt, X, Y, fill, stroke = '#000', lw = 6) { x.lineJoin = 'round'; x.miterLimit = 2; x.lineWidth = lw; x.strokeStyle = stroke; x.strokeText(txt, X, Y); x.fillStyle = fill; x.fillText(txt, X, Y); }
// texto de manga: sombra desplazada, contorno grueso, relleno con degradado y un filo de luz; inclinado para dar velocidad
export function mangaText(x, txt, X, Y, px, k, o = {}) {
  const sz = px * k, lw = (o.lw ?? Math.max(4, px * 0.16)) * k, c1 = o.fill || '#fff', c2 = o.fill2 || shade(c1, -0.28);
  x.save(); x.translate(X, Y); if (o.rot) x.rotate(o.rot); x.transform(1, 0, o.skew ?? -0.12, 1, 0, 0); if (o.scale) x.scale(o.scale, o.scale);
  x.font = MANGA(px, k); x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.miterLimit = 2;
  if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = sz * 0.5; }
  if (o.shadow !== false) { x.fillStyle = o.shadowCol || '#000'; x.strokeStyle = o.shadowCol || '#000'; x.lineWidth = lw; x.strokeText(txt, sz * 0.06, sz * 0.08); x.fillText(txt, sz * 0.06, sz * 0.08); }
  x.shadowBlur = 0;
  if (o.halo) { x.strokeStyle = o.halo; x.lineWidth = lw * 1.9; x.strokeText(txt, 0, 0); }
  x.strokeStyle = o.stroke || '#000'; x.lineWidth = lw; x.strokeText(txt, 0, 0);
  const g = x.createLinearGradient(0, -sz * 0.45, 0, sz * 0.45); g.addColorStop(0, shade(c1, 0.35)); g.addColorStop(0.45, c1); g.addColorStop(1, c2);
  x.fillStyle = g; x.fillText(txt, 0, 0);
  x.globalAlpha = 0.55; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = Math.max(1, sz * 0.025); x.save(); x.beginPath(); x.rect(-4000, -sz, 8000, sz * 0.62); x.clip(); x.strokeText(txt, 0, -sz * 0.03); x.restore();
  x.restore();
}
// bocadillo de estrella (manga)
export function burst(x, X, Y, R, n, fill, stroke, rot = 0, lw = 3, flat = 0.72) {
  x.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = rot + i / (n * 2) * Math.PI * 2, r = i % 2 ? R * 0.68 : R * (0.95 + ((i * 7) % 5) * 0.03); const px = X + Math.cos(a) * r, py = Y + Math.sin(a) * r * flat; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = lw; x.strokeStyle = stroke; x.lineJoin = 'miter'; x.stroke();
}
// líneas de acción hacia un punto
export function focusLines(x, W, H, C, inten, dark) {
  const R = Math.hypot(W, H) * 0.75, n = 80; x.save(); x.fillStyle = dark ? `rgba(255,255,255,${0.32 * inten})` : `rgba(0,0,0,${0.5 * inten})`; x.beginPath();
  for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.8) / n * Math.PI * 2, w = rnd(0.003, 0.014), ri = R * rnd(0.34, 0.6) * (1.15 - inten * 0.35);
    x.moveTo(C[0] + Math.cos(a) * ri, C[1] + Math.sin(a) * ri); x.lineTo(C[0] + Math.cos(a - w) * R, C[1] + Math.sin(a - w) * R); x.lineTo(C[0] + Math.cos(a + w) * R, C[1] + Math.sin(a + w) * R); x.closePath(); }
  x.fill(); x.restore();
}
// estrella de cuatro puntas (destello)
export function twinkle(x, X, Y, r, col = '#fff', a = 1) { x.save(); x.globalAlpha *= a; x.fillStyle = col; x.beginPath(); x.moveTo(X, Y - r); x.quadraticCurveTo(X, Y, X + r, Y); x.quadraticCurveTo(X, Y, X, Y + r); x.quadraticCurveTo(X, Y, X - r, Y); x.quadraticCurveTo(X, Y, X, Y - r); x.fill(); x.restore(); }

// ---------- partículas ----------
const glowCache = new Map();
export function glowSprite(col) {
  let c = glowCache.get(col); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, rgba(col, 0.95)); gr.addColorStop(0.5, rgba(col, 0.28)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glowCache.set(col, c); return c;
}
const CONF = ['#ffe600', '#ff3df0', '#00f0ff', '#39ff14', '#ff7a00', '#ffffff', '#9d6bff', '#ff2d55'];
export class Particles {
  constructor() { this.a = []; }
  add(p) { if (this.a.length > 1600) this.a.shift(); p.age = 0; this.a.push(p); return p; }
  // chispas que salen en abanico
  sparks(X, Y, col, n, k, spd = 1, up = 0) { for (let i = 0; i < n; i++) { const an = rnd(0, Math.PI * 2), v = rnd(120, 520) * k * spd; this.add({ t: 'g', x: X, y: Y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - up * k, g: 380 * k, dr: 1.6, life: rnd(0.45, 1.1), s: rnd(10, 26) * k, col }); } }
  // fuente de chispas hacia arriba (puntos ganados)
  fountain(X, Y, col, n, k) { for (let i = 0; i < n; i++) this.add({ t: 'g', x: X + rnd(-10, 10) * k, y: Y, vx: rnd(-110, 110) * k, vy: rnd(-420, -200) * k, g: 520 * k, dr: 0.8, life: rnd(0.6, 1.1), s: rnd(8, 18) * k, col }); }
  stars(X, Y, n, k, R = 60, col = '#fff') { for (let i = 0; i < n; i++) { const an = rnd(0, 6.28), r = rnd(0.2, 1) * R * k; this.add({ t: 's', x: X + Math.cos(an) * r, y: Y + Math.sin(an) * r, vx: 0, vy: -rnd(10, 40) * k, g: 0, dr: 0, life: rnd(0.5, 1.2), s: rnd(6, 16) * k, col }); } }
  ring(X, Y, col, k, R = 160, w = 10) { this.add({ t: 'r', x: X, y: Y, vx: 0, vy: 0, g: 0, dr: 0, life: 0.55, s: R * k, w: w * k, col }); }
  confetti(W, H, n, k, fromY = -0.15) { for (let i = 0; i < n; i++) this.add({ t: 'c', x: rnd(0, W), y: rnd(fromY - 0.5, fromY) * H, vx: rnd(-40, 40) * k, vy: rnd(140, 300) * k, g: 30 * k, dr: 0.3, life: 9, s: rnd(7, 13) * k, col: CONF[i % CONF.length], rot: rnd(0, 6.28), vr: rnd(-6, 6), fl: rnd(0, 6.28), vf: rnd(4, 12), sw: rnd(0, 6.28) }); }
  confettiBurst(X, Y, n, k) { for (let i = 0; i < n; i++) { const an = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(300, 900) * k; this.add({ t: 'c', x: X, y: Y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, g: 700 * k, dr: 1.4, life: rnd(1.6, 3), s: rnd(6, 12) * k, col: CONF[i % CONF.length], rot: rnd(0, 6.28), vr: rnd(-8, 8), fl: rnd(0, 6.28), vf: rnd(5, 14), sw: rnd(0, 6.28) }); } }
  // esquirlas de hielo o cristal
  shards(X, Y, col, n, k, spd = 1) { for (let i = 0; i < n; i++) { const an = rnd(0, 6.28), v = rnd(150, 600) * k * spd, s = rnd(6, 22) * k; this.add({ t: 'h', x: X + rnd(-20, 20) * k, y: Y + rnd(-20, 20) * k, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 200 * k, g: 900 * k, dr: 0.6, life: rnd(0.7, 1.3), s, col, rot: rnd(0, 6.28), vr: rnd(-10, 10), pts: [rnd(0.6, 1), rnd(0.2, 0.6), rnd(0.6, 1)] }); } }
  // copos / polvo de escarcha flotando
  snow(W, H, n, k) { for (let i = 0; i < n; i++) this.add({ t: 'g', x: rnd(0, W), y: rnd(-0.1, 1) * H, vx: rnd(-20, 20) * k, vy: rnd(20, 70) * k, g: 0, dr: 0, life: rnd(1.5, 3), s: rnd(4, 10) * k, col: '#bfefff' }); }
  update(dt) {
    for (const p of this.a) { p.age += dt; p.vy += p.g * dt; const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; if (p.vf) { p.fl += p.vf * dt; p.sw += dt * 2; p.x += Math.sin(p.sw) * 30 * dt; } }
    this.a = this.a.filter(p => p.age < p.life);
  }
  draw(x) {
    if (!this.a.length) return; x.save();
    for (const p of this.a) { const f = p.age / p.life, al = f > 0.7 ? (1 - f) / 0.3 : 1;
      if (p.t === 'g') { x.globalCompositeOperation = 'lighter'; x.globalAlpha = al; const s = p.s * (1 - f * 0.5); x.drawImage(glowSprite(p.col), p.x - s, p.y - s, s * 2, s * 2); }
      else if (p.t === 's') { x.globalCompositeOperation = 'lighter'; const tw = Math.sin(f * Math.PI); twinkle(x, p.x, p.y, p.s * tw, p.col, tw); }
      else if (p.t === 'r') { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - f; x.strokeStyle = p.col; x.lineWidth = p.w * (1 - f); x.beginPath(); x.arc(p.x, p.y, p.s * ease.outCubic(f), 0, Math.PI * 2); x.stroke(); }
      else if (p.t === 'c') { x.globalCompositeOperation = 'source-over'; x.globalAlpha = Math.min(1, (p.life - p.age) / 0.6); const fl = Math.cos(p.fl);
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(1, fl); x.fillStyle = fl > 0 ? p.col : shade(p.col, -0.45); x.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6); x.restore(); }
      else if (p.t === 'h') { x.globalCompositeOperation = 'source-over'; x.globalAlpha = al; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); const s = p.s;
        x.beginPath(); x.moveTo(0, -s * p.pts[0]); x.lineTo(s * p.pts[1], s * 0.3); x.lineTo(-s * p.pts[2] * 0.5, s * 0.5); x.closePath();
        const g = x.createLinearGradient(-s, -s, s, s); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, p.col); g.addColorStop(1, shade(p.col, -0.3)); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1; x.stroke(); x.restore(); } }
    x.restore();
  }
}

// ---------- coronas ----------
// metal: [brillo, base, sombra]; las coronas de premio cambian el metal y llevan su emblema
const METAL = { oro: ['#fff6b8', '#ffc928', '#a86e00'], plata: ['#ffffff', '#c9d2dc', '#5f6a78'], bronce: ['#ffe0bd', '#d08a45', '#6e3a10'], rayo: ['#eafcff', '#3fd0ff', '#0a4f9e'],
  fuego: ['#fff1a8', '#ff7a00', '#a31000'], arcoiris: null, alas: ['#fff6b8', '#ffc928', '#a86e00'], notas: ['#f3e3ff', '#b46bff', '#4b168c'], cohete: ['#ffffff', '#d9dee6', '#5b6573'],
  estrella: ['#fff6b8', '#ffd21f', '#b07000'], piedra: ['#d9d6cf', '#8f8a80', '#45413a'], diamante: ['#f2fdff', '#8eeaff', '#2a8fb5'], hielo: ['#ffffff', '#bdf2ff', '#4aa7d1'] };
export const CROWN_KINDS = Object.keys(METAL);
export function drawCrown(x, X, Y, r, ang, kind = 'oro', k = 1, t = 0) {
  const m = METAL[kind] || METAL.oro, w = r * 1.6, h = r * 1.0; x.save(); x.translate(X, Y); x.rotate(ang);
  if (kind === 'alas') for (const s of [-1, 1]) { x.save(); x.scale(s, 1); const fl = Math.sin(t * 6) * 0.12; x.rotate(-fl); x.fillStyle = '#ffffff'; x.strokeStyle = '#7a8aa0'; x.lineWidth = Math.max(1, r * 0.04);
    for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(w * 0.55 + i * r * 0.16, -h * 0.35 - i * r * 0.12, r * (0.42 - i * 0.06), r * 0.13, -0.5 - i * 0.12, 0, Math.PI * 2); x.fill(); x.stroke(); } x.restore(); }
  if (kind === 'fuego') { x.save(); x.globalCompositeOperation = 'lighter'; for (const sx of [-0.17, 0, 0.17]) { const fh = r * (0.55 + 0.18 * Math.sin(t * 13 + sx * 40)); const g = x.createRadialGradient(sx * w, -h, 0, sx * w, -h, fh); g.addColorStop(0, 'rgba(255,240,160,0.95)'); g.addColorStop(0.4, 'rgba(255,120,0,0.7)'); g.addColorStop(1, 'rgba(255,40,0,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(sx * w, -h - fh * 0.35, fh * 0.45, fh, 0, 0, Math.PI * 2); x.fill(); } x.restore(); }
  // silueta
  const path = () => { x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(-w / 2, -h * 0.55); x.lineTo(-w * 0.31, -h * 0.28); x.lineTo(-w * 0.18, -h); x.lineTo(-w * 0.05, -h * 0.4); x.lineTo(0, -h * 1.12); x.lineTo(w * 0.05, -h * 0.4); x.lineTo(w * 0.18, -h); x.lineTo(w * 0.31, -h * 0.28); x.lineTo(w / 2, -h * 0.55); x.lineTo(w / 2, 0); x.closePath(); };
  let g = x.createLinearGradient(-w / 2, 0, w / 2, 0);
  if (kind === 'arcoiris') { ['#ff2d55', '#ff9500', '#ffe600', '#39ff14', '#00d5ff', '#7a5cff', '#ff3df0'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); }
  else { g.addColorStop(0, m[2]); g.addColorStop(0.22, m[0]); g.addColorStop(0.45, m[1]); g.addColorStop(0.75, m[2]); g.addColorStop(0.9, m[1]); g.addColorStop(1, m[2]); }
  path(); x.fillStyle = g; x.fill();
  const v = x.createLinearGradient(0, -h * 1.1, 0, 0); v.addColorStop(0, 'rgba(255,255,255,0.35)'); v.addColorStop(0.5, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,0,0,0.28)'); path(); x.fillStyle = v; x.fill();
  if (kind === 'piedra') { x.strokeStyle = 'rgba(30,28,25,0.6)'; x.lineWidth = Math.max(1, r * 0.03); x.beginPath(); x.moveTo(-w * 0.2, -h * 0.1); x.lineTo(-w * 0.1, -h * 0.4); x.lineTo(-w * 0.15, -h * 0.6); x.moveTo(w * 0.25, -h * 0.05); x.lineTo(w * 0.18, -h * 0.35); x.stroke(); }
  path(); x.strokeStyle = 'rgba(40,20,0,0.85)'; x.lineWidth = Math.max(1.5, r * 0.06); x.lineJoin = 'round'; x.stroke();
  // banda con piedras
  const bg = x.createLinearGradient(0, -h * 0.22, 0, 0); bg.addColorStop(0, kind === 'arcoiris' ? '#ffffff' : m[0]); bg.addColorStop(0.5, kind === 'arcoiris' ? '#c9c9ff' : m[1]); bg.addColorStop(1, kind === 'arcoiris' ? '#7a5cff' : m[2]);
  x.fillStyle = bg; x.fillRect(-w / 2, -h * 0.22, w, h * 0.22); x.strokeRect(-w / 2, -h * 0.22, w, h * 0.22);
  const gem = (gx, gy, gr, col) => { const gg = x.createRadialGradient(gx - gr * 0.3, gy - gr * 0.3, gr * 0.1, gx, gy, gr); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.35, col); gg.addColorStop(1, shade(col, -0.5)); x.fillStyle = gg; x.beginPath(); x.arc(gx, gy, gr, 0, Math.PI * 2); x.fill(); x.lineWidth = Math.max(1, r * 0.03); x.stroke(); };
  gem(-w * 0.32, -h * 0.11, r * 0.075, '#ff2d55'); gem(w * 0.32, -h * 0.11, r * 0.075, '#39ff14');
  // emblema central
  x.save(); x.translate(0, -h * 0.11);
  if (kind === 'rayo') { x.fillStyle = '#ffe600'; x.strokeStyle = '#3a2a00'; x.lineWidth = Math.max(1, r * 0.03); x.beginPath(); x.moveTo(r * 0.05, -r * 0.2); x.lineTo(-r * 0.09, r * 0.02); x.lineTo(0, r * 0.02); x.lineTo(-r * 0.05, r * 0.2); x.lineTo(r * 0.1, -r * 0.03); x.lineTo(0, -r * 0.03); x.closePath(); x.fill(); x.stroke(); }
  else if (kind === 'estrella' || kind === 'cohete') { x.fillStyle = kind === 'estrella' ? '#fff' : '#ff2d55'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.07 : r * 0.17; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke(); }
  else if (kind === 'notas') { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-r * 0.05, r * 0.07, r * 0.07, r * 0.05, -0.4, 0, 6.28); x.fill(); x.fillRect(r * 0.005, -r * 0.18, r * 0.03, r * 0.25); }
  else { const dc = kind === 'diamante' || kind === 'hielo' ? '#bff6ff' : '#00b3ff'; x.fillStyle = dc; x.beginPath(); x.moveTo(0, -r * 0.15); x.lineTo(r * 0.12, 0); x.lineTo(0, r * 0.15); x.lineTo(-r * 0.12, 0); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.moveTo(0, -r * 0.15); x.lineTo(r * 0.12, 0); x.lineTo(0, 0); x.closePath(); x.fill(); }
  x.restore();
  // perlas en las puntas
  for (const [px, py] of [[-w * 0.18, -h], [0, -h * 1.12], [w * 0.18, -h]]) { const pg = x.createRadialGradient(px - r * 0.03, py - r * 0.03, 0, px, py, r * 0.085); pg.addColorStop(0, '#fff'); pg.addColorStop(1, kind === 'rayo' ? '#7fe4ff' : '#e6d9c3'); x.fillStyle = pg; x.beginPath(); x.arc(px, py, r * 0.085, 0, Math.PI * 2); x.fill(); x.lineWidth = Math.max(1, r * 0.03); x.stroke(); }
  // brillo especular y destello
  x.globalAlpha = 0.7; x.strokeStyle = '#fff'; x.lineWidth = Math.max(1, r * 0.045); x.beginPath(); x.moveTo(-w * 0.42, -h * 0.47); x.lineTo(-w * 0.32, -h * 0.33); x.stroke(); x.globalAlpha = 1;
  twinkle(x, w * 0.36, -h * 0.72, r * (0.12 + 0.12 * (0.5 + 0.5 * Math.sin(t * 5))), '#fff', 0.9);
  if (kind === 'rayo') { x.strokeStyle = '#bff6ff'; x.lineWidth = Math.max(1, r * 0.03); x.globalCompositeOperation = 'lighter'; for (let j = 0; j < 2; j++) { const a0 = t * 7 + j * 3.1; x.beginPath(); let px = Math.cos(a0) * w * 0.6, py = -h * 0.5 + Math.sin(a0) * h * 0.6; x.moveTo(px, py); for (let i = 0; i < 4; i++) { px += rnd(-1, 1) * r * 0.2; py += rnd(-1, 1) * r * 0.2; x.lineTo(px, py); } x.stroke(); } }
  if (kind === 'notas') { x.fillStyle = '#e8c8ff'; for (let j = 0; j < 2; j++) { const a = t * 1.5 + j * 3.14, nx = Math.cos(a) * w * 0.7, ny = -h * 0.8 + Math.sin(a * 1.3) * h * 0.3; x.beginPath(); x.ellipse(nx, ny, r * 0.08, r * 0.06, -0.4, 0, 6.28); x.fill(); x.fillRect(nx + r * 0.05, ny - r * 0.25, r * 0.03, r * 0.25); } }
  x.restore();
}

// ---------- carta coleccionable (podio, premios y Salón de la fama) ----------
const CARD_FRAME = { oro: ['#fff6b8', '#ffc928', '#a86e00'], plata: ['#ffffff', '#c9d2dc', '#5f6a78'], bronce: ['#ffe0bd', '#d08a45', '#6e3a10'], premio: ['#ffd1f5', '#ff3df0', '#6b0f5c'], fama: ['#e0fbff', '#00c8ff', '#004a73'] };
export function drawCard(x, cx, cy, w, h, o = {}) {
  const fr = CARD_FRAME[o.frame || 'oro'] || CARD_FRAME.oro, k = o.k || 1, t = o.t || 0, rr = w * 0.07, b = w * 0.045;
  x.save(); x.translate(cx, cy); if (o.rot) x.rotate(o.rot); if (o.scale) x.scale(o.scale, o.scale);
  x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 18 * k; x.shadowOffsetY = 8 * k;
  const g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, fr[0]); g.addColorStop(0.3, fr[1]); g.addColorStop(0.55, fr[0]); g.addColorStop(0.8, fr[1]); g.addColorStop(1, fr[2]);
  x.fillStyle = g; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, rr); x.fill(); x.shadowColor = 'transparent';
  x.lineWidth = Math.max(2, 3 * k); x.strokeStyle = fr[2]; x.stroke();
  // foto
  const pw = w - b * 2, ph = h * 0.66, px = -pw / 2, py = -h / 2 + b;
  x.save(); x.beginPath(); x.roundRect(px, py, pw, ph, rr * 0.6); x.clip();
  if (o.photo) { const iw = o.photo.width, ih = o.photo.height, s = Math.max(pw / iw, ph / ih); x.drawImage(o.photo, px + (pw - iw * s) / 2, py + (ph - ih * s) / 2, iw * s, ih * s); }
  else { const bg = x.createLinearGradient(0, py, 0, py + ph); bg.addColorStop(0, shade(o.col || '#ff3df0', -0.2)); bg.addColorStop(1, '#120020'); x.fillStyle = bg; x.fillRect(px, py, pw, ph);
    x.fillStyle = o.col || '#ff3df0'; x.beginPath(); x.arc(0, py + ph * 0.42, pw * 0.2, 0, 6.28); x.fill(); x.beginPath(); x.ellipse(0, py + ph * 0.95, pw * 0.36, ph * 0.3, 0, Math.PI, 0); x.fill(); }
  // brillo holográfico que recorre la carta
  const hp = ((t * 0.35) % 1.6) - 0.3, hg = x.createLinearGradient(px + pw * hp - pw * 0.5, py, px + pw * hp + pw * 0.5, py + ph);
  hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.4, 'rgba(120,255,255,0.0)'); hg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); hg.addColorStop(0.6, 'rgba(255,120,255,0.0)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
  x.globalCompositeOperation = 'lighter'; x.fillStyle = hg; x.fillRect(px, py, pw, ph); x.globalCompositeOperation = 'source-over';
  x.restore();
  x.lineWidth = Math.max(2, 4 * k); x.strokeStyle = o.col || '#fff'; x.beginPath(); x.roundRect(px, py, pw, ph, rr * 0.6); x.stroke();
  // placa con el título y la cifra
  const ty = py + ph + (h / 2 - b - (py + ph)) * 0.5 + b * 0.2, fs = Math.min(w * 0.13, 40 * k) / k;
  if (o.title) mangaText(x, o.title, 0, ty - fs * k * 0.28, fs, k, { fill: '#fff', fill2: '#ffe9a8', lw: fs * 0.14, skew: -0.08, shadow: false });
  if (o.value) mangaText(x, o.value, 0, ty + fs * k * 0.62, fs * 0.72, k, { fill: o.col || '#ffe600', lw: fs * 0.12, skew: -0.08, shadow: false });
  if (o.badge) { x.save(); x.translate(w * 0.36, -h / 2 + b + rr * 0.4); x.rotate(0.2); burst(x, 0, 0, w * 0.13, 10, o.col || '#ffe600', '#000', t, Math.max(1.5, 2 * k), 1);
    x.font = MANGA(Math.min(w * 0.11, 30 * k) / k, k); x.textAlign = 'center'; x.textBaseline = 'middle'; outlined(x, o.badge, 0, 1, '#000', '#fff', Math.max(2, 3 * k)); x.restore(); }
  if (o.crown) drawCrown(x, 0, -h / 2 + b * 0.4, w * 0.16, -0.08, o.crown, k, t);
  x.restore();
}

// ---------- escarcha alrededor de la imagen (Congelados) ----------
let iceC = null, iceKey = '';
export function iceFrame(W, H, k) {
  const key = W + 'x' + H; if (iceC && iceKey === key) return iceC; iceKey = key; iceC = document.createElement('canvas'); iceC.width = W; iceC.height = H; const x = iceC.getContext('2d');
  const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.58); vg.addColorStop(0, 'rgba(120,210,255,0)'); vg.addColorStop(1, 'rgba(190,240,255,0.75)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  let seed = 7; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const branch = (X, Y, a, L, wd, d) => { if (d > 5 || L < 4 * k) return; const X2 = X + Math.cos(a) * L, Y2 = Y + Math.sin(a) * L; x.lineWidth = wd; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke();
    for (let i = 0; i < 2; i++) { const f = 0.3 + rr() * 0.6; branch(X + Math.cos(a) * L * f, Y + Math.sin(a) * L * f, a + (rr() < 0.5 ? -1 : 1) * (0.5 + rr() * 0.6), L * (0.35 + rr() * 0.3), wd * 0.6, d + 1); }
    branch(X2, Y2, a + (rr() - 0.5) * 0.5, L * 0.7, wd * 0.75, d + 1); };
  x.strokeStyle = 'rgba(235,252,255,0.75)'; x.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const side = i % 4, u = rr(); let X, Y, a; if (side === 0) { X = u * W; Y = 0; a = Math.PI / 2; } else if (side === 1) { X = u * W; Y = H; a = -Math.PI / 2; } else if (side === 2) { X = 0; Y = u * H; a = 0; } else { X = W; Y = u * H; a = Math.PI; }
    branch(X, Y, a + (rr() - 0.5) * 1.2, (30 + rr() * 90) * k, (1.5 + rr() * 2) * k, 0); }
  return iceC;
}
