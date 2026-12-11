// MUNDOS: escenarios pixel por los que pasean tus invitados (su cara sobre un cuerpo estándar), sus perros y los
// objetos que añadas. Cada personaje tiene necesidades (diversión, compañía, energía, sed, hambre, curiosidad) y elige
// qué hacer puntuando lo que le ofrece cada objeto y cada persona (como los «objetos inteligentes» de Los Sims);
// camina con A* por la rejilla del suelo, se aparta de los demás y actúa con su animación. Los objetos que añades
// pesan más en sus decisiones y se ven más grandes. «Recreativa 90» se juega con mando, teclado o cruceta táctil.
// Cuando la música tiene bombo todos se ponen a bailar coreografías al pulso y ponen caras (dance.js).
import { PixBuf, rgb, unpack, pack, shade, bayer, rngf, text, textW, drawBody, drawFigure, facePix, makeFace, quantize, downsample, toPalette, scaleArt, pixelate, vnoise, ANIMS } from './pixel.js';
import { WORLDS, glowDot, hsh } from './worldgen.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { Groove, CHOREOS, drawPose, drawFigurePose, drawMouth } from './dance.js';
import { stylizePart } from './create.js';
import { hasStyle, rigOf, poseOf, drawRig, finish, styleHead, drawHat, makeToon, rigSize, frames as rigFrames, rate as rigRate } from './charstyle.js';

