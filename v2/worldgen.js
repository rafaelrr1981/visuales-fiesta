// Generadores de los mundos pixel: cada uno dibuja sus capas fijas (cielo, escenario, primer plano), su suelo
// caminable (rejilla de navegación) y sus objetos de serie con lo que se puede hacer con ellos.
// Tres estilos de partida (bosque pintado, diorama isométrico de tramas, 8 bits sobre negro), tres mezclas nuevas
// (ciudad con lluvia, templo synthwave, discoteca isométrica), una sala de recreativa de principios de los 90, el glitch
// 8 bits y cinco mundos de vídeos (oasis del faraón, skyline synthwave y tres dioramas hechos con caracteres ASCII).
import { PixBuf, rgb, shade, mix, ramp as ramp0, bayer as bayer0, rngf, fbm, vnoise, text, textW, scaleArt, drawFigure, glyph, unpack, pack } from './pixel.js';
// K = escala de diseño (líneas del lienzo / 180; puede no ser entera): las medidas se multiplican por K y los sprites se
// dibujan a su tamaño base y se amplían con EPX. KI = K entero para textos y tramas. Todo cae en la rejilla del lienzo.
let K = 1, KI = 1;
// el tramado va siempre a 1 píxel del lienzo (= 1 píxel de la rejilla)
let GR = 1;
const snapTo = (v, q) => Math.round(v / q) * q;   // a la rejilla del lienzo (estrellas fugaces, lluvia de luces)
const bayer = (x, y) => bayer0(Math.floor(x / GR), Math.floor(y / GR)), ramp = (R, t, x, y) => ramp0(R, t, Math.floor(x / GR), Math.floor(y / GR));

const C = a => a.map(rgb);
// ---------- navegación ----------
// escena (vista lateral): el suelo es una banda; rejilla de 4×3 píxeles
export function sceneNav(aW, aH, top, bottom, blockFn) {
  const cw = 4 * K, ch = 3 * K, gw = Math.floor(aW / cw), gh = Math.max(2, Math.floor((bottom - top) / ch)), walk = new Uint8Array(gw * gh).fill(1);
  if (blockFn) for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (blockFn((x + 0.5) * cw, top + (y + 0.5) * ch)) walk[y * gw + x] = 0;
  return { kind: 'scene', gw, gh, walk, cw, ch, top, toS: (x, y, z = 0) => [x * cw, top + y * ch - z], unit: 6 };
}
// isométrica: n×n baldosas
export function isoNav(aW, aH, n, tw, oy) {
  const th = tw / 2, ox = Math.round(aW / 2), walk = new Uint8Array(n * n).fill(1);
  return { kind: 'iso', gw: n, gh: n, walk, n, tw, th, ox, oy, toS: (x, y, z = 0) => [ox + (x - y) * tw / 2, oy + (x + y) * th / 2 - z], unit: 1 };
}
const diamond = (I, gx, gy, z = 0) => { const a = I.toS(gx, gy, z), b = I.toS(gx + 1, gy, z), c = I.toS(gx + 1, gy + 1, z), d = I.toS(gx, gy + 1, z); return [a, b, c, d]; };
function isoBox(pb, I, gx, gy, w, d, h, top, left, right) {
  const A = I.toS(gx, gy, h), B = I.toS(gx + w, gy, h), Cc = I.toS(gx + w, gy + d, h), D = I.toS(gx, gy + d, h);
  pb.poly([D, Cc, [Cc[0], Cc[1] + h], [D[0], D[1] + h]], left); pb.poly([Cc, B, [B[0], B[1] + h], [Cc[0], Cc[1] + h]], right); pb.poly([A, B, Cc, D], top);
}
// sprite de un objeto: lienzo pequeño + punto de apoyo (pies) dentro del lienzo
function spr(w, h, draw) { const b = new PixBuf(w, h), g0 = GR; GR = 1; draw(b); GR = g0; const pb = K > 1 ? scaleArt(b, K) : b; return { pb, w: pb.w, h: pb.h, ax: Math.round(pb.w / 2), ay: pb.h - 1, base: b }; }

// ---------- objetos comunes ----------
const PROP = (name, verbs, s, extra = {}) => ({ name, verbs, s, slots: 2, weight: 1, ...extra });
function bench(pal) { return spr(22, 12, p => { p.rect(1, 4, 20, 3, pal[2]); p.rect(1, 4, 20, 1, pal[3]); p.rect(3, 7, 2, 5, pal[1]); p.rect(17, 7, 2, 5, pal[1]); p.rect(1, 0, 20, 2, pal[2]); p.rect(2, 2, 2, 2, pal[1]); p.rect(18, 2, 2, 2, pal[1]); }); }
function lamp(post, glass, glow) { return spr(9, 30, p => { p.rect(4, 6, 1, 24, post); p.rect(3, 28, 3, 2, post); p.rect(2, 1, 5, 6, post); p.rect(3, 2, 3, 4, glass); p.px(4, 0, post); p.ellipse(4, 4, 4, 3, (x, y) => bayer(x, y) < 0.25 ? glow : 0); p.rect(3, 2, 3, 4, glass); }); }
function flameAt(pb, x, y, t, k = 1) { const f = Math.floor(t * 12) % 3, H = [rgb('#fff4b0'), rgb('#ffc23a'), rgb('#ff6a1a'), rgb('#b8230e')];
  for (let j = 0; j < 6 * k; j++) { const w = Math.max(0, Math.round((2.2 - j * 0.35 / k) * k + ((f + j) % 2 ? 0.4 : -0.2))); for (let i = -w; i <= w; i++) pb.px(x + i + (j > 2 && f === 1 ? 1 : 0), y - j, H[Math.min(3, Math.floor(Math.abs(i) / Math.max(1, w) * 2 + j / (2.5 * k)))]); } }
export function glowDot(pb, x, y, c, r = 2) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r && bayer(x + i, y + j) > d / (r + 0.5)) pb.px(x + i, y + j, c); } }

// semilla ≠ 1 → otra composición: los objetos se recolocan al azar sin pisarse (los de pared se deslizan por su pared)
function scatter(props, v, kind, n, walk, avoid) { const used = [];
  for (const p of props) { if (p.fixed || p.invisible) continue;
    for (let t = 0; t < 60; t++) { let x, y;
      if (kind === 'scene') { x = 0.07 + v() * 0.86; y = 0.06 + v() * 0.88; }
      else if (p.wall === 'back') { x = 1 + v() * (n - 2.5); y = p.y; } else if (p.wall === 'left') { x = p.x; y = 1.5 + v() * (n - 3); }
      else { x = 1 + Math.floor(v() * (n - 2)) + 0.5; y = 1 + Math.floor(v() * (n - 2)) + 0.5; }
      if (kind === 'iso' && !p.wall && ((walk && !walk[Math.floor(y) * n + Math.floor(x)]) || (avoid && avoid(x, y)))) continue;
      if (t < 50 && used.some(([ux, uy]) => kind === 'scene' ? Math.abs(ux - x) < 0.13 && Math.abs(uy - y) < 0.35 : Math.hypot(ux - x, uy - y) < 1.6)) continue;
      p.x = x; p.y = y; break; }
    used.push([p.x, p.y]); } }
const vary = seed => seed !== 1 ? rngf(seed * 7919 + 3) : null;

// =====================================================================================================
export const WORLD_LIST = [
  ['bosque', 'Bosque encantado'], ['isla', 'Isla diorama'], ['ocho', '8 bits nocturno'],
  ['ciudad', 'Ciudad de lluvia'], ['templo', 'Templo synthwave'], ['disco', 'Discoteca 8 bits'], ['arcade', 'Recreativa 90'], ['glitch', 'Glitch 8 bits'],
  ['faraon', 'Oasis del faraón'], ['skyline', 'Skyline synthwave'],
];
export const WORLDS = {};

// ---------- 1. BOSQUE ENCANTADO (pixel pintado, verdes y teal, luciérnagas) ----------
WORLDS.bosque = { kind: 'scene', land: C(['#070b10', '#0f1f24', '#1b3a35', '#2e5b45', '#548253', '#93ad63', '#bdc06e', '#d7efe2', '#2c3c40', '#58696a', '#9aa79a', '#f4efc0']), landY: 0.6, tint: [0.85, 0.98, 0.9],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), G = C(['#070b10', '#0b141a', '#0f1f24', '#142b2c', '#1b3a35', '#23493d', '#2e5b45', '#3d6e4c', '#548253', '#6f985a', '#93ad63', '#bdc06e', '#e2d98a']);
    const S = C(['#1e2a2e', '#2c3c40', '#3e5054', '#58696a', '#76877f', '#9aa79a']), L = C(['#6fbfb4', '#a8dcd0', '#d7efe2', '#fffbe2']);
    const top = Math.round(aH * 0.62), sky = new PixBuf(aW, aH), mid = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    // fondo: masa de selva en capas, más azulada al fondo
    sky.rect(0, 0, aW, aH, (x, y) => ramp(G.slice(0, 5), 0.15 + 0.5 * fbm(x / (40 * K), y / (30 * K), seed) + 0.2 * (y / aH), x, y));
    const v = vary(seed), dx = Math.round(aW * (v ? 0.24 + v() * 0.52 : 0.64)), dw = Math.round(aW * (v ? 0.1 + v() * 0.06 : 0.13)), dt = Math.round(aH * 0.07), db = Math.round(aH * (v ? 0.36 + v() * 0.1 : 0.42)), fromR = dx < aW * 0.5;
    // abertura luminosa (puerta de piedra al fondo) con el cielo y la selva lejana
    sky.rect(dx - dw / 2, dt, dw, db - dt, (x, y) => ramp(L, 1 - (y - dt) / (db - dt) * 0.8 + (fbm(x / (9 * K), y / (9 * K), seed + 3) - 0.5) * 0.5, x, y));
    sky.rect(dx - dw / 2, Math.round(dt + (db - dt) * 0.55), dw, Math.round((db - dt) * 0.45), (x, y) => fbm(x / (6 * K), y / (5 * K), seed + 9) > 0.48 ? ramp(G.slice(6, 12), fbm(x / (4 * K), y / (4 * K), seed), x, y) : 0);
    for (const s of [-1, 1]) sky.rect(dx + s * (dw / 2 + 2 * K) - 2 * K, dt - 4 * K, 4 * K, db - dt + 6 * K, (x, y) => ramp(S, 0.3 + fbm(x / (3 * K), y / (5 * K), seed) * 0.6, x, y));
    sky.rect(dx - dw / 2 - 4 * K, dt - 6 * K, dw + 8 * K, 5 * K, (x, y) => ramp(S, 0.5 + fbm(x / (3 * K), y / (3 * K), seed) * 0.5, x, y));
    // escalera de piedra que sube hacia la luz
    const st0 = [Math.round(aW * (fromR ? 0.82 : 0.18)), top + 2 * K], st1 = [fromR ? dx + dw / 2 - 2 * K : dx - dw / 2 + 2 * K, db]; const steps = 9;
    for (let k = 0; k < steps; k++) { const t0 = k / steps, t1 = (k + 1) / steps, x0 = st0[0] + (st1[0] - st0[0]) * t0, y0 = st0[1] + (st1[1] - st0[1]) * t0, y1 = st0[1] + (st1[1] - st0[1]) * t1, w = (46 - k * 3.2) * K;
      const sx0 = fromR ? x0 + 6 * K - w : x0 - 6 * K; mid.rect(sx0, y1, w, y0 - y1, (x, y) => ramp(S, (y - y1) < 2 * K ? 0.95 : 0.45 + fbm(x / (4 * K), y / (2 * K), seed) * 0.3, x, y));
      mid.rect(sx0, y1, w, 2 * K, (x, y) => fbm(x / (3 * K), y / K, seed + 5) > 0.55 ? G[8 + ((x + y) & 1)] : 0); }
    // matas de hojas: grupos de elipses con luz arriba a la izquierda
    const leafBlob = (pb, cx, cy, rx, ry, R) => { const k = 5 + (r() * 4 | 0), ph = r() * 6.28;
      pb.ellipse(cx, cy, rx * 1.15, ry * 1.15, (x, y, u, v) => { const a = Math.atan2(v, u), d = Math.hypot(u, v) / 1.15, edge = 1 - 0.22 * (0.5 + 0.5 * Math.sin(a * k + ph)) - 0.12 * vnoise(x / 2, y / 2, seed);
        if (d > edge) return 0; const lit = 0.62 - u * 0.25 - v * 0.4 + (fbm(x / (3 * K), y / (3 * K), seed) - 0.5) * 0.45 - d * 0.18;
        const vein = ((Math.floor(x / K) - Math.floor(y / K) + Math.round(cx / K)) % 5 === 0 && d < edge - 0.15) ? 0.22 : 0; return ramp(R, lit + vein, x, y); }); };
    for (let i = 0; i < aW / (6 * K); i++) { const x = r() * aW, y = r() * top * 0.95; if (Math.abs(x - dx) < dw * 0.7 && y < db) continue; leafBlob(mid, x, y, (4 + r() * 9) * K, (3 + r() * 6) * K, G.slice(2, 9)); }
    for (let i = 0; i < aW / (14 * K); i++) { const x = r() * aW; leafBlob(mid, x, top - (2 + r() * 10) * K, (5 + r() * 8) * K, (3 + r() * 5) * K, G.slice(4, 11)); }
    // lianas
    for (let i = 0; i < aW / (30 * K); i++) { const x = r() * aW | 0, len = 15 * K + r() * top * 0.5; for (let y = 0; y < len; y++) { const ox = Math.round(Math.sin(y / (7 * K)) * 1.5 * K); mid.rect(x + ox, y, K, 1, G[5]); if (y % (6 * K) < K) mid.rect(x + ox + K, y, K, 1, G[8]); } }
    // suelo de musgo con un camino de losas
    mid.rect(0, top, aW, aH - top, (x, y) => ramp(G.slice(1, 9), 0.25 + fbm(x / (14 * K), y / (6 * K), seed + 1) * 0.6 + (y - top) / (aH - top) * 0.15, x, y));
    for (let y = top + 3 * K; y < aH; y += 5 * K) for (let x = ((y / K * 3) % 9) * K; x < aW; x += (9 + (r() * 4 | 0)) * K) if (Math.abs((y - top) / (aH - top) - 0.5) < 0.38 && r() < 0.8) mid.rect(x, y, 7 * K, 3 * K, (xx, yy) => ramp(S, 0.35 + fbm(xx / (2 * K), yy / (2 * K), seed) * 0.5 + (yy - y < K ? 0.25 : 0), xx, yy));
    // haz de luz desde la puerta (tramado claro)
    mid.poly(fromR ? [[dx - dw / 2, db], [dx + dw / 2, db], [dx + dw * 2.2, aH], [dx - dw * 0.2, aH]] : [[dx - dw / 2, db], [dx + dw / 2, db], [dx + dw * 0.2, aH], [dx - dw * 2.2, aH]], (x, y) => { const f = 1 - (y - db) / (aH - db); return bayer(x, y) < 0.02 + 0.1 * f * f ? L[2] : 0; });
    // primer plano: hojas grandes en las esquinas
    for (const sx of [0, aW]) for (let i = 0; i < 4; i++) leafBlob(fg, sx + (sx ? -1 : 1) * (r() * 26 * K), aH - r() * aH * 0.45, (10 + r() * 12) * K, (6 + r() * 8) * K, G.slice(6, 13));
    for (let i = 0; i < aW / (9 * K); i++) { const x = r() * aW | 0, h = 3 + r() * 6 | 0; for (let k = 0; k < h; k++) fg.rect(x + (k % 3 === 2 ? K : 0), aH - (k + 1) * K, K, K, G[7 + (k & 1)]); }
    const nav = sceneNav(aW, aH, top + 3 * K, aH - 4 * K);
    const props = [
      { ...PROP('Banco de piedra', ['sentarse'], bench([S[0], S[1], S[3], S[5]]), { x: 0.22, y: 0.55, slots: 2 }) },
      { ...PROP('Fuente', ['beber', 'chapotear'], spr(26, 16, p => { p.ellipse(13, 10, 12, 5, S[3]); p.ellipse(13, 9, 10, 3.5, L[0]); p.ellipse(13, 9, 7, 2, L[1]); p.rect(11, 0, 4, 9, S[4]); p.rect(12, 0, 2, 2, L[2]); }), { x: 0.5, y: 0.75, water: 1 }) },
      { ...PROP('Farol', ['calentarse'], lamp(S[1], rgb('#ffcf6a'), rgb('#f29a3e')), { x: 0.78, y: 0.35, light: rgb('#ffcf6a') }) },
      { ...PROP('Setas brillantes', ['oler', 'bailar'], spr(14, 8, p => { for (const [x, y, s] of [[3, 7, 3], [8, 7, 4], [12, 7, 2]]) { p.rect(x - 0, y - s, 1, s, rgb('#d7efe2')); p.ellipse(x, y - s, s * 0.8 + 1, s * 0.5, (xx, yy) => bayer(xx, yy) < 0.7 ? rgb('#6fffe0') : rgb('#2fb8a8')); } }), { x: 0.9, y: 0.8, glow: rgb('#6fffe0') }) },
      { ...PROP('Gato', ['acariciar'], spr(12, 10, p => { const W = rgb('#e8e4dc'), D = rgb('#9a9a9a'), P = rgb('#f2a0a0'); p.ellipse(6, 7, 5, 2.5, W); p.rect(2, 2, 5, 4, W); p.px(2, 1, W); p.px(6, 1, W); p.px(3, 3, rgb('#2a2a2a')); p.px(5, 3, rgb('#2a2a2a')); p.px(4, 4, P); p.rect(10, 4, 1, 4, D); p.px(11, 3, D); }), { x: 0.35, y: 0.25, slots: 1, cat: 'animal' }) },
    ];
    if (v) scatter(props, v, 'scene');
    return { sky, mid, fg, nav, props, horizon: top, ambient: 'fireflies' };
  } };

