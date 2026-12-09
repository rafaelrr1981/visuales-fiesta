// VISUALES 2 · MÁS JUEGOS PARA LA PISTA: Congelados, Limbo y Rey de la pista
// Usan el motor de batalla.js (fases, puntos, coronas, bocadillos, partículas, premios, podio, Salón de la fama) y deciden
// solo lo suyo: cuándo se gana o se pierde, qué se ve encima de cada uno y su estética (hielo, barra de neón, oro).
import { mangaText, PIX, outlined, burst, drawCrown, iceFrame, rnd, ease, rgba, fmt, twinkle } from './fx2d.js';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
export function snowflake(x, X, Y, r, col = '#dff8ff') { x.save(); x.translate(X, Y); x.strokeStyle = col; x.lineWidth = Math.max(1.5, r * 0.18); x.lineCap = 'round'; x.shadowColor = '#7fe4ff'; x.shadowBlur = r;
  for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); x.moveTo(0, -r * 0.55); x.lineTo(-r * 0.28, -r * 0.8); x.moveTo(0, -r * 0.55); x.lineTo(r * 0.28, -r * 0.8); x.stroke(); } x.restore(); }
export function stamp(x, X, Y, w, txt, col, k, rot = -0.22) { x.save(); x.translate(X, Y); x.rotate(rot); const h = w * 0.3; x.globalAlpha = 0.92; x.strokeStyle = col; x.lineWidth = Math.max(3, w * 0.035);
  x.strokeRect(-w / 2, -h / 2, w, h); x.strokeRect(-w / 2 + w * 0.03, -h / 2 + w * 0.03, w - w * 0.06, h - w * 0.06); mangaText(x, txt, 0, 0, w * 0.17 / k, k, { fill: col, fill2: col, shadow: false, stroke: 'rgba(0,0,0,0.6)', lw: w * 0.012 / k + 2, skew: 0 }); x.restore(); }

