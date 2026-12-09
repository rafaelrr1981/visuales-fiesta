// VISUALES 2 · JUEGOS DE LA PISTA (Batalla de baile y compañía)
// Cada persona que sale en cámara es un jugador (J1, J2…, con su color). El motor común lleva las fases (espera con el título
// o el Salón de la fama → cuenta atrás → ronda → final), la energía y los movimientos de cada uno, los puntos encima de la
// cabeza, las coronas, los bocadillos de manga, las partículas, la repetición instantánea, los premios especiales sorteados al
// final (como las estrellas extra de Mario Party: pueden cambiar el podio) y el podio con cartas coleccionables. Cada juego
// es un «modo» que decide cómo se puntúa y qué se dibuja: Batalla libre e Imita la pose aquí; Congelados, Limbo y Rey de la
// pista en modos.js.
import { MANGA, PIX, fmt, rnd, outlined, burst, focusLines, drawCrown, drawCard, mangaText, Particles, ease, rgba, loadFonts } from './fx2d.js';
import { Fame } from './fama.js';
import { Replay } from './replay.js';
import { EXTRA_MODES } from './modos.js';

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
export function segsOf(p) { const c = p.c, l = c[22] <= c[24], A = l ? [11, 13, 15, 23, 25, 27] : [12, 14, 16, 24, 26, 28], B = l ? [12, 14, 16, 24, 26, 28] : [11, 13, 15, 23, 25, 27];
  return [[A[0], A[1]], [A[1], A[2]], [B[0], B[1]], [B[1], B[2]], [A[3], A[4]], [A[4], A[5]], [B[3], B[4]], [B[4], B[5]]]; }
const angDiff = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
export function segAngles(p) { const c = p.c, S = segsOf(p), out = []; for (let i = 0; i < 8; i++) { const [a, b] = S[i]; out.push(p.vis[a] > 0.45 && p.vis[b] > 0.45 ? Math.atan2(c[b * 2 + 1] - c[a * 2 + 1], c[b * 2] - c[a * 2]) * 180 / Math.PI : null); } return out; }
export function poseSim(p, pose, per) {
  const c = p.c, v = p.vis, S = segsOf(p); let sum = 0, w = 0;
  for (let i = 0; i < 8; i++) { const t = pose.a[i]; per[i] = -1; if (t == null) continue; const [a, b] = S[i], seen = v[a] > 0.45 && v[b] > 0.45;
    if (!seen) { if (i < 4) w += SEG_W[i]; continue; }
    const an = Math.atan2(c[b * 2 + 1] - c[a * 2 + 1], c[b * 2] - c[a * 2]) * 180 / Math.PI, q = Math.max(0, Math.cos(angDiff(an, t) * Math.PI / 180)); per[i] = q; sum += q * SEG_W[i]; w += SEG_W[i]; }
  return w ? sum / w : 0;
}
export function drawPoseFig(x, cx, cy, s, pose, col, k) {
  const sh = [[cx - 0.2 * s, cy - 0.22 * s], [cx + 0.2 * s, cy - 0.22 * s]], hp = [[cx - 0.12 * s, cy + 0.22 * s], [cx + 0.12 * s, cy + 0.22 * s]], L = [0.27, 0.25, 0.27, 0.25, 0.32, 0.3, 0.32, 0.3].map(f => f * s);
  const def = [100, 100, 80, 80, 95, 90, 85, 90], P = [], go = (o, i) => { const a = (pose.a[i] ?? def[i]) * Math.PI / 180; return [o[0] + Math.cos(a) * L[i], o[1] + Math.sin(a) * L[i]]; };
  P[0] = go(sh[0], 0); P[1] = go(P[0], 1); P[2] = go(sh[1], 2); P[3] = go(P[2], 3); P[4] = go(hp[0], 4); P[5] = go(P[4], 5); P[6] = go(hp[1], 6); P[7] = go(P[6], 7);
  const path = () => { x.beginPath(); x.moveTo(sh[0][0], sh[0][1]); x.lineTo(sh[1][0], sh[1][1]); x.lineTo(hp[1][0], hp[1][1]); x.lineTo(hp[0][0], hp[0][1]); x.closePath();
    for (const [o, a, b] of [[sh[0], 0, 1], [sh[1], 2, 3], [hp[0], 4, 5], [hp[1], 6, 7]]) { x.moveTo(o[0], o[1]); x.lineTo(P[a][0], P[a][1]); x.lineTo(P[b][0], P[b][1]); } };
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = s * 0.12; path(); x.strokeStyle = '#000'; x.lineWidth = s * 0.12; x.stroke(); x.shadowBlur = 0; path(); x.strokeStyle = col; x.lineWidth = s * 0.07; x.stroke();
  x.beginPath(); x.arc(cx, cy - 0.42 * s, 0.13 * s, 0, Math.PI * 2); x.fillStyle = col; x.fill(); x.lineWidth = s * 0.035; x.strokeStyle = '#000'; x.stroke(); x.restore();
}

// ---------- premios especiales (se sortean al final de cada ronda) ----------
export const AWARDS = [
  { id: 'rapido', l: 'MOVIMIENTO MÁS RÁPIDO', crown: 'rayo', f: r => r.peak, min: 3.2 },
  { id: 'original', l: 'MÁS ORIGINAL', crown: 'arcoiris', f: r => r.orig, min: 4 },
  { id: 'energia', l: 'MÁS ENERGÍA', crown: 'fuego', f: r => r.esum, min: 12 },
  { id: 'salto', l: 'MEJOR SALTO', crown: 'alas', f: r => r.jump, min: 2.4 },
  { id: 'ritmo', l: 'REY DEL RITMO', crown: 'notas', f: r => r.beats, min: 6 },
  { id: 'remontada', l: 'REMONTADA', crown: 'cohete', f: r => r.climb, min: 1, minPlayers: 3 },
  { id: 'showman', l: 'SHOWMAN', crown: 'estrella', f: r => r.arms, min: 2.5 },
  { id: 'estatua', l: 'ESTATUA PERFECTA', crown: 'piedra', f: r => r.statue, min: 0.01, modes: ['congelados'] },
  { id: 'flexible', l: 'MÁS FLEXIBLE', crown: 'diamante', f: r => r.flex, min: 0.35, modes: ['limbo'] },
  { id: 'perfectos', l: 'MÁS PERFECTOS', crown: 'diamante', f: r => r.perfect, min: 1, modes: ['pose'] },
];
const AWARD_BONUS = 250;

const J = [0, 13, 14, 15, 16, 25, 26, 27, 28, 23, 24, 11, 12];
const WOW = ['¡SUGOI!', '¡BRUTAL!', '¡FUEGO!', '¡OOOH!', '¡DOKI!', '¡WOW!', '¡ÉPICO!', '¡MÁQUINA!'];