// ---------- 2. ISLA DIORAMA (isométrica, texturas de trama tipo texto, verdes y azules sobre negro) ----------
WORLDS.isla = { kind: 'iso', land: C(['#000000', '#0b1e5c', '#1236b8', '#2a6cff', '#67b7ff', '#0b3d1a', '#10a33a', '#2bd94f', '#8cff6a', '#c86414', '#ff9f1a', '#e9f7ff']), tint: [1, 1, 1],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), n = 12, tw = Math.max(12, Math.min(Math.round(10 * K) * 2, Math.floor(aW * 0.82 / n / 2) * 2)), th = tw / 2, T = Math.round(th * 2.2);
    const I = isoNav(aW, aH, n, tw, Math.round(aH / 2 - n * th / 2 - T / 2 + 4 * K)), back = new PixBuf(aW, aH), base = new PixBuf(aW, aH);
    const Gr = C(['#062a12', '#0b3d1a', '#10712c', '#10a33a', '#2bd94f', '#8cff6a']), Bl = C(['#050f33', '#0b1e5c', '#1236b8', '#2a6cff', '#67b7ff', '#cfe8ff']), Dirt = C(['#3a1a08', '#6b3410', '#c86414']);
    back.clear(rgb('#000000')); for (let i = 0; i < aW * aH / (260 * K * K); i++) back.rect(r() * aW | 0, r() * aH | 0, K, K, r() < 0.8 ? rgb('#1a2a4a') : rgb('#5a7ab0'));
    // río: baldosas en diagonal con un meandro
    const v = vary(seed), mc = v ? [[0, 0], [n - 3, 0], [0, n - 3]][(v() * 3) | 0] : [0, 0], inM = (gx, gy) => gx >= mc[0] && gx < mc[0] + 3 && gy >= mc[1] && gy < mc[1] + 3;
    const rc = v ? 3 + v() * (n - 7) : 5, ra = v ? 1 + v() * 2.5 : 2, rf = v ? 1.5 + v() * 1.6 : 2.2, rp = v ? v() * 6.28 : 0;
    const river = new Set(); for (let gy = 0; gy < n; gy++) { const gx = Math.round(rc + Math.sin(gy / rf + rp) * ra); for (const g2 of [gx, gx + 1]) if (g2 >= 0 && g2 < n && !inM(g2, gy)) river.add(gy * n + g2); }
    // costados del bloque con columnas de trazos (como caracteres)
    const L0 = I.toS(0, n), B0 = I.toS(n, n), R0 = I.toS(n, 0);
    const side = (x, y, k) => { const d = y - (x < B0[0] ? L0[1] + (x - L0[0]) * 0.5 : R0[1] + (R0[0] - x) * 0.5); if (d < 3 * K) return ramp(Dirt, 0.6 + (bayer(x, y) - 0.5), x, y);
      const X = Math.floor(x / Math.max(1, KI >> 1)), Y = Math.floor(y / Math.max(1, KI >> 1)); const g = ((X * 7 + Math.floor(Y / 3) * 13) % 5 === 0) || ((X + Y) % 7 === 0 && bayer(x, y) < 0.4); return g ? Bl[k + 2] : Bl[k]; };
    base.poly([L0, B0, [B0[0], B0[1] + T], [L0[0], L0[1] + T]], (x, y) => side(x, y, 1)); base.poly([B0, R0, [R0[0], R0[1] + T], [B0[0], B0[1] + T]], (x, y) => side(x, y, 0));
    // cima: hierba con «letras» claras; agua en el río
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) { const w = river.has(gy * n + gx);
      base.poly(diamond(I, gx, gy), (x, y) => { const X = Math.floor(x / Math.max(1, KI >> 1)), Y = Math.floor(y / Math.max(1, KI >> 1)); if (w) return ((X * 3 + Y * 5) % 11 === 0) ? Bl[5] : ramp(Bl.slice(1, 4), 0.4 + 0.4 * vnoise(x / (5 * K), y / (3 * K), seed), x, y);
        const v = fbm(x / (7 * K), y / (5 * K), seed + gx); const glyph = ((X + (Y >> 1) * 3) % 4 === 0 && (Y & 1)) || ((X * 5 + Y * 3) % 13 === 0); return glyph ? Gr[v > 0.5 ? 5 : 4] : ramp(Gr.slice(1, 4), v, x, y); });
      if (!w) for (let f = 0; f < 3; f++) if (r() < 0.25) { const [x, y] = I.toS(gx + 0.15 + r() * 0.7, gy + 0.15 + r() * 0.7); base.rect(x | 0, y | 0, K, K, C(['#ff4fd8', '#ffe14d', '#ff3b3b', '#e9f7ff'])[(r() * 4) | 0]); } }
    for (const k of river) I.walk[k] = 0;
    // montaña azul al fondo (pirámide de 3×3)
    const [mx, my] = mc, m0 = I.toS(mx + 1.5, my + 1.5), mh = th * 5; const mA = I.toS(mx, my), mB = I.toS(mx + 3, my), mC = I.toS(mx + 3, my + 3), mD = I.toS(mx, my + 3), apex = [m0[0], m0[1] - mh];
    base.poly([mD, mC, apex], (x, y) => ((Math.floor(x / K) * 3 + Math.floor(y / K)) % 9 === 0) ? Bl[4] : ramp(Bl.slice(1, 4), 0.5 + 0.3 * vnoise(x / (4 * K), y / (6 * K), seed), x, y));
    base.poly([mC, mB, apex], (x, y) => ((Math.floor(x / K) + Math.floor(y / K) * 2) % 7 === 0) ? Bl[3] : ramp(Bl.slice(0, 3), 0.5 + 0.3 * vnoise(x / (4 * K), y / (6 * K), seed), x, y));
    base.poly([mA, mB, apex], (x, y) => 0); base.poly([mA, mD, apex], (x, y) => 0);
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) I.walk[(my + gy) * n + mx + gx] = 0;
    const tree = () => spr(16, 24, p => { p.rect(7, 14, 2, 10, rgb('#ff9f1a')); p.rect(8, 14, 1, 10, rgb('#c86414'));
      for (let k = 0; k < 7; k++) { const x = 2 + (k * 5) % 12, y = 2 + (k * 3) % 10, s = 4; p.rect(x, y, s, s, Gr[3 + (k % 3)]); p.rect(x, y, s, 1, Gr[5]); } });
    const props = [
      { ...PROP('Hoguera', ['calentarse', 'bailar'], spr(12, 10, p => { p.rect(1, 7, 10, 2, rgb('#6b3410')); p.rect(3, 6, 6, 1, rgb('#3a1a08')); }), { x: 8.5, y: 3.5, fire: [6, 6], light: rgb('#ff9f1a') }) },
      { ...PROP('Tienda', ['sentarse'], spr(20, 16, p => { p.poly([[10, 0], [19, 15], [1, 15]], rgb('#ff4fd8')); p.poly([[10, 0], [19, 15], [10, 15]], rgb('#b02a96')); p.poly([[10, 6], [13, 15], [7, 15]], rgb('#2a0a24')); }), { x: 9.5, y: 8.5, slots: 1 }) },
      { ...PROP('Barca', ['montar', 'sentarse'], spr(18, 8, p => { p.poly([[0, 2], [17, 2], [14, 7], [3, 7]], rgb('#c86414')); p.rect(1, 2, 16, 1, rgb('#ff9f1a')); }), { x: 6.5, y: 6.5, slots: 1, onWater: 1 }) },
      { ...PROP('Roca', ['sentarse', 'admirar'], spr(12, 8, p => p.ellipse(6, 5, 5.5, 3.5, (x, y, u, v) => ramp(Bl.slice(1, 5), 0.6 - u * 0.2 - v * 0.4, x, y))), { x: 3.5, y: 9.5 }) },
    ];
    if (v) { scatter(props, v, 'iso', n, I.walk); const rv = [...river]; const boat = props.find(p => p.onWater); if (boat && rv.length) { const k = rv[(v() * rv.length) | 0]; boat.x = k % n + 0.5; boat.y = ((k / n) | 0) + 0.5; } }
    const trees = v ? Array.from({ length: 5 + ((v() * 4) | 0) }, () => [(v() * n) | 0, (v() * n) | 0]) : [[10, 1], [11, 4], [2, 6], [9, 11], [4, 11], [1, 9]];
    for (const [gx, gy] of trees) { if (I.walk[gy * n + gx] && !props.some(p => Math.floor(p.x) === gx && Math.floor(p.y) === gy)) props.push({ ...PROP('Árbol', ['admirar', 'sentarse'], tree(), { x: gx + 0.5, y: gy + 0.5, slots: 1, solid: 1 }) }); }
    return { back, base, nav: I, props, ambient: 'river', river: [...river] };
  } };

// ---------- 3. 8 BITS NOCTURNO (negro, suelo de puntos, portal, antorchas, figuras blancas) ----------
WORLDS.ocho = { kind: 'iso', land: C(['#000000', '#ffffff', '#ff2bd6', '#2ee6ff', '#ff3b3b', '#39ff14', '#7b2cff', '#ffd400']), faceStyle: 'cga', tint: [1, 1, 1],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), n = 11, tw = Math.max(12, Math.min(Math.round(10 * K) * 2, Math.floor(aW * 0.8 / n / 2) * 2)), th = tw / 2;
    const I = isoNav(aW, aH, n, tw, Math.round(aH / 2 - n * th / 2 + 2 * K)), back = new PixBuf(aW, aH), base = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    const M = rgb('#ff2bd6'), Cy = rgb('#2ee6ff'), Rd = rgb('#ff3b3b'), Gn = rgb('#39ff14'), Pu = rgb('#7b2cff'), Wh = rgb('#ffffff'), Ye = rgb('#ffd400'), Gy = rgb('#8a8a8a');
    back.clear(rgb('#000000')); for (let i = 0; i < aW * aH / (300 * K * K); i++) back.rect(r() * aW | 0, r() * aH * 0.7 | 0, Math.max(1, KI >> 1), Math.max(1, KI >> 1), [Wh, Gy, Pu][(r() * 3) | 0]);
    back.ellipse(aW * 0.14, aH * 0.14, 6 * K, 6 * K, (x, y) => bayer(x, y) < 0.6 ? Gy : rgb('#c8c8c8'));
    // suelo de puntos en rombos (como en tus vídeos de 8 bits)
    const v = vary(seed), tri = v ? [[Cy, M, Rd], [Gn, Pu, Cy], [Ye, Rd, M], [Cy, Pu, Wh], [M, Gn, Ye]][(v() * 5) | 0] : [Cy, M, Rd], pl = v ? [1 + ((v() * (n - 5)) | 0), 1 + ((v() * (n - 5)) | 0)] : [7, 1];
    const holes = new Set(); for (let i = 0; i < 6; i++) holes.add(((r() * n) | 0) + ((r() * n) | 0) * n);
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) { if (holes.has(gy * n + gx)) { I.walk[gy * n + gx] = 0; continue; }
      const col = (gx + gy) % 3 === 0 ? tri[0] : (gx * gy) % 2 ? tri[1] : tri[2]; const D = diamond(I, gx, gy);
      const q = Math.max(1, KI >> 1); base.poly(D, (x, y) => { const X = Math.floor(x / q), Y = Math.floor(y / q); return ((X + Y) & 3) === 0 && (Y & 1) === 0 ? col : 0; }); base.line(D[0][0], D[0][1], D[1][0], D[1][1], (x, y) => (Math.floor(x / q) & 1) ? shade(col, 0.6) : 0); }
    // plataforma elevada con escalones
    { const q = Math.max(1, KI >> 1); isoBox(base, I, pl[0], pl[1], 3, 3, th * 2, (x, y) => ((Math.floor(x / q) + Math.floor(y / q)) & 3) === 0 ? Gn : 0, (x, y) => (Math.floor(y / q) & 1) ? rgb('#1b5a10') : 0, (x, y) => (Math.floor(x / q) & 1) ? rgb('#0f3a08') : 0); }
    // marcador tipo HUD en las esquinas (marcos, barras y contadores)
    fg.rect(6 * K, 6 * K, 9 * K, 9 * K, Wh); fg.rect(8 * K, 8 * K, 5 * K, 5 * K, rgb('#000000')); fg.rect(aW - 46 * K, 8 * K, 38 * K, 6 * K, (x, y) => (Math.floor(x / K) & 1) ? Gn : rgb('#1b5a10')); fg.rect(4 * K, aH * 0.35, K, aH * 0.4, Gn);
    text(fg, '01:00', aW - 30 * K, aH - 12 * K, Wh, 0, KI);
    const torch = () => spr(7, 22, p => { p.rect(2, 6, 3, 16, Wh); for (let y = 7; y < 22; y += 2) p.rect(2, y, 3, 1, Gy); p.rect(1, 4, 5, 2, Wh); });
    const props = [
      { ...PROP('Portal', ['teletransporte', 'admirar'], spr(30, 34, p => { p.ellipse(15, 15, 14, 14, Pu); p.ellipse(15, 15, 12, 12, 0); p.rect(13, 29, 4, 5, Gy); }), { x: 5.5, y: 4.5, portal: 1, slots: 1, weight: 1.4 }) },
      { ...PROP('Antorcha', ['calentarse'], torch(), { x: 2.5, y: 2.5, fire: [3, 4], light: Ye }) }, { ...PROP('Antorcha', ['calentarse'], torch(), { x: 8.5, y: 8.5, fire: [3, 4], light: Ye }) },
      { ...PROP('Terminal', ['mirar'], spr(16, 16, p => { p.rect(0, 6, 16, 10, Gy); p.rect(1, 0, 14, 10, Wh); p.rect(2, 1, 12, 8, rgb('#000000')); for (let y = 2; y < 8; y += 2) p.rect(3, y, 4 + (y * 3) % 7, 1, Gn); }), { x: 2.5, y: 7.5, screen: 1 }) },
      { ...PROP('Estatua', ['admirar'], spr(10, 24, p => { p.rect(1, 18, 8, 6, Gy); p.ellipse(5, 4, 2.5, 3, Wh); p.rect(3, 7, 4, 7, Wh); p.rect(2, 8, 1, 5, Wh); p.rect(7, 8, 1, 5, Wh); p.rect(3, 14, 1, 4, Wh); p.rect(6, 14, 1, 4, Wh); }), { x: 9.5, y: 4.5 }) },
      { ...PROP('Planta neón', ['oler'], spr(14, 16, p => { p.rect(4, 11, 6, 5, M); for (let k = 0; k < 5; k++) p.line(7, 11, 1 + k * 3, 1 + (k % 2) * 3, Gn); }), { x: 4.5, y: 9.5 }) },
    ];
    if (v) scatter(props, v, 'iso', n, I.walk, (x, y) => x >= pl[0] && x < pl[0] + 3 && y >= pl[1] && y < pl[1] + 3);
    return { back, base, fg, nav: I, props, ambient: 'stars8' };
  } };

