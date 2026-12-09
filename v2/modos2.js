// VISUALES 2 · JUEGOS DE LA PISTA (2): Ninja de frutas, Duelo de Kamehameha, Muro imposible, Caras locas, Simón dice,
// Golpes al ritmo, Tira y afloja, Esquiva, Foto de grupo y Pintores de luz.
// Todos usan el motor de batalla.js (fases, puntos encima de la cabeza, coronas, bocadillos, partículas, repetición, premios,
// podio y Salón de la fama); aquí va solo lo de cada juego: sus reglas, su arte y su marcador.
import { mangaText, PIX, MANGA, outlined, burst, rnd, ease, rgba, shade, fmt, twinkle, glowSprite, drawCard } from './fx2d.js';
import { POSES, RATE, poseSim, drawPoseFig } from './poses.js';
import { stamp } from './modos.js';

const TAU = Math.PI * 2, q = (v, full) => Math.min(1, Math.max(0, (v || 0) / full)), lerp = (a, b, f) => a + (b - a) * f;
const st = g => g.st || (g.st = {});
const rateOf = s => RATE.find(r => s >= r[0]);
// puntas de las manos (dedo índice si se ve la mano; si no, la muñeca)
function handPts(p) { const out = []; for (const [s, w] of [['L', 15], ['R', 16]]) { const h = p.hands[s]; if (h && h.c) out.push({ key: p.id + s, x: h.c[16], y: h.c[17] }); else if (p.vis[w] > 0.4) out.push({ key: p.id + s, x: p.c[w * 2], y: p.c[w * 2 + 1] }); } return out; }
function heart(x, X, Y, r, col) { x.save(); x.translate(X, Y); x.fillStyle = col; x.beginPath(); x.moveTo(0, r * 0.9); x.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.6, -r * 1.1, 0, -r * 0.35); x.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.4, -r * 0.1, 0, r * 0.9); x.fill(); x.lineWidth = Math.max(1, r * 0.18); x.strokeStyle = '#000'; x.stroke(); x.restore(); }
function lives(x, A, y, n, max, k, col = '#ff2d55') { for (let i = 0; i < max; i++) { x.save(); x.globalAlpha = i < n ? 1 : 0.3; heart(x, A.top.x - (max - 1) * 14 * k + i * 28 * k, y + 8 * k, 11 * k, i < n ? col : '#555'); x.restore(); } }
function grayOut(x, A, k, txt = 'FUERA') { const [x0, y0, x1, y1] = A.box; x.save(); x.fillStyle = 'rgba(30,30,40,0.42)'; x.beginPath(); x.roundRect(x0 - 10 * k, y0 - 10 * k, x1 - x0 + 20 * k, y1 - y0 + 20 * k, 14 * k); x.fill(); x.restore(); stamp(x, A.sh[0], (A.sh[1] + A.hp[1]) / 2, Math.max(150 * k, A.sw * 2.4), txt, '#ff2d55', k); }
function blob(x, X, Y, r, col, seed, a = 1) { x.save(); x.globalAlpha = a; x.fillStyle = col; x.beginPath(); const n = 11; for (let i = 0; i <= n; i++) { const an = i / n * TAU, rr = r * (0.7 + 0.45 * Math.abs(Math.sin(seed * 7.3 + i * 2.1))); const px = X + Math.cos(an) * rr, py = Y + Math.sin(an) * rr; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fill();
  for (let i = 0; i < 4; i++) { const an = seed * 3 + i * 1.7, d = r * (1.15 + 0.4 * Math.abs(Math.sin(seed + i))); x.beginPath(); x.arc(X + Math.cos(an) * d, Y + Math.sin(an) * d, r * 0.16 * (1 + (i % 2)), 0, TAU); x.fill(); }
  x.globalAlpha = a * 0.35; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(X - r * 0.3, Y - r * 0.3, r * 0.25, r * 0.13, -0.6, 0, TAU); x.fill(); x.restore(); }
function survivors(b, live, As, txt) { for (const p of live) if (p.g && !p.g.out) { const A = As.get(p); b.say(p, A, txt, { col: '#ffe600', big: true, huge: true, pts: 300, moment: 260 }); b.parts.confettiBurst(A.top.x, A.top.y, 80, b.k || 1); } }
function teamsOf(live, As, W) { const L = [], R = []; for (const p of live) (As.get(p).sh[0] < W / 2 ? L : R).push(p); return [L, R]; }
const teamName = T => T.length ? T.map(p => 'J' + p.id).join('+') : 'CPU';
function vsBanner(x, W, k, t, lName, rName, lCol, rCol, y = 48) {
  mangaText(x, lName, W * 0.3, y * k, 40, k, { fill: lCol, halo: '#000', rot: -0.03 }); mangaText(x, rName, W * 0.7, y * k, 40, k, { fill: rCol, halo: '#000', rot: 0.03 });
  x.save(); x.translate(W / 2, y * k); burst(x, 0, 0, 52 * k, 12, '#ffe600', '#000', t * 0.6, 4 * k, 1); x.restore(); mangaText(x, 'VS', W / 2, y * k, 44, k, { fill: '#ff2d55', shadow: false }); }

// ======================= NINJA DE FRUTAS =======================
const FRUITS = [
  { r: 1.25, rind: ['#4fcf55', '#145c1c'], flesh: '#ff3b4f', seeds: '#1a1a1a', stripes: '#0d3d12', juice: '#ff2d55' },
  { r: 0.85, rind: ['#ffb347', '#d65a00'], flesh: '#ffc04d', juice: '#ff9500', dots: true },
  { r: 0.82, rind: ['#ff4d5e', '#9c0018'], flesh: '#fff2c9', juice: '#ffe9a8', stem: true },
  { r: 0.74, rind: ['#b9844f', '#5e3a17'], flesh: '#8fdc4a', seeds: '#111', juice: '#7fd13b' },
  { r: 0.78, rind: ['#fff36b', '#cdb000'], flesh: '#fffbd0', juice: '#fff36b', dots: true },
  { r: 0.95, rind: ['#a06a3c', '#3e220b'], flesh: '#ffffff', juice: '#f4f4f4' },
];
function drawFruit(x, o, R, t) {
  x.save(); x.translate(o.x, o.y); x.rotate(o.rot);
  if (o.bomb) { const r = R * 0.9, pul = 0.5 + 0.5 * Math.sin(t * 14);
    x.globalCompositeOperation = 'lighter'; x.drawImage(glowSprite('#ff2d55'), -r * 1.8, -r * 1.8, r * 3.6, r * 3.6); x.globalCompositeOperation = 'source-over';
    const g = x.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r); g.addColorStop(0, '#6a6a7a'); g.addColorStop(0.5, '#1d1d24'); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
    x.fillStyle = '#2a2a33'; x.fillRect(-r * 0.25, -r * 1.15, r * 0.5, r * 0.3); x.strokeStyle = '#c9a36b'; x.lineWidth = r * 0.12; x.beginPath(); x.moveTo(0, -r * 1.12); x.quadraticCurveTo(r * 0.3, -r * 1.6, r * 0.55, -r * 1.45); x.stroke();
    x.globalCompositeOperation = 'lighter'; x.drawImage(glowSprite('#ffd000'), r * 0.55 - r * 0.5 * (1 + pul), -r * 1.45 - r * 0.5 * (1 + pul), r * (1 + pul), r * (1 + pul)); x.globalCompositeOperation = 'source-over';
    x.font = MANGA(r * 1.1 / (o.k || 1), o.k || 1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ff2d55'; x.fillText('!', 0, r * 0.08); x.restore(); return; }
  if (o.star) { const r = R * 0.95; x.globalCompositeOperation = 'lighter'; x.drawImage(glowSprite('#ffd000'), -r * 2, -r * 2, r * 4, r * 4); x.globalCompositeOperation = 'source-over';
    x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath();
    const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#fff6b8'); g.addColorStop(0.5, '#ffc928'); g.addColorStop(1, '#a86e00'); x.fillStyle = g; x.fill(); x.lineWidth = r * 0.08; x.strokeStyle = '#5a3a00'; x.stroke(); x.restore(); return; }
  const f = o.f, r = R * f.r, g = x.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, shade(f.rind[0], 0.35)); g.addColorStop(0.55, f.rind[0]); g.addColorStop(1, f.rind[1]);
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
  x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip();
  if (f.stripes) { x.strokeStyle = f.stripes; x.lineWidth = r * 0.14; for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(i * r * 0.38, 0, r * 0.1, r * 1.05, 0, 0, TAU); x.stroke(); } }
  if (f.dots) { x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(Math.cos(i * 2.4) * r * 0.7 * ((i % 4) / 4 + 0.25), Math.sin(i * 2.4) * r * 0.7 * ((i % 4) / 4 + 0.25), r * 0.04, 0, TAU); x.fill(); } }
  x.restore();
  x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(-r * 0.38, -r * 0.42, r * 0.28, r * 0.14, -0.7, 0, TAU); x.fill();
  if (f.stem) { x.fillStyle = '#5e3a17'; x.fillRect(-r * 0.05, -r * 1.15, r * 0.1, r * 0.3); x.fillStyle = '#39b54a'; x.beginPath(); x.ellipse(r * 0.22, -r * 1.05, r * 0.25, r * 0.1, -0.5, 0, TAU); x.fill(); }
  x.lineWidth = Math.max(1, r * 0.05); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.restore();
}
function drawHalf(x, o, R) {
  const f = o.f, r = R * f.r; x.save(); x.translate(o.x, o.y); x.rotate(o.rot); x.globalAlpha = Math.min(1, (o.life - o.age) / 0.4);
  const g = x.createLinearGradient(0, 0, 0, r); g.addColorStop(0, f.rind[0]); g.addColorStop(1, f.rind[1]); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, Math.PI); x.closePath(); x.fill();
  x.fillStyle = f.flesh; x.beginPath(); x.arc(0, 0, r * 0.86, 0, Math.PI); x.closePath(); x.fill();
  if (f.seeds) { x.fillStyle = f.seeds; for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.4, d = r * (0.35 + (i % 3) * 0.15); x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.9, r * 0.05, r * 0.08, a, 0, TAU); x.fill(); } }
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = Math.max(1, r * 0.07); x.beginPath(); x.moveTo(-r * 0.86, 0); x.lineTo(r * 0.86, 0); x.stroke(); x.restore();
}
const ninja = {
  name: 'NINJA DE FRUTAS', title: ['NINJA', 'DE FRUTAS'], go: '¡CORTA!', eventPts: 0, eventFx: false, perSecond: false,
  start(b) { Object.assign(b.ms, { objs: [], halves: [], splats: [], pops: [], spawn: 1, prev: new Map(), trails: new Map() }); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, W = b.W || 1280, H = b.H || 720, R = H * 0.07, G = H * 1.25, t = b.t; if (!ms.objs) this.start(b);
    // lanzar
    if ((ms.spawn -= dt) <= 0) { const n = 1 + Math.floor(Math.random() * Math.min(4, 2 + live.length * 0.5)); ms.spawn = rnd(0.8, 1.5) * (1 - Math.min(0.35, b.pt / 120));
      for (let i = 0; i < n; i++) { const X = rnd(0.12, 0.88) * W, h = rnd(0.45, 0.82) * H, typ = Math.random(); ms.objs.push({ x: X, y: H + R * 1.5, vx: (W / 2 - X) * rnd(0.15, 0.45) + rnd(-60, 60) * k, vy: -Math.sqrt(2 * G * h), rot: rnd(0, TAU), vr: rnd(-4, 4), bomb: typ < 0.12, star: typ > 0.95, f: FRUITS[(Math.random() * FRUITS.length) | 0], k }); } }
    for (const o of ms.objs) { o.vy += G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; }
    ms.objs = ms.objs.filter(o => !o.cut && o.y < H + R * 3);
    for (const h of ms.halves) { h.age += dt; h.vy += G * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; } ms.halves = ms.halves.filter(h => h.age < h.life && h.y < H + R * 3);
    ms.splats = ms.splats.filter(s => t - s.t0 < 2.6); ms.pops = ms.pops.filter(s => t - s.t0 < 0.9);
    // cortes
    for (const p of live) { const g = p.g; if (!g) continue; const A = As.get(p), S = st(g), thr = Math.max(650 * k, 1.8 * A.scale);
      for (const h of handPts(p)) { const pv = ms.prev.get(h.key), tr = ms.trails.get(h.key) || []; tr.push([h.x, h.y, t]); while (tr.length && t - tr[0][2] > 0.16) tr.shift(); ms.trails.set(h.key, tr);
        if (pv && t - pv.t < 0.12 && t > pv.t) { const dx = h.x - pv.x, dy = h.y - pv.y, L = Math.hypot(dx, dy), sp = L / (t - pv.t);
          if (sp > thr && L > 1) for (const o of ms.objs) { if (o.cut) continue; const ux = o.x - pv.x, uy = o.y - pv.y, f = Math.max(0, Math.min(1, (ux * dx + uy * dy) / (L * L))), d = Math.hypot(o.x - (pv.x + dx * f), o.y - (pv.y + dy * f)), r = R * (o.bomb ? 0.9 : o.star ? 0.95 : o.f.r);
            if (d > r * 1.1) continue; o.cut = true; const ang = Math.atan2(dy, dx);
            if (o.bomb) { g.score = Math.max(0, g.score - 30); b.say(p, A, '¡BOOM!', { col: '#ff2d55', big: true, huge: true, moment: 220 }); b.flash = 0.9; b.parts.sparks(o.x, o.y, '#ff7a00', 60, k, 1.6); b.parts.sparks(o.x, o.y, '#555', 30, k, 0.8); b.parts.ring(o.x, o.y, '#ffd000', k, 420, 22); ms.pops.push({ x: o.x, y: o.y, txt: '−30', col: '#ff2d55', t0: t }); continue; }
            const pts = o.star ? 50 : 10; g.score += pts; S.cuts = (S.cuts || 0) + 1; ms.pops.push({ x: o.x, y: o.y, txt: '+' + pts, col: o.star ? '#ffd000' : '#fff', t0: t });
            if (o.star) { b.parts.stars(o.x, o.y, 14, k, 70, '#fff6b8'); b.parts.sparks(o.x, o.y, '#ffd000', 40, k, 1.2); }
            else { const j = o.f.juice; b.parts.sparks(o.x, o.y, j, 26, k, 0.9); ms.splats.push({ x: o.x, y: o.y, r: R * o.f.r * rnd(1.1, 1.6), col: j, seed: Math.random() * 10, t0: t });
              for (const s of [1, -1]) ms.halves.push({ f: o.f, x: o.x, y: o.y, vx: o.vx * 0.5 + Math.cos(ang + s * Math.PI / 2) * 220 * k, vy: o.vy * 0.4 + Math.sin(ang + s * Math.PI / 2) * 220 * k - 120 * k, rot: ang + (s > 0 ? 0 : Math.PI), vr: s * rnd(3, 7), age: 0, life: 1.6 }); }
            const c = S.cmb || (S.cmb = { n: 0, t: -9 }); c.n = t - c.t < 0.35 ? c.n + 1 : 1; c.t = t; } }
        ms.prev.set(h.key, { x: h.x, y: h.y, t }); }
      const c = S.cmb; if (c && c.n >= 3 && t - c.t > 0.35) { const bonus = c.n * 15; S.maxCombo = Math.max(S.maxCombo || 0, c.n); b.say(p, A, `¡COMBO ×${c.n}!`, { col: '#ffe600', big: true, pts: bonus, moment: 100 + c.n * 50 }); c.n = 0; } else if (c && t - c.t > 0.35) c.n = 0; }
    return b.pt >= Math.max(15, P.skRound ?? 40);
  },
  meter: () => null,
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms; if (!ms.objs) return; const R = H * 0.07;
    for (const s of ms.splats) blob(x, s.x, s.y, s.r, s.col, s.seed, 0.55 * Math.max(0, 1 - (t - s.t0) / 2.6));
    for (const h of ms.halves) drawHalf(x, h, R);
    for (const o of ms.objs) drawFruit(x, o, R, t);
    // estelas de las manos: hoja de luz que se afila
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (const p of live) for (const h of handPts(p)) { const tr = ms.trails.get(h.key); if (!tr || tr.length < 2) continue;
      for (let i = 1; i < tr.length; i++) { const f = i / tr.length; x.strokeStyle = rgba(p.col, 0.55 * f); x.lineWidth = (4 + 22 * f) * k; x.beginPath(); x.moveTo(tr[i - 1][0], tr[i - 1][1]); x.lineTo(tr[i][0], tr[i][1]); x.stroke();
        x.strokeStyle = `rgba(255,255,255,${0.9 * f})`; x.lineWidth = (1.5 + 7 * f) * k; x.stroke(); } }
    x.restore();
    for (const s of ms.pops) { const f = (t - s.t0) / 0.9; x.save(); x.globalAlpha = 1 - f; mangaText(x, s.txt, s.x, s.y - f * 60 * k, 30, k, { fill: s.col, shadow: false, scale: ease.outBack(Math.min(1, f * 5)) }); x.restore(); }
  },
};

