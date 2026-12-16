// SINTETIZADOR DE VÍDEO: patrones de interferencia al estilo de los sintetizadores analógicos de vídeo (LZX, Vidiot):
//  · un campo de FORMA lento (osciladores en x, y, radial, ruido y química de reacción-difusión, pasados por un
//    plegador de onda) que dibuja las figuras grandes;
//  · una PORTADORA de líneas finas cuya fase se dobla con esa forma: de ahí salen las curvas paralelas y, con una
//    segunda portadora casi igual, el moiré (el batido entre las dos);
//  · LLAVE y COLORIZADOR: la forma recorta zonas (dentro/fuera/borde) y un degradado de 4 colores las pinta; el
//    desfase por canal da el arcoíris fino en los bordes de cada línea;
//  · REALIMENTACIÓN en coma flotante (estelas sin escalones) con zoom, giro, desplazamiento y giro de tono.
// Las líneas se suavizan con la derivada de su fase: cuando son más finas que un píxel se funden en su valor medio,
// así el moiré es el del dibujo y no el de la pantalla.
import { compile, FULLSCREEN_VS } from './depth.js';
import { SYN_PARAMS } from './presets.js';
import { Pulso, VIAJA } from './luces.js';

const FS = `#version 300 es
precision highp float;
uniform sampler2D FB, RD;
uniform vec2 res, drift, fbShift;
uniform float t, px, zoom, rot, kal, mirX, mirY, polar, warp, warpSc;
uniform vec4 shF, shA;
uniform float fold, shSp, rdAmt, skew;
uniform float lFreq, lAng, lDepth, lSharp, lSp, lAmt, fringe, mo, moDf, moAng, lCurve;
uniform float key, keySoft, outAmt, outL, edge, shade;
uniform vec3 c1, c2, c3, c4, bgc;
uniform float hueOff, colS, colL, bright, gam, sat;
uniform float fb, fbZoom, fbRot, fbHue, fbMode, scan, scanF, grain, kick, luz, lph;
out vec4 o;
` + VIAJA + `
#define PI 3.14159265
#define TAU 6.2831853
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; } return s; }
mat2 R2(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec3 grad(float u){ float x = fract(u) * 4.0, k = floor(x), f = smoothstep(0.0, 1.0, fract(x));
  vec3 a = k < 1.0 ? c1 : k < 2.0 ? c2 : k < 3.0 ? c3 : c4, b = k < 1.0 ? c2 : k < 2.0 ? c3 : k < 3.0 ? c4 : c1; return mix(a, b, f); }
vec3 hrot(vec3 c, float a){ const mat3 toY = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toR = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703); vec3 y = toY * c; y.yz = R2(a) * y.yz; return toR * y; }
// línea de fase phi suavizada: anchura ww (0,25 = mitad encendida), dureza sh
float line(float phi, float ww, float sh){ float d = abs(fract(phi + 0.5) - 0.5), w = fwidth(phi) + 1e-5;
  float soft = mix(0.22, 0.6 * w, sh); float v = 1.0 - smoothstep(ww - soft, ww + soft, d);
  return mix(v, 2.0 * ww, smoothstep(0.3, 0.75, w)); }
void main(){
  vec2 f = gl_FragCoord.xy, uv = f / res;
  vec2 p = (f - 0.5 * res) / res.y * 2.0;
  p = R2(rot) * p / zoom + drift * t;
  if (kal >= 2.0) { float a = atan(p.y, p.x), r = length(p), sg = TAU / kal; a = mod(a, sg); a = abs(a - sg * 0.5); p = r * vec2(cos(a), sin(a)); }
  if (mirX > 0.5) p.x = abs(p.x);
  if (mirY > 0.5) p.y = abs(p.y);
  p = mix(p, vec2(atan(p.y, p.x) / PI, length(p)), polar);
  p += warp * (vec2(fbm(p * warpSc + t * 0.03), fbm(p * warpSc + 7.1 - t * 0.027)) - 0.47);
  // FORMA
  float ts = t * shSp * 0.45, r = length(p);   // la forma respira despacio
  float S = shA.x * sin(TAU * shF.x * p.x + ts + skew * p.y * 3.0) + shA.y * sin(TAU * shF.y * p.y + ts * 0.73 + skew * p.x * 2.0)
          + shA.z * sin(TAU * shF.z * r - ts * 1.1) + shA.w * (fbm(p * shF.w + vec2(ts * 0.11, -ts * 0.07)) * 2.0 - 0.94);
  if (rdAmt > 0.0) S += rdAmt * (texture(RD, p * 0.25 + 0.5).g * 3.0 - 0.6);
  if (fold > 0.0) S = sin(S * (1.0 + fold) * 1.5708); else S = clamp(S, -1.4, 1.4);
  // PORTADORA de líneas (fase doblada por la forma); por canal, un poco desfasada (arcoíris fino)
  vec2 dir = vec2(cos(lAng), sin(lAng)), dir2 = R2(moAng) * dir;
  float bend = lCurve * dot(p, p);
  float base = lFreq * (dot(p, dir) + bend) + lDepth * S + t * lSp * 0.4;
  float base2 = lFreq * (1.0 + moDf) * (dot(p, dir2) + bend) + lDepth * S * 0.85 + t * lSp * 0.43;
  float ww = mix(0.25, 0.11, lSharp);
  vec3 L;
  for (int c = 0; c < 3; c++) { float off = fringe * (float(c) - 1.0) * 0.16;
    float v = line(base + off, ww, lSharp);
    if (mo > 0.0) v = mix(v, v * line(base2 + off * 1.1, ww, lSharp) * 1.6, mo);
    L[c] = v; }
  float Lm = (L.r + L.g + L.b) / 3.0;
  // LLAVE y COLOR
  float ks = max(keySoft, 0.004), k = smoothstep(key - ks, key + ks, S);
  float u = hueOff + colS * (S * 0.5 + 0.5) + colL * Lm;
  float sh = mix(1.0, smoothstep(-1.1, 1.1, S) * 1.25, shade);   // la forma da volumen (brillo de tubo, cromado)
  vec3 inside = grad(u) * mix(vec3(1.0), L, lAmt) * sh;
  vec3 outside = grad(u + 0.5) * outAmt * mix(vec3(1.0), L, outL);
  vec3 col = mix(outside, inside, k);
  col += grad(u + 0.25) * edge * exp(-pow((S - key) / max(ks * 2.5, 0.025), 2.0)) * 1.4;
  col += bgc * (1.0 - k);
  col *= bright * (1.0 + kick * 0.25);
  col = pow(max(col, 0.0), vec3(gam));
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, sat);
  // LUCES: cuentas que corren por cada línea de la portadora, cada una a su velocidad; el dibujo se queda y la luz viaja
  if (luz > 0.0) { float ln = floor(base + 0.5), w0 = fwidth(base), al = dot(p, vec2(-dir.y, dir.x)) * 0.22 + 0.5, dl = (base - ln) / max(w0, 1e-4) / max(px * 2.2, 1.2);
    float b = viaja(ln + 300.0, al, lph * (fract(ln * 0.37) > 0.5 ? 1.0 : -1.0) + 500.0, 2.0, 0.006) * exp(-dl * dl) * (1.0 - smoothstep(0.12, 0.4, w0)) * (0.15 + 0.85 * k);
    col = col * 0.86 + mix(grad(u) / max(0.15, max(grad(u).r, max(grad(u).g, grad(u).b))), vec3(1.0), 0.55) * b * luz * 2.0; }
  // REALIMENTACIÓN
  if (fb > 0.0) { vec2 q = (uv - 0.5) * vec2(res.x / res.y, 1.0); q = R2(fbRot) * q / fbZoom + fbShift * 0.01;
    vec3 pv = hrot(texture(FB, q / vec2(res.x / res.y, 1.0) + 0.5).rgb, fbHue) * fb;
    col = fbMode < 0.5 ? mix(col, pv, fb * 0.85) : fbMode < 1.5 ? max(col, pv) : col + pv * 0.6; }
  if (scan > 0.0) col *= 1.0 - scan * 0.5 * (1.0 + cos(TAU * f.y / max(scanF * px, 1.5)));
  col += (h21(f + fract(t) * 91.0) - 0.5) * grain;
  o = vec4(max(col, 0.0), 1.0); }`;