// ---------- 4. CIUDAD DE LLUVIA (mezcla: fachadas del estilo pintado, de noche, con lluvia y neones) ----------
WORLDS.ciudad = { kind: 'scene', land: C(['#05070d', '#0b1220', '#152238', '#223450', '#344a66', '#4d6a80', '#7f9aa8', '#c9d6dc', '#ffcf6a', '#ff8a3d', '#ff4fa3', '#3ff0ff']), landY: 0.66, tint: [0.75, 0.85, 1.05],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), N = C(['#05070d', '#0b1220', '#152238', '#223450', '#344a66', '#4d6a80', '#7f9aa8']), Wm = C(['#ffcf6a', '#ffe6a0', '#ff9f3a']), Ne = C(['#ff4fa3', '#3ff0ff', '#b6ff3f', '#ffd23f']);
    const walk0 = Math.round(aH * 0.66), sky = new PixBuf(aW, aH), mid = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    sky.rect(0, 0, aW, aH, (x, y) => ramp(N.slice(0, 4), 0.2 + 0.4 * (y / aH) + (fbm(x / (30 * K), y / (12 * K), seed) - 0.5) * 0.3, x, y));
    for (let x = 0; x < aW; x += (6 + (r() * 10 | 0)) * K) { const h = (20 + r() * 40) * K, w = (8 + r() * 14) * K; sky.rect(x, walk0 - 30 * K - h, w, h + 30 * K, N[1]); for (let k = 0; k < h / (4 * K); k++) if (r() < 0.25) sky.rect(x + 2 * K + (r() * (w - 4 * K) | 0), walk0 - 30 * K - h + (3 + k * 4) * K, K, K, Wm[1]); }
    // fachadas: plantas bajas con escaparate, toldos, letreros de neón y ventanas encendidas
    const names = ['BAR', 'CAFÉ', 'LUNA', '24H', 'TACOS', 'DISCOS'];
    let x = -(r() * 20 | 0) * K;
    while (x < aW) { const w = (54 + (r() * 30 | 0)) * K, wall = N[2 + (r() * 3 | 0)], h = Math.max(4 * K, walk0 - (62 + (r() * 48 | 0)) * K), b0 = walk0 - 2 * K;
      mid.rect(x, h, w, b0 - h, (xx, yy) => { const a = Math.floor((yy - h) / K), b = Math.floor((xx - x) / K); return (a % 6 === 5 || ((b + (Math.floor(a / 6) % 2) * 6) % 12 === 0)) ? shade(wall, 0.8) : b < 2 ? shade(wall, 1.25) : wall; }); mid.rect(x, h, w, 2 * K, shade(wall, 1.4)); mid.rect(x - K, h - 2 * K, w + 2 * K, 2 * K, N[1]);
      for (let wy = h + 6 * K; wy < b0 - 34 * K; wy += 14 * K) for (let wx = x + 6 * K; wx < x + w - 10 * K; wx += 14 * K) { const lit = r() < 0.55; mid.rect(wx, wy, 8 * K, 9 * K, lit ? (xx, yy) => ramp(Wm, 0.3 + (yy - wy) / (12 * K), xx, yy) : N[1]); mid.rect(wx - K, wy + 9 * K, 10 * K, K, N[5]); if (lit) mid.rect(wx + 4 * K - (KI >> 1), wy, Math.max(1, KI >> 1), 9 * K, shade(Wm[0], 0.7)); if (r() < 0.4) mid.rect(wx, wy + 7 * K, 8 * K, 2 * K, Ne[2]); }
      const sh = 26 * K, sy = b0 - sh; mid.rect(x + 4 * K, sy, w - 8 * K, sh, N[1]); mid.rect(x + 7 * K, sy + 5 * K, w - 26 * K, sh - 5 * K, (xx, yy) => ramp(Wm, 0.15 + (yy - sy) / sh * 0.6 + (bayer(xx, yy) - 0.5) * 0.2, xx, yy));
      mid.rect(x + w - 17 * K, sy + 6 * K, 9 * K, sh - 6 * K, rgb('#3a2414')); mid.rect(x + w - 10 * K, sy + 16 * K, K, K, Wm[1]);
      const aw = Ne[(r() * 4) | 0]; for (let k = 0; k < w - 4 * K; k++) mid.rect(x + 2 * K + k, sy - 5 * K, 1, 5 * K, Math.floor(k / (4 * K)) & 1 ? aw : rgb('#e8e8e8')); mid.rect(x + 2 * K, sy, w - 4 * K, K, shade(aw, 0.6));
      const nm = names[(r() * names.length) | 0], nc = Ne[(r() * 4) | 0]; text(mid, nm, x + Math.round((w - textW(nm, KI)) / 2), sy - 13 * K, nc, shade(nc, 0.4), KI);
      for (let k = 0; k < 3; k++) if (r() < 0.6) { const px = x + (8 + k * 14) * K; mid.rect(px, sy + sh - 6 * K, 5 * K, 4 * K, rgb('#7a3a1a')); mid.ellipse(px + 2 * K, sy + sh - 8 * K, 3 * K, 2.5 * K, (xx, yy) => ramp([rgb('#1f5a2c'), rgb('#3d8a4a'), rgb('#6fbf5a')], 0.6 - (yy - (sy + sh - 8 * K)) / (5 * K), xx, yy)); }
      x += w + 2 * K; }
    // acera, bordillo y calle mojada con charcos
    mid.rect(0, walk0 - 2 * K, aW, 14 * K, (xx, yy) => ((Math.floor(xx / K) + Math.floor((yy - walk0) / K) * 3) % 16 === 0) ? N[5] : ramp(N.slice(3, 6), 0.4 + (yy - walk0) / (30 * K), xx, yy));
    mid.rect(0, walk0 + 12 * K, aW, 2 * K, N[6]); mid.rect(0, walk0 + 14 * K, aW, aH - walk0 - 14 * K, (xx, yy) => ramp(N.slice(0, 3), 0.5 + fbm(xx / (20 * K), yy / (6 * K), seed) * 0.5, xx, yy));
    for (let k = 0; k < aW / (70 * K); k++) { const cx = r() * aW, cy = walk0 + 20 * K + r() * (aH - walk0 - 26 * K); mid.ellipse(cx, cy, (10 + r() * 10) * K, 2 * K, (xx, yy) => ramp([N[3], N[5], Ne[k % 4]], bayer(xx, yy), xx, yy)); }
    const props = [
      { ...PROP('Banco', ['sentarse'], bench([N[0], N[1], N[5], N[6]]), { x: 0.3, y: 0.15 }) },
      { ...PROP('Máquina de bebidas', ['beber'], spr(14, 26, p => { p.rect(0, 0, 14, 26, rgb('#c0283a')); p.rect(2, 2, 10, 12, rgb('#ffe6a0')); for (let k = 0; k < 3; k++) p.rect(3 + k * 3, 4, 2, 8, Ne[k]); p.rect(3, 17, 8, 3, rgb('#1a1a1a')); }), { x: 0.62, y: 0.05, slots: 1 }) },
      { ...PROP('Farola', ['admirar'], lamp(N[1], Wm[1], Wm[0]), { x: 0.47, y: 0.08, light: Wm[1] }) },
      { ...PROP('Charco', ['chapotear'], spr(20, 5, p => p.ellipse(10, 2, 9.5, 2, (xx, yy) => ramp([N[3], N[6], Ne[1]], bayer(xx, yy), xx, yy))), { x: 0.75, y: 0.7, flat: 1, water: 1 }) },
      { ...PROP('Bicicleta', ['montar'], spr(18, 11, p => { const K = rgb('#cfd8dc'); p.ellipse(4, 7, 3.5, 3.5, 0); for (const cx of [4, 14]) for (let a = 0; a < 24; a++) p.px(cx + Math.round(Math.cos(a / 3.8) * 3.5), 7 + Math.round(Math.sin(a / 3.8) * 3.5), K); p.line(4, 7, 9, 2, Ne[1]); p.line(9, 2, 14, 7, Ne[1]); p.line(9, 2, 8, 7, Ne[1]); p.rect(7, 1, 4, 1, K); }), { x: 0.88, y: 0.2, slots: 1 }) },
    ];
    const v = vary(seed); if (v) scatter(props, v, 'scene');
    return { sky, mid, fg, nav: sceneNav(aW, aH, walk0 + 2 * K, aH - 4 * K), props, horizon: walk0, ambient: 'rain' };
  } };

// ---------- 5. TEMPLO SYNTHWAVE (mezcla: paisajes de tramas, pirámides, monolitos flotantes y lago) ----------
WORLDS.templo = { kind: 'scene', land: C(['#0a0614', '#1a0b2e', '#3b1a5c', '#6b2a8a', '#b23ac2', '#ff4fa3', '#ff8a3d', '#ffc15e', '#fff1b0', '#c8743a', '#5a2a1a']), landY: 0.64, tint: [1.05, 0.9, 1.05],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), Sk = C(['#0a0614', '#1a0b2e', '#3b1a5c', '#6b2a8a', '#b23ac2', '#ff4fa3', '#ff8a3d', '#ffc15e']), Sa = C(['#2a0f2e', '#5a2a3a', '#8a3a3a', '#c8743a', '#e39a52', '#f5c27a']);
    const hz = Math.round(aH * 0.58), sky = new PixBuf(aW, aH), mid = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    sky.rect(0, 0, aW, hz, (x, y) => ramp(Sk, Math.pow(y / hz, 1.6) * 0.98, x, y)); for (let i = 0; i < aW * hz / (140 * K * K); i++) { const y = r() * hz * 0.5; sky.rect(r() * aW | 0, y | 0, Math.max(1, KI >> 1), Math.max(1, KI >> 1), y < hz * 0.25 ? rgb('#fff1b0') : Sk[4]); }
    // sol a franjas
    const v = vary(seed), sx = aW * (v ? 0.3 + v() * 0.4 : 0.5), sy = hz - aH * (v ? 0.02 + v() * 0.1 : 0.06), sr = aH * (v ? 0.14 + v() * 0.1 : 0.2); sky.ellipse(sx, sy, sr, sr, (x, y) => { const v = (y - (sy - sr)) / (2 * sr); if (v > 0.5 && (Math.floor((y - sy) / K) % 5) < (v - 0.5) * 8) return 0; return ramp([rgb('#fff1b0'), rgb('#ffc15e'), rgb('#ff8a3d'), rgb('#ff4fa3')], v, x, y); });
    // pirámides: cara al sol dorada, cara en sombra violeta
    const pyr = (cx, w, h) => { const b = hz + 2; mid.poly([[cx - w, b], [cx, b - h], [cx, b]], (x, y) => ramp(Sa.slice(2, 6), 0.95 - (b - y) / h * 0.3 + (((Math.floor(x / K) + Math.floor(y / K)) % 5 === 0) ? -0.15 : 0), x, y)); mid.poly([[cx, b - h], [cx + w * 0.7, b], [cx, b]], (x, y) => ramp(Sk.slice(1, 4), 0.6 - (b - y) / h * 0.3, x, y)); };
    if (v) { const np = 2 + ((v() * 3) | 0), ps = Array.from({ length: np }, () => [aW * (0.1 + v() * 0.8), 0.06 + v() * 0.12, 0.1 + v() * 0.22]).sort((a, b) => b[2] - a[2]); for (const [cx, w, h] of ps) pyr(cx, aW * w, aH * h); }
    else { pyr(aW * 0.3, aW * 0.17, aH * 0.3); pyr(aW * 0.62, aW * 0.12, aH * 0.21); pyr(aW * 0.82, aW * 0.07, aH * 0.12); }
    // dunas y lago con el reflejo del cielo
    mid.rect(0, hz, aW, aH - hz, (x, y) => ramp(Sa, 0.25 + 0.5 * fbm(x / (26 * K), y / (7 * K), seed) + (y - hz) / (aH - hz) * 0.25, x, y));
    const lx = aW * (v ? 0.25 + v() * 0.5 : 0.5), ly = hz + (aH - hz) * (v ? 0.3 + v() * 0.3 : 0.42), lw = aW * (v ? 0.12 + v() * 0.12 : 0.2), lh = (aH - hz) * (v ? 0.1 + v() * 0.1 : 0.16);
    mid.ellipse(lx, ly, lw, lh, (x, y) => ramp(Sk.slice(3), 1 - (y - (ly - lh)) / (2 * lh) * 0.8 + (bayer(x, y) - 0.5) * 0.3, x, y));
    const palm = (px, h) => { h *= K; for (let k = 0; k < h; k++) mid.rect(px + Math.round(Math.sin(k / (6 * K)) * 2 * K) | 0, hz + 16 * K - k, K, 1, rgb('#2a0f2e')); const tx = px + Math.round(Math.sin(h / (6 * K)) * 2 * K), ty = hz + 16 * K - h;
      for (let a = 0; a < 6; a++) for (let k = 0; k < 10 * K; k++) mid.rect(tx + Math.round(Math.cos(a * 1.05) * k) | 0, ty + Math.round(Math.sin(a * 1.05) * k * 0.5 + k * k * 0.04 / K) | 0, K, K, rgb('#1a0b2e')); };
    if (v) for (let k = 0, np = 1 + ((v() * 4) | 0); k < np; k++) palm(aW * (v() < 0.5 ? 0.03 + v() * 0.2 : 0.77 + v() * 0.2), 18 + v() * 14); else { palm(aW * 0.08, 30); palm(aW * 0.92, 24); palm(aW * 0.16, 20); }
    const props = [
      { ...PROP('Obelisco', ['admirar'], spr(10, 40, p => { p.poly([[2, 39], [8, 39], [7, 4], [5, 0], [3, 4]], (x, y) => x < 5 ? rgb('#f5c27a') : rgb('#8a3a3a')); for (let y = 8; y < 36; y += 5) p.px(4, y, rgb('#5a2a1a')); }), { x: 0.18, y: 0.15, slots: 2 }) },
      { ...PROP('Lago', ['chapotear', 'beber'], spr(4, 2, () => {}), { x: 0.5, y: 0.42, flat: 1, water: 1, invisible: 1, slots: 4 }) },
      { ...PROP('Hoguera', ['calentarse', 'bailar'], spr(12, 6, p => { p.rect(1, 3, 10, 2, rgb('#5a2a1a')); }), { x: 0.8, y: 0.6, fire: [6, 3], light: rgb('#ffc15e') }) },
      { ...PROP('Gato de piedra', ['acariciar', 'admirar'], spr(12, 18, p => { const A = rgb('#c8743a'), B = rgb('#5a2a1a'); p.rect(2, 12, 8, 6, B); p.ellipse(6, 9, 3, 4, A); p.rect(4, 2, 4, 5, A); p.px(4, 1, A); p.px(7, 1, A); p.px(5, 4, B); }), { x: 0.68, y: 0.1, slots: 1 }) },
    ];
    if (v) { scatter(props, v, 'scene'); const lake = props.find(p => p.invisible); if (lake) { lake.x = lx / aW; lake.y = (ly - hz - 4 * K) / (aH - hz - 8 * K); } }
    return { sky, mid, fg, nav: sceneNav(aW, aH, hz + 4 * K, aH - 4 * K, (x, y) => ((x - lx) / lw) ** 2 + ((y - ly) / lh) ** 2 < 1), props, horizon: hz, ambient: 'monoliths', mono: { hz } };
  } };