// ---------- CONGELADOS ----------
// Se baila; de repente «¡QUIETOS!» (o la música se para): quien se mueva pierde una vida (dos por persona). Gana el último que
// queda o los que aguanten seis congelaciones. Medidor sobre cada uno: cuánto se está moviendo y dónde está el límite.
const congelados = {
  name: 'CONGELADOS', title: ['¡CONGE-', 'LADOS!'], go: '¡BAILA!', eventPts: 0, eventFx: true, perSecond: false, endWord: '¡FIN!', emptyWord: 'TODOS CONGELADOS…',
  start(b, P, live) { const ms = b.ms; ms.st = 'baila'; ms.T = 0; ms.n = 0; ms.N = Math.max(3, Math.round(P.skFreezes ?? 6)); ms.lives = new Map(); ms.mv = new Map(); ms.players = live.length; ms.dur = this.dance(b, 1);
    for (const p of live) ms.lives.set(p.id, 2); },
  dance(b, first) { const per = b.groove && b.groove.on ? b.groove.per : 0, beats = [8, 12, 16][(Math.random() * 3) | 0]; return per > 0.3 && per < 1.1 ? beats * per * (first ? 1.3 : 1) : rnd(first ? 6 : 4, first ? 9 : 8); },
  thr(P) { return 0.9 / Math.max(0.3, P.skSens ?? 1); },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms; b.groove = groove; ms.T += dt; const thr = this.thr(P);
    for (const p of live) { if (!ms.lives.has(p.id)) ms.lives.set(p.id, ms.n === 0 ? 2 : 0); const m = ms.mv.get(p.id) || 0; ms.mv.set(p.id, m + ((p.g ? p.g.e : 0) - m) * Math.min(1, dt * 9)); if (p.g) { p.g.lives = ms.lives.get(p.id); p.g.out = p.g.lives <= 0; } }
    if (ms.st === 'baila') {
      for (const p of live) if (p.g && !p.g.out) p.g.score += 8 * Math.max(0, p.g.E - 0.5) * dt;
      const drop = b.lvS > 0.06 && b.lvF < b.lvS * 0.3 && ms.T > 2;
      if (ms.T >= ms.dur || drop) { ms.st = 'quietos'; ms.T = 0; ms.caught = new Set(); ms.drop = drop; b.flash = 0.7; b.shake = 0.3; b.parts.snow(b.W || 1280, b.H || 720, 70, k); b.parts.ring((b.W || 1280) / 2, (b.H || 720) * 0.2, '#bff6ff', k, 500, 18); }
      return false;
    }
    // ¡QUIETOS!
    if (ms.T > 0.55) for (const p of live) { const g = p.g; if (!g || g.out || ms.caught.has(p.id)) continue; const m = ms.mv.get(p.id) || 0;
      g.mvSum = (g.mvSum || 0) + m * dt; g.mvT = (g.mvT || 0) + dt; g.statue = g.mvT > 1 ? 1 / (g.mvSum / g.mvT + 0.05) : 0;
      if (m > thr) { ms.caught.add(p.id); const l = ms.lives.get(p.id) - 1; ms.lives.set(p.id, l); g.lives = l; const A = As.get(p);
        b.say(p, A, l > 0 ? '¡TE HAS MOVIDO!' : '¡ELIMINADO!', { col: '#ff2d55', big: true, huge: l <= 0, moment: l > 0 ? 160 : 240 }); b.parts.shards(A.sh[0], A.sh[1], '#bff6ff', l > 0 ? 24 : 46, k, 1.2);
        if (l <= 0) { g.out = true; g.statue = 0; } } }
    if (ms.T < 3.3) return false;
    // fin de la congelación
    for (const p of live) { const g = p.g; if (!g || g.out || ms.caught.has(p.id)) continue; b.say(p, As.get(p), '¡AGUANTA!', { col: '#7fe4ff', pts: 100 }); }
    ms.n++; const alive = [...ms.lives.values()].filter(l => l > 0).length;
    if ((ms.players >= 2 && alive <= 1) || alive === 0 || ms.n >= ms.N) return true;
    ms.st = 'baila'; ms.T = 0; ms.dur = this.dance(b, 0); return false;
  },
  rankKey(b, p) { return (p.g && !p.g.out ? 1 : 0) * 1e6 + (p.g ? p.g.lives || 0 : 0) * 1e4; },
  recKey(r) { return (r.out ? 0 : 1) * 1e6; },
  meter(b, p) { const ms = b.ms; if (!p.g || p.g.out || !ms.mv) return null; if (ms.st !== 'quietos') return { f: Math.min(1, p.g.E / 4.5), col: '#7fe4ff' };
    const m = (ms.mv.get(p.id) || 0) / (this.thr(b.P || {}) * 1.5); return { f: m, col: m > 0.66 ? '#ff2d55' : m > 0.4 ? '#ffe600' : '#39ff14', mark: 0.666 }; },
  overhead(b, x, p, A, k, t, y) { const l = p.g ? p.g.lives ?? 2 : 0; for (let i = 0; i < 2; i++) { const X = A.top.x - 64 * k + i * 18 * k, Y = y - 2 * k; if (i < l) snowflake(x, X - 40 * k, Y, 7 * k); else { x.save(); x.globalAlpha = 0.3; snowflake(x, X - 40 * k, Y, 7 * k, '#667'); x.restore(); } } },
  auraOf(b, p) { if (!p.g || p.g.out) return null; if (b.ms.st === 'quietos' && !(b.ms.caught && b.ms.caught.has(p.id))) return ['#9feaff', 0.55, 1]; return undefined; },
  drawWorld(b, x, live, As, W, H, k, t, P) {
    const ms = b.ms; b.P = P;
    if (ms.st === 'quietos') { const a = Math.min(1, ms.T / 0.25) * (ms.T > 3.0 ? Math.max(0, (3.3 - ms.T) / 0.3) : 1); x.save(); x.globalAlpha = a; x.fillStyle = 'rgba(80,170,255,0.16)'; x.fillRect(-20, -20, W + 40, H + 40); x.drawImage(iceFrame(W, H, k), 0, 0); x.restore(); }
    for (const p of live) { const g = p.g; if (!g || !g.out) continue; const A = As.get(p), [x0, y0, x1, y1] = A.box; x.save(); x.fillStyle = 'rgba(40,40,60,0.45)'; x.beginPath(); x.roundRect(x0 - 10 * k, y0 - 10 * k, x1 - x0 + 20 * k, y1 - y0 + 20 * k, 16 * k); x.fill(); x.restore();
      stamp(x, A.sh[0], (A.sh[1] + A.hp[1]) / 2, Math.max(160 * k, A.sw * 2.6), 'ELIMINADO', '#ff2d55', k); }
  },
  hud(b, x, live, W, H, k, t, P) {
    const ms = b.ms; b.ranking(x, live, W, k, t, 'QUEDAN', p => p.g && !p.g.out ? `${p.g.lives ?? 0} ${p.g.lives === 1 ? 'VIDA' : 'VIDAS'}` : 'FUERA');
    x.save(); x.font = PIX(12, k); x.textAlign = 'left'; outlined(x, `CONGELACIÓN ${Math.min(ms.n + 1, ms.N)}/${ms.N}`, 24 * k, 30 * k, '#bff6ff', '#000', 4 * k); x.restore();
    if (ms.st === 'quietos') { const s = ease.outBack(Math.min(1, ms.T / 0.3)), sh = ms.T < 0.5 ? rnd(-6, 6) * k : 0;
      mangaText(x, '¡QUIETOS!', W / 2 + sh, H * 0.17, 110, k, { fill: '#ffffff', fill2: '#5fc8ff', halo: '#bff6ff', scale: s, rot: -0.04, glow: '#7fe4ff' });
      if (ms.drop) { x.font = PIX(11, k); x.textAlign = 'center'; outlined(x, '¡LA MÚSICA SE HA PARADO!', W / 2, H * 0.17 + 72 * k, '#fff', '#000', 4 * k); }
      const f = Math.max(0, 1 - ms.T / 3.3); x.save(); x.strokeStyle = '#bff6ff'; x.lineWidth = 8 * k; x.shadowColor = '#7fe4ff'; x.shadowBlur = 14 * k; x.beginPath(); x.arc(W / 2, H * 0.17 + 110 * k, 22 * k, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.stroke(); x.restore(); }
    else { const beat = b.groove && b.groove.on ? 1 + 0.08 * Math.max(0, 1 - ((t / Math.max(0.3, b.groove.per)) % 1) * 4) : 1;
      mangaText(x, '¡BAILA!', W / 2, H * 0.1, 64, k, { fill: '#ff3df0', fill2: '#8a0080', halo: '#fff', scale: beat, rot: Math.sin(t * 3) * 0.04 }); }
  },
};