// química de reacción-difusión (Gray-Scott) para texturas orgánicas (coral, piel de leopardo, mármol)
const FS_RD = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; uniform float F, Kk, seed, init; out vec4 o;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){ vec2 f = gl_FragCoord.xy, e = 1.0 / res, uv = f * e;
  if (init > 0.5) { float b = step(0.93, h21(floor(f / 3.0) + seed)); o = vec4(1.0, b, 0.0, 1.0); return; }
  vec2 c = texture(S, uv).rg, l = -c;
  l += 0.2 * (texture(S, uv + vec2(e.x, 0.0)).rg + texture(S, uv - vec2(e.x, 0.0)).rg + texture(S, uv + vec2(0.0, e.y)).rg + texture(S, uv - vec2(0.0, e.y)).rg);
  l += 0.05 * (texture(S, uv + e).rg + texture(S, uv - e).rg + texture(S, uv + vec2(e.x, -e.y)).rg + texture(S, uv - vec2(e.x, -e.y)).rg);
  float a = c.r, b = c.g, abb = a * b * b;
  o = vec4(clamp(a + 1.0 * l.r - abb + F * (1.0 - a), 0.0, 1.0), clamp(b + 0.5 * l.g + abb - (Kk + F) * b, 0.0, 1.0), 0.0, 1.0); }`;
const FS_CP = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; out vec4 o; void main(){ o = vec4(texture(S, gl_FragCoord.xy / res).rgb, 1.0); }`;