// ======================= DUELO DE KAMEHAMEHA =======================
const KCOL = ['#28d7ff', '#ffb000'];
function beam(x, P0, P1, col, t, k, w) {
  const dx = P1[0] - P0[0], dy = P1[1] - P0[1], L = Math.hypot(dx, dy); if (L < 2) return; x.save(); x.translate(P0[0], P0[1]); x.rotate(Math.atan2(dy, dx)); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  for (const [ww, c] of [[w * 2.6, rgba(col, 0.16)], [w * 1.6, rgba(col, 0.42)], [w * 0.95, col], [w * 0.42, '#ffffff']]) { x.strokeStyle = c; x.lineWidth = ww * (1 + 0.08 * Math.sin(t * 40)); x.beginPath(); x.moveTo(0, 0);
    for (let s = 0; s <= 1.0001; s += 1 / 20) x.lineTo(s * L, Math.sin(s * 18 - t * 26) * w * 0.12 * Math.sin(s * Math.PI)); x.stroke(); }
  x.setLineDash([w * 0.8, w * 1.6]); x.lineDashOffset = -t * 900 * k; x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = w * 0.18; x.beginPath(); x.moveTo(0, -w * 0.25); x.lineTo(L, -w * 0.25); x.moveTo(0, w * 0.25); x.lineTo(L, w * 0.25); x.stroke(); x.restore();
}
function bolt(x, X, Y, R, col, k) { x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = col; x.lineWidth = 2.5 * k; x.shadowColor = col; x.shadowBlur = 10 * k; for (let j = 0; j < 4; j++) { let a = rnd(0, TAU), px = X, py = Y; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 6; i++) { a += rnd(-0.6, 0.6); px += Math.cos(a) * R / 6; py += Math.sin(a) * R / 6; x.lineTo(px, py); } x.stroke(); } x.restore(); }
const kame = {
  name: 'DUELO DE KAMEHAMEHA', title: ['DUELO DE', 'KAMEHAMEHA'], go: '¡CARGAD!', eventPts: 0, eventFx: false, perSecond: false, endWord: b => b.ms.win === 0 ? '¡GANA LA IZQUIERDA!' : b.ms.win === 1 ? '¡GANA LA DERECHA!' : '¡EMPATE!',
  start(b) { Object.assign(b.ms, { st: 'carga', T: 0, pos: 0, ch: [0, 0], win: -1, e: [0, 0] }); },
  energy(b, T, i, P) { if (!T.length) return (1.3 + 0.5 * Math.sin(b.t * 0.9) + 0.35 * Math.sin(b.t * 2.3 + i)) * Math.max(0.5, P.skSens ?? 1); let s = 0; for (const p of T) s += Math.min(5, p.g ? p.g.E : 0); return s / T.length + 0.25 * (T.length - 1); },
  lead(T, As, side) { return T.length ? T.slice().sort((a, b) => side ? As.get(a).sh[0] - As.get(b).sh[0] : As.get(b).sh[0] - As.get(a).sh[0])[0] : null; },
  hands(p, A, side, W, H) { if (!p) return [side ? W + 60 : -60, H * 0.45]; const c = p.c; if (p.vis[15] > 0.4 && p.vis[16] > 0.4) return [(c[30] + c[32]) / 2, (c[31] + c[33]) / 2]; return [A.sh[0] + (side ? -1 : 1) * A.torso * 0.5, A.sh[1] + A.torso * 0.3]; },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, W = b.W || 1280, H = b.H || 720; if (!ms.st) this.start(b); ms.T += dt; const T2 = teamsOf(live, As, W); ms.teams = T2;
    const e = [this.energy(b, T2[0], 0, P), this.energy(b, T2[1], 1, P)]; ms.e = ms.e.map((v, i) => v + (e[i] - v) * Math.min(1, dt * 4));
    for (const p of live) if (p.g) { p.g.score += Math.min(5, p.g.E) * dt * 6; const S = st(p.g); if (ms.st === 'choque') S.pow = Math.max(S.pow || 0, p.g.E); }
    if (ms.st === 'carga') { for (let i = 0; i < 2; i++) ms.ch[i] = Math.min(1, ms.ch[i] + ms.e[i] * dt * 0.22); if (ms.T > 5.5) { ms.st = 'grito'; ms.T = 0; } return false; }
    if (ms.st === 'grito') { if (ms.T > 1.5) { ms.st = 'choque'; ms.T = 0; ms.pos = (ms.ch[0] - ms.ch[1]) * 0.35; b.flash = 0.8; b.shake = 0.4; } return false; }
    if (ms.st === 'choque') { ms.pos += ((ms.e[0] - ms.e[1]) * 0.17 + rnd(-1, 1) * 0.06) * dt; b.shake = Math.max(b.shake, 0.06 + 0.06 * Math.min(2, Math.abs(ms.e[0] - ms.e[1]))); b.lines = Math.max(b.lines, 0.4);
      if (Math.abs(ms.pos) >= 1 || ms.T > 14) { ms.win = Math.abs(ms.pos) < 0.05 ? 2 : ms.pos > 0 ? 0 : 1; ms.st = 'ko'; ms.T = 0; const lose = ms.win === 0 ? 1 : 0, LP = this.lead(T2[lose], As, lose), HP = this.hands(LP, LP && As.get(LP), lose, W, H);
        b.flash = 1; b.impact(HP[0], HP[1], 1.6); b.parts.sparks(HP[0], HP[1], KCOL[ms.win === 2 ? 0 : ms.win], 90, k, 2); b.parts.ring(HP[0], HP[1], '#ffffff', k, 600, 26); b.parts.confettiBurst(W * (ms.win === 1 ? 0.75 : 0.25), H * 0.8, 120, k);
        for (const [i, T] of T2.entries()) for (const p of T) if (p.g) b.say(p, As.get(p), ms.win === 2 ? '¡EMPATE!' : i === ms.win ? '¡VICTORIA!' : '¡K.O.!', { col: i === ms.win ? '#ffe600' : '#ff2d55', big: true, pts: ms.win === 2 ? 250 : i === ms.win ? 500 : 100, moment: i === ms.win ? 300 : 0 }); }
      return false; }
    return ms.T > 2.8;
  },
  auraOf(b, p) { const ms = b.ms; if (!ms.teams) return undefined; const i = ms.teams[0].includes(p) ? 0 : 1; if (ms.st === 'ko') return i === ms.win ? ['#ffe600', 1, 0] : null; return [KCOL[i], 0.35 + ms.ch[i] * 0.85, 1]; },
  meter(b, p) { const ms = b.ms; if (!ms.teams) return null; const i = ms.teams[0].includes(p) ? 0 : 1; return { f: ms.st === 'carga' ? ms.ch[i] : Math.min(1, (p.g ? p.g.E : 0) / 4), col: KCOL[i] }; },
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms; if (!ms.teams) return; const L = [this.lead(ms.teams[0], As, 0), this.lead(ms.teams[1], As, 1)], HP = L.map((p, i) => this.hands(p, p && As.get(p), i, W, H));
    // bolas de energía en las manos
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) { const r = (30 + 70 * ms.ch[i]) * k * (1 + 0.08 * Math.sin(t * 20 + i)); x.drawImage(glowSprite(KCOL[i]), HP[i][0] - r * 1.6, HP[i][1] - r * 1.6, r * 3.2, r * 3.2); x.drawImage(glowSprite('#ffffff'), HP[i][0] - r * 0.6, HP[i][1] - r * 0.6, r * 1.2, r * 1.2);
      if (ms.st === 'carga' && Math.random() < ms.ch[i]) bolt(x, HP[i][0], HP[i][1], r * 1.8, KCOL[i], k); }
    x.restore();
    if (ms.st === 'choque' || ms.st === 'ko') { const u = (ms.pos + 1) / 2, C = [lerp(HP[0][0], HP[1][0], u), lerp(HP[0][1], HP[1][1], u)], w = 26 * k;
      if (ms.st === 'choque' || ms.win !== 1) beam(x, HP[0], C, KCOL[0], t, k, w * (0.8 + 0.4 * ms.ch[0])); if (ms.st === 'choque' || ms.win !== 0) beam(x, HP[1], C, KCOL[1], t + 1, k, w * (0.8 + 0.4 * ms.ch[1]));
      if (ms.st === 'choque') { x.save(); x.globalCompositeOperation = 'lighter'; const r = (90 + 25 * Math.sin(t * 30)) * k; x.drawImage(glowSprite(KCOL[0]), C[0] - r * 1.6, C[1] - r * 1.4, r * 2.6, r * 2.8); x.drawImage(glowSprite(KCOL[1]), C[0] - r, C[1] - r * 1.4, r * 2.6, r * 2.8);
        x.drawImage(glowSprite('#ffffff'), C[0] - r * 0.7, C[1] - r * 0.7, r * 1.4, r * 1.4); x.restore(); bolt(x, C[0], C[1], r * 1.6, '#ffffff', k); if (Math.random() < 0.6) b.parts.sparks(C[0], C[1], Math.random() < 0.5 ? KCOL[0] : KCOL[1], 3, k, 1.1); } }
  },
  hud(b, x, live, W, H, k, t) {
    const ms = b.ms; if (!ms.teams) return; vsBanner(x, W, k, t, teamName(ms.teams[0]), teamName(ms.teams[1]), KCOL[0], KCOL[1]);
    const bw = W * 0.34, by = 84 * k; x.save();
    for (let i = 0; i < 2; i++) { const bx = i ? W / 2 + 30 * k : W / 2 - 30 * k - bw, f = ms.st === 'carga' || ms.st === 'grito' ? ms.ch[i] : Math.min(1, ms.e[i] / 4); x.fillStyle = 'rgba(0,0,0,0.7)'; x.beginPath(); x.roundRect(bx - 3 * k, by - 3 * k, bw + 6 * k, 20 * k, 10 * k); x.fill();
      x.shadowColor = KCOL[i]; x.shadowBlur = 14 * k; x.fillStyle = KCOL[i]; x.beginPath(); i ? x.roundRect(bx, by, bw * f, 14 * k, 7 * k) : x.roundRect(bx + bw * (1 - f), by, bw * f, 14 * k, 7 * k); x.fill(); x.shadowBlur = 0; }
    x.restore();
    if (ms.st === 'carga') mangaText(x, '¡CARGAD ENERGÍA! ¡MOVEOS!', W / 2, H * 0.24, 46, k, { fill: '#ffffff', fill2: '#9fe8ff', halo: '#000', scale: 1 + 0.04 * Math.sin(t * 10) });
    if (ms.st === 'grito') { const sy = ['¡KA…', 'ME…', 'HA…', 'ME…', '¡HAAAA!'], i = Math.min(4, Math.floor(ms.T / 0.3)); mangaText(x, sy[i], W / 2, H * 0.3, i === 4 ? 110 : 80, k, { fill: '#ffe600', fill2: '#ff7a00', halo: '#fff', scale: ease.outBack(Math.min(1, (ms.T % 0.3) / 0.15)), rot: -0.05 }); }
    if (ms.st === 'choque') { const bw2 = W * 0.56, y = H - 44 * k, cx = W / 2 + ms.pos * bw2 / 2; x.save(); x.fillStyle = 'rgba(0,0,0,0.7)'; x.beginPath(); x.roundRect(W / 2 - bw2 / 2 - 6 * k, y - 15 * k, bw2 + 12 * k, 30 * k, 15 * k); x.fill();
      x.shadowBlur = 16 * k; x.shadowColor = KCOL[0]; x.fillStyle = KCOL[0]; x.fillRect(W / 2 - bw2 / 2, y - 8 * k, cx - (W / 2 - bw2 / 2), 16 * k); x.shadowColor = KCOL[1]; x.fillStyle = KCOL[1]; x.fillRect(cx, y - 8 * k, W / 2 + bw2 / 2 - cx, 16 * k); x.shadowBlur = 0;
      x.fillStyle = '#fff'; for (const s of [-1, 1]) x.fillRect(W / 2 + s * bw2 / 2 - 2 * k, y - 15 * k, 4 * k, 30 * k); x.globalCompositeOperation = 'lighter'; x.drawImage(glowSprite('#ffffff'), cx - 34 * k, y - 34 * k, 68 * k, 68 * k); x.restore(); bolt(x, cx, y, 40 * k, '#ffffff', k); mangaText(x, '¡EMPUJAD!', W / 2, H * 0.22, 52, k, { fill: '#fff', halo: '#ff2d55', scale: 1 + 0.06 * Math.sin(t * 16) }); }
    if (ms.st === 'ko' && ms.win !== 2) mangaText(x, 'K.O.', W / 2, H * 0.45, 170, k, { fill: '#ff2d55', fill2: '#7a0010', halo: '#fff', scale: ease.outElastic(Math.min(1, ms.T / 0.8)), rot: -0.08 });
  },
};

