// ESTILOS DE PERSONAJE (pestaña Create): cinco maneras de dibujar a los invitados, sacadas de cinco animaciones de
// referencia. Todas usan el mismo esqueleto (cadera, tronco, hombros, brazos y piernas con las poses de dance.js), pero
// cambian las proporciones, el sombreado, el contorno y el movimiento:
//  · Concierto — gente de verdad en un concierto: unas 5 cabezas de alto, sombreado de 3 tonos, contorno del propio
//    color oscurecido, luz de escenario por un lado; en reposo cargan el peso de un pie a otro, bailan con los brazos arriba.
//  · Neón VHS — figuras grandes y robustas con contorno morado oscuro, luz cian por un lado y tonos morados; al moverse
//    dejan una estela fantasma de las poses anteriores (como el vídeo de la tienda de terror).
//  · Brisa — siluetas esbeltas, sin contorno, colores suaves con tramado; el viento mueve el pelo y la falda; en reposo,
//    tranquilas, a veces de brazos cruzados (como la pareja bajo el cerezo).
//  · Cartoon — cabezón de dibujo animado (la cabeza es más de la mitad del cuerpo), contorno negro y colores planos; el
//    cuerpo se aplasta y se estira al ritmo; los vecinos de serie tienen ojos saltones y bocas enormes (el autobús).
//  · Mini — muñequitos diminutos de dos cabezas con contorno negro que dan saltitos; los vecinos van disfrazados
//    (sombrero de bruja, cuernos, orejas de gato, gorra), como la multitud de Halloween.
import { PixBuf, rgb, unpack, pack, shade, bayer, rngf } from './pixel.js';
import { ARM, LEG } from './dance.js';

export const CH_STYLES = [['', 'Estándar'], ['concierto', 'Concierto'], ['vhs', 'Neón VHS'], ['brisa', 'Brisa'], ['toon', 'Cartoon'], ['mini', 'Mini']];
// medidas en píxeles de diseño (pantalla de 180 líneas): cabeza, cuello, tronco (alto y ancho), pierna, media cadera,
// grosor de los miembros y largo del brazo
const RIG = {
  concierto: { head: 11, neck: 2, torso: 13, tw: 9, leg: 17, hip: 2, limb: 3, arm: 13, out: 'sel', rim: '#ff9a7a', n: { idle: 4, walk: 4 }, fps: { idle: 2.5, walk: 8 } },
  vhs: { head: 14, neck: 2, torso: 18, tw: 13, leg: 25, hip: 3, limb: 4, arm: 18, out: '#160a34', rim: '#3ff0ff', ghost: 1, duo: ['#140a3c', '#3a2a9a', '#8a5ae8', '#f0c8ff'], n: { idle: 2, walk: 4 }, fps: { idle: 2, walk: 7 } },
  brisa: { head: 10, neck: 2, torso: 11, tw: 7, leg: 16, hip: 2, limb: 2, arm: 11, out: null, wind: 1, dress: 0.5, soft: 1, n: { idle: 4, walk: 4 }, fps: { idle: 2.2, walk: 6 } },
  toon: { head: 26, neck: 0, torso: 9, tw: 13, leg: 5, hip: 3, limb: 3, arm: 7, out: '#000000', toon: 1, squash: 1, n: { idle: 2, walk: 4 }, fps: { idle: 3, walk: 8 } },
  mini: { head: 11, neck: 0, torso: 5, tw: 8, leg: 3, hip: 2, limb: 2, arm: 4, out: '#000000', hop: 1, hat: 1, n: { idle: 2, walk: 4 }, fps: { idle: 3.5, walk: 9 } },
};
const ARM2 = { ...ARM, swA: [[1, 3], [2, 6]], swB: [[-1, 3], [-1, 6]] };
export const hasStyle = cs => !!RIG[cs];
// medidas escaladas por el tamaño de los personajes
export function rigOf(cs, sc = 1) { const R = RIG[cs], o = { ...R }; for (const k of ['head', 'neck', 'torso', 'tw', 'leg', 'hip', 'limb', 'arm']) o[k] = Math.max(k === 'neck' ? 0 : 1, Math.round(R[k] * sc)); return o; }
export const frames = (R, anim) => (R.n && R.n[anim]) || 0;
export const rate = (R, anim) => (R.fps && R.fps[anim]) || 0;