// ---------- modos de la Batalla ----------
const BASE_MODES = {
  libre: { name: 'BATALLA DE BAILE', title: ['BATALLA', 'DE BAILE'], go: '¡BAILA!', eventPts: 1, eventFx: true, perSecond: true,
    update(b, live, As, dt, groove, P) { return b.pt >= Math.max(10, P.skRound ?? 40); } },
  pose: { name: 'IMITA LA POSE', title: ['IMITA', 'LA POSE'], go: '¡POSA!', eventPts: 0, eventFx: false,
    start(b) { b.ms.pi = 0; b.ms.pose = null; },
    update(b, live, As, dt, groove, P) { return b.poseRound(live, As, dt, groove, P); },
    drawWorld(b, x, live, As, W, H, k) { if (b.ms.pose) for (const p of live) b.ghost(x, p, As.get(p), k); },
    hud(b, x, live, W, H, k, t, P) { b.poseCard(x, live, W, H, k, t, P); },
    meter(b, p) { const s = Math.min(1, p.g.sim || 0); return { f: s, col: s > 0.86 ? '#ffe600' : s > 0.72 ? '#39ff14' : s > 0.55 ? '#00f0ff' : '#ff2d55', label: Math.round(s * 100) + '%' }; },
    mul(b, p) { return 1 + Math.min(3, Math.floor((p.g.pstreak || 0) / 2)); } },
};
export const MODES = { ...BASE_MODES, ...EXTRA_MODES };
export const MODE_IDS = ['libre', 'pose', 'congelados', 'limbo', 'rey'];

