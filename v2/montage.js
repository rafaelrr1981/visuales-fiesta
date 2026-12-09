// LONG MOVIE · montaje automático: analiza un vídeo largo (imagen y sonido), detecta los planos, puntúa cada momento
// y monta los mejores sobre el guion de efectos (6 huecos por vuelta, copiados del vídeo de referencia), que se repite
// tantas vueltas como pida la duración. La música sigue continua y los cortes caen en el compás.

// ---------------------------------------------------------------- guion (vuelta de 14,4 s del vídeo de referencia)
// entry: cómo entra el plano nuevo · len: segundos de la entrada · hold: cuánto del plano nuevo se ve al terminar de entrar
// (menos de 1 = parte del plano anterior se queda congelada detrás, como en el vídeo de referencia)
// tint: entra teñido de azul · role: qué tipo de plano conviene ahí
export const SCRIPT = [
  { name: 'Cara', at: 0.0, entry: 'dark', len: 0.55, hold: 1, tint: 0, drop: 0.2, role: 'face' },
  { name: 'Fondo', at: 1.37, entry: 'under', len: 1.8, hold: 0.72, tint: 0, drop: 0.1, role: 'texture' },
  { name: 'Flor', at: 3.27, entry: 'grow', len: 2.1, hold: 0.45, tint: 1, drop: 0.1, role: 'hero' },
  { name: 'Mosh', at: 8.27, entry: 'mosh', len: 2.0, hold: 1, tint: 0, drop: 1, role: 'motion' },
  { name: 'Ojo', at: 12.17, entry: 'dark', len: 1.4, hold: 0.6, tint: 0, drop: 0.3, role: 'detail' },
  { name: 'Corte', at: 13.77, entry: 'blocks', len: 0.3, hold: 1, tint: 0, drop: 0.4, role: 'punch' },
];
export const LOOP = 14.4;
export function scriptAt(tau, loopLen, entryK = 1) {
  const s = loopLen / LOOP, x = ((tau % loopLen) + loopLen) % loopLen; let k = SCRIPT.length - 1;
  for (let i = 0; i < SCRIPT.length; i++) if (x >= SCRIPT[i].at * s) k = i;
  const sl = SCRIPT[k], start = sl.at * s, next = (k + 1 < SCRIPT.length ? SCRIPT[k + 1].at : LOOP) * s, local = x - start;
  const len = Math.min((next - start) * 0.95, sl.len * s * entryK), p = len > 0 ? Math.min(1, local / len) : 1;
  return { k, slot: sl, local, p, len, dur: next - start, loop: Math.floor(tau / loopLen) };
}

// ---------------------------------------------------------------- análisis
function seekTo(v, t) { return new Promise(res => { let done = false; const fin = () => { if (done) return; done = true; v.removeEventListener('seeked', fin); res(); };
  v.addEventListener('seeked', fin); v.currentTime = t; setTimeout(fin, 2500); }); }
