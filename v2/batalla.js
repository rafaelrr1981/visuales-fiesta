// VISUALES 2 · BATALLA DE BAILE
// Juego para la pista sobre los Esqueletos: cada persona que sale en cámara es un jugador (J1, J2…, con su color). Mientras
// dura la ronda suma puntos por bailar: energía (velocidad de manos, pies, codos, rodillas y cabeza respecto a su tamaño, así
// cuenta igual quien está cerca que lejos), combos por no parar, y premios por saltos, giros, bajar al suelo, brazos arriba,
// manos abiertas y por clavar los golpes del bombo. Al líder le sale la corona de oro (plata y bronce para 2.º y 3.º) y al
// final, podio con la foto de cada ganador, confeti y premios. Todo con aire de videojuego manga: onomatopeyas en bocadillos
// de estrella, líneas de acción, temblor de pantalla.
import { drawCrown } from './skel.js';

// ---------- IMITA LA POSE ----------
// Cada pose es la dirección (en grados, en pantalla: 0 = derecha, 90 = abajo, −90 = arriba) de 8 segmentos: brazo y
// antebrazo del hombro que se ve a la IZQUIERDA de la pantalla, los del de la derecha, y muslo y espinilla de cada lado
// (null = da igual). Se compara por el lado de la pantalla y no por el del cuerpo: así vale igual con la cámara en espejo,
// sin espejo o de espaldas, y cada uno copia lo que ve.
export const POSES = [
  { name: '¡EN Y!', a: [-125, -120, -55, -60, 95, 92, 85, 88] },
  { name: '¡SUPERHÉROE!', a: [120, 40, -80, -92, 100, 95, 80, 85] },
  { name: '¡DISCO!', a: [125, 120, -50, -55, 95, 90, 85, 90] },
  { name: '¡AVIÓN!', a: [180, 180, 0, 0, null, null, null, null] },
  { name: '¡BÍCEPS!', a: [175, -95, 5, -85, null, null, null, null] },
  { name: '¡ESTRELLA!', a: [-150, -145, -30, -35, 115, 115, 65, 65] },
  { name: '¡ROBOT!', a: [175, 90, 5, 90, null, null, null, null] },
  { name: '¡VICTORIA!', a: [-105, -100, -75, -80, null, null, null, null] },
  { name: '¡MANOS A LA CABEZA!', a: [-140, -10, -40, -170, null, null, null, null] },
  { name: '¡KAMEHAMEHA!', a: [175, 180, 175, 180, 115, 100, 65, 80] },
  { name: '¡SALUDO!', a: [95, 95, -10, -90, null, null, null, null] },
  { name: '¡DAB!', a: [-20, -60, -35, -35, null, null, null, null] },
];
const SEG_W = [1.2, 1, 1.2, 1, 0.45, 0.35, 0.45, 0.35];
const RATE = [[0.86, '¡PERFECTO!', 300, '#ffe600', true], [0.72, '¡GENIAL!', 200, '#39ff14', true], [0.55, 'BIEN', 100, '#00f0ff', false], [-1, 'FALLO', 0, '#9aa4b0', false]];
// índices de los segmentos de una persona según el lado de la pantalla en que se ve cada hombro
function segsOf(p) { const c = p.c, l = c[22] <= c[24], A = l ? [11, 13, 15, 23, 25, 27] : [12, 14, 16, 24, 26, 28], B = l ? [12, 14, 16, 24, 26, 28] : [11, 13, 15, 23, 25, 27];
  return [[A[0], A[1]], [A[1], A[2]], [B[0], B[1]], [B[1], B[2]], [A[3], A[4]], [A[4], A[5]], [B[3], B[4]], [B[4], B[5]]]; }