export class DanceBattle {
  constructor() { loadFonts(); this.fame = new Fame(); this.replay = new Replay(); this.parts = new Particles(); this.mode = null; this.reset(); }
  reset() { this.phase = 'espera'; this.pt = 0; this.t = 0; this.round = 0; this.rid = (this.rid || 0) + 1; this.rec = new Map(); this.fx = []; this.shake = 0; this.lines = 0; this.wait = 0; this.endT = -99; this.kickT = -9;
    this.result = []; this.special = []; this.snaps = {}; this.wantSnap = false; this.champ = null; this.ms = {}; this.flash = 0; this.per = new Float32Array(8); this.stop = 0; this.punch = null; this.plan = []; this.saved = false;
    this.espT = 0; this.lvF = 0; this.lvS = 0; this.lastPose = -1; this.replay.reset(); if (this.mode && this.M.continuous) { this.phase = 'ronda'; this.M.start && this.M.start(this); } }
  get M() { return MODES[this.mode] || MODES.libre; }
  setMode(id) { if (id === this.mode) return; this.mode = id; this.reset(); }
  start() { if (this.M.continuous) return; this.phase = 'cuenta'; this.pt = 0; this.round++; this.rid++; this.rec.clear(); this.fx = []; this.snaps = {}; this.result = []; this.special = []; this.ms = {}; this.saved = false; this.lastCount = -1; this.replay.reset(); }
  nextPose(groove, P) { let i; do i = (Math.random() * POSES.length) | 0; while (i === this.lastPose && POSES.length > 1); this.lastPose = i; this.ms.pose = POSES[i]; this.ms.poseT = 0; this.ms.pi = (this.ms.pi || 0) + 1;
    const T = Math.max(2, P.skPoseT ?? 4), per = groove.per; this.ms.poseDur = groove.on && per > 0.3 && per < 1.1 ? Math.max(2, Math.round(T / per)) * per : T; }
  // efectos de golpe: congelar la imagen un instante, zoom de impacto, temblor, destello
  impact(X, Y, amt = 1) { this.stop = Math.max(this.stop, 0.06 * amt); this.punch = { x: X, y: Y, a: 0.05 * amt, t0: this.t }; this.shake = Math.max(this.shake, 0.25 * amt); }
  hitStop(dt) { if (this.stop > 0) { this.stop -= dt; return true; } return false; }
  punchXf() { const p = this.punch; if (!p) return null; const u = (this.t - p.t0) / 0.28; if (u >= 1) { this.punch = null; return null; } return { s: 1 + p.a * (1 - ease.outCubic(u)), x: p.x, y: p.y }; }
  shakeXY(k) { return this.shake > 0 ? [rnd(-1, 1) * 10 * k * this.shake / 0.3, rnd(-1, 1) * 10 * k * this.shake / 0.3] : [0, 0]; }
  // bocadillo sobre alguien (lo usan todos los modos)
  say(p, A, text, opt = {}) { const g = p.g; const pts = opt.pts || 0; if (pts && g) g.score += pts;
    this.fx.push({ x: A.top.x + rnd(-0.5, 0.5) * A.head.r, y: A.top.y - A.head.r * 2.4, text, col: opt.col || p.col, t0: this.t, life: opt.big ? 1.4 : 1.05, rot: rnd(-0.2, 0.2), big: !!opt.big, pts, mul: opt.mul || 1 });
    if (this.fx.length > 26) this.fx.shift();
    if (pts) this.parts.fountain(A.top.x, A.top.y - A.head.r * 1.6, opt.col || '#ffe600', Math.min(26, 6 + pts / 15), this.k || 1);
    if (opt.big) { this.lines = Math.max(this.lines, 1); this.parts.sparks(A.top.x, A.top.y, opt.col || p.col, 26, this.k || 1); this.parts.ring(A.top.x, A.top.y - A.head.r, opt.col || p.col, this.k || 1, A.head.r * 3.2 / (this.k || 1)); this.impact(A.sh[0], A.sh[1], opt.huge ? 1.4 : 0.8); }
    if (opt.moment && this.phase === 'ronda') this.replay.moment(opt.moment, p.id, `${text} · J${p.id}`, opt.col || p.col); }
  event(p, A, text, pts, big = false) { const M = this.M, g = p.g; if (this.phase === 'final' || !M.eventFx) return; const run = this.phase === 'ronda', give = run && M.eventPts ? pts * g.combo : 0; if (run) g.moves++;
    this.say(p, A, text, { pts: give, big, mul: g.combo, moment: big ? 100 + pts * g.combo : 0 }); }
  update(ppl, As, dt, groove, P, k) {
    this.k = k; this.setMode(MODE_IDS[Math.round(P.skMode ?? 0)] || 'libre'); const M = this.M;
    this.t += dt; this.pt += dt; this.shake = Math.max(0, this.shake - dt); this.lines = Math.max(0, this.lines - dt * 1.4); this.flash = Math.max(0, this.flash - dt * 3);
    const sens = P.skSens ?? 1, live = ppl.filter(p => !p.lost), lv = (P.lv && P.lv[0]) || 0;
    this.lvF += (lv - this.lvF) * Math.min(1, dt * 8); this.lvS += (lv - this.lvS) * Math.min(1, dt * 0.35);
    if (groove.edge) this.kickT = this.t;
    for (const p of live) this.measure(p, As.get(p), dt, groove, sens);
    if (this.phase === 'espera') { this.espT += dt; this.wait = live.length ? this.wait + dt : 0; if (P.skAuto !== false && this.wait > 3 && this.t - this.endT > 6) this.start(); }
    else if (this.phase === 'cuenta') { if (this.pt > 3.3) { this.phase = 'ronda'; this.pt = 0; this.lines = 1; this.shake = 0.25; M.start && M.start(this, P, live); } }
    else if (this.phase === 'ronda') {
      const over = M.update(this, live, As, dt, groove, P, k);
      for (const p of live) { const g = p.g, r = this.rec.get(p.id) || { id: p.id, col: p.col, score: 0, maxE: 0, jump: 0, beats: 0, moves: 0, perfect: 0, bestSim: 0, peak: 0, esum: 0, arms: 0, orig: 0, climb: 0, statue: 0, flex: 0, worst: 0 };
        r.score = g.score; r.maxE = Math.max(r.maxE, g.E); r.jump = Math.max(r.jump, g.jump); r.beats = g.beats; r.moves = g.moves; r.perfect = g.perfect || 0; r.bestSim = Math.max(r.bestSim, g.judged || 0);
        r.peak = Math.max(r.peak, g.peak); r.esum = g.esum; r.arms = g.arms; r.statue = g.statue || 0; r.flex = Math.max(r.flex, g.flex || 0); r.pv = g.pv; r.out = !!g.out; this.rec.set(p.id, r); }
      // peor puesto pasada la primera parte (para la Remontada)
      if (this.pt > 8 && !M.continuous) { const ord = this.order(live); ord.forEach((p, i) => { const r = this.rec.get(p.id); if (r) r.worst = Math.max(r.worst, i + 1); }); }
      if (over && !M.continuous) this.finish(P, live);
    }
    else if (this.phase === 'final') { const s = this.seg(); if (s && s.k === 'podio' && !this.saved) this.saveFame(); if (s && s.k === 'award' && !s.fired && this.pt - s.t0 > 0.75) { s.fired = true; this.flash = 0.8; this.parts.sparks(this.W / 2, this.H * 0.5, '#ffe600', 60, k, 1.4); this.parts.ring(this.W / 2, this.H * 0.5, '#fff', k, 420); this.shake = 0.3; }
      if (s && s.k === 'podio' && !s.fired) { s.fired = true; this.parts.confetti(this.W, this.H, 180, k); }
      if (this.pt > this.planEnd) { this.phase = 'espera'; this.pt = 0; this.wait = 0; this.espT = 0; } }
    // coronas
    const run = this.phase === 'ronda' || this.phase === 'cuenta', ord = run ? this.order(live).filter(p => M.continuous || p.g.score > 0) : [];
    for (const p of ppl) { p.crownKind = null;
      if (M.crownOf) p.rank = M.crownOf(this, p);
      else p.rank = run ? ord.indexOf(p) + 1 : (this.phase === 'final' ? this.result.findIndex(r => r.id === p.id) + 1 : p.id === this.champ ? 1 : 0);
      if (p.rank > 3 || p.rank < 0) p.rank = 0;
      if (this.phase === 'final' && this.seg() && this.seg().k === 'podio') { const sp = this.special.find(a => a.r.id === p.id); if (sp && p.rank !== 1) p.crownKind = sp.a.crown; } }
    this.parts.update(dt); this.fx = this.fx.filter(f => this.t - f.t0 < f.life);
  }
  order(live) { const M = this.M; return live.filter(p => p.g).sort((a, b) => (M.rankKey ? M.rankKey(this, b) - M.rankKey(this, a) : 0) || b.g.score - a.g.score); }
  seg() { for (const s of this.plan) if (this.pt >= s.t0 && this.pt < s.t0 + s.d) return s; return null; }
  finish(P, live) {
    const M = this.M; this.phase = 'final'; this.pt = 0; this.endT = this.t; this.shake = 0.35; this.ms.over = true;
    // originalidad: cuántas poses distintas (brazos y piernas) ha hecho cada uno
    for (const r of this.rec.values()) { const cl = []; for (const s of r.pv || []) { if (!cl.some(c => { let d = 0, n = 0; for (let i = 0; i < 8; i++) if (s[i] != null && c[i] != null) { d += Math.abs(angDiff(s[i], c[i])); n++; } return n >= 3 && d / n < 32; })) cl.push(s); } r.orig = cl.length; }
    let res = [...this.rec.values()]; const players = res.length;
    for (const r of res) r.climb = Math.max(0, r.worst - 1);   // se corrige abajo con el puesto final
    res.sort((a, b) => (M.recKey ? M.recKey(b) - M.recKey(a) : 0) || b.score - a.score); res.forEach((r, i) => { r.climb = Math.max(0, r.worst - (i + 1)); });
    // premios especiales: primero los del juego, luego al azar; cada uno suma puntos y puede cambiar el podio
    const cand = AWARDS.filter(a => (!a.modes || a.modes.includes(this.mode)) && (!a.minPlayers || players >= a.minPlayers)).map(a => { const best = res.slice().sort((p, q) => a.f(q) - a.f(p))[0]; return best && a.f(best) >= a.min ? { a, r: best } : null; }).filter(Boolean);
    const own = cand.filter(c => c.a.modes), rest = cand.filter(c => !c.a.modes).sort(() => Math.random() - 0.5);
    this.special = own.concat(rest).slice(0, players > 1 ? 3 : 2);
    for (const s of this.special) s.r.score += AWARD_BONUS;
    this.result = res.filter(r => r.score > 0).sort((a, b) => (M.recKey ? M.recKey(b) - M.recKey(a) : 0) || b.score - a.score); this.champ = this.result[0] ? this.result[0].id : null; this.wantSnap = true;
    // guion del final: ¡TIEMPO! → repetición → premios uno a uno → podio
    const plan = [{ k: 'tiempo', d: 1.3 }]; if (this.replay.has()) plan.push({ k: 'replay', d: 5.4 }); for (const s of this.special) plan.push({ k: 'award', s, d: 2.9 }); plan.push({ k: 'podio', d: 9 });
    let t0 = 0; for (const s of plan) { s.t0 = t0; t0 += s.d; } this.plan = plan; this.planEnd = t0;
  }
  saveFame() { this.saved = true; const top = this.result[0]; if (!top) return; const game = this.M.name || 'BATALLA';
    this.fame.add({ title: 'CAMPEÓN', value: `J${top.id} · ${fmt(top.score)}`, col: top.col, crown: 'oro', frame: 'oro', game, photo: this.snaps[top.id] });
    for (const s of this.special) this.fame.add({ title: s.a.l, value: `J${s.r.id}`, col: s.r.col, crown: s.a.crown, frame: 'premio', game, photo: this.snaps[s.r.id] }); }
  measure(p, A, dt, groove, sens) {
    let g = p.g; if (!g || g.rid !== this.rid) g = p.g = { rid: this.rid, prev: null, acc: 0, e: 0, E: 0, score: 0, show: 0, combo: 1, comboT: 0, still: 0, cd: {}, hip: null, ref: 0, turned: -9, armsT: 0, accT: -9, hitK: -9, lastHit: -9, streak: 0, beats: 0, rhythm: -9, jump: 0, moves: 0, peak: 0, esum: 0, arms: 0, pv: [], pvT: 0 };
    for (const key in g.cd) g.cd[key] -= dt;
    const c = p.c, S = A.scale, run = this.phase === 'ronda'; g.acc += dt;
    if (!g.prev) { g.prev = Float32Array.from(c); return; }
    let moved = false; for (let i = 0; i < 66; i++) if (Math.abs(c[i] - g.prev[i]) > 1e-3) { moved = true; break; }
    if (moved) {
      const T = Math.max(1 / 90, g.acc), sp = []; for (const j of J) if (p.vis[j] > 0.45) sp.push(Math.min(8, Math.hypot(c[j * 2] - g.prev[j * 2], c[j * 2 + 1] - g.prev[j * 2 + 1]) / S / T));
      sp.sort((a, b) => b - a); const top = sp.slice(0, 5); g.e = top.length ? top.reduce((a, b) => a + b, 0) / top.length : 0;
      if (run && sp.length >= 4) g.peak = Math.max(g.peak, Math.min(8, sp[0] * sens));
      const hy = (c[47] + c[49]) / 2, py = (g.prev[47] + g.prev[49]) / 2, vy = (hy - py) / S / T;
      if (-vy > 2.4 && p.vis[23] > 0.5 && (g.cd.jump || 0) <= 0) { g.cd.jump = 1.2; if (run) g.jump = Math.max(g.jump, Math.min(-vy, 6)); this.event(p, A, '¡SALTO!', 80, true); }
      if (g.e > Math.max(1.3, g.E * 1.7) && this.t - g.accT > 0.2) { g.accT = this.t; if (this.t - this.kickT < 0.15 && g.hitK !== this.kickT) this.hit(p, A); }
      g.prev.set(c); g.acc = 0;
    }
    if (groove.edge && Math.abs(this.t - g.accT) < 0.15 && g.hitK !== this.kickT) this.hit(p, A);
    g.E += (Math.min(6, g.e * sens) - g.E) * Math.min(1, dt * 3.5);
    if (run) g.esum += g.E * dt;
    // muestras de pose cada cuarto de segundo (para la originalidad)
    if (run && (g.pvT += dt) > 0.25 && g.E > 0.5) { g.pvT = 0; if (g.pv.length < 400) g.pv.push(segAngles(p)); }
    if (p.vis[15] > 0.5 && p.vis[16] > 0.5 && c[31] < A.top.y && c[33] < A.top.y) { g.armsT += dt; if (run && g.E > 0.6) g.arms += dt; if (g.armsT > 0.35 && g.E > 0.7 && (g.cd.arms || 0) <= 0) { g.cd.arms = 3.5; this.event(p, A, '¡ARRIBA!', 40); } } else g.armsT = 0;
    const ratio = A.sw / Math.max(1, A.torso); g.ref = Math.max(g.ref * (1 - dt * 0.05), ratio);
    if (g.ref > 0.4 && ratio < g.ref * 0.38) g.turned = this.t; else if (this.t - g.turned < 1.6 && ratio > g.ref * 0.8 && (g.cd.spin || 0) <= 0) { g.cd.spin = 2.5; g.turned = -9; this.event(p, A, '¡GIRO!', 120, true); }
    const hy = (c[47] + c[49]) / 2; if (g.hip == null) g.hip = hy;
    if (hy > g.hip + A.torso * 0.5 && p.vis[23] > 0.5) { if ((g.cd.floor || 0) <= 0) { g.cd.floor = 3; this.event(p, A, '¡AL SUELO!', 90, true); } } else g.hip += (hy - g.hip) * Math.min(1, dt * 0.4);
    const open = h => { if (!h) return false; const n = h.c, base = Math.hypot(n[18] - n[0], n[19] - n[1]) || 1; let s = 0; for (const i of [4, 8, 12, 16, 20]) s += Math.hypot(n[i * 2] - n[0], n[i * 2 + 1] - n[1]); return s / 5 / base > 1.55; };
    if (open(p.hands.L) && open(p.hands.R) && g.E > 0.8 && (g.cd.hands || 0) <= 0) { g.cd.hands = 4; this.event(p, A, '¡MANOS!', 40); }
    if (g.e * sens > 4.6 && (g.cd.wow || 0) <= 0) { g.cd.wow = 2.2; this.event(p, A, WOW[(Math.random() * WOW.length) | 0], 50, true); }
    if (g.E > 1) { g.comboT += dt; g.still = 0; } else if (g.E < 0.45) { g.still += dt; if (g.still > 1.3) { g.comboT = 0; g.combo = 1; } }
    const cb = Math.min(5, 1 + Math.floor(g.comboT / 4)); if (cb > g.combo && run && this.M.perSecond) { this.say(p, A, 'COMBO ×' + cb, { col: '#ffe600' }); if (cb >= 4) this.impact(A.sh[0], A.sh[1], 0.6); } g.combo = cb;
    if (run && this.M.perSecond) g.score += 14 * Math.pow(Math.max(0, g.E - 0.45), 1.15) * g.combo * (this.t < g.rhythm ? 1.5 : 1) * dt;
    g.show += (g.score - g.show) * Math.min(1, dt * 7);
  }
  poseRound(live, As, dt, groove, P) {
    const N = Math.max(3, Math.round(P.skPoses ?? 8)), ms = this.ms;
    if (!ms.pose) this.nextPose(groove, P);
    ms.poseT += dt;
    for (const p of live) { const g = p.g; if (!g) continue; const s = poseSim(p, ms.pose, this.per); g.sim = (g.sim ?? s) + (s - (g.sim ?? s)) * Math.min(1, dt * 8); g.per = Float32Array.from(this.per);
      if (g.sim > 0.72 && g.fastT == null) g.fastT = ms.poseT; }
    if (ms.poseT < ms.poseDur) return false;
    this.flash = 1; this.shake = Math.max(this.shake, 0.15);
    for (const p of live) { const g = p.g, A = As.get(p); if (!g) continue; const s = g.sim || 0, R = RATE.find(r => s >= r[0]);
      const fast = g.fastT != null ? Math.max(0, 1 - g.fastT / ms.poseDur) : 0, ok = R[2] >= 200;
      g.pstreak = ok ? (g.pstreak || 0) + 1 : 0; const mul = 1 + Math.min(3, Math.floor(g.pstreak / 2));
      const pts = (R[2] + (R[2] ? Math.round(fast * 100) : 0)) * mul; g.judged = Math.max(g.judged || 0, s); if (R[2] === 300) g.perfect = (g.perfect || 0) + 1;
      this.say(p, A, R[1], { col: R[3], big: R[4], pts, mul, moment: R[2] === 300 ? 300 + s * 100 : 0 }); g.fastT = null; }
    if (ms.pi >= N) return true;
    this.nextPose(groove, P); return false;
  }
  hit(p, A) { const g = p.g; g.hitK = this.kickT; if (this.phase === 'ronda') g.beats++; g.streak = this.t - g.lastHit < 2.6 ? g.streak + 1 : 1; g.lastHit = this.t;
    if (g.streak >= 4 && (g.cd.beat || 0) <= 0) { g.cd.beat = 4; g.rhythm = this.t + 3; this.event(p, A, '¡AL RITMO!', 60, true); } }
  // aura de cada jugador (la pinta la tarjeta gráfica alrededor de su silueta): [color, intensidad, eléctrica 0–1]
  auraOf(p, P) {
    const M = this.M, g = p.g; if (M.auraOf) { const a = M.auraOf(this, p, P); if (a !== undefined) return a; }
    if (!g) return null;
    if ((this.phase === 'ronda' || this.phase === 'final') && p.rank === 1) return ['#ffc928', 1, 0];
    if (this.phase === 'ronda' && g.combo >= 3) return [p.col, 0.45 + 0.18 * (g.combo - 3), 0.6];
    if (this.phase === 'ronda' && this.t < (g.rhythm || 0)) return ['#b46bff', 0.6, 1];
    return null;
  }
  // ---------- dibujo ----------
  draw(x, ppl, As, W, H, k, t, P, cv) {
    this.W = W; this.H = H; const M = this.M, live = ppl.filter(p => !p.lost), fxs = P.skFx ?? 1, darkBg = Math.round(P.skBg ?? 1) === 2, seg = this.phase === 'final' ? this.seg() : null;
    if (this.wantSnap) this.snap(cv, live, As, k);
    // las pantallas que tapan la imagen (repetición, premios, podio, salón) no llevan auras por encima
    this.overlay = !!(seg && seg.k !== 'tiempo') || (this.phase === 'espera' && this.fame.list.length && this.espT % 15 > 7.5) || (M.continuous && !live.length);
    if (seg && seg.k === 'replay') { this.replay.draw(x, W, H, k, t, this.pt - seg.t0, seg.d); this.parts.draw(x); return; }
    const lead = live.find(p => p.rank === 1), meanE = live.length ? live.reduce((a, p) => a + (p.g ? p.g.E : 0), 0) / live.length : 0;
    const inten = Math.min(1, Math.max(this.lines, (meanE - 1.6) / 2.4)) * fxs * (this.phase === 'ronda' ? 1 : 0.4);
    if (inten > 0.03) focusLines(x, W, H, lead ? As.get(lead).sh : [W / 2, H / 2], inten, darkBg);
    if (this.phase === 'ronda' && M.drawWorld) M.drawWorld(this, x, live, As, W, H, k, t, P, cv);
    // coronas, puntos, nombre y medidor encima de cada uno
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (const p of live) { const A = As.get(p), g = p.g; if (!g) continue; const hr = A.head.r; let y = A.top.y - hr * 0.15;
      const ck = p.crownKind || (p.rank ? ['oro', 'plata', 'bronce'][p.rank - 1] : null);
      if (ck) { drawCrown(x, A.top.x, A.top.y + hr * 0.12, hr * (p.rank === 1 ? 1.15 : 0.95), A.head.ang, ck, k, t + p.id); y -= hr * 1.15; if (p.rank === 1 && Math.random() < 0.25) this.parts.stars(A.top.x, A.top.y - hr * 0.6, 1, k, hr / k, '#fff6b8'); }
      if (this.phase === 'ronda' || this.phase === 'cuenta') {
        const sz = Math.max(18, Math.min(44, hr / k * 0.8)), grow = 1 + Math.min(0.35, Math.max(0, g.score - g.show) / 300);
        mangaText(x, M.scoreText ? M.scoreText(this, p) : fmt(g.show), A.top.x, y - sz * k * 0.45, sz, k, { fill: '#ffffff', fill2: '#ffe9a8', scale: grow, skew: -0.1 });
        x.font = PIX(11, k); x.textAlign = 'center'; outlined(x, 'J' + p.id, A.top.x, y - sz * k - 14 * k, p.col, '#000', 4 * k);
        const mul = M.mul ? M.mul(this, p) : (M.perSecond ? g.combo : 1);
        if (mul > 1) mangaText(x, '×' + mul, A.top.x + sz * k * 1.7, y - sz * k * 0.75, sz * 0.62, k, { fill: '#ffe600', fill2: '#ff7a00', rot: -0.2 + Math.sin(t * 12) * 0.06 });
        const mt = M.meter ? M.meter(this, p) : { f: Math.min(1, g.E / 4.5), col: g.E > 3.4 ? '#ff2d55' : g.E > 2 ? '#ffe600' : p.col };
        if (mt) { const bw = 76 * k, bh = 8 * k, bx = A.top.x - bw / 2, by = y + 3 * k; x.fillStyle = 'rgba(0,0,0,0.7)'; x.beginPath(); x.roundRect(bx - 2 * k, by - 2 * k, bw + 4 * k, bh + 4 * k, 4 * k); x.fill();
          const gg = x.createLinearGradient(bx, 0, bx + bw, 0); gg.addColorStop(0, rgba(mt.col, 0.7)); gg.addColorStop(1, mt.col); x.fillStyle = gg; x.beginPath(); x.roundRect(bx, by, Math.max(1, bw * Math.min(1, mt.f)), bh, 3 * k); x.fill();
          if (mt.mark != null) { x.fillStyle = '#fff'; x.fillRect(bx + bw * mt.mark - 1.5 * k, by - 4 * k, 3 * k, bh + 8 * k); }
          if (mt.label) { x.font = PIX(9, k); x.textAlign = 'left'; outlined(x, mt.label, bx + bw + 8 * k, by + bh, '#fff', '#000', 3 * k); x.textAlign = 'center'; } }
        if (M.overhead) M.overhead(this, x, p, A, k, t, y);
      } else if (p.rank === 1 && this.phase === 'espera') { x.font = PIX(9, k); outlined(x, 'CAMPEÓN', A.top.x, y - 8 * k, '#ffe600', '#000', 4 * k); } }
    // bocadillos
    for (const f of this.fx) { const a = (this.t - f.t0) / f.life, sc = a < 0.12 ? 0.4 + a / 0.12 * 0.8 : a < 0.22 ? 1.2 - (a - 0.12) * 2 : 1, al = a > 0.75 ? (1 - a) / 0.25 : 1;
      x.save(); x.globalAlpha = al; x.translate(Math.max(100 * k, Math.min(W - 100 * k, f.x)), Math.max((f.big ? 80 : 46) * k, f.y - a * 46 * k)); x.rotate(f.rot); x.scale(sc, sc);
      x.font = MANGA(f.big ? 36 : 26, k); const w = x.measureText(f.text).width; if (f.big) burst(x, 0, 0, w * 0.7 + 22 * k, 12, '#fff', '#000', f.t0 * 3, 3.5 * k);
      mangaText(x, f.text, 0, 0, f.big ? 36 : 26, k, { fill: f.big ? f.col : '#fff', fill2: f.big ? undefined : '#dfe9ff', shadow: !f.big });
      if (f.pts) { x.font = PIX(11, k); x.textAlign = 'center'; outlined(x, '+' + fmt(f.pts) + (f.mul > 1 ? ' ×' + f.mul : ''), 0, (f.big ? 34 : 26) * k, '#ffe600', '#000', 4 * k); }
      x.restore(); }
    if (this.phase === 'ronda') { const boxes = {}; for (const p of live) boxes[p.id] = As.get(p).box; this.replay.capture(cv, boxes, 1 / 60); }
    this.parts.draw(x);
    if (this.flash > 0) { x.fillStyle = `rgba(255,255,255,${this.flash * 0.55})`; x.fillRect(-20, -20, W + 40, H + 40); }
    this.hud(x, live, W, H, k, t, P, seg);
  }
  ghost(x, p, A, k) {
    const g = p.g; if (!g || !g.per) return; const c = p.c, S = segsOf(p), def = [0.55, 0.5, 0.55, 0.5, 0.75, 0.7, 0.75, 0.7];
    x.save(); x.lineCap = 'round'; const pts = {};
    for (let i = 0; i < 8; i++) { const t = this.ms.pose.a[i]; if (t == null) continue; const [a, b] = S[i], o = pts[a] || [c[a * 2], c[a * 2 + 1]];
      if (i % 2 === 0 && p.vis[a] < 0.4) continue; let L = Math.hypot(c[b * 2] - c[a * 2], c[b * 2 + 1] - c[a * 2 + 1]); if (!(p.vis[b] > 0.45) || L < A.scale * 0.2) L = A.scale * def[i];
      const e = [o[0] + Math.cos(t * Math.PI / 180) * L, o[1] + Math.sin(t * Math.PI / 180) * L]; pts[b] = e; const q = g.per[i], ok = q > 0.9;
      x.strokeStyle = ok ? 'rgba(57,255,20,0.9)' : 'rgba(255,255,255,0.65)'; x.shadowColor = ok ? '#39ff14' : '#fff'; x.shadowBlur = 14 * k; x.lineWidth = 12 * k; x.setLineDash(ok ? [] : [14 * k, 10 * k]);
      x.beginPath(); x.moveTo(o[0], o[1]); x.lineTo(e[0], e[1]); x.stroke(); x.setLineDash([]); x.shadowBlur = 0; x.fillStyle = ok ? '#39ff14' : '#fff'; x.beginPath(); x.arc(e[0], e[1], 7 * k, 0, Math.PI * 2); x.fill(); }
    x.restore();
  }
  // panel de clasificación (vidrio oscuro, corona al primero)
  ranking(x, live, W, k, t, label = 'RANKING', valueOf = p => fmt(p.g.show)) {
    const rows = this.order(live).slice(0, 6), m = 24 * k, rw = 236 * k, rx = W - rw - m, by = 20 * k, rh = (40 + rows.length * 32) * k;
    x.save(); const gg = x.createLinearGradient(0, by, 0, by + rh); gg.addColorStop(0, 'rgba(30,0,50,0.82)'); gg.addColorStop(1, 'rgba(0,0,0,0.78)'); x.fillStyle = gg; x.beginPath(); x.roundRect(rx, by - 4 * k, rw, rh, 12 * k); x.fill();
    x.strokeStyle = 'rgba(255,61,240,0.8)'; x.lineWidth = 2 * k; x.stroke(); x.textBaseline = 'middle';
    mangaText(x, label, rx + 16 * k, by + 14 * k, 22, k, { fill: '#ffe600', align: 'left', shadow: false, lw: 4 });
    rows.forEach((p, i) => { const y = by + (46 + i * 32) * k; x.fillStyle = p.col; x.beginPath(); x.roundRect(rx + 14 * k, y - 10 * k, 20 * k, 20 * k, 5 * k); x.fill();
      x.font = PIX(12, k); x.textAlign = 'left'; outlined(x, `${i + 1}. J${p.id}`, rx + 42 * k, y, '#fff', '#000', 3 * k);
      x.textAlign = 'right'; outlined(x, valueOf(p), rx + rw - 14 * k, y, i === 0 ? '#ffe600' : '#fff', '#000', 3 * k); if (i === 0) drawCrown(x, rx + 24 * k, y - 13 * k, 10 * k, -0.2, 'oro', k, t); });
    x.restore();
  }
  timerBar(x, W, k, left, total, label) {
    const m = 24 * k, bw = W - m * 2 - 270 * k, by = 22 * k; x.save(); x.fillStyle = 'rgba(0,0,0,0.72)'; x.beginPath(); x.roundRect(m - 4 * k, by - 4 * k, bw + 8 * k, 20 * k, 10 * k); x.fill();
    const f = Math.max(0, Math.min(1, left / total)), g = x.createLinearGradient(m, 0, m + bw, 0); g.addColorStop(0, '#ff3df0'); g.addColorStop(1, '#00f0ff');
    x.shadowColor = left < 6 ? '#ff2d55' : '#00f0ff'; x.shadowBlur = 12 * k; x.fillStyle = left < 6 ? '#ff2d55' : g; x.beginPath(); x.roundRect(m, by, Math.max(2, bw * f), 12 * k, 6 * k); x.fill(); x.shadowBlur = 0;
    if (label) mangaText(x, label, m, by + 36 * k, 24, k, { align: 'left', fill: '#fff', shadow: false, lw: 4 });
    x.restore();
  }
  bigCount(x, W, H, k, left) { if (left < 5.5 && left > 0) { const f = left % 1; x.save(); x.globalAlpha = 0.75; mangaText(x, String(Math.ceil(left)), W / 2, H / 2, 170, k, { fill: '#ff2d55', fill2: '#8a0018', scale: 1 + f * 0.25 }); x.restore(); } }
  hud(x, live, W, H, k, t, P, seg) {
    const M = this.M; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (M.continuous && M.hud) { M.hud(this, x, live, W, H, k, t, P); x.restore(); return; }
    if (this.phase === 'espera') {
      const cyc = this.espT % 15, wall = this.fame.list.length && cyc > 7.5;
      if (wall) this.fame.drawWall(x, W, H, k, t, cyc - 7.5);
      else { const cy = H * 0.28, R = Math.min(W * 0.3, (cy - 8 * k) / 0.72), sc = R / (300 * k), in1 = ease.outBack(Math.min(1, cyc / 0.5));
        x.save(); x.translate(W / 2, cy); x.scale(in1, in1); x.rotate(-0.04 + Math.sin(t * 2) * 0.015);
        x.save(); x.rotate(t * 0.25); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.fillStyle = 'rgba(255,230,0,0.08)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(R * 2.2, -R * 0.18); x.lineTo(R * 2.2, R * 0.18); x.fill(); } x.restore();
        burst(x, 0, 0, R, 18, '#ffe600', '#000', t * 0.4, 5 * k);
        mangaText(x, M.title[0], 0, -26 * k * sc, 58 * sc, k, { fill: '#ff3df0', halo: '#fff' }); mangaText(x, M.title[1], 0, 34 * k * sc, 58 * sc, k, { fill: '#00f0ff', halo: '#fff' }); x.restore();
        const msg = live.length ? `${live.length} ${live.length === 1 ? 'JUGADOR' : 'JUGADORES'} · ¡QUE EMPIECE!` : '¡PONEOS DELANTE DE LA CÁMARA!';
        x.font = PIX(14, k); outlined(x, msg, W / 2, cy + R * 0.72 + 30 * k, '#fff', '#000', 5 * k);
        if (this.champ != null) { x.font = PIX(10, k); outlined(x, `CAMPEÓN DE LA ÚLTIMA RONDA: J${this.champ}`, W / 2, cy + R * 0.72 + 58 * k, '#ffe600', '#000', 4 * k); }
        if (live.length && P.skAuto !== false) { const f = Math.min(1, this.wait / 3); x.strokeStyle = '#ffe600'; x.lineWidth = 6 * k; x.shadowColor = '#ffe600'; x.shadowBlur = 10 * k; x.beginPath(); x.arc(W / 2, cy + R * 0.72 + 96 * k, 16 * k, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.stroke(); } }
    } else if (this.phase === 'cuenta') {
      const i = Math.floor(this.pt / 0.8), f = this.pt / 0.8 - i, txt = i < 3 ? String(3 - i) : M.go, sc = 1.7 - ease.outCubic(Math.min(1, f * 3)) * 0.7;
      if (i !== this.lastCount) { this.lastCount = i; this.parts.ring(W / 2, H / 2, i < 3 ? ['#00f0ff', '#ffe600', '#ff3df0'][i] : '#ff2d55', k, 300, 16); if (i >= 3) { this.parts.sparks(W / 2, H / 2, '#ffe600', 50, k, 1.5); this.shake = 0.3; } }
      x.save(); x.translate(W / 2, H / 2); x.scale(sc, sc); if (i >= 3) burst(x, 0, 0, 240 * k, 16, '#fff', '#000', 0, 5 * k); x.restore();
      mangaText(x, txt, W / 2, H / 2, i < 3 ? 160 : 84, k, { fill: i < 3 ? ['#00f0ff', '#ffe600', '#ff3df0'][i] : '#ff2d55', scale: sc, rot: i >= 3 ? -0.08 : 0 });
    } else if (this.phase === 'ronda') {
      if (M.hud) M.hud(this, x, live, W, H, k, t, P);
      else { const dur = Math.max(10, P.skRound ?? 40), left = Math.max(0, dur - this.pt); this.timerBar(x, W, k, left, dur, `RONDA ${this.round} · ${Math.floor(left / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`); this.bigCount(x, W, H, k, left); this.ranking(x, live, W, k, t); }
    } else if (this.phase === 'final' && seg) {
      const u = this.pt - seg.t0;
      if (seg.k === 'tiempo') { x.fillStyle = `rgba(0,0,0,${0.5 * Math.min(1, u / 0.4)})`; x.fillRect(-20, -20, W + 40, H + 40); x.save(); x.translate(W / 2, H / 2); const s = ease.outBack(Math.min(1, u / 0.35)); x.scale(s, s); x.rotate(-0.07); burst(x, 0, 0, 280 * k, 18, '#ff2d55', '#000', 0, 6 * k); x.restore();
        mangaText(x, M.endWord || '¡TIEMPO!', W / 2, H / 2, 90, k, { fill: '#fff', scale: s, rot: -0.07 }); }
      else if (seg.k === 'award') this.awardCard(x, W, H, k, t, u, seg);
      else if (seg.k === 'podio') this.podium(x, W, H, k, t, u);
    }
    x.restore();
  }
  poseCard(x, live, W, H, k, t, P) {
    const ms = this.ms, pose = ms.pose; if (!pose) return; const N = Math.max(3, Math.round(P.skPoses ?? 8)), s = Math.min(H * 0.3, 210 * k), cw = s * 1.05, ch = s * 1.22, cx = W / 2, top = 10 * k, pop = ease.outBack(Math.min(1, ms.poseT / 0.25));
    x.save(); x.translate(cx, top + ch / 2); x.scale(pop, pop); x.rotate(Math.sin(ms.pi * 1.7) * 0.03);
    const g = x.createLinearGradient(0, -ch / 2, 0, ch / 2); g.addColorStop(0, 'rgba(40,0,70,0.92)'); g.addColorStop(1, 'rgba(5,0,20,0.92)'); x.fillStyle = g; x.beginPath(); x.roundRect(-cw / 2, -ch / 2, cw, ch, 16 * k); x.fill();
    x.strokeStyle = '#000'; x.lineWidth = 6 * k; x.stroke(); x.strokeStyle = '#ff3df0'; x.lineWidth = 3 * k; x.shadowColor = '#ff3df0'; x.shadowBlur = 14 * k; x.stroke(); x.shadowBlur = 0;
    drawPoseFig(x, 0, -ch * 0.02, s * 0.78, pose, '#ffffff', k);
    x.font = PIX(9, k); x.textAlign = 'center'; outlined(x, `POSE ${ms.pi}/${N}`, 0, -ch / 2 + 16 * k, '#ffe600', '#000', 3 * k);
    const f = Math.max(0, 1 - ms.poseT / ms.poseDur), bw = cw * 0.82; x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(-bw / 2, ch / 2 - 22 * k, bw, 10 * k);
    x.fillStyle = f < 0.25 ? (Math.sin(t * 30) > 0 ? '#ff2d55' : '#fff') : '#00f0ff'; x.fillRect(-bw / 2, ch / 2 - 22 * k, bw * f, 10 * k); x.restore();
    mangaText(x, pose.name, cx, top + ch + 32 * k, pose.name.length > 12 ? 32 : 42, k, { fill: '#ffe600', fill2: '#ff7a00', rot: -0.05, scale: pop });
    this.ranking(x, live, W, k, t);
  }
  // un premio especial: redoble con la carta girando y, al descubrirse, la foto del ganador con su corona
  awardCard(x, W, H, k, t, u, seg) {
    const { a, r } = seg.s; x.fillStyle = 'rgba(8,0,20,0.78)'; x.fillRect(-20, -20, W + 40, H + 40);
    x.save(); x.translate(W / 2, H * 0.55); x.rotate(t * 0.3); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.fillStyle = rgba(r.col, 0.07); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.hypot(W, H), -70 * k); x.lineTo(Math.hypot(W, H), 70 * k); x.fill(); } x.restore();
    mangaText(x, 'PREMIO ESPECIAL', W / 2, H * 0.08, 34, k, { fill: '#ffe600', halo: '#ff3df0', scale: ease.outBack(Math.min(1, u / 0.3)) });
    const ch = Math.min(H * 0.6, 520 * k), cw = ch * 0.72, reveal = u > 0.75;
    if (!reveal) { const fl = Math.abs(Math.cos(u * 14)); x.save(); x.translate(W / 2 + rnd(-4, 4) * k, H * 0.56); x.scale(Math.max(0.05, fl), 1);
      const g = x.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2); g.addColorStop(0, '#ff3df0'); g.addColorStop(1, '#3b0a6b'); x.fillStyle = g; x.beginPath(); x.roundRect(-cw / 2, -ch / 2, cw, ch, cw * 0.07); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4 * k; x.stroke();
      x.restore(); mangaText(x, '?', W / 2, H * 0.56, 160, k, { fill: '#fff', scale: 1 + Math.sin(u * 20) * 0.08 }); return; }
    const v = u - 0.75, s = ease.outBack(Math.min(1, v / 0.4));
    mangaText(x, a.l, W / 2, H * 0.18, a.l.length > 16 ? 44 : 54, k, { fill: '#fff', fill2: '#ffd1f5', halo: r.col, scale: s, rot: -0.03 });
    drawCard(x, W / 2, H * 0.6, cw, ch, { photo: this.snaps[r.id], title: `J${r.id}`, value: `+${AWARD_BONUS}`, col: r.col, crown: a.crown, frame: 'premio', k, t, scale: s, rot: Math.sin(t * 1.5) * 0.02 });
  }
  podium(x, W, H, k, t, u) {
    x.fillStyle = `rgba(0,0,0,${0.62 * Math.min(1, u / 0.5)})`; x.fillRect(-20, -20, W + 40, H + 40);
    const top = this.result.slice(0, 3);
    if (!top.length) { mangaText(x, this.M.emptyWord || 'NADIE HA BAILADO…', W / 2, H / 2, 50, k, { fill: '#fff' }); x.font = PIX(11, k); outlined(x, '¡A LA PRÓXIMA!', W / 2, H / 2 + 56 * k, '#ffe600', '#000', 4 * k); return; }
    const base = H * 0.97, cw = Math.min(W * 0.2, 250 * k), hs = [H * 0.2, H * 0.14, H * 0.1], xs = [W / 2, W / 2 - cw * 1.18, W / 2 + cw * 1.18], met = [['#fff6b8', '#ffc928', '#a86e00'], ['#ffffff', '#c9d2dc', '#5f6a78'], ['#ffe0bd', '#d08a45', '#6e3a10']];
    top.forEach((r, i) => { const up = ease.outBack(Math.min(1, Math.max(0, (u - (2 - i) * 0.35) / 0.5))), h = hs[i] * Math.max(0, up), X = xs[i]; if (up <= 0) return;
      // pedestal con cara superior
      const g = x.createLinearGradient(X - cw / 2, 0, X + cw / 2, 0); g.addColorStop(0, met[i][2]); g.addColorStop(0.3, met[i][0]); g.addColorStop(0.6, met[i][1]); g.addColorStop(1, met[i][2]);
      x.fillStyle = g; x.strokeStyle = '#000'; x.lineWidth = 3 * k; x.fillRect(X - cw / 2, base - h, cw, h); x.strokeRect(X - cw / 2, base - h, cw, h);
      x.fillStyle = met[i][0]; x.beginPath(); x.moveTo(X - cw / 2, base - h); x.lineTo(X - cw / 2 + 14 * k, base - h - 12 * k); x.lineTo(X + cw / 2 - 14 * k, base - h - 12 * k); x.lineTo(X + cw / 2, base - h); x.closePath(); x.fill(); x.stroke();
      mangaText(x, String(i + 1), X, base - h / 2, 60, k, { fill: '#fff', fill2: met[i][1] });
      const chh = Math.min(cw * 1.38, (base - h - H * 0.2)), cww = chh * 0.72; if (up < 0.3) return;
      drawCard(x, X, base - h - 18 * k - chh / 2, cww, chh, { photo: this.snaps[r.id], title: `J${r.id}`, value: fmt(r.score), col: r.col, crown: ['oro', 'plata', 'bronce'][i], frame: ['oro', 'plata', 'bronce'][i], k, t: t + i, rot: (i - 1) * 0.04 * (i ? 1 : 0), scale: Math.min(1, up) });
      const sp = this.special.filter(s => s.r.id === r.id); sp.forEach((s, j) => drawCrown(x, X - cww / 2 + 18 * k + j * 30 * k, base - h - 30 * k, 14 * k, -0.2, s.a.crown, k, t)); });
    const c = top[0]; x.save(); x.translate(W / 2, H * 0.1); x.rotate(-0.03); burst(x, 0, 0, 230 * k, 16, '#ffe600', '#000', t, 5 * k); x.restore();
    mangaText(x, `¡GANA J${c.id}!`, W / 2, H * 0.1, 50, k, { fill: c.col, halo: '#fff', rot: -0.03 });
  }
  snapOne(cv, A) { const [x0, y0, x1, y1] = A.box; if (!(x1 > x0 && y1 > y0)) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + (y1 - y0) * 0.05, w = Math.max(x1 - x0, (y1 - y0) / 1.25) * 1.3, h = w * 1.25, sx = Math.max(0, cx - w / 2), sy = Math.max(0, cy - h / 2);
    const c = document.createElement('canvas'); c.width = 240; c.height = 300; try { c.getContext('2d').drawImage(cv, sx, sy, Math.min(w, cv.width - sx), Math.min(h, cv.height - sy), 0, 0, 240, 300); return c; } catch (e) { console.warn(e); return null; } }
  snap(cv, live, As, k) {
    this.wantSnap = false;
    for (const r of this.result.length ? this.rec.values() : []) { const p = live.find(q => q.id === r.id); if (!p) continue; const [x0, y0, x1, y1] = As.get(p).box; if (!(x1 > x0 && y1 > y0)) continue;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + (y1 - y0) * 0.05, w = Math.max(x1 - x0, (y1 - y0) / 1.25) * 1.3, h = w * 1.25, sx = Math.max(0, cx - w / 2), sy = Math.max(0, cy - h / 2);
      const c = document.createElement('canvas'); c.width = 240; c.height = 300; try { c.getContext('2d').drawImage(cv, sx, sy, Math.min(w, cv.width - sx), Math.min(h, cv.height - sy), 0, 0, 240, 300); this.snaps[r.id] = c; } catch (e) { console.warn(e); } }
  }
}