function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d > 1e-6) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, mx > 0 ? d / mx : 0, mx]; }
export async function analyzeVideo(file, opt, progress) {
  const url = URL.createObjectURL(file), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('No puedo leer ese vídeo')); });
  const dur = v.duration; if (!(dur > 2)) throw new Error('El vídeo es demasiado corto');
  const N = Math.round(Math.min(480, Math.max(60, dur * 2.5))), dt = dur / N;
  const W = 96, H = 54, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true });
  const thumbs = document.createElement('canvas'); thumbs.width = 48 * N; thumbs.height = 27; const tx = thumbs.getContext('2d');
  const S = []; let prev = null;
  for (let i = 0; i < N; i++) {
    const t = Math.min(dur - 0.05, (i + 0.5) * dt); await seekTo(v, t);
    cx.drawImage(v, 0, 0, W, H); tx.drawImage(cv, i * 48, 0, 48, 27);
    const d = cx.getImageData(0, 0, W, H).data, L = new Float32Array(W * H), hist = new Float32Array(48);
    let sl = 0, ss = 0, rg = 0, yb = 0, rg2 = 0, yb2 = 0, warm = 0;
    for (let k = 0, p = 0; k < W * H; k++, p += 4) { const r = d[p] / 255, g = d[p + 1] / 255, b = d[p + 2] / 255, [h, s, val] = hsv(r, g, b), l = 0.299 * r + 0.587 * g + 0.114 * b;
      L[k] = l; sl += l; ss += s; const a = r - g, c = 0.5 * (r + g) - b; rg += a; yb += c; rg2 += a * a; yb2 += c * c;
      hist[(s < 0.15 ? 12 + Math.min(3, Math.floor(l * 4)) * 0 : Math.floor(h * 12) % 12) + 16 * Math.min(2, Math.floor(val * 3))] += 1; }
    const n = W * H; for (let k = 0; k < 48; k++) hist[k] /= n;
    let sharp = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x, lap = 4 * L[k] - L[k - 1] - L[k + 1] - L[k - W] - L[k + W]; sharp += lap * lap; }
    let motion = 0; if (prev) { for (let k = 0; k < n; k++) motion += Math.abs(L[k] - prev[k]); motion /= n; }
    let lv = 0; for (let k = 0; k < n; k++) lv += (L[k] - sl / n) ** 2;
    const mrg = rg / n, myb = yb / n, colorful = Math.sqrt(Math.max(0, rg2 / n - mrg * mrg) + Math.max(0, yb2 / n - myb * myb)) + 0.3 * Math.hypot(mrg, myb);
    // prominencia del sujeto: contraste centro/bordes (un objeto claro en el centro sobre un fondo distinto)
    let cIn = 0, cOut = 0, nIn = 0, nOut = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const inC = Math.abs(x / W - 0.5) < 0.25 && Math.abs(y / H - 0.5) < 0.3, k = y * W + x; if (inC) { cIn += L[k]; nIn++; } else { cOut += L[k]; nOut++; } }
    const subject = Math.abs(cIn / nIn - cOut / nOut);
    let faces = 0, faceArea = 0;
    if (opt.face && i % 3 === 0) { try { const f = await opt.face(v); if (f) { faces = 1; faceArea = f; } } catch {} }
    S.push({ t, lum: sl / n, sat: ss / n, colorful, sharp: sharp / n, motion, contrast: Math.sqrt(lv / n), subject, hist, faces, faceArea });
    prev = L; if (i % 4 === 0) progress && progress('Analizando la imagen', i / N);
  }
  // las caras se buscan cada 3 muestras: se reparten a las vecinas
  for (let i = 0; i < N; i++) if (i % 3) { const j = i - (i % 3); S[i].faces = S[j].faces; S[i].faceArea = S[j].faceArea; }
  // planos: cambio brusco del histograma de color (umbral adaptativo)
  const dist = S.map((s, i) => i ? s.hist.reduce((a, h, k) => a + Math.abs(h - S[i - 1].hist[k]), 0) : 0);
  // un corte es un pico: mucho mayor que sus vecinos (así no confunde un plano movido con un cambio de plano)
  const isCut = S.map(() => false), gap = Math.max(1, Math.round(1.2 / dt));
  for (let i = 1; i < N; i++) { const nb = []; for (let j = Math.max(1, i - 5); j <= Math.min(N - 1, i + 5); j++) if (j !== i) nb.push(dist[j]);
    nb.sort((a, b) => a - b); const med = nb.length ? nb[nb.length >> 1] : 0; isCut[i] = dist[i] > 0.45 && dist[i] > 2.2 * med + 0.05; }
  for (let i = 1; i < N; i++) if (isCut[i]) for (let j = Math.max(1, i - gap); j <= Math.min(N - 1, i + gap); j++) if (j !== i && isCut[j] && dist[j] <= dist[i]) isCut[j] = false;
  let shot = 0; S.forEach((s, i) => { if (isCut[i]) shot++; s.shot = shot; s.cut = isCut[i]; });
  // sonido: envolvente, golpes y tempo
  progress && progress('Escuchando la música', 0);
  let audioInfo = null;
  try { audioInfo = await analyzeAudio(file); } catch (e) { console.warn('sin audio', e); }
  v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url);
  return { dur, N, dt, S, shots: shot + 1, audio: audioInfo, thumbs };
}
async function analyzeAudio(file) {
  const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
  const buf = await ctx.decodeAudioData(await file.arrayBuffer()); ctx.close && ctx.close();
  const sr = buf.sampleRate, ch = buf.numberOfChannels, n = buf.length, hop = Math.round(sr / 100), F = Math.floor(n / hop);
  const d0 = buf.getChannelData(0), d1 = ch > 1 ? buf.getChannelData(1) : d0;
  const env = new Float32Array(F), bass = new Float32Array(F); let lp = 0; const a = Math.exp(-2 * Math.PI * 150 / sr);
  for (let f = 0; f < F; f++) { let e = 0, eb = 0; for (let k = f * hop, end = k + hop; k < end; k++) { const x = (d0[k] + d1[k]) * 0.5; lp = a * lp + (1 - a) * x; e += x * x; eb += lp * lp; } env[f] = Math.sqrt(e / hop); bass[f] = Math.sqrt(eb / hop); }
  // fuerza de ataque: subida del log-energía (graves pesan doble)
  const on = new Float32Array(F); for (let f = 1; f < F; f++) on[f] = Math.max(0, Math.log(1e-4 + env[f]) - Math.log(1e-4 + env[f - 1])) + 2 * Math.max(0, Math.log(1e-4 + bass[f]) - Math.log(1e-4 + bass[f - 1]));
  // tempo por autocorrelación (70–180 BPM)
  let best = 0, lagB = 50; const maxF = Math.min(F, 6000);
  for (let lag = 33; lag <= 86; lag++) { let s = 0; for (let f = lag; f < maxF; f++) s += on[f] * on[f - lag]; s *= 1 + 0.12 * Math.exp(-(((60 / (lag / 100) - 124) / 30) ** 2)); if (s > best) { best = s; lagB = lag; } }
  const period = lagB / 100, bpm = 60 / period; let phase = 0, bp = -1;
  for (let ph = 0; ph < lagB; ph++) { let s = 0; for (let f = ph; f < maxF; f += lagB) s += on[f]; if (s > bp) { bp = s; phase = ph / 100; } }
  const loud = Math.max(...env) || 1;
  return { env, rate: 100, bpm, period, phase, loud, has: loud > 0.01 };
}