const angDiff = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
// parecido de 0 a 1 (y cuánto se parece cada segmento, para pintarlo)
export function poseSim(p, pose, per) {
  const c = p.c, v = p.vis, S = segsOf(p); let sum = 0, w = 0;
  for (let i = 0; i < 8; i++) { const t = pose.a[i]; per[i] = -1; if (t == null) continue; const [a, b] = S[i], seen = v[a] > 0.45 && v[b] > 0.45;
    if (!seen) { if (i < 4) w += SEG_W[i]; continue; }   // un brazo que no se ve cuenta como fallo; una pierna fuera de cuadro no cuenta
    const an = Math.atan2(c[b * 2 + 1] - c[a * 2 + 1], c[b * 2] - c[a * 2]) * 180 / Math.PI, q = Math.max(0, Math.cos(angDiff(an, t) * Math.PI / 180)); per[i] = q; sum += q * SEG_W[i]; w += SEG_W[i]; }
  return w ? sum / w : 0;
}
// la pose objetivo dibujada como un muñeco de manga (para la tarjeta)
export function drawPoseFig(x, cx, cy, s, pose, col, k) {
  const sh = [[cx - 0.2 * s, cy - 0.22 * s], [cx + 0.2 * s, cy - 0.22 * s]], hp = [[cx - 0.12 * s, cy + 0.22 * s], [cx + 0.12 * s, cy + 0.22 * s]], L = [0.27, 0.25, 0.27, 0.25, 0.32, 0.3, 0.32, 0.3].map(f => f * s);
  const def = [100, 100, 80, 80, 95, 90, 85, 90], P = [], go = (o, i) => { const a = (pose.a[i] ?? def[i]) * Math.PI / 180; return [o[0] + Math.cos(a) * L[i], o[1] + Math.sin(a) * L[i]]; };
  P[0] = go(sh[0], 0); P[1] = go(P[0], 1); P[2] = go(sh[1], 2); P[3] = go(P[2], 3); P[4] = go(hp[0], 4); P[5] = go(P[4], 5); P[6] = go(hp[1], 6); P[7] = go(P[6], 7);
  const path = () => { x.beginPath(); x.moveTo(sh[0][0], sh[0][1]); x.lineTo(sh[1][0], sh[1][1]); x.lineTo(hp[1][0], hp[1][1]); x.lineTo(hp[0][0], hp[0][1]); x.closePath();
    for (const [o, a, b] of [[sh[0], 0, 1], [sh[1], 2, 3], [hp[0], 4, 5], [hp[1], 6, 7]]) { x.moveTo(o[0], o[1]); x.lineTo(P[a][0], P[a][1]); x.lineTo(P[b][0], P[b][1]); } };
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; path(); x.strokeStyle = '#000'; x.lineWidth = s * 0.11; x.stroke(); path(); x.strokeStyle = col; x.lineWidth = s * 0.065; x.stroke();
  x.beginPath(); x.arc(cx, cy - 0.42 * s, 0.13 * s, 0, Math.PI * 2); x.fillStyle = col; x.fill(); x.lineWidth = s * 0.035; x.strokeStyle = '#000'; x.stroke(); x.restore();
}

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
    this.result = []; this.awards = []; this.snaps = {}; this.wantSnap = false; this.champ = null; this.mode = 0; this.pose = null; this.pi = 0; this.poseT = 0; this.poseDur = 4; this.lastPose = -1; this.flash = 0; this.per = new Float32Array(8); }
  start() { this.phase = 'cuenta'; this.pt = 0; this.round++; this.rid++; this.rec.clear(); this.fx = []; this.conf = []; this.snaps = {}; this.result = []; this.awards = []; this.pi = 0; this.pose = null; }
  nextPose(groove, P) { let i; do i = (Math.random() * POSES.length) | 0; while (i === this.lastPose && POSES.length > 1); this.lastPose = i; this.pose = POSES[i]; this.poseT = 0; this.pi++;
    const T = Math.max(2, P.skPoseT ?? 4), per = groove.per; this.poseDur = groove.on && per > 0.3 && per < 1.1 ? Math.max(2, Math.round(T / per)) * per : T; }
  shakeXY(k) { return this.shake > 0 ? [rnd(-1, 1) * 9 * k * this.shake / 0.3, rnd(-1, 1) * 9 * k * this.shake / 0.3] : [0, 0]; }
  event(p, A, text, pts, big = false) { const g = p.g; if (this.phase === 'final' || this.mode === 1) return; if (this.phase === 'ronda') { g.score += pts * g.combo; g.moves++; }
    this.fx.push({ x: A.top.x + rnd(-0.6, 0.6) * A.head.r, y: A.top.y - A.head.r * 2.2, text, col: p.col, t0: this.t, life: big ? 1.4 : 1.05, rot: rnd(-0.22, 0.22), big, pts: this.phase === 'ronda' ? pts * g.combo : 0 });
    if (big) { this.shake = Math.max(this.shake, 0.3); this.lines = Math.max(this.lines, 1); } if (this.fx.length > 24) this.fx.shift(); }
  update(ppl, As, dt, groove, P, k) {
    this.t += dt; this.pt += dt; this.shake = Math.max(0, this.shake - dt); this.lines = Math.max(0, this.lines - dt * 1.4);
    this.mode = Math.round(P.skMode ?? 0) === 1 ? 1 : 0; this.flash = Math.max(0, this.flash - dt * 3);
    const sens = P.skSens ?? 1, dur = Math.max(10, P.skRound ?? 40), live = ppl.filter(p => !p.lost);
    if (groove.edge) this.kickT = this.t;
    for (const p of live) this.measure(p, As.get(p), dt, groove, sens);
    // fases: espera → cuenta atrás → ronda → resultados → espera
    if (this.phase === 'espera') { this.wait = live.length ? this.wait + dt : 0; if (P.skAuto !== false && this.wait > 3 && this.t - this.endT > 5) this.start(); }
    else if (this.phase === 'cuenta') { if (this.pt > 3.3) { this.phase = 'ronda'; this.pt = 0; this.lines = 1; this.shake = 0.25; } }
    else if (this.phase === 'ronda') {
      let over = this.pt >= dur;
      if (this.mode === 1) over = this.poseRound(live, As, dt, groove, P);
      for (const p of live) { const g = p.g, r = this.rec.get(p.id) || { id: p.id, col: p.col, score: 0, maxE: 0, jump: 0, beats: 0, moves: 0, perfect: 0, bestSim: 0 };
        r.score = g.score; r.maxE = Math.max(r.maxE, g.E); r.jump = Math.max(r.jump, g.jump); r.beats = g.beats; r.moves = g.moves; r.perfect = g.perfect || 0; r.bestSim = Math.max(r.bestSim, g.judged || 0); this.rec.set(p.id, r); }
      if (over) { this.pose = null; this.phase = 'final'; this.pt = 0; this.endT = this.t; this.shake = 0.35;
        this.result = [...this.rec.values()].filter(r => r.score > 0).sort((a, b) => b.score - a.score); this.champ = this.result[0] ? this.result[0].id : null; this.wantSnap = true;
        const best = (f, l) => { const r = [...this.rec.values()].sort((a, b) => f(b) - f(a))[0]; return r && f(r) > 0 ? [l, r] : null; };
        this.awards = this.mode === 1 ? [best(r => r.perfect, 'Más perfectos'), best(r => r.bestSim, 'Pose más clavada'), best(r => r.maxE, 'Más energía')].filter(Boolean) : [best(r => r.maxE, 'Más energía'), best(r => r.jump > 2.2 ? r.jump : 0, 'Mejor salto'), best(r => r.beats, 'Al ritmo'), best(r => r.moves, 'Más movimientos')].filter(Boolean);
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
    if (run && this.mode === 0) g.score += 14 * Math.pow(Math.max(0, g.E - 0.45), 1.15) * g.combo * (this.t < g.rhythm ? 1.5 : 1) * dt;
    g.show += (g.score - g.show) * Math.min(1, dt * 8);
  }
  // una pose: se enseña, cada uno la copia, y al acabar su tiempo (en el pulso si hay música) se juzga con un flash de foto
  poseRound(live, As, dt, groove, P) {
    const N = Math.max(3, Math.round(P.skPoses ?? 8));
    if (!this.pose) this.nextPose(groove, P);
    this.poseT += dt;
    for (const p of live) { const g = p.g; if (!g) continue; const s = poseSim(p, this.pose, this.per); g.sim = (g.sim ?? s) + (s - (g.sim ?? s)) * Math.min(1, dt * 8); g.per = Float32Array.from(this.per);
      if (g.sim > 0.72 && g.fastT == null) g.fastT = this.poseT; }
    if (this.poseT < this.poseDur) return false;
    // juicio
    this.flash = 1; this.shake = Math.max(this.shake, 0.15);
    for (const p of live) { const g = p.g, A = As.get(p); if (!g) continue; const s = g.sim || 0, R = RATE.find(r => s >= r[0]);
      const fast = g.fastT != null ? Math.max(0, 1 - g.fastT / this.poseDur) : 0, ok = R[2] >= 200;
      g.pstreak = ok ? (g.pstreak || 0) + 1 : 0; const mul = 1 + Math.min(3, Math.floor(g.pstreak / 2));
      const pts = (R[2] + (R[2] ? Math.round(fast * 100) : 0)) * mul; g.score += pts; g.judged = Math.max(g.judged || 0, s); if (R[2] === 300) g.perfect = (g.perfect || 0) + 1;
      this.fx.push({ x: A.top.x, y: A.top.y - A.head.r * 2.2, text: R[1], col: R[3], t0: this.t, life: 1.3, rot: rnd(-0.15, 0.15), big: R[4], pts, mul });
      if (R[4]) this.lines = Math.max(this.lines, 0.8); g.fastT = null; }
    if (this.pi >= N) return true;
    this.nextPose(groove, P); return false;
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
        const mul = this.mode === 1 ? 1 + Math.min(3, Math.floor((g.pstreak || 0) / 2)) : g.combo;
        if (mul > 1) { x.save(); x.translate(A.top.x + sz * k * 1.6, y - sz * k * 0.6); x.rotate(-0.2 + Math.sin(t * 12) * 0.05); x.font = MANGA(sz * 0.6, k); outlined(x, '×' + mul, 0, 0, '#ffe600', '#000', 5 * k); x.restore(); }
        // medidor de energía
        const bw = 70 * k, bh = 7 * k, bx = A.top.x - bw / 2, by = y + 2 * k; x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(bx - 2 * k, by - 2 * k, bw + 4 * k, bh + 4 * k);
        if (this.mode === 1) { const sm = Math.min(1, g.sim || 0); x.fillStyle = sm > 0.86 ? '#ffe600' : sm > 0.72 ? '#39ff14' : sm > 0.55 ? '#00f0ff' : '#ff2d55'; x.fillRect(bx, by, bw * sm, bh);
          x.font = PIX(9, k); x.textAlign = 'left'; outlined(x, Math.round(sm * 100) + '%', bx + bw + 8 * k, by + bh, '#fff', '#000', 3 * k); x.textAlign = 'center'; }
        else { const f = Math.min(1, g.E / 4.5); x.fillStyle = f > 0.75 ? '#ff2d55' : f > 0.45 ? '#ffe600' : p.col; x.fillRect(bx, by, bw * f, bh); }
      } else if (p.rank === 1) { x.font = PIX(9, k); outlined(x, 'REY DE LA PISTA', A.top.x, y - 6 * k, '#ffe600', '#000', 4 * k); } }
    if (this.mode === 1 && this.phase === 'ronda' && this.pose) for (const p of live) this.ghost(x, p, As.get(p), k);
    // bocadillos de estrella con las onomatopeyas
    for (const f of this.fx) { const a = (this.t - f.t0) / f.life, sc = a < 0.12 ? 0.4 + a / 0.12 * 0.8 : a < 0.22 ? 1.2 - (a - 0.12) * 2 : 1, al = a > 0.75 ? (1 - a) / 0.25 : 1;
      x.save(); x.globalAlpha = al; x.translate(Math.max(90 * k, Math.min(W - 90 * k, f.x)), Math.max((f.big ? 70 : 40) * k, f.y - a * 40 * k)); x.rotate(f.rot); x.scale(sc, sc);
      x.font = MANGA(f.big ? 30 : 20, k); const w = x.measureText(f.text).width; if (f.big) burst(x, 0, -9 * k, w * 0.72 + 16 * k, 12, '#fff', '#000', f.t0 * 3, 3 * k);
      outlined(x, f.text, 0, 0, f.big ? f.col : '#fff', '#000', 6 * k);
      if (f.pts) { x.font = PIX(10, k); outlined(x, '+' + fmt(f.pts) + (f.mul > 1 ? ' ×' + f.mul : ''), 0, 18 * k, '#ffe600', '#000', 4 * k); }
      x.restore(); }
    if (this.flash > 0) { x.fillStyle = `rgba(255,255,255,${this.flash * 0.55})`; x.fillRect(-20, -20, W + 40, H + 40); }
    this.hud(x, live, W, H, k, t, P);
    // confeti
    for (const c of this.conf) { x.save(); x.translate(c.x * W, c.y * H); x.rotate(c.r); x.fillStyle = c.c; x.fillRect(-5 * k * c.s, -2.5 * k * c.s, 10 * k * c.s, 5 * k * c.s); x.restore(); }
  }
  // la pose objetivo encajada en los hombros y caderas de cada jugador: blanca donde aún no coincide, verde donde sí
  ghost(x, p, A, k) {
    const g = p.g; if (!g || !g.per) return; const c = p.c, S = segsOf(p), def = [0.55, 0.5, 0.55, 0.5, 0.75, 0.7, 0.75, 0.7];
    x.save(); x.lineCap = 'round'; const pts = {};
    for (let i = 0; i < 8; i++) { const t = this.pose.a[i]; if (t == null) continue; const [a, b] = S[i], o = pts[a] || [c[a * 2], c[a * 2 + 1]];
      if (i % 2 === 0 && p.vis[a] < 0.4) continue; let L = Math.hypot(c[b * 2] - c[a * 2], c[b * 2 + 1] - c[a * 2 + 1]); if (!(p.vis[b] > 0.45) || L < A.scale * 0.2) L = A.scale * def[i];
      const e = [o[0] + Math.cos(t * Math.PI / 180) * L, o[1] + Math.sin(t * Math.PI / 180) * L]; pts[b] = e; const q = g.per[i], ok = q > 0.9;
      x.strokeStyle = ok ? 'rgba(57,255,20,0.85)' : 'rgba(255,255,255,0.6)'; x.shadowColor = ok ? '#39ff14' : '#fff'; x.shadowBlur = 12 * k; x.lineWidth = 11 * k; x.setLineDash(ok ? [] : [14 * k, 10 * k]);
      x.beginPath(); x.moveTo(o[0], o[1]); x.lineTo(e[0], e[1]); x.stroke(); x.setLineDash([]); x.shadowBlur = 0; x.fillStyle = ok ? '#39ff14' : '#fff'; x.beginPath(); x.arc(e[0], e[1], 6 * k, 0, Math.PI * 2); x.fill(); }
    x.restore();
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
      const T2 = this.mode === 1 ? ['IMITA', 'LA POSE'] : ['BATALLA', 'DE BAILE']; x.font = MANGA(46 * sc, k); outlined(x, T2[0], 0, -24 * k * sc, '#ff3df0', '#000', 8 * k); outlined(x, T2[1], 0, 30 * k * sc, '#00f0ff', '#000', 8 * k); x.restore();
      x.font = PIX(14, k); const msg = live.length ? `${live.length} ${live.length === 1 ? 'BAILARÍN' : 'BAILARINES'} · ¡QUE EMPIECE!` : '¡PONEOS DELANTE DE LA CÁMARA!';
      outlined(x, msg, W / 2, cy + R * 0.72 + 28 * k, '#fff', '#000', 5 * k);
      if (this.champ != null) { x.font = PIX(10, k); outlined(x, `CAMPEÓN DE LA ÚLTIMA RONDA: J${this.champ}`, W / 2, cy + R * 0.72 + 56 * k, '#ffe600', '#000', 4 * k); }
      if (live.length && P.skAuto !== false) { const f = Math.min(1, this.wait / 3); x.strokeStyle = '#ffe600'; x.lineWidth = 6 * k; x.beginPath(); x.arc(W / 2, cy + R * 0.72 + 92 * k, 16 * k, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.stroke(); }
    } else if (this.phase === 'cuenta') {
      const i = Math.floor(this.pt / 0.8), f = this.pt / 0.8 - i, txt = i < 3 ? String(3 - i) : this.mode === 1 ? '¡POSA!' : '¡BAILA!', sc = 1.6 - Math.min(1, f * 3) * 0.6;
      x.save(); x.translate(W / 2, H / 2); x.scale(sc, sc); x.rotate(i >= 3 ? -0.08 : 0); if (i >= 3) burst(x, 0, 0, 230 * k, 16, '#fff', '#000', 0, 4 * k);
      x.font = MANGA(i < 3 ? 140 : 70, k); outlined(x, txt, 0, 0, i < 3 ? ['#00f0ff', '#ffe600', '#ff3df0'][i] : '#ff2d55', '#000', 12 * k); x.restore();
    } else if (this.phase === 'ronda' && this.mode === 1) { this.poseCard(x, live, W, H, k, t, P);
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
  poseCard(x, live, W, H, k, t, P) {
    const pose = this.pose; if (!pose) return; const N = Math.max(3, Math.round(P.skPoses ?? 8)), s = Math.min(H * 0.3, 210 * k), cw = s * 1.05, ch = s * 1.22, cx = W / 2, top = 10 * k, pop = Math.min(1, this.poseT / 0.18);
    x.save(); x.translate(cx, top + ch / 2); x.scale(0.6 + pop * 0.4, 0.6 + pop * 0.4); x.rotate(Math.sin(this.pi * 1.7) * 0.03);
    x.fillStyle = 'rgba(8,0,26,0.82)'; x.strokeStyle = '#000'; x.lineWidth = 5 * k; x.beginPath(); x.roundRect ? x.roundRect(-cw / 2, -ch / 2, cw, ch, 14 * k) : x.rect(-cw / 2, -ch / 2, cw, ch); x.fill(); x.stroke();
    x.strokeStyle = '#ff3df0'; x.lineWidth = 2.5 * k; x.stroke();
    drawPoseFig(x, 0, -ch * 0.02, s * 0.78, pose, '#fff', k);
    x.font = PIX(9, k); x.textAlign = 'center'; outlined(x, `POSE ${this.pi}/${N}`, 0, -ch / 2 + 16 * k, '#ffe600', '#000', 3 * k);
    // tiempo que queda: barra que se vacía y late en el último pulso
    const f = Math.max(0, 1 - this.poseT / this.poseDur), bw = cw * 0.82; x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(-bw / 2, ch / 2 - 22 * k, bw, 10 * k);
    x.fillStyle = f < 0.25 ? (Math.sin(t * 30) > 0 ? '#ff2d55' : '#fff') : '#00f0ff'; x.fillRect(-bw / 2, ch / 2 - 22 * k, bw * f, 10 * k); x.restore();
    x.save(); x.translate(cx, top + ch + 30 * k); x.rotate(-0.05); x.font = MANGA(pose.name.length > 12 ? 26 : 34, k); x.textAlign = 'center'; outlined(x, pose.name, 0, 0, '#ffe600', '#000', 8 * k); x.restore();
    // clasificación compacta a la derecha
    const rows = live.filter(p => p.g).sort((a, b) => b.g.score - a.g.score).slice(0, 6), m = 24 * k, rw = 200 * k, rx = W - rw - m, by = 22 * k;
    x.fillStyle = 'rgba(0,0,0,0.72)'; x.fillRect(rx, by - 3 * k, rw, (34 + rows.length * 30) * k); x.textAlign = 'left'; x.font = PIX(12, k); outlined(x, 'RANKING', rx + 12 * k, by + 12 * k, '#ffe600', '#000', 3 * k);
    rows.forEach((p, i) => { const y = by + (44 + i * 30) * k; x.fillStyle = p.col; x.fillRect(rx + 12 * k, y - 9 * k, 18 * k, 18 * k); x.font = PIX(12, k); x.textAlign = 'left'; outlined(x, `J${p.id}`, rx + 38 * k, y, '#fff', '#000', 3 * k);
      x.textAlign = 'right'; outlined(x, fmt(p.g.show), rx + rw - 12 * k, y, i === 0 ? '#ffe600' : '#fff', '#000', 3 * k); });
  }
  podium(x, W, H, k, t) {
    const a = Math.min(1, this.pt / 0.6); x.fillStyle = `rgba(0,0,0,${0.62 * a})`; x.fillRect(-20, -20, W + 40, H + 40);
    if (this.pt < 1.3) { x.save(); x.translate(W / 2, H / 2); const s = 0.6 + Math.min(1, this.pt * 4) * 0.5; x.scale(s, s); x.rotate(-0.07); burst(x, 0, 0, 260 * k, 18, '#ff2d55', '#000', 0, 5 * k); x.font = MANGA(78, k); outlined(x, '¡TIEMPO!', 0, 0, '#fff', '#000', 10 * k); x.restore(); return; }
    const top = this.result.slice(0, 3);
    if (!top.length) { x.font = MANGA(40, k); outlined(x, this.mode === 1 ? 'NINGUNA POSE CLAVADA…' : 'NADIE HA BAILADO…', W / 2, H / 2, '#fff', '#000', 8 * k); x.font = PIX(11, k); outlined(x, this.mode === 1 ? '¡A LA PRÓXIMA, A COPIAR LA TARJETA!' : '¡A LA PRÓXIMA HAY QUE MOVERSE!', W / 2, H / 2 + 50 * k, '#ffe600', '#000', 4 * k); return; }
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
