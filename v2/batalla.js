// VISUALES 2 · BATALLA DE BAILE
// Juego para la pista sobre los Esqueletos: cada persona que sale en cámara es un jugador (J1, J2…, con su color). Mientras
// dura la ronda suma puntos por bailar: energía (velocidad de manos, pies, codos, rodillas y cabeza respecto a su tamaño, así
// cuenta igual quien está cerca que lejos), combos por no parar, y premios por saltos, giros, bajar al suelo, brazos arriba,
// manos abiertas y por clavar los golpes del bombo. Al líder le sale la corona de oro (plata y bronce para 2.º y 3.º) y al
// final, podio con la foto de cada ganador, confeti y premios. Todo con aire de videojuego manga: onomatopeyas en bocadillos
// de estrella, líneas de acción, temblor de pantalla.
import { drawCrown } from './skel.js';

const J = [0, 13, 14, 15, 16, 25, 26, 27, 28, 23, 24, 11, 12];
const WOW = ['¡SUGOI!', '¡BRUTAL!', '¡FUEGO!', '¡OOOH!', '¡DOKI!', '¡WOW!', '¡ÉPICO!', '¡MÁQUINA!'];
const MANGA = (px, k) => `italic 900 ${Math.round(px * k)}px "Arial Black", "Roboto", "Helvetica Neue", sans-serif`;
const PIX = (px, k) => `${Math.round(px * k)}px "Press Start 2P", monospace`;
const fmt = n => Math.round(n).toLocaleString('es-ES');
const rnd = (a, b) => a + Math.random() * (b - a);
function outlined(x, txt, X, Y, fill, stroke = '#000', lw = 6) { x.lineJoin = 'round'; x.miterLimit = 2; x.lineWidth = lw; x.strokeStyle = stroke; x.strokeText(txt, X, Y); x.fillStyle = fill; x.fillText(txt, X, Y); }
function burst(x, X, Y, R, n, fill, stroke, rot = 0, lw = 3) { x.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = rot + i / (n * 2) * Math.PI * 2, r = i % 2 ? R * 0.68 : R * (0.95 + ((i * 7) % 5) * 0.03); const px = X + Math.cos(a) * r, py = Y + Math.sin(a) * r * 0.72; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = lw; x.strokeStyle = stroke; x.lineJoin = 'miter'; x.stroke(); }