// ---------- 6. DISCOTECA 8 BITS (mezcla: sala isométrica de fiesta con pista de luces que sigue a la música) ----------
WORLDS.disco = { kind: 'iso', land: C(['#07020f', '#140a2a', '#241445', '#3b1f6e', '#ff2bd6', '#00e5ff', '#39ff14', '#ffd400', '#ffffff']), tint: [1, 0.95, 1.1],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), n = 11, tw = Math.max(12, Math.min(Math.round(10 * K) * 2, Math.floor(aW * 0.8 / n / 2) * 2)), th = tw / 2, WH = th * 5;
    const I = isoNav(aW, aH, n, tw, Math.round(aH / 2 - n * th / 2 + WH / 2)), back = new PixBuf(aW, aH), base = new PixBuf(aW, aH);
    const v = vary(seed), D = C(['#07020f', '#140a2a', '#241445', '#3b1f6e']), Ne = C(['#ff2bd6', '#00e5ff', '#39ff14', '#ffd400']); if (v) Ne.sort(() => v() - 0.5);
    const df = v ? [2 + ((v() * (n - 8)) | 0), 2 + ((v() * (n - 8)) | 0)] : [3, 3];
    back.clear(D[0]);
    // paredes del fondo con franjas de neón y carteles
    const A = I.toS(0, 0), Bc = I.toS(n, 0), Dc = I.toS(0, n);
    base.poly([[Dc[0], Dc[1]], A, [A[0], A[1] - WH], [Dc[0], Dc[1] - WH]], (x, y) => ramp(D.slice(1, 4), 0.35 + (bayer(x, y) - 0.5) * 0.2, x, y));
    base.poly([A, Bc, [Bc[0], Bc[1] - WH], [A[0], A[1] - WH]], (x, y) => ramp(D.slice(1, 4), 0.6 + (bayer(x, y) - 0.5) * 0.2, x, y));
    base.line(Dc[0], Dc[1] - WH, A[0], A[1] - WH, Ne[0]); base.line(A[0], A[1] - WH, Bc[0], Bc[1] - WH, Ne[1]); base.line(Dc[0], Dc[1] - WH + 2, A[0], A[1] - WH + 2, shade(Ne[0], 0.5));
    for (let k = 0; k < 3; k++) { const p = I.toS(2 + k * 3, 0, WH * 0.62); base.rect(p[0] - 4 * K, p[1] - 5 * K, 9 * K, 11 * K, Ne[k]); base.rect(p[0] - 3 * K, p[1] - 4 * K, 7 * K, 9 * K, D[0]); text(base, (v ? 'ONDJ!?' : 'ON')[v ? (v() * 6) | 0 : k % 2] || '', p[0] - K, p[1] - 2 * K, Ne[k], 0, KI); }
    // suelo oscuro (la pista de luces se pinta en cada fotograma)
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) base.poly(diamond(I, gx, gy), (x, y) => (gx + gy) & 1 ? D[1] : D[2]);
    const speaker = () => spr(14, 30, p => { p.rect(0, 0, 14, 30, rgb('#111018')); p.rect(0, 0, 14, 1, rgb('#3b1f6e')); for (const [cy, rr] of [[7, 4.5], [20, 5.5]]) { p.ellipse(7, cy, rr, rr, rgb('#2a2838')); p.ellipse(7, cy, rr * 0.45, rr * 0.45, rgb('#55526a')); } });
    const props = [
      { wall: 'back', ...PROP('Cabina DJ', ['pinchar'], spr(30, 22, p => { p.rect(0, 8, 30, 14, rgb('#1a1030')); p.rect(0, 8, 30, 2, Ne[0]); p.rect(2, 4, 26, 4, rgb('#2a2440')); p.ellipse(8, 5, 4, 1.5, rgb('#55526a')); p.ellipse(22, 5, 4, 1.5, rgb('#55526a')); p.rect(13, 0, 4, 4, rgb('#9fe8ff')); }), { x: 5.5, y: 1.6, slots: 1, weight: 1.6, dj: 1 }) },
      { wall: 'back', ...PROP('Altavoz', ['bailar'], speaker(), { x: 1.5, y: 1.5, pulse: 1 }) }, { wall: 'back', ...PROP('Altavoz', ['bailar'], speaker(), { x: 9.5, y: 1.5, pulse: 1 }) },
      { wall: 'left', ...PROP('Barra', ['beber'], spr(34, 18, p => { p.rect(0, 6, 34, 12, rgb('#3a1a2a')); p.rect(0, 6, 34, 2, Ne[3]); for (let k = 0; k < 7; k++) p.rect(3 + k * 4, 0, 2, 6, Ne[k % 4]); }), { x: 1.6, y: 7.5, slots: 3, bar: 1 }) },
      { ...PROP('Sofá', ['sentarse'], spr(26, 14, p => { p.rect(0, 2, 26, 12, rgb('#7a1f5a')); p.rect(3, 6, 20, 4, rgb('#b23a8a')); p.rect(0, 2, 3, 12, rgb('#5a1442')); p.rect(23, 2, 3, 12, rgb('#5a1442')); }), { x: 9.0, y: 8.6, slots: 2 }) },
      { ...PROP('Fotomatón', ['posar'], spr(16, 30, p => { p.rect(0, 0, 16, 30, rgb('#e8e8f0')); p.rect(2, 4, 12, 16, rgb('#151020')); p.rect(5, 1, 6, 2, Ne[3]); text(p, 'FOTO', 0, 23, Ne[0]); }), { x: 9.5, y: 5.5, slots: 1, flash: 1 }) },
      { ...PROP('Pista de baile', ['bailar'], spr(2, 2, () => {}), { x: 5.5, y: 5.5, invisible: 1, slots: 8, weight: 1.8, flat: 1 }) },
    ];
    if (v) { scatter(props, v, 'iso', n, I.walk, (x, y) => x >= df[0] - 0.5 && x < df[0] + 5.5 && y >= df[1] - 0.5 && y < df[1] + 5.5); const pista = props.find(p => p.invisible); pista.x = df[0] + 2.5; pista.y = df[1] + 2.5; }
    return { back, base, nav: I, props, ambient: 'disco', dance: { x0: df[0], y0: df[1], s: 5 } };
  } };

// ---------- 7. RECREATIVA 90 (sala isométrica tipo HeroQuest / Vandal Hearts, con marcador y mando) ----------
WORLDS.arcade = { kind: 'iso', land: C(['#0a0812', '#1a1530', '#2b2440', '#3d3459', '#574a78', '#7a6a99', '#3a0d0d', '#6b1a14', '#9c2a1c', '#c9452a', '#5e3a1c', '#b98245']), arcade: 1, tint: [1, 0.95, 0.9],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const v = vary(seed), r = rngf(seed), n = v ? 8 + ((v() * 4) | 0) : 10, tw = Math.max(14, Math.min(Math.round(12 * K) * 2, Math.floor(aW * 0.78 / n / 2) * 2)), th = tw / 2, WH = th * 6;
    const I = isoNav(aW, aH, n, tw, Math.round(aH / 2 - n * th / 2 + WH / 2 + 6 * K)), back = new PixBuf(aW, aH), base = new PixBuf(aW, aH);
    const St = C(['#1a1530', '#2b2440', '#3d3459', '#574a78', '#7a6a99', '#a596c2']), Fl = C(['#2a0808', '#3a0d0d', '#6b1a14', '#9c2a1c', '#c9452a']), Wd = C(['#2a180a', '#3b2412', '#5e3a1c', '#8a5a2b', '#b98245']);
    back.rect(0, 0, aW, aH, (x, y) => ramp(St.slice(0, 4), fbm(x / (10 * K), y / (7 * K), seed) * 0.9, x, y));
    // muros de piedra (ladrillos irregulares con luz rasante)
    const A = I.toS(0, 0), Bc = I.toS(n, 0), Dc = I.toS(0, n);
    const brick = (lightK) => (x, y) => { const X = Math.floor(x / K), Y = Math.floor(y / K), row = Math.floor(Y / 5), off = (row * 7) % 11, bx = Math.floor((X + off) / 11); if (Y % 5 === 0 || (X + off) % 11 === 0) return St[0];
      return ramp(St.slice(1, 6), lightK + (vnoise(bx * 3.1, row * 1.7, seed) - 0.5) * 0.5 + ((Y % 5) === 1 ? 0.15 : 0) + (vnoise(x / (3 * K), y / (2 * K), seed + 9) - 0.5) * 0.18, x, y); };
    base.poly([[Dc[0], Dc[1]], A, [A[0], A[1] - WH], [Dc[0], Dc[1] - WH]], brick(0.35)); base.poly([A, Bc, [Bc[0], Bc[1] - WH], [A[0], A[1] - WH]], brick(0.6));
    base.line(Dc[0], Dc[1] - WH, A[0], A[1] - WH, St[5]); base.line(A[0], A[1] - WH, Bc[0], Bc[1] - WH, St[5]);
    // ventana enrejada y puerta de madera con arco
    const win = I.toS(v ? 1.5 + v() * (n - 3) : 3.5, 0, WH * 0.62); base.rect(win[0] - 6 * K, win[1] - 8 * K, 12 * K, 15 * K, rgb('#0b0f2a')); base.ellipse(win[0], win[1] - 8 * K, 6 * K, 4 * K, rgb('#0b0f2a')); for (let k = -4; k <= 4; k += 3) base.rect(win[0] + k * K, win[1] - 11 * K, K, 18 * K, St[4]); base.rect(win[0] + 3 * K, win[1] - 6 * K, K, K, rgb('#fff6c0'));
    const door = I.toS(0, v ? 2 + v() * (n - 3.5) : 6.5, WH * 0.42); base.rect(door[0] - 6 * K, door[1] - 10 * K, 12 * K, 20 * K, (x, y) => Math.floor((x - door[0] + 6 * K) / K) % 4 === 0 ? Wd[0] : Wd[2]); base.ellipse(door[0], door[1] - 10 * K, 6 * K, 4 * K, Wd[2]); base.rect(door[0] + 3 * K, door[1] + K, K, K, rgb('#ffd75e'));
    // suelo de baldosas rojas con rombo interior (HeroQuest) y juntas oscuras
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) { const D = diamond(I, gx, gy), c = I.toS(gx + 0.5, gy + 0.5), alt = (gx + gy) & 1;
      base.poly(D, (x, y) => { const u = Math.abs(x - c[0]) / (tw / 2) + Math.abs(y - c[1]) / (th / 2); if (u > 0.86) return Fl[0]; if (Math.abs(u - 0.5) < 0.09) return Fl[alt ? 4 : 3];
        return ramp(Fl.slice(1, 4), (alt ? 0.65 : 0.4) + (vnoise(x / (3 * K), y / (2 * K), seed + gx * 7 + gy) - 0.5) * 0.35, x, y); }); }
    const barrel = () => spr(12, 16, p => { p.ellipse(6, 9, 5.5, 7, (x, y, u) => ramp(Wd, 0.75 - u * 0.4, x, y)); for (const y of [4, 13]) p.rect(1, y, 10, 1, rgb('#3a3a46')); p.ellipse(6, 3, 5, 1.5, Wd[1]); });
    const props = [
      { ...PROP('Mesa', ['sentarse'], spr(30, 18, p => { p.poly([[0, 6], [15, 0], [30, 6], [15, 12]], (x, y) => ramp(Wd.slice(2), 0.5 + (bayer(x, y) - 0.5) * 0.3, x, y)); p.rect(3, 7, 2, 11, Wd[1]); p.rect(25, 7, 2, 11, Wd[1]); p.rect(14, 12, 2, 6, Wd[0]); }), { x: 5, y: 4.5, slots: 3 }) },
      { ...PROP('Cofre', ['abrir'], spr(14, 12, p => { p.rect(0, 4, 14, 8, Wd[2]); p.rect(0, 2, 14, 3, Wd[3]); p.rect(0, 6, 14, 1, rgb('#ffd75e')); p.rect(6, 5, 2, 3, rgb('#ffd75e')); }), { x: 8.5, y: 1.6, chest: 1, hp: 2, slots: 1 }) },
      ...Array.from({ length: v ? 2 + ((v() * 4) | 0) : 3 }, (_, i) => ({ ...PROP('Barril', ['golpear'], barrel(), { x: [1.5, 2.5, 8.6, 6.5, 3.5][i], y: [8.5, 8.6, 7.5, 2.5, 5.5][i], breakable: 1, hp: 2 }) })),
      { wall: 'back', ...PROP('Estantería', ['leer'], spr(18, 30, p => { p.rect(0, 0, 18, 30, Wd[1]); for (let y = 3; y < 28; y += 7) { p.rect(1, y + 5, 16, 1, Wd[3]); for (let k = 0; k < 7; k++) p.rect(2 + k * 2, y + 1 + (k % 2), 2, 4 - (k % 2), C(['#9c2a1c', '#2f4fc9', '#3d8a4a', '#ffd75e'])[(k + y) % 4]); } }), { x: 1.5, y: 1.2, slots: 1 }) },
      { wall: 'left', ...PROP('Chimenea', ['calentarse'], spr(24, 26, p => { p.rect(0, 0, 24, 26, St[2]); p.rect(0, 0, 24, 3, St[4]); p.rect(5, 10, 14, 16, rgb('#120a08')); p.ellipse(12, 10, 7, 4, rgb('#120a08')); }), { x: 0.6, y: 4.5, fire: [12, 22], light: rgb('#ff9f1a'), slots: 2 }) },
    ];
    if (v) scatter(props, v, 'iso', n, I.walk);
    const torches = v ? [[1 + v() * (n / 2 - 1.5), 0, WH * 0.6], [n / 2 + v() * (n / 2 - 1.5), 0, WH * 0.6], [0, 1.5 + v() * (n - 3), WH * 0.6]] : [[2.2, 0, WH * 0.6], [6.8, 0, WH * 0.6], [0, 3.2, WH * 0.6]];
    return { back, base, nav: I, props, ambient: 'torches', torches, WH };
  } };

