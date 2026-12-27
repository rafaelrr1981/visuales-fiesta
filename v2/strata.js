// ESTRATOS: relieve de roca a ras de suelo (réplica de un vídeo de referencia), todo en la GPU:
//  1) mapa de alturas (cada fotograma): ruido fractal con deformación de dominio, estirado en horizontal,
//     cuantizado en estratos (mesetas + paredes en escalón), grietas y, opcionalmente, la cámara del móvil
//     (profundidad o brillo) como relieve;
//  2) raymarching por píxel sobre ese mapa, con sombras proyectadas reales hacia una luz rasante, grano fino de roca
//     en las normales, brillo especular y niebla;
//  3) profundidad de campo física (círculo de confusión por píxel, bokeh de 32 muestras, opcionalmente anamórfico).
import { compile, FULLSCREEN_VS } from './depth.js';
import { Pulso, VIAJA } from './luces.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const NOISE = `
float hash2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y); }
float vn3(vec2 p, float z){ float zi = floor(z), zf = fract(z); zf = zf * zf * (3.0 - 2.0 * zf);
  return mix(vn2(p + zi * vec2(37.1, 17.3)), vn2(p + (zi + 1.0) * vec2(37.1, 17.3)), zf); }
`;
// ---------- 1) mapa de alturas ----------
const FS_H = HEAD + NOISE + `
uniform vec2 hres; uniform float cx, cz, X0, Z1, tm, seed, amp, freq, stretch, rough, levels, sharp, crack, crackW, warp, src, camMix, vAsp, mirror, block, blockS;
uniform int oct; uniform sampler2D V, G;
out vec4 o;
float fbm(vec2 q, float z){ float a = 0.0, w = 0.5, s = 0.0; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 7; i++) { if (i >= oct) break; a += w * vn3(q, z + float(i) * 1.7); s += w; q = m * q; w *= rough; } return a / s; }
void main(){
  vec2 uv = gl_FragCoord.xy / hres;
  vec2 p = vec2(cx + (uv.x - 0.5) * 2.0 * X0, cz + uv.y * Z1);
  vec2 q = vec2(p.x * stretch, p.y) * freq + seed;
  q += warp * vec2(fbm(q * 0.5 + 3.1, tm * 0.7), fbm(q * 0.5 - 5.7, tm * 0.7)) * 2.0;     // deformación de dominio
  float h = fbm(q, tm);
  if (block > 0.0) { // placas: la forma grande sale de una rejilla de bloques (más anchos que altos) y el detalle se conserva
    vec2 bs = vec2(blockS * 2.6, blockS); vec2 qb = (floor(q / bs) + 0.5) * bs;
    float hb = fbm(qb, tm), hl = fbm(q * 0.999, tm);
    h = mix(h, hb + (h - hl) * 0.0 + (fbm(q * 3.1 + 9.0, tm) - 0.5) * 0.08, block); }
  h = clamp((h - 0.5) * 1.8 + 0.5, 0.0, 1.0);
  if (src > 0.5) { // la cámara como relieve (la imagen se repite en espejo a lo largo del travelling)
    float span = Z1 * 0.8 * vAsp; float u = abs(fract((p.x - cx) / span * 0.5 + 0.5) * 2.0 - 1.0);
    float v = clamp(1.0 - (p.y - cz) / (Z1 * 0.8), 0.0, 1.0);
    float g = src < 1.5 ? texture(G, vec2(u, v)).r : dot(texture(V, vec2(mirror > 0.5 ? 1.0 - u : u, v)).rgb, vec3(0.299, 0.587, 0.114));
    h = mix(h, g, camMix); }
  float ph = 0.0;
  if (levels > 0.5) { float v = h * levels; float f = fract(v); ph = f;
    h = (floor(v) + pow(f, mix(1.0, 14.0, sharp))) / levels; }                            // estratos: mesetas y paredes
  float r = 1.0 - abs(vn2(q * 2.3 + 11.0) * 2.0 - 1.0);                                    // grietas (ruido «ridged»)
  float c = smoothstep(1.0 - crackW, 1.0, r) * crack;
  o = vec4(h * amp - c * 0.06 * amp, c, ph, 1.0);
}`;
// ---------- 2) raymarching con sombras ----------
const FS_M = HEAD + NOISE + VIAJA + `
uniform float ph, luz; uniform sampler2D H; uniform vec2 res; uniform vec3 ro, fw, rt, up; uniform float tx, ty, cx, cz, X0, Z1, tFar;
uniform vec3 L, tint, bgCol; uniform float shHard, lightI, amb, spec, expo, fog, grain, grainF, steps, edgeK, t;
out vec4 o;
float hAt(vec2 xz){ vec2 u = vec2((xz.x - cx) / (2.0 * X0) + 0.5, (xz.y - cz) / Z1);
  if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) return -50.0; return texture(H, u).r; }