const FS_UP = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 res, tsize; uniform float sharp, scan, light, flash;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res; uv.y = 1.0 - uv.y;
  vec2 p = uv * tsize, i = floor(p), f = fract(p);
  // «sharp bilinear»: cada píxel de salida toma el centro de su píxel de arte; solo el que cae justo en la frontera
  // mezcla los dos vecinos (escala no entera). A escala entera es exactamente vecino más próximo
  vec2 s = max(vec2(1.0), res / tsize), rr = 0.5 - 0.5 / s, cd = f - 0.5;
  vec2 ff = mix(f, (cd - clamp(cd, -rr, rr)) * s + 0.5, sharp);
  vec3 c = texture(T, (i + ff) / tsize).rgb * light;
  if (scan > 0.0) c *= 1.0 - scan * 0.4 * (0.5 + 0.5 * cos(f.y * 6.2832));
  o = vec4(mix(c, vec3(1.0), flash), 1.0);
}`;
// acciones: animación, duración (s), lo que satisfacen y el icono del bocadillo
const VERBS = {
  sentarse: { anim: 'sit', dur: [5, 11], need: { energia: 0.7, social: 0.1 }, icon: 'zz' }, beber: { anim: 'drink', dur: [3, 6], need: { sed: 0.8, fun: 0.15 }, icon: 'cup' },
  comer: { anim: 'drink', dur: [3, 6], need: { hambre: 0.8 }, icon: 'food' }, bailar: { anim: 'dance', dur: [5, 10], need: { fun: 0.7, social: 0.2 }, icon: 'note', shared: 1 },
  tocar: { anim: 'dance', dur: [4, 8], need: { fun: 0.6 }, icon: 'note' }, oler: { anim: 'idle', dur: [2, 4], need: { curiosidad: 0.5 }, icon: 'flower', fx: 'sparkle' },
  mirar: { anim: 'idle', dur: [3, 6], need: { curiosidad: 0.6 }, icon: '!' }, admirar: { anim: 'wave', dur: [2, 4], need: { curiosidad: 0.5 }, icon: '!' },
  leer: { anim: 'idle', dur: [4, 8], need: { curiosidad: 0.6 }, icon: '…' }, calentarse: { anim: 'idle', dur: [4, 8], need: { energia: 0.4, social: 0.2 }, icon: 'fire', shared: 1 },
  chapotear: { anim: 'jump', dur: [2, 4], need: { fun: 0.6 }, fx: 'splash', shared: 1 }, acariciar: { anim: 'cheer', dur: [2, 4], need: { social: 0.5, fun: 0.2 }, icon: 'heart', any: 1 },
  abrazar: { anim: 'carry', dur: [2, 4], need: { social: 0.5 }, icon: 'heart' }, posar: { anim: 'cheer', dur: [2, 3], need: { fun: 0.5 }, fx: 'flash' },
  pinchar: { anim: 'dance', dur: [8, 14], need: { fun: 0.9 }, icon: 'note' }, montar: { anim: 'sit', dur: [4, 7], need: { fun: 0.7 }, special: 'ride' },
  llevar: { anim: 'carry', dur: [1, 1], need: { fun: 0.4, curiosidad: 0.4 }, special: 'carry' }, chutar: { anim: 'punch', dur: [0.6, 0.6], need: { fun: 0.7 }, special: 'kick', any: 1 },
  teletransporte: { anim: 'cheer', dur: [1, 1], need: { curiosidad: 0.7, fun: 0.3 }, special: 'teleport' }, abrir: { anim: 'punch', dur: [1, 1], need: { curiosidad: 0.6 }, special: 'open' },
  golpear: { anim: 'punch', dur: [1, 1], need: { fun: 0.3 }, special: 'smash' },
  // perros
  olfatear: { anim: 'idle', dur: [2, 4], need: { curiosidad: 0.7 }, icon: '?', dog: 1 }, tumbarse: { anim: 'sit', dur: [5, 10], need: { energia: 0.7 }, icon: 'zz', dog: 1 },
};
// qué se puede hacer con los objetos que añades, según su tipo
export const OBJ_CATS = [['sorpresa', 'Sorpresa', ['mirar', 'llevar', 'bailar']], ['bebida', 'Bebida', ['beber', 'llevar']], ['comida', 'Comida', ['comer', 'llevar']],
  ['asiento', 'Asiento', ['sentarse']], ['pelota', 'Pelota', ['chutar']], ['musica', 'Música', ['tocar', 'bailar']], ['planta', 'Planta', ['oler', 'mirar']],
  ['pantalla', 'Pantalla', ['mirar', 'posar']], ['vehiculo', 'Vehículo', ['montar']], ['peluche', 'Peluche', ['abrazar', 'llevar']], ['libro', 'Libro', ['leer', 'llevar']]];
const CAT_VERBS = Object.fromEntries(OBJ_CATS.map(c => [c[0], c[2]]));
const NEEDS = ['fun', 'social', 'energia', 'sed', 'hambre', 'curiosidad'];
// iconos de 7×7 para los bocadillos
const ICONS = { heart: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000', '0000000'], note: ['0001110', '0001010', '0001000', '0001000', '0111000', '1111000', '0110000'],
  cup: ['0000000', '1111110', '1111101', '1111101', '1111110', '0111100', '0000000'], food: ['0011100', '0111110', '1101011', '1111111', '0111110', '0011100', '0000000'],
  '!': ['0011000', '0011000', '0011000', '0011000', '0000000', '0011000', '0000000'], '?': ['0111100', '1000010', '0000100', '0001000', '0000000', '0001000', '0000000'],
  fire: ['0001000', '0011000', '0111100', '0111110', '1111110', '0111100', '0000000'], flower: ['0101000', '1111100', '0111000', '0010000', '0011100', '0010000', '0000000'],
  zz: ['1111000', '0010000', '0100000', '1111111', '0000010', '0000100', '0001111'], '…': ['0000000', '0000000', '0000000', '0000000', '0000000', '1010100', '0000000'],
  star: ['0001000', '0001000', '1111111', '0111110', '0110110', '1000001', '0000000'], coin: ['0011100', '0111110', '1101011', '1101011', '1101011', '0111110', '0011100'] };
const ICOL = { heart: '#ff4f7a', note: '#3a2a8a', cup: '#ffb020', food: '#e07020', '!': '#e02020', '?': '#2050e0', fire: '#ff7a1a', flower: '#d040c0', zz: '#5060a0', '…': '#303030', star: '#ffc020', coin: '#ffc020' };
const DIRS8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

export class World {
  constructor(gl, R) {
    this.gl = gl; this.R = R; this.p = compile(gl, FULLSCREEN_VS, FS_UP); this.vao = gl.createVertexArray();
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.cv = document.createElement('canvas'); this.ctx = this.cv.getContext('2d');
    this.items = []; this.itemsKey = ''; this.chars = []; this.props = []; this.parts = []; this.t = 0; this.lt = 0; this.key = '';
    this.sel = null; this.selT = 0; this.flashT = 0; this.input = null; this.hud = { score: 0, coins: 0, msg: '', msgT: 0, hearts: 3 }; this.uid = 1; this.drag = null;
    this.k = 1; this.q = 1; this.tc = new Map(); this.fxc = new Map(); this.groove = new Groove(); this.mob = null; this.bar = 0;
  }
  setItems(items) { this.items = items || []; this.itemsKey = ''; }
  // ---------- construcción del mundo y de sus habitantes ----------
  ensure(P, W, H) {
    // salida siempre pensada para 1080 líneas; wGrid = tamaño del píxel en esa salida (1…6 px). El lienzo tiene 1080/wGrid
    // líneas y todo (fondos, sprites, fotos, textos) se dibuja en esa rejilla: la estética pixel es uniforme a cualquier tamaño
    const gp = Math.max(1, Math.min(6, Math.round(P.wGrid ?? 3))), short = Math.round(1080 / gp), u = short / 180, aW = W >= H ? Math.round(short * W / H) : short, aH = W >= H ? short : Math.round(short * H / W);
    const id = WORLDS[P.wWorld] ? P.wWorld : 'bosque', cr = WORLDS[id].create, scene = cr ? this.items.find(i => i.type === 'scene') : null;
    // estilo de los personajes (global del preset o propio de cada invitado) y, en Create, la foto, el estilo y el suelo
    const cst = (P.wCStyle || '') + '|' + this.items.filter(i => i.type === 'char').map(i => i.cstyle ?? '*').join(',');
    const key = id + ':' + aW + 'x' + aH + ':' + (P.wSeed || 1) + ':' + (P.wCharScale ?? 1).toFixed(2) + ':' + Math.round(P.wLocals ?? 2) + ':' + cst + (cr ? ':' + (scene ? scene.id : 'demo') + ':' + (P.wPix || '8bit') + ':' + (P.wFloor ?? 0.72).toFixed(2) : '');
    const ik = this.items.map(i => i.id + (i.cat || '') + (i.sub || '') + (i.type === 'part' ? i.slot + (i.size || 1) : '')).join(',');
    if (key === this.key && ik === this.itemsKey) return;
    const rebuild = key !== this.key; this.key = key; this.itemsKey = ik;
    if (rebuild) {
      // si solo cambia la rejilla (mismo mundo y semilla), cada personaje y objeto vuelve a su sitio
      const same = this.id === id && this.seed === (P.wSeed || 1); this.seed = P.wSeed || 1;
      this.keep = same ? new Map([...this.chars.map(c => [c.item.id, { x: c.x, y: c.y, dir: c.dir, needs: c.needs }]), ...this.props.filter(p => p.user).map(p => [p.item.id, { x: p.x, y: p.y }])]) : null;
      this.id = id; this.def = WORLDS[id]; this.aW = aW; this.aH = aH; this.cv.width = aW; this.cv.height = aH; this.k = u; this.q = Math.max(1, Math.round(u)); this.tc.clear(); this.fxc.clear();
      const g = this.def.build(aW, aH, P.wSeed || 1, u, { P, items: this.items }); this.g = g; this.nav = g.nav; this.layers = {};
      for (const k of ['sky', 'mid', 'fg', 'back', 'base']) if (g[k]) this.layers[k] = g[k].canvas();
      this.landCv = null; this.landSrc = null;
      this.props = g.props.map(p => this.placeProp({ ...p, user: false }));
      this.chars = []; this.parts = []; this.sel = null; this.hud.score = 0; this.hud.coins = 0;
      const nl = Math.round(P.wLocals ?? 2); for (let k = 0; k < nl; k++) this.addChar({ id: 'local' + k, sub: 'person', local: true, seed: (P.wSeed || 1) * 31 + k * 7 }, P);
      if (this.def.arcade) this.say('¡UNA SALA OCULTA!', 4);
    }
    // personajes y objetos del usuario (se conservan los que ya estaban)
    const want = new Set(this.items.map(i => i.id));
    this.chars = this.chars.filter(c => c.local || want.has(c.item.id)); this.props = this.props.filter(p => !p.user || want.has(p.item.id));
    for (const it of this.items) {
      if (it.type === 'char' && !this.chars.some(c => c.item.id === it.id)) this.addChar(it, P);
      else if (it.type === 'part' && this.def.create) { const sig = it.slot + (it.size || 1), ex = this.props.find(p => p.user && p.item.id === it.id); if (ex && ex.sig === sig) continue; if (ex) this.props = this.props.filter(p => p !== ex); this.addPart(it, P).sig = sig; }
      else if (it.type === 'obj') { const ex = this.props.find(p => p.user && p.item.id === it.id); if (ex) { ex.verbs = CAT_VERBS[it.cat] || CAT_VERBS.sorpresa; ex.cat = it.cat; } else this.addObj(it, P); }
    }
    const land = this.def.create ? null : this.items.find(i => i.type === 'land'); this.landSrc = land || null; this.landCv = null;
    this.rebuildNav();
    if (this.keep) { const N = this.nav; for (const e of [...this.chars, ...this.props.filter(p => p.user)]) { const o = this.keep.get(e.item?.id); if (!o) continue;
        e.x = Math.max(0.5, Math.min(N.gw - 0.5, o.x)); e.y = Math.max(0.5, Math.min(N.gh - 0.5, o.y)); if (o.dir) e.dir = o.dir; if (o.needs) e.needs = o.needs; }
      this.keep = null; this.rebuildNav(); }
  }
  cellsOf(p) { const N = this.nav; if (N.kind === 'iso') return [[Math.floor(p.x), Math.floor(p.y)]];
    const half = Math.max(1, Math.round(p.s.w / N.cw / 2)), out = []; for (let i = -half; i < half; i++) out.push([Math.floor(p.x) + i, Math.floor(p.y)]); return out; }
  rebuildNav() { const N = this.nav; if (!this.walk0) this.walk0 = new Uint8Array(N.walk); if (this.walk0.length !== N.walk.length || this.walkKey !== this.key) { this.walk0 = new Uint8Array(N.walk); this.walkKey = this.key; }
    N.walk.set(this.walk0); for (const p of this.props) if (!p.flat && !p.invisible && !p.carriedBy && !p.broken && !p.ball) for (const [x, y] of this.cellsOf(p)) if (x >= 0 && y >= 0 && x < N.gw && y < N.gh) N.walk[y * N.gw + x] = 0; }
  placeProp(p) { const N = this.nav; if (N.kind === 'scene') { p.x = Math.max(1, Math.min(N.gw - 2, p.x * N.gw)); p.y = Math.max(0.5, Math.min(N.gh - 0.5, p.y * N.gh)); }
    p.id = this.uid++; p.busy = 0; p.born = this.t; return p; }
  // colores del cuerpo con el tinte del mundo (para que los personajes se integren en la luz de cada escenario)
  tintC(c) { const t = this.def.tint || [1, 1, 1], A = unpack(c); return pack(A[0] * t[0], A[1] * t[1], A[2] * t[2]); }
  headFor(it, hs, seed, k = 1) {
    let pb; if (it.head) pb = facePix(it.head, Math.round(hs * k), k > 1 ? 14 : 10);
    else if (this.def.figure === 'silhouette') { const b = new PixBuf(hs, hs), W = rgb('#ffffff'); b.ellipse(hs / 2 - 0.5, hs / 2, hs * 0.42, hs * 0.5, W);   // extras: cabeza blanca lisa como en el vídeo
      if (seed % 3 === 0) { b.rect(0, 0, hs, Math.ceil(hs * 0.3), [rgb('#3ff0ff'), rgb('#ff2bd6'), rgb('#3cff4a')][seed % 3]); b.rect(hs >> 1, Math.ceil(hs * 0.3) - 1, hs - (hs >> 1), 1, rgb('#3ff0ff')); }
      pb = scaleArt(b, k); return pb; }
    else pb = scaleArt(makeFace(seed, hs), k);
    if (this.def.faceStyle === 'cga') toPalette(pb, this.def.land, 1);
    for (let i = 0; i < pb.d.length; i++) if (pb.d[i] >>> 24) pb.d[i] = this.tintC(pb.d[i]);
    return pb;
  }
  addChar(it, P) {
    const sc = P.wCharScale ?? 1, r = rngf(it.seed || Math.random() * 1e9), N = this.nav, dog = it.sub === 'dog';
    const c = { id: this.uid++, item: it, local: !!it.local, user: !it.local, kind: dog ? 'dog' : 'person', name: it.name || (dog ? 'Perro' : 'Invitado'), frames: {}, dir: r() < 0.5 ? 1 : -1,
      z: 0, vz: 0, path: null, act: null, think: r() * 2, bubble: null, carry: null, spd: (dog ? 2.3 : 1.35) * (0.85 + r() * 0.3), hp: 3, vx: 0, vy: 0,
      needs: Object.fromEntries(NEEDS.map(n => [n, 0.3 + r() * 0.6])), pers: Object.fromEntries(NEEDS.map(n => [n, 0.6 + r() * 0.8])), born: this.t };
    const spot = this.randomWalk(r); c.x = spot[0]; c.y = spot[1];
    const k = this.k, q = this.q;
    if (dog) { const h = Math.round(20 * sc * k); let pb = it.sprite ? pixelate(it.sprite, Math.max(6, Math.round(h * it.sprite.width / it.sprite.height)), h, 1, k > 1 ? 16 : 12) : scaleArt(makeFace(it.seed || 3, Math.round(20 * sc)), k);
      for (let i = 0; i < pb.d.length; i++) if (pb.d[i] >>> 24) pb.d[i] = this.tintC(pb.d[i]); c.sprite = pb; c.dogRig = dogRig(pb, q); c.fwA = pb.w + 8 * q; c.fhA = pb.h + 6 * q; c.fh = Math.round(pb.h / k) + 6; }
    // cabeza algo mayor que el estándar chibi: se reconoce mejor la cara. En la silueta 8 bits el cuerpo es mínimo y la
    // cara se lleva los píxeles (12 de diseño); los extras sin foto llevan una cabecita blanca como en el vídeo
    else if (this.def.figure === 'silhouette') { const hs = it.head ? Math.max(9, Math.round(14 * sc)) : Math.max(4, Math.round(5 * sc)); c.hs = hs; c.fig = 1;
      c.head = this.headFor(it, hs, it.seed || 5, k); c.headLo = k > 1.0001 ? this.headFor(it, hs, it.seed || 5, 1) : c.head; c.fw = Math.max(hs + 2, 16) + 2; c.fh = hs + 18; }
    else if (hasStyle(it.cstyle ?? P.wCStyle)) { const cs = it.cstyle ?? P.wCStyle, Rg = rigOf(cs, sc), hs = Rg.head, sd = it.seed || 5; c.cs = cs; c.R = Rg; c.hs = hs; c.ip = (sd >>> 3) % 5;
      const mk = kk => { let pb = it.head ? facePix(it.head, Math.round(hs * kk), cs === 'toon' ? 7 : kk > 1 ? 14 : 10) : scaleArt(cs === 'toon' ? makeToon(sd, hs) : makeFace(sd, hs), kk); styleHead(pb, cs);
        for (let i = 0; i < pb.d.length; i++) if (pb.d[i] >>> 24) pb.d[i] = this.tintC(pb.d[i]); return pb; };
      c.head = mk(k); c.headLo = k > 1.0001 ? mk(1) : c.head; const z = rigSize(Rg); c.fw = z.w; c.fh = z.h; c.up = z.up;
      const pal = ['#d0453a', '#3a7bd5', '#f2b33d', '#3fae6a', '#8e5ad6', '#e06aa8', '#e8e8e8', '#2a2a2a', '#f07a2a'], col = it.colors || { shirt: pal[(r() * pal.length) | 0], pants: ['#2b3a67', '#3a3a3a', '#5a4a3a', '#1f4d7a'][(r() * 4) | 0], skin: '#e0a77e', hair: ['#2a1a12', '#5a3418', '#c89a4a', '#8a1f1f'][(r() * 4) | 0] };
      c.cols = { shirt: this.tintC(rgb(col.shirt)), pants: this.tintC(rgb(col.pants)), skin: this.tintC(rgb(col.skin || '#e0a77e')), shoes: this.tintC(rgb('#1a1418')), hair: this.tintC(rgb(col.hair || '#2a1a12')) };
      if (cs === 'concierto' && r() < 0.35) c.jacket = this.tintC(rgb(['#1a1a22', '#5a3a22', '#2a3a5a'][(r() * 3) | 0]));
      if (cs === 'brisa' && r() < Rg.dress) c.dress = 1;
      if (cs === 'mini' && !it.head) c.hat = 1; }
    else { const hs = Math.max(10, Math.round(22 * sc)); c.head = this.headFor(it, hs, it.seed || 5, k); c.headLo = k > 1.0001 ? this.headFor(it, hs, it.seed || 5, 1) : c.head; c.hs = hs;
      const pal = ['#d0453a', '#3a7bd5', '#f2b33d', '#3fae6a', '#8e5ad6', '#e06aa8', '#e8e8e8', '#2a2a2a', '#f07a2a'];
      const col = it.colors || { shirt: pal[(r() * pal.length) | 0], pants: ['#2b3a67', '#3a3a3a', '#5a4a3a', '#1f4d7a'][(r() * 4) | 0], skin: '#e0a77e' };
      c.cols = { shirt: this.tintC(rgb(col.shirt)), pants: this.tintC(rgb(col.pants)), skin: this.tintC(rgb(col.skin || '#e0a77e')), shoes: this.tintC(rgb('#1a1418')) };
      c.fw = Math.max(hs, 16) + 4; c.fh = hs + 16; }
    this.chars.push(c); return c;
  }
  addObj(it, P) { const sc = (P.wObjScale ?? 1) * (P.wCharScale ?? 1), u = this.k, m = Math.round(26 * sc * u), s = it.sprite, k = m / Math.max(s.width, s.height), ot = lineW(this.q);
    const pb = pixelate(s, Math.max(4, Math.round(s.width * k)), Math.max(4, Math.round(s.height * k)), 1, u > 1 ? 16 : 14);
    for (let i = 0; i < pb.d.length; i++) if (pb.d[i] >>> 24) pb.d[i] = this.tintC(pb.d[i]);
    const big = new PixBuf(pb.w + 2 * ot, pb.h + 2 * ot); big.blit(pb, ot, ot); for (let i = 0; i < ot; i++) big.outline(rgb('#0a0a10'));
    const r = rngf(it.seed || Math.random() * 1e9), spot = this.randomWalk(r, true);
    const p = { name: it.name || 'Objeto', verbs: CAT_VERBS[it.cat] || CAT_VERBS.sorpresa, cat: it.cat || 'sorpresa', s: { pb: big, w: big.w, h: big.h, ax: big.w >> 1, ay: big.h - 1 }, slots: 3, weight: 1, user: true, item: it,
      x: spot[0], y: spot[1], id: this.uid++, busy: 0, born: this.t, ball: it.cat === 'pelota', vx: 0, vy: 0, z: 0, vz: 0, flat: it.cat === 'pelota' };
    p.s.cv = big.canvas(); this.props.push(p); return p; }
  // pieza de Create (techo, pared, suelo/mesa): recortada, pintada con la paleta de la escena y con su sitio guardado.
  // Techo y pared van pegadas al decorado (por detrás de todos); las de suelo son obstáculos con profundidad
  addPart(it, P) { const s0 = it.sprite, sz = it.size || 1, aW = this.aW, aH = this.aH, slot = it.slot || 'suelo', top = this.nav.top;
    let h = Math.round(aH * (slot === 'techo' ? 0.26 : slot === 'pared' ? 0.3 : 0.24) * sz), w = Math.round(h * s0.width / s0.height); const mw = Math.round(aW * (slot === 'techo' ? 0.9 : 0.6)); if (w > mw) { h = Math.round(h * mw / w); w = mw; }
    const pb = stylizePart(s0, Math.max(4, w), Math.max(4, h), this.g.crStyle, this.g.crPal), cv = pb.canvas(), s = { pb, cv, w: pb.w, h: pb.h, ax: pb.w >> 1, ay: pb.h - 1 };
    const p = { name: it.name || 'Pieza', verbs: slot === 'suelo' ? ['mirar', 'bailar'] : [], cat: 'pieza', s, slots: 3, weight: 1.2, user: true, item: it, id: this.uid++, busy: 0, born: this.t, z: 0, part: slot };
    if (slot !== 'suelo') { p.free = 1; p.flat = 1; p.invisible = false; const ps = it.pos || (slot === 'techo' ? [0.5, (pb.h + 1) / aH] : [0.5 + (Math.random() - 0.5) * 0.5, top / aH]); p.fx = ps[0]; p.fy = ps[1]; p.x = 0; p.y = -1; }
    else { const N = this.nav, ps = it.pos; if (ps) { p.x = Math.max(1, Math.min(N.gw - 2, ps[0] * N.gw)); p.y = Math.max(0.5, Math.min(N.gh - 0.5, ps[1] * N.gh)); } else { const sp = this.randomWalk(Math.random, true); p.x = sp[0]; p.y = sp[1]; } }
    this.props.push(p); return p; }
  // posición en pantalla de lo que tiene pies (las piezas de pared y techo van donde se dejaron)
  at(p) { return p.free ? [p.fx * this.aW, p.fy * this.aH] : this.S(p.x, p.y, p.z || 0); }
  randomWalk(r = Math.random, avoidEdge) { const N = this.nav; for (let k = 0; k < 400; k++) { const x = Math.floor(r() * N.gw), y = Math.floor(r() * N.gh);
      if (N.walk[y * N.gw + x] && (!avoidEdge || (x > 1 && y > 0 && x < N.gw - 2 && y < N.gh - 1))) return [x + 0.5, y + 0.5]; } return [N.gw / 2, N.gh / 2]; }
  // ---------- fotogramas de cada personaje (se dibujan una vez y se reutilizan) ----------
  // cabeza con la boca de un gesto (sorpresa, alegría, grito); la posición de la boca sale de la foto (detectada al
  // añadir el personaje) o, en las caras de serie, de su dibujo
  exHead(c, ex) {
    if (!ex || !c.head) return [c.headLo, c.head]; const it = c.item, mo = it.mouth || null;
    if (c.exMo !== mo) { c.exH = {}; c.exMo = mo; c.frames = {}; } let h = c.exH[ex]; if (h) return h;
    const [mu, mv] = mo || (it.head ? [0.5, 0.75] : c.fig ? [0.5, 0.68] : [0.5, 0.5 + 4.5 / c.hs]);
    const cp = pb => { const o = new PixBuf(pb.w, pb.h); o.d.set(pb.d); drawMouth(o, mu, mv, ex); return o; };
    const lo = cp(c.headLo); return (c.exH[ex] = [lo, c.head === c.headLo ? lo : cp(c.head)]);
  }
  frame(c, anim, f, ex) {
    const key = anim + f + (ex || ''); if (c.frames[key]) return c.frames[key];
    let pb;
    const k = this.k, q = this.q;
    if (c.kind === 'dog') { // perro a cuatro patas: cada pata se balancea desde la cadera (trote: las diagonales a la vez), el cuerpo
      // sube y baja, la cabeza cabecea y la cola se mueve; sentado, las patas se recogen
      const s = c.sprite, R = c.dogRig || (c.dogRig = dogRig(s, q)), lb = R.lb, sit = anim === 'sit', walk = anim === 'walk';
      pb = new PixBuf(c.fwA, c.fhA); const th = f / 8 * Math.PI * 2, ox = 4 * q;
      const bob = (anim === 'jump' ? -3 : walk ? -Math.round(Math.abs(Math.cos(th))) : 0) * q, wag = (walk ? Math.round(Math.sin(th * 2)) : (f & 1 ? 1 : -1)) * q;
      for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const cc = s.d[j * s.w + i]; if (!(cc >>> 24)) continue; const r = R.reg[j * s.w + i];
        let x = i + ox, y = j + 4 * q + bob;
        if (r >= 3 && walk) { const g = R.legs[r - 3], sw = Math.sin(th + g.ph), t = (j - g.hip + 1) / Math.max(1, s.h - g.hip);
          x += Math.round(R.A * sw * t) * q * (R.headRight ? 1 : -1); if (sw > 0.35 && j >= s.h - R.foot) y -= q; }   // la pata que va hacia delante se levanta
        else if (r === 1) { const pr = R.headRight ? (i - (R.x1 - R.hw)) / R.hw : (R.x0 + R.hw - i) / R.hw;   // la cabeza cabecea más cuanto más lejos del cuello
          if (walk) y += Math.round(Math.max(0, Math.sin(th * 2)) * pr * 1.6) * q; else if (anim === 'idle') y += (f & 2) ? Math.round(pr) * q : 0; }
        else if (r === 2) { const pr = R.headRight ? (R.x0 + R.tw - i) / R.tw : (i - (R.x1 - R.tw)) / R.tw; y += Math.round(wag / q * pr) * q; }   // la cola, más en la punta
        if (sit && j >= lb) { if ((j - lb) % 2) continue; y = lb + 4 * q + bob + Math.floor((j - lb) / 2); }
        pb.px(x, y, cc); }
      for (let i = 0; i < lineW(q); i++) pb.outline(rgb('#0a0a10')); }
    else if (c.cs) { // estilos de Create: mismo esqueleto con las medidas, el sombreado y el movimiento de cada estilo
      const Rg = c.R, pose = anim === 'dance' ? ((CHOREOS[Math.floor(f / 100)] || CHOREOS[0]).p[f % 100] || CHOREOS[0].p[0]) : poseOf(Rg, anim, f, c), [hLo, hHi] = this.exHead(c, ex);
      const pz = Rg.hop && anim === 'dance' ? { ...pose, hop: (f & 1) } : Rg.squash && anim === 'dance' ? { ...pose, b: f & 1 } : pose;
      pb = new PixBuf(c.fw, c.fh); const arms = new PixBuf(c.fw, c.fh), o = drawRig(pb, arms, c.fw >> 1, c.fh - 2, Rg, c.cols, pz, c, anim === 'dance' ? f % 100 : f);
      pb.blit(hLo, o.hx, o.hy); if (c.hat) drawHat(pb, o.hx, o.hy, c.hs, c.item.seed || 5); pb.blit(arms, 0, 0); finish(pb, Rg);
      if (k > 1.0001) { pb = scaleArt(pb, k); const hb = new PixBuf(hHi.w, hHi.h); hb.d.set(hHi.d); if (Rg.duo) finish(hb, { duo: Rg.duo }); pb.blit(hb, Math.round(o.hx * k), Math.round(o.hy * k));
        const a2 = scaleArt(arms, k); finish(a2, { rim: Rg.rim, duo: Rg.duo }); pb.blit(a2, 0, 0); } }
    else if (anim === 'dance') { // pose de la coreografía: piernas y tronco, la cabeza y, delante, los brazos
      const pose = (CHOREOS[Math.floor(f / 100)] || CHOREOS[0]).p[f % 100] || CHOREOS[0].p[0], W = Math.max(c.fw, 30), Hh = c.fh + 5, cx = W >> 1, fy = Hh - 2, [hLo, hHi] = this.exHead(c, ex);
      pb = new PixBuf(W, Hh); const arms = new PixBuf(W, Hh), o = c.fig ? drawFigurePose(pb, arms, cx, fy, rgb('#ffffff'), pose) : drawPose(pb, arms, cx, fy, c.cols, pose);
      const hx = cx - (c.hs >> 1) + o.ln, hy = o.ty - c.hs + 2; pb.blit(hLo, hx, hy); pb.outline(rgb('#0a0a10')); arms.outline(rgb('#0a0a10'));
      if (k > 1.0001) { pb = scaleArt(pb, k); pb.blit(hHi, Math.round(hx * k), Math.round(hy * k)); pb.blit(scaleArt(arms, k), 0, 0); } else pb.blit(arms, 0, 0); }
    else { // cuerpo en su resolución de diseño, ampliado con EPX; encima, la cara de la foto en alta
      const [hLo, hHi] = this.exHead(c, ex);
      pb = new PixBuf(c.fw, c.fh); const cx = c.fw >> 1, fy = c.fh - 2; const ty = c.fig ? drawFigure(pb, cx, fy, rgb('#ffffff'), anim, f) : drawBody(pb, cx, fy - (anim === 'jump' ? 2 : 0), c.cols, anim, f);
      const hx = cx - (c.hs >> 1), hy = ty - c.hs + 2; pb.blit(hLo, hx, hy); pb.outline(rgb('#0a0a10'));
      if (k > 1.0001) { pb = scaleArt(pb, k); pb.blit(hHi, Math.round(hx * k), Math.round(hy * k)); } }
    // caché acotada: las coreografías y los gestos dan muchas combinaciones
    const ks = Object.keys(c.frames), lim = Math.max(48, Math.round(220 / (k * k))); if (ks.length > lim) for (const kk of ks.slice(0, ks.length >> 2)) delete c.frames[kk];
    return (c.frames[key] = pb.canvas());
  }
  // ---------- A* en la rejilla (8 vecinos, sin cortar esquinas) ----------
  path(sx, sy, tx, ty) {
    const N = this.nav, W = N.gw, H = N.gh, ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && N.walk[y * W + x];
    sx = Math.max(0, Math.min(W - 1, sx | 0)); sy = Math.max(0, Math.min(H - 1, sy | 0)); [tx, ty] = this.nearestWalk(tx | 0, ty | 0);
    if (sx === tx && sy === ty) return [[tx + 0.5, ty + 0.5]];
    const g = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), closed = new Uint8Array(W * H), open = [[0, sy * W + sx]]; g[sy * W + sx] = 0;
    const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    let it = 0; while (open.length && it++ < 6000) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, cur] = open.splice(bi, 1)[0];
      if (closed[cur]) continue; closed[cur] = 1; const cx = cur % W, cy = (cur / W) | 0; if (cx === tx && cy === ty) break;
      for (const [dx, dy] of DIRS8) { const nx = cx + dx, ny = cy + dy; if (!ok(nx, ny) || (dx && dy && (!ok(cx + dx, cy) || !ok(cx, cy + dy)))) continue;
        const ni = ny * W + nx, ng = g[cur] + (dx && dy ? 1.414 : 1); if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; open.push([ng + h(nx, ny), ni]); } } }
    const end = ty * W + tx; if (from[end] < 0) return null;
    const out = []; for (let c = end; c !== sy * W + sx && c >= 0; c = from[c]) out.push([c % W + 0.5, ((c / W) | 0) + 0.5]); return out.reverse();
  }
  nearestWalk(x, y) { const N = this.nav; for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const xx = x + i, yy = y + j;
      if (xx >= 0 && yy >= 0 && xx < N.gw && yy < N.gh && N.walk[yy * N.gw + xx]) return [xx, yy]; } return [Math.max(0, Math.min(N.gw - 1, x)), Math.max(0, Math.min(N.gh - 1, y))]; }
  // punto desde el que se usa un objeto (al lado, por la izquierda o la derecha según la plaza)
  spotFor(p, slot) { const N = this.nav; if (p.invisible || p.flat) { const a = slot * 2.4; return [p.x + Math.cos(a) * (N.kind === 'iso' ? 0.8 : 2.5) * (1 + (slot >> 2)), p.y + Math.sin(a) * 0.7]; }
    const half = N.kind === 'iso' ? 1 : Math.max(1.5, p.s.w / N.cw / 2 + 0.8), side = slot % 2 ? 1 : -1; return [p.x + side * half, p.y + (N.kind === 'iso' ? side * 0.3 : 0.6 + (slot >> 1))]; }
  S(x, y, z = 0) { return this.nav.toS(x, y, z * this.k); }
  dist(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) * (this.nav.kind === 'iso' ? 1 : 2)) / (this.nav.kind === 'iso' ? 1 : this.nav.unit); }
  go(c, x, y, then) { const p = this.path(Math.floor(c.x), Math.floor(c.y), Math.floor(x), Math.floor(y)); if (!p) { c.path = null; c.goal = null; return false; } c.path = p; c.goal = then; return true; }

  // ---------- decisiones (puntuación de cada opción según las necesidades) ----------
  decide(c, P) {
    const pull = P.wObjPull ?? 1.5, soc = P.wSocial ?? 0.5, opts = [], dog = c.kind === 'dog';
    for (const p of this.props) { if (p.broken || p.carriedBy) continue; const d = this.dist(c, p), nov = this.t - p.born < 25 ? 2.2 : 1;
      for (const v of p.verbs) { const V = VERBS[v]; if (!V || (dog && !V.dog && !V.any && v !== 'olfatear') || (!dog && V.dog)) continue; if (p.busy >= (p.slots || 1) && !V.shared) continue;
        let s = 0; for (const n in V.need) s += (1.1 - c.needs[n]) * V.need[n] * c.pers[n]; s *= (p.user ? 2 * pull : 1) * (p.weight || 1) * nov / (1 + d / 9);
        opts.push([s, { p, v }]); }
      if (dog && (p.user || Math.random() < 0.3)) opts.push([(1.1 - c.needs.curiosidad) * 0.6 * (p.user ? 2 * pull : 1) / (1 + d / 9), { p, v: 'olfatear' }]); }
    for (const b of this.chars) { if (b === c || b.act?.locked) continue; const d = this.dist(c, b);
      if (!dog && b.kind === 'person') opts.push([(1.1 - c.needs.social) * soc * 1.1 / (1 + d / 10), { b, v: ['saludar', 'chocar', 'charlar', 'bailarJuntos'][(Math.random() * 4) | 0] }]);
      if (!dog && b.kind === 'dog') opts.push([(1.1 - c.needs.social) * 0.7 / (1 + d / 10), { b, v: 'acariciarPerro' }]);
      if (dog && b.kind === 'person') opts.push([(1.1 - c.needs.social) * 0.8 / (1 + d / 10), { b, v: 'seguir' }]);
      if (dog && b.kind === 'dog') opts.push([(1.1 - c.needs.fun) * 0.7 / (1 + d / 10), { b, v: 'jugar' }]); }
    if (dog) opts.push([(1.1 - c.needs.energia) * 0.5, { v: 'tumbarse' }]);
    opts.push([0.12 + (P.wActivity != null ? (1 - P.wActivity) * 0.3 : 0.1), { v: 'pasear' }]);
    opts.sort((a, b) => b[0] - a[0]); const top = opts.slice(0, 3), tot = top.reduce((s, o) => s + Math.max(0.001, o[0]), 0); let k = Math.random() * tot, ch = top[0][1];
    for (const o of top) { k -= Math.max(0.001, o[0]); if (k <= 0) { ch = o[1]; break; } }
    this.plan(c, ch);
  }
  plan(c, o) {
    if (o.v === 'pasear') { const s = this.randomWalk(); this.go(c, s[0], s[1], null); return; }
    if (o.v === 'tumbarse') { this.start(c, 'tumbarse', null); return; }
    if (o.b) { const b = o.b; if (o.v === 'seguir') { c.follow = b; c.followT = 6 + Math.random() * 6; return; }
      const side = c.x < b.x ? -1 : 1; this.go(c, b.x + side * (this.nav.kind === 'iso' ? 0.9 : 3), b.y, () => this.social(c, b, o.v)); return; }
    const p = o.p; if (p.ball && c.kind === 'dog') { c.chase = p; return; }
    const slot = p.busy % Math.max(1, p.slots || 1), s = this.spotFor(p, slot); p.busy++; c.claim = p;
    this.go(c, s[0], s[1], () => this.start(c, o.v, p)) || (p.busy = Math.max(0, p.busy - 1), c.claim = null);
  }
  start(c, v, p) {
    const V = VERBS[v] || VERBS.mirar, dur = V.dur[0] + Math.random() * (V.dur[1] - V.dur[0]); c.path = null;
    c.act = { v, p, t: 0, dur, anim: c.kind === 'dog' && !['sit', 'jump', 'idle'].includes(V.anim) ? 'idle' : V.anim };
    if (p) c.dir = p.x >= c.x ? 1 : -1;
    if (V.icon && Math.random() < 0.8) this.bubble(c, { icon: V.icon }, Math.min(dur, 2.5));
    if (V.special === 'kick' && p) { this.face(c, 'grito', 0.8); const a = Math.atan2(p.y - c.y, p.x - c.x) + (Math.random() - 0.5); const k = this.nav.kind === 'iso' ? 5 : 18; p.vx = Math.cos(a) * k; p.vy = Math.sin(a) * k * 0.6; p.vz = 60; this.pop(p, '¡GOL!', '#ffffff', 0.25); }
    if (V.special === 'carry' && p && !p.carriedBy) { p.carriedBy = c; c.carry = p; this.rebuildNav(); const s = this.randomWalk(); c.act = null; this.go(c, s[0], s[1], () => { this.drop(c); this.bubble(c, { icon: 'star' }, 1.5); }); }
    if (V.special === 'teleport') { this.face(c, 'sorpresa', 1.6); this.burst(c, '#c070ff', 14); setTimeout(() => { const s = this.randomWalk(); c.x = s[0]; c.y = s[1]; this.burst(c, '#70ffff', 14); }, 400); }
    if (V.special === 'ride' && p) { c.ride = p; p.carriedBy = c; this.rebuildNav(); const s = this.randomWalk(); c.act = null; this.go(c, s[0], s[1], () => { c.ride = null; p.carriedBy = null; p.x = c.x + 0.6; p.y = c.y; this.rebuildNav(); this.release(c); }); }
    if (V.fx === 'flash') this.flashT = 0.12;
    if (V.special === 'open' && p && !p.open) { p.open = 1; this.hud.score += 200; this.say('¡TESORO!', 2.5); for (let k = 0; k < 6; k++) this.coin(p.x + (Math.random() - 0.5), p.y + (Math.random() - 0.5)); }
  }
  social(c, b, v) {
    if (!b || b.act?.locked) return; const dur = 2.5 + Math.random() * 3, an = { saludar: 'wave', chocar: 'cheer', charlar: 'idle', bailarJuntos: 'dance', acariciarPerro: 'cheer', jugar: 'jump' }[v] || 'wave';
    c.dir = b.x >= c.x ? 1 : -1; b.dir = -c.dir; b.path = null; c.act = { v, t: 0, dur, anim: an, with: b }; b.act = { v, t: 0, dur, anim: b.kind === 'dog' ? (v === 'jugar' ? 'jump' : 'idle') : an, with: c };
    const ic = { saludar: '!', chocar: 'star', charlar: ['heart', 'note', '?', '!', '…'][(Math.random() * 5) | 0], bailarJuntos: 'note', acariciarPerro: 'heart', jugar: '!' }[v];
    this.bubble(c, { icon: ic }, 2); if (v === 'charlar') setTimeout(() => this.bubble(b, { icon: ['heart', '!', '?', 'note'][(Math.random() * 4) | 0] }, 2), 900);
    if (b.kind === 'dog' && v === 'acariciarPerro') this.bubble(b, { text: '¡GUAU!' }, 1.6);
    c.needs.social = Math.min(1, c.needs.social + 0.4); b.needs.social = Math.min(1, b.needs.social + 0.3);
    if (v === 'chocar') { this.burst({ x: (c.x + b.x) / 2, y: (c.y + b.y) / 2, z: 18 }, '#ffe14d', 8); this.face(c, 'alegria', 1.2); this.face(b, 'alegria', 1.2); }
    if (v === 'saludar' && Math.random() < 0.5) this.face(c, 'alegria', 1);
  }
  release(c) { if (c.claim) { c.claim.busy = Math.max(0, c.claim.busy - 1); c.claim = null; } }
  drop(c) { const p = c.carry; if (!p) return; p.carriedBy = null; p.x = c.x + (this.nav.kind === 'iso' ? 0.6 : 2) * c.dir; p.y = c.y; [p.x, p.y] = this.nearestWalk(p.x | 0, p.y | 0).map(v => v + 0.5); c.carry = null; this.rebuildNav(); }
  bubble(c, b, dur) { c.bubble = { ...b, t: dur }; }
  // gesto de la cara durante un rato (los perros no tienen)
  face(c, k, dur) { if (c && c.kind === 'person' && (this.P?.wFaces ?? 1) > 0) c.ex = { k, t: dur }; }
  say(s, dur = 2.5) { this.hud.msg = s; this.hud.msgT = dur; this.hud.msgStart = this.t; }
  pop(e, txt, col, z = 0.2) { const [x, y] = this.S(e.x, e.y, (e.z || 0) + 24); this.parts.push({ x, y, vx: 0, vy: -14 * this.q, life: 1.2, max: 1.2, txt, c: rgb(col) }); }
  burst(e, col, n = 10) { const [x, y] = this.S(e.x, e.y, (e.z || 0) + 10), q = this.k; const c = rgb(col); for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, s = (10 + Math.random() * 30) * q; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10 * q, life: 0.6 + Math.random() * 0.5, max: 1, c, g: 30 * q }); } }
  coin(x, y) { this.props.push({ name: 'Moneda', verbs: [], s: { w: 7, h: 7, ax: 3, ay: 6 }, coin: 1, x, y, z: 6, vz: 40, id: this.uid++, busy: 0, flat: 1, born: this.t }); }

  // ---------- simulación ----------
  update(dt, P, lv) {
    dt *= P.wSpeed ?? 1; this.t += dt; const N = this.nav, iso = N.kind === 'iso'; this.P = P;
    const music = Math.min(1, (lv[0] + lv[1]) * 0.8) * (P.wMusic ?? 1);
    // pulso y fiesta: con bombo y energía se baila; al entrar la música, todos la misma coreografía durante dos compases
    const G = this.groove, faces = P.wFaces ?? 1; G.update(dt, lv, P.wMusic ?? 1);
    if (G.drop) { this.mob = { c: (Math.random() * CHOREOS.length) | 0, end: G.ph + 8 }; for (const c of this.chars) if (Math.random() < 0.85 * faces) this.face(c, 'sorpresa', 0.5 + Math.random() * 0.4); }
    if (this.mob && G.ph > this.mob.end) this.mob = null;
    const bar = Math.floor(G.ph / 4), newBar = bar !== this.bar; this.bar = bar;
    // jugador (Recreativa 90): mando, teclado o cruceta táctil
    let pl = null; if (this.def.arcade) { pl = this.player(); if (pl && this.input) this.drive(pl, this.input.poll(), dt); }
    for (const c of this.chars) {
      for (const n of NEEDS) c.needs[n] = Math.max(0, c.needs[n] - dt * 0.012 * c.pers[n]);
      if (c.bubble && (c.bubble.t -= dt) <= 0) c.bubble = null;
      if (c.ex && (c.ex.t -= dt) <= 0) c.ex = null;
      if (c.chor === undefined || (newBar && bar % 2 === 0 && Math.random() < 0.45)) c.chor = (Math.random() * CHOREOS.length) | 0;
      // se une a la fiesta (cada uno con un pequeño retraso) o la deja cuando la música se calma
      const ctl = c === pl && this.input?.used && this.t - (c.lastInput || -99) < 25, free = !c.act?.locked && !c.carry && !c.ride && !c.carriedBy && !ctl;
      if (G.on && free && !c.act?.party) { c.joinT = (c.joinT ?? Math.random() * 0.9) - dt;
        if (c.joinT <= 0) { if (c.act) this.release(c); c.act = { v: 'fiesta', t: 0, dur: 1e9, anim: c.kind === 'dog' ? 'idle' : 'dance', party: 1 }; c.path = null; c.follow = null; c.chase = null; c.joinT = undefined;
          if (c.kind === 'person' && Math.random() < 0.3) this.bubble(c, { icon: 'note' }, 1.2); } }
      if (!G.on && c.act?.party) { c.act = null; c.think = 0.3 + Math.random(); c.joinT = undefined; }
      if (c.act?.anim === 'dance' && G.edge && Math.random() < 0.13 * faces && !c.ex) this.face(c, G.level > 0.85 && Math.random() < 0.35 ? 'grito' : Math.random() < 0.2 ? 'sorpresa' : 'alegria', 0.4 + Math.random() * 0.35);
      if (c.act?.party && c.kind === 'dog' && G.beatEdge) { if (c.z === 0) c.vz = 50 + Math.random() * 25; if (G.beat % 2 === 0) c.dir = -c.dir; }
      c.vz -= 240 * dt; c.z = Math.max(0, c.z + c.vz * dt); if (c.z === 0) c.vz = 0;
      if (Math.abs(c.vx) + Math.abs(c.vy) > 0.01) { const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt; if (N.walk[Math.floor(ny) * N.gw + Math.floor(nx)]) { c.x = nx; c.y = ny; } c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt); }
      if (c === pl && this.input?.used && this.t - (c.lastInput || -99) < 25) continue;
      if (c.act) { c.act.t += dt;
        if (c.act.t >= c.act.dur) { const V = VERBS[c.act.v]; if (V) for (const n in V.need) c.needs[n] = Math.min(1, c.needs[n] + V.need[n] * 0.8); if (V?.fx === 'splash' || c.act.v === 'chapotear') this.burst(c, '#8fd8ff', 8);
          if (V?.fx === 'sparkle') this.burst(c, '#ffe0ff', 6); c.act = null; this.release(c); c.think = 0.4 + Math.random() * 1.5 / Math.max(0.2, P.wActivity ?? 0.6); }
        continue; }
      // perro: perseguir la pelota y traerla
      if (c.chase) { const b = c.chase; if (b.carriedBy && b.carriedBy !== c) c.chase = null; else if (this.dist(c, b) < (iso ? 0.7 : 0.9)) { b.carriedBy = c; c.carry = b; c.chase = null; this.bubble(c, { text: '¡GUAU!' }, 1.2);
          const own = this.chars.filter(x => x.kind === 'person'); const o = own[(Math.random() * own.length) | 0]; if (o) this.go(c, o.x + 0.8, o.y, () => { this.drop(c); this.bubble(c, { icon: 'heart' }, 1.5); }); }
        else if (!c.path || (c.repath = (c.repath || 0) - dt) < 0) { c.repath = 0.5; this.go(c, b.x, b.y, null); } }
      if (c.follow && !c.path) { if ((c.followT -= dt) < 0) c.follow = null; else if (this.dist(c, c.follow) > (iso ? 1.4 : 1.5)) this.go(c, c.follow.x - c.follow.dir * (iso ? 0.8 : 2.5), c.follow.y + 0.3, null); }
      if (c.path) { const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), sp = c.spd * (iso ? 1 : N.unit) * dt;
        if (d <= sp) { c.x = tx; c.y = ty; c.path.shift(); if (!c.path.length) { c.path = null; const g = c.goal; c.goal = null; if (g) g(); } }
        else { c.x += dx / d * sp; c.y += dy / d * sp; if (Math.abs(dx) > 0.05) c.dir = (iso ? dx - dy : dx) > 0 ? 1 : -1; }
        continue; }
      if ((c.think -= dt) <= 0 && !c.chase && !c.follow) this.decide(c, P);
    }
    // separación: nadie se queda encima de otro
    for (let i = 0; i < this.chars.length; i++) for (let j = i + 1; j < this.chars.length; j++) { const a = this.chars[i], b = this.chars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = iso ? 0.45 : 1.6;
      if (d > 0.001 && d < m && !a.act?.with && !b.act?.with) { const k = (m - d) * 0.5 * Math.min(1, dt * 8); if (!a.act) { a.x -= dx / d * k; a.y -= dy / d * k; } if (!b.act) { b.x += dx / d * k; b.y += dy / d * k; } } }
    // pelotas y monedas (física sencilla con rebote)
    for (const p of this.props) { if (p.carriedBy) { const c = p.carriedBy; p.x = c.x; p.y = c.y; p.z = (c.z || 0) + (c.kind === 'dog' ? 6 : c.fh ? c.fh - 6 : 26); continue; }
      if (p.ball || p.coin) { p.vz = (p.vz || 0) - 240 * dt; p.z = (p.z || 0) + p.vz * dt; if (p.z < 0) { p.z = 0; p.vz = -p.vz * 0.45; if (Math.abs(p.vz) < 8) p.vz = 0; }
        if (p.ball) { const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt; if (nx > 0.3 && nx < N.gw - 0.3 && N.walk[Math.floor(p.y) * N.gw + Math.floor(nx)] !== 0) p.x = nx; else p.vx = -p.vx * 0.6;
          if (ny > 0.3 && ny < N.gh - 0.3 && N.walk[Math.floor(ny) * N.gw + Math.floor(p.x)] !== 0) p.y = ny; else p.vy = -p.vy * 0.6; const f = Math.pow(0.25, dt); p.vx *= f; p.vy *= f;
          if (Math.hypot(p.vx, p.vy) > 1.5) for (const c of this.chars) if (c.kind === 'dog' && !c.carry && !c.act && Math.random() < dt * 0.8) c.chase = p; } } }
    if (pl) for (const p of this.props) if (p.coin && !p.taken && this.dist(pl, p) < 0.6 && p.z < 4) { p.taken = 1; this.hud.coins++; this.hud.score += 50; this.burst(p, '#ffd75e', 6); }
    this.props = this.props.filter(p => !p.taken);
    for (const q of this.parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.g) q.vy += q.g * dt; } this.parts = this.parts.filter(q => q.life > 0);
    if (this.hud.msgT > 0) this.hud.msgT -= dt; if (this.flashT > 0) this.flashT -= dt; this.music = music;
  }
  player() { const ps = this.chars.filter(c => c.kind === 'person'); if (!ps.length) return null; const u = ps.filter(c => c.user); const list = u.length ? u : ps; this.pIdx = (this.pIdx || 0) % list.length; return list[this.pIdx]; }
  // control directo del jugador en la sala isométrica
  drive(c, s, dt) {
    const N = this.nav; if (s.swapP) { this.pIdx = (this.pIdx || 0) + 1; this.say('CAMBIO DE PERSONAJE', 1.5); }
    if (Math.abs(s.x) + Math.abs(s.y) > 0.2 || s.jumpP || s.hitP || s.actP) { c.lastInput = this.t; if (c.act && !c.act.locked) { c.act = null; this.release(c); } c.path = null; c.follow = null; }
    const tw2 = N.tw / 2, th2 = N.th / 2; let gx = (s.x / tw2 + s.y / th2) / 2, gy = (s.y / th2 - s.x / tw2) / 2; const m = Math.hypot(gx, gy);
    if (m > 0.01) { gx /= m; gy /= m; const sp = 2.6 * dt * Math.min(1, Math.hypot(s.x, s.y)); const nx = c.x + gx * sp, ny = c.y + gy * sp;
      const free = (x, y) => x > 0.2 && y > 0.2 && x < N.gw - 0.2 && y < N.gh - 0.2 && (N.walk[Math.floor(y) * N.gw + Math.floor(x)] || c.z > 10);
      if (free(nx, c.y)) c.x = nx; if (free(c.x, ny)) c.y = ny; c.dir = s.x > 0.1 ? 1 : s.x < -0.1 ? -1 : c.dir; c.face = [gx, gy]; c.moving = true; } else c.moving = false;
    if (s.jumpP && c.z === 0) { c.vz = 95; this.input.rumble(40, 0.2); }
    if (s.hitP) { c.punchT = 0.3; const f = c.face || [c.dir, 0];
      for (const p of this.props) { if (!(p.breakable || p.chest) || p.broken) continue; const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy); if (d > 1.3 || dx * f[0] + dy * f[1] < -0.2) continue;
        p.shake = 0.3; this.input.rumble(90, 0.7); if (p.chest) { if (!p.open) this.start(c, 'abrir', p); c.act = null; continue; }
        if (--p.hp <= 0) { p.broken = 1; this.rebuildNav(); this.burst(p, '#8a5a2b', 12); this.coin(p.x, p.y); this.hud.score += 100; this.pop(p, '¡CRAC!', '#ffd75e'); } }
      for (const b of this.chars) { if (b === c) continue; const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy); if (d > 1.2 || dx * f[0] + dy * f[1] < -0.2) continue;
        b.vx = dx / (d || 1) * 4; b.vy = dy / (d || 1) * 4; b.vz = 60; b.act = null; b.path = null; this.release(b); this.bubble(b, b.kind === 'dog' ? { text: '¡GUAU!' } : { text: '¡AY!' }, 1.2); this.face(b, 'grito', 0.9); this.pop(b, '¡POW!', '#ffe14d'); this.hud.score += 10; this.input.rumble(120, 0.9); } }
    if (s.actP) { let best = null, bd = 1.6; for (const p of this.props) { if (p.broken || p.coin || !p.verbs.length) continue; const d = this.dist(c, p); if (d < bd) { bd = d; best = p; } } if (best) this.start(c, best.verbs[0], best); }
    if (c.punchT > 0) c.punchT -= dt;
  }

  // ---------- dibujo ----------
  land(P) {
    if (!this.landSrc || (P.wLand ?? 1) <= 0) return null; if (this.landCv && this.landKey === this.key + this.landSrc.id) return this.landCv;
    const scene = this.nav.kind === 'scene' && !this.g.skyOver, h = scene ? Math.round((this.g.horizon || this.aH * 0.6) + 2) : this.aH, w = this.aW, img = this.landSrc.image;
    const k = Math.max(w / img.width, h / img.height), cw = Math.round(w / k), ch = Math.round(h / k), cx = document.createElement('canvas'); cx.width = cw; cx.height = ch;
    cx.getContext('2d').drawImage(img, (img.width - cw) / 2, scene ? Math.max(0, img.height - ch) * 0.55 : (img.height - ch) / 2, cw, ch, 0, 0, cw, ch);
    const g = 1, sm = downsample(cx, Math.ceil(w / g), Math.ceil(h / g)); toPalette(sm, this.def.land, 1); if (!scene) for (let i = 0; i < sm.d.length; i++) sm.d[i] = shade(sm.d[i], 0.55);
    this.landKey = this.key + this.landSrc.id; return (this.landCv = sm.canvas());
  }
  render(P, lv) {
    const x = this.ctx, N = this.nav, g = this.g, L = this.layers, t = this.t; x.imageSmoothingEnabled = false; x.globalAlpha = 1;
    const land = this.land(P);
    if (N.kind === 'scene' && g.skyOver) { x.fillStyle = '#000'; x.fillRect(0, 0, this.aW, this.aH); if (land) { x.globalAlpha = P.wLand ?? 1; x.drawImage(land, 0, 0); x.globalAlpha = 1; } x.drawImage(L.sky, 0, 0); x.drawImage(L.mid, 0, 0); }   // decorado con transparencias (glitch): el paisaje va detrás
    else if (N.kind === 'scene') { if (land) x.drawImage(L.sky, 0, 0); x.drawImage(land || L.sky, 0, 0); const lw = P.wLand ?? 1;
      if (land && lw < 1) { x.globalAlpha = 1 - lw; x.drawImage(L.sky, 0, 0); x.drawImage(L.mid, 0, 0); x.globalAlpha = 1; }
      if (land) { const hz = Math.max(0, Math.round((this.g.horizon || 0) - 2)); x.drawImage(L.mid, 0, hz, this.aW, this.aH - hz, 0, hz, this.aW, this.aH - hz); }   // el paisaje sustituye al fondo; el suelo se queda
      else x.drawImage(L.mid, 0, 0); }
    else { x.drawImage(L.back, 0, 0); if (land) { x.globalAlpha = 0.8 * (P.wLand ?? 1); x.drawImage(land, 0, 0); x.globalAlpha = 1; } }
    this.ambient(P, lv, false);
    if (N.kind === 'iso') x.drawImage(L.base, 0, 0);
    // capas animadas del escenario (lava, río, pista) y lo que cada mundo pinta en cada fotograma, bajo los personajes
    if (g.anim) for (const a of g.anim) { a.cvs ||= a.fr.map(pb => pb.canvas()); const sp = a.music ? 1 + (this.music || 0) * 1.5 : 1; a.ph = (a.ph || 0) + (this.dtR || 0) * a.fps * sp; x.drawImage(a.cvs[Math.floor(a.ph) % a.cvs.length], a.x, a.y); }
    if (g.paint) g.paint(this, 'base', lv, P);
    if (this.id === 'disco') this.danceFloor(lv);
    // todo lo que tiene pies, ordenado por profundidad
    const items = [];
    for (const p of this.props) { if (p.invisible || p.broken && !p.breakable) continue; const [sx, sy] = this.at(p); items.push([p.free ? -1e9 + (p.part === 'pared' ? 1 : 0) : N.kind === 'iso' ? p.x + p.y + (p.carriedBy ? 0.2 : 0) : p.y + (p.carriedBy ? 0.2 : 0), 0, p, sx, sy]); }
    for (const c of this.chars) { const [sx, sy] = this.S(c.x, c.y, c.z); items.push([N.kind === 'iso' ? c.x + c.y : c.y, 1, c, sx, sy]); }
    items.sort((a, b) => a[0] - b[0]);
    for (const [, k, e, sx, sy] of items) { if (k) this.drawChar(e, sx, sy, P); else this.drawProp(e, sx, sy, P); }
    if (L.fg) x.drawImage(L.fg, 0, 0);
    this.ambient(P, lv, true);
    for (const c of this.chars) if (c.bubble) this.drawBubble(c);
    const q0 = this.q; for (const q of this.parts) { const a = q.life / q.max; if (q.txt) { this.txt(q.txt, Math.round(q.x - textW(q.txt) * q0 / 2), Math.round(q.y), q.c, rgb('#000000')); continue; }
      if (a > 0.2 || bayer(q.x / q0 | 0, q.y / q0 | 0) < a * 4) { x.fillStyle = this.hex(q.c); x.fillRect(Math.round(q.x / q0) * q0, Math.round(q.y / q0) * q0, q0, q0); } }
    if (this.sel) this.drawSel();
    if (this.def.arcade) this.drawHud(P);
  }
  hex(c) { const A = unpack(c); return `rgb(${A[0]},${A[1]},${A[2]})`; }
  txt(s, x0, y0, c, sh, k = this.q) { const key = s + '|' + c + '|' + (sh || 0); let cv = this.tc.get(key);
    if (!cv) { const pb = new PixBuf(textW(s) + 2, 7); text(pb, s, 0, 0, c, sh); cv = pb.canvas(); if (this.tc.size > 400) this.tc.clear(); this.tc.set(key, cv); }
    this.ctx.drawImage(cv, x0, y0, cv.width * k, cv.height * k); }
  // halo de luz tramado (en píxeles de diseño, en caché por color y nivel de parpadeo)
  halo(col, lvl, rx, ry, amt) { const key = col + ':' + lvl + ':' + rx + ':' + ry + ':' + amt; let cv = this.fxc.get(key); if (cv) return cv;
    const pb = new PixBuf(2 * rx + 1, 2 * ry + 1), f = 0.85 + 0.15 * (lvl / 3 * 2 - 1);
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const d = Math.hypot(i / rx, j / ry); if (d < 1 && bayer(i + rx, j + ry) < (1 - d) * amt * f) pb.px(i + rx, j + ry, col); }
    cv = pb.canvas(); this.fxc.set(key, cv); return cv; }
  drawProp(p, sx, sy, P) {
    const x = this.ctx, s = p.s, t = this.t, q = this.q, K = this.k;
    if (p.coin) { const f = Math.floor(t * 8) % 4, w = [5, 3, 1, 3][f] * q; x.fillStyle = '#ffd75e'; x.fillRect(Math.round(sx - w / 2), Math.round(sy - 6 * q), w, 5 * q); x.fillStyle = '#b8860b'; x.fillRect(Math.round(sx - w / 2), Math.round(sy - 2 * q), w, q); return; }
    if (!s.cv) s.cv = s.pb.canvas();
    let ox = 0; if (p.shake > 0) { p.shake -= 1 / 60; ox = Math.round(Math.sin(t * 60) * 1.5) * q; }
    if (p.light) { const lvl = Math.round((0.5 + 0.5 * Math.sin(t * 9)) * 3), h = this.halo(p.light, lvl, 14, 10, 0.35); x.drawImage(h, Math.round(sx) - 14 * q, Math.round(sy - s.h * 0.8) - 10 * q, h.width * q, h.height * q); }
    if (p.user && !p.carriedBy && !p.free) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(Math.round(sx - s.w * 0.35), Math.round(sy), Math.round(s.w * 0.7), 2 * q); }
    const bob = p.user && !p.carriedBy && !p.ball && !p.part ? Math.round(Math.max(0, Math.sin(t * 2 + p.id)) * 1.5) * q : 0;
    if (p.broken) return;
    let cv = s.cv; if (s.frames) { s.cvs ||= s.frames.map(f => f.canvas()); cv = s.cvs[Math.floor(t * (s.fps || 6) + p.id) % s.cvs.length]; }
    if (p.open && p.chest) { if (!p.openCv) { const B = s.base || s.pb, pb = new PixBuf(B.w, B.h); pb.blit(B, 0, 3); pb.rect(0, 0, B.w, 3, rgb('#5e3a1c')); pb.rect(2, 4, B.w - 4, 2, rgb('#ffd75e')); p.openCv = (s.base ? scaleArt(pb, K) : pb).canvas(); } cv = p.openCv; }
    x.drawImage(cv, Math.round(sx - s.ax + ox), Math.round(sy - s.ay - bob));
    if (p.fire) flame(x, Math.round(sx - s.ax + p.fire[0] * K), Math.round(sy - s.ay + p.fire[1] * K), t, q);
    if (p.user && !p.part && Math.sin(t * 3 + p.id * 2) > 0.97) { x.fillStyle = '#ffffff'; x.fillRect(Math.round(sx - s.ax + Math.random() * s.w), Math.round(sy - s.ay - bob + Math.random() * s.h), q, q); }
    if (p.orb) this.orbFluid(x, Math.round(sx - s.ax + s.w / 2), Math.round(sy - s.ay - bob + s.h / 2), Math.round(s.w / 2 - 4 * (this.g.glitch?.Pv || q)), t);
    if (p.portal) { const cx = Math.round(sx - s.ax + 15 * K), cy = Math.round(sy - s.ay + 15 * K); for (let k = 0; k < 90; k++) { const a = k * 0.7 + t * 3, r = (k % 11) + Math.sin(t * 2 + k) * 1.5; x.fillStyle = ['#ff2bd6', '#2ee6ff', '#ffd400', '#39ff14'][k % 4]; x.fillRect(cx + Math.round(Math.cos(a) * r) * q, cy + Math.round(Math.sin(a) * r) * q, q, q); } }
    if (p.pulse) { const b = Math.round((this.music || 0) * 2) * q; if (b) { x.fillStyle = 'rgba(255,43,214,0.5)'; x.fillRect(Math.round(sx - s.ax - b), Math.round(sy - s.ay - b), s.w + 2 * b, q); } }
  }
  // fluido psicodélico dentro del orbe: ruido deformado en paleta corta, a bloques de 2 píxeles de vídeo, a 12 fps
  orbFluid(x, cx, cy, R, t) { if (R < 3) return; const Pv = this.g.glitch?.Pv || 1, cs = 2 * Pv, n = Math.max(4, Math.ceil(2 * R / cs)), f = Math.floor(t * 12);
    if (!this.orbCv || this.orbCv.width !== n) { this.orbCv = document.createElement('canvas'); this.orbCv.width = this.orbCv.height = n; this.orbF = -1; }
    if (this.orbF !== f) { this.orbF = f; const c2 = this.orbCv.getContext('2d'), im = c2.createImageData(n, n), d = new Uint32Array(im.data.buffer), tt = f / 12;
      const PAL = ['#12020c', '#ff2a2a', '#ff2bd6', '#2b7a1a', '#7fd02a', '#2a3bff', '#ff7ad0', '#a01040'].map(rgb);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1; if (u * u + v * v > 1) continue;
        const wx = vnoise(u * 1.6 + tt * 0.25, v * 1.6, 3) * 2.4, wy = vnoise(u * 1.6, v * 1.6 - tt * 0.2, 9) * 2.4, val = vnoise(u * 2.2 + wx, v * 2.2 + wy, 5) * 3.2 + tt * 0.15;
        d[j * n + i] = PAL[Math.floor(((val % 1) + 1) % 1 * PAL.length)]; }
      c2.putImageData(im, 0, 0); }
    x.drawImage(this.orbCv, cx - Math.round(n * cs / 2), cy - Math.round(n * cs / 2), n * cs, n * cs); }
  drawChar(c, sx, sy, P) {
    const x = this.ctx; let anim = 'idle', f = 0, sp = 1;
    if (c.punchT > 0) anim = 'punch', f = 1; else if (c.z > 2) anim = 'jump'; else if (c.act) { anim = c.act.anim; sp = c.act.speed || 1; } else if (c.path || c.moving || c.chase) anim = c.carry && c.kind === 'person' ? 'carry' : 'walk';
    if (c.ride) anim = 'sit';
    const n = (c.R && rigFrames(c.R, anim)) || ANIMS[anim] || 1, rate = (c.R && rigRate(c.R, anim)) || (anim === 'walk' || anim === 'carry' ? 8 : 2.5); f = c.punchT > 0 ? 1 : Math.floor(this.t * rate + c.id) % n;
    if (c.kind === 'dog' && !['idle', 'walk', 'sit', 'jump'].includes(anim)) anim = 'idle';
    let ex = (P.wFaces ?? 1) > 0 && c.ex ? c.ex.k : null;
    // baile: dos poses por pulso; los que bailan juntos (o todos al entrar la música) llevan la misma coreografía
    if (anim === 'dance' && c.kind === 'person') { const pa = c.act?.with, ci = this.mob ? this.mob.c : pa && pa.id < c.id && pa.chor !== undefined ? pa.chor : c.chor ?? 0, ch = CHOREOS[ci] || CHOREOS[0], pi = this.groove.pose % ch.p.length; f = ci * 100 + pi; if (!ex && (P.wFaces ?? 1) > 0) ex = ch.p[pi].ex || null; }
    const cv = this.frame(c, anim, c.kind === 'dog' ? (anim === 'walk' ? Math.floor(this.t * (c.chase ? 18 : 12) + c.id) % 8 : anim === 'idle' ? Math.floor(this.t * 4 + c.id) % 4 : 0) : f, c.kind === 'dog' ? null : ex);
    const q = this.q; x.fillStyle = 'rgba(0,0,0,0.35)'; const shw = Math.round(cv.width * 0.45); x.fillRect(Math.round(sx - shw / 2), Math.round(sy + c.z * this.k - q), shw, 2 * q);
    const dx = Math.round(sx - cv.width / 2), dy = Math.round(sy - cv.height + (c.kind === 'dog' ? 2 * q : 2 * this.k));
    // estela fantasma (Neón VHS): las poses anteriores, medio transparentes, debajo de la actual
    if (c.R && c.R.ghost) { if (c.lastCv && c.lastCv !== cv) { (c.gh ||= []).unshift({ cv: c.lastCv, dx: c.lastDx, dy: c.lastDy, dir: c.dir, t: this.t }); c.gh.length = Math.min(c.gh.length, 3); }
      c.lastCv = cv; c.lastDx = dx; c.lastDy = dy; if (c.gh) for (let i = c.gh.length - 1; i >= 0; i--) { const g = c.gh[i], age = this.t - g.t; if (age > 0.6) continue; x.globalAlpha = 0.4 * (1 - age / 0.6) / (i + 1);
        if (g.dir < 0) { x.save(); x.translate(g.dx + g.cv.width, g.dy); x.scale(-1, 1); x.drawImage(g.cv, 0, 0); x.restore(); } else x.drawImage(g.cv, g.dx, g.dy); } x.globalAlpha = 1; }
    const flip = c.kind === 'dog' && c.dogRig && !c.dogRig.headRight ? c.dir > 0 : c.dir < 0;   // el perro anda con la cabeza por delante
    if (flip) { x.save(); x.translate(dx + cv.width, dy); x.scale(-1, 1); x.drawImage(cv, 0, 0); x.restore(); } else x.drawImage(cv, dx, dy);
    if (this.def.arcade && c === this.player() && this.input?.used) { const my = dy - 5 * q + Math.round(Math.sin(this.t * 6)) * q; x.fillStyle = '#ffd75e'; x.fillRect(Math.round(sx) - q, my, 3 * q, 2 * q); x.fillRect(Math.round(sx), my + 2 * q, q, q); }
    c.box = [dx, dy, cv.width, cv.height];
  }
  drawBubble(c) {
    // el bocadillo se dibuja en píxeles de diseño (escala k sin suavizado): misma estética a cualquier resolución
    const b = c.bubble, x = this.ctx, q = this.q, [sx, sy] = this.S(c.x, c.y, c.z), top = sy - (c.box ? c.box[3] : 28 * q) - 2 * q;
    const w = b.text ? textW(b.text) + 6 : 11, h = b.text ? 9 : 11, bx = -Math.round(w / 2), by = -h - 3;
    x.save(); x.translate(Math.round(sx), Math.round(top)); x.scale(q, q);
    x.fillStyle = '#101018'; x.fillRect(bx - 1, by - 1, w + 2, h + 2); x.fillStyle = '#ffffff'; x.fillRect(bx, by, w, h); x.fillRect(-1, by + h, 3, 2); x.fillStyle = '#101018'; x.fillRect(0, by + h + 2, 1, 1);
    if (b.text) this.txt(b.text, bx + 3, by + 2, rgb('#101018'), 0, 1);
    else { const ic = ICONS[b.icon] || ICONS['!']; x.fillStyle = ICOL[b.icon] || '#202020'; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (ic[j][i] === '1') x.fillRect(bx + 2 + i, by + 2 + j, 1, 1); }
    x.restore();
  }
  drawSel() {
    const e = this.sel, x = this.ctx; if (this.t - this.selT > 5 || (!this.chars.includes(e) && !this.props.includes(e))) { this.sel = null; return; }
    const q = this.q, [sx, sy] = this.at(e), h = e.box ? e.box[3] : e.s ? e.s.h : 24 * q, ax = Math.round(sx), ay = Math.round(sy - h), bx = -4, by = -13;
    x.save(); x.translate(ax, ay); x.scale(q, q);
    x.fillStyle = '#101018'; x.fillRect(bx - 1, by - 1, 11, 11); x.fillStyle = '#e8283a'; x.fillRect(bx, by, 9, 9); x.fillStyle = '#ffffff'; for (let k = 1; k < 8; k++) { x.fillRect(bx + k, by + k, 1, 1); x.fillRect(bx + 8 - k, by + k, 1, 1); }
    x.restore(); this.selBox = [ax + (bx - 3) * q, ay + (by - 3) * q, 15 * q, 15 * q];
    if (Math.floor(this.t * 4) % 2) { const bw = e.box ? e.box[2] : e.s ? e.s.w : 16 * q, L = Math.round(sx - bw / 2) - 2 * q, T = ay - 2 * q, Wd = bw + 4 * q, Ht = h + 2 * q; x.fillStyle = '#ffffff';
      x.fillRect(L, T, Wd, q); x.fillRect(L, T + Ht - q, Wd, q); x.fillRect(L, T, q, Ht); x.fillRect(L + Wd - q, T, q, Ht); }
  }
  danceFloor(lv) {
    const x = this.ctx, N = this.nav, d = this.g.dance, t = this.t, beat = Math.floor(t * 2 + (lv[3] > 0.5 ? 1 : 0)), cols = ['#ff2bd6', '#00e5ff', '#39ff14', '#ffd400', '#7b2cff'];
    for (let j = 0; j < d.s; j++) for (let i = 0; i < d.s; i++) { const on = ((i * 7 + j * 3 + beat) % 5), k = 0.35 + 0.65 * Math.min(1, (lv[0] || 0) * 2 + 0.25);
      const P4 = [N.toS(d.x0 + i, d.y0 + j), N.toS(d.x0 + i + 1, d.y0 + j), N.toS(d.x0 + i + 1, d.y0 + j + 1), N.toS(d.x0 + i, d.y0 + j + 1)];
      x.fillStyle = cols[on]; x.globalAlpha = on < 2 ? k : 0.25; const q = this.q; x.beginPath(); x.moveTo(P4[0][0], P4[0][1] + q); x.lineTo(P4[1][0] - q, P4[1][1]); x.lineTo(P4[2][0], P4[2][1] - q); x.lineTo(P4[3][0] + q, P4[3][1]); x.closePath(); x.fill(); }
    x.globalAlpha = 1;
  }
  ambient(P, lv, front) {
    const x = this.ctx, a = P.wAmb ?? 1, t = this.t, W = this.aW, H = this.aH, amb = this.g.ambient, r = rngf(7), q = this.q, sn = v => Math.round(v / q) * q;
    if (this.g.paint) this.g.paint(this, front ? 'front' : 'back', lv, P);
    if (amb === 'fireflies' && front) for (let k = 0; k < 34 * a; k++) { const px = sn((r() * W + (Math.sin(t * 0.3 + k) * 14 + t * 2) * q) % W), py = sn(H * 0.2 + r() * H * 0.7 + Math.sin(t * 0.7 + k * 1.3) * 6 * q), on = Math.sin(t * 2 + k * 2.1) > -0.2;
      if (!on) continue; x.globalAlpha = 0.35; x.fillStyle = '#c0e84f'; x.fillRect(px - q, py, 3 * q, q); x.fillRect(px, py - q, q, 3 * q); x.globalAlpha = 1; x.fillStyle = '#f4ff9a'; x.fillRect(px, py, q, q); }
    if (amb === 'rain' && front) { const rw = Math.max(1, Math.round(q / 2)); x.fillStyle = 'rgba(170,200,235,0.55)'; for (let k = 0; k < 160 * a; k++) { const px = (r() * W * 1.3 - t * 60 * q * (0.8 + r() * 0.4)) % W, py = (r() * H + t * 190 * q * (0.8 + r() * 0.4)) % H; x.fillRect(Math.round((px + W) % W), Math.round(py), rw, 3 * q); }
      x.fillStyle = 'rgba(200,225,255,0.7)'; for (let k = 0; k < 20 * a; k++) { const sx = sn((r() * W + Math.floor(t * 7 + k) * 37 * q) % W), sy = sn(this.g.horizon + 6 * q + r() * (H - this.g.horizon - 8 * q)); if ((t * 7 + k) % 1 < 0.3) { x.fillRect(sx - q, sy, q, q); x.fillRect(sx + q, sy, q, q); } } }
    if (amb === 'stars8' && !front) for (let k = 0; k < 40 * a; k++) { if (Math.sin(t * 3 + k * 7.1) < 0.6) continue; x.fillStyle = ['#ffffff', '#2ee6ff', '#ff2bd6'][k % 3]; x.fillRect(sn(r() * W), sn(r() * H * 0.6), q, q); }
    if (amb === 'river' && !front) { const N = this.nav; x.fillStyle = '#cfe8ff'; for (const k of this.g.river) { const gx = k % N.n, gy = (k / N.n) | 0; for (let m = 0; m < 2; m++) { const f = ((t * 0.6 + m * 0.5 + gx * 0.13) % 1), [px, py] = N.toS(gx + 0.2 + f * 0.6, gy + f, 0); x.fillRect(sn(px), sn(py) + 2 * q, 2 * q, q); } } }
    if (amb === 'monoliths' && !front) { const hz = this.g.mono.hz; for (let k = 0; k < 5; k++) { const mx = sn(W * (0.2 + k * 0.15)), my = sn(hz - (30 + (k % 2) * 12) * q + Math.sin(t * 0.8 + k) * 3 * q), w = (5 + (k % 3) * 2) * q, h = (12 + (k % 2) * 6) * q;
        x.fillStyle = '#ff8a3d'; x.fillRect(mx, my, w, h); x.fillStyle = '#b23a2a'; x.fillRect(mx + w - 2 * q, my, 2 * q, h); x.fillStyle = '#ffc15e'; x.fillRect(mx, my, w, q); }
      if ((t % 6) < 0.6) { const f = (t % 6) / 0.6; x.fillStyle = '#fff1b0'; for (let k = 0; k < 8; k++) x.fillRect(sn(W * (0.7 - f * 0.4)) - k * 2 * q, sn(H * 0.08 + f * 18 * q) + k * q, q, q); } }
    if (amb === 'disco' && front) { const N = this.nav, ball = N.toS(5.5, 5.5, N.th * 9).map(sn), cols = ['#ff2bd6', '#00e5ff', '#39ff14', '#ffd400'];
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= 10) { x.fillStyle = ((i + j + Math.floor(t * 6)) & 1) ? '#ffffff' : '#8a8aa0'; x.fillRect(ball[0] + i * q, ball[1] + j * q, q, q); }
      x.fillStyle = '#8a8aa0'; x.fillRect(ball[0], 0, q, Math.max(0, ball[1] - 3 * q));
      for (let k = 0; k < 14 * a; k++) { const ang = k * 0.45 + t * 0.9, rr = (20 + (k % 5) * 14) * q, lx = ball[0] + Math.cos(ang) * rr * 1.6, ly = ball[1] + 46 * q + Math.sin(ang) * rr * 0.6; x.fillStyle = cols[k % 4]; x.fillRect(sn(lx), sn(ly), 2 * q, q); }
      const lv0 = Math.min(1, (lv[0] || 0) * 2 + 0.2); x.globalAlpha = 0.5 * lv0; x.lineWidth = q; for (let k = 0; k < 4; k++) { const ang = Math.sin(t * 0.8 + k * 1.7) * 0.8 + (k < 2 ? 0.6 : 2.5); x.strokeStyle = cols[k]; x.beginPath(); x.moveTo(k < 2 ? 0 : W, 4 * q); x.lineTo((k < 2 ? 0 : W) + Math.cos(ang) * W, 4 * q + Math.abs(Math.sin(ang)) * H); x.stroke(); } x.globalAlpha = 1; x.lineWidth = 1; }
    if (amb === 'glitch') { const G = this.g.glitch, Pv = G.Pv, cols = G.cols.map(c => this.hex(c));
      if (!front) { for (const d of this.g.decor) { d.cvs ||= d.alts.map(pb => pb.canvas()); const i = d.fps ? Math.floor(t * d.fps + (d.ph || 0)) % d.cvs.length : 0; x.drawImage(d.cvs[i], d.x, d.y); }
        for (const [cx, cy, rr] of this.g.clocks) for (const [len, sp, c] of [[0.85, 0.6, '#ff2a2a'], [0.55, 0.08, '#3ff0ff']]) { const a = t * sp + cx; x.fillStyle = c;
          for (let k = 0; k < rr * len; k += Pv) x.fillRect(Math.round((cx + Math.cos(a) * k) / Pv) * Pv, Math.round((cy + Math.sin(a) * k) / Pv) * Pv, Pv, Pv); } }
      else { const fr = Math.floor(t * 10); for (let k = 0; k < 40 + 90 * a; k++) { x.fillStyle = cols[Math.floor(hsh(k, fr, 5) * cols.length)];
          x.fillRect(Math.round(hsh(k, fr, 1) * W / Pv) * Pv, Math.round(hsh(k, fr, 2) * H / Pv) * Pv, Pv * (1 + (hsh(k, fr, 3) * 3 | 0)), Pv); }
        const fb = Math.floor(t * 1.7); for (let k = 0; k < 4; k++) { if (hsh(k, fb, 8) > 0.3 * a + 0.05) continue; const vert = hsh(k, fb, 9) < 0.35, L = (8 + hsh(k, fb, 10) * 34) * q, T = (1 + (hsh(k, fb, 11) * 3 | 0)) * Pv;
          x.fillStyle = ['#ff2bd6', '#3cff4a', '#2a3bff', '#ff2a2a'][k]; x.fillRect(Math.round(hsh(k, fb, 12) * W / Pv) * Pv, Math.round(hsh(k, fb, 13) * H / Pv) * Pv, vert ? T : L, vert ? L : T); } } }
    if (amb === 'torches' && !front) for (const [gx, gy, z] of this.g.torches) { const [sx, sy] = this.nav.toS(gx, gy, z).map(sn); x.fillStyle = '#3b2412'; x.fillRect(sx - q, sy, 3 * q, 6 * q); flame(x, sx, sy, t + gx, q);
      const lvl = Math.round((0.5 + 0.5 * Math.sin(t * 13 + gx)) * 3), h = this.halo(rgb('#ff9f1a'), lvl, 9, 9, 0.22); x.drawImage(h, sx - 9 * q, sy - 11 * q, h.width * q, h.height * q); }
  }
  drawHud(P) {
    const x = this.ctx, q = this.q, W = Math.floor(this.aW / q), H = Math.floor(this.aH / q), pl = this.player(), t = this.t;
    x.save(); x.scale(q, q);
    x.fillStyle = '#0b0b1e'; x.fillRect(2, 2, 26, 26); x.fillStyle = '#8fb0ff'; x.fillRect(3, 3, 24, 24); x.fillStyle = '#1a2a6b'; x.fillRect(4, 4, 22, 22);
    if (pl) { if (!pl.portrait) { const n = 20 * q, pb = new PixBuf(n, n), h = pl.head; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = h.d[Math.floor(j * h.h / n) * h.w + Math.floor(i * h.w / n)]; if (c >>> 24) pb.px(i, j, c); } pl.portrait = pb.canvas(); } x.drawImage(pl.portrait, 5, 5, 20, 20); }
    this.txt(pl ? (pl.name || 'JUGADOR 1').toUpperCase().slice(0, 12) : 'JUGADOR 1', 31, 4, rgb('#ffffff'), rgb('#1a2a6b'), 1);
    for (let k = 0; k < 3; k++) { const on = k < this.hud.hearts; x.fillStyle = on ? '#ff3b5a' : '#3a2a40'; x.fillRect(31 + k * 8, 12, 2, 2); x.fillRect(34 + k * 8, 12, 2, 2); x.fillRect(31 + k * 8, 13, 5, 2); x.fillRect(32 + k * 8, 15, 3, 1); x.fillRect(33 + k * 8, 16, 1, 1); }
    const sc = String(this.hud.score).padStart(6, '0'); this.txt(sc, W - textW(sc) - 4, 4, rgb('#ffd75e'), rgb('#3a2408'), 1); this.txt('x' + this.hud.coins, W - 18, 12, rgb('#ffffff'), rgb('#000000'), 1); x.fillStyle = '#ffd75e'; x.fillRect(W - 24, 12, 4, 5);
    if (this.hud.msgT > 0) { const s = this.hud.msg, n = Math.min(s.length, Math.floor((t - this.hud.msgStart) * 30)), bw = Math.min(W - 16, textW(s) + 14), bx = Math.round((W - bw) / 2), by = H - 20;
      x.fillStyle = '#0b0b1e'; x.fillRect(bx - 1, by - 1, bw + 2, 15); x.fillStyle = '#8fb0ff'; x.fillRect(bx, by, bw, 13); x.fillStyle = '#1a2a6b'; x.fillRect(bx + 1, by + 1, bw - 2, 11); this.txt(s.slice(0, n), bx + 7, by + 4, rgb('#ffffff'), rgb('#0b0b1e'), 1); }
    else if (!(this.input && this.input.used) && Math.floor(t * 2) % 2) this.txt('PULSA X PARA JUGAR', Math.round((W - textW('PULSA X PARA JUGAR')) / 2), H - 12, rgb('#ffffff'), rgb('#000000'), 1);
    x.restore();
  }
  // ---------- toques: seleccionar, borrar con la X y arrastrar ----------
  toArt(u, v) { return [u * this.aW, v * this.aH]; }
  hit(u, v) {
    if (!this.nav) return null; const [px, py] = this.toArt(u, v);
    if (this.sel && this.selBox) { const [bx, by, bw, bh] = this.selBox; if (px >= bx && py >= by && px < bx + bw && py < by + bh) { const e = this.sel; this.sel = null; return { remove: e.item }; } }
    const e = this.pick(px, py); if (e) { this.sel = e; this.selT = this.t; return { select: e }; } this.sel = null; return null;
  }
  pick(px, py) { let best = null, bd = -1e9;
    const m = 2 * this.q; for (const c of this.chars) { if (!c.box || c.local) continue; const [x, y, w, h] = c.box; if (px >= x - m && py >= y - m && px < x + w + m && py < y + h + m && c.y > bd) { bd = c.y; best = c; } }
    for (const p of this.props) { if (!p.user || p.broken) continue; const [sx, sy] = this.at(p), s = p.s; if (px >= sx - s.ax - m && py >= sy - s.ay - m && px < sx - s.ax + s.w + m && py < sy - s.ay + s.h + m && p.y > bd) { bd = p.y; best = p; } }
    return best; }
  fromArt(px, py) { const N = this.nav; if (N.kind === 'scene') return [px / N.cw, (py - N.top) / N.ch]; const X = (px - N.ox) / (N.tw / 2), Y = (py - N.oy) / (N.th / 2); return [(X + Y) / 2, (Y - X) / 2]; }
  dragStart(u, v) { const [px, py] = this.toArt(u, v), e = this.pick(px, py); if (!e) return false; this.drag = e; if (e.free) { const [sx, sy] = this.at(e); this.dOff = [sx - px, sy - py]; } this.sel = e; this.selT = this.t; if (e.act) { e.act = null; this.release(e); } e.path = null; return true; }
  dragMove(u, v) { const e = this.drag; if (!e) return; if (e.free) { const [px, py] = this.toArt(u, v); e.fx = Math.max(0, Math.min(1, (px + this.dOff[0]) / this.aW)); e.fy = Math.max(0.02, Math.min(1, (py + this.dOff[1]) / this.aH)); this.selT = this.t; return; }
    const [px, py] = this.toArt(u, v), [gx, gy] = this.fromArt(px, py + 2 * this.q); const [nx, ny] = this.nearestWalk(Math.floor(gx), Math.floor(gy));
    e.x = Math.abs(gx - nx - 0.5) < 0.6 ? gx : nx + 0.5; e.y = Math.abs(gy - ny - 0.5) < 0.6 ? gy : ny + 0.5; this.selT = this.t; }
  dragEnd() { const e = this.drag; this.drag = null; if (e && e.part && e.item) { const N = this.nav; e.item.pos = e.free ? [e.fx, e.fy] : [e.x / N.gw, e.y / N.gh]; this.onItemMove?.(e.item); } if (e && e.s) this.rebuildNav(); if (e && e.chars === undefined && e.think !== undefined) e.think = 1.5; }

  draw(P, W, H, t, outT) {
    const gl = this.gl, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    this.ensure(P, W, H); this.dtR = dt * (P.wSpeed ?? 1); this.update(dt, P, P.lv || [0, 0, 0, 0]); this.render(P, P.lv || [0, 0, 0, 0]);
    gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.cv);
    const u = this.p.u; gl.useProgram(this.p.p); this.R.bind(0, this.tex, u.T); gl.uniform2f(u.res, W, H); gl.uniform2f(u.tsize, this.aW, this.aH);
    gl.uniform1f(u.sharp, P.wSharp ?? 1); gl.uniform1f(u.scan, P.wScan ?? 0); gl.uniform1f(u.light, P.wLight ?? 1); gl.uniform1f(u.flash, this.flashT > 0 ? 0.6 : 0);
    gl.bindVertexArray(this.vao); this.R.quad(this.p, outT, W, H); gl.bindVertexArray(null);
  }
}
function flame(x, fx, fy, t, q = 1) { const f = Math.floor(t * 12) % 3, H = ['#fff4b0', '#ffc23a', '#ff6a1a', '#b8230e'];
  for (let j = 0; j < 6; j++) { const w = Math.max(0, Math.round(2.2 - j * 0.38 + ((f + j) % 2 ? 0.4 : -0.2))); for (let i = -w; i <= w; i++) { x.fillStyle = H[Math.min(3, Math.floor(Math.abs(i) / Math.max(1, w) * 2 + j / 2.5))]; x.fillRect(fx + (i + (j > 2 && f === 1 ? 1 : 0)) * q, fy - j * q, q, q); } } }
// perro de foto: dónde está la cabeza (el extremo más alto), dónde empiezan las patas (filas con huecos entre ellas) y qué
// columnas son cada pata; la cola es el otro extremo, por encima de las patas. Las patas de delante y las de detrás van en
// contrafase y, si se ven dos de cada, alternadas entre sí (trote)
function dogRig(s, q) {
  const w = s.w, h = s.h, op = (i, j) => (s.d[j * w + i] >>> 24) > 127, reg = new Uint8Array(w * h);
  const top = new Int32Array(w).fill(h); let x0 = w, x1 = -1;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (op(i, j)) { top[i] = j; x0 = Math.min(x0, i); x1 = Math.max(x1, i); break; }
  if (x1 < 0) return { lb: h, legs: [], reg, A: 1, foot: 1, headRight: true };
  const Wb = x1 - x0 + 1, side = Math.max(1, Math.round(Wb * 0.3)); let tl = h, tr = h;
  for (let i = x0; i < x0 + side; i++) tl = Math.min(tl, top[i]); for (let i = x1 - side + 1; i <= x1; i++) tr = Math.min(tr, top[i]);
  const segs = j => { const r = []; let a = -1; for (let i = 0; i <= w; i++) { const o = i < w && op(i, j); if (o && a < 0) a = i; if (!o && a >= 0) { r.push([a, i - 1]); a = -1; } } return r; };
  let maxW = 0; for (let j = 0; j < h; j++) { let n = 0; for (const [a, b] of segs(j)) n += b - a + 1; maxW = Math.max(maxW, n); }
  // patas: desde abajo, mientras la fila tenga huecos o sea bastante más estrecha que el cuerpo
  let lb = h; for (let j = h - 1; j >= Math.floor(h * 0.4); j--) { const sg = segs(j); let n = 0; for (const [a, b] of sg) n += b - a + 1; if (sg.length >= 2 || n < maxW * 0.5) lb = j; else break; }
  if (h - lb < Math.max(2, h * 0.12)) lb = Math.round(h * 0.72);
  // grupos de columnas (una pata o dos pegadas) en la zona de las patas
  let groups = [];
  for (let j = h - 1; j >= lb; j--) for (const [a, b] of segs(j)) { const g = groups.find(g => a <= g.b + 1 && b >= g.a - 1); if (g) { g.a = Math.min(g.a, a); g.b = Math.max(g.b, b); } else groups.push({ a, b }); }
  groups.sort((p, r) => p.a - r.a); const mg = []; for (const g of groups) { const l = mg[mg.length - 1]; if (l && g.a <= l.b + 1) l.b = Math.max(l.b, g.b); else mg.push({ ...g }); } groups = mg.filter(g => g.b - g.a >= 0);
  // cabeza: el extremo más alto; si empatan, donde las patas de delante están más cerca del borde
  let headRight = tr < tl - Math.max(1, h * 0.04) ? true : tl < tr - Math.max(1, h * 0.04) ? false : null;
  if (headRight === null) headRight = groups.length ? (x1 - groups[groups.length - 1].b) <= (groups[0].a - x0) : true;
  // fases: delante contra detrás; dentro de cada lado, alternadas
  const mid = (x0 + x1) / 2, front = groups.filter(g => ((g.a + g.b) / 2 > mid) === headRight), back = groups.filter(g => !front.includes(g));
  front.forEach((g, i) => g.ph = i % 2 ? Math.PI : 0); back.forEach((g, i) => g.ph = i % 2 ? 0 : Math.PI);
  for (const g of groups) { let hip = h; for (let j = lb; j < h; j++) { let any = false; for (let i = g.a; i <= g.b; i++) if (op(i, j)) { any = true; break; } if (any) { hip = j; break; } } g.hip = Math.max(lb - 1, hip - 1); }
  // regiones: 3+n patas, 1 cabeza (el 28 % del lado de la cabeza, por encima de las patas), 2 cola (el 16 % del otro lado)
  const hw = Math.round(Wb * 0.28), tw = Math.round(Wb * 0.16);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!op(i, j)) continue; let r = 0;
    if (j >= lb) { const gi = groups.findIndex(g => i >= g.a && i <= g.b); if (gi >= 0) r = 3 + gi; }
    else if (headRight ? i > x1 - hw : i < x0 + hw) r = 1;
    else if ((headRight ? i < x0 + tw : i > x1 - tw) && j < lb - 1) r = 2;
    reg[j * w + i] = r; }
  return { x0, x1, hw: Math.max(1, hw), tw: Math.max(1, tw), lb, legs: groups, reg, A: Math.max(1, Math.round((h - lb) * 0.4 / q)), foot: Math.max(1, Math.round((h - lb) * 0.25)), headRight };
}
// grosor del contorno de los sprites que vienen de foto (perros y objetos), proporcional a la escala
const lineW = k => Math.max(1, Math.round(k / 2));
export { WORLDS };