// trazo grueso
function thick(pb, pts, w, c) { for (let i = 0; i + 1 < pts.length; i++) { let [x0, y0] = pts[i].map(Math.round); const [x1, y1] = pts[i + 1].map(Math.round), dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { pb.rect(x0 - (w >> 1), y0 - (w >> 1), w, w, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } } }
const mixc = (a, b, t) => { const A = unpack(a), B = unpack(b); return pack(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };

// pose de cada animación (la del baile viene de las coreografías); c.ip = postura en reposo propia de cada uno
export function poseOf(R, anim, f, c) {
  const P = (la, ra, ll = 'st', rl = 'st', x = {}) => ({ la, ra, ll, rl, ...x }), ip = c.ip || 0;
  switch (anim) {
    case 'walk': case 'carry': { const ph = f % 4, up = anim === 'carry'; const L = [['lift', 'st'], ['st', 'st'], ['st', 'lift'], ['st', 'st']][ph];
      return P(up ? 'up' : ph === 0 ? 'swA' : ph === 2 ? 'swB' : 'down', up ? 'up' : ph === 0 ? 'swB' : ph === 2 ? 'swA' : 'down', L[0], L[1], { hop: R.hop && (ph & 1) ? 1 : 0, lean: R.hop ? (ph < 2 ? 1 : -1) : 0, b: ph & 1 ? 0 : 0 }); }
    case 'sit': case 'sleep': return P('downOut', 'downOut', 'out', 'out', { b: 2 });
    case 'jump': return P('upOut', 'upOut', 'tap', 'tap', { hop: 1 });
    case 'cheer': return P(f & 1 ? 'up' : 'upOut', f & 1 ? 'upOut' : 'up');
    case 'wave': return P('down', f & 1 ? 'up' : 'upOut');
    case 'drink': return P('down', f & 1 ? 'head' : 'hip');
    case 'punch': return P('hip', f & 1 ? 'out' : 'hip', 'st', 'out');
    default: { // reposo: cada uno con su postura y un pequeño movimiento (peso de un pie a otro, respirar, saltitos)
      const arms = [['down', 'down'], ['hip', 'down'], ['cross', 'cross'], ['hip', 'hip'], ['down', 'head']][ip % 5];
      if (R.hop) return P(arms[0], arms[1], 'st', 'st', { hop: f & 1 });
      if (R.squash) return P(arms[0], arms[1], 'st', 'st', { b: f & 1 });
      const sh = [0, 1, 0, -1][f % 4]; return P(arms[0], arms[1], sh > 0 ? 'tap' : 'st', sh < 0 ? 'tap' : 'st', { lean: R.wind ? 0 : sh }); }
  }
}

// cuerpo de un estilo en una pose: piernas, tronco y pelo en pb; brazos en «arms» (van delante de la cabeza).
// Devuelve dónde va la cabeza.
export function drawRig(pb, arms, x0, y0, R, col, p, c, f = 0) {
  const sL = R.leg / 5, sA = R.arm / 7, u = Math.max(1, R.leg / 6), hop = Math.round((p.hop || 0) * (R.hop ? 1 : u)), b = Math.round((p.b || 0) * (R.squash ? 1 : u)), ln = Math.round((p.lean || 0) * Math.max(1, R.tw / 9));
  const S = col.shirt, Sd = shade(S, 0.72), Sh = shade(S, 1.18), Pn = col.pants, Pd = shade(Pn, 0.7), K = col.skin, Kd = shade(K, 0.8), Shoe = col.shoes, hipY = y0 - R.leg + b - hop, w = R.limb;
  // piernas
  for (const side of [-1, 1]) { const [fx, fu, kx] = LEG[side > 0 ? p.rl : p.ll] || LEG.st, hx = x0 + side * R.hip + (side > 0 ? 0 : -1), fy = y0 - 1 - hop - Math.round(fu * sL * 0.6), fxp = hx + Math.round(side * fx * sL * 0.7);
    thick(pb, [[hx, hipY], [hx + side * kx * sL * 0.5, (hipY + fy) / 2], [fxp, fy]], w, side > 0 ? Pd : Pn);
    pb.rect(fxp - (w >> 1) - (side < 0 ? 1 : 0), fy + (w >> 1) - Math.max(1, w >> 1) + 1, w + 1, Math.max(1, Math.round(w / 2)), Shoe); }
  // tronco
  const ty = hipY - R.torso + (R.squash && b ? 1 : 0), tw = R.tw + (R.squash && b ? 2 : 0), tx = x0 - (tw >> 1) + ln;
  if (R.toon) { pb.ellipse(tx + tw / 2 - 0.5, ty + R.torso / 2, tw / 2, R.torso / 2 + 0.5, (x, y) => x > tx + tw * 0.62 ? Sd : S); pb.rect(tx + 2, hipY - 1, tw - 4, 2, Pn); }
  else { pb.rect(tx, ty, tw, R.torso, (x, y) => x >= tx + tw - Math.max(1, Math.round(tw * 0.3)) ? Sd : y >= ty + R.torso - 1 ? Sd : x <= tx + Math.max(0, Math.round(tw * 0.15)) && R.out === 'sel' ? Sh : S);
    pb.rect(tx + (tw >> 1) - 1, ty, 2, Math.max(1, R.torso >> 3), K);
    if (c.jacket) { const J = c.jacket, Jd = shade(J, 0.7); pb.rect(tx, ty, Math.max(2, tw >> 2), R.torso, J); pb.rect(tx + tw - Math.max(2, tw >> 2), ty, Math.max(2, tw >> 2), R.torso, Jd); }
    // falda o vestido (Brisa): se ensancha hasta la rodilla y el viento mueve el bajo
    if (c.dress) { const fl = R.wind ? [0, 1, 2, 1][f % 4] : 0, sk = Math.round(R.leg * 0.6), y1 = hipY + sk;
      pb.poly([[tx, hipY - 1], [tx + tw, hipY - 1], [tx + tw + 3 + fl, y1], [tx - 2 + fl, y1 + (fl > 1 ? -1 : 0)]], (x, y) => x > tx + tw * 0.7 + (y - hipY) * 0.3 ? Sd : (y + x) % 5 === 0 && R.soft ? Sh : S); } }
  // pelo al viento (Brisa): unos mechones por detrás de la cabeza
  const hy = ty - R.neck - R.head + 2;
  if (R.wind && col.hair) { const H = col.hair, wv = [0, 1, 2, 1][f % 4], hx0 = x0 - (R.head >> 1) + ln;
    for (let k = 0; k < 4; k++) { const sy = hy + Math.round(R.head * (0.15 + k * 0.17)), len = 3 + k + wv; thick(pb, [[hx0 + 1, sy], [hx0 - len, sy + 1 + (k & 1) + (wv & 1)]], 1, k & 1 ? shade(H, 0.8) : H); } }
  // cuello
  if (R.neck) pb.rect(x0 - 1 + ln, ty - R.neck, 2 + (R.tw > 10 ? 1 : 0), R.neck, Kd);
  // brazos: hombro → codo → mano; manga del color de la camiseta y mano de piel
  for (const [side, sh] of [[-1, p.la], [1, p.ra]]) { const [e, h] = ARM2[sh] || ARM2.down, sx = side > 0 ? tx + tw - 1 + (w >> 1) : tx - (w >> 1), sy = ty + (w >> 1);
    const el = [sx + side * e[0] * sA, sy + e[1] * sA], hd = [sx + side * h[0] * sA, sy + h[1] * sA], sleeve = R.toon || R.hop || R.wind ? S : null;
    thick(arms, [[sx, sy], el], w, side > 0 ? Sd : S); thick(arms, [el, hd], w, sleeve || K); arms.rect(Math.round(hd[0]) - (w >> 1), Math.round(hd[1]) - (w >> 1), w, w, K); }
  return { hx: x0 - (R.head >> 1) + ln, hy: ty - R.neck - R.head + (R.toon ? 3 : 1) - (R.squash && !b ? 1 : 0) };
}
// contorno selectivo: el borde toma el color de al lado, oscurecido (como en el pixel art de concierto)
function selOutline(pb, k = 0.42) { const o = new Uint32Array(pb.d), W = pb.w, H = pb.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (o[y * W + x] >>> 24) continue; let n = 0;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < W && yy < H && o[yy * W + xx] >>> 24) { n = o[yy * W + xx]; break; } }
    if (n) pb.d[y * W + x] = shade(n, k); } }