float gr(vec2 p){ return vn2(p) * 0.6 + vn2(p * 2.7 + 7.0) * 0.4; }
void main(){
  vec2 s = gl_FragCoord.xy / res * 2.0 - 1.0;
  vec3 rd = normalize(fw + s.x * tx * rt + s.y * ty * up);
  float tt = 0.05, tp = tt; bool hit = false; int N = int(steps);
  for (int i = 0; i < 400; i++) { if (i >= N) break; vec3 p = ro + rd * tt; float d = p.y - hAt(p.xz);
    if (d < 0.0) { hit = true; break; } tp = tt; tt += clamp(d * 0.42, 0.0025 + 0.0018 * tt, 0.25); if (tt > tFar) break; }
  if (!hit) { o = vec4(bgCol, tFar); return; }
  float a = tp, b = tt; for (int i = 0; i < 7; i++) { float m = 0.5 * (a + b); vec3 p = ro + rd * m; if (p.y - hAt(p.xz) < 0.0) b = m; else a = m; }
  tt = b; vec3 p = ro + rd * tt;
  // normal: del mapa + grano fino de roca
  float e = 2.0 * X0 / float(textureSize(H, 0).x);
  float hx = hAt(p.xz + vec2(e, 0.0)) - hAt(p.xz - vec2(e, 0.0)), hz = hAt(p.xz + vec2(0.0, e)) - hAt(p.xz - vec2(0.0, e));
  vec2 gp = p.xz * grainF; float ge = 0.35;
  float gx = gr(gp + vec2(ge, 0.0)) - gr(gp - vec2(ge, 0.0)), gz = gr(gp + vec2(0.0, ge)) - gr(gp - vec2(0.0, ge));
  vec3 n = normalize(vec3(-hx - gx * grain * e * 6.0, 2.0 * e, -hz - gz * grain * e * 6.0));
  vec4 hd = texture(H, vec2((p.x - cx) / (2.0 * X0) + 0.5, (p.z - cz) / Z1));
  // sombra proyectada hacia la luz
  float sh = 1.0, st = 0.02; vec3 so = p + n * 0.004;
  for (int i = 0; i < 56; i++) { vec3 q = so + L * st; float d = q.y - hAt(q.xz); sh = min(sh, shHard * d / st); if (sh < 0.0 || st > 4.0) break; st += clamp(d * 0.5, 0.01, 0.2); }
  sh = clamp(sh, 0.0, 1.0);
  float alb = 0.62 + 0.38 * gr(p.xz * grainF * 0.5) * (0.5 + 0.5 * grain) - hd.g * 0.7;          // grano y grietas
  alb *= 1.0 - edgeK * smoothstep(0.85, 1.0, hd.b) * 0.5;                                        // borde de cada estrato
  float dif = max(dot(n, L), 0.0) * sh;
  float sp = pow(max(dot(reflect(-L, n), -rd), 0.0), 24.0) * spec * sh;
  vec3 col = tint * (alb * (dif * lightI + amb * (0.4 + 0.6 * n.y))) + sp * tint;
  // luces que recorren el filo de cada estrato, cada una a su velocidad: la roca no se mueve
  if (luz > 0.0) { float zz = p.z * 1.6, zf = fract(zz), fl = smoothstep(0.86, 0.985, hd.b) * (1.0 - hd.g) * smoothstep(0.0, 0.3, zf) * smoothstep(1.0, 0.7, zf), nv = floor(p.y * 7.0), zg = floor(zz);
    float b = viaja(nv + zg * 13.0 + 50.0, fract(p.x * 0.16 + nv * 0.37), ph, 2.0, 0.008); col = col * 0.9 + mix(tint, vec3(1.0), 0.35) * b * fl * luz * 2.6; }
  col = mix(bgCol, col, exp(-fog * tt * tt * 0.02));
  o = vec4(col * expo, tt);
}`;
// ---------- 3) profundidad de campo ----------
const FS_DOF = HEAD + `
uniform sampler2D C; uniform vec2 res; uniform float focus, aper, aniso, maxR;
out vec4 o;
float coc(float z){ return clamp(aper * abs(1.0 / max(focus, 0.05) - 1.0 / max(z, 0.05)) * 3.0, 0.0, 1.0) * maxR; }
void main(){
  vec2 uv = gl_FragCoord.xy / res; vec4 c0 = texture(C, uv); float r0 = coc(c0.a);
  vec3 acc = c0.rgb; float ws = 1.0;
  float R = max(r0, 0.0);
  if (maxR > 0.5) for (int i = 0; i < 32; i++) {
    float fi = float(i) + 0.5, rr = sqrt(fi / 32.0) * maxR, an = fi * 2.39996;
    vec2 off = vec2(cos(an) * (1.0 + aniso), sin(an)) * rr;
    vec4 c = texture(C, uv + off / res); float rc = coc(c.a);
    float w = smoothstep(rr - 1.5, rr + 0.5, min(rc, c.a < c0.a ? rc : max(r0, rc * 0.5)));  // las muestras desenfocadas se extienden; las enfocadas no sangran
    acc += c.rgb * w; ws += w; }
  o = vec4(acc / ws, 1.0);
}`;

function hexc(h) { const n = parseInt((h || '#ffffff').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
export const SSRC = ['Ruido', 'Cámara (profundidad)', 'Cámara (brillo)'];

export class Strata {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float');
    this.pH = compile(gl, FULLSCREEN_VS, FS_H); this.pM = compile(gl, FULLSCREEN_VS, FS_M); this.pD = compile(gl, FULLSCREEN_VS, FS_DOF);
    this.lt = 0; this.cx = 0; this.cz = 0; this.tm = 0; this.kick = 0; this.flash = 0; this.lvl = 0;
  }
  T(key, w, h, filter) { const gl = this.gl, o = this[key]; if (o && o.w === w && o.h === h) return o;
    if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return (this[key] = { t, fb, w, h }); }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3];
    if (edge) { this.flash = 1; if (P.sKickLvl) this.lvl = (this.lvl + 1) % 3; } this.flash = Math.max(0, this.flash - dt * 4);
    const evo = P.sEvo ?? 0.4, ev = (f, ph) => Math.sin(t * f + ph) * evo;
    this.cx += dt * (P.sTruck ?? 0.12) * 0.45 * (1 + 0.4 * lv[1] * (P.sMid ?? 1)); (this.pu ||= new Pulso()).paso(t, lv, P.sLuzV ?? 1, P.sBass ?? 1);
    this.cz += dt * (P.sDolly ?? 0);
    this.tm += dt * (P.sMorph ?? 0.05) * 0.2;
    const gl0 = gl; gl0.disable(gl.BLEND); gl0.disable(gl.DEPTH_TEST);
    const q = P.sQual ?? 0.6, X0 = 7, Z1 = 12;
    // 1) mapa de alturas
    const hw = Math.round(1024 * Math.max(0.5, q)), hh = Math.round(hw * 0.75), Hm = this.T('hm', hw, hh, gl.LINEAR);
    { const u = this.pH.u; gl.useProgram(this.pH.p);
      gl.uniform2f(u.hres, hw, hh); gl.uniform1f(u.cx, this.cx); gl.uniform1f(u.cz, this.cz); gl.uniform1f(u.X0, X0); gl.uniform1f(u.Z1, Z1); gl.uniform1f(u.tm, this.tm);
      gl.uniform1f(u.seed, (P.sSeed || 0) * 13.7);
      gl.uniform1f(u.amp, (P.sAmp ?? 0.9) * (1 + lv[0] * (P.sBass ?? 1) * 0.05)); gl.uniform1f(u.freq, (P.sFreq ?? 0.6) * (1 + ev(0.07, 1) * 0.15));
      gl.uniform1f(u.stretch, (P.sStretch ?? 0.25) * (1 + ev(0.05, 2) * 0.3)); gl.uniform1f(u.rough, P.sRough ?? 0.55); gl.uniform1i(u.oct, Math.round(P.sOct ?? 6));
      const lvls = (P.sLevels ?? 9) * [1, 1.6, 0.6][this.lvl] * (1 + ev(0.04, 3) * 0.25);
      gl.uniform1f(u.levels, lvls); gl.uniform1f(u.sharp, P.sSharp ?? 0.75); gl.uniform1f(u.crack, P.sCrack ?? 0.4); gl.uniform1f(u.crackW, P.sCrackW ?? 0.05);
      gl.uniform1f(u.warp, P.sWarp ?? 0.35); gl.uniform1f(u.block, P.sBlock ?? 0.5); gl.uniform1f(u.blockS, P.sBlockS ?? 0.18); gl.uniform1f(u.src, Math.round(P.sSrc || 0)); gl.uniform1f(u.camMix, P.sCamMix ?? 0.85);
      gl.uniform1f(u.vAsp, R.vw / R.vh); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
      { const src = Math.round(P.sSrc || 0); R.bind(0, src > 1 ? R.video : R._v, u.V); R.bind(1, src === 1 && R.grid ? R.grid.t : R._v, u.G); }
      R.quad(this.pH, Hm, hw, hh); }
    // 2) raymarching
    const mw = Math.max(64, Math.round(W * q)), mh = Math.max(64, Math.round(H * q)), M = this.T('mt', mw, mh, gl.LINEAR);
    const camH = (P.sCamH ?? 0.95) * (P.sAmp ?? 0.9) + Math.sin(t * 0.21) * 0.03 * evo;
    const pitch = -(P.sPitch ?? 0.22) + Math.sin(t * 0.13) * 0.03 * evo, yaw = (P.sYaw || 0) + Math.sin(t * 0.09) * 0.05 * evo, roll = P.sRoll || 0;
    const fw = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    let rt = [Math.cos(yaw), 0, -Math.sin(yaw)]; let up = [fw[1] * rt[2] - fw[2] * rt[1], fw[2] * rt[0] - fw[0] * rt[2], fw[0] * rt[1] - fw[1] * rt[0]];
    if (up[1] < 0) up = up.map(v => -v);
    if (roll) { const c = Math.cos(roll), s = Math.sin(roll), r2 = rt.map((v, i) => v * c + up[i] * s), u2 = up.map((v, i) => v * c - rt[i] * s); rt = r2; up = u2; }
    const fov = (P.sFov ?? 38) * Math.PI / 180, ty = Math.tan(fov / 2), tx = ty * mw / mh;
    const az = (P.sLAz ?? 25) * Math.PI / 180 + 0.75 * Math.sin(t * 0.13) * (P.sLuz ?? 1) + ev(0.03, 4) * 0.4, el = (P.sLEl ?? 26) * Math.PI / 180 * (1 + 0.25 * Math.sin(t * 0.09 + 1));   // el sol pasea: las sombras se arrastran
    const Ld = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
    { const u = this.pM.u; gl.useProgram(this.pM.p); R.bind(0, Hm.t, u.H);
      gl.uniform2f(u.res, mw, mh); gl.uniform3f(u.ro, this.cx, camH, this.cz - 0.2); gl.uniform3fv(u.fw, fw); gl.uniform3fv(u.rt, rt); gl.uniform3fv(u.up, up);
      gl.uniform1f(u.tx, tx); gl.uniform1f(u.ty, ty); gl.uniform1f(u.cx, this.cx); gl.uniform1f(u.cz, this.cz); gl.uniform1f(u.X0, X0); gl.uniform1f(u.Z1, Z1); gl.uniform1f(u.tFar, Z1);
      gl.uniform3fv(u.L, Ld); gl.uniform3fv(u.tint, hexc(P.sTint || '#ffffff')); gl.uniform3fv(u.bgCol, hexc(P.sBg || '#000000'));
      gl.uniform1f(u.shHard, P.sShadow ?? 24); gl.uniform1f(u.lightI, (P.sLight ?? 2) * (1 + this.flash * (P.sKick ?? 1) * 0.15)); gl.uniform1f(u.amb, P.sAmb ?? 0.08);
      gl.uniform1f(u.spec, P.sSpec ?? 0.25); gl.uniform1f(u.expo, P.sExpo ?? 1); gl.uniform1f(u.fog, P.sFog ?? 0.35);
      gl.uniform1f(u.grain, (P.sGrain ?? 0.6) * (1 + 0.2 * lv[2] * (P.sHigh ?? 1))); gl.uniform1f(u.grainF, P.sGrainF ?? 42); gl.uniform1f(u.steps, Math.round(100 + 140 * q));
      gl.uniform1f(u.edgeK, P.sEdge ?? 0.5); gl.uniform1f(u.ph, this.pu.ph * 0.12); gl.uniform1f(u.luz, (P.sLuz ?? 1) * (1 + 1.2 * this.flash)); gl.uniform1f(u.t, t);
      R.quad(this.pM, M, mw, mh); }
    // 3) profundidad de campo → salida
    { const u = this.pD.u; gl.useProgram(this.pD.p); R.bind(0, M.t, u.C);
      gl.uniform2f(u.res, W, H); gl.uniform1f(u.focus, (P.sFocus ?? 2.2) + ev(0.06, 5) * 0.4); gl.uniform1f(u.aper, P.sAper ?? 0.32);
      gl.uniform1f(u.aniso, P.sAniso ?? 0.4); gl.uniform1f(u.maxR, (P.sAper ?? 0.32) > 0 ? H * 0.03 * Math.min(2, (P.sAper ?? 0.32) * 2) : 0);
      R.quad(this.pD, outT, W, H); }
  }
}