// ======================= MURO IMPOSIBLE =======================
function figPts(cx, cy, s, pose) { const sh = [[cx - 0.2 * s, cy - 0.22 * s], [cx + 0.2 * s, cy - 0.22 * s]], hp = [[cx - 0.12 * s, cy + 0.22 * s], [cx + 0.12 * s, cy + 0.22 * s]], L = [0.27, 0.25, 0.27, 0.25, 0.32, 0.3, 0.32, 0.3].map(f => f * s), def = [100, 100, 80, 80, 95, 90, 85, 90];
  const go = (o, i) => { const a = (pose.a[i] ?? def[i]) * Math.PI / 180; return [o[0] + Math.cos(a) * L[i], o[1] + Math.sin(a) * L[i]]; }; const p = []; p[0] = go(sh[0], 0); p[1] = go(p[0], 1); p[2] = go(sh[1], 2); p[3] = go(p[2], 3); p[4] = go(hp[0], 4); p[5] = go(p[4], 5); p[6] = go(hp[1], 6); p[7] = go(p[6], 7);
  return { sh, hp, p, head: [cx, cy - 0.42 * s] }; }
function figPath(x, F, s, wid, head) { x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = wid; x.beginPath(); x.moveTo(F.sh[0][0], F.sh[0][1]); x.lineTo(F.sh[1][0], F.sh[1][1]); x.lineTo(F.hp[1][0], F.hp[1][1]); x.lineTo(F.hp[0][0], F.hp[0][1]); x.closePath();
  for (const [o, a, c] of [[F.sh[0], 0, 1], [F.sh[1], 2, 3], [F.hp[0], 4, 5], [F.hp[1], 6, 7]]) { x.moveTo(o[0], o[1]); x.lineTo(F.p[a][0], F.p[a][1]); x.lineTo(F.p[c][0], F.p[c][1]); } x.stroke(); x.fill();
  x.beginPath(); x.arc(F.head[0], F.head[1], head, 0, TAU); x.fill(); }
let brickPat = null;
function bricks(x, k) { if (brickPat) return brickPat; const c = document.createElement('canvas'), w = Math.round(80 * k), h = Math.round(40 * k); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#3a0f63'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = Math.max(1, 3 * k); g.strokeRect(0, 0, w, h / 2); g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2, h); g.moveTo(0, h); g.lineTo(w, h); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(2, 2, w - 4, 4); brickPat = x.createPattern(c, 'repeat'); return brickPat; }
const muro = {
  name: 'MURO IMPOSIBLE', title: ['MURO', 'IMPOSIBLE'], go: '¡ENCAJA!', eventPts: 0, eventFx: false, perSecond: false,
  start(b) { Object.assign(b.ms, { pose: null, T: 0, n: 0, gap: 0.6, wc: null, last: -1, after: 0 }); },
  next(b, P) { const ms = b.ms; let i; do i = (Math.random() * POSES.length) | 0; while (i === ms.last); ms.last = i; ms.pose = POSES[i]; ms.T = 0; ms.n++; ms.dur = Math.max(3, (P.skPoseT ?? 4) * 1.2); ms.judged = false; },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, N = Math.max(3, Math.round(P.skPoses ?? 8)); if (ms.T == null) this.start(b);
    if (!ms.pose) { ms.gap -= dt; if (ms.gap <= 0) this.next(b, P); return false; }
    ms.T += dt; const per = new Float32Array(8);
    for (const p of live) { const g = p.g; if (!g) continue; const s = poseSim(p, ms.pose, per); g.sim = (g.sim ?? s) + (s - (g.sim ?? s)) * Math.min(1, dt * 8); }
    if (!ms.judged && ms.T >= ms.dur) { ms.judged = true; b.shake = 0.35; b.flash = 0.4;
      for (const p of live) { const g = p.g, A = As.get(p); if (!g) continue; const s = g.sim || 0, R = rateOf(s), S = st(g);
        if (R[2] >= 200) { S.passes = (S.passes || 0) + 1; b.say(p, A, R[1] === '¡PERFECTO!' ? '¡PERFECTO!' : '¡PASA!', { col: R[3], big: true, pts: R[2], moment: R[2] === 300 ? 260 : 0 }); b.parts.shards(A.sh[0], A.sh[1], '#b46bff', 30, k, 1.3); }
        else { b.say(p, A, '¡PLAF!', { col: '#ff2d55', big: true, pts: R[2] / 2, moment: 180 }); S.hit = b.t; b.parts.shards(A.sh[0], A.sh[1], '#3a0f63', 40, k, 0.9); } } }
    if (ms.T >= ms.dur + 0.5) { if (ms.n >= N) return true; ms.pose = null; ms.gap = 0.6; }
    return false;
  },
  meter(b, p) { const s = Math.min(1, p.g.sim || 0); return { f: s, col: s > 0.86 ? '#ffe600' : s > 0.72 ? '#39ff14' : s > 0.55 ? '#00f0ff' : '#ff2d55', label: Math.round(s * 100) + '%', mark: 0.72 }; },
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms; if (!ms.pose) return; const u = ms.T / ms.dur, sc = u <= 1 ? 0.16 + 0.84 * ease.inCubic(u) : 1 + (u - 1) * ms.dur * 1.8, al = u <= 1 ? Math.min(1, u * 6) : Math.max(0, 1 - (ms.T - ms.dur) / 0.5);
    if (!ms.wc || ms.wc.width !== W || ms.wc.height !== H) { ms.wc = document.createElement('canvas'); ms.wc.width = W; ms.wc.height = H; }
    const w = ms.wc.getContext('2d'); w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, W, H); w.fillStyle = bricks(w, k); w.fillRect(0, 0, W, H);
    const vg = w.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(255,61,240,0.18)'); vg.addColorStop(1, 'rgba(0,0,0,0.4)'); w.fillStyle = vg; w.fillRect(0, 0, W, H);
    w.strokeStyle = '#00f0ff'; w.lineWidth = 10 * k; w.strokeRect(5 * k, 5 * k, W - 10 * k, H - 10 * k);
    const figs = live.filter(p => p.g).map(p => { const A = As.get(p), s = Math.max(60 * k, A.torso / 0.44); return { F: figPts(A.sh[0], (A.sh[1] + A.hp[1]) / 2, s, ms.pose), s }; });
    if (!figs.length) figs.push({ F: figPts(W / 2, H * 0.55, H * 0.55, ms.pose), s: H * 0.55 });
    for (const { F, s } of figs) { w.fillStyle = w.strokeStyle = '#00f0ff'; w.shadowColor = '#00f0ff'; w.shadowBlur = 18 * k; figPath(w, F, s, s * 0.17 + 14 * k, s * 0.12 + 7 * k); w.shadowBlur = 0; }
    w.globalCompositeOperation = 'destination-out'; for (const { F, s } of figs) { w.fillStyle = w.strokeStyle = '#000'; figPath(w, F, s, s * 0.17, s * 0.12); }
    w.globalCompositeOperation = 'source-over'; mangaText(w, ms.pose.name, W / 2, H * 0.1, 64, k, { fill: '#ffe600', fill2: '#ff7a00', halo: '#000' });
    x.save(); x.globalAlpha = al * 0.9; x.translate(W / 2, H / 2); x.scale(sc, sc); x.translate(-W / 2, -H / 2); x.drawImage(ms.wc, 0, 0); x.restore();
    if (u < 1) { x.save(); x.font = PIX(12, k); x.textAlign = 'left'; outlined(x, `MURO ${ms.n}/${Math.max(3, Math.round(b.P ? b.P.skPoses ?? 8 : 8))}`, 24 * k, 30 * k, '#bff6ff', '#000', 4 * k); x.restore(); }
  },
  hud(b, x, live, W, H, k, t, P) { b.P = P; b.ranking(x, live, W, k, t); },
};