// ---------- 8. GLITCH 8 BITS (como tus vídeos de estilo CPC: negro, mallas isométricas de trazos, rayas, ruido) ----------
// cuatro escenas (galería de marcos I-V, altar del orbe, campo de ruido y sala de la máquina); la semilla elige escena y
// lo coloca todo. Los personajes son siluetas blancas mínimas con la cara de la foto encima.
export const hsh = (a, b, s = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// malla de rombos hecha de trazos de 2 píxeles (líneas isométricas limpias); «patch» la deja a retazos, como en los vídeos
function lattice(pb, Pv, inside, cs, cols, dens, sd, patch = 0) {
  const W = Math.ceil(pb.w / Pv), H = Math.ceil(pb.h / Pv);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const a = (X >> 1) + Y, b = (X >> 1) - Y, la = ((a % cs) + cs) % cs === 0, lb = ((b % cs) + cs) % cs === 0; if (!la && !lb) continue;
    const x = X * Pv, y = Y * Pv; if (!inside(x, y) || hsh(X >> 1, Y, sd) > dens) continue;
    if (patch && vnoise(x / (11 * K), y / (6 * K), sd % 997) < patch) continue;
    const line = la ? Math.floor(a / cs) : 1000 + Math.floor(b / cs); pb.rect(x, y, Pv, Pv, cols[Math.floor(hsh(line, (X >> 2) + (hsh(line, 1, sd) < 0.5 ? 0 : Y), sd + 7) * cols.length)]); } }
const isoIn = (cx, cy, hw, hh) => (x, y) => Math.abs(x - cx) / hw + Math.abs(y - cy) / hh <= 1;
const skirtIn = (cx, cy, hw, hh, dp) => (x, y) => { const u = Math.abs(x - cx) / hw; if (u > 1) return false; const e = cy + hh * (1 - u); return y >= e && y < e + dp; };
const striped = (c, Pv) => (x, y) => (Math.floor(y / Pv) & 1) ? 0 : c;
function dotRing(pb, cx, cy, r, cols, Pv, sd, dens = 0.8) { const n = Math.max(12, Math.round(2 * Math.PI * r / (Pv * 2.2)));
  for (let i = 0; i < n; i++) { if (hsh(i, 3, sd) > dens) continue; const a = i / n * 6.2832; pb.rect(Math.round((cx + Math.cos(a) * r) / Pv) * Pv, Math.round((cy + Math.sin(a) * r) / Pv) * Pv, Pv, Pv, cols[Math.floor(hsh(i, 9, sd) * cols.length)]); } }
function scribble(pb, cx, cy, w, h, cols, Pv, sd, n = 70) { let x = cx, y = cy; for (let i = 0; i < n; i++) { x = Math.max(cx - w, Math.min(cx + w, x + (hsh(i, 1, sd) - 0.5) * 7 * Pv)); y = Math.max(cy - h, Math.min(cy + h, y + (hsh(i, 2, sd) - 0.5) * 4 * Pv));
    pb.rect(Math.round(x / Pv) * Pv, Math.round(y / Pv) * Pv, Pv * (1 + (hsh(i, 4, sd) * 3 | 0)), Pv, cols[Math.floor(hsh(i, 5, sd) * cols.length)]); } }
function noiseDash(pb, x0, y0, w, h, n, cols, Pv, sd) { for (let i = 0; i < n; i++) { const x = x0 + hsh(i, 11, sd) * w, y = y0 + hsh(i, 12, sd) * h;
  pb.rect(Math.round(x / Pv) * Pv, Math.round(y / Pv) * Pv, Pv * (1 + (hsh(i, 13, sd) * 3 | 0)), Pv, cols[Math.floor(hsh(i, 14, sd) * cols.length)]); } }
// sprite dibujado directamente en píxeles del lienzo (medidas de diseño ×K y trazos de un píxel de vídeo)
function sprA(wd, hd, draw) { const pb = new PixBuf(Math.max(1, Math.round(wd * K)), Math.max(1, Math.round(hd * K))); draw(pb, K); return { pb, w: pb.w, h: pb.h, ax: Math.round(pb.w / 2), ay: pb.h - 1 }; }
const GL = { k: rgb('#000000'), w: rgb('#ffffff'), te: rgb('#2ee6c8'), gn: rgb('#3cff4a'), mg: rgb('#ff2bd6'), rd: rgb('#ff2a2a'), bl: rgb('#2a3bff'), ye: rgb('#ffe23a'),
  or: rgb('#ff8a1a'), pu: rgb('#8a3cff'), cy: rgb('#3ff0ff'), gy: rgb('#8a8a8a'), pk: rgb('#ff7ad0'), dr: rgb('#9c1010'), dg: rgb('#1d7a2a') };
// marco con figura holográfica (tres variantes de color que se alternan, como en el vídeo)
function holoFrame(Pv, sd) { const fig = new PixBuf(15, 23); drawFigure(fig, 7, 22, GL.w, 'idle', 0); fig.ellipse(7, 6, 2.2, 2.6, GL.w); const F = scaleArt(fig, K);
  return [[GL.w, GL.cy], [GL.pk, GL.w], [GL.cy, GL.te]].map((sc, v) => sprA(19, 28, (pb) => {
    pb.rect(0, 0, pb.w, Pv, GL.bl); pb.rect(0, pb.h - Pv, pb.w, Pv, GL.bl); for (let y = 0; y < pb.h; y += 2 * Pv) { pb.rect(0, y, Pv, Pv, GL.bl); pb.rect(pb.w - Pv, y, Pv, Pv, GL.bl); }
    const ox = Math.round((pb.w - F.w) / 2), oy = pb.h - Pv * 2 - F.h;
    for (let y = 0; y < F.h; y++) { const V = Math.floor(y / Pv), sh = hsh(V, v, sd) < 0.12 ? (hsh(V, v + 5, sd) < 0.5 ? -2 : 2) * Pv : 0;
      for (let x = 0; x < F.w; x++) if (F.d[y * F.w + x] && hsh(x >> 1, V * 3 + v, sd) > 0.07) pb.px(ox + x + sh, oy + y, (V & 1) ? sc[1] : sc[0]); }
    for (let i = 0; i < 7; i++) pb.rect(Math.round(pb.w * (0.15 + hsh(i, v, sd + 3) * 0.7)), Math.round(pb.h * (0.35 + hsh(i, v, sd + 4) * 0.55)), Pv * (1 + (i & 1)), Pv, sc[0]); })); }
function torchA(Pv) { return sprA(7, 24, pb => { const w = pb.w, h = pb.h, cx = w >> 1; pb.rect(cx - 2 * Pv, Math.round(h * 0.2), 4 * Pv, h, striped(GL.w, Pv)); pb.rect(cx - 3 * Pv, Math.round(h * 0.16), 6 * Pv, 2 * Pv, GL.w); pb.rect(cx - 3 * Pv, h - 2 * Pv, 6 * Pv, 2 * Pv, striped(GL.w, Pv)); }); }
function machineA(Pv, sd) { return [0, 1, 2].map(v => sprA(56, 74, (pb, k) => { const X = d => Math.round(d * k), B = GL.bl;
  const fx0 = X(4), fx1 = X(40), fy0 = X(14), fy1 = X(72), sk = X(10), dz = X(6);
  pb.rect(fx0, fy0, fx1 - fx0, fy1 - fy0, rgb('#05030c')); pb.poly([[fx1, fy0], [fx1 + sk, fy0 - dz], [fx1 + sk, fy1 - dz], [fx1, fy1]], rgb('#0a0618')); pb.poly([[fx0, fy0], [fx0 + sk, fy0 - dz], [fx1 + sk, fy0 - dz], [fx1, fy0]], rgb('#0a0618'));
  for (const [a, b, c2, d] of [[fx0, fy0, fx1, fy0], [fx0, fy1, fx1, fy1], [fx0, fy0, fx0, fy1], [fx1, fy0, fx1, fy1], [fx1, fy0, fx1 + sk, fy0 - dz], [fx0, fy0, fx0 + sk, fy0 - dz], [fx0 + sk, fy0 - dz, fx1 + sk, fy0 - dz], [fx1 + sk, fy0 - dz, fx1 + sk, fy1 - dz], [fx1, fy1, fx1 + sk, fy1 - dz]])
    for (let t = 0; t <= 1; t += 1 / Math.max(1, Math.hypot(c2 - a, d - b))) pb.rect(Math.round((a + (c2 - a) * t) / Pv) * Pv, Math.round((b + (d - b) * t) / Pv) * Pv, Pv, Pv, B);
  pb.ellipse(X(22), fy0 - X(3), X(7), X(5), (x, y) => y < fy0 - X(3) + X(1) ? striped(GL.mg, Pv)(x, y) || GL.mg : 0);
  for (const ax of [X(12), X(32)]) pb.rect(ax, fy0 - X(9), Pv, X(6), GL.w);
  text(pb, 'OO', fx0 + X(3), fy0 + X(3), GL.ye, 0, Pv); text(pb, 'O', fx0 + X(12), fy0 + X(3), GL.ye, 0, Pv); for (let i = 0; i < 3; i++) pb.rect(X(26) + i * 2 * Pv, fy0 + X(2), Pv, X(6), GL.cy);
  for (const cyy of [X(32), X(50)]) { const r = X(7.5); dotRing(pb, X(14), cyy, r, [GL.mg], Pv, sd + cyy, 1); dotRing(pb, X(14), cyy, r - Pv, [GL.mg], Pv, sd + cyy + 1, 0.6);
    for (let i = 0; i < 40; i++) { const a = hsh(i, v, sd + cyy) * 6.28, rr = Math.sqrt(hsh(i, v + 9, sd)) * (r - 2 * Pv); pb.rect(Math.round((X(14) + Math.cos(a) * rr) / Pv) * Pv, Math.round((cyy + Math.sin(a) * rr) / Pv) * Pv, Pv * 2, Pv, hsh(i, v, 77) < 0.7 ? GL.gn : GL.w); } }
  for (const mx of [X(25), X(31)]) for (let y = X(26); y < X(62); y += 2 * Pv) if (hsh(y, mx + v, sd) < 0.85) pb.rect(mx, y, X(4), Pv, GL.gn);
  pb.rect(fx0 + Pv * 2, X(64), fx1 - fx0 - Pv * 4, X(6), (x, y) => (Math.floor(x / Pv) + Math.floor(y / Pv)) % 3 === 0 ? GL.mg : (Math.floor(y / Pv) & 1) ? GL.cy : 0);
  pb.rect(fx1 + X(2), fy0 + X(2), X(4), X(4), striped(GL.or, Pv)); pb.rect(fx1 + X(3), X(34), X(3), X(3), GL.mg); pb.rect(fx1 + X(2), X(52), X(4), X(8), striped(GL.w, Pv)); })); }
function crtA(Pv) { return sprA(24, 20, (pb, k) => { const X = d => Math.round(d * k); pb.rect(X(3), 0, X(17), X(13), striped(GL.w, Pv)); pb.rect(X(5), X(2), X(11), X(8), GL.k); pb.rect(X(6), X(3), X(4), Pv, GL.gy);
  pb.rect(X(0), X(14), X(24), X(6), striped(GL.w, Pv)); pb.rect(X(2), X(15), X(4), Pv, GL.k); }); }
function plantA(Pv, c1 = GL.gn, c2 = GL.dg) { return sprA(18, 22, (pb, k) => { const X = d => Math.round(d * k), cx = X(9);
  for (const [dx, dy] of [[-8, -6], [-5, -11], [0, -13], [5, -10], [8, -4], [-3, -7], [3, -6]]) { const n = Math.max(dx < 0 ? -dx : dx, -dy); for (let i = 0; i <= n; i++) { const t = i / n; pb.rect(cx + Math.round(dx * t * k / Pv) * Pv, X(13) + Math.round(dy * t * k / Pv) * Pv, Pv * 2, Pv, i % 3 ? c1 : c2); } }
  pb.rect(cx - X(3), X(14), X(6), X(8), striped(GL.w, Pv)); }); }