// ---------------------------------------------------------------- director: elige y ordena los planos
function rankNorm(arr) { const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), out = new Float32Array(arr.length); idx.forEach(([, i], r) => out[i] = r / Math.max(1, arr.length - 1)); return out; }
export function planMontage(A, opt = {}) {
  const S = A.S, N = S.length, frac = opt.len ?? 0.4, order = opt.order || 'impacto', vari = opt.vari ?? 0.3, rnd = mulberry(opt.seed || 1);
  // vuelta del guion ajustada al compás de la música
  let loopLen = LOOP;
  if (opt.sync !== false && A.audio && A.audio.has && A.audio.bpm > 60) { const bar = 4 * A.audio.period, bars = Math.max(4, Math.round(LOOP / bar)); loopLen = bars * bar; }
  const loops = Math.max(1, Math.round(A.dur * frac / loopLen)), total = loops * loopLen;
  // puntuación de cada muestra (rangos dentro del propio vídeo)
  const rc = rankNorm(S.map(s => s.colorful)), rs = rankNorm(S.map(s => s.sharp)), rm = rankNorm(S.map(s => s.motion)), rk = rankNorm(S.map(s => s.contrast)), rsub = rankNorm(S.map(s => s.subject));
  const aud = t => { if (!A.audio || !A.audio.has) return 0.5; const f = Math.min(A.audio.env.length - 1, Math.round(t * 100)); let s = 0, n = 0; for (let k = Math.max(0, f - 50); k < Math.min(A.audio.env.length, f + 50); k++) { s += A.audio.env[k]; n++; } return Math.min(1, s / n / A.audio.loud * 1.6); };
  const base = S.map((s, i) => { const dark = s.lum < 0.06 ? 0.5 : 0, flat = s.contrast < 0.04 ? 0.4 : 0;
    return 0.26 * rc[i] + 0.16 * rs[i] + 0.14 * rk[i] + 0.12 * rsub[i] + 0.12 * aud(s.t) + 0.2 * s.faces - dark - flat; });
  const role = { hero: i => 0.5 * rsub[i] + 0.4 * rc[i] - 0.3 * rm[i] + 0.2, face: i => S[i].faces * (0.6 + S[i].faceArea) + 0.2 * rk[i], texture: i => 0.5 * rs[i] + 0.3 * rk[i] - 0.2 * rsub[i],
    motion: i => 0.7 * rm[i] + 0.2 * rc[i], detail: i => 0.5 * rs[i] + 0.3 * rsub[i], punch: i => 0.6 * rm[i] + 0.4 * rk[i] };
  const used = []; // [t0, t1]
  const free = (t0, t1) => used.every(([a, b]) => t1 < a - 0.4 || t0 > b + 0.4);
  const spread = t => used.reduce((p, [a, b]) => p + Math.exp(-((((a + b) / 2 - t) / 6) ** 2)) * 0.25, 0);
  const plan = []; const sc = loopLen / LOOP;
  for (let L = 0; L < loops; L++) {
    const slots = SCRIPT.map((sl, k) => ({ k, start: L * loopLen + sl.at * sc, dur: ((k + 1 < SCRIPT.length ? SCRIPT[k + 1].at : LOOP) - sl.at) * sc, role: sl.role }));
    const prio = [2, 3, 1, 0, 4, 5], pick = {};
    for (const k of prio) { const s = slots[k]; let best = -1e9, bi = -1;
      for (let i = 0; i < N; i++) { const t0 = S[i].t, t1 = t0 + s.dur; if (t1 > A.dur - 0.05) continue;
        const j1 = Math.min(N - 1, i + Math.ceil(s.dur / A.dt)); if (S[j1].shot !== S[i].shot && s.dur > 1) continue;   // dentro de un mismo plano
        if (!free(t0, t1)) continue;
        let v = base[i] + 0.6 * role[s.role](i) - spread(t0) + (rnd() - 0.5) * vari;
        for (const kk of [k - 1, k + 1]) if (pick[kk] != null && S[pick[kk]].shot === S[i].shot) v -= 0.5;          // vecinos de planos distintos
        if (v > best) { best = v; bi = i; } }
      if (bi < 0) bi = Math.floor(rnd() * Math.max(1, N - 2));
      pick[k] = bi; used.push([S[bi].t, S[bi].t + s.dur]); }
    slots.forEach(s => plan.push({ ...s, src: S[pick[s.k]].t, si: pick[s.k] }));
  }
  if (order === 'cronologico') { for (let L = 0; L < loops; L++) { const seg = plan.slice(L * 6, L * 6 + 6), srcs = seg.map(p => p.src).sort((a, b) => a - b); seg.forEach((p, i) => p.src = srcs[i]); } }
  if (order === 'aleatorio') { const srcs = plan.map(p => p.src).sort(() => rnd() - 0.5); plan.forEach((p, i) => p.src = srcs[i]); }
  // la música: el tramo con más energía que dure lo que el montaje, empezando en un golpe
  let audioStart = 0;
  if (A.audio && A.audio.has && A.dur > total) { const env = A.audio.env, W = Math.round(total * 100); let s = 0, best = -1; const pre = new Float32Array(env.length + 1); for (let f = 0; f < env.length; f++) pre[f + 1] = pre[f] + env[f];
    for (let f = 0; f + W < env.length; f += 25) { s = pre[f + W] - pre[f]; if (s > best) { best = s; audioStart = f / 100; } }
    const per = A.audio.period; audioStart = A.audio.phase + Math.round((audioStart - A.audio.phase) / per) * per; audioStart = Math.max(0, Math.min(A.dur - total, audioStart)); }
  return { plan, loops, loopLen, total, audioStart, bpm: A.audio && A.audio.has ? A.audio.bpm : 0, shots: A.shots };
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- reproductor: dos vídeos que se turnan + música continua
export class Player {
  constructor(file, M) {
    this.url = URL.createObjectURL(file); this.M = M; this.k = -1; this.cur = 0;
    const mk = () => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = this.url; return v; };
    this.v = [mk(), mk()]; this.aud = document.createElement('audio'); this.aud.src = this.url; this.aud.preload = 'auto';
    this.playing = false; this.clock0 = 0; this.wraps = 0; this.lastTau = 0;
  }
  async start() {
    const M = this.M; this.k = -1; this.cur = 0;
    await this.prep(this.v[0], M.plan[0].src); this.v[0].play().catch(() => {}); this.k = 0;
    if (M.plan[1]) this.prep(this.v[1], M.plan[1].src);
    this.aud.currentTime = M.audioStart; try { await this.aud.play(); this.useAudio = true; } catch { this.useAudio = false; }
    this.clock0 = performance.now(); this.playing = true;
  }
  prep(v, t) { v.pause(); return new Promise(res => { const fin = () => { v.removeEventListener('seeked', fin); res(); }; v.addEventListener('seeked', fin); v.currentTime = t; setTimeout(fin, 1500); }); }
  time() { if (!this.playing) return 0; if (this.useAudio && !this.aud.paused) { const x = this.aud.currentTime - this.M.audioStart; if (x >= 0) return x; } return (performance.now() - this.clock0) / 1000; }
  tick() {
    if (!this.playing) return null; const M = this.M; let tau = this.time();
    if (tau >= M.total) { this.aud.currentTime = M.audioStart; this.clock0 = performance.now(); tau = 0; this.k = -1; this.wraps++; }   // vuelve a empezar
    let k = 0; for (let i = 0; i < M.plan.length; i++) if (tau >= M.plan[i].start) k = i;
    if (k !== this.k) {
      const nx = this.v[1 - this.cur]; this.cur = 1 - this.cur; const want = M.plan[k].src + (tau - M.plan[k].start);
      if (Math.abs(nx.currentTime - want) > 0.4) nx.currentTime = want; nx.play().catch(() => {});
      this.v[1 - this.cur].pause(); this.k = k;
      const n2 = M.plan[(k + 1) % M.plan.length]; if (n2) this.prep(this.v[1 - this.cur], n2.src);
    }
    this.lastTau = tau; return { el: this.v[this.cur], tau, k };
  }
  pause() { if (!this.playing) return; this.pt = this.time(); this.stop(); this.paused = true; }
  // salta a un instante del montaje (rebobinar o avanzar con el dedo); el siguiente tick vuelve a colocar los vídeos
  seek(tau) { const M = this.M; tau = ((tau % M.total) + M.total) % M.total; this.k = -1; this.lastTau = tau; this.pt = tau;
    try { this.aud.currentTime = M.audioStart + tau; } catch {}
    if (this.playing) this.clock0 = performance.now() - tau * 1000; }
  resume() { if (!this.paused) return; this.paused = false; this.aud.play().catch(() => {}); this.v[this.cur].play().catch(() => {}); this.clock0 = performance.now() - (this.pt || 0) * 1000; this.playing = true; }
  async restart(M) { this.stop(); this.paused = false; if (M) this.M = M; this.wraps = 0; await this.start(); }
  stop() { this.playing = false; this.v.forEach(v => v.pause()); this.aud.pause(); }
  dispose() { this.stop(); this.v.forEach(v => { v.removeAttribute('src'); v.load(); }); this.aud.removeAttribute('src'); URL.revokeObjectURL(this.url); }
}