// fuentes de música para cada mando
export const SY_SRC = [['—', 'Sin música'], ['G', 'Graves'], ['M', 'Medios'], ['A', 'Agudos'], ['B', 'Bombo'], ['L1', 'Onda lenta'], ['L2', 'Onda rápida'], ['D', 'Deriva']];
const hexv = h => { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => c * c); };

export class VideoSynth {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float');
    this.p = compile(gl, FULLSCREEN_VS, FS); this.pr = compile(gl, FULLSCREEN_VS, FS_RD); this.pc = compile(gl, FULLSCREEN_VS, FS_CP);
    this.qv = gl.createVertexArray(); this.cur = 0; this.tt = 0; this.kenv = 0; this.k0 = 0; this.drv = [0, 0]; this.eff = {};
  }
  tex(W, H, fmt, filt) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, W, H);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, fb }; }
  targets(W, H) { const gl = this.gl; if (this.F && this.w === W && this.h === H) return;
    if (this.F) this.F.forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.fb); });
    this.F = [0, 1].map(() => this.tex(W, H, gl.RGBA16F, gl.LINEAR)); this.w = W; this.h = H; }
  // química: 256×256, varios pasos por fotograma
  rd(P, dt) { const gl = this.gl, N = 256;
    if (!this.RDt) { this.RDt = [0, 1].map(() => this.tex(N, N, gl.RGBA16F, gl.LINEAR)); this.rdc = 0; this.rdInit = true; }
    const u = this.pr.u; gl.useProgram(this.pr.p); gl.bindVertexArray(this.qv);
    const steps = this.rdInit ? 1 : Math.round(4 + 12 * Math.min(1, P.syRdSp ?? 0.5));
    for (let i = 0; i < steps; i++) { const s = this.RDt[this.rdc], d = this.RDt[1 - this.rdc];
      this.R.bind(0, s.t, u.S); gl.uniform2f(u.res, N, N); gl.uniform1f(u.F, P.syRdF ?? 0.037); gl.uniform1f(u.Kk, P.syRdK ?? 0.06); gl.uniform1f(u.seed, Math.random() * 100); gl.uniform1f(u.init, this.rdInit ? 1 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb); gl.viewport(0, 0, N, N); gl.drawArrays(gl.TRIANGLES, 0, 3); this.rdc = 1 - this.rdc; this.rdInit = false; }
  }
  // valor efectivo de cada mando: base + música/ondas (rango: media vuelta del mando por unidad)
  mods(P, dt, defs) {
    const lv = P.lv || [0, 0, 0, 0], T = this.tt;
    this.drv[0] += (Math.random() - 0.5) * dt * 0.8; this.drv[0] *= Math.exp(-dt * 0.3); this.drv[1] += (this.drv[0] - this.drv[1]) * Math.min(1, dt * 0.8);
    const ev = this.ev ||= [0, 0, 0]; for (let i = 0; i < 3; i++) ev[i] += (lv[i] - ev[i]) * (1 - Math.exp(-dt / (lv[i] > ev[i] ? 0.03 : 0.45)));   // entra en el golpe, cae despacio y empuja menos
    const src = [0, ev[0] * 0.65, ev[1] * 0.65, ev[2] * 0.65, this.kenv * 0.7, 0.5 + 0.5 * Math.sin(T * 0.21), 0.5 + 0.5 * Math.sin(T * 1.3), Math.max(-1, Math.min(1, this.drv[1] * 3))];
    const M = P.syMod || {}, e = this.eff;
    for (const d of defs) { let v = P[d.k] ?? d.d; const m = M[d.k]; if (m && m[0]) v += (m[1] || 0) * src[m[0]] * (d.max - d.min) * 0.5; e[d.k] = d.step ? v : Math.max(d.min, Math.min(d.max, v)); }
    return e;
  }
  draw(P, W, H, t, outT) {
    const gl = this.gl, lv = P.lv || [0, 0, 0, 0], defs = SYN_PARAMS, dt = Math.min(0.1, Math.max(0, t - (this.lt ?? t))); this.lt = t;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (this.preset !== P.name) { this.preset = P.name; if (this.F) this.F.forEach(x => { gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }); this.rdInit = true; }
    this.targets(W, H);
    const edge = lv[3] > 0.5 && this.k0 <= 0.5; this.k0 = lv[3]; this.kenv = Math.max(this.kenv * Math.exp(-dt * 5), edge ? 1 : 0);
    const e = this.mods(P, dt, defs); this.tt += dt * (e.sySpeed ?? 1);
    if ((e.syRd ?? 0) > 0) this.rd(e, dt);
    const u = this.p.u, s = this.F[this.cur], d = this.F[1 - this.cur], D = Math.PI / 180;
    gl.useProgram(this.p.p); this.R.bind(0, s.t, u.FB); if (this.RDt) this.R.bind(1, this.RDt[this.rdc].t, u.RD);
    const f1 = (k, v) => gl.uniform1f(u[k], v);
    gl.uniform2f(u.res, W, H); f1('t', this.tt); f1('px', Math.max(0.5, Math.min(W, H) / 1080));
    f1('zoom', e.syZoom); f1('rot', (e.syRot + this.tt * e.syRotSp) * D); f1('kal', Math.round(e.syKal)); f1('mirX', e.syMirX); f1('mirY', e.syMirY); f1('polar', e.syPolar); f1('warp', e.syWarp); f1('warpSc', e.syWarpSc);
    gl.uniform2f(u.drift, e.syDriftX * 0.05, e.syDriftY * 0.05);
    gl.uniform4f(u.shF, e.syFx, e.syFy, e.syFr, e.syNs); gl.uniform4f(u.shA, e.syAx, e.syAy, e.syAr, e.syAn); f1('fold', e.syFold); f1('shSp', e.syShSp); f1('rdAmt', e.syRd ?? 0); f1('skew', e.sySkew);
    f1('lFreq', e.syLines); f1('lAng', e.syLAng * D); f1('lDepth', e.syLDepth); f1('lSharp', e.syLSharp); f1('lSp', e.syLSp); f1('lAmt', e.syLAmt); f1('fringe', e.syFringe); f1('lCurve', e.syLCurve);
    f1('mo', e.syMo); f1('moDf', e.syMoDf); f1('moAng', e.syMoAng * D);
    f1('key', e.syKey); f1('keySoft', e.syKeySoft); f1('outAmt', e.syOut); f1('outL', e.syOutL); f1('edge', e.syEdge); f1('shade', e.syShade ?? 0.5);
    for (const [k, h] of [['c1', P.syC1], ['c2', P.syC2], ['c3', P.syC3], ['c4', P.syC4], ['bgc', P.syBg]]) gl.uniform3fv(u[k], hexv(h));
    f1('hueOff', e.syHue + this.tt * e.syHueSp); f1('colS', e.syColS); f1('colL', e.syColL); f1('bright', e.syBright); f1('gam', e.syGamma); f1('sat', e.sySat);
    f1('fb', e.syFb); f1('fbZoom', e.syFbZoom); f1('fbRot', e.syFbRot * D); f1('fbHue', e.syFbHue); f1('fbMode', Math.round(e.syFbMode)); gl.uniform2f(u.fbShift, e.syFbX, e.syFbY);
    f1('scan', e.syScan); f1('scanF', e.syScanF); f1('grain', e.syGrain); f1('kick', this.kenv * (P.syKickFlash ?? 0.5)); (this.pu ||= new Pulso()).paso(this.tt, lv, P.syLuzV ?? 1, 1); f1('lph', (this.pu.ph * 0.09) % 400); f1('luz', (P.syLuz ?? 1) * (1 + 0.8 * this.kenv));
    gl.bindVertexArray(this.qv); this.R.quad(this.p, d, W, H);
    this.cur = 1 - this.cur;
    gl.useProgram(this.pc.p); this.R.bind(0, d.t, this.pc.u.S); gl.uniform2f(this.pc.u.res, W, H); this.R.quad(this.pc, outT, W, H); gl.bindVertexArray(null);
  }
}
