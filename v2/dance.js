// BAILE EN MUNDOS: cuando la música tiene bombo y energía, los personajes dejan lo que hacen y bailan coreografías
// sencillas (brazos y piernas) sincronizadas con el pulso: dos poses por pulso, una coreografía cada pocos compases y,
// cuando entra la música, todos a la vez la misma (como un flashmob). La cara hace gestos con la boca: sorpresa,
// alegría y grito. Aquí están el reloj del pulso, las coreografías y el dibujo de las poses y las bocas.
import { shade, rgb } from './pixel.js';

// ---------- pulso: un reloj que se engancha a los golpes de bombo y un nivel de fiesta (energía + golpes por segundo) ----------
export class Groove {
  constructor() { this.t = 0; this.ph = 0; this.per = 0.5; this.k0 = 0; this.last = -9; this.ioi = []; this.kicks = []; this.e = 0; this.on = false; this.hold = 0; this.level = 0; this.drop = false; this.edge = false; this.lb = 0; this.beatEdge = false; }
  update(dt, lv, sens = 1) {
    this.t += dt; const edge = lv[3] > 0.5 && this.k0 <= 0.5; this.k0 = lv[3]; this.edge = edge; this.drop = false;
    if (edge) { const d = this.t - this.last; this.last = this.t; this.kicks.push(this.t);
      // periodo: mediana de los últimos intervalos entre golpes (de 55 a 210 pulsos por minuto)
      if (d > 0.28 && d < 1.1) { this.ioi.push(d); if (this.ioi.length > 9) this.ioi.shift(); const s = [...this.ioi].sort((a, b) => a - b); this.per += (s[s.length >> 1] - this.per) * 0.35; }
      const f = this.ph - Math.floor(this.ph); this.ph += (f < 0.5 ? -f : 1 - f) * 0.5; }   // el golpe tira de la fase hacia el pulso
    while (this.kicks.length && this.t - this.kicks[0] > 4) this.kicks.shift();
    this.ph += dt / this.per; const b = Math.floor(this.ph); this.beatEdge = b !== this.lb; this.lb = b;
    const en = (lv[0] || 0) * 0.55 + (lv[1] || 0) * 0.3 + (lv[2] || 0) * 0.15; this.e += (en - this.e) * Math.min(1, dt * 1.6);
    this.level = Math.min(1.3, (this.e * 0.85 + Math.min(1, this.kicks.length / 4 / 1.6) * 0.45) * sens);
    if (sens <= 0) { this.on = false; return; }
    // se baila cuando el nivel pasa de 0,5 un rato; se para cuando baja de 0,3 durante más de 1,6 s
    if (!this.on) { this.hold = this.level > 0.5 ? this.hold + dt : 0; if (this.hold > 0.35) { this.on = true; this.hold = 0; this.drop = true; } }
    else { this.hold = this.level < 0.3 ? this.hold + dt : 0; if (this.hold > 1.6) { this.on = false; this.hold = 0; } }
  }
  get beat() { return Math.floor(this.ph); }
  get pose() { return Math.floor(this.ph * 2); }
}

// ---------- coreografías ----------
// brazo derecho: [codo, mano] respecto al hombro, en píxeles de diseño (x hacia fuera, y hacia abajo); el izquierdo es su espejo
export const ARM = { down: [[0, 2], [0, 4]], up: [[1, -3], [1, -7]], out: [[3, 0], [6, 0]], upOut: [[2, -2], [5, -6]], downOut: [[2, 2], [4, 4]],
  hip: [[3, 2], [1, 4]], wing: [[3, 1], [0, 1]], wingUp: [[3, -1], [0, 0]], robUp: [[3, 0], [3, -4]], robDn: [[3, 0], [3, 4]],
  cross: [[0, 3], [-4, 4]], point: [[2, -3], [4, -8]], head: [[3, -2], [2, -6]], clap: [[2, 3], [-1, 4]], shake: [[3, -2], [6, -3]] };
