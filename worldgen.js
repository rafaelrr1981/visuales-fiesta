// Generadores de los mundos pixel: cada uno dibuja sus capas fijas (cielo, escenario, primer plano), su suelo
// caminable (rejilla de navegación) y sus objetos de serie con lo que se puede hacer con ellos.
// Tres estilos de partida (bosque pintado, diorama isométrico de tramas, 8 bits sobre negro), tres mezclas nuevas
// (ciudad con lluvia, templo synthwave, discoteca isométrica) y una sala de recreativa de principios de los 90.
import { PixBuf, rgb, shade, mix, ramp as ramp0, bayer as bayer0, rngf, fbm, vnoise, text, textW, scaleArt } from './pixel.js';
// K = escala de diseño (líneas del lienzo / 180; puede no ser entera): las medidas se multiplican por K y los sprites se
// dibujan a su tamaño base y se amplían con EPX. KI = K entero para textos y tramas. Todo cae en la rejilla del lienzo.
let K = 1, KI = 1;
// el tramado va siempre a 1 píxel del lienzo (= 1 píxel de la rejilla)
let GR = 1;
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

// =====================================================================================================
export const WORLD_LIST = [
  ['bosque', 'Bosque encantado'], ['isla', 'Isla diorama'], ['ocho', '8 bits nocturno'],
  ['ciudad', 'Ciudad de lluvia'], ['templo', 'Templo synthwave'], ['disco', 'Discoteca 8 bits'], ['arcade', 'Recreativa 90'],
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
    const dx = Math.round(aW * 0.64), dw = Math.round(aW * 0.13), dt = Math.round(aH * 0.07), db = Math.round(aH * 0.42);
    // abertura luminosa (puerta de piedra al fondo) con el cielo y la selva lejana
    sky.rect(dx - dw / 2, dt, dw, db - dt, (x, y) => ramp(L, 1 - (y - dt) / (db - dt) * 0.8 + (fbm(x / (9 * K), y / (9 * K), seed + 3) - 0.5) * 0.5, x, y));
    sky.rect(dx - dw / 2, Math.round(dt + (db - dt) * 0.55), dw, Math.round((db - dt) * 0.45), (x, y) => fbm(x / (6 * K), y / (5 * K), seed + 9) > 0.48 ? ramp(G.slice(6, 12), fbm(x / (4 * K), y / (4 * K), seed), x, y) : 0);
    for (const s of [-1, 1]) sky.rect(dx + s * (dw / 2 + 2 * K) - 2 * K, dt - 4 * K, 4 * K, db - dt + 6 * K, (x, y) => ramp(S, 0.3 + fbm(x / (3 * K), y / (5 * K), seed) * 0.6, x, y));
    sky.rect(dx - dw / 2 - 4 * K, dt - 6 * K, dw + 8 * K, 5 * K, (x, y) => ramp(S, 0.5 + fbm(x / (3 * K), y / (3 * K), seed) * 0.5, x, y));
    // escalera de piedra que sube hacia la luz
    const st0 = [Math.round(aW * 0.18), top + 2 * K], st1 = [dx - dw / 2 + 2 * K, db]; const steps = 9;
    for (let k = 0; k < steps; k++) { const t0 = k / steps, t1 = (k + 1) / steps, x0 = st0[0] + (st1[0] - st0[0]) * t0, y0 = st0[1] + (st1[1] - st0[1]) * t0, y1 = st0[1] + (st1[1] - st0[1]) * t1, w = (46 - k * 3.2) * K;
      mid.rect(x0 - 6 * K, y1, w, y0 - y1, (x, y) => ramp(S, (y - y1) < 2 * K ? 0.95 : 0.45 + fbm(x / (4 * K), y / (2 * K), seed) * 0.3, x, y));
      mid.rect(x0 - 6 * K, y1, w, 2 * K, (x, y) => fbm(x / (3 * K), y / K, seed + 5) > 0.55 ? G[8 + ((x + y) & 1)] : 0); }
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
    mid.poly([[dx - dw / 2, db], [dx + dw / 2, db], [dx + dw * 0.2, aH], [dx - dw * 2.2, aH]], (x, y) => { const f = 1 - (y - db) / (aH - db); return bayer(x, y) < 0.02 + 0.1 * f * f ? L[2] : 0; });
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
    const river = new Set(); for (let gy = 0; gy < n; gy++) { const gx = Math.round(5 + Math.sin(gy / 2.2) * 2); river.add(gy * n + gx); river.add(gy * n + gx + 1); }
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
    const m0 = I.toS(1.5, 1.5), mh = th * 5; const mA = I.toS(0, 0), mB = I.toS(3, 0), mC = I.toS(3, 3), mD = I.toS(0, 3), apex = [m0[0], m0[1] - mh];
    base.poly([mD, mC, apex], (x, y) => ((Math.floor(x / K) * 3 + Math.floor(y / K)) % 9 === 0) ? Bl[4] : ramp(Bl.slice(1, 4), 0.5 + 0.3 * vnoise(x / (4 * K), y / (6 * K), seed), x, y));
    base.poly([mC, mB, apex], (x, y) => ((Math.floor(x / K) + Math.floor(y / K) * 2) % 7 === 0) ? Bl[3] : ramp(Bl.slice(0, 3), 0.5 + 0.3 * vnoise(x / (4 * K), y / (6 * K), seed), x, y));
    base.poly([mA, mB, apex], (x, y) => 0); base.poly([mA, mD, apex], (x, y) => 0);
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) I.walk[gy * n + gx] = 0;
    const tree = () => spr(16, 24, p => { p.rect(7, 14, 2, 10, rgb('#ff9f1a')); p.rect(8, 14, 1, 10, rgb('#c86414'));
      for (let k = 0; k < 7; k++) { const x = 2 + (k * 5) % 12, y = 2 + (k * 3) % 10, s = 4; p.rect(x, y, s, s, Gr[3 + (k % 3)]); p.rect(x, y, s, 1, Gr[5]); } });
    const props = [
      { ...PROP('Hoguera', ['calentarse', 'bailar'], spr(12, 10, p => { p.rect(1, 7, 10, 2, rgb('#6b3410')); p.rect(3, 6, 6, 1, rgb('#3a1a08')); }), { x: 8.5, y: 3.5, fire: [6, 6], light: rgb('#ff9f1a') }) },
      { ...PROP('Tienda', ['sentarse'], spr(20, 16, p => { p.poly([[10, 0], [19, 15], [1, 15]], rgb('#ff4fd8')); p.poly([[10, 0], [19, 15], [10, 15]], rgb('#b02a96')); p.poly([[10, 6], [13, 15], [7, 15]], rgb('#2a0a24')); }), { x: 9.5, y: 8.5, slots: 1 }) },
      { ...PROP('Barca', ['montar', 'sentarse'], spr(18, 8, p => { p.poly([[0, 2], [17, 2], [14, 7], [3, 7]], rgb('#c86414')); p.rect(1, 2, 16, 1, rgb('#ff9f1a')); }), { x: 6.5, y: 6.5, slots: 1, onWater: 1 }) },
      { ...PROP('Roca', ['sentarse', 'admirar'], spr(12, 8, p => p.ellipse(6, 5, 5.5, 3.5, (x, y, u, v) => ramp(Bl.slice(1, 5), 0.6 - u * 0.2 - v * 0.4, x, y))), { x: 3.5, y: 9.5 }) },
    ];
    for (const [gx, gy] of [[10, 1], [11, 4], [2, 6], [9, 11], [4, 11], [1, 9]]) { if (I.walk[gy * n + gx]) props.push({ ...PROP('Árbol', ['admirar', 'sentarse'], tree(), { x: gx + 0.5, y: gy + 0.5, slots: 1, solid: 1 }) }); }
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
    const holes = new Set(); for (let i = 0; i < 6; i++) holes.add(((r() * n) | 0) + ((r() * n) | 0) * n);
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) { if (holes.has(gy * n + gx)) { I.walk[gy * n + gx] = 0; continue; }
      const col = (gx + gy) % 3 === 0 ? Cy : (gx * gy) % 2 ? M : Rd; const D = diamond(I, gx, gy);
      const q = Math.max(1, KI >> 1); base.poly(D, (x, y) => { const X = Math.floor(x / q), Y = Math.floor(y / q); return ((X + Y) & 3) === 0 && (Y & 1) === 0 ? col : 0; }); base.line(D[0][0], D[0][1], D[1][0], D[1][1], (x, y) => (Math.floor(x / q) & 1) ? shade(col, 0.6) : 0); }
    // plataforma elevada con escalones
    { const q = Math.max(1, KI >> 1); isoBox(base, I, 7, 1, 3, 3, th * 2, (x, y) => ((Math.floor(x / q) + Math.floor(y / q)) & 3) === 0 ? Gn : 0, (x, y) => (Math.floor(y / q) & 1) ? rgb('#1b5a10') : 0, (x, y) => (Math.floor(x / q) & 1) ? rgb('#0f3a08') : 0); }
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
    return { sky, mid, fg, nav: sceneNav(aW, aH, walk0 + 2 * K, aH - 4 * K), props, horizon: walk0, ambient: 'rain' };
  } };

