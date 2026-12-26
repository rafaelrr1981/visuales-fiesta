// ROSTRO 3D: relieve de líneas de exploración (tipo Rutt-Etra) extruidas como cortinas, sobre una imagen fija o un clip
// de unos segundos capturado de la cámara (al detectar un rostro a la distancia elegida), de una foto o de un vídeo,
// reproducido en bucle infinito. Después, señal analógica: aberración cromática, iridiscencia, temblor y ruido VHS.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Pulso, VIAJA } from './luces.js';

const FS_CAP = `#version 300 es
precision highp float;
uniform sampler2D V, G; uniform vec2 res; uniform vec4 crop; uniform float mirror, hasG;
out vec4 o;
void main(){
  vec2 st = gl_FragCoord.xy / res;                       // st.y = 0 arriba de la imagen (igual que la textura de vídeo)
  vec2 src = crop.xy + st * crop.zw;
  float p = hasG > 0.5 ? texture(G, vec2(mirror > 0.5 ? 1.0 - src.x : src.x, src.y)).r : 1.0;
  o = vec4(texture(V, src).rgb, p);
}`;
const VS_WALL = `#version 300 es
precision highp float; precision highp sampler2DArray;
layout(location=0) in vec3 a;                               // a.x a lo largo de la línea, a.y qué línea, a.z 0 abajo / 1 arriba
uniform sampler2DArray S; uniform mat4 MVP; uniform vec2 texel;
uniform float lA, lB, mAB, t, amp, gam, sm, depthMix, maskA, bgThr, wave, waveF, waveS, inv, dir, imgAsp, mirror, jitter, base, kickJ, slab;
out float vS; out float vH; out float vM; out float vL; uniform float ph, luz, nLin;
` + VIAJA + `
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec4 smp(vec2 st){ return mix(texture(S, vec3(st, lA)), texture(S, vec3(st, lB)), mAB); }
void main(){
  vec2 st = dir < 0.5 ? a.xy : a.yx;
  vec4 c = smp(st);
  if (sm > 0.01) { vec2 o = texel * sm * 2.5; vec4 acc = c * 2.0; float w = 2.0;
    for (int i = 0; i < 8; i++) { float an = float(i) * 0.785398; vec2 d = vec2(cos(an), sin(an)) * o * (1.0 + float(i & 1)); acc += smp(st + d); w += 1.0; }
    c = acc / w; }
  float L = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  float hv = mix(pow(max(L, 0.0), gam), c.a, depthMix); if (inv > 0.5) hv = 1.0 - hv;
  float m = mix(1.0, smoothstep(0.45, 0.55, c.a), maskA) * (bgThr > 0.0 ? smoothstep(bgThr, bgThr + 0.06, L) : 1.0);
  // ondas en las zonas oscuras (el fondo se vuelve zigzag) y temblor de base de tiempos por línea
  float lw = a.y * 97.0;
  float zz = a.x * waveF + t * waveS * 0.3 + a.y * 1.5; float tri = abs(fract(zz) - 0.5) * 2.0;
  hv += wave * 0.3 * (1.0 - smoothstep(0.15, 0.6, L)) * (smoothstep(0.0, 1.0, tri) - 0.5);
  float zt = (base + max(hv, 0.0) * amp) * m;
  vec3 P = vec3((st.x - 0.5) * imgAsp, 0.5 - st.y, a.z > 0.5 ? zt : -slab * m);
  P.x += (jitter * 0.0015 + kickJ * 0.012) * (h1(floor(lw) + floor(t * 24.0)) - 0.5) * (dir < 0.5 ? 1.0 : 0.0);
  P.y += (jitter * 0.0015 + kickJ * 0.012) * (h1(floor(lw) + floor(t * 24.0)) - 0.5) * (dir < 0.5 ? 0.0 : 1.0);
  if (mirror > 0.5) P.x = -P.x;
  gl_Position = MVP * vec4(P, 1.0);
  vS = a.z; vH = clamp(hv, 0.0, 1.0); vM = m;
  // luces que recorren la cresta de cada línea y encienden la cortina que cuelga de ellas
  vL = luz <= 0.0 ? 0.0 : luz * viaja(floor(a.y * nLin), a.x, ph, 2.0, 0.013);
}`;
const FS_WALL = `#version 300 es
precision highp float;
in float vS; in float vH; in float vM; in float vL; uniform float luz;
uniform vec3 cBot, cTop, cLine; uniform float lineW, curt, fall, bright, dens;
out vec4 o;
void main(){
  if (vM < 0.25) discard;
  float fw = fwidth(vS) + 1e-5, d = (1.0 - vS) / fw;
  float line = exp(-d * d / (lineW * lineW)) + 0.12 * exp(-d * d / (lineW * lineW * 6.0));
  vec3 wall = mix(cBot, cTop, pow(vS, fall)) * (0.55 + 0.6 * vH);
  float aw = curt * vM * mix(0.06, 0.6, pow(vS, fall * 0.6));
  vec3 col = (wall * aw + cLine * line * vM * bright * dens) * (luz > 0.0 ? 0.7 : 1.0) + vL * vM * (mix(cTop, cLine, 0.7) * line * 2.2 + cTop * pow(vS, 2.5) * 0.7 * aw);
  o = vec4(col, clamp(aw + line * vM, 0.0, 1.0));
}`;
const FS_POST = `#version 300 es
precision highp float;
uniform sampler2D Sc; uniform vec2 res; uniform float t, aber, iris, vhs, jitter, glow, scan, kickG, gain; uniform vec3 cBg, cIrA, cIrB;
out vec4 o;
float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / res; float row = floor(gl_FragCoord.y / 2.0);
  // temblor horizontal por renglón (base de tiempos de un vídeo analógico) y tirón con el bombo
  float jx = jitter * 0.0035 * (vn(vec2(row * 0.07, t * 9.0)) - 0.5) + kickG * 0.04 * step(0.75, h2(vec2(floor(row / 18.0), floor(t * 20.0)))) * (h2(vec2(row, t)) - 0.5);
  vec2 q = uv + vec2(jx, 0.0);
  float ab = aber * 1.6 / res.x * (res.x / 720.0);
  vec4 s0 = texture(Sc, q);
  vec3 c = vec3(texture(Sc, q + vec2(ab, 0.0)).r, s0.g, texture(Sc, q - vec2(ab, 0.0)).b);
  // halo
  vec3 g = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; vec2 d = vec2(cos(a), sin(a)) * (4.0 + 4.0 * float(i & 1)) / res; g += texture(Sc, q + d).rgb; }
  c += glow * g / 8.0 * 0.6;
  // iridiscencia: las líneas finas alternan entre dos tonos (cian ↔ magenta) como un muaré
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  float ph = sin(gl_FragCoord.y * 0.9 + gl_FragCoord.x * 0.35 + l * 9.0 + t * 2.0) * 0.5 + 0.5;
  c = mix(c, mix(cIrA, cIrB, ph) * (0.35 + 1.1 * l), iris * smoothstep(0.12, 0.6, l));
  // ruido de croma en renglones y rayitas de cinta en las zonas negras
  vec3 cn = vec3(h2(vec2(floor(gl_FragCoord.x / 3.0), row + floor(t * 30.0))), h2(vec2(floor(gl_FragCoord.x / 4.0) + 7.0, row + floor(t * 30.0))), h2(vec2(floor(gl_FragCoord.x / 3.0) + 3.0, row * 1.3 + floor(t * 30.0)))) - 0.5;
  c += cn * vhs * 0.22 * smoothstep(0.05, 0.5, l);
  float dash = step(1.0 - vhs * 0.004, h2(vec2(floor(gl_FragCoord.x / (5.0 + 14.0 * h2(vec2(row, 3.0)))), row + floor(t * 12.0) * 31.0)));
  c += dash * mix(vec3(0.9, 0.2, 0.3), vec3(0.2, 0.9, 0.8), h2(vec2(row, floor(t * 12.0)))) * 0.5 * (1.0 - smoothstep(0.1, 0.4, l));
  c *= 1.0 - scan * 0.18 * step(1.0, mod(gl_FragCoord.y, 3.0));
  c = cBg * (1.0 - s0.a) * 0.9 + c * gain;
  c *= 1.0 - 0.3 * pow(length(uv - 0.5) * 1.3, 2.5);
  o = vec4(c, 1.0);
}`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// paletas: fondo, pie de la cortina, cabeza de la cortina, línea, iridiscencia A, iridiscencia B
export const FA_PALS = {
  'Violeta': ['#07001a', '#14003a', '#6a2dff', '#f3eaff', '#5ef2ff', '#ff4fd8'],
  'Iridiscente': ['#050010', '#120030', '#7a3cff', '#e8fbff', '#36e6ff', '#ff3fd0'],
  'Cian': ['#00060c', '#001826', '#0a9fd0', '#e8ffff', '#00f0ff', '#2f74ff'],
  'Ámbar': ['#0a0400', '#1c0900', '#c8620e', '#fff0d8', '#ffd23a', '#ff3b1f'],
  'Fósforo': ['#000a03', '#001a08', '#18a040', '#e8ffe8', '#b6ff3d', '#3dffb0'],
  'Rosa': ['#0c0008', '#26001a', '#c0287f', '#ffeaf6', '#ff9ad8', '#7a5cff'],
};