// ======================= CARAS LOCAS =======================
const FACES = [
  { n: '¡SORPRESA!', bs: { jawOpen: 0.8, browInnerUp: 0.9, browOuterUpLeft: 0.9, browOuterUpRight: 0.9, eyeWideLeft: 0.9, eyeWideRight: 0.9 }, f: b => 0.45 * q(b.jawOpen, 0.45) + 0.35 * q((b.browInnerUp + (b.browOuterUpLeft + b.browOuterUpRight) / 2) / 2, 0.45) + 0.2 * q((b.eyeWideLeft + b.eyeWideRight) / 2, 0.3) },
  { n: '¡BESITO!', bs: { mouthPucker: 1 }, f: b => 0.8 * q(b.mouthPucker, 0.55) + 0.2 * (1 - q(b.jawOpen, 0.3)) },
  { n: '¡GUIÑO!', bs: { eyeBlinkLeft: 1, mouthSmileLeft: 0.5, mouthSmileRight: 0.5 }, f: b => q(Math.abs((b.eyeBlinkLeft || 0) - (b.eyeBlinkRight || 0)), 0.45) },
  { n: '¡SONRISA GIGANTE!', bs: { mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 0.35 }, f: b => 0.8 * q(((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, 0.65) + 0.2 * q(b.jawOpen, 0.2) },
  { n: '¡ENFADADO!', bs: { browDownLeft: 1, browDownRight: 1, mouthFrownLeft: 0.6, mouthFrownRight: 0.6 }, f: b => 0.65 * q(((b.browDownLeft || 0) + (b.browDownRight || 0)) / 2, 0.45) + 0.35 * q(((b.noseSneerLeft || 0) + (b.noseSneerRight || 0) + (b.mouthFrownLeft || 0) + (b.mouthFrownRight || 0)) / 2, 0.35) },
  { n: '¡CARA DE PEZ!', bs: { mouthFunnel: 1, mouthPucker: 0.6, cheekPuff: 0.5 }, f: b => 0.6 * q(b.mouthFunnel, 0.45) + 0.4 * q(b.mouthPucker, 0.5) },
  { n: '¡QUÉ PENA!', bs: { mouthFrownLeft: 1, mouthFrownRight: 1, browInnerUp: 1 }, f: b => 0.5 * q(((b.mouthFrownLeft || 0) + (b.mouthFrownRight || 0)) / 2, 0.35) + 0.5 * q(b.browInnerUp, 0.5) },
  { n: '¡BOCAZA!', bs: { jawOpen: 1 }, f: b => q(b.jawOpen, 0.7) },
  { n: '¡CARA DE PÓKER!', bs: {}, f: b => 1 - Math.max(q(((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, 0.35), q(b.jawOpen, 0.35), q(b.browInnerUp, 0.6), q(b.mouthPucker, 0.6)) },
];
// cara de dibujo que imita los 52 gestos (la del jugador y la del objetivo)
export function drawEmoji(x, X, Y, r, b, k, col = '#ffd23f') {
  const g0 = v => b[v] || 0, puff = g0('cheekPuff'), sm = (g0('mouthSmileLeft') + g0('mouthSmileRight')) / 2, fr = (g0('mouthFrownLeft') + g0('mouthFrownRight')) / 2, op = g0('jawOpen'), pk = Math.max(g0('mouthPucker'), g0('mouthFunnel'));
  x.save(); x.translate(X, Y); x.scale(1 + puff * 0.14, 1);
  const g = x.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.7, col); g.addColorStop(1, shade(col, -0.35)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.lineWidth = r * 0.07; x.strokeStyle = '#3a2200'; x.stroke();
  if (puff > 0.2 || sm > 0.4) { x.fillStyle = 'rgba(255,90,120,0.45)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * 0.55, r * 0.25, r * 0.17, r * 0.1, 0, 0, TAU); x.fill(); } }
  for (const s of [-1, 1]) { const bl = g0(s < 0 ? 'eyeBlinkRight' : 'eyeBlinkLeft'), wd = g0(s < 0 ? 'eyeWideRight' : 'eyeWideLeft'), ex = s * r * 0.34, ey = -r * 0.12, eh = r * 0.2 * (1 + wd * 0.6) * Math.max(0.08, 1 - bl);
    if (bl > 0.6) { x.strokeStyle = '#2a1500'; x.lineWidth = r * 0.07; x.beginPath(); x.arc(ex, ey - r * 0.02, r * 0.13, 0.2, Math.PI - 0.2); x.stroke(); }
    else { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, r * 0.14 * (1 + wd * 0.3), eh, 0, 0, TAU); x.fill(); x.lineWidth = r * 0.04; x.strokeStyle = '#2a1500'; x.stroke(); x.fillStyle = '#2a1500'; x.beginPath(); x.arc(ex, ey + eh * 0.15, r * 0.07, 0, TAU); x.fill(); }
    const inn = g0('browInnerUp'), out = g0(s < 0 ? 'browOuterUpRight' : 'browOuterUpLeft'), dn = g0(s < 0 ? 'browDownRight' : 'browDownLeft'), by = ey - r * 0.34;
    x.strokeStyle = '#2a1500'; x.lineWidth = r * 0.08; x.lineCap = 'round'; x.beginPath(); x.moveTo(ex - s * r * 0.17, by + dn * r * 0.14 - inn * r * 0.16); x.lineTo(ex + s * r * 0.17, by - dn * r * 0.04 - out * r * 0.14); x.stroke(); }
  // boca
  const my = r * 0.42; x.fillStyle = '#5a0a14'; x.strokeStyle = '#2a0006'; x.lineWidth = r * 0.06;
  if (pk > 0.4) { x.beginPath(); x.ellipse(0, my, r * (0.1 + op * 0.05), r * (0.12 + op * 0.1), 0, 0, TAU); x.fillStyle = '#ff4d6d'; x.fill(); x.stroke(); x.fillStyle = '#5a0a14'; x.beginPath(); x.ellipse(0, my, r * 0.04, r * 0.06, 0, 0, TAU); x.fill(); }
  else { const w = r * (0.32 + sm * 0.2), h = r * (0.04 + op * 0.42), cy = my - sm * r * 0.12 + fr * r * 0.1, ce = cy - sm * r * 0.1 + fr * r * 0.14;
    x.beginPath(); x.moveTo(-w, ce); x.quadraticCurveTo(0, cy + h + sm * r * 0.2 - fr * r * 0.2, w, ce); x.quadraticCurveTo(0, cy - h * 0.2 + fr * r * 0.12, -w, ce); x.closePath(); x.fill(); x.stroke();
    if (sm > 0.35 && op > 0.12) { x.fillStyle = '#fff'; x.fillRect(-w * 0.55, ce - r * 0.01, w * 1.1, r * 0.08); } }
  x.restore();
}
const caras = {
  name: 'CARAS LOCAS', title: ['CARAS', 'LOCAS'], go: '¡HAZ CARAS!', eventPts: 0, eventFx: false, perSecond: false, faces: true,
  start(b) { Object.assign(b.ms, { face: null, T: 0, n: 0, last: -1 }); },
  next(b, P) { const ms = b.ms; let i; do i = (Math.random() * FACES.length) | 0; while (i === ms.last); ms.last = i; ms.face = FACES[i]; ms.T = 0; ms.n++; ms.dur = Math.max(2.5, P.skPoseT ?? 4); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, N = Math.max(3, Math.round(P.skPoses ?? 8)); if (ms.T == null) this.start(b); if (!ms.face) this.next(b, P); ms.T += dt;
    for (const p of live) { const g = p.g; if (!g || !p.bs) continue; const s = ms.face.f(p.bs); g.sim = (g.sim ?? s) + (s - (g.sim ?? s)) * Math.min(1, dt * 8); if (g.sim > 0.72 && g.fastT == null) g.fastT = ms.T;
      const S = st(g); let ex = 0; for (const v of Object.values(p.bs)) ex += v; S.expr = (S.expr || 0) + ex * dt * 0.1; }
    if (ms.T < ms.dur) return false;
    b.flash = 1; for (const p of live) { const g = p.g, A = As.get(p); if (!g) continue; const s = g.sim || 0, R = rateOf(s), fast = g.fastT != null ? Math.max(0, 1 - g.fastT / ms.dur) : 0;
      g.pstreak = R[2] >= 200 ? (g.pstreak || 0) + 1 : 0; const mul = 1 + Math.min(3, Math.floor(g.pstreak / 2)); if (R[2] === 300) g.perfect = (g.perfect || 0) + 1;
      b.say(p, A, R[1], { col: R[3], big: R[4], pts: (R[2] + (R[2] ? Math.round(fast * 100) : 0)) * mul, mul, moment: R[2] === 300 ? 280 : 0 }); g.fastT = null; }
    if (ms.n >= N) return true; this.next(b, P); return false;
  },
  meter(b, p) { const s = Math.min(1, p.g.sim || 0); return { f: s, col: s > 0.86 ? '#ffe600' : s > 0.72 ? '#39ff14' : s > 0.55 ? '#00f0ff' : '#ff2d55', label: Math.round(s * 100) + '%' }; },
  mul(b, p) { return 1 + Math.min(3, Math.floor((p.g.pstreak || 0) / 2)); },
  drawWorld(b, x, live, As, W, H, k, t) { for (const p of live) if (p.bs) { const A = As.get(p), r = Math.max(28 * k, A.head.r * 0.75), side = A.head.x < W * 0.75 ? 1 : -1; const ex = A.head.x + side * A.head.r * 2.1; drawEmoji(x, ex, A.head.y, r, p.bs, k); x.save(); x.strokeStyle = p.col; x.lineWidth = 4 * k; x.shadowColor = p.col; x.shadowBlur = 12 * k; x.beginPath(); x.arc(ex, A.head.y, r * 1.12, 0, TAU); x.stroke(); x.restore(); } },
  hud(b, x, live, W, H, k, t, P) {
    const ms = b.ms; if (!ms.face) return; const N = Math.max(3, Math.round(P.skPoses ?? 8)), pop = ease.outBack(Math.min(1, ms.T / 0.3)), r = Math.min(H * 0.13, 95 * k);
    x.save(); x.translate(W / 2, 22 * k + r * 1.2); x.scale(pop, pop); const cw = r * 2.6, ch = r * 2.5; const g = x.createLinearGradient(0, -ch / 2, 0, ch / 2); g.addColorStop(0, 'rgba(60,0,80,0.92)'); g.addColorStop(1, 'rgba(10,0,30,0.92)'); x.fillStyle = g; x.beginPath(); x.roundRect(-cw / 2, -ch / 2, cw, ch, 18 * k); x.fill(); x.strokeStyle = '#ff3df0'; x.lineWidth = 3 * k; x.stroke();
    drawEmoji(x, 0, -r * 0.05, r, ms.face.bs, k); const f = Math.max(0, 1 - ms.T / ms.dur); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(-cw * 0.4, ch / 2 - 18 * k, cw * 0.8, 8 * k); x.fillStyle = f < 0.25 ? '#ff2d55' : '#00f0ff'; x.fillRect(-cw * 0.4, ch / 2 - 18 * k, cw * 0.8 * f, 8 * k);
    x.font = PIX(9, k); x.textAlign = 'center'; outlined(x, `CARA ${ms.n}/${N}`, 0, -ch / 2 + 14 * k, '#ffe600', '#000', 3 * k); x.restore();
    mangaText(x, ms.face.n, W / 2, 22 * k + r * 2.6 + 30 * k, 42, k, { fill: '#ffe600', fill2: '#ff7a00', rot: -0.04, scale: pop }); b.ranking(x, live, W, k, t);
    if (!live.length) { x.font = PIX(12, k); x.textAlign = 'center'; outlined(x, '¡ACERCAOS AL MÓVIL PARA QUE SE VEAN LAS CARAS!', W / 2, H * 0.85, '#fff', '#000', 4 * k); }
  },
};

// ======================= SIMÓN DICE =======================
const near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
const wr = (p, i) => p.vis[i] > 0.4 ? [p.c[i * 2], p.c[i * 2 + 1]] : null;
const ORD = [
  { t: 'MANOS ARRIBA', pose: POSES[7], ok: (p, A) => { const a = wr(p, 15), c = wr(p, 16); return a && c && a[1] < A.top.y && c[1] < A.top.y; } },
  { t: 'MANOS A LA CABEZA', pose: POSES[8], ok: (p, A) => { const a = wr(p, 15), c = wr(p, 16), h = [A.head.x, A.head.y]; return a && c && near(a, h, A.head.r * 2.2) && near(c, h, A.head.r * 2.2); } },
  { t: 'MANOS EN LA CINTURA', pose: { a: [120, 30, 60, 150, null, null, null, null] }, ok: (p, A) => { const a = wr(p, 15), c = wr(p, 16); return a && c && Math.abs(a[1] - A.hp[1]) < A.torso * 0.35 && Math.abs(c[1] - A.hp[1]) < A.torso * 0.35 && Math.abs(a[0] - c[0]) > A.sw * 0.8; } },
  { t: 'BRAZOS EN CRUZ', pose: POSES[3], ok: p => poseSim(p, POSES[3], new Float32Array(8)) > 0.72 },
  { t: 'AGÁCHATE', pose: null, ok: (p, A, g) => g.base != null && p.c[1] > g.base + A.torso * 0.35 },
  { t: 'SALTA', pose: null, ok: (p, A, g, b) => g.jumpT != null && b.t - g.jumpT < (b.ms.T || 0) + 0.1 },
  { t: 'TÓCATE LOS HOMBROS', pose: null, ok: (p, A) => { const a = wr(p, 15), c = wr(p, 16), s1 = wr(p, 11), s2 = wr(p, 12), R = A.sw * 0.5; return a && c && s1 && s2 && (near(a, s1, R) || near(a, s2, R)) && (near(c, s1, R) || near(c, s2, R)); } },
  { t: 'APLAUDE POR ENCIMA DE LA CABEZA', pose: null, ok: (p, A) => { const a = wr(p, 15), c = wr(p, 16); return a && c && a[1] < A.head.y && c[1] < A.head.y && near(a, c, A.torso * 0.5); } },
  { t: 'BAILA', pose: null, ok: (p, A, g) => g.E > 1.8 },
];
function mascot(x, X, Y, r, t, talk, k) { x.save(); x.translate(X, Y + Math.sin(t * 3) * r * 0.05);
  const g = x.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, '#d9a7ff'); g.addColorStop(0.7, '#8e3dff'); g.addColorStop(1, '#3d0a7a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.lineWidth = r * 0.07; x.strokeStyle = '#1a0033'; x.stroke();
  for (const s of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(s * r * 0.33, -r * 0.15, r * 0.2, r * 0.25, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#1a0033'; x.beginPath(); x.arc(s * r * 0.3 + Math.sin(t) * r * 0.04, -r * 0.1, r * 0.09, 0, TAU); x.fill(); }
  const o = talk ? 0.1 + 0.18 * Math.abs(Math.sin(t * 18)) : 0.05; x.fillStyle = '#2a0006'; x.beginPath(); x.ellipse(0, r * 0.45, r * 0.28, r * o, 0, 0, TAU); x.fill();
  x.fillStyle = '#ffd000'; x.beginPath(); x.moveTo(-r * 0.4, -r * 0.85); x.lineTo(-r * 0.3, -r * 1.25); x.lineTo(-r * 0.1, -r * 0.95); x.lineTo(0, -r * 1.35); x.lineTo(r * 0.1, -r * 0.95); x.lineTo(r * 0.3, -r * 1.25); x.lineTo(r * 0.4, -r * 0.85); x.closePath(); x.fill(); x.stroke(); x.restore(); }
const simon = {
  name: 'SIMÓN DICE', title: ['SIMÓN', 'DICE'], go: '¡ATENTOS!', eventPts: 0, eventFx: false, perSecond: false, endWord: '¡FIN!',
  start(b, P, live) { Object.assign(b.ms, { stt: 'normal', T: 0, n: 0, lives: new Map(), players: live.length, cmd: null, simon: true }); for (const p of live) b.ms.lives.set(p.id, 2); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms; if (!ms.lives) this.start(b, P, live); ms.T += dt; const N = Math.max(6, Math.round((P.skPoses ?? 8) * 1.5));
    for (const p of live) { if (!ms.lives.has(p.id)) ms.lives.set(p.id, ms.n ? 0 : 2); if (p.g) { p.g.lives = ms.lives.get(p.id); p.g.out = p.g.lives <= 0; } }
    if (ms.stt === 'normal') { for (const p of live) if (p.g) p.g.base = p.g.base == null || ms.T < 0.3 ? p.c[1] : Math.min(p.g.base + dt * As.get(p).torso * 0.1, p.c[1]);
      if (ms.T > 1.3) { let c; do c = ORD[(Math.random() * ORD.length) | 0]; while (c === ms.cmd); ms.cmd = c; ms.simon = ms.n < 1 || Math.random() < 0.68; ms.stt = 'orden'; ms.T = 0; ms.win = Math.max(1.8, 3.2 - ms.n * 0.12); for (const p of live) if (p.g) { p.g.did = 0; } }
      return false; }
    for (const p of live) { const g = p.g; if (!g || g.out) continue; if (ms.cmd.ok(p, As.get(p), g, b)) g.did += dt; }
    if (ms.T < ms.win) return false;
    for (const p of live) { const g = p.g; if (!g || g.out) continue; const A = As.get(p), did = g.did > 0.25 || (ms.cmd.t === 'SALTA' && g.did > 0), S = st(g);
      if (ms.simon && did) b.say(p, A, '¡BIEN!', { col: '#39ff14', pts: 100 });
      else if (!ms.simon && !did) { S.traps = (S.traps || 0) + 1; b.say(p, A, '¡ATENTO!', { col: '#00f0ff', pts: 150 }); }
      else { const l = ms.lives.get(p.id) - 1; ms.lives.set(p.id, l); g.lives = l; b.say(p, A, ms.simon ? '¡TARDE!' : '¡TE PILLÉ!', { col: '#ff2d55', big: true, huge: l <= 0, moment: ms.simon ? 120 : 200 }); if (l <= 0) g.out = true; } }
    ms.n++; ms.stt = 'normal'; ms.T = 0; const alive = [...ms.lives.values()].filter(l => l > 0).length, over = (ms.players >= 2 && alive <= 1) || alive === 0 || ms.n >= N;
    if (over) survivors(b, live, As, '¡GANADOR!'); return over;
  },
  rankKey(b, p) { return (p.g && !p.g.out ? 1 : 0) * 1e6 + (p.g ? p.g.lives || 0 : 0) * 1e4; },
  recKey(r) { return (r.out ? 0 : 1) * 1e6; },
  meter: () => null,
  overhead(b, x, p, A, k, t, y) { lives(x, A, y + 4 * k, p.g ? p.g.lives ?? 2 : 0, 2, k); },
  drawWorld(b, x, live, As, W, H, k) { for (const p of live) if (p.g && p.g.out) grayOut(x, As.get(p), k, 'FUERA'); },
  hud(b, x, live, W, H, k, t) {
    const ms = b.ms; b.ranking(x, live, W, k, t, 'QUEDAN', p => p.g && !p.g.out ? `${p.g.lives} ${p.g.lives === 1 ? 'VIDA' : 'VIDAS'}` : 'FUERA');
    const r = Math.min(H * 0.1, 70 * k), mx = 30 * k + r, my = H * 0.2; mascot(x, mx, my, r, t, ms.stt === 'orden' && ms.T < 0.8, k);
    if (ms.stt === 'orden' && ms.cmd) { const pop = ease.outBack(Math.min(1, ms.T / 0.25)), bx = mx + r * 1.3, bw = W * 0.58, bh = r * 1.9, tx = bx + bw * (ms.cmd.pose ? 0.43 : 0.5);
      x.save(); x.translate(bx + bw / 2, my); x.scale(pop, pop); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 4 * k; x.beginPath(); x.roundRect(-bw / 2, -bh / 2, bw, bh, 24 * k); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(-bw / 2 + 4 * k, -8 * k); x.lineTo(-bw / 2 - 30 * k, 4 * k); x.lineTo(-bw / 2 + 4 * k, 18 * k); x.fill(); x.stroke(); x.restore();
      if (ms.simon) mangaText(x, 'SIMÓN DICE:', tx, my - bh * 0.22, 30, k, { fill: '#ff3df0', shadow: false, lw: 4, scale: pop });
      mangaText(x, `¡${ms.cmd.t}!`, tx, my + (ms.simon ? bh * 0.16 : 0), ms.cmd.t.length > 20 ? 28 : 38, k, { fill: '#111', fill2: '#333', stroke: '#fff', shadow: false, lw: 3, scale: pop });
      if (ms.cmd.pose) { x.save(); x.translate(bx + bw * 0.87, my); x.scale(pop, pop); drawPoseFig(x, 0, 0, bh * 0.8, ms.cmd.pose, '#111', k); x.restore(); }
      const f = Math.max(0, 1 - ms.T / ms.win); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(bx, my + bh / 2 + 10 * k, bw, 10 * k); x.fillStyle = f < 0.3 ? '#ff2d55' : '#ffe600'; x.fillRect(bx, my + bh / 2 + 10 * k, bw * f, 10 * k); }
    else mangaText(x, '¡POSICIÓN NORMAL!', mx + r * 1.3 + W * 0.25, my, 34, k, { fill: '#fff', fill2: '#ccc' });
  },
};

// ======================= GOLPES AL RITMO =======================
const SLOTS = [[-1.2, -1.0], [1.2, -1.0], [-1.5, -0.1], [1.5, -0.1], [0, -1.45], [-1.2, 0.7], [1.2, 0.7]];
const ritmo = {
  name: 'GOLPES AL RITMO', title: ['GOLPES', 'AL RITMO'], go: '¡AL RITMO!', eventPts: 0, eventFx: false, perSecond: false,
  start(b) { Object.assign(b.ms, { tg: [], nextB: null, done: [] }); },
  pos(o, A) { const s = SLOTS[o.slot]; return [A.sh[0] + s[0] * A.sw * 0.9, A.sh[1] + s[1] * A.torso]; },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, t = b.t, per = Math.max(0.3, Math.min(1.1, groove.per || 0.5)); if (!ms.tg) this.start(b); b.groove = groove;
    // cada dos pulsos, una diana nueva por jugador que llega en el pulso de dentro de dos
    const beat = Math.floor(groove.ph); if (ms.nextB == null) ms.nextB = beat + 1;
    if (beat >= ms.nextB) { ms.nextB = beat + 2; const hitT = t + (beat + 2 - groove.ph) * per; for (const p of live) { const used = ms.tg.filter(o => o.pid === p.id).map(o => o.slot); let s; do s = (Math.random() * SLOTS.length) | 0; while (used.includes(s) && used.length < SLOTS.length); ms.tg.push({ pid: p.id, slot: s, hitT, t0: t, col: p.col }); } }
    for (const o of ms.tg) { if (o.res) continue; const p = live.find(q => q.id === o.pid); if (!p || !p.g) { o.res = 'x'; continue; } const A = As.get(p), c = this.pos(o, A), R = Math.max(30 * k, A.torso * 0.32), d = t - o.hitT;
      if (Math.abs(d) < 0.3 && handPts(p).some(h => Math.hypot(h.x - c[0], h.y - c[1]) < R)) { const ad = Math.abs(d), r = ad < 0.09 ? RATE[0] : ad < 0.18 ? RATE[1] : RATE[2], g = p.g, S = st(g);
        g.pstreak = r[2] >= 200 ? (g.pstreak || 0) + 1 : 0; const mul = 1 + Math.min(2, Math.floor(g.pstreak / 4)); if (r[2] === 300) S.perf = (S.perf || 0) + 1;
        g.score += r[2] * mul; o.res = r[1]; o.rt = t; o.rc = r[3]; ms.done.push(o); b.parts.sparks(c[0], c[1], p.col, r[2] === 300 ? 34 : 18, k, 1); b.parts.ring(c[0], c[1], r[3], k, R / k * 2.4, 10); if (r[2] === 300 && g.pstreak % 4 === 0) b.say(p, A, '¡RACHA!', { col: '#ffe600', big: true, moment: 120 + g.pstreak * 10 }); }
      else if (d > 0.3) { o.res = 'FALLO'; o.rt = t; o.rc = '#9aa4b0'; ms.done.push(o); p.g.pstreak = 0; } }
    ms.tg = ms.tg.filter(o => !o.res); ms.done = ms.done.filter(o => t - o.rt < 0.7);
    return b.pt >= Math.max(15, P.skRound ?? 40);
  },
  mul(b, p) { return 1 + Math.min(2, Math.floor((p.g.pstreak || 0) / 4)); },
  meter: () => null,
  hud(b, x, live, W, H, k, t, P) { const dur = Math.max(15, P.skRound ?? 40), left = Math.max(0, dur - b.pt); b.timerBar(x, W, k, left, dur, '¡TOCA LAS DIANAS EN EL GOLPE!'); b.ranking(x, live, W, k, t);
    const g = b.groove, f = g ? 1 - (g.ph - Math.floor(g.ph)) : 0, cx = W / 2, cy = H - 44 * k; x.save(); x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.roundRect(cx - 110 * k, cy - 26 * k, 220 * k, 52 * k, 26 * k); x.fill();
    for (let i = 0; i < 4; i++) { const on = g && ((Math.floor(g.ph) % 4) + 4) % 4 === i, X = cx + (i - 1.5) * 50 * k, r = (on ? 15 + 6 * f : 10) * k;
      if (on) { x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(glowSprite('#ff3df0'), X - r * 3, cy - r * 3, r * 6, r * 6); x.restore(); }
      x.fillStyle = on ? '#ffffff' : i === 0 ? '#7a2a8a' : '#3a2a5a'; x.strokeStyle = on ? '#ff3df0' : 'rgba(255,255,255,0.25)'; x.lineWidth = 3 * k; x.beginPath(); x.arc(X, cy, r, 0, TAU); x.fill(); x.stroke(); }
    x.restore(); },
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms; if (!ms.tg) return;
    for (const o of ms.tg.concat(ms.done)) { const p = live.find(q => q.id === o.pid); if (!p) continue; const A = As.get(p), c = this.pos(o, A), R = Math.max(30 * k, A.torso * 0.32);
      if (o.res) { const f = (t - o.rt) / 0.7; x.save(); x.globalAlpha = 1 - f; mangaText(x, o.res, c[0], c[1] - f * 40 * k, o.res === 'FALLO' ? 22 : 30, k, { fill: o.rc, shadow: false }); x.restore(); continue; }
      const u = Math.max(0, Math.min(1, (t - o.t0) / (o.hitT - o.t0))), pulse = 1 + 0.08 * Math.max(0, 1 - ((t / 0.5) % 1) * 3);
      x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(glowSprite(o.col), c[0] - R * 1.6, c[1] - R * 1.6, R * 3.2, R * 3.2); x.globalCompositeOperation = 'source-over';
      x.lineWidth = 5 * k; x.strokeStyle = o.col; x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.arc(c[0], c[1], R * pulse, 0, TAU); x.fill(); x.stroke();
      x.strokeStyle = '#fff'; x.lineWidth = 3 * k; x.beginPath(); x.arc(c[0], c[1], R * 0.45, 0, TAU); x.stroke();
      x.strokeStyle = rgba(o.col, 0.9); x.lineWidth = (3 + 4 * u) * k; x.beginPath(); x.arc(c[0], c[1], R * (1 + 2.2 * (1 - u)), 0, TAU); x.stroke(); x.restore(); }
  },
};

// ======================= TIRA Y AFLOJA =======================
const TCOL = ['#00e5ff', '#ff7a00'];
const tira = {
  name: 'TIRA Y AFLOJA', title: ['TIRA Y', 'AFLOJA'], go: '¡TIRAD!', eventPts: 0, eventFx: true, perSecond: false, needsMotion: true, endWord: b => b.ms.win === 0 ? '¡GANA LA IZQUIERDA!' : b.ms.win === 1 ? '¡GANA LA DERECHA!' : '¡EMPATE!',
  start(b) { Object.assign(b.ms, { pos: 0, m: [0, 0], win: -1, done: false, T: 0 }); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, W = b.W || 1280; if (ms.pos == null) this.start(b); const mo = b.motion || { L: 0, R: 0 };
    ms.m[0] += (mo.L - ms.m[0]) * Math.min(1, dt * 4); ms.m[1] += (mo.R - ms.m[1]) * Math.min(1, dt * 4);
    for (const p of live) if (p.g) p.g.score += Math.min(5, p.g.E) * dt * 5;
    if (ms.done) { ms.T += dt; return ms.T > 2.2; }
    ms.pos += (ms.m[1] - ms.m[0]) / 10 * dt * 0.55 * (P.skSens ?? 1);   // + hacia la derecha: tira más la derecha
    if (Math.abs(ms.pos) >= 1 || b.pt >= Math.max(15, Math.min(60, P.skRound ?? 40))) { ms.done = true; ms.T = 0; ms.win = Math.abs(ms.pos) < 0.05 ? 2 : ms.pos > 0 ? 1 : 0; b.flash = 0.8; b.impact(W / 2, (b.H || 720) * 0.62, 1.4);
      if (ms.win !== 2) b.parts.confettiBurst(W * (ms.win === 0 ? 0.25 : 0.75), (b.H || 720) * 0.8, 160, k);
      for (const p of live) { const side = As.get(p).sh[0] < W / 2 ? 0 : 1; if (p.g) b.say(p, As.get(p), ms.win === 2 ? '¡EMPATE!' : side === ms.win ? '¡GANAMOS!' : '¡OHHH!', { col: side === ms.win ? '#ffe600' : '#9aa4b0', big: side === ms.win, pts: side === ms.win ? 300 : 50 }); } }
    return false;
  },
  meter: () => null,
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms; if (ms.pos == null) return; const y = H * 0.62, kx = W / 2 + ms.pos * W * 0.36, m = ms.m;
    x.save(); for (let i = 0; i < 2; i++) { const g = x.createLinearGradient(i ? W : 0, 0, W / 2, 0); g.addColorStop(0, rgba(TCOL[i], 0.12 + Math.min(0.3, m[i] / 60))); g.addColorStop(1, rgba(TCOL[i], 0)); x.fillStyle = g; x.fillRect(i ? W / 2 : 0, 0, W / 2, H); }
    // marcas de victoria
    for (let i = 0; i < 2; i++) { const X = W / 2 + (i ? 1 : -1) * W * 0.36; x.strokeStyle = TCOL[i]; x.lineWidth = 6 * k; x.shadowColor = TCOL[i]; x.shadowBlur = 18 * k; x.setLineDash([16 * k, 12 * k]); x.beginPath(); x.moveTo(X, y - H * 0.2); x.lineTo(X, y + H * 0.2); x.stroke(); x.setLineDash([]); x.shadowBlur = 0; }
    // cuerda
    const sag = 18 * k * (1 - Math.min(1, (m[0] + m[1]) / 40)); const path = () => { x.beginPath(); x.moveTo(-40, y - 10 * k); x.quadraticCurveTo(kx / 2, y + sag, kx, y); x.quadraticCurveTo((kx + W) / 2, y + sag, W + 40, y - 10 * k); };
    x.lineCap = 'butt'; x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 14 * k; x.shadowOffsetY = 8 * k; path(); x.strokeStyle = '#2a1808'; x.lineWidth = 40 * k; x.stroke(); x.shadowColor = 'transparent';
    path(); x.strokeStyle = '#d9a866'; x.lineWidth = 32 * k; x.stroke(); path(); x.strokeStyle = '#9c6a2e'; x.lineWidth = 32 * k; x.setLineDash([10 * k, 12 * k]); x.lineDashOffset = -ms.pos * 400 * k; x.stroke();
    path(); x.strokeStyle = 'rgba(255,240,200,0.55)'; x.lineWidth = 8 * k; x.setLineDash([10 * k, 12 * k]); x.stroke(); x.setLineDash([]); x.translate(0, -9 * k); path(); x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 5 * k; x.stroke(); x.translate(0, 9 * k);
    // nudo con banderín
    x.translate(kx, y); x.fillStyle = '#ff2d55'; x.strokeStyle = '#000'; x.lineWidth = 4 * k; x.beginPath(); x.roundRect(-16 * k, -26 * k, 32 * k, 52 * k, 10 * k); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(0, 26 * k); x.lineTo(0, 100 * k); x.stroke(); x.fillStyle = '#ffe600'; x.beginPath(); x.moveTo(0, 62 * k); x.lineTo(-44 * k + Math.sin(t * 9) * 6 * k, 78 * k); x.lineTo(0, 98 * k); x.closePath(); x.fill(); x.stroke(); x.restore();
    if (Math.abs(m[0] - m[1]) > 2 && Math.random() < 0.5) b.parts.sparks(kx, y, m[0] > m[1] ? TCOL[0] : TCOL[1], 2, k, 0.6);
  },
  hud(b, x, live, W, H, k, t, P) {
    const ms = b.ms; if (ms.pos == null) return; vsBanner(x, W, k, t, 'IZQUIERDA', 'DERECHA', TCOL[0], TCOL[1]);
    for (let i = 0; i < 2; i++) { const bh = H * 0.45, bx = i ? W - 40 * k : 24 * k, by = H * 0.3, f = Math.min(1, ms.m[i] / 25); x.save(); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(bx, by, 16 * k, bh); x.shadowColor = TCOL[i]; x.shadowBlur = 14 * k; x.fillStyle = TCOL[i]; x.fillRect(bx, by + bh * (1 - f), 16 * k, bh * f); x.restore(); }
    if (!ms.done) { const left = Math.max(0, Math.max(15, Math.min(60, P.skRound ?? 40)) - b.pt); mangaText(x, '¡TIRAD!', W / 2, H * 0.24, 60, k, { fill: '#fff', halo: '#ff2d55', scale: 1 + 0.06 * Math.sin(t * 14) }); x.save(); x.font = PIX(12, k); x.textAlign = 'center'; outlined(x, `0:${String(Math.ceil(left)).padStart(2, '0')}`, W / 2, H * 0.24 + 52 * k, '#fff', '#000', 4 * k); x.restore(); }
  },
};

// ======================= ESQUIVA =======================
const PCOLS = ['#ff2d55', '#39ff14', '#00b3ff', '#ffe600', '#ff3df0', '#ff7a00'];
const esquiva = {
  name: 'ESQUIVA', title: ['¡ES-', 'QUIVA!'], go: '¡ESQUIVA!', eventPts: 0, eventFx: true, perSecond: false, endWord: '¡FIN!',
  start(b, P, live) { Object.assign(b.ms, { balls: [], warn: [], spawn: 1.5, lives: new Map(), players: live.length, splats: [] }); for (const p of live) b.ms.lives.set(p.id, 3); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, W = b.W || 1280, H = b.H || 720, t = b.t; if (!ms.balls) this.start(b, P, live);
    for (const p of live) { if (!ms.lives.has(p.id)) ms.lives.set(p.id, b.pt < 3 ? 3 : 0); if (p.g) { p.g.lives = ms.lives.get(p.id); p.g.out = p.g.lives <= 0; if (!p.g.out) p.g.score += dt * 10; } }
    const alive = live.filter(p => p.g && !p.g.out);
    if ((ms.spawn -= dt) <= 0 && alive.length) { ms.spawn = Math.max(0.45, rnd(0.8, 1.4) - b.pt / 80); const tp = alive[(Math.random() * alive.length) | 0], A = As.get(tp), aim = Math.random() < 0.6 ? [A.head.x, A.head.y] : [A.sh[0], (A.sh[1] + A.hp[1]) / 2];
      const side = Math.random() < 0.4 ? 2 : Math.random() < 0.5 ? 0 : 1, sx = side === 0 ? -40 * k : side === 1 ? W + 40 * k : rnd(0.1, 0.9) * W, sy = side === 2 ? -40 * k : rnd(0.15, 0.7) * H, T = rnd(0.9, 1.3);
      ms.warn.push({ x: Math.max(30 * k, Math.min(W - 30 * k, sx)), y: Math.max(30 * k, Math.min(H - 30 * k, sy)), t0: t, ball: { x: sx, y: sy, vx: (aim[0] - sx) / T, vy: (aim[1] - sy) / T, col: PCOLS[(Math.random() * PCOLS.length) | 0], t0: t + 0.45, life: T * 1.6, r: 22 * k } }); }
    for (const w of ms.warn) if (t - w.t0 > 0.45 && !w.go) { w.go = true; ms.balls.push(w.ball); } ms.warn = ms.warn.filter(w => !w.go);
    for (const o of ms.balls) { o.x += o.vx * dt; o.y += o.vy * dt; o.r *= 1 + dt * 0.35;
      for (const p of alive) { const A = As.get(p); if (o.hit) break; const inHead = Math.hypot(o.x - A.head.x, o.y - A.head.y) < A.head.r * 1.15 + o.r * 0.5, inBody = Math.abs(o.x - A.sh[0]) < A.sw * 0.6 && o.y > A.sh[1] && o.y < A.hp[1];
        if (inHead || inBody) { o.hit = true; const l = ms.lives.get(p.id) - 1; ms.lives.set(p.id, l); p.g.lives = l; ms.splats.push({ pid: p.id, dx: (o.x - A.sh[0]) / A.scale, dy: (o.y - A.sh[1]) / A.scale, col: o.col, seed: Math.random() * 10, r: o.r * 2.2 / A.scale });
          b.parts.sparks(o.x, o.y, o.col, 30, k, 1.2); b.say(p, A, l > 0 ? '¡PLAF!' : '¡K.O.!', { col: o.col, big: true, huge: l <= 0, moment: l > 0 ? 150 : 230 }); if (l <= 0) p.g.out = true; } } }
    ms.balls = ms.balls.filter(o => !o.hit && t - o.t0 < o.life);
    const still = [...ms.lives.values()].filter(l => l > 0).length;
    const over = (b.pt > 3 && ((ms.players >= 2 && still <= 1) || still === 0)) || b.pt >= Math.max(15, P.skRound ?? 40);
    if (over) survivors(b, live, As, '¡SUPERVIVIENTE!'); return over;
  },
  rankKey(b, p) { return (p.g && !p.g.out ? 1 : 0) * 1e6 + (p.g ? p.g.lives || 0 : 0) * 1e4; },
  recKey(r) { return (r.out ? 0 : 1) * 1e6; },
  meter: () => null,
  overhead(b, x, p, A, k, t, y) { lives(x, A, y + 4 * k, p.g ? p.g.lives ?? 3 : 0, 3, k, '#ff3df0'); },
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms; if (!ms.balls) return;
    for (const s of ms.splats) { const p = live.find(q => q.id === s.pid); if (!p) continue; const A = As.get(p); blob(x, A.sh[0] + s.dx * A.scale, A.sh[1] + s.dy * A.scale, s.r * A.scale, s.col, s.seed, 0.92); }
    for (const p of live) if (p.g && p.g.out) grayOut(x, As.get(p), k, 'K.O.');
    for (const w of ms.warn) { const f = (t - w.t0) / 0.45; x.save(); x.globalAlpha = 0.5 + 0.5 * Math.sin(f * 30); mangaText(x, '!', w.x, w.y, 50, k, { fill: w.ball.col, halo: '#fff' }); x.restore(); }
    for (const o of ms.balls) { x.save(); x.globalAlpha = 0.25; x.fillStyle = o.col; x.beginPath(); x.ellipse(o.x - o.vx * 0.04, o.y - o.vy * 0.04, o.r * 1.6, o.r * 0.7, Math.atan2(o.vy, o.vx), 0, TAU); x.fill(); x.globalAlpha = 1;
      const g = x.createRadialGradient(o.x - o.r * 0.35, o.y - o.r * 0.35, o.r * 0.1, o.x, o.y, o.r); g.addColorStop(0, '#fff'); g.addColorStop(0.3, o.col); g.addColorStop(1, shade(o.col, -0.5)); x.fillStyle = g; x.beginPath(); x.arc(o.x, o.y, o.r, 0, TAU); x.fill(); x.lineWidth = 2 * k; x.strokeStyle = 'rgba(0,0,0,0.5)'; x.stroke(); x.restore(); }
  },
  hud(b, x, live, W, H, k, t, P) { const dur = Math.max(15, P.skRound ?? 40), left = Math.max(0, dur - b.pt); b.timerBar(x, W, k, left, dur, '¡ESQUIVA LA PINTURA!'); b.ranking(x, live, W, k, t, 'QUEDAN', p => p.g && !p.g.out ? `${p.g.lives} VIDAS` : 'K.O.'); },
};

// ======================= FOTO DE GRUPO =======================
const GROUP = [
  { t: '¡TODOS CON LOS BRAZOS ARRIBA!', ok: ORD[0].ok, pose: POSES[7] }, { t: '¡TODOS EN ESTRELLA!', ok: p => poseSim(p, POSES[5], new Float32Array(8)) > 0.66, pose: POSES[5] },
  { t: '¡TODOS COMO SUPERHÉROES!', ok: p => poseSim(p, POSES[1], new Float32Array(8)) > 0.66, pose: POSES[1] }, { t: '¡TODOS CON LAS MANOS EN LA CABEZA!', ok: ORD[1].ok, pose: POSES[8] },
  { t: '¡TODOS EN CRUZ!', ok: ORD[3].ok, pose: POSES[3] }, { t: '¡TODOS ENSEÑANDO BÍCEPS!', ok: p => poseSim(p, POSES[4], new Float32Array(8)) > 0.66, pose: POSES[4] },
  { t: '¡TODOS AGACHADOS!', ok: ORD[4].ok, pose: null },
];
const foto = {
  name: 'FOTO DE GRUPO', title: ['FOTO DE', 'GRUPO'], go: '¡SONREÍD!', eventPts: 0, eventFx: false, perSecond: false, coop: true, endWord: '¡QUÉ FOTOS!',
  start(b) { Object.assign(b.ms, { stt: 'aviso', T: 0, n: 0, shots: [], cmd: null, last: -1 }); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, N = Math.max(3, Math.min(8, Math.round((P.skPoses ?? 8) * 0.6))); if (!ms.shots) this.start(b); ms.T += dt;
    if (ms.stt === 'aviso') { if (!ms.cmd) { let i; do i = (Math.random() * GROUP.length) | 0; while (i === ms.last); ms.last = i; ms.cmd = GROUP[i]; ms.n++; }
      for (const p of live) if (p.g) p.g.base = p.g.base == null || ms.T < 0.3 ? p.c[1] : Math.min(p.g.base, p.c[1]); if (ms.T > 2) { ms.stt = 'cuenta'; ms.T = 0; } return false; }
    if (ms.stt === 'cuenta') { for (const p of live) if (p.g) p.g.okNow = ms.cmd.ok(p, As.get(p), p.g, b); if (ms.T > 3.4) { ms.stt = 'flash'; ms.T = 0; ms.want = true; ms.judged = false; b.flash = 1; } return false; }
    if (ms.stt === 'flash') { if (ms.T > 0.1 && !ms.judged) { ms.judged = true; const ok = live.filter(p => p.g && p.g.okNow), pct = live.length ? ok.length / live.length : 0; ms.pct = pct;
        for (const p of ok) b.say(p, As.get(p), pct === 1 ? '¡TODOS!' : '¡BIEN!', { col: '#39ff14', pts: 200 + (pct === 1 ? 100 : 0) }); }
      if (ms.T > 1.8) { ms.stt = 'aviso'; ms.T = 0; ms.cmd = null; if (ms.n >= N) return true; } return false; }
    return false;
  },
  meter: () => null,
  drawWorld(b, x, live, As, W, H, k, t, P, cv) {
    const ms = b.ms; if (!ms.shots) return;
    if (ms.want && cv) { ms.want = null; const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * H / W); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); ms.shots.push({ c, cmd: ms.cmd ? ms.cmd.t : '', pct: 0, rot: rnd(-0.08, 0.08) }); }
    if (ms.stt === 'flash' && ms.shots.length) ms.shots[ms.shots.length - 1].pct = ms.pct || 0;
    if (ms.stt === 'cuenta') { x.save(); x.strokeStyle = '#fff'; x.lineWidth = 5 * k; const m = 30 * k, L = 60 * k; for (const [X, Y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { x.beginPath(); x.moveTo(X + sx * L, Y); x.lineTo(X, Y); x.lineTo(X, Y + sy * L); x.stroke(); }
      x.fillStyle = Math.floor(t * 2) % 2 ? '#ff2d55' : 'transparent'; x.beginPath(); x.arc(m + 20 * k, m + 50 * k, 9 * k, 0, TAU); x.fill(); x.restore();
      for (const p of live) { if (!p.g) continue; const A = As.get(p), [x0, y0, x1, y1] = A.box; x.save(); x.strokeStyle = p.g.okNow ? '#39ff14' : '#ffffff'; x.lineWidth = 3 * k; x.setLineDash(p.g.okNow ? [] : [10 * k, 8 * k]); x.strokeRect(x0 - 12 * k, y0 - 12 * k, x1 - x0 + 24 * k, y1 - y0 + 24 * k); x.restore(); } }
    // polaroid de la última foto
    if (ms.stt === 'flash' && ms.shots.length && ms.T > 0.2) { const s = ms.shots[ms.shots.length - 1], f = ease.outBack(Math.min(1, (ms.T - 0.2) / 0.45)), pw = W * 0.3, ph = pw * s.c.height / s.c.width;
      x.save(); x.translate(W - pw * 0.62, H - ph * 0.7); x.rotate(s.rot - (1 - f) * 0.6); x.scale(f, f); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 20 * k; x.fillStyle = '#fff'; x.fillRect(-pw / 2 - 10 * k, -ph / 2 - 10 * k, pw + 20 * k, ph + 50 * k); x.shadowBlur = 0;
      x.drawImage(s.c, -pw / 2, -ph / 2, pw, ph); x.font = PIX(10, k); x.textAlign = 'center'; x.fillStyle = '#222'; x.fillText(`${Math.round((ms.pct || 0) * 100)}% LO HA HECHO`, 0, ph / 2 + 26 * k); x.restore(); }
  },
  hud(b, x, live, W, H, k, t) {
    const ms = b.ms; if (!ms.shots) return;
    if (ms.cmd && ms.stt !== 'flash') { mangaText(x, ms.cmd.t, W / 2, H * 0.1, ms.cmd.t.length > 26 ? 38 : 46, k, { fill: '#ffe600', fill2: '#ff7a00', halo: '#000', scale: ease.outBack(Math.min(1, (ms.stt === 'aviso' ? ms.T : 1) / 0.3)) }); if (ms.cmd.pose) drawPoseFig(x, W / 2, H * 0.24, H * 0.14, ms.cmd.pose, '#fff', k); }
    if (ms.stt === 'cuenta') { const i = Math.floor(ms.T / 0.85), txt = i < 3 ? String(3 - i) : '¡PATATA!'; mangaText(x, txt, W / 2, H * 0.52, i < 3 ? 150 : 90, k, { fill: i < 3 ? '#fff' : '#ff3df0', halo: '#000', scale: 1.5 - ease.outCubic(Math.min(1, (ms.T % 0.85) * 3)) * 0.5 }); }
    if (ms.stt === 'flash' && ms.pct === 1) mangaText(x, '¡FOTO PERFECTA!', W / 2, H * 0.2, 60, k, { fill: '#39ff14', halo: '#fff', rot: -0.04 });
  },
  // final: las fotos de la ronda como polaroids
  drawFinal(b, x, W, H, k, t, u) { const sh = b.ms.shots || []; x.fillStyle = 'rgba(10,0,20,0.85)'; x.fillRect(-20, -20, W + 40, H + 40); mangaText(x, 'LAS FOTOS DE LA FIESTA', W / 2, H * 0.09, 50, k, { fill: '#ffe600', halo: '#ff3df0' });
    const n = sh.length, cols = Math.min(4, n), rows = Math.ceil(n / cols), pw = Math.min(W * 0.21, (H * 0.75 / rows) * 1.5), ph = pw * (sh[0] ? sh[0].c.height / sh[0].c.width : 0.56);
    sh.forEach((s, i) => { const f = ease.outBack(Math.min(1, Math.max(0, (u - i * 0.25) / 0.5))), r = Math.floor(i / cols), c = i % cols, m = Math.min(cols, n - r * cols), X = W / 2 + (c - (m - 1) / 2) * pw * 1.2, Y = H * 0.24 + ph / 2 + r * (ph + 70 * k);
      x.save(); x.translate(X, Y); x.rotate(s.rot * 2); x.scale(f, f); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 16 * k; x.fillStyle = '#fff'; x.fillRect(-pw / 2 - 8 * k, -ph / 2 - 8 * k, pw + 16 * k, ph + 42 * k); x.shadowBlur = 0; x.drawImage(s.c, -pw / 2, -ph / 2, pw, ph);
      x.font = PIX(8, k); x.textAlign = 'center'; x.fillStyle = '#222'; x.fillText(`${Math.round(s.pct * 100)}%`, 0, ph / 2 + 22 * k); if (s.pct === 1) { x.translate(pw * 0.4, -ph * 0.4); x.rotate(0.3); burst(x, 0, 0, 30 * k, 10, '#39ff14', '#000', 0, 2 * k, 1); x.font = MANGA(14, k); x.fillStyle = '#000'; x.fillText('100%', 0, 5 * k); } x.restore(); });
  },
  saveFame(b) { const sh = (b.ms.shots || []).slice().sort((a, c) => c.pct - a.pct)[0]; if (sh) b.fame.add({ title: 'FOTO DE GRUPO', value: `${Math.round(sh.pct * 100)}% · ${sh.cmd.replace(/[¡!]/g, '')}`.slice(0, 34), col: '#00f0ff', crown: 'estrella', frame: 'fama', game: 'FOTO DE GRUPO', photo: sh.c }); },
};

// ======================= PINTORES DE LUZ =======================
const pintores = {
  name: 'PINTORES DE LUZ', title: ['PINTORES', 'DE LUZ'], go: '¡PINTA!', eventPts: 0, eventFx: false, perSecond: false, endWord: '¡OBRA TERMINADA!',
  start(b) { Object.assign(b.ms, { pc: null, last: new Map() }); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms, W = b.W || 1280, H = b.H || 720; if (!ms.last) this.start(b);
    if (!ms.pc || ms.pc.width !== W || ms.pc.height !== H) { ms.pc = document.createElement('canvas'); ms.pc.width = W; ms.pc.height = H; }
    const x = ms.pc.getContext('2d'); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (const p of live) { const g = p.g; if (!g) continue; const S = st(g);
      for (const h of handPts(p)) { const pv = ms.last.get(h.key); ms.last.set(h.key, { x: h.x, y: h.y, t: b.t }); if (!pv || b.t - pv.t > 0.15) continue; const L = Math.hypot(h.x - pv.x, h.y - pv.y); if (L > H * 0.25 || L < 0.5) continue;
        const sp = L / Math.max(1e-3, b.t - pv.t), w = Math.max(4, 20 - sp / 120) * k;
        const m0 = pv.mx != null ? [pv.mx, pv.my] : [pv.x, pv.y], m1 = [(pv.x + h.x) / 2, (pv.y + h.y) / 2]; ms.last.get(h.key).mx = m1[0]; ms.last.get(h.key).my = m1[1];
        x.strokeStyle = rgba(p.col, 0.18); x.lineWidth = w * 3.2; x.beginPath(); x.moveTo(m0[0], m0[1]); x.quadraticCurveTo(pv.x, pv.y, m1[0], m1[1]); x.stroke();
        x.strokeStyle = rgba(p.col, 0.7); x.lineWidth = w; x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = w * 0.3; x.stroke();
        S.len = (S.len || 0) + L / Math.max(1, As.get(p).scale); g.score += L / Math.max(1, As.get(p).scale) * 2; if (Math.random() < 0.3) b.parts.stars(h.x, h.y, 1, k, 6, '#fff'); } }
    return b.pt >= Math.max(15, Math.min(60, P.skRound ?? 40));
  },
  meter: () => null,
  drawWorld(b, x, live, As, W, H, k, t) { const ms = b.ms; if (!ms.pc) return; x.save(); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(-20, -20, W + 40, H + 40); x.globalCompositeOperation = 'lighter'; x.drawImage(ms.pc, 0, 0); x.restore(); },
  hud(b, x, live, W, H, k, t, P) { const dur = Math.max(15, Math.min(60, P.skRound ?? 40)), left = Math.max(0, dur - b.pt); b.timerBar(x, W, k, left, dur, '¡PINTAD CON LAS MANOS!'); b.ranking(x, live, W, k, t, 'TRAZO', p => ((st(p.g).len || 0) * 0.5).toFixed(1) + ' M'); },
  finalSegs: () => [{ k: 'obra', d: 4.5 }],
  drawSeg(b, x, seg, W, H, k, t, u) { const pc = b.ms.pc; x.fillStyle = 'rgba(8,0,16,0.9)'; x.fillRect(-20, -20, W + 40, H + 40); if (!pc) return; const s = ease.outBack(Math.min(1, u / 0.5)), fw = W * 0.62, fh = fw * H / W;
    x.save(); x.translate(W / 2, H * 0.55); x.scale(s, s); const g = x.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2); g.addColorStop(0, '#fff6b8'); g.addColorStop(0.5, '#c88a00'); g.addColorStop(1, '#fff6b8'); x.fillStyle = g; x.fillRect(-fw / 2 - 18 * k, -fh / 2 - 18 * k, fw + 36 * k, fh + 36 * k);
    x.fillStyle = '#000'; x.fillRect(-fw / 2, -fh / 2, fw, fh); x.globalCompositeOperation = 'lighter'; x.drawImage(pc, -fw / 2, -fh / 2, fw, fh); x.restore(); mangaText(x, '¡OBRA MAESTRA!', W / 2, H * 0.1, 60, k, { fill: '#ffe600', halo: '#ff3df0', rot: -0.03 }); },
  saveFame(b) { const pc = b.ms.pc; if (!pc) return; const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * pc.height / pc.width); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pc, 0, 0, c.width, c.height);
    b.fame.add({ title: 'OBRA DE ARTE', value: 'PINTORES DE LUZ', col: '#ff3df0', crown: 'arcoiris', frame: 'fama', game: 'PINTORES DE LUZ', photo: c }); return 'extra'; },
};

export const EXTRA_MODES2 = { ninja, kame, muro, caras, simon, ritmo, tira, esquiva, foto, pintores };
export const PLAYLIST = ['libre', 'ninja', 'congelados', 'pose', 'kame', 'limbo', 'muro', 'simon', 'ritmo', 'esquiva', 'tira', 'foto', 'pintores'];