// ---------- 5. TEMPLO SYNTHWAVE (mezcla: paisajes de tramas, pirámides, monolitos flotantes y lago) ----------
WORLDS.templo = { kind: 'scene', land: C(['#0a0614', '#1a0b2e', '#3b1a5c', '#6b2a8a', '#b23ac2', '#ff4fa3', '#ff8a3d', '#ffc15e', '#fff1b0', '#c8743a', '#5a2a1a']), landY: 0.64, tint: [1.05, 0.9, 1.05],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), Sk = C(['#0a0614', '#1a0b2e', '#3b1a5c', '#6b2a8a', '#b23ac2', '#ff4fa3', '#ff8a3d', '#ffc15e']), Sa = C(['#2a0f2e', '#5a2a3a', '#8a3a3a', '#c8743a', '#e39a52', '#f5c27a']);
    const hz = Math.round(aH * 0.58), sky = new PixBuf(aW, aH), mid = new PixBuf(aW, aH), fg = new PixBuf(aW, aH);
    sky.rect(0, 0, aW, hz, (x, y) => ramp(Sk, Math.pow(y / hz, 1.6) * 0.98, x, y)); for (let i = 0; i < aW * hz / (140 * K * K); i++) { const y = r() * hz * 0.5; sky.rect(r() * aW | 0, y | 0, Math.max(1, KI >> 1), Math.max(1, KI >> 1), y < hz * 0.25 ? rgb('#fff1b0') : Sk[4]); }
    // sol a franjas
    const sx = aW * 0.5, sy = hz - aH * 0.06, sr = aH * 0.2; sky.ellipse(sx, sy, sr, sr, (x, y) => { const v = (y - (sy - sr)) / (2 * sr); if (v > 0.5 && (Math.floor((y - sy) / K) % 5) < (v - 0.5) * 8) return 0; return ramp([rgb('#fff1b0'), rgb('#ffc15e'), rgb('#ff8a3d'), rgb('#ff4fa3')], v, x, y); });
    // pirámides: cara al sol dorada, cara en sombra violeta
    const pyr = (cx, w, h) => { const b = hz + 2; mid.poly([[cx - w, b], [cx, b - h], [cx, b]], (x, y) => ramp(Sa.slice(2, 6), 0.95 - (b - y) / h * 0.3 + (((Math.floor(x / K) + Math.floor(y / K)) % 5 === 0) ? -0.15 : 0), x, y)); mid.poly([[cx, b - h], [cx + w * 0.7, b], [cx, b]], (x, y) => ramp(Sk.slice(1, 4), 0.6 - (b - y) / h * 0.3, x, y)); };
    pyr(aW * 0.3, aW * 0.17, aH * 0.3); pyr(aW * 0.62, aW * 0.12, aH * 0.21); pyr(aW * 0.82, aW * 0.07, aH * 0.12);
    // dunas y lago con el reflejo del cielo
    mid.rect(0, hz, aW, aH - hz, (x, y) => ramp(Sa, 0.25 + 0.5 * fbm(x / (26 * K), y / (7 * K), seed) + (y - hz) / (aH - hz) * 0.25, x, y));
    const lx = aW * 0.5, ly = hz + (aH - hz) * 0.42, lw = aW * 0.2, lh = (aH - hz) * 0.16;
    mid.ellipse(lx, ly, lw, lh, (x, y) => ramp(Sk.slice(3), 1 - (y - (ly - lh)) / (2 * lh) * 0.8 + (bayer(x, y) - 0.5) * 0.3, x, y));
    const palm = (px, h) => { h *= K; for (let k = 0; k < h; k++) mid.rect(px + Math.round(Math.sin(k / (6 * K)) * 2 * K) | 0, hz + 16 * K - k, K, 1, rgb('#2a0f2e')); const tx = px + Math.round(Math.sin(h / (6 * K)) * 2 * K), ty = hz + 16 * K - h;
      for (let a = 0; a < 6; a++) for (let k = 0; k < 10 * K; k++) mid.rect(tx + Math.round(Math.cos(a * 1.05) * k) | 0, ty + Math.round(Math.sin(a * 1.05) * k * 0.5 + k * k * 0.04 / K) | 0, K, K, rgb('#1a0b2e')); };
    palm(aW * 0.08, 30); palm(aW * 0.92, 24); palm(aW * 0.16, 20);
    const props = [
      { ...PROP('Obelisco', ['admirar'], spr(10, 40, p => { p.poly([[2, 39], [8, 39], [7, 4], [5, 0], [3, 4]], (x, y) => x < 5 ? rgb('#f5c27a') : rgb('#8a3a3a')); for (let y = 8; y < 36; y += 5) p.px(4, y, rgb('#5a2a1a')); }), { x: 0.18, y: 0.15, slots: 2 }) },
      { ...PROP('Lago', ['chapotear', 'beber'], spr(4, 2, () => {}), { x: 0.5, y: 0.42, flat: 1, water: 1, invisible: 1, slots: 4 }) },
      { ...PROP('Hoguera', ['calentarse', 'bailar'], spr(12, 6, p => { p.rect(1, 3, 10, 2, rgb('#5a2a1a')); }), { x: 0.8, y: 0.6, fire: [6, 3], light: rgb('#ffc15e') }) },
      { ...PROP('Gato de piedra', ['acariciar', 'admirar'], spr(12, 18, p => { const A = rgb('#c8743a'), B = rgb('#5a2a1a'); p.rect(2, 12, 8, 6, B); p.ellipse(6, 9, 3, 4, A); p.rect(4, 2, 4, 5, A); p.px(4, 1, A); p.px(7, 1, A); p.px(5, 4, B); }), { x: 0.68, y: 0.1, slots: 1 }) },
    ];
    return { sky, mid, fg, nav: sceneNav(aW, aH, hz + 4 * K, aH - 4 * K, (x, y) => ((x - lx) / lw) ** 2 + ((y - ly) / lh) ** 2 < 1), props, horizon: hz, ambient: 'monoliths', mono: { hz } };
  } };