// ---------- LIMBO ----------
// Una barra de neón baja hasta una altura que depende de cada uno (cuánto mide de pie) y hay que pasar la cabeza por debajo.
// Cada nivel baja más; desde el 5 la barra arde. Quien no pasa, fuera. Medidor: lo cerca que está la cabeza de la barra.
const LV = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6];
const limbo = {
  name: 'LIMBO', title: ['LIMBO', 'DE NEÓN'], go: '¡DE PIE!', eventPts: 0, eventFx: false, perSecond: false, endWord: '¡FIN DEL LIMBO!', emptyWord: 'NADIE PASÓ LA BARRA…',
  start(b, P, live) { const ms = b.ms; ms.st = 'prepara'; ms.T = 0; ms.level = 0; ms.base = new Map(); ms.passed = new Set(); ms.under = new Map(); for (const p of live) if (p.g) p.g.out = false; },
  target(ms, p) { const bs = ms.base.get(p.id); return bs ? bs.y0 + LV[ms.level] * bs.T0 : null; },
  barY(b, p, H) { const ms = b.ms, tg = this.target(ms, p); if (tg == null || ms.st === 'prepara') return null; if (ms.st === 'baja') return -0.2 * H + (tg + 0.2 * H) * ease.outCubic(ms.T / 1.3); return tg; },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms; ms.T += dt;
    for (const p of live) if (p.g && !ms.base.has(p.id) && (ms.level > 0 || ms.st !== 'prepara')) p.g.out = true;   // llega tarde: mira esta ronda
    if (ms.st === 'prepara') { const d = ms.level ? 2.2 : 3;
      for (const p of live) { const g = p.g; if (!g || g.out) continue; const A = As.get(p), ny = p.c[1]; let bs = ms.base.get(p.id); if (!bs || ms.T < 0.2) { bs = { y0: ny, T0: A.torso }; ms.base.set(p.id, bs); }
        bs.y0 = Math.min(bs.y0 + dt * A.torso * 0.15, ny); bs.T0 += (A.torso - bs.T0) * Math.min(1, dt * 3); }
      if (ms.T >= d) { ms.st = 'baja'; ms.T = 0; ms.passed = new Set(); ms.under = new Map(); }
      return false; }
    if (ms.st === 'baja') { if (ms.T >= 1.3) { ms.st = 'pasa'; ms.T = 0; b.shake = 0.15; } return false; }
    // ¡pasa por debajo!
    for (const p of live) { const g = p.g; if (!g || g.out || ms.passed.has(p.id)) continue; const tg = this.target(ms, p), bs = ms.base.get(p.id); if (tg == null) continue; const ny = p.c[1];
      g.flex = Math.max(g.flex || 0, (ny - bs.y0) / Math.max(1, bs.T0));
      const u = ny > tg ? (ms.under.get(p.id) || 0) + dt : 0; ms.under.set(p.id, u);
      if (u > 0.35) { ms.passed.add(p.id); const A = As.get(p); b.say(p, A, ms.level >= 4 ? '¡LIMBO DE FUEGO!' : '¡LIMBO!', { col: '#39ff14', big: true, pts: 100 * (ms.level + 1), moment: 120 + ms.level * 60 }); b.parts.sparks(A.top.x, tg, '#39ff14', 30, k); } }
    if (ms.T < 3.4) return false;
    for (const p of live) { const g = p.g; if (!g || g.out || ms.passed.has(p.id) || !ms.base.has(p.id)) continue; g.out = true; const A = As.get(p), tg = this.target(ms, p);
      b.say(p, A, '¡FUERA!', { col: '#ff2d55', big: true, moment: 150 }); b.parts.shards(A.top.x, tg, ms.level >= 4 ? '#ff7a00' : '#ff3df0', 40, k, 1.1); }
    ms.level++; const alive = live.filter(p => p.g && !p.g.out && ms.base.has(p.id)).length;
    if (!alive || ms.level >= LV.length) return true;
    ms.st = 'prepara'; ms.T = 0; return false;
  },
  rankKey(b, p) { return (p.g && !p.g.out ? 1 : 0) * 1e6; },
  recKey(r) { return (r.out ? 0 : 1) * 1e6; },
  meter(b, p) { const ms = b.ms, bs = ms.base && ms.base.get(p.id); if (!p.g || p.g.out || !bs) return null; const d = (p.c[1] - bs.y0) / Math.max(1, bs.T0), tgt = LV[ms.level]; return { f: Math.max(0, d / (tgt * 1.25)), col: d > tgt ? '#39ff14' : '#ff3df0', mark: 0.8 }; },
  auraOf(b, p) { if (!p.g || p.g.out) return null; if (b.ms.passed && b.ms.passed.has(p.id)) return ['#39ff14', 0.55, 0]; return undefined; },
  drawWorld(b, x, live, As, W, H, k, t) {
    const ms = b.ms, fire = ms.level >= 4;
    for (const p of live) { const g = p.g, A = As.get(p); if (!g || !ms.base.has(p.id)) continue;
      if (g.out) { const [x0, y0, x1, y1] = A.box; x.save(); x.fillStyle = 'rgba(30,30,40,0.4)'; x.fillRect(x0 - 10 * k, y0 - 10 * k, x1 - x0 + 20 * k, y1 - y0 + 20 * k); x.restore(); stamp(x, A.sh[0], (A.sh[1] + A.hp[1]) / 2, Math.max(150 * k, A.sw * 2.4), 'FUERA', '#ff2d55', k); continue; }
      const y = this.barY(b, p, H); if (y == null) continue; const half = Math.max(A.sw * 1.6, 90 * k), x0 = A.sh[0] - half, x1 = A.sh[0] + half, ok = ms.passed.has(p.id);
      const col = ok ? '#39ff14' : fire ? '#ff7a00' : '#ff3df0';
      x.save(); // postes
      for (const px of [x0, x1]) { const g2 = x.createLinearGradient(px - 6 * k, 0, px + 6 * k, 0); g2.addColorStop(0, '#555'); g2.addColorStop(0.5, '#eee'); g2.addColorStop(1, '#444'); x.fillStyle = g2; x.fillRect(px - 5 * k, y, 10 * k, H - y); }
      // barra de neón (o de fuego)
      x.lineCap = 'round'; x.shadowColor = col; x.shadowBlur = 26 * k; x.strokeStyle = col; x.lineWidth = 16 * k; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke();
      x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 5 * k; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke();
      if (!ok && !fire) { x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 16 * k; x.setLineDash([18 * k, 18 * k]); x.lineDashOffset = -t * 60 * k; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.setLineDash([]); }
      x.restore();
      if (fire && ms.st === 'pasa' && !ok && Math.random() < 0.9) b.parts.add({ t: 'g', x: rnd(x0, x1), y, vx: rnd(-20, 20) * k, vy: rnd(-160, -60) * k, g: -40 * k, dr: 1, life: rnd(0.3, 0.7), s: rnd(10, 22) * k, col: Math.random() < 0.5 ? '#ff7a00' : '#ffd000' });
      if (ms.st === 'pasa' && !ok) { const ny = p.c[1]; x.save(); x.strokeStyle = 'rgba(255,255,255,0.7)'; x.setLineDash([6 * k, 6 * k]); x.lineWidth = 2 * k; x.beginPath(); x.moveTo(A.top.x - 40 * k, ny); x.lineTo(A.top.x + 40 * k, ny); x.stroke(); x.restore(); }
    }
  },
  hud(b, x, live, W, H, k, t) {
    const ms = b.ms; b.ranking(x, live, W, k, t, 'SIGUEN', p => p.g && !p.g.out ? fmt(p.g.show) : 'FUERA');
    x.save(); x.textAlign = 'left'; mangaText(x, `NIVEL ${ms.level + 1}`, 24 * k, 40 * k, 40, k, { align: 'left', fill: ms.level >= 4 ? '#ff7a00' : '#ff3df0', fill2: ms.level >= 4 ? '#a31000' : '#6b0f5c' }); x.restore();
    const msg = ms.st === 'prepara' ? (ms.level ? '¡MÁS BAJO!' : '¡DE PIE Y RECTOS!') : ms.st === 'baja' ? (ms.level >= 4 ? '¡LIMBO DE FUEGO!' : '¡AHÍ VIENE!') : '¡POR DEBAJO!';
    mangaText(x, msg, W / 2, H * 0.1, 58, k, { fill: '#ffe600', fill2: '#ff7a00', halo: '#000', scale: ease.outBack(Math.min(1, ms.T / 0.3)), rot: -0.04 });
    if (ms.st === 'pasa') { const f = Math.max(0, 1 - ms.T / 3.4), bw = W * 0.3; x.save(); x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(W / 2 - bw / 2, H * 0.1 + 44 * k, bw, 12 * k); x.fillStyle = f < 0.3 ? '#ff2d55' : '#39ff14'; x.fillRect(W / 2 - bw / 2, H * 0.1 + 44 * k, bw * f, 12 * k); x.restore(); }
  },
};