// pierna derecha: [pie hacia fuera, pie levantado, rodilla hacia fuera]
export const LEG = { st: [0, 0, 0], out: [2, 0, 1], tap: [1, 1, 1], lift: [1, 2, 3], kick: [4, 3, 2], bend: [1, 0, 3], cross: [-2, 0, 0] };
const P = (la, ra, ll = 'st', rl = 'st', x = {}) => ({ la, ra, ll, rl, ...x });
// b = agacharse, hop = saltar, lean = cadera a un lado, ex = gesto de la cara en esa pose
export const CHOREOS = [
  { id: 'robot', n: 'Robot', p: [P('robUp', 'robDn'), P('robUp', 'robDn', 'st', 'st', { lean: 1 }), P('robDn', 'robUp', 'st', 'tap'), P('robDn', 'robUp', 'st', 'st', { lean: -1 }),
    P('out', 'out'), P('robUp', 'robUp', 'st', 'st', { b: 1 }), P('robDn', 'robDn', 'tap', 'st', { lean: -1 }), P('robDn', 'robDn', 'st', 'st', { lean: 1 })] },
  { id: 'fiebre', n: 'Fiebre del sábado', p: [P('hip', 'point', 'st', 'tap', { lean: 1 }), P('hip', 'cross', 'st', 'st', { lean: -1 }), P('hip', 'point', 'st', 'tap', { lean: 1 }), P('hip', 'cross', 'st', 'st', { lean: -1 }),
    P('point', 'hip', 'tap', 'st', { lean: -1 }), P('cross', 'hip', 'st', 'st', { lean: 1 }), P('point', 'hip', 'tap', 'st', { lean: -1 }), P('cross', 'hip', 'st', 'st', { lean: 1 })] },
  { id: 'pollito', n: 'Pollito', p: [P('wingUp', 'wingUp'), P('wing', 'wing', 'st', 'st', { b: 1 }), P('wingUp', 'wingUp'), P('wing', 'wing', 'st', 'st', { b: 1 }),
    P('wing', 'wing', 'bend', 'bend', { b: 2 }), P('wing', 'wing', 'bend', 'bend', { b: 3, lean: 1 }), P('clap', 'clap'), P('up', 'up', 'out', 'out', { hop: 3, ex: 'alegria' })] },
  { id: 'saltos', n: 'Saltos', p: [P('upOut', 'upOut', 'out', 'out', { hop: 3 }), P('down', 'down'), P('upOut', 'upOut', 'out', 'out', { hop: 3 }), P('down', 'down'),
    P('shake', 'down', 'st', 'tap', { lean: 1 }), P('down', 'shake', 'tap', 'st', { lean: -1 }), P('upOut', 'upOut', 'out', 'out', { hop: 4, ex: 'grito' }), P('hip', 'hip', 'st', 'st', { b: 1 })] },
  { id: 'cancan', n: 'Cancán', p: [P('out', 'out', 'st', 'kick', { hop: 1 }), P('out', 'out'), P('out', 'out', 'kick', 'st', { hop: 1 }), P('out', 'out'),
    P('hip', 'hip', 'st', 'lift'), P('hip', 'hip', 'st', 'kick', { hop: 1 }), P('hip', 'hip', 'lift', 'st'), P('hip', 'hip', 'kick', 'st', { hop: 1, ex: 'alegria' })] },
  { id: 'brazos', n: 'Brazos', p: [P('down', 'out'), P('out', 'out'), P('out', 'cross'), P('cross', 'cross'), P('cross', 'head'), P('head', 'head'), P('head', 'hip'), P('hip', 'hip'),
    P('hip', 'hip', 'st', 'tap', { lean: 1 }), P('hip', 'hip', 'tap', 'st', { lean: -1 }), P('hip', 'hip', 'st', 'tap', { lean: 1 }), P('up', 'up', 'out', 'out', { hop: 3, ex: 'alegria' }),
    P('out', 'down'), P('out', 'out'), P('cross', 'out'), P('cross', 'cross')] },
];