// ---------- 6. DISCOTECA 8 BITS (mezcla: sala isométrica de fiesta con pista de luces que sigue a la música) ----------
WORLDS.disco = { kind: 'iso', land: C(['#07020f', '#140a2a', '#241445', '#3b1f6e', '#ff2bd6', '#00e5ff', '#39ff14', '#ffd400', '#ffffff']), tint: [1, 0.95, 1.1],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), n = 11, tw = Math.max(12, Math.min(Math.round(10 * K) * 2, Math.floor(aW * 0.8 / n / 2) * 2)), th = tw / 2, WH = th * 5;
    const I = isoNav(aW, aH, n, tw, Math.round(aH / 2 - n * th / 2 + WH / 2)), back = new PixBuf(aW, aH), base = new PixBuf(aW, aH);
    const D = C(['#07020f', '#140a2a', '#241445', '#3b1f6e']), Ne = C(['#ff2bd6', '#00e5ff', '#39ff14', '#ffd400']);
    back.clear(D[0]);
    // paredes del fondo con franjas de neón y carteles
    const A = I.toS(0, 0), Bc = I.toS(n, 0), Dc = I.toS(0, n);
    base.poly([[Dc[0], Dc[1]], A, [A[0], A[1] - WH], [Dc[0], Dc[1] - WH]], (x, y) => ramp(D.slice(1, 4), 0.35 + (bayer(x, y) - 0.5) * 0.2, x, y));
    base.poly([A, Bc, [Bc[0], Bc[1] - WH], [A[0], A[1] - WH]], (x, y) => ramp(D.slice(1, 4), 0.6 + (bayer(x, y) - 0.5) * 0.2, x, y));
    base.line(Dc[0], Dc[1] - WH, A[0], A[1] - WH, Ne[0]); base.line(A[0], A[1] - WH, Bc[0], Bc[1] - WH, Ne[1]); base.line(Dc[0], Dc[1] - WH + 2, A[0], A[1] - WH + 2, shade(Ne[0], 0.5));
    for (let k = 0; k < 3; k++) { const p = I.toS(2 + k * 3, 0, WH * 0.62); base.rect(p[0] - 4 * K, p[1] - 5 * K, 9 * K, 11 * K, Ne[k]); base.rect(p[0] - 3 * K, p[1] - 4 * K, 7 * K, 9 * K, D[0]); text(base, 'ON'[k % 2] || '', p[0] - K, p[1] - 2 * K, Ne[k], 0, KI); }
    // suelo oscuro (la pista de luces se pinta en cada fotograma)
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) base.poly(diamond(I, gx, gy), (x, y) => (gx + gy) & 1 ? D[1] : D[2]);
    const speaker = () => spr(14, 30, p => { p.rect(0, 0, 14, 30, rgb('#111018')); p.rect(0, 0, 14, 1, rgb('#3b1f6e')); for (const [cy, rr] of [[7, 4.5], [20, 5.5]]) { p.ellipse(7, cy, rr, rr, rgb('#2a2838')); p.ellipse(7, cy, rr * 0.45, rr * 0.45, rgb('#55526a')); } });
    const props = [
      { ...PROP('Cabina DJ', ['pinchar'], spr(30, 22, p => { p.rect(0, 8, 30, 14, rgb('#1a1030')); p.rect(0, 8, 30, 2, Ne[0]); p.rect(2, 4, 26, 4, rgb('#2a2440')); p.ellipse(8, 5, 4, 1.5, rgb('#55526a')); p.ellipse(22, 5, 4, 1.5, rgb('#55526a')); p.rect(13, 0, 4, 4, rgb('#9fe8ff')); }), { x: 5.5, y: 1.6, slots: 1, weight: 1.6, dj: 1 }) },
      { ...PROP('Altavoz', ['bailar'], speaker(), { x: 1.5, y: 1.5, pulse: 1 }) }, { ...PROP('Altavoz', ['bailar'], speaker(), { x: 9.5, y: 1.5, pulse: 1 }) },
      { ...PROP('Barra', ['beber'], spr(34, 18, p => { p.rect(0, 6, 34, 12, rgb('#3a1a2a')); p.rect(0, 6, 34, 2, Ne[3]); for (let k = 0; k < 7; k++) p.rect(3 + k * 4, 0, 2, 6, Ne[k % 4]); }), { x: 1.6, y: 7.5, slots: 3, bar: 1 }) },
      { ...PROP('Sofá', ['sentarse'], spr(26, 14, p => { p.rect(0, 2, 26, 12, rgb('#7a1f5a')); p.rect(3, 6, 20, 4, rgb('#b23a8a')); p.rect(0, 2, 3, 12, rgb('#5a1442')); p.rect(23, 2, 3, 12, rgb('#5a1442')); }), { x: 9.0, y: 8.6, slots: 2 }) },
      { ...PROP('Fotomatón', ['posar'], spr(16, 30, p => { p.rect(0, 0, 16, 30, rgb('#e8e8f0')); p.rect(2, 4, 12, 16, rgb('#151020')); p.rect(5, 1, 6, 2, Ne[3]); text(p, 'FOTO', 0, 23, Ne[0]); }), { x: 9.5, y: 5.5, slots: 1, flash: 1 }) },
      { ...PROP('Pista de baile', ['bailar'], spr(2, 2, () => {}), { x: 5.5, y: 5.5, invisible: 1, slots: 8, weight: 1.8, flat: 1 }) },
    ];
    return { back, base, nav: I, props, ambient: 'disco', dance: { x0: 3, y0: 3, s: 5 } };
  } };

