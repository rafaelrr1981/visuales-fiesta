// ESPECTRO: analizador de espectro en 3D a partir del vídeo de referencia. Un campo de picos afilados dibujados con
// franjas horizontales luminosas (rojo, azul, magenta, cian sobre negro, con mezcla aditiva). La altura es la frecuencia:
// la franja de abajo escucha los graves y, subiendo, cada franja escucha una banda más aguda hasta los agudos arriba.
// Cada franja se ilumina, engorda y se EXTRUYE (el pico se ensancha a esa altura) con la energía de su banda.
// Además: cada pico escucha su propia zona del espectro y crece con ella, el bombo da un destello y un salto, las
// franjas pueden fluir hacia arriba, y en silencio una música simulada lo mantiene vivo.
import { compile } from './depth.js';
import { Pulso, VIAJA, azar } from './luces.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const NB = 48, MAXP = 64;
const VS = HEAD + `
layout(location=0) in vec2 aG;
uniform mat4 VP; uniform vec4 pk[${MAXP}]; uniform float pc[${MAXP}]; uniform int npk;
uniform float jag, sharp, Hmax, ext, X0, X1, Z0, Z1, jt;
uniform float spec[${NB}];
out float vY; flat out float vCol; out float vZ; out float vH; flat out float vId;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float bandE(float y){ float b = clamp(y / Hmax, 0.0, 0.999) * ${NB}.0 - 0.5; int i = int(max(b, 0.0)); float f = clamp(b - float(i), 0.0, 1.0);
  return mix(spec[i], spec[min(i + 1, ${NB - 1})], f); }
void main(){
  vec2 xz = vec2(mix(X0, X1, aG.x), mix(Z0, Z1, aG.y));
  float H = 0.0, col = 0.0, id = 0.0; vec2 cen = xz; float rad = 1.0;
  for (int i = 0; i < ${MAXP}; i++) { if (i >= npk) break; vec4 p = pk[i]; float d = length(xz - p.xy) / p.z; if (d >= 1.0) continue;
    // aguja: perfil afilado con dientes de sierra irregulares (como los picos del vídeo)
    float s = pow(1.0 - d, sharp), j = 1.0 + jag * (vn(xz * 3.5 + vec2(float(i) * 3.7, jt)) - 0.5) * 0.5;
    float h = p.w * s * j; if (h > H) { H = h; cen = p.xy; col = pc[i]; rad = p.z; id = float(i); } }
  // extrusión: a la altura de cada banda el pico se ensancha según su energía
  float e = bandE(H); vec2 dir = xz - cen; float dl = length(dir); dir = dl > 1e-5 ? dir / dl : vec2(0.0);
  xz += dir * ext * e * rad * 0.35 * step(0.002, H);
  gl_Position = VP * vec4(xz.x, H, xz.y, 1.0);
  vY = H; vCol = col; vZ = xz.y; vH = e; vId = id;
}`;
const FS = HEAD + `
in float vY; flat in float vCol; in float vZ; in float vH; flat in float vId; uniform float ph, luz;
` + VIAJA + `
uniform float K, duty, rise, Hmax, cmode, glow, base, fog, flash, Z0, Z1, npal, thick, hiSpark, t;
uniform vec3 pal[8];
uniform float spec[${NB}];
out vec4 o;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 bandCol(float b){ // graves rojo → medios magenta/violeta → agudos azul y cian
  vec3 a = vec3(1.0, 0.16, 0.1), m = vec3(0.85, 0.2, 0.95), c = vec3(0.15, 0.45, 1.0), d = vec3(0.2, 0.95, 1.0);
  return b < 0.35 ? mix(a, m, b / 0.35) : b < 0.7 ? mix(m, c, (b - 0.35) / 0.35) : mix(c, d, (b - 0.7) / 0.3); }
void main(){
  if (vY < Hmax * 0.05) discard;   // sin anillos en el suelo
  float s = vY / Hmax * K - rise, k = floor(s), f = fract(s);
  float yc = clamp((k + rise + 0.5) / K, 0.0, 0.999);                 // banda de esta franja (fija a su altura)
  float bi = yc * ${NB}.0; int i0 = int(bi); float e = mix(spec[i0], spec[min(i0 + 1, ${NB - 1})], fract(bi));
  float fw = fwidth(s), w = clamp(duty * (thick + (1.0 - thick) * (0.45 + 1.1 * e)), 0.04, 0.95), aa = max(fw * 1.1, 0.02);
  float line = smoothstep(0.5 - w * 0.5 - aa, 0.5 - w * 0.5 + aa * 0.3, f) * (1.0 - smoothstep(0.5 + w * 0.5 - aa * 0.3, 0.5 + w * 0.5 + aa, f));
  line *= 1.0 - smoothstep(0.18, 0.5, fw);   // franjas más finas que un par de píxeles (picos lejanos): se apagan en vez de hacer ruido
  int ci = int(mod(vCol, npal)); vec3 c = cmode < 0.5 ? pal[ci] : cmode < 1.5 ? bandCol(yc) : mix(pal[ci], bandCol(yc), 0.5);
  float br = base + glow * e * 1.3 + flash;
  // chispas en las franjas altas cuando suenan los agudos
  if (hiSpark > 0.0 && yc > 0.55) br += hiSpark * e * 0.9 * step(0.8, h21(vec2(k + vId * 13.0, floor(t * 5.0 + vId))));   // la franja entera parpadea
  // pulsos de luz que suben por cada pico, cada uno a su velocidad: es lo que se mueve; la montaña casi no
  float sube = luz <= 0.0 ? 0.0 : luz * viaja(vId, 1.0 - yc, -ph * 0.28 + 400.0, 2.0, 0.05); br = br * (0.55 + 0.75 * fract(vId * 0.618)) * (luz > 0.0 ? 0.75 : 1.0) + sube * 1.5;
  float dz = clamp((vZ - Z0) / (Z1 - Z0), 0.0, 1.0), fg = mix(1.0, 0.18, pow(dz, 1.1) * fog);
  vec3 q = c * br * fg; q /= max(1.0, max(q.r, max(q.g, q.b)));   // sin quemar a blanco: conserva el color
  q = mix(q, vec3(1.0) * fg, 0.45 * clamp(sube, 0.0, 1.0)); o = vec4(q * line, 1.0);
}`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// el primer color es el más frecuente (en el vídeo, el rojo)
export const SX_PALS = {
  'Original': ['#ff2a1a', '#1e6bff', '#ff3bd0', '#19e6ff', '#7a4dff'],
  'Fuego': ['#ff3a10', '#ff8a1a', '#ffd23a', '#ff1a4a', '#c01020'],
  'Hielo': ['#19e6ff', '#1e6bff', '#bff6ff', '#5a7aff', '#ffffff'],
  'Ácido': ['#39ff14', '#ffe600', '#00e5a0', '#b4ff3a', '#ffffff'],
  'Sintetizador': ['#ff2bd6', '#7a2bff', '#00e5ff', '#ff6a3d', '#ffd400'],
  'Blanco': ['#ffffff', '#d8d8d8', '#a8c8ff', '#ffd0d0', '#ffffff'],
};
export const SX_MODES = [['peak', 'Color por pico'], ['band', 'Color por frecuencia'], ['mix', 'Mezcla']];