function mul(a, b) { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; }
function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
function rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }

export class FaceScan {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    this.pC = compile(gl, FULLSCREEN_VS, FS_CAP); this.pW = compile(gl, VS_WALL, FS_WALL); this.pP = compile(gl, FULLSCREEN_VS, FS_POST);
    this.CW = 360; this.CH = 480; this.MAX = 120; this.frames = 0; this.cap = null; this.live = true; this.lt = 0; this.kick = 0; this.kickG = 0; this.orb = 0;
    this.crop = [0, 0, 1, 1]; this.loopT = 0; this.onDone = null;
    this.fb = gl.createFramebuffer(); this.vao = gl.createVertexArray(); this.capas = 0;
  }
  // un clip capturado es del usuario: mientras lo haya, no se suelta la memoria (memoria.js)
  get ocupado() { return !this.live; }
  // en directo basta una imagen; un clip ocupa las que dure. Antes se reservaban siempre las 120 (83 MB)
  aloja(n) { if (this.capas === n) return; const gl = this.gl; if (this.arr) gl.deleteTexture(this.arr); this.capas = n; const t = this.arr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, this.CW, this.CH, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); }
  // captura: n fotogramas a fps, recortando el rectángulo crop (coordenadas normalizadas del vídeo, origen arriba a la izquierda)
  capture(crop, seconds, still, fps = 20) {
    const n = still ? 1 : Math.max(2, Math.min(this.MAX, Math.round(seconds * fps)));
    this.cap = { n, i: 0, fps, next: 0 }; this.crop = crop || [0, 0, 1, 1]; this.live = false; this.frames = 0; this.still = !!still;
  }
  goLive() { this.live = true; this.cap = null; this.crop = [0, 0, 1, 1]; }
  writeLayer(layer, P) {
    const gl = this.gl, R = this.R;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.arr, 0, layer);
    gl.viewport(0, 0, this.CW, this.CH); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const u = this.pC.u; gl.useProgram(this.pC.p); R.bind(0, R.video, u.V); R.bind(1, R.grid ? R.grid.t : R.video, u.G);
    // el recorte se ajusta a 3:4 sin deformar
    let [x, y, w, h] = this.crop; const va = (R.vw || 1) / (R.vh || 1), want = (this.CW / this.CH) / va;
    if (w / h > want) { const nw = h * want; x += (w - nw) / 2; w = nw; } else { const nh = w / want; y += (h - nh) / 2; h = nh; }
    gl.uniform2f(u.res, this.CW, this.CH); gl.uniform4f(u.crop, x, y, w, h); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.hasG, R.grid ? 1 : 0);
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  copyLayer(a, b) {
    const gl = this.gl; if (!this.fb2) this.fb2 = gl.createFramebuffer();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb2); gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.arr, 0, a);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.arr); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, b, 0, 0, this.CW, this.CH);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  }
  mesh(nL, nP) {
    if (this.mN === nL && this.mP === nP) return; this.mN = nL; this.mP = nP;
    const gl = this.gl, v = new Float32Array(nL * nP * 2 * 3);
    let k = 0; for (let i = 0; i < nL; i++) { const y = (i + 0.5) / nL; for (let j = 0; j < nP; j++) { const x = j / (nP - 1); v.set([x, y, 0, x, y, 1], k); k += 6; } }
    const idx = n => { const a = new Uint32Array(nL * (nP - 1) * 6); let m = 0;
      for (let ii = 0; ii < nL; ii++) { const i = n ? nL - 1 - ii : ii; for (let j = 0; j < nP - 1; j++) { const b = (i * nP + j) * 2; a.set([b, b + 1, b + 2, b + 2, b + 1, b + 3], m); m += 6; } } return a; };
    if (!this.vb) { this.vb = gl.createBuffer(); this.ib = [gl.createBuffer(), gl.createBuffer()]; this.wvao = gl.createVertexArray(); }
    gl.bindVertexArray(this.wvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.bindVertexArray(null);
    for (let n = 0; n < 2; n++) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib[n]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx(n), gl.STATIC_DRAW); }
    this.nIdx = nL * (nP - 1) * 6;
  }
  target(W, H) {
    const gl = this.gl; if (this.sc && this.sc.w === W && this.sc.h === H) return this.sc;
    if (this.sc) { gl.deleteTexture(this.sc.t); gl.deleteFramebuffer(this.sc.fb); gl.deleteRenderbuffer(this.sc.d); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    return (this.sc = { t, fb, d, w: W, h: H });
  }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3];
    if (edge && (P.faKick ?? 1) > 0) this.kickG = (P.faKick ?? 1); this.kickG = Math.max(0, this.kickG - dt * 4);
    // 1) captura en curso, o imagen en vivo en la capa 0
    this.aloja(this.cap ? this.cap.n : this.live ? 1 : this.capas);
    if (this.cap) { const c = this.cap; if (c.t0 == null) c.t0 = t;
      // en tiempo real: si la pantalla va lenta, el mismo fotograma ocupa varias capas y el clip dura lo pedido
      const due = Math.min(c.n, Math.floor((t - c.t0) * c.fps) + 1);
      if (c.i < due) { this.writeLayer(c.i, P); c.i++; while (c.i < due) { this.copyLayer(c.i - 1, c.i); c.i++; } this.frames = c.i; }
      if (c.i >= c.n) { this.cap = null; this.loopT = 0; this.onDone && this.onDone(this.frames); } }
    else if (this.live) { this.writeLayer(0, P); this.frames = 1; }
    // 2) fotograma del bucle (ida y vuelta, o repetición), con mezcla entre capas vecinas
    const n = Math.max(1, this.frames), fps = 20 * (P.faSpeed ?? 1);
    this.loopT += dt * fps; let f;
    if (n === 1) f = 0; else if ((P.faLoop || 0) < 0.5) { const per = 2 * (n - 1), x = this.loopT % per; f = x < n - 1 ? x : per - x; } else f = this.loopT % n;
    const lA = Math.floor(f) % n, lB = Math.min(n - 1, lA + 1), mAB = (P.faLoop || 0) < 0.5 || lA + 1 < n ? f - Math.floor(f) : 0;
    // 3) geometría y cámara
    const nL = Math.round(P.faLines ?? 110), nP = 300; this.mesh(nL, nP);
    this.orb += dt * (P.faOrbit ?? 0.05) * 0.8;
    const sway = (P.faSway ?? 0.2) * 0.12, D = Math.PI / 180;
    const yaw = (P.faYaw ?? -30) * D + this.orb + sway * Math.sin(t * 0.37), pitch = (P.faPitch ?? 50) * D + sway * 0.6 * Math.sin(t * 0.29 + 1), roll = (P.faRoll ?? 30) * D;
    const model = mul(rotZ(roll), mul(rotX(-pitch), rotY(yaw)));
    const view = trans((P.faPanX || 0) * 0.5, (P.faPanY || 0) * 0.5, -(P.faDistC ?? 1.6));
    const proj = persp((P.faFov2 ?? 45) * D, W / H, 0.05, 20);
    const MVP = mul(proj, mul(view, model));
    // orden de dibujo: de la línea más lejana a la más cercana (cortinas translúcidas bien superpuestas)
    const MV = mul(view, model), zAt = y => MV[2] * 0 + MV[6] * y + MV[14];
    const dir = (P.faDir || 0) > 0.5, yFirst = dir ? 0 : 0.5 - 0.5 / nL, yLast = dir ? 0 : -0.5 + 0.5 / nL;
    let rev; if (!dir) rev = zAt(yFirst) > zAt(yLast); else { const xF = -0.375, xL = 0.375, z = x => MV[2] * x + MV[14]; rev = z(xF) > z(xL); if (P.mirror) rev = !rev; }
    const pal = FA_PALS[P.faPal] || FA_PALS.Violeta, col = pal.map(hexc);
    const S = this.target(W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = this.pW.u; gl.useProgram(this.pW.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.arr); gl.uniform1i(u.S, 0);
    gl.uniformMatrix4fv(u.MVP, false, MVP); gl.uniform2f(u.texel, 1 / this.CW, 1 / this.CH);
    gl.uniform1f(u.lA, lA); gl.uniform1f(u.lB, lB); gl.uniform1f(u.mAB, mAB); gl.uniform1f(u.t, t);
    gl.uniform1f(u.amp, (P.faAmp ?? 0.6) * (1 + lv[0] * (P.faBass ?? 1) * 0.07)); (this.pu ||= new Pulso()).paso(t, lv, P.faLuzV ?? 1, P.faBass ?? 1); gl.uniform1f(u.ph, this.pu.ph * 0.17); gl.uniform1f(u.luz, (P.faLuz ?? 1) * (1 + 0.9 * this.kickG)); gl.uniform1f(u.nLin, this.mN || 100); gl.uniform1f(u.gam, P.faGamma ?? 1.2); gl.uniform1f(u.sm, P.faSmooth ?? 1.2);
    gl.uniform1f(u.depthMix, P.faDepth ?? 0.25); gl.uniform1f(u.maskA, P.faMask || 0); gl.uniform1f(u.bgThr, P.faBgThr || 0);
    gl.uniform1f(u.wave, P.faWave ?? 0.15); gl.uniform1f(u.waveF, P.faWaveF ?? 9); gl.uniform1f(u.waveS, P.faWaveS ?? 0.6); gl.uniform1f(u.inv, P.faInv ? 1 : 0);
    gl.uniform1f(u.dir, dir ? 1 : 0); gl.uniform1f(u.imgAsp, this.CW / this.CH); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.jitter, P.faJitter ?? 0.3);
    gl.uniform1f(u.base, 0.012); gl.uniform1f(u.kickJ, this.kickG); gl.uniform1f(u.slab, P.faSlab ?? 0.5);
    gl.uniform3fv(u.cBot, col[1]); gl.uniform3fv(u.cTop, col[2]); gl.uniform3fv(u.cLine, col[3]);
    gl.uniform1f(u.lineW, (P.faLineW ?? 1) * Math.max(0.7, W / 900)); gl.uniform1f(u.curt, P.faCurt ?? 0.75); gl.uniform1f(u.dens, Math.min(1, Math.max(0.35, 110 / nL))); gl.uniform1f(u.fall, P.faFall ?? 1.2); gl.uniform1f(u.bright, P.faBright ?? 1.2);
    gl.bindVertexArray(this.wvao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib[rev ? 1 : 0]); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    // 4) señal analógica
    const p = this.pP.u; gl.useProgram(this.pP.p); R.bind(0, S.t, p.Sc);
    gl.uniform2f(p.res, W, H); gl.uniform1f(p.t, t); gl.uniform1f(p.aber, P.faAber ?? 1); gl.uniform1f(p.iris, Math.min(1, (P.faIris ?? 0.2) * (1 + lv[2] * (P.faHigh ?? 1))));
    gl.uniform1f(p.vhs, P.faVhs ?? 0.4); gl.uniform1f(p.jitter, P.faJitter ?? 0.3); gl.uniform1f(p.glow, P.faGlow ?? 0.8); gl.uniform1f(p.scan, P.faScan ?? 0.5);
    gl.uniform1f(p.kickG, this.kickG); gl.uniform1f(p.gain, 1); gl.uniform3fv(p.cBg, col[0]); gl.uniform3fv(p.cIrA, col[4]); gl.uniform3fv(p.cIrB, col[5]);
    R.quad(this.pP, outT, W, H);
  }
}