// trazo grueso: sella un cuadrado de w×w a lo largo de la polilínea
function stroke(pb, pts, w, c) { for (let i = 0; i + 1 < pts.length; i++) { let [x0, y0] = pts[i].map(Math.round); const [x1, y1] = pts[i + 1].map(Math.round), dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { pb.rect(x0, y0, w, w, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } } }
const armPts = (sx, sy, side, sh, k = 1) => { const [e, h] = ARM[sh] || ARM.down; return [[sx, sy], [sx + side * e[0] * k, sy + e[1] * k], [sx + side * h[0] * k, sy + h[1] * k]]; };

// cuerpo estándar (chibi) en una pose: piernas y tronco en pb; los brazos en «arms», que va delante de la cabeza para que
// los brazos levantados se vean. Devuelve la altura del cuello y el desplazamiento de la cadera
export function drawPose(pb, arms, x0, y0, col, p) {
  const S = col.shirt, Sd = shade(S, 0.72), Pn = col.pants, Pd = shade(Pn, 0.7), Kc = col.skin, Sh = col.shoes, hop = p.hop || 0, b = p.b || 0, ln = p.lean || 0, hipY = y0 - 5 + b - hop;
  for (const [side, sh, c] of [[-1, p.ll, Pn], [1, p.rl, Pd]]) { const [fx, fu, kx] = LEG[sh] || LEG.st, hx = side > 0 ? x0 + 1 : x0 - 3, fy = y0 - 2 - hop - fu, fxp = hx + side * fx;
    stroke(pb, [[hx, hipY], [hx + side * kx, (hipY + fy) / 2 - (fu > 1 ? 1 : 0)], [fxp, fy]], 2, c); pb.rect(fxp + (side > 0 ? 0 : -1) * (fx > 2 ? 1 : 0), fy + 1, 2, 1, Sh); }
  const ty = hipY - 7, tx = x0 - 4 + ln;
  pb.rect(tx, ty, 8, 7, S); pb.rect(tx + 6, ty + 1, 2, 6, Sd); pb.rect(tx, ty + 6, 8, 1, Sd); pb.rect(tx + 3, ty, 2, 1, Kc);
  for (const [side, sh] of [[-1, p.la], [1, p.ra]]) { const pts = armPts(side > 0 ? x0 + 4 + ln : x0 - 6 + ln, ty + 1, side, sh); stroke(arms, pts.slice(0, 2), 2, S); stroke(arms, pts.slice(1), 2, S); arms.rect(Math.round(pts[2][0]), Math.round(pts[2][1]), 2, 2, Kc); }
  return { ty, ln };
}
// silueta mínima (mundo Glitch): miembros de 1 píxel
export function drawFigurePose(pb, arms, x0, y0, c, p) {
  const hop = p.hop || 0, b = p.b || 0, ln = p.lean || 0, hipY = y0 - 6 + b - hop;
  for (const side of [-1, 1]) { const [fx, fu, kx] = LEG[side > 0 ? p.rl : p.ll] || LEG.st, hx = side > 0 ? x0 + 1 : x0 - 2, fy = y0 - 1 - hop - fu; stroke(pb, [[hx, hipY], [hx + side * kx, (hipY + fy) / 2], [hx + side * fx, fy]], 1, c); stroke(pb, [[hx + 1, hipY], [hx + 1 + side * kx, (hipY + fy) / 2], [hx + 1 + side * fx, fy]], 1, c); }
  const ty = hipY - 7, tx = x0 + ln;
  pb.rect(tx - 2, ty + 5, 5, 2, c); pb.rect(tx - 2, ty, 5, 6, c); pb.rect(tx - 4, ty, 9, 2, c); pb.rect(tx, ty - 1, 1, 1, c);
  for (const [side, sh] of [[-1, p.la], [1, p.ra]]) stroke(arms, armPts(tx + side * 4, ty + 1, side, sh, 0.85), 1, c);
  return { ty: ty - 3, ln };
}

// ---------- bocas ----------
export const EXPR = ['sorpresa', 'alegria', 'grito'];
// boca abierta sobre la cara (pb de la cabeza; mu, mv = centro de la boca en 0-1): «o» de sorpresa, sonrisa abierta con
// dientes o grito con la boca muy abierta
export function drawMouth(pb, mu, mv, ex) {
  const n = Math.min(pb.w, pb.h), cx = mu * pb.w - 0.5, cy = mv * pb.h - 0.5, D = rgb('#2a0610'), T = rgb('#d8506a'), W = rgb('#f4f0e8'), Lp = rgb('#a83048'), e = Math.max(0.6, n * 0.025);
  if (ex === 'sorpresa') { const rx = Math.max(1.1, n * 0.07), ry = Math.max(1.5, n * 0.095), yc = cy + ry * 0.3; pb.ellipse(cx, yc, rx + e, ry + e, Lp); pb.ellipse(cx, yc, rx, ry, D); }
  else if (ex === 'alegria') { const rx = Math.max(2.2, n * 0.15), ry = Math.max(1.6, n * 0.11); pb.ellipse(cx, cy, rx + e, ry + e, (x, y) => y >= cy - 0.5 ? Lp : 0);
    pb.ellipse(cx, cy, rx, ry, (x, y) => y < cy - 0.5 ? 0 : y > cy + ry * 0.5 ? T : D); pb.rect(Math.round(cx - rx + 1), Math.round(cy), Math.max(1, Math.round(2 * rx - 1)), Math.max(1, Math.round(n * 0.035)), W); }
  else if (ex === 'grito') { const rx = Math.max(1.6, n * 0.11), ry = Math.max(2.2, n * 0.17), yc = cy + ry * 0.35; pb.ellipse(cx, yc, rx + e, ry + e, Lp); pb.ellipse(cx, yc, rx, ry, (x, y) => y > yc + ry * 0.35 ? T : D);
    pb.rect(Math.round(cx - rx * 0.7), Math.round(yc - ry + 1), Math.max(1, Math.round(rx * 1.4)), Math.max(1, Math.round(n * 0.035)), W); }
}