function dogA() { return spr(12, 8, p => { const W = GL.w; p.rect(3, 3, 6, 3, W); p.rect(8, 1, 3, 3, W); p.px(8, 0, W); p.px(10, 0, W); p.rect(3, 6, 1, 2, W); p.rect(5, 6, 1, 2, W); p.rect(7, 6, 1, 2, W); p.rect(8, 6, 1, 2, W); p.rect(1, 2, 2, 1, W); p.px(10, 2, GL.k); }); }
WORLDS.glitch = { kind: 'scene', figure: 'silhouette', land: C(['#000000', '#ffffff', '#2ee6c8', '#3cff4a', '#ff2bd6', '#ff2a2a', '#2a3bff', '#ffe23a', '#8a3cff']), tint: [1, 1, 1],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), Pv = Math.max(1, Math.round(K * 0.7)), W = aW, H = aH, sd = seed * 13 + 1, free = seed > 4;
    const sky = new PixBuf(W, H), mid = new PixBuf(W, H), fg = new PixBuf(W, H), decor = [], clocks = [], props = [];
    const scheme = free ? [[GL.te, GL.gn], [GL.rd, GL.mg, GL.ye], [GL.pu, GL.gn], [GL.cy, GL.bl], [GL.mg, GL.cy], [GL.rd, GL.or]][(r() * 6) | 0] : null;
    const layout = ['galeria', 'altar', 'campo', 'maquina'][free ? (r() * 4) | 0 : (seed - 1) % 4];
    const jx = v => free ? Math.max(0.04, Math.min(0.96, v + (r() - 0.5) * 0.16)) : v, jy = v => free ? Math.max(0.05, Math.min(0.95, v + (r() - 0.5) * 0.1)) : v;
    let top = Math.round(H * 0.64), bot = Math.round(H - 3 * K), block = null;
    const at = (fx, fy) => ({ x: fx, y: Math.max(0.03, Math.min(0.97, (fy * H - top) / (bot - top))) });
    if (layout === 'galeria') {
      const L = scheme || [GL.te, GL.gn, GL.te];
      lattice(mid, Pv, (x, y) => y > H * 0.62 - Math.abs(x - W / 2) * 0.12, 7, L, 0.78, sd, 0.42);
      const n = free ? 4 + ((r() * 3) | 0) : 5, base = [[0.13, 0.62], [0.29, 0.45], [0.49, 0.28], [0.70, 0.45], [0.89, 0.64]];
      for (let i = 0; i < n; i++) { const fx = free ? 0.1 + 0.8 * (i + 0.5) / n + (r() - 0.5) * 0.05 : base[i][0], fy = free ? 0.28 + r() * 0.34 : base[i][1];
        const cx = Math.round(W * fx), by = Math.round(H * fy), hw = 13 * K, hh = 6 * K;
        lattice(sky, Pv, isoIn(cx, by + 2 * K, hw, hh), 5, L, 0.95, sd + i); lattice(sky, Pv, skirtIn(cx, by + 2 * K, hw, hh, (fy < 0.35 ? 22 : 8) * K), 5, L, 0.85, sd + i + 50, 0.25);
        const al = holoFrame(Pv, sd + i * 17); decor.push({ alts: al.map(a => a.pb), x: cx - al[0].ax, y: by - al[0].h, fps: 0.8 + r() * 0.6, ph: i });
        const rn = ['I', 'II', 'III', 'IV', 'V', 'VI'][i]; text(sky, rn, cx - Math.round(textW(rn, Pv) / 2), by - al[0].h - 8 * Pv, GL.gn, 0, Pv); }
      for (const [fx, fy, rr] of [[jx(0.14), jy(0.24), 11], [jx(0.86), jy(0.11), 11]]) { dotRing(sky, W * fx, H * fy, rr * K, [GL.mg, GL.bl, GL.cy, GL.w, GL.pu], Pv, sd + fx * 99); clocks.push([W * fx, H * fy, rr * K]); }
      const mx = W * jx(0.7), my = H * 0.1, mr = 9 * K; sky.ellipse(mx, my, mr, mr, (x, y) => ((x - mx - mr * 0.55) ** 2 + (y - my) ** 2 < (mr * 0.95) ** 2) ? 0 : striped(GL.w, Pv)(x, y));
      for (let x = W * 0.8; x < W * 0.99; x += 4 * Pv) sky.rect(Math.round(x / Pv) * Pv, Math.round(H * 0.25 / Pv) * Pv, 2 * Pv, Pv, (x / Pv | 0) % 3 ? GL.ye : GL.gy);
      for (let y = H * 0.42; y < H * 0.65; y += 2 * Pv) sky.rect(Math.round(W * 0.02 / Pv) * Pv, Math.round(y / Pv) * Pv, Pv, Pv, [GL.ye, GL.mg, GL.cy, GL.w][Math.floor(hsh(y | 0, 2, sd) * 4)]);
      sky.rect(Math.round(W * 0.05), Math.round(H * 0.06), Pv, 7 * Pv, GL.cy); sky.rect(Math.round(W * 0.06), Math.round(H * 0.06), Pv, 7 * Pv, GL.mg); sky.rect(W * 0.14, H * 0.03, 10 * Pv, Pv, GL.ye); sky.rect(W * 0.2, H * 0.09, 14 * Pv, Pv, GL.rd);
      scribble(mid, W * jx(0.2), H * 0.82, 26 * K, 6 * K, [GL.bl, GL.mg, GL.pu, GL.cy], Pv, sd + 3, 120); scribble(mid, W * jx(0.92), H * 0.81, 10 * K, 5 * K, [GL.mg, GL.cy, GL.bl], Pv, sd + 4, 80);
      sky.rect(Math.round(W * 0.6), Math.round(H * 0.69), 14 * Pv, Pv, GL.mg); sky.rect(Math.round(W * 0.64), Math.round(H * 0.67), 12 * Pv, Pv, GL.rd);
      props.push({ ...PROP('Perro blanco', ['acariciar'], dogA(), { ...at(jx(0.07), 0.87), slots: 1, cat: 'animal' }) },
        { ...PROP('Planta', ['oler'], plantA(Pv, GL.gn, GL.rd), { ...at(jx(0.71), 0.78) }) },
        { ...PROP('Columna', ['admirar'], sprA(4, 15, pb => pb.rect(0, 0, pb.w, pb.h, striped(GL.or, Pv))), { ...at(jx(0.75), 0.7) }) },
        { ...PROP('Libros', ['leer'], sprA(13, 9, (pb, k) => { pb.rect(0, 0, Math.round(5 * k), pb.h, (x, y) => (Math.floor(x / Pv) & 1) ? GL.dr : GL.rd); pb.rect(Math.round(6 * k), 0, Math.round(6 * k), pb.h, (x, y) => (Math.floor(x / Pv) & 1) ? GL.mg : GL.pk); }), { ...at(jx(0.82), 0.97) }) });
    } else if (layout === 'altar') {
      const L = scheme || [GL.rd, GL.mg, GL.ye, GL.mg], cx = Math.round(W * jx(0.53)), cy = Math.round(H * 0.55), hw = Math.min(W * 0.33, H * 0.62), hh = H * 0.22;
      top = Math.round(H * 0.33); const inD = isoIn(cx, cy, hw, hh);
      lattice(mid, Pv, inD, 6, L, 0.92, sd, 0.1); lattice(mid, Pv, (x, y) => y > H * 0.8 && x < W * 0.62 - (H - y) * 1.2, 6, L, 0.8, sd + 9, 0.3);
      const orR = Math.round(H * 0.13), ox = cx, oy = Math.round(cy - hh * 0.55);
      block = (x, y) => !(inD(x, y) || (y > H * 0.8 && x < W * 0.62 - (H - y) * 1.2)) || ((x - ox) / orR) ** 2 + ((y - (oy + orR)) / (orR * 0.4)) ** 2 < 1;
      props.push({ ...PROP('Orbe', ['admirar', 'teletransporte'], sprA(orR * 2 / K + 2, orR * 2 / K + 2, pb => { const c = pb.w / 2, R = c - Pv; pb.ellipse(c, c, R, R, (x, y) => { const d = Math.hypot(x - c, y - c); return d > R - 3 * Pv ? ((Math.floor(y / Pv) & 1) ? GL.pu : rgb('#b070ff')) : 0; }); }), { ...at(ox / W, (oy + orR * 2) / H), orb: 1, slots: 2, weight: 1.6 }) });
      for (const [fx, fy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const tx = cx + fx * hw * 0.82, ty = cy + fy * hh * 0.82; props.push({ ...PROP('Antorcha', ['calentarse'], torchA(Pv), { ...at(tx / W, ty / H), fire: [3.5, 5], light: GL.or, slots: 1 }) }); }
      sky.rect(Math.round(W * 0.03), Math.round(H * 0.28), Pv, Math.round(H * 0.33), GL.gn); for (let y = H * 0.33; y < H * 0.55; y += 3 * Pv) sky.rect(Math.round(W * 0.045), Math.round(y), Pv * (1 + (hsh(y | 0, 1, sd) * 2 | 0)), Pv, GL.w);
      sky.rect(Math.round(W * 0.74), Math.round(H * 0.16), Math.round(W * 0.26), Math.round(6 * K), (x, y) => x < W * 0.83 ? GL.gn : ((Math.floor(x / Pv) + Math.floor(y / Pv)) & 1) ? GL.gn : GL.gy);
      sky.rect(Math.round(W * 0.86), Math.round(H * 0.06), Math.round(W * 0.14), Math.round(3 * K), striped(GL.rd, Pv)); noiseDash(sky, W * 0.8, H * 0.1, W * 0.18, H * 0.05, 30, [GL.w], Pv, sd + 5);
      for (let i = 0; i < 70; i++) sky.rect(Math.round((W * 0.89 + hsh(i, 1, sd) * 8 * K) / Pv) * Pv, Math.round((H * 0.26 + hsh(i, 2, sd) * H * 0.2) / Pv) * Pv, Pv * (1 + (i & 1)), Pv, hsh(i, 3, sd) < 0.7 ? GL.mg : GL.rd);
      text(sky, 'II', Math.round(W * 0.77), Math.round(H * 0.88), GL.bl, 0, Pv); dotRing(sky, W * 0.86, H * 0.8, 9 * K, [GL.w], Pv, sd + 8, 0.45); sky.rect(Math.round(W * 0.34), Math.round(H * 0.09), Pv, 6 * Pv, GL.w); sky.rect(Math.round(W * 0.27), Math.round(H * 0.18), 3 * Pv, 3 * Pv, rgb('#3ac0ff'));
    } else if (layout === 'campo') {
      top = Math.round(H * 0.5); const L = scheme || [GL.pu, GL.gn, GL.bl, GL.w, GL.mg, GL.pu];
      noiseDash(sky, 0, 0, W, H, Math.round(W * H / (55 * Pv * Pv)), L, Pv, sd); for (const [fx, fy] of [[jx(0.27), 0.42], [jx(0.72), 0.42]]) noiseDash(sky, W * fx - 22 * K, H * fy - 9 * K, 44 * K, 18 * K, 320, [GL.w, GL.pu, GL.gn, GL.w], Pv, sd + fx * 50);
      for (const [fx, c] of [[0.39, GL.gy], [0.03, GL.gy], [0.89, GL.cy], [0.96, GL.ye]]) for (let y = H * (0.05 + hsh(fx * 9, 1, sd) * 0.3); y < H * 0.95; y += 2 * Pv) sky.rect(Math.round(W * fx / Pv) * Pv, Math.round(y / Pv) * Pv, Pv, Pv, c);
      for (let i = 0; i < 16; i++) text(sky, '01', Math.round(W * hsh(i, 21, sd)), Math.round(H * hsh(i, 22, sd)), GL.gn, 0, Pv);
      sky.rect(Math.round(W * jx(0.11)), Math.round(H * 0.18), 16 * Pv, 8 * Pv, (x, y) => (Math.floor(x / Pv) + Math.floor(y / Pv)) % 3 ? GL.mg : GL.pk); sky.rect(Math.round(W * 0.16), Math.round(H * 0.34), 14 * Pv, 3 * Pv, GL.gn);
      sky.rect(Math.round(W * jx(0.72)), Math.round(H * 0.28), 5 * Pv, 12 * Pv, GL.gn); sky.rect(Math.round(W * 0.07), Math.round(H * 0.48), 10 * Pv, 2 * Pv, GL.gy); sky.rect(Math.round(W * 0.1), Math.round(H * 0.77), 18 * Pv, 3 * Pv, GL.gn);
      for (let i = 0; i < 4; i++) sky.rect(Math.round(W * 0.72) + i * 3 * Pv, Math.round(H * 0.1) + (i & 1) * Pv, 2 * Pv, 6 * Pv, i < 2 ? GL.bl : GL.rd);
      sky.rect(Math.round(W * 0.88), Math.round(H * 0.64), Pv * 2, Math.round(H * 0.3), GL.gn); sky.rect(Math.round(W * 0.84), Math.round(H * 0.82), Math.round(W * 0.1), Pv, GL.gn); text(sky, 'II', Math.round(W * 0.78), Math.round(H * 0.63), GL.rd, 0, Pv);
      props.push({ ...PROP('Esfera', ['chutar'], sprA(8, 8, pb => pb.ellipse(pb.w / 2, pb.h / 2, pb.w / 2 - 0.5, pb.h / 2 - 0.5, (x, y) => (Math.floor(y / Pv) & 1) ? 0 : (y < pb.h / 2 ? GL.ye : GL.or))), { ...at(jx(0.5), 0.62), ball: 1, flat: 1, vx: 0, vy: 0, z: 0, vz: 0 }) },
        { ...PROP('Bloque rojo', ['mirar', 'sentarse'], sprA(11, 11, pb => pb.rect(0, 0, pb.w, pb.h, (x, y) => (Math.floor(x / Pv) % 3 === 2 || Math.floor(y / Pv) % 3 === 2) ? GL.dr : GL.rd)), { ...at(jx(0.68), 0.92), slots: 2 }) },
        { ...PROP('Antena', ['mirar'], sprA(10, 22, (pb, k) => { pb.rect(pb.w >> 1, 0, Pv, pb.h, GL.cy); for (let y = 0; y < pb.h; y += 3 * Pv) pb.rect((pb.w >> 1) - 2 * Pv, y, 5 * Pv, Pv, (y / Pv | 0) % 2 ? GL.cy : GL.bl); }), { ...at(jx(0.28), 0.7) }) },
        { ...PROP('Símbolo', ['admirar'], sprA(9, 8, pb => { dotRing(pb, pb.w / 2, pb.h / 2, pb.h / 2 - Pv, [GL.gn], Pv, sd, 1); pb.rect(Math.round(pb.w * 0.3), Math.round(pb.h * 0.45), Math.round(pb.w * 0.4), Pv, GL.w); }), { ...at(jx(0.18), 0.9) }) });
    } else {
      top = Math.round(H * 0.66); const L = scheme || [GL.rd, GL.rd, GL.dr];
      lattice(sky, Pv, () => true, 6, L, 0.8, sd, 0.3); lattice(sky, Pv, () => true, 9, [GL.dr], 0.55, sd + 3, 0.5); for (let i = 0; i < 14; i++) { const x = W * hsh(i, 31, sd), y = H * hsh(i, 32, sd), w = (6 + hsh(i, 33, sd) * 10) * K; sky.ellipse(x, y, w, w * 0.45, (xx, yy) => (Math.floor(yy / Pv) & 1) ? GL.k : GL.rd); }
      for (let i = 0; i < 9; i++) { const x = W * hsh(i, 41, sd), y = H * hsh(i, 42, sd), rr = (5 + hsh(i, 43, sd) * 9) * K; for (let a = 0; a < 3.5; a += 0.2) if (hsh(i, a * 10, sd) < 0.6) sky.rect(Math.round((x + Math.cos(a + i) * rr) / Pv) * Pv, Math.round((y + Math.sin(a + i) * rr) / Pv) * Pv, Pv, Pv, GL.cy); }
      noiseDash(sky, W * 0.05, H * 0.03, W * 0.2, H * 0.22, 60, [GL.te, GL.cy, GL.gn], Pv, sd + 2); text(sky, '8101', Math.round(W * 0.78), Math.round(H * 0.1), GL.gn, 0, Pv * 2); text(sky, '01', Math.round(W * 0.06), Math.round(H * 0.84), GL.gn, 0, Pv);
      sky.rect(Math.round(W * 0.02), Math.round(H * 0.87), Math.round(W * 0.17), 4 * Pv, GL.gn); sky.rect(Math.round(W * 0.02), Math.round(H * 0.93), Math.round(W * 0.17), 4 * Pv, GL.gn);
      for (const [fx, fy, c] of [[0.07, 0.42, GL.mg], [0.1, 0.62, GL.mg], [0.88, 0.04, GL.gn], [0.14, 0.42, GL.te]]) sky.rect(Math.round(W * fx), Math.round(H * fy), 4 * Pv, 4 * Pv, c);
      const M = machineA(Pv, sd); decor.push({ alts: M.map(m => m.pb), x: Math.round(W * jx(0.47)) - M[0].ax, y: Math.round(H * 0.64) - M[0].h, fps: 5 });
      for (const [fx, fy] of [[0.19, 0.5], [0.68, 0.36], [0.93, 0.22]]) { const c = sprA(6, 16, (pb, k) => { for (let y = 0; y < pb.h * 0.7; y += Pv) pb.rect(Math.round(pb.w / 2 + Math.sin(y / (3 * k)) * 1.5 * k), y, 2 * Pv, Pv, GL.gn); pb.rect(Math.round(pb.w * 0.2), Math.round(pb.h * 0.72), Math.round(pb.w * 0.6), Math.round(pb.h * 0.28), striped(GL.w, Pv)); }); decor.push({ alts: [c.pb], x: Math.round(W * jx(fx)), y: Math.round(H * fy), fps: 0 }); }
      props.push({ ...PROP('Ordenador', ['mirar'], crtA(Pv), { ...at(jx(0.22), 0.8), screen: 1 }) }, { ...PROP('Planta', ['oler'], plantA(Pv), { ...at(jx(0.69), 0.68) }) },
        { ...PROP('Circuito', ['mirar', 'tocar'], sprA(24, 18, pb => { noiseDash(pb, 0, 0, pb.w, pb.h, 140, [GL.gn, GL.gn, GL.mg, GL.cy, GL.w], Pv, sd + 6); dotRing(pb, pb.w * 0.6, pb.h * 0.2, pb.h * 0.3, [GL.cy], Pv, sd + 7, 0.6); }), { ...at(jx(0.79), 0.93) }) });
    }
    const nav = sceneNav(aW, aH, top, bot, block);
    return { sky, mid, fg, nav, props, horizon: top, ambient: 'glitch', skyOver: 1, decor, clocks, glitch: { cols: scheme || [GL.pu, GL.gn, GL.mg, GL.cy, GL.w], Pv, layout } };
  } };