// ---------- 7. RECREATIVA 90 (sala isométrica tipo HeroQuest / Vandal Hearts, con marcador y mando) ----------
WORLDS.arcade = { kind: 'iso', land: C(['#0a0812', '#1a1530', '#2b2440', '#3d3459', '#574a78', '#7a6a99', '#3a0d0d', '#6b1a14', '#9c2a1c', '#c9452a', '#5e3a1c', '#b98245']), arcade: 1, tint: [1, 0.95, 0.9],
  build(aW, aH, seed, u = 1) { K = u; KI = Math.max(1, Math.round(u)); GR = 1;
    const r = rngf(seed), n = 10, tw = Math.max(14, Math.min(Math.round(12 * K) * 2, Math.floor(aW * 0.78 / n / 2) * 2)), th = tw / 2, WH = th * 6;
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
    const win = I.toS(3.5, 0, WH * 0.62); base.rect(win[0] - 6 * K, win[1] - 8 * K, 12 * K, 15 * K, rgb('#0b0f2a')); base.ellipse(win[0], win[1] - 8 * K, 6 * K, 4 * K, rgb('#0b0f2a')); for (let k = -4; k <= 4; k += 3) base.rect(win[0] + k * K, win[1] - 11 * K, K, 18 * K, St[4]); base.rect(win[0] + 3 * K, win[1] - 6 * K, K, K, rgb('#fff6c0'));
    const door = I.toS(0, 6.5, WH * 0.42); base.rect(door[0] - 6 * K, door[1] - 10 * K, 12 * K, 20 * K, (x, y) => Math.floor((x - door[0] + 6 * K) / K) % 4 === 0 ? Wd[0] : Wd[2]); base.ellipse(door[0], door[1] - 10 * K, 6 * K, 4 * K, Wd[2]); base.rect(door[0] + 3 * K, door[1] + K, K, K, rgb('#ffd75e'));
    // suelo de baldosas rojas con rombo interior (HeroQuest) y juntas oscuras
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) { const D = diamond(I, gx, gy), c = I.toS(gx + 0.5, gy + 0.5), alt = (gx + gy) & 1;
      base.poly(D, (x, y) => { const u = Math.abs(x - c[0]) / (tw / 2) + Math.abs(y - c[1]) / (th / 2); if (u > 0.86) return Fl[0]; if (Math.abs(u - 0.5) < 0.09) return Fl[alt ? 4 : 3];
        return ramp(Fl.slice(1, 4), (alt ? 0.65 : 0.4) + (vnoise(x / (3 * K), y / (2 * K), seed + gx * 7 + gy) - 0.5) * 0.35, x, y); }); }
    const barrel = () => spr(12, 16, p => { p.ellipse(6, 9, 5.5, 7, (x, y, u) => ramp(Wd, 0.75 - u * 0.4, x, y)); for (const y of [4, 13]) p.rect(1, y, 10, 1, rgb('#3a3a46')); p.ellipse(6, 3, 5, 1.5, Wd[1]); });
    const props = [
      { ...PROP('Mesa', ['sentarse'], spr(30, 18, p => { p.poly([[0, 6], [15, 0], [30, 6], [15, 12]], (x, y) => ramp(Wd.slice(2), 0.5 + (bayer(x, y) - 0.5) * 0.3, x, y)); p.rect(3, 7, 2, 11, Wd[1]); p.rect(25, 7, 2, 11, Wd[1]); p.rect(14, 12, 2, 6, Wd[0]); }), { x: 5, y: 4.5, slots: 3 }) },
      { ...PROP('Cofre', ['abrir'], spr(14, 12, p => { p.rect(0, 4, 14, 8, Wd[2]); p.rect(0, 2, 14, 3, Wd[3]); p.rect(0, 6, 14, 1, rgb('#ffd75e')); p.rect(6, 5, 2, 3, rgb('#ffd75e')); }), { x: 8.5, y: 1.6, chest: 1, hp: 2, slots: 1 }) },
      { ...PROP('Barril', ['golpear'], barrel(), { x: 1.5, y: 8.5, breakable: 1, hp: 2 }) }, { ...PROP('Barril', ['golpear'], barrel(), { x: 2.5, y: 8.6, breakable: 1, hp: 2 }) }, { ...PROP('Barril', ['golpear'], barrel(), { x: 8.6, y: 7.5, breakable: 1, hp: 2 }) },
      { ...PROP('Estantería', ['leer'], spr(18, 30, p => { p.rect(0, 0, 18, 30, Wd[1]); for (let y = 3; y < 28; y += 7) { p.rect(1, y + 5, 16, 1, Wd[3]); for (let k = 0; k < 7; k++) p.rect(2 + k * 2, y + 1 + (k % 2), 2, 4 - (k % 2), C(['#9c2a1c', '#2f4fc9', '#3d8a4a', '#ffd75e'])[(k + y) % 4]); } }), { x: 1.5, y: 1.2, slots: 1 }) },
      { ...PROP('Chimenea', ['calentarse'], spr(24, 26, p => { p.rect(0, 0, 24, 26, St[2]); p.rect(0, 0, 24, 3, St[4]); p.rect(5, 10, 14, 16, rgb('#120a08')); p.ellipse(12, 10, 7, 4, rgb('#120a08')); }), { x: 0.6, y: 4.5, fire: [12, 22], light: rgb('#ff9f1a'), slots: 2 }) },
    ];
    return { back, base, nav: I, props, ambient: 'torches', torches: [[2.2, 0, WH * 0.6], [6.8, 0, WH * 0.6], [0, 3.2, WH * 0.6]], WH };
  } };