// ---------- REY DE LA PISTA ----------
// Toda la noche, sin rondas: la corona es de quien más se ha movido en los últimos segundos (media de ~8 s). Para quitársela
// hay que superarle con claridad. Se cuenta el tiempo de reinado de cada uno y el récord de la noche; los reinados de más de
// 45 s entran en el Salón de la fama.
const rey = {
  name: 'REY DE LA PISTA', title: ['REY DE', 'LA PISTA'], go: '', eventPts: 0, eventFx: true, perSecond: false, continuous: true,
  start(b) { const ms = b.ms; ms.king = null; ms.since = b.t; ms.kE = new Map(); ms.reign = new Map(); ms.best = null; ms.gone = 0; ms.photo = {}; },
  update(b, live, As, dt, groove, P, k) {
    const ms = b.ms; if (!ms.kE) this.start(b);
    for (const p of live) { const g = p.g; if (!g) continue; const v = ms.kE.get(p.id) || 0; ms.kE.set(p.id, v + (g.E - v) * Math.min(1, dt / 8)); }
    const kingP = live.find(p => p.id === ms.king);
    if (ms.king != null && !kingP) { ms.gone += dt; if (ms.gone > 4) this.dethrone(b, null); } else ms.gone = 0;
    if (kingP) { ms.reign.set(ms.king, (ms.reign.get(ms.king) || 0) + dt); kingP.g.score = ms.reign.get(ms.king) * 10; }
    let best = null, bv = 0.5; for (const p of live) { const v = ms.kE.get(p.id) || 0; if (v > bv) { bv = v; best = p; } }
    const kv = kingP ? ms.kE.get(ms.king) || 0 : 0;
    if (best && best.id !== ms.king && (!kingP || bv > kv * 1.12 + 0.05)) { this.dethrone(b, kingP); ms.king = best.id; ms.since = b.t; ms.want = best.id; const A = As.get(best);
      b.say(best, A, '¡NUEVO REY!', { col: '#ffc928', big: true, huge: true }); b.parts.confettiBurst(A.top.x, A.top.y, 90, k); b.parts.ring(A.top.x, A.top.y, '#ffc928', k, 360, 18); }
    return false;
  },
  dethrone(b, kp) { const ms = b.ms; if (ms.king == null) return; const d = b.t - ms.since;
    if (!ms.best || d > ms.best.d) ms.best = { id: ms.king, d, col: kp ? kp.col : '#ffc928' };
    if (d >= 45) b.fame.add({ title: 'REY DE LA PISTA', value: `J${ms.king} · ${mmss(d)}`, col: kp ? kp.col : '#ffc928', crown: 'oro', frame: 'oro', game: 'REY DE LA PISTA', photo: ms.photo[ms.king] });
    ms.king = null; },
  crownOf(b, p) { const ms = b.ms; if (!ms.kE) return 0; if (p.id === ms.king) return 1; const ord = [...ms.kE.entries()].filter(([id]) => id !== ms.king).sort((a, c) => c[1] - a[1]).map(e => e[0]); const i = ord.indexOf(p.id); return i >= 0 && i < 2 && (ms.kE.get(p.id) || 0) > 0.5 ? i + 2 : 0; },
  rankKey(b, p) { return b.ms.reign ? b.ms.reign.get(p.id) || 0 : 0; },
  scoreText(b, p) { return mmss(b.ms.reign ? b.ms.reign.get(p.id) || 0 : 0); },
  meter(b, p) { const ms = b.ms; if (!ms.kE) return null; const v = ms.kE.get(p.id) || 0, kv = ms.king != null ? ms.kE.get(ms.king) || 1 : 1.5; return { f: v / Math.max(kv * 1.15, 1), col: p.id === ms.king ? '#ffc928' : p.col, mark: p.id === ms.king ? null : 0.97 }; },
  auraOf(b, p) { const ms = b.ms; if (!ms.kE) return null; if (p.id === ms.king) return ['#ffc928', 1.2, 0]; const kv = ms.king != null ? ms.kE.get(ms.king) || 0 : 0, v = ms.kE.get(p.id) || 0; return kv && v > kv * 0.92 ? [p.col, 0.55, 1] : null; },
  overhead(b, x, p, A, k, t, y) { const ms = b.ms; if (p.id !== ms.king) return; x.save(); x.font = PIX(10, k); x.textAlign = 'center'; outlined(x, `REINA ${mmss(b.t - ms.since)}`, A.top.x, y - 64 * k, '#ffc928', '#000', 4 * k); x.restore(); },
  drawWorld(b, x, live, As, W, H, k, t, P, cv) { const ms = b.ms; if (ms.want != null && cv) { const p = live.find(q => q.id === ms.want); if (p) ms.photo[p.id] = b.snapOne(cv, As.get(p)); ms.want = null; } },
  hud(b, x, live, W, H, k, t) {
    const ms = b.ms; if (!live.length && b.fame.list.length && (t % 16) > 8) { b.fame.drawWall(x, W, H, k, t, (t % 16) - 8); return; }
    x.save(); x.translate(W / 2, 46 * k); burst(x, 0, 0, 200 * k, 16, '#ffc928', '#000', t * 0.3, 4 * k, 0.42); x.restore();
    mangaText(x, 'REY DE LA PISTA', W / 2, 46 * k, 40, k, { fill: '#fff6b8', fill2: '#c88a00', halo: '#000' });
    x.save(); x.font = PIX(11, k); x.textAlign = 'center'; const kp = live.find(p => p.id === ms.king);
    outlined(x, kp ? `J${ms.king} REINA DESDE HACE ${mmss(b.t - ms.since)}` : live.length ? '¡LA CORONA ESTÁ LIBRE! ¡A BAILAR!' : '¡PONEOS DELANTE DE LA CÁMARA!', W / 2, 98 * k, kp ? kp.col : '#fff', '#000', 4 * k);
    if (ms.best) outlined(x, `RÉCORD DE LA NOCHE: J${ms.best.id} · ${mmss(ms.best.d)}`, W / 2, 122 * k, '#ffe600', '#000', 4 * k); x.restore();
    if (live.length) b.ranking(x, live, W, k, t, 'REINADOS', p => mmss(ms.reign ? ms.reign.get(p.id) || 0 : 0));
  },
};

export const EXTRA_MODES = { congelados, limbo, rey };