export class Spectrum {
  constructor(gl, R) {
    this.gl = gl; this.R = R; this.p = compile(gl, VS, FS); this.lt = 0; this.kick = 0; this.kv = 0; this.rise = 0; this.peaks = null; this.key = '';
    this.spec = new Float32Array(NB); this.sim = new Float32Array(NB); this.cam = 0;
    const NX = 260, NZ = 120, g = new Float32Array((NX + 1) * (NZ + 1) * 2); let k = 0;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { g[k++] = i / NX; g[k++] = j / NZ; }
    const idx = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null); this.nIdx = idx.length;
  }
  // campo de picos: rejilla con desorden, más densos y altos delante; cada pico escucha una zona del espectro
  layout(P) {
    const n = Math.max(6, Math.min(MAXP, Math.round(P.sxPeaks ?? 48))), seed = P.sxSeed || 1; let s = seed * 9301 + 49297;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280), cols = Math.ceil(Math.sqrt(n * 3.2)), rows = Math.ceil(n / cols);
    const pal = (SX_PALS[P.sxPal] || SX_PALS.Original).length, P0 = [];
    for (let k = 0; k < n; k++) { const ci = k % cols, ri = Math.floor(k / cols), z = 0.25 + Math.pow((ri + r() * 0.9) / rows, 1.3) * 3.2;
      const x = (-1 + (ci + 0.5 + (r() - 0.5) * 1.1) / cols * 2) * (1.1 + z * 0.55);
      const u = r(), col = u < 0.5 ? 0 : u < 0.68 ? 1 : u < 0.82 ? 2 : u < 0.94 ? 3 : 4;
      P0.push({ x, z, rad: (0.15 + r() * 0.17) * (P.sxWidth ?? 1) * (1 + z * 0.15), hb: 0.5 + r() * 0.5, band: Math.min(NB - 1, Math.floor(Math.pow(r(), 0.8) * NB)), col: col % pal, h: 0.4 + r() * 0.4, ph: r() * 6.28 }); }
    return P0;
  }
  // en silencio: música simulada (bombo a 122 BPM en los graves, voces en medios, platillos en agudos)
  simulate(t) { const beat = (t * 122 / 60) % 1, kick = Math.exp(-beat * 9), hat = Math.exp(-((t * 122 / 30) % 1) * 14);
    for (let k = 0; k < NB; k++) { const b = k / NB, nse = 0.5 + 0.5 * Math.sin(t * (1.3 + b * 4) + k * 1.7) * Math.sin(t * 0.37 + k);
      this.sim[k] = Math.min(1, (b < 0.18 ? kick * (1 - b * 3) * 0.95 : 0) + (b > 0.2 && b < 0.7 ? 0.25 + 0.45 * nse : 0.1 * nse) + (b > 0.65 ? hat * 0.7 * (b - 0.5) * 2 * (0.5 + 0.5 * nse) : 0)); }
    return [this.sim, beat < 0.05]; }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const key = [P.sxPeaks ?? 48, P.sxSeed || 1, P.sxWidth ?? 1, P.sxPal].join('|'); if (key !== this.key) { this.key = key; this.peaks = this.layout(P); }
    // espectro: el real (por bandas) o, si no suena nada, el simulado
    const live = P.spec && P.spec.length === NB ? P.spec : null; let lvl = 0; if (live) for (let k = 0; k < NB; k++) lvl = Math.max(lvl, live[k]);
    const silent = !live || lvl < 0.03, idle = P.sxIdle ?? 0.6; let simKick = false, src = live;
    if (silent && idle > 0) { const r2 = this.simulate(t); src = r2[0].map(v => v * idle); simKick = r2[1]; }
    const sens = P.sxGain ?? 1;
    for (let k = 0; k < NB; k++) { const v = src ? Math.min(1, src[k] * sens) : 0, o = this.spec[k]; this.spec[k] = o + (v - o) * Math.min(1, dt * (v > o ? 40 : 9)); }
    const lv = P.lv || [0, 0, 0, 0], kEdge = (lv[3] > 0.5 && this.kick <= 0.5) || (silent && simKick && this.kv < 0.3); this.kick = lv[3];
    this.kv = Math.max(0, this.kv - dt * 3.2); if (kEdge) this.kv = 1;
    this.rise = (this.rise + dt * (P.sxRise ?? 0) * (1 + (lv[1] || 0) * 2)) % 1; this.jt = (this.jt || 0) + dt * (P.sxBoil ?? 0.3) * 0.35; (this.pu ||= new Pulso()).paso(t, silent ? [this.spec[1], 0, 0, 0] : lv, P.sxLuzV ?? 1, P.sxBass ?? 1);
    // alturas: cada pico sigue su banda (y algo de la energía general); el bombo los hace saltar
    const react = P.sxReact ?? 1, bass = (P.sxBass ?? 1), Hm = (P.sxHeight ?? 1) * 2.6; let avg = 0; for (let k = 0; k < NB; k++) avg += this.spec[k]; avg /= NB;
    for (const p of this.peaks) { const e = this.spec[p.band], tgt = p.hb * (0.42 + 0.58 * react * Math.max(e, avg * 0.8) + 0.06 * Math.sin(t * 0.7 + p.ph)) * (1 + this.kv * 0.05 * bass + (this.spec[1] || 0) * 0.06 * bass);
      p.h += (tgt - p.h) * Math.min(1, dt * (tgt > p.h ? 12 : 0.7 + 2 * azar(p.ph))); }   // cada pico baja a su ritmo
    // cámara baja, casi a ras de los picos, con deriva lenta
    this.cam += dt * (P.sxCam ?? 0.5);
    const fov = (P.sxFov ?? 24) * Math.PI / 180, asp = W / H, eye = [Math.sin(this.cam * 0.11) * 0.5, (P.sxEye ?? 0.26) * Hm + this.kv * 0.008, -2.1 + Math.sin(this.cam * 0.07) * 0.25];
    const tgt = [Math.sin(this.cam * 0.11 + 0.6) * 0.3, (P.sxEye ?? 0.26) * Hm + 0.1 * Hm, 2.0];
    const f0 = [tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]], fl = Math.hypot(...f0), f = f0.map(v => v / fl);
    const s2 = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0], sn = Math.hypot(...s2), S = s2.map(v => v / sn), U = [S[1] * f[2] - S[2] * f[1], S[2] * f[0] - S[0] * f[2], S[0] * f[1] - S[1] * f[0]];
    const V = [S[0], U[0], -f[0], 0, S[1], U[1], -f[1], 0, S[2], U[2], -f[2], 0, -(S[0] * eye[0] + S[1] * eye[1] + S[2] * eye[2]), -(U[0] * eye[0] + U[1] * eye[1] + U[2] * eye[2]), f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2], 1];
    const tt = 1 / Math.tan(fov / 2), n = 0.1, fa = 60, Pm = [tt / asp, 0, 0, 0, 0, tt, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
    const VP = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let a = 0; for (let k = 0; k < 4; k++) a += Pm[k * 4 + j] * V[i * 4 + k]; VP[i * 4 + j] = a; }
    // dibujo: fondo negro y franjas sumando luz
    gl.bindFramebuffer(gl.FRAMEBUFFER, outT ? outT.fb : null); gl.viewport(0, 0, W, H);
    const bg = hexc(P.sxBg || '#000000'); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    const u = this.p.u; gl.useProgram(this.p.p);
    const pk = new Float32Array(MAXP * 4), pc = new Float32Array(MAXP); this.peaks.forEach((p, i) => { pk.set([p.x, p.z, p.rad * (1 + this.kv * 0.06), p.h * Hm], i * 4); pc[i] = p.col; });
    gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform4fv(u.pk, pk); gl.uniform1fv(u.pc, pc); gl.uniform1i(u.npk, this.peaks.length);
    gl.uniform1f(u.jag, P.sxJag ?? 0.6); gl.uniform1f(u.sharp, P.sxSharp ?? 1.05); gl.uniform1f(u.Hmax, Hm); gl.uniform1f(u.ext, P.sxExtrude ?? 0.8);
    gl.uniform1f(u.X0, -3.2); gl.uniform1f(u.X1, 3.2); gl.uniform1f(u.Z0, 0.0); gl.uniform1f(u.Z1, 4.2); gl.uniform1f(u.jt, this.jt);
    gl.uniform1fv(u.spec, this.spec);
    gl.uniform1f(u.K, Math.round(P.sxStripes ?? 46)); gl.uniform1f(u.duty, P.sxDuty ?? 0.46); gl.uniform1f(u.rise, this.rise); gl.uniform1f(u.thick, P.sxThick ?? 0.55);
    gl.uniform1f(u.cmode, Math.max(0, SX_MODES.findIndex(m => m[0] === (P.sxColor || 'peak')))); gl.uniform1f(u.glow, P.sxGlow ?? 1); gl.uniform1f(u.base, P.sxBase ?? 0.35);
    gl.uniform1f(u.fog, P.sxFog ?? 0.95); gl.uniform1f(u.flash, this.kv * 0.14 * (P.sxKick ?? 1)); gl.uniform1f(u.hiSpark, P.sxHigh ?? 0.6); gl.uniform1f(u.t, t); gl.uniform1f(u.ph, this.pu.ph % 400); gl.uniform1f(u.luz, (P.sxLuz ?? 1) * (1 + 0.8 * this.kv));
    const pal = (SX_PALS[P.sxPal] || SX_PALS.Original).map(hexc), pv = new Float32Array(24); pal.slice(0, 8).forEach((c, i) => pv.set(c, i * 3));
    gl.uniform3fv(u.pal, pv); gl.uniform1f(u.npal, Math.min(8, pal.length));
    gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  }
}
export const SX_NB = NB;