// =====================================================================================================
// MUNDOS DE LOS VÍDEOS DEL 5-DIC: el oasis del faraón y el skyline synthwave en pixel pintado.

// ---------- 12. OASIS DEL FARAÓN (pixel pintado de noche: vía láctea, máscara azul gigante, pirámides y oasis) ----------
function pharaoh(pb, cx, y0, Hp, Bp) {
  const hw = Hp * 0.36, B = Bp;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(pb.h, y0 + Hp); y++) for (let x = Math.max(0, Math.floor(cx - hw * 1.2)); x < Math.min(pb.w, cx + hw * 1.2); x++) {
    const u = (x - cx) / hw, v = (y - y0) / Hp, au = Math.abs(u); let c = -1;
    // nemes: cúpula arriba, se ensancha hasta los hombros y las caídas bajan rectas, con rayas horizontales
    const headW = v < 0.14 ? Math.sqrt(Math.max(0, 1 - ((0.14 - v) / 0.14) ** 2)) * 0.62 : v < 0.34 ? 0.62 + (v - 0.14) / 0.2 * 0.38 : v < 0.82 ? 1 - (v - 0.34) * 0.1 : 0;
    const stripe = Math.floor(v * Hp / Math.max(2, 2.2 * K)) & 1;
    if (au < headW) c = stripe ? 0.64 - au * 0.25 : 0.3 - au * 0.12;
    if (au > headW - 0.035 && au < headW && v < 0.82) c = 0.78;
    // collar ancho: anillos bajo la barbilla
    const R = Math.hypot(u * 0.85, (v - 0.47) * 1.45); if (v > 0.6 && R > 0.4 && R < 1.08) { const k = Math.floor(R * 15) % 3; c = k === 0 ? 0.86 : k === 1 ? 0.48 : 0.2; }
    // cara
    const fu = u / 0.37, fv = (v - 0.37) / 0.215;
    if (fu * fu + fv * fv < 1) { c = 0.26 + 0.2 * (1 - Math.hypot(fu + 0.4, fv + 0.25)) * (u < 0 ? 1.1 : 0.8);
      for (const ex of [-0.155, 0.155]) { const e = ((u - ex) / 0.095) ** 2 + ((v - 0.33) / 0.03) ** 2; if (e < 1) c = e > 0.45 ? 0.9 : 0.04;
        if (Math.abs(v - (0.33 + (Math.abs(u) - 0.25) * 0.25)) < 0.008 && Math.abs(u) > 0.24 && Math.abs(u) < 0.31 && Math.sign(u) === Math.sign(ex)) c = 0.85;
        if (Math.abs(v - 0.292 + ((u - ex) / 0.1) ** 2 * 0.012) < 0.007 && Math.abs(u - ex) < 0.11) c = 0.75; }
      if (au < 0.035 && v > 0.34 && v < 0.45) c = u < 0 ? 0.68 : 0.36; if (v > 0.443 && v < 0.455 && au < 0.06) c = 0.06;
      if (v > 0.483 && v < 0.498 && au < 0.09 - au * 0.3) c = 0.06; if (v > 0.498 && v < 0.51 && au < 0.07) c = 0.6;
      if (v > 0.155 && v < 0.175) c = 0.82; }
    if (au < 0.032 && v > 0.11 && v < 0.2) c = 0.95;   // ureo (cobra)
    if (v > 0.57 && v < 0.71 && au < 0.055 + (v - 0.57) * 0.12) c = (Math.floor(v * Hp / Math.max(2, 2 * K)) & 1) ? 0.62 : 0.22;   // barba
    if (c >= 0) pb.px(x, y, ramp(B, c, x, y)); }
}
WORLDS.faraon = { kind: 'scene', land: C(['#03040f', '#0a1236', '#14205a', '#1e3a9a', '#3a6ad8', '#8ab0ff', '#e8d8b0', '#c8b48a', '#6a6050', '#2a8a4a', '#0a0e28']), landY: 0.6, tint: [0.8, 0.86, 1.12],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), v = vary(seed), hz = Math.round(aH * 0.6), sky = new PixBuf(aW, aH), mid = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    const SK = C(['#02030a', '#040716', '#080d26', '#0c1434', '#111c46']), MW = C(['#1a2460', '#2a3a8a', '#4a62c0', '#8aa8ff', '#d8e4ff']);
    const band = (x, y) => { const c = aH * (0.25 + 0.07 * Math.sin(x / aW * 3.1 + seed)), d = (y - c) / (aH * 0.11); return Math.exp(-d * d) * (0.45 + 0.55 * fbm(x / (16 * K), y / (8 * K), seed)); };
    sky.rect(0, 0, aW, hz, (x, y) => ramp(SK, y / hz * 0.9 + band(x, y) * 0.3, x, y));
    for (let y = 0; y < hz; y++) for (let x = 0; x < aW; x++) { const b = band(x, y); if (hsh(x, y, seed) < 0.004 + b * 0.1) sky.px(x, y, ramp(MW, b * 0.7 + hsh(y, x, seed + 1) * 0.5, x, y)); }
    const stars = []; for (let i = 0; i < 28; i++) { const x = Math.round(r() * aW), y = Math.round(r() * hz * 0.85), c = [rgb('#ffffff'), rgb('#9ad8ff'), rgb('#ff9a5a'), rgb('#7aff9a'), rgb('#ff6a6a')][i % 4 === 0 ? 0 : (r() * 5) | 0]; stars.push([x, y]);
      sky.px(x, y, c); if (i < 10) for (let k = 1; k <= KI + 1; k++) for (const [dx, dy] of [[k, 0], [-k, 0], [0, k], [0, -k]]) sky.px(x + dx, y + dy, shade(c, k > KI ? 0.35 : 0.7)); }
    // la máscara gigante del faraón detrás de las pirámides
    const Hp = (hz - aH * 0.07) * 1.06, pcx = aW * (v ? 0.38 + v() * 0.24 : 0.5), py0 = aH * 0.07, BP = C(['#03051c', '#081244', '#0e2276', '#1a38b0', '#2a54e0', '#4a80ff', '#8ab4ff', '#d0e2ff']);
    pharaoh(sky, pcx, py0, Hp, BP); const eyes = [-0.155, 0.155].map(ex => [pcx + ex * Hp * 0.36, py0 + 0.33 * Hp]);
    for (let i = stars.length - 1; i >= 0; i--) if (Math.abs(stars[i][0] - pcx) < Hp * 0.44 && stars[i][1] > py0) stars.splice(i, 1);
    // pirámides: cara con luz arenosa, cara en sombra gris azulada, hiladas de piedra
    const SA = C(['#3a3428', '#5e5442', '#8a7c60', '#b4a27c', '#d6c49a', '#efe2bc']), SH = C(['#12122a', '#1e1e3c', '#2c2c50', '#3e3e66', '#55557e']);
    const pyr = (px, w, h) => { const b = hz + Math.round(3 * K), row = Math.max(2, Math.round(2 * K)); mid.poly([[px - w, b], [px, b - h], [px, b]], (x, y) => ramp(SA, 0.42 + 0.45 * (x - (px - w)) / w * (1 - (b - y) / h * 0.4) + (((b - y) / row | 0) % 2 ? -0.1 : 0.04) + (px - x < 1.5 * K ? 0.2 : 0), x, y));
      mid.poly([[px, b - h], [px + w * 0.72, b], [px, b]], (x, y) => ramp(SH, 0.45 + 0.35 * (1 - (x - px) / (w * 0.72)) + (((b - y) / row | 0) % 2 ? -0.12 : 0), x, y)); };
    const pys = v ? Array.from({ length: 2 + ((v() * 3) | 0) }, () => [aW * (0.15 + v() * 0.7), aW * (0.05 + v() * 0.09), aH * (0.09 + v() * 0.14)]).sort((a, b) => a[2] - b[2]) : [[aW * 0.7, aW * 0.065, aH * 0.12], [aW * 0.33, aW * 0.13, aH * 0.22], [aW * 0.53, aW * 0.11, aH * 0.17]];
    for (const [px, w, h] of pys) pyr(px, w, h);
    // dunas y matas de pita entre las pirámides y el agua; suelo de arena azul de noche
    const DN = C(['#04061a', '#080c26', '#0e1434', '#151d46', '#1e2858', '#28346a']);
    mid.rect(0, hz - Math.round(aH * 0.03), aW, aH - hz + Math.round(aH * 0.03), (x, y) => { const top = hz - aH * 0.02 * fbm(x / (30 * K), 1, seed) - (Math.abs(x - pcx) < Hp * 0.4 ? 0 : aH * 0.01); if (y < top) return 0;
      return ramp(DN, 0.2 + 0.55 * fbm(x / (28 * K), y / (6 * K), seed + 2) + (y - hz) / (aH - hz) * 0.25, x, y); });
    const agave = (bx, by, s) => { for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.08 + 0.84 * k / 8) + (r() - 0.5) * 0.2, L = s * (0.6 + 0.4 * r()) * K;
      const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L * 0.8; mid.line(bx, by, ex, ey, rgb('#0a0e28')); mid.line(bx + 1, by, ex + 1, ey, rgb('#0e1636')); if (r() < 0.7) mid.line(bx + (ex - bx) * 0.5, by + (ey - by) * 0.5, ex, ey - 1, r() < 0.5 ? rgb('#2a8a4a') : rgb('#4fd07a')); } };
    for (let i = 0; i < aW / (24 * K); i++) agave(r() * aW, hz + aH * (0.005 + r() * 0.05), 8 + r() * 10);
    // oasis: reflejo de las pirámides y de la máscara, ondas
    const lx = aW * (v ? 0.35 + v() * 0.3 : 0.5), ly = hz + aH * 0.18, lrx = aW * 0.28, lry = aH * 0.07, yR = hz + Math.round(2 * K);
    mid.ellipse(lx, ly, lrx, lry, (x, y) => { const ys = Math.round(2 * yR - y + (y - (ly - lry)) * 0.6), xs = Math.round(x + Math.sin(y * 0.9) * K), m = ys >= 0 && ys < aH ? (mid.get(xs, ys) || sky.get(xs, ys)) : 0;
      const A2 = m ? unpack(m) : [4, 8, 26]; const rip = (Math.floor((y - ly) / Math.max(2, Math.round(1.5 * K))) & 1) && bayer(x, y) < 0.3;
      return rip ? rgb('#2a4ab0') : pack(A2[0] * 0.35 + 4, A2[1] * 0.4 + 8, A2[2] * 0.6 + 22); });
    // primer plano: hierba en silueta y marco redondeado como el vídeo
    for (let i = 0; i < aW / (1.1 * K); i++) { const x = r() * aW, edge = Math.min(1, Math.abs(x - aW / 2) / (aW / 2)), h = (3 + r() * 10 + edge * edge * 22) * K, lean = (r() - 0.5) * 6 * K;
      fg.line(x, aH, x + lean, aH - h, rgb('#010208')); if (K > 1.5) fg.line(x + 1, aH, x + lean + 1, aH - h, rgb('#010208')); }
    fg.rect(0, 0, aW, aH, (x, y) => { const e = ((x - aW / 2) / (aW * 0.56)) ** 2 + ((y - aH * 0.48) / (aH * 0.62)) ** 2; return e > 1 || (e > 0.88 && bayer(x, y) < (e - 0.88) * 8) ? rgb('#000000') : 0; });
    const props = [
      { ...PROP('Esfinge', ['admirar', 'sentarse'], spr(30, 16, p => { const S1 = rgb('#c8b48a'), S2 = rgb('#8a7c60'), Bn = rgb('#2a54e0'), Bd = rgb('#0e2276'); p.rect(4, 9, 25, 6, S1); p.rect(4, 14, 25, 2, S2); p.rect(22, 11, 8, 4, S1); p.rect(0, 13, 6, 3, S1);
        p.poly([[1, 4], [5, 0], [10, 4], [10, 11], [1, 11]], (x, y) => (y & 1) ? Bn : Bd); p.rect(3, 4, 5, 6, S1); p.px(4, 6, Bd); p.px(6, 6, Bd); p.rect(4, 9, 3, 1, S2); }), { x: 0.16, y: 0.25, slots: 2 }) },
      { ...PROP('Camello', ['acariciar', 'admirar'], spr(22, 20, p => { const Cm = rgb('#a08a62'), Cd = rgb('#6a5a40'); p.ellipse(11, 9, 7, 4, Cm); p.ellipse(10, 6, 3, 3, Cm); p.ellipse(14, 6, 2.5, 2.5, Cm); p.rect(17, 4, 2, 6, Cm); p.rect(18, 2, 4, 3, Cm);
        for (const lx2 of [5, 7, 14, 16]) p.rect(lx2, 12, 1, 8, Cd); p.px(21, 3, rgb('#101010')); }), { x: 0.84, y: 0.5, slots: 1, cat: 'animal' }) },
      { ...PROP('Oasis', ['chapotear', 'beber'], spr(4, 2, () => {}), { x: 0.5, y: 0.4, flat: 1, water: 1, invisible: 1, slots: 4 }) },
      { ...PROP('Hoguera', ['calentarse', 'bailar'], spr(12, 6, p => { p.rect(1, 3, 10, 2, rgb('#3a2a1a')); }), { x: 0.72, y: 0.12, fire: [6, 3], light: rgb('#ffb060') }) },
      { ...PROP('Cántaros', ['beber'], spr(14, 10, p => { for (const [cx2, s] of [[4, 4], [10, 3]]) { p.ellipse(cx2, 10 - s, s, s, rgb('#a0522d')); p.rect(cx2 - 1, 9 - 2 * s, 2, 2, rgb('#6a3418')); } }), { x: 0.3, y: 0.85 }) },
      { ...PROP('Palmera', ['admirar', 'sentarse'], spr(22, 40, p => { const Tk = rgb('#1a1430'), L1 = rgb('#0e1a2a'), L2 = rgb('#2a8a4a'); for (let k = 0; k < 30; k++) p.rect(10 + Math.round(Math.sin(k / 8) * 2), 39 - k, 2, 1, Tk);
        for (let a = 0; a < 7; a++) for (let k = 0; k < 11; k++) { const an = -2.9 + a * 0.45, xx = 11 + Math.cos(an) * k, yy = 9 + Math.sin(an) * k * 0.6 + k * k * 0.05; p.rect(xx, yy, 2, 1, k > 6 && a % 2 ? L2 : L1); } }), { x: 0.94, y: 0.15, slots: 1 }) },
    ];
    if (v) { scatter(props, v, 'scene'); const o = props.find(p => p.invisible); if (o) { o.x = lx / aW; o.y = 0.4; } }
    const top = hz + Math.round(aH * 0.06), bot = aH - Math.round(aH * 0.08), nav = sceneNav(aW, aH, top, bot, (x, y) => ((x - lx) / lrx) ** 2 + ((y - ly) / lry) ** 2 < 1 || ((x - aW / 2) / (aW * 0.5)) ** 2 + ((y - aH * 0.48) / (aH * 0.56)) ** 2 > 1);
    const g = { sky, mid, fg, nav, props, horizon: hz };
    g.paint = (w, phase, lv, P) => { const x = w.ctx, t = w.t, q = w.q, amb = P.wAmb ?? 1;
      if (phase === 'back') { for (let i = 0; i < stars.length; i++) { const s = Math.sin(t * 2.2 + i * 7.3); if (s < 0.55) continue; const [sx, sy] = stars[i]; x.fillStyle = s > 0.9 ? '#ffffff' : '#9ad8ff'; x.fillRect(sx - q, sy, 3 * q, q > 1 ? q : 1); x.fillRect(sx, sy - q, q > 1 ? q : 1, 3 * q); }
        const cyc = t % 9; if (cyc < 0.7 * amb) { const f = cyc / 0.7, sx = aW * (0.15 + 0.5 * hsh(Math.floor(t / 9), 1, seed)), sy = aH * (0.05 + 0.15 * hsh(Math.floor(t / 9), 2, seed));
          for (let k = 0; k < 10; k++) { x.fillStyle = k < 2 ? '#ffffff' : '#6a8aff'; x.fillRect(snapTo(sx + f * 60 * K - k * 2 * K, q), snapTo(sy + f * 22 * K - k * 0.75 * K, q), q, q); } }
        return; }
      if (phase !== 'base' || (w.landSrc && (P.wLand ?? 1) > 0)) return;
      // los ojos de la máscara se encienden con los graves y destellan con el golpe
      const edge = lv[3] > 0.5 && !(g.k0 > 0.5); g.k0 = lv[3]; g.fl = Math.max((g.fl || 0) * 0.9, edge ? 1 : 0); const lvl = Math.min(3, Math.round(((lv[0] || 0) * 1.4 + g.fl) * 3));
      for (const [ex, ey] of eyes) { if (lvl > 0) { const h = w.halo(rgb('#6ab0ff'), lvl, 10, 6, 0.25 + 0.15 * lvl); x.drawImage(h, Math.round(ex) - 10 * q, Math.round(ey) - 6 * q, h.width * q, h.height * q); }
        x.fillStyle = lvl > 1 ? '#e8f4ff' : '#4a80ff'; x.fillRect(Math.round(ex - Hp * 0.36 * 0.04), Math.round(ey) - Math.floor(q / 2), Math.max(q, Math.round(Hp * 0.36 * 0.08)), q); }
      // brillos que corren por el agua
      x.fillStyle = '#5a7ad8'; for (let k = 0; k < 16 * amb; k++) { const a = hsh(k, 5, seed) * 6.28, rr = Math.sqrt(hsh(k, 6, seed)) * 0.9, px = lx + Math.cos(a) * rr * lrx + ((t * 6 * K + k * 17) % (12 * K)), py = ly + Math.sin(a) * rr * lry;
        if (((px - lx) / lrx) ** 2 + ((py - ly) / lry) ** 2 < 0.9) x.fillRect(snapTo(px, q), snapTo(py, q), 2 * q, q > 1 ? q / 2 : 1); } };
    return g;
  } };