// luz de borde: el lado derecho de lo opaco se aclara hacia el color de la luz
function rim(pb, col, amt = 0.55) { const o = new Uint32Array(pb.d), W = pb.w, L = rgb(col);
  for (let y = 0; y < pb.h; y++) for (let x = 0; x < W; x++) { const c = o[y * W + x]; if (!(c >>> 24)) continue; if (x === W - 1 || !(o[y * W + x + 1] >>> 24)) pb.d[y * W + x] = mixc(c, L, amt); } }
// acabado de cada estilo sobre el fotograma completo (cuerpo y cabeza), en resolución de diseño
export function finish(pb, R) {
  if (R.duo) { const D = R.duo.map(rgb); for (let i = 0; i < pb.d.length; i++) { const c = pb.d[i]; if (!(c >>> 24)) continue; const A = unpack(c), l = (A[0] * 0.3 + A[1] * 0.59 + A[2] * 0.11) / 255, t = Math.min(0.999, l) * (D.length - 1), j = t | 0;
      pb.d[i] = mixc(c, mixc(D[j], D[j + 1], t - j), 0.45); } }
  if (R.rim) rim(pb, R.rim, R.duo ? 0.7 : 0.45);
  if (R.soft) for (let y = 0; y < pb.h; y++) for (let x = 0; x < pb.w; x++) { const i = y * pb.w + x, c = pb.d[i]; if (c >>> 24 && bayer(x, y) < 0.18) pb.d[i] = shade(c, 1.08); }
  if (R.out === 'sel') selOutline(pb); else if (R.out) pb.outline(rgb(R.out));
}
// cabeza con foto: retoques del estilo (Cartoon: colores planos; Brisa: más suave)
export function styleHead(pb, cs) {
  if (cs === 'brisa') for (let i = 0; i < pb.d.length; i++) { const c = pb.d[i]; if (!(c >>> 24)) continue; const A = unpack(c), l = A[0] * 0.3 + A[1] * 0.59 + A[2] * 0.11; pb.d[i] = pack(l + (A[0] - l) * 0.85 + 6, l + (A[1] - l) * 0.85 + 2, l + (A[2] - l) * 0.85 - 2); }
  return pb;
}
// sombreros y disfraces de los vecinos de serie en Mini (sobre la cabeza, en resolución de diseño)
export function drawHat(pb, hx, hy, hs, seed) {
  const r = rngf(seed * 13 + 1), k = (r() * 5) | 0, cx = hx + hs / 2 - 0.5;
  if (k === 0) { const H = rgb('#2a1a3a'); pb.rect(hx - 2, hy + 1, hs + 4, 2, H); pb.poly([[cx - hs * 0.32, hy + 1], [cx + hs * 0.32, hy + 1], [cx + 2, hy - hs * 0.8]], H); pb.rect(hx + 1, hy, hs - 2, 1, rgb('#8a3ad8')); }      // bruja
  else if (k === 1) { const H = rgb('#d02a2a'); pb.rect(hx + 1, hy - 1, hs - 2, 3, H); pb.rect(hx + hs - 3, hy + 1, 4, 1, shade(H, 0.7)); }                                                                       // gorra
  else if (k === 2) { const H = rgb('#e8e0d0'); pb.rect(hx + 1, hy - 3, 2, 3, H); pb.rect(hx + hs - 3, hy - 3, 2, 3, H); pb.px(hx + 1, hy - 4, H); pb.px(hx + hs - 2, hy - 4, H); }                                   // cuernos
  else if (k === 3) { const H = rgb('#1a1a1a'); pb.poly([[hx, hy + 2], [hx + 3, hy + 2], [hx + 1, hy - 3]], H); pb.poly([[hx + hs - 3, hy + 2], [hx + hs, hy + 2], [hx + hs - 1, hy - 3]], H); }              // orejas de gato
}
// cara de dibujo animado para los vecinos de serie en Cartoon: especie al azar, ojos saltones, párpado caído y bocaza
export function makeToon(seed, n) {
  const r = rngf(seed * 7 + 3), pb = new PixBuf(n, n), sp = (r() * 5) | 0;
  const skin = rgb(['#ffd35a', '#7ad84a', '#f0f0f0', '#8a5a3a', '#5ad0e8'][sp]), dk = shade(skin, 0.72), c = n / 2;
  pb.ellipse(c - 0.5, c + n * 0.06, n * 0.46, n * 0.42, (x, y) => x > c + n * 0.18 ? dk : skin);
  if (sp === 2) { pb.poly([[c - n * 0.42, c - n * 0.1], [c - n * 0.3, c - n * 0.48], [c - n * 0.12, c - n * 0.22]], skin); pb.poly([[c + n * 0.42, c - n * 0.1], [c + n * 0.3, c - n * 0.48], [c + n * 0.12, c - n * 0.22]], skin); }
  if (sp === 0 || sp === 3) { const H = rgb(['#3a2012', '#1a1a1a', '#c84a2a'][(r() * 3) | 0]); pb.ellipse(c - 0.5, c - n * 0.24, n * 0.44, n * 0.2, H); }
  const er = Math.max(2, Math.round(n * 0.13)), ey = c - n * 0.04, W = rgb('#ffffff'), B = rgb('#000000'), look = (r() * 3 | 0) - 1;
  for (const ex of [c - n * 0.18, c + n * 0.17]) { pb.ellipse(ex, ey, er, er * 1.1, W); pb.rect(Math.round(ex + look * (er * 0.4)) - 1, Math.round(ey), 2, 2, B);
    if (r() < 0.6) pb.rect(Math.round(ex - er), Math.round(ey - er), Math.round(2 * er + 1), Math.max(1, Math.round(er * 0.7)), dk); }   // párpado caído
  const my = Math.round(c + n * 0.22), mw = Math.round(n * (0.25 + r() * 0.2)); pb.rect(Math.round(c - mw / 2), my, mw, Math.max(2, Math.round(n * 0.1)), rgb('#2a0610'));
  pb.rect(Math.round(c - mw / 2) + 1, my, Math.max(1, mw - 2), Math.max(1, Math.round(n * 0.04)), W);
  return pb;
}
export function rigSize(R) { const sA = R.arm / 7, sL = R.leg / 5, up = Math.max(0, Math.ceil(8 * sA - R.neck - R.head) + 2);
  return { w: Math.max(R.head + 8, R.tw + 2 * (Math.ceil(6.5 * sA) + R.limb) + 6, 2 * Math.ceil(4 * sL * 0.7 + R.hip) + 8), h: R.head + R.neck + R.torso + R.leg + 8 + up, up }; }