export class DanceBattle {
  constructor() { this.reset(); }
  reset() { this.phase = 'espera'; this.pt = 0; this.t = 0; this.round = 0; this.rid = 0; this.rec = new Map(); this.fx = []; this.conf = []; this.shake = 0; this.lines = 0; this.wait = 0; this.endT = -99; this.kickT = -9;
    this.result = []; this.awards = []; this.snaps = {}; this.wantSnap = false; this.champ = null; }
  start() { this.phase = 'cuenta'; this.pt = 0; this.round++; this.rid++; this.rec.clear(); this.fx = []; this.conf = []; this.snaps = {}; this.result = []; this.awards = []; }
  shakeXY(k) { return this.shake > 0 ? [rnd(-1, 1) * 9 * k * this.shake / 0.3, rnd(-1, 1) * 9 * k * this.shake / 0.3] : [0, 0]; }
  event(p, A, text, pts, big = false) { const g = p.g; if (this.phase === 'final') return; if (this.phase === 'ronda') { g.score += pts * g.combo; g.moves++; }
    this.fx.push({ x: A.top.x + rnd(-0.6, 0.6) * A.head.r, y: A.top.y - A.head.r * 2.2, text, col: p.col, t0: this.t, life: big ? 1.4 : 1.05, rot: rnd(-0.22, 0.22), big, pts: this.phase === 'ronda' ? pts * g.combo : 0 });
    if (big) { this.shake = Math.max(this.shake, 0.3); this.lines = Math.max(this.lines, 1); } if (this.fx.length > 24) this.fx.shift(); }
  update(ppl, As, dt, groove, P, k) {
    this.t += dt; this.pt += dt; this.shake = Math.max(0, this.shake - dt); this.lines = Math.max(0, this.lines - dt * 1.4);
    const sens = P.skSens ?? 1, dur = Math.max(10, P.skRound ?? 40), live = ppl.filter(p => !p.lost);
    if (groove.edge) this.kickT = this.t;
    for (const p of live) this.measure(p, As.get(p), dt, groove, sens);
    // fases: espera → cuenta atrás → ronda → resultados → espera
    if (this.phase === 'espera') { this.wait = live.length ? this.wait + dt : 0; if (P.skAuto !== false && this.wait > 3 && this.t - this.endT > 5) this.start(); }
    else if (this.phase === 'cuenta') { if (this.pt > 3.3) { this.phase = 'ronda'; this.pt = 0; this.lines = 1; this.shake = 0.25; } }
    else if (this.phase === 'ronda') {
      for (const p of live) { const g = p.g, r = this.rec.get(p.id) || { id: p.id, col: p.col, score: 0, maxE: 0, jump: 0, beats: 0, moves: 0 };
        r.score = g.score; r.maxE = Math.max(r.maxE, g.E); r.jump = Math.max(r.jump, g.jump); r.beats = g.beats; r.moves = g.moves; this.rec.set(p.id, r); }
      if (this.pt >= dur) { this.phase = 'final'; this.pt = 0; this.endT = this.t; this.shake = 0.35;
        this.result = [...this.rec.values()].filter(r => r.score > 0).sort((a, b) => b.score - a.score); this.champ = this.result[0] ? this.result[0].id : null; this.wantSnap = true;
        const best = (f, l) => { const r = [...this.rec.values()].sort((a, b) => f(b) - f(a))[0]; return r && f(r) > 0 ? [l, r] : null; };
        this.awards = [best(r => r.maxE, 'Más energía'), best(r => r.jump > 2.2 ? r.jump : 0, 'Mejor salto'), best(r => r.beats, 'Al ritmo'), best(r => r.moves, 'Más movimientos')].filter(Boolean);
        for (let i = 0; i < 140; i++) this.conf.push({ x: Math.random(), y: rnd(-0.6, 0), vx: rnd(-0.05, 0.05), vy: rnd(0.12, 0.3), r: rnd(0, 6.28), vr: rnd(-8, 8), c: ['#ffe600', '#ff3df0', '#00f0ff', '#39ff14', '#ff7a00', '#fff'][i % 6], s: rnd(0.6, 1.3) }); } }
    else if (this.phase === 'final') { if (this.pt > 10) { this.phase = 'espera'; this.pt = 0; this.wait = 0; } }
    // coronas: durante la ronda, los tres primeros de los que están; fuera de la ronda, el campeón de la última
    const run = this.phase === 'ronda' || this.phase === 'cuenta', order = run ? live.filter(p => p.g.score > 0).sort((a, b) => b.g.score - a.g.score) : [];
    for (const p of ppl) { p.rank = run ? order.indexOf(p) + 1 : (this.phase === 'final' ? this.result.findIndex(r => r.id === p.id) + 1 : p.id === this.champ ? 1 : 0); if (p.rank > 3) p.rank = 0; }
    for (const c of this.conf) { c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; c.vx += rnd(-0.1, 0.1) * dt; } this.conf = this.conf.filter(c => c.y < 1.1);
    this.fx = this.fx.filter(f => this.t - f.t0 < f.life);
  }
  measure(p, A, dt, groove, sens) {
    let g = p.g; if (!g || g.rid !== this.rid) g = p.g = { rid: this.rid, prev: null, acc: 0, e: 0, E: 0, score: g ? (this.rid === g.rid ? g.score : 0) : 0, combo: 1, comboT: 0, still: 0, cd: {}, hip: null, ref: 0, turned: -9, armsT: 0, accT: -9, hitK: -9, lastHit: -9, streak: 0, beats: 0, rhythm: -9, jump: 0, moves: 0, show: 0 };
    for (const key in g.cd) g.cd[key] -= dt;
    const c = p.c, S = A.scale; g.acc += dt;
    if (!g.prev) { g.prev = Float32Array.from(c); return; }
    let moved = false; for (let i = 0; i < 66; i++) if (Math.abs(c[i] - g.prev[i]) > 1e-3) { moved = true; break; }
    const run = this.phase === 'ronda';
    if (moved) {
      const T = Math.max(1 / 90, g.acc), sp = []; for (const j of J) if (p.vis[j] > 0.45) sp.push(Math.min(8, Math.hypot(c[j * 2] - g.prev[j * 2], c[j * 2 + 1] - g.prev[j * 2 + 1]) / S / T));
      sp.sort((a, b) => b - a); const top = sp.slice(0, 5); g.e = top.length ? top.reduce((a, b) => a + b, 0) / top.length : 0;
      // salto: la cadera sube deprisa
      const hy = (c[47] + c[49]) / 2, py = (g.prev[47] + g.prev[49]) / 2, vy = (hy - py) / S / T;
      if (-vy > g.jump * 0 + 2.4 && p.vis[23] > 0.5 && (g.cd.jump || 0) <= 0) { g.jump = Math.max(g.jump, -vy); g.cd.jump = 1.2; this.event(p, A, '¡SALTO!', 80, true); }
      if (-vy > g.jump) g.jump = Math.max(g.jump, Math.min(-vy, 6));
      // acento (golpe de movimiento) y ritmo con el bombo
      if (g.e > Math.max(1.3, g.E * 1.7) && this.t - g.accT > 0.2) { g.accT = this.t; if (this.t - this.kickT < 0.15 && g.hitK !== this.kickT) this.hit(p, A); }
      g.prev.set(c); g.acc = 0;
    }
    if (groove.edge && Math.abs(this.t - g.accT) < 0.15 && g.hitK !== this.kickT) this.hit(p, A);
    g.E += (Math.min(6, g.e * sens) - g.E) * Math.min(1, dt * 3.5);
    // brazos arriba
    if (p.vis[15] > 0.5 && p.vis[16] > 0.5 && c[31] < A.top.y && c[33] < A.top.y) { g.armsT += dt; if (g.armsT > 0.35 && g.E > 0.7 && (g.cd.arms || 0) <= 0) { g.cd.arms = 3.5; this.event(p, A, '¡ARRIBA!', 40); } } else g.armsT = 0;
    // giro: los hombros se ven estrechos (de lado o de espaldas) y vuelven
    const ratio = A.sw / Math.max(1, A.torso); g.ref = Math.max(g.ref * (1 - dt * 0.05), ratio);
    if (g.ref > 0.4 && ratio < g.ref * 0.38) g.turned = this.t; else if (this.t - g.turned < 1.6 && ratio > g.ref * 0.8 && (g.cd.spin || 0) <= 0) { g.cd.spin = 2.5; g.turned = -9; this.event(p, A, '¡GIRO!', 120, true); }
    // al suelo: la cadera baja mucho respecto a cuando está de pie
    const hy = (c[47] + c[49]) / 2; if (g.hip == null) g.hip = hy;
    if (hy > g.hip + A.torso * 0.5 && p.vis[23] > 0.5) { if ((g.cd.floor || 0) <= 0) { g.cd.floor = 3; this.event(p, A, '¡AL SUELO!', 90, true); } } else g.hip += (hy - g.hip) * Math.min(1, dt * 0.4);
    // manos abiertas con los dedos estirados (las dos)
    const open = h => { if (!h) return false; const n = h.c, base = Math.hypot(n[18] - n[0], n[19] - n[1]) || 1; let s = 0; for (const i of [4, 8, 12, 16, 20]) s += Math.hypot(n[i * 2] - n[0], n[i * 2 + 1] - n[1]); return s / 5 / base > 1.55; };
    if (open(p.hands.L) && open(p.hands.R) && g.E > 0.8 && (g.cd.hands || 0) <= 0) { g.cd.hands = 4; this.event(p, A, '¡MANOS!', 40); }
    // exclamación manga cuando la energía es muy alta
    if (g.e * sens > 4.6 && (g.cd.wow || 0) <= 0) { g.cd.wow = 2.2; this.event(p, A, WOW[(Math.random() * WOW.length) | 0], 50, true); }
    // combo por no parar y puntos por segundo
    if (g.E > 1) { g.comboT += dt; g.still = 0; } else if (g.E < 0.45) { g.still += dt; if (g.still > 1.3) { g.comboT = 0; g.combo = 1; } }
    const cb = Math.min(5, 1 + Math.floor(g.comboT / 4)); if (cb > g.combo) { g.combo = cb; if (run) this.event(p, A, 'COMBO ×' + cb, 0); } g.combo = cb;
    if (run) g.score += 14 * Math.pow(Math.max(0, g.E - 0.45), 1.15) * g.combo * (this.t < g.rhythm ? 1.5 : 1) * dt;
    g.show += (g.score - g.show) * Math.min(1, dt * 8);
  }
  hit(p, A) { const g = p.g; g.hitK = this.kickT; g.beats++; g.streak = this.t - g.lastHit < 2.6 ? g.streak + 1 : 1; g.lastHit = this.t;
    if (g.streak >= 4 && (g.cd.beat || 0) <= 0) { g.cd.beat = 4; g.rhythm = this.t + 3; this.event(p, A, '¡AL RITMO!', 60, true); } }
  // ---------- dibujo ----------
  draw(x, ppl, As, W, H, k, t, P, cv) {
    const live = ppl.filter(p => !p.lost), fxs = P.skFx ?? 1, darkBg = Math.round(P.skBg ?? 1) === 2;
    if (this.wantSnap) this.snap(cv, live, As, k);
    // líneas de acción (manga) hacia el líder cuando hay mucha energía
    let lead = live.filter(p => p.rank === 1)[0], meanE = live.length ? live.reduce((a, p) => a + (p.g ? p.g.E : 0), 0) / live.length : 0;
    const inten = Math.min(1, Math.max(this.lines, (meanE - 1.6) / 2.4)) * fxs * (this.phase === 'ronda' ? 1 : 0.4);
    if (inten > 0.03) this.focusLines(x, W, H, lead ? As.get(lead).sh : [W / 2, H / 2], inten, darkBg);
    // coronas y marcadores de cada jugador
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (const p of live) { const A = As.get(p), g = p.g; if (!g) continue; const hr = A.head.r;
      let y = A.top.y - hr * 0.15;
      if (p.rank) { drawCrown(x, A.top.x, A.top.y + hr * 0.1, hr * (p.rank === 1 ? 1.15 : 0.95), A.head.ang, ['oro', 'plata', 'bronce'][p.rank - 1], k, t); y -= hr * 1.05; }
      if (this.phase === 'ronda' || this.phase === 'cuenta') {
        const sz = Math.max(16, Math.min(40, hr / k * 0.75)); x.font = MANGA(sz, k); outlined(x, fmt(g.show), A.top.x, y - 4 * k, '#fff', '#000', 6 * k);
        x.font = PIX(11, k); outlined(x, 'J' + p.id, A.top.x, y - sz * k - 12 * k, p.col, '#000', 4 * k);
        if (g.combo > 1) { x.save(); x.translate(A.top.x + sz * k * 1.6, y - sz * k * 0.6); x.rotate(-0.2 + Math.sin(t * 12) * 0.05); x.font = MANGA(sz * 0.6, k); outlined(x, '×' + g.combo, 0, 0, '#ffe600', '#000', 5 * k); x.restore(); }
        // medidor de energía
        const bw = 70 * k, bh = 7 * k, bx = A.top.x - bw / 2, by = y + 2 * k; x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(bx - 2 * k, by - 2 * k, bw + 4 * k, bh + 4 * k);
        const f = Math.min(1, g.E / 4.5); x.fillStyle = f > 0.75 ? '#ff2d55' : f > 0.45 ? '#ffe600' : p.col; x.fillRect(bx, by, bw * f, bh);
      } else if (p.rank === 1) { x.font = PIX(9, k); outlined(x, 'REY DE LA PISTA', A.top.x, y - 6 * k, '#ffe600', '#000', 4 * k); } }
    // bocadillos de estrella con las onomatopeyas
    for (const f of this.fx) { const a = (this.t - f.t0) / f.life, sc = a < 0.12 ? 0.4 + a / 0.12 * 0.8 : a < 0.22 ? 1.2 - (a - 0.12) * 2 : 1, al = a > 0.75 ? (1 - a) / 0.25 : 1;
      x.save(); x.globalAlpha = al; x.translate(Math.max(90 * k, Math.min(W - 90 * k, f.x)), Math.max((f.big ? 70 : 40) * k, f.y - a * 40 * k)); x.rotate(f.rot); x.scale(sc, sc);
      x.font = MANGA(f.big ? 30 : 20, k); const w = x.measureText(f.text).width; if (f.big) burst(x, 0, -9 * k, w * 0.72 + 16 * k, 12, '#fff', '#000', f.t0 * 3, 3 * k);
      outlined(x, f.text, 0, 0, f.big ? f.col : '#fff', '#000', 6 * k);
      if (f.pts) { x.font = PIX(10, k); outlined(x, '+' + fmt(f.pts), 0, 18 * k, '#ffe600', '#000', 4 * k); }
      x.restore(); }
    this.hud(x, live, W, H, k, t, P);
    // confeti
    for (const c of this.conf) { x.save(); x.translate(c.x * W, c.y * H); x.rotate(c.r); x.fillStyle = c.c; x.fillRect(-5 * k * c.s, -2.5 * k * c.s, 10 * k * c.s, 5 * k * c.s); x.restore(); }
  }
  focusLines(x, W, H, C, inten, dark) {
    const R = Math.hypot(W, H) * 0.75, n = 70; x.save(); x.fillStyle = dark ? `rgba(255,255,255,${0.35 * inten})` : `rgba(0,0,0,${0.5 * inten})`; x.beginPath();
    for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.8) / n * Math.PI * 2, w = rnd(0.004, 0.016), ri = R * rnd(0.36, 0.62) * (1.15 - inten * 0.35);
      x.moveTo(C[0] + Math.cos(a) * ri, C[1] + Math.sin(a) * ri); x.lineTo(C[0] + Math.cos(a - w) * R, C[1] + Math.sin(a - w) * R); x.lineTo(C[0] + Math.cos(a + w) * R, C[1] + Math.sin(a + w) * R); x.closePath(); }
    x.fill(); x.restore();
  }
  hud(x, live, W, H, k, t, P) {
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; const dur = Math.max(10, P.skRound ?? 40);
    if (this.phase === 'espera') {
      const cy = H * 0.27, R = Math.min(W * 0.3, (cy - 8 * k) / 0.72), sc = R / (300 * k); x.save(); x.translate(W / 2, cy); x.rotate(-0.04 + Math.sin(t * 2) * 0.015); burst(x, 0, 0, R, 18, '#ffe600', '#000', t * 0.4, 4 * k);
      x.font = MANGA(46 * sc, k); outlined(x, 'BATALLA', 0, -24 * k * sc, '#ff3df0', '#000', 8 * k); outlined(x, 'DE BAILE', 0, 30 * k * sc, '#00f0ff', '#000', 8 * k); x.restore();
      x.font = PIX(14, k); const msg = live.length ? `${live.length} ${live.length === 1 ? 'BAILARÍN' : 'BAILARINES'} · ¡QUE EMPIECE!` : '¡PONEOS DELANTE DE LA CÁMARA!';
      outlined(x, msg, W / 2, cy + R * 0.72 + 28 * k, '#fff', '#000', 5 * k);
      if (this.champ != null) { x.font = PIX(10, k); outlined(x, `CAMPEÓN DE LA ÚLTIMA RONDA: J${this.champ}`, W / 2, cy + R * 0.72 + 56 * k, '#ffe600', '#000', 4 * k); }
      if (live.length && P.skAuto !== false) { const f = Math.min(1, this.wait / 3); x.strokeStyle = '#ffe600'; x.lineWidth = 6 * k; x.beginPath(); x.arc(W / 2, cy + R * 0.72 + 92 * k, 16 * k, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.stroke(); }
    } else if (this.phase === 'cuenta') {
      const i = Math.floor(this.pt / 0.8), f = this.pt / 0.8 - i, txt = i < 3 ? String(3 - i) : '¡BAILA!', sc = 1.6 - Math.min(1, f * 3) * 0.6;
      x.save(); x.translate(W / 2, H / 2); x.scale(sc, sc); x.rotate(i >= 3 ? -0.08 : 0); if (i >= 3) burst(x, 0, 0, 230 * k, 16, '#fff', '#000', 0, 4 * k);
      x.font = MANGA(i < 3 ? 140 : 70, k); outlined(x, txt, 0, 0, i < 3 ? ['#00f0ff', '#ffe600', '#ff3df0'][i] : '#ff2d55', '#000', 12 * k); x.restore();
    } else if (this.phase === 'ronda') {
      const left = Math.max(0, dur - this.pt), m = 24 * k, bw = W - m * 2 - 250 * k, by = 22 * k;
      x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(m - 3 * k, by - 3 * k, bw + 6 * k, 18 * k); const g = x.createLinearGradient(m, 0, m + bw, 0); g.addColorStop(0, '#ff3df0'); g.addColorStop(1, '#00f0ff'); x.fillStyle = left < 6 ? '#ff2d55' : g; x.fillRect(m, by, bw * left / dur, 12 * k);
      x.font = PIX(13, k); x.textAlign = 'left'; outlined(x, `RONDA ${this.round}  ${Math.floor(left / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`, m, by + 32 * k, '#fff', '#000', 4 * k);
      if (left < 5.5 && left > 0) { x.textAlign = 'center'; x.globalAlpha = 0.6; x.font = MANGA(160, k); outlined(x, String(Math.ceil(left)), W / 2, H / 2, '#ff2d55', '#000', 10 * k); x.globalAlpha = 1; }
      // clasificación
      const rows = live.filter(p => p.g).sort((a, b) => b.g.score - a.g.score).slice(0, 6), rx = W - 230 * k - m, rw = 230 * k;
      x.fillStyle = 'rgba(0,0,0,0.72)'; x.fillRect(rx, by - 3 * k, rw, (34 + rows.length * 30) * k); x.textAlign = 'left'; x.font = PIX(12, k); outlined(x, 'RANKING', rx + 12 * k, by + 12 * k, '#ffe600', '#000', 3 * k);
      rows.forEach((p, i) => { const y = by + (44 + i * 30) * k; x.fillStyle = p.col; x.fillRect(rx + 12 * k, y - 9 * k, 18 * k, 18 * k); x.font = PIX(12, k); x.textAlign = 'left'; outlined(x, `${i + 1}. J${p.id}`, rx + 36 * k, y, '#fff', '#000', 3 * k);
        x.textAlign = 'right'; outlined(x, fmt(p.g.show), rx + rw - 12 * k, y, i === 0 ? '#ffe600' : '#fff', '#000', 3 * k); if (i === 0) drawCrown(x, rx + 20 * k, y - 12 * k, 9 * k, -0.2, 'oro', k, t); });
    } else if (this.phase === 'final') this.podium(x, W, H, k, t);
    x.restore();
  }
  podium(x, W, H, k, t) {
    const a = Math.min(1, this.pt / 0.6); x.fillStyle = `rgba(0,0,0,${0.62 * a})`; x.fillRect(-20, -20, W + 40, H + 40);
    if (this.pt < 1.3) { x.save(); x.translate(W / 2, H / 2); const s = 0.6 + Math.min(1, this.pt * 4) * 0.5; x.scale(s, s); x.rotate(-0.07); burst(x, 0, 0, 260 * k, 18, '#ff2d55', '#000', 0, 5 * k); x.font = MANGA(78, k); outlined(x, '¡TIEMPO!', 0, 0, '#fff', '#000', 10 * k); x.restore(); return; }
    const top = this.result.slice(0, 3);
    if (!top.length) { x.font = MANGA(40, k); outlined(x, 'NADIE HA BAILADO…', W / 2, H / 2, '#fff', '#000', 8 * k); x.font = PIX(11, k); outlined(x, '¡A LA PRÓXIMA HAY QUE MOVERSE!', W / 2, H / 2 + 50 * k, '#ffe600', '#000', 4 * k); return; }
    const base = H * 0.93, cw = Math.min(W * 0.2, 230 * k), hs = [H * 0.24, H * 0.17, H * 0.12], xs = [W / 2, W / 2 - cw * 1.12, W / 2 + cw * 1.12], met = [['#fff3a0', '#ffc928', '#b07800'], ['#ffffff', '#c9d2dc', '#6c7785'], ['#ffd6a8', '#d08a45', '#7a4416']];
    top.forEach((r, i) => { const up = Math.min(1, Math.max(0, (this.pt - 1.3 - (2 - i) * 0.35) / 0.5)), h = hs[i] * up, X = xs[i]; if (up <= 0) return;
      const g = x.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, met[i][0]); g.addColorStop(0.5, met[i][1]); g.addColorStop(1, met[i][2]);
      x.fillStyle = g; x.strokeStyle = '#000'; x.lineWidth = 4 * k; x.fillRect(X - cw / 2, base - h, cw, h); x.strokeRect(X - cw / 2, base - h, cw, h);
      x.font = MANGA(54, k); outlined(x, String(i + 1), X, base - h / 2, '#fff', '#000', 8 * k);
      const ph = this.snaps[r.id], pw = cw * 0.86, phh = pw * 1.15, py = base - h - phh - 70 * k;
      if (ph) { x.save(); x.translate(X, py + phh / 2); x.rotate((i - 1) * 0.04); x.fillStyle = '#fff'; x.fillRect(-pw / 2 - 6 * k, -phh / 2 - 6 * k, pw + 12 * k, phh + 30 * k); x.drawImage(ph, -pw / 2, -phh / 2, pw, phh);
        x.strokeStyle = r.col; x.lineWidth = 4 * k; x.strokeRect(-pw / 2, -phh / 2, pw, phh); x.restore(); }
      else { x.fillStyle = r.col; x.beginPath(); x.arc(X, py + phh * 0.6, pw * 0.3, 0, Math.PI * 2); x.fill(); x.lineWidth = 4 * k; x.stroke(); }
      drawCrown(x, X, py - 2 * k, pw * (i ? 0.2 : 0.3), 0, ['oro', 'plata', 'bronce'][i], k, t);
      x.font = PIX(12, k); outlined(x, 'J' + r.id, X, base - h - 50 * k, r.col, '#000', 4 * k); x.font = MANGA(24, k); outlined(x, fmt(r.score), X, base - h - 22 * k, '#fff', '#000', 6 * k); });
    // campeón y premios
    const c = top[0]; x.save(); x.translate(W / 2, H * 0.09); x.rotate(-0.03); burst(x, 0, 0, 200 * k, 16, '#ffe600', '#000', t, 4 * k); x.font = MANGA(34, k); outlined(x, `¡GANA J${c.id}!`, 0, 2 * k, c.col, '#000', 8 * k); x.restore();
    x.textAlign = 'left'; x.font = PIX(9, k); this.awards.forEach(([l, r], i) => { const y = H * 0.2 + i * 24 * k; x.fillStyle = r.col; x.fillRect(22 * k, y - 7 * k, 14 * k, 14 * k); outlined(x, `${l.toUpperCase()}: J${r.id}`, 44 * k, y, '#fff', '#000', 3 * k); });
  }
  // foto de cada ganador (de la imagen tal como se ve, con su esqueleto) para el podio
  snap(cv, live, As, k) {
    this.wantSnap = false;
    for (const r of this.result.slice(0, 3)) { const p = live.find(q => q.id === r.id); if (!p) continue; const [x0, y0, x1, y1] = As.get(p).box; if (!(x1 > x0 && y1 > y0)) continue;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(x1 - x0, (y1 - y0) / 1.15) * 1.25, h = w * 1.15, sx = Math.max(0, cx - w / 2), sy = Math.max(0, cy - h / 2);
      const c = document.createElement('canvas'); c.width = 200; c.height = 230; try { c.getContext('2d').drawImage(cv, sx, sy, Math.min(w, cv.width - sx), Math.min(h, cv.height - sy), 0, 0, 200, 230); this.snaps[r.id] = c; } catch (e) { console.warn(e); } }
  }
}