// ---------- 13. SKYLINE SYNTHWAVE (sol de trama, rascacielos naranjas, rejilla de neón que avanza; la ciudad se desplaza) ----------
WORLDS.skyline = { kind: 'scene', land: C(['#000000', '#120a3a', '#2a1a7a', '#4a2ac0', '#6a3ad8', '#ff6a1a', '#ffb030', '#ffd040', '#3ad0c0']), landY: 0.66, tint: [1.04, 0.86, 1.08],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), v = vary(seed), hz = Math.round(aH * 0.64), sky = new PixBuf(aW, aH), mid = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    const SK = C(['#000000', '#080420', '#120a3a', '#1e1260', '#2a1a86', '#3a22a8', '#4a2ac6', '#5a36d8']);
    sky.rect(0, 0, aW, hz + 2, (x, y) => ramp(SK, Math.max(0, (y / hz - 0.1) / 0.9) * 0.99, x, y));
    const sx = aW * (v ? 0.3 + v() * 0.4 : 0.5), sy = hz - aH * 0.13, sr = aH * 0.25;
    sky.ellipse(sx, sy, sr, sr, (x, y) => { const tt = (y - (sy - sr)) / (2 * sr), d = Math.hypot(x - sx, y - sy) / sr, dens = 0.22 + 0.7 * tt - 0.12 * d; return bayer(x, y) < dens ? (bayer(x + 2, y + 1) < dens * 0.45 ? rgb('#ff9a3a') : rgb('#ec5a1a')) : 0; });
    for (let k = 0; k < 7; k++) { const cx = aW * (0.05 + 0.9 * r()), cy = sy + sr * (0.1 + 0.5 * r()), rx = aW * (0.05 + 0.08 * r()), ry = Math.max(2, aH * 0.012);
      sky.ellipse(cx, cy, rx, ry, (x, y) => y < cy - ry * 0.3 ? rgb('#5a3ad0') : bayer(x, y) < 0.8 ? rgb('#24126a') : 0); }
    // ciudad y colinas en tiras que se repiten (se desplazan en cada fotograma)
    const Wc = aW, city = new PixBuf(Wc, hz + 2), wins = [];
    const BD = [rgb('#1e1452'), rgb('#261a66'), rgb('#2e2078')], WL = rgb('#ffd040'), WD = rgb('#3a2a90'), OR = rgb('#ff7a1a'), OY = rgb('#ffc030'), OD = rgb('#b8460e');
    const building = (x, w, h, tower) => { const y = hz + 2 - h; for (const ox of [0, -Wc, Wc]) {
      if (tower) { city.rect(x + ox, y, w, h, OR); city.rect(x + ox + w - Math.max(1, KI), y, Math.max(1, KI), h, OY); city.rect(x + ox, y, Math.max(1, KI), h, OD); continue; }
      const c = BD[(r() * 3) | 0]; city.rect(x + ox, y, w, h, c); city.rect(x + ox + w - Math.max(1, KI), y, Math.max(1, KI), h, shade(c, 0.7)); }
      if (!tower) for (let wy = y + 2 * KI; wy < hz - KI; wy += 3 * KI) for (let wx = x + KI; wx < x + w - 2 * KI; wx += 3 * KI) { const lit = hsh(wx, wy, seed) < 0.3; for (const ox of [0, -Wc, Wc]) city.rect(wx + ox, wy, KI, KI, lit ? WL : WD); if (!lit && hsh(wy, wx, seed) < 0.25) wins.push([wx, wy]); } };
    for (let x = 0; x < Wc;) { const w = Math.round((9 + r() * 15) * K); building(x, w, Math.round(aH * (0.07 + r() * 0.15)), false); x += w + Math.round(r() * 3 * K); }
    for (let k = 0; k < 5; k++) building(Math.round(r() * Wc), Math.round((5 + r() * 4) * K), Math.round(aH * (0.19 + r() * 0.1)), true);
    const hills = new PixBuf(aW, hz + 2), HL = C(['#050414', '#0c0a2a', '#1a1450', '#3a2aa0', '#6a4ae0']), per = (x, s) => fbm(Math.cos(x / aW * 6.2832) * s + 9, Math.sin(x / aW * 6.2832) * s + 9, seed);
    hills.rect(0, 0, aW, hz + 2, (x, y) => { const top = hz - aH * (0.015 + 0.06 * per(x, 2.2)); if (y < top) return 0; return ramp(HL, 0.15 + 0.65 * per(x * 3, 6) * (1 - (y - top) / (hz - top + 1) * 0.8) + (y - top < 1.5 * K ? 0.2 : 0), x, y); });
    // suelo: rejilla en perspectiva (fotogramas del desplazamiento)
    const fh = aH - hz, F = 8, F0 = rgb('#140a3a'), F1 = rgb('#2a1668'), LN = C(['#ffe060', '#ffb030', '#ff7a2a', '#e8508a', '#a05aff', '#6a6aff', '#3ab8d0']), floorF = [];
    for (let f = 0; f < F; f++) { const pb = new PixBuf(aW, fh), cx = aW / 2, ph = f / F;
      // fila y del suelo → profundidad z = D / y (la línea de abajo, a 9K píxeles de la siguiente); X = (x − centro) / y
      const D = fh * fh / (9 * K), ds = 28 * K / fh;
      for (let y = 0; y < fh; y++) { const yy = y + 1, tt = y / fh, dens = D / (yy * yy), rowLine0 = Math.floor(D / yy + ph) !== Math.floor(D / (yy + 1) + ph);
        for (let x = 0; x < aW; x++) { const X = (x + 0.5 - cx) / yy / ds, dpx = Math.abs(X - Math.round(X)) * ds * yy;
          const rowLine = dens > 0.7 ? bayer(x, y) < 0.5 / Math.sqrt(dens) : rowLine0;   // cerca del horizonte las líneas se funden en trama
          pb.d[y * aW + x] = rowLine || dpx < 0.5 + 0.2 * K * tt ? ramp(LN, Math.min(0.99, tt * 1.1 + (Math.abs(x - cx) / aW) * 0.3), x, y) : bayer(x, y) < 0.16 + 0.14 * (1 - tt) ? F1 : F0; } }
      floorF.push(pb); }
    const props = [
      { ...PROP('Coche retro', ['sentarse', 'posar'], spr(34, 12, p => { const B0 = rgb('#3a2aa0'), M = rgb('#ff2bd6'), Cy = rgb('#3ff0ff'); p.poly([[0, 7], [8, 4], [14, 1], [24, 1], [30, 5], [34, 6], [34, 10], [0, 10]], B0); p.poly([[14, 2], [23, 2], [27, 5], [11, 5]], rgb('#0a0a2a'));
        p.rect(0, 7, 34, 1, M); p.ellipse(8, 10, 2.5, 2.5, rgb('#101018')); p.ellipse(27, 10, 2.5, 2.5, rgb('#101018')); p.rect(31, 6, 3, 1, rgb('#ffe060')); p.rect(2, 11, 30, 1, Cy); }), { x: 0.74, y: 0.62, slots: 2 }) },
      { ...PROP('Recreativa', ['mirar', 'tocar'], spr(14, 30, p => { p.rect(1, 0, 12, 30, rgb('#2a1a6a')); p.rect(1, 0, 12, 4, rgb('#ff2bd6')); p.rect(3, 6, 8, 8, rgb('#0a0a2a')); p.rect(4, 7, 3, 2, rgb('#3ff0ff')); p.rect(7, 10, 3, 2, rgb('#ffe060'));
        p.rect(0, 15, 14, 4, rgb('#3a2a90')); p.px(4, 16, rgb('#ff2a2a')); p.px(8, 16, rgb('#3cff4a')); p.px(10, 16, rgb('#3ff0ff')); }), { x: 0.28, y: 0.15, slots: 1, screen: 1 }) },
      { ...PROP('Palmera neón', ['admirar'], spr(24, 44, p => { const T1 = rgb('#ff2bd6'), T2 = rgb('#9a1a8a'), L1 = rgb('#3ff0ff'), L2 = rgb('#1a8aa0'); for (let k = 0; k < 32; k++) { const xx = 11 + Math.round(Math.sin(k / 8) * 2.5); p.px(xx, 43 - k, T1); p.px(xx + 1, 43 - k, k % 3 ? T2 : T1); }
        for (let a = 0; a < 8; a++) for (let k = 0; k < 12; k++) { const an = -3.0 + a * 0.43, xx = 12 + Math.cos(an) * k, yy = 11 + Math.sin(an) * k * 0.55 + k * k * 0.06; p.px(xx, yy, L1); p.px(xx, yy + 1, L2); } }), { x: 0.06, y: 0.3, slots: 1 }) },
      { ...PROP('Altavoz', ['bailar'], spr(14, 24, p => { p.rect(0, 0, 14, 24, rgb('#111018')); p.rect(0, 0, 14, 1, rgb('#ff2bd6')); for (const [cy, rr] of [[6, 4], [16, 5]]) { p.ellipse(7, cy, rr, rr, rgb('#2a2838')); p.ellipse(7, cy, rr * 0.45, rr * 0.45, rgb('#ff2bd6')); } }), { x: 0.52, y: 0.05, pulse: 1 }) },
      { ...PROP('Banco', ['sentarse'], bench([rgb('#120a3a'), rgb('#2a1a6a'), rgb('#4a2ac0'), rgb('#ff7a1a')]), { x: 0.9, y: 0.9, slots: 2 }) },
    ];
    if (v) scatter(props, v, 'scene');
    const g = { sky, mid, fg, nav: sceneNav(aW, aH, hz + Math.round(aH * 0.05), aH - Math.round(4 * K)), props, horizon: hz };
    let cityCv, hillCv, floorCv;
    g.paint = (w, phase, lv, P) => { if (phase !== 'base') return; const x = w.ctx, t = w.t, sp = P.wSpeed ?? 1, noLand = !(w.landSrc && (P.wLand ?? 1) > 0);
      cityCv ||= city.canvas(); hillCv ||= hills.canvas(); floorCv ||= floorF.map(p => p.canvas());
      if (noLand) { const oc = Math.round(((t * 4 * K) % Wc) / KI) * KI; x.drawImage(cityCv, -oc, 0); x.drawImage(cityCv, Wc - oc, 0);
        // ventanas que se encienden al ritmo (agudos)
        const beat = Math.floor(t * 4); x.fillStyle = '#fff4b0'; for (let k = 0; k < 4 + 10 * (lv[2] || 0) && wins.length; k++) { const [wx, wy] = wins[Math.floor(hsh(k, beat, seed) * wins.length)]; x.fillRect(((wx - oc) % Wc + Wc) % Wc, wy, KI, KI); }
        const oh = Math.round(((t * 9 * K) % aW) / KI) * KI; x.drawImage(hillCv, -oh, 0); x.drawImage(hillCv, aW - oh, 0); }
      const fi = Math.floor(t * 10 * Math.max(0.2, sp)) % F; x.drawImage(floorCv[fi], 0, hz);
      const edge = lv[3] > 0.5 && !(g.k0 > 0.5); g.k0 = lv[3]; g.fl = Math.max((g.fl || 0) * 0.85, edge ? 0.55 : 0);
      if (g.fl > 0.05) { x.globalAlpha = g.fl; x.globalCompositeOperation = 'lighter'; x.drawImage(floorCv[fi], 0, hz); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; } };
    return g;
  } };
