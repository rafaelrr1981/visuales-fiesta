// FLOR 3D: réplica en WebGL de una red de TouchDesigner (POPs) analizada desde un vídeo de proceso:
//   esfera/toro/tubo → torsión → ruido → «falloff» leído de una textura (rampas radiales animadas: anillos × rayos,
//   desenfocadas y con niveles) → Transform POP con «Weight Attribute = Falloff» (rotación + escala + traslación
//   ponderadas punto a punto) → cuantizado → render PBR con varias luces → antialias, lumablur, niveles y bloom.
// La clave del aspecto de «flor» es la transformación ponderada: cada anillo del falloff gira y escala la geometría
// una cantidad distinta, y eso convierte una esfera en pétalos en espiral.
// Mejoras sobre el original: fibras (líneas) además de superficie, cuerpo de la cámara como geometría base,
// morph automático entre formas, simetría de pétalos, mutación aleatoria suave, estelas y reacción a la música.
import { compile } from './depth.js';
import { Pulso, VIAJA } from './luces.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
// ---------- paso 1: posición de cada punto (una vez por punto) en una textura RGBA32F: xyz + falloff ----------
const FS_POS = HEAD + `
uniform int NU, NV; uniform float shape, twist, nAmp, nFreq, nTime;
uniform float rings, rays, rayMix, phR, phA, soft, contrast, level, radius, quant, circ, compMode;
uniform vec3 rot, tra; uniform float scl, amount, vAsp, depthS, cut, camOn;
uniform sampler2D G;
out vec4 o;
float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z) * 2.0 - 1.0; }
vec3 noise3(vec3 p){ return vec3(vnoise(p), vnoise(p + 31.7), vnoise(p - 17.3)); }
mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rz(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }
const float PI = 3.14159265;
vec3 baseShape(float k, vec2 uv){
  float a = uv.x * 2.0 * PI;
  if (k < 0.5) { float ph = uv.y * PI; return vec3(sin(ph) * cos(a), sin(ph) * sin(a), cos(ph)); }                           // esfera (polo hacia la cámara)
  if (k < 1.5) { float b = uv.y * 2.0 * PI; return vec3((0.72 + 0.3 * cos(b)) * cos(a), (0.72 + 0.3 * cos(b)) * sin(a), 0.3 * sin(b)); } // toro
  if (k < 2.5) return vec3(0.5 * cos(a), 0.5 * sin(a), (uv.y - 0.5) * 2.0);                                                    // tubo
  if (k < 3.5) { float r = uv.y; return vec3(r * cos(a), r * sin(a), 0.12 * sin(r * 8.0) * r); }                               // disco
  float g = texture(G, uv).r; return vec3((uv.x - 0.5) * 2.0 * vAsp, (0.5 - uv.y) * 2.0, (g - 0.5) * depthS);                 // cuerpo
}
// «falloff»: rampa Circular (anillos que se expanden) combinada con rampa Radial (rayos que giran), con blur y niveles
float falloff(vec3 p){
  float r = length(p.xy) / max(radius, 0.05), a = atan(p.y, p.x) / (2.0 * PI);
  float rg = abs(fract(r * rings - phR) * 2.0 - 1.0);
  float ry = abs(fract(a * rays - phA) * 2.0 - 1.0);
  float w = compMode < 0.5 ? mix(rg, rg * ry, rayMix) : compMode < 1.5 ? mix(rg, max(rg, ry), rayMix) : mix(rg, abs(rg - ry), rayMix);
  w = smoothstep(0.5 - soft, 0.5 + soft, w);
  w = clamp((w - 0.5) * contrast + 0.5 + level, 0.0, 1.0);
  return w * mix(1.0, smoothstep(1.6, 0.0, r), circ);
}
void main(){
  ivec2 ip = ivec2(gl_FragCoord.xy); vec2 uv = vec2(float(ip.x) / float(NU), float(ip.y) / float(NV - 1));
  bool keep = true; vec3 p;
  if (camOn > 0.5) { p = baseShape(4.0, uv); keep = texture(G, uv).r >= cut; }
  else { float k0 = floor(shape), f = fract(shape); p = mix(baseShape(k0, uv), baseShape(mod(k0 + 1.0, 4.0), uv), smoothstep(0.0, 1.0, f)); }
  p = rz(p.z * twist) * p;                                        // torsión (Twist POP)
  p += noise3(p * nFreq + nTime) * nAmp;                          // Noise POP
  float w = falloff(p) * amount;                                  // Field + Lookup Texture → atributo «Falloff»
  // Transform POP con Weight Attribute: el peso multiplica rotación, escala y traslación punto a punto
  p = rz(rot.z * w) * ry(rot.y * w) * rx(rot.x * w) * (p * mix(1.0, scl, w)) + tra * w;
  if (quant > 0.0) p = floor(p / quant + 0.5) * quant;           // Quantize
  o = vec4(p, keep ? w : -1.0);
}`;
// ---------- paso 2: malla de triángulos, fibras o partículas leyendo esa textura ----------
const VS_MESH = HEAD + `
uniform sampler2D PT; uniform int NU, NV, mode, wrap; uniform mat4 view, proj; uniform float psize, viewH, dist;
out vec3 wp; out vec3 nrm; out vec2 vuv; out float fw; out float keep;
vec4 at(int i, int j){ if (wrap == 1) i = (i % NU + NU) % NU; else i = clamp(i, 0, NU - 1); return texelFetch(PT, ivec2(i, clamp(j, 0, NV - 1)), 0); }
void main(){
  int id = gl_VertexID, i, j; int QU = wrap == 1 ? NU : NU - 1;
  if (mode == 0) { int q = id / 6, c = id - q * 6; i = q % QU; j = q / QU;
    if (c == 1 || c == 3 || c == 4) i += 1; if (c == 2 || c == 4 || c == 5) j += 1; }
  else if (mode == 1) { int s = id / 2, e = id - s * 2; i = s / (NV - 1); j = s - i * (NV - 1) + e; }
  else { i = id % NU; j = id / NU; }
  vec4 P = at(i, j);
  vec3 dx = at(i + 1, j).xyz - at(i - 1, j).xyz, dy = at(i, j + 1).xyz - at(i, j - 1).xyz;
  nrm = normalize(cross(dx, dy) + 1e-7); wp = P.xyz; fw = max(P.w, 0.0); keep = P.w < 0.0 ? 0.0 : 1.0;
  vuv = vec2(float(i) / float(NU), float(j) / float(NV - 1));
  vec4 vp = view * vec4(P.xyz, 1.0); gl_Position = proj * vp;
  gl_PointSize = max(1.0, psize * viewH / 1000.0 * 2.0 * dist / max(0.3, -vp.z));
}`;
const FS_MESH = HEAD + `
in vec3 wp; in vec3 nrm; in vec2 vuv; in float fw; in float keep;
uniform int mode; uniform float expo, colorK, fiber, streak, mirror, camOn, t, rough;
uniform vec3 pal[4]; uniform vec3 L1, L2, L3, C1, C2, C3, eye; uniform sampler2D V; uniform float ph, luz, NUf;
out vec4 o;
` + VIAJA + `
vec3 palette(float x){ x = clamp(x, 0.0, 1.0) * 3.0; return x < 1.0 ? mix(pal[0], pal[1], x) : x < 2.0 ? mix(pal[1], pal[2], x - 1.0) : mix(pal[2], pal[3], x - 2.0); }
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main(){
  if (keep < 0.99) discard;
  if (mode == 2) { vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; }
  vec3 n = normalize(nrm), vd = normalize(eye - wp); if (dot(n, vd) < 0.0) n = -n;
  vec3 base = palette(0.2 + 0.8 * fw);
  if (colorK > 0.0) { vec2 cq = camOn > 0.5 ? vuv : vec2(vuv.x, 1.0 - vuv.y); if (mirror > 0.5) cq.x = 1.0 - cq.x; base = mix(base, texture(V, cq).rgb * 1.25, colorK); }
  // vetas a lo largo de los pétalos (el aspecto fibroso del original)
  float st = n1(vuv.x * 900.0) * 0.6 + n1(vuv.x * 2300.0 + 7.0) * 0.4;
  base *= 1.0 - streak * 0.55 * (1.0 - st);
  vec3 Ls[3] = vec3[3](L1, L2, L3), Cs[3] = vec3[3](C1, C2, C3);
  float sh = mix(90.0, 8.0, rough);
  vec3 col = base * pal[1] * 0.08;
  for (int k = 0; k < 3; k++) { vec3 l = normalize(Ls[k] - wp); float nl = dot(n, l);
    float d = max(0.0, nl * 0.65 + 0.35);                                  // difusa envolvente (luz que atraviesa el pétalo)
    float tr = max(0.0, -nl) * 0.35;                                       // translucidez
    vec3 hv = normalize(l + vd); float sp = pow(max(0.0, dot(n, hv)), sh) * (1.0 - rough * 0.6);
    col += Cs[k] * (base * (d + tr) + sp * (0.4 + st * 0.6)); }
  col += pow(1.0 - max(0.0, dot(n, vd)), 4.0) * 0.6 * pal[3];             // borde (fresnel)
  // savia: luces que suben por los nervios del pétalo, cada una a su velocidad (en puntos, cada punto con su brillo)
  if (mode == 2) col *= 0.35 + 1.3 * pow(h1(floor(vuv.x * NUf + 0.5) + floor(vuv.y * 997.0) * 1.7), 3.0);
  if (luz > 0.0) { float nv = mode == 0 ? 72.0 : NUf, xn = vuv.x * nv, in0 = floor(xn + 0.5), dx = mode == 0 ? (xn - in0) * 3.2 : 0.0;
    float b = viaja(in0, vuv.y, ph, 2.0, 0.011) * exp(-dx * dx) * (0.25 + 0.75 * fw); col = col * (mode == 1 ? 0.8 : 0.78) + mix(base / max(0.2, max(base.r, max(base.g, base.b))), vec3(1.0), 0.45) * b * luz * (mode == 1 ? 2.6 : 1.5); }
  col *= expo;
  if (mode == 1) col *= fiber * (0.45 + st) * smoothstep(0.0, 0.5, sin(3.14159 * vuv.y)); // los meridianos se juntan en los polos: se atenúan ahí
  o = vec4(col, 1.0);
}`;
const FS_FADE = HEAD + `uniform float k; uniform vec3 bg; out vec4 o; void main(){ o = vec4(bg, k); }`;
const VS_FULL = HEAD + `void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function persp(fov, a, n, f) { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function lookAt(e, c, up) {
  const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export const FSHAPES = ['Esfera', 'Toro', 'Tubo', 'Disco', 'Cuerpo'];
export const FRENDER = ['Superficie', 'Fibras', 'Superficie + fibras', 'Partículas'];
export const FCOMP = ['Multiplicar', 'Máximo', 'Diferencia'];
// parámetros que la «Mutación» cambia (con su rango) y que la evolución hace respirar
const MUT = { fRotX: [-200, 200], fRotY: [-60, 60], fRotZ: [-220, 220], fScale: [1, 5.5], fRings: [0.5, 3], fRays: [4, 14], fRayMix: [0.2, 1], fTwist: [-2.5, 2.5], fTz: [-1, 3] };

export class Flower {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float');
    this.pPos = compile(gl, VS_FULL, FS_POS); this.pMesh = compile(gl, VS_MESH, FS_MESH); this.pFade = compile(gl, VS_FULL, FS_FADE);
    this.vao = gl.createVertexArray(); this.lt = 0; this.phR = 0; this.phA = 0; this.ntime = 0; this.yaw = 0; this.kick = 0; this.pulse = 0; this.morph = 0;
    this.mut = null; this.off = {}; this.cur = null;
  }
  // mutación: nuevos valores aleatorios a los que se llega suavemente en 2 s
  recuerda() { return { off: this.off, yaw: this.yaw, phR: this.phR, phA: this.phA }; }
  mutate() { if (!this.cur) return; const to = {}; for (const [k, [a, b]] of Object.entries(MUT)) to[k] = a + Math.random() * (b - a);
    to.fRays = Math.round(to.fRays); this.mut = { from: { ...this.cur }, to, t0: this.lt, dur: 2 }; }
  ensurePos(NU, NV) {
    const gl = this.gl; if (this.pos && this.pos.w === NU && this.pos.h === NV) return this.pos;
    if (this.pos) { gl.deleteTexture(this.pos.t); gl.deleteFramebuffer(this.pos.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NU, NV, 0, gl.RGBA, gl.FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return (this.pos = { t, fb, w: NU, h: NV });
  }
  ensureMS(W, H) {
    const gl = this.gl; if (this.ms && this.ms.w === W && this.ms.h === H) return;
    if (this.ms) { gl.deleteRenderbuffer(this.ms.rb); gl.deleteRenderbuffer(this.ms.db); gl.deleteFramebuffer(this.ms.fb); }
    const s = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA8, W, H);
    const db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, W, H);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
    this.ms = { rb, db, fb, w: W, h: H, fresh: true };
  }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], kick = lv[3], edge = kick > 0.5 && this.kick <= 0.5; this.kick = kick;
    // valores actuales: preset + mutación en curso + evolución lenta
    const cur = {}; for (const k of Object.keys(MUT)) cur[k] = P[k] ?? 0;
    if (this.mut) { const k = Math.min(1, (t - this.mut.t0) / this.mut.dur), e = k * k * (3 - 2 * k);
      for (const key of Object.keys(MUT)) this.off[key] = this.mut.from[key] + (this.mut.to[key] - this.mut.from[key]) * e - (P[key] ?? 0);
      if (k >= 1) this.mut = null; }
    for (const k of Object.keys(MUT)) cur[k] += this.off[k] || 0;
    if (P.fEvo > 0) { let i = 0; for (const k of ['fRotX', 'fRotZ', 'fScale', 'fRings', 'fTwist']) { const [a, b] = MUT[k]; cur[k] += Math.sin(t * 0.11 * (1 + i * 0.37) + i * 1.9) * (b - a) * 0.1 * P.fEvo; i++; } }
    this.cur = cur;
    if (edge && P.fMutKick) this.mutate();
    if (edge) this.pulse = 1; this.pulse = Math.max(0, this.pulse - dt * 3);
    const push = 0.4 * (1 + 0.8 * lv[0] * (P.fBass ?? 1)); (this.pu ||= new Pulso()).paso(t, lv, P.fLuzV ?? 1, P.fBass ?? 1);   // la flor se abre despacio; lo que corre es la luz
    this.phR += dt * (P.fPhaseSpd ?? 0.15) * push; this.phA += dt * (P.fSpin ?? 0.05) * push;
    this.ntime += dt * (P.fNSpeed ?? 0.3) * 0.4;
    this.yaw += dt * (P.fOrbit ?? 0.06) * 0.7;
    this.morph += dt * (P.fMorph || 0) * 0.08;
    // ---- paso 1: posiciones ----
    const res = Math.max(32, Math.round(P.fRes ?? 220)), NU = res, NV = Math.max(16, Math.round(res * 0.7));
    const shape = Math.round(P.fShape ?? 0), cam = shape === 4, pos = this.ensurePos(NU, NV);
    { const u = this.pPos.u; gl.useProgram(this.pPos.p); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.uniform1i(u.NU, NU); gl.uniform1i(u.NV, NV);
      gl.uniform1f(u.shape, (shape + ((P.fMorph || 0) > 0 ? this.morph : 0)) % 4); gl.uniform1f(u.camOn, cam ? 1 : 0);
      gl.uniform1f(u.twist, cur.fTwist); gl.uniform1f(u.nAmp, (P.fNoise ?? 0.05) * (1 + lv[2] * (P.fHigh ?? 1) * 0.35)); gl.uniform1f(u.nFreq, P.fNFreq ?? 2.5); gl.uniform1f(u.nTime, this.ntime);
      gl.uniform1f(u.rings, cur.fRings); gl.uniform1f(u.rays, Math.round(cur.fRays)); gl.uniform1f(u.rayMix, cur.fRayMix); gl.uniform1f(u.phR, this.phR); gl.uniform1f(u.phA, this.phA);
      gl.uniform1f(u.soft, P.fSoft ?? 0.45); gl.uniform1f(u.contrast, P.fContrast ?? 1.2); gl.uniform1f(u.level, P.fLevel ?? 0); gl.uniform1f(u.radius, P.fRadius ?? 1.2);
      gl.uniform1f(u.circ, P.fCirc ?? 0.4); gl.uniform1f(u.compMode, Math.round(P.fComp || 0)); gl.uniform1f(u.quant, P.fQuant || 0);
      const d2r = Math.PI / 180; gl.uniform3f(u.rot, cur.fRotX * d2r, cur.fRotY * d2r, cur.fRotZ * d2r); gl.uniform3f(u.tra, P.fTx || 0, P.fTy || 0, cur.fTz);
      gl.uniform1f(u.scl, cur.fScale * (1 + this.pulse * 0.04 * (P.fKick ?? 1))); gl.uniform1f(u.amount, Math.min(1.5, (P.fAmount ?? 1) * (1 + this.pulse * 0.05 * (P.fKick ?? 1))));
      gl.uniform1f(u.vAsp, R.vw / R.vh); gl.uniform1f(u.depthS, P.fDepth ?? 1.2); gl.uniform1f(u.cut, P.fCut ?? 0.4);
      R.bind(0, cam && R.grid ? R.grid.t : R._v, u.G);   // sin el modo «cuerpo» no se pide la distancia
      gl.bindFramebuffer(gl.FRAMEBUFFER, pos.fb); gl.viewport(0, 0, NU, NV); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // ---- paso 2: render ----
    this.ensureMS(W, H);
    const bg = hexc(P.fBg || '#000000');
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.fb); gl.viewport(0, 0, W, H);
    const trail = P.fTrail || 0;
    if (trail > 0 && !this.ms.fresh) { // estela: oscurece el fotograma anterior en vez de borrarlo
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.pFade.p);
      gl.uniform1f(this.pFade.u.k, 1 - trail * 0.95); gl.uniform3fv(this.pFade.u.bg, bg); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    } else { gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    this.ms.fresh = false;
    // encuadre automático: la escala y el desplazamiento ponderados agrandan la flor
    const amt = Math.min(1, P.fAmount ?? 1), ext = 1 + Math.max(0, cur.fScale - 1) * amt * 0.55 + Math.abs(cur.fTz) * amt * 0.35;
    const dist = 3.3 * ext / (P.zoom || 1) / (P.fZoom || 1), pitch = (P.fPitch ?? 0.08), yaw = this.yaw + (P.fYaw || 0);
    const eye = [Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
    const view = lookAt(eye, [P.fTx || 0, P.fTy || 0, 0], [0, 1, 0]), proj = persp(42 * Math.PI / 180, W / H, 0.05 * ext, 40 * ext);
    const u = this.pMesh.u; gl.useProgram(this.pMesh.p);
    R.bind(0, pos.t, u.PT); R.bind(1, (P.fCamCol ?? 0) > 0 ? R.video : R._v, u.V);
    gl.uniform1i(u.NU, NU); gl.uniform1i(u.NV, NV); gl.uniform1i(u.wrap, cam ? 0 : 1);
    gl.uniformMatrix4fv(u.view, false, view); gl.uniformMatrix4fv(u.proj, false, proj); gl.uniform3fv(u.eye, eye);
    gl.uniform1f(u.viewH, H); gl.uniform1f(u.dist, dist); gl.uniform1f(u.expo, (P.fExpo ?? 1.2) * (1 + this.pulse * 0.12 * (P.fKick ?? 1))); gl.uniform1f(u.ph, this.pu.ph * 0.17); gl.uniform1f(u.luz, (P.fLuz ?? 1) * (1 + this.pulse)); gl.uniform1f(u.NUf, NU); gl.uniform1f(u.colorK, P.fCamCol ?? 0);
    gl.uniform1f(u.streak, P.fStreak ?? 0.6); gl.uniform1f(u.rough, P.fRough ?? 0.4); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.camOn, cam ? 1 : 0); gl.uniform1f(u.t, t);
    gl.uniform3fv(u.pal, P.palette.flatMap(hexc));
    const lr = t * 0.15 * (P.fLightSpd ?? 1);
    gl.uniform3f(u.L1, 4 * Math.cos(lr), 3, 4 * Math.sin(lr) + 2); gl.uniform3f(u.L2, -4, -2, 3); gl.uniform3f(u.L3, 1, 2, -5);
    gl.uniform3fv(u.C1, hexc(P.fL1 || '#fff0f6').map(v => v * 1.05)); gl.uniform3fv(u.C2, hexc(P.fL2 || P.palette[1]).map(v => v * 0.85)); gl.uniform3fv(u.C3, hexc(P.fL3 || '#6dffc4').map(v => v * 0.55));
    gl.bindVertexArray(this.vao);
    const rmode = Math.round(P.fRender ?? 0), QU = cam ? NU - 1 : NU;
    if (rmode === 0 || rmode === 2) { gl.enable(gl.DEPTH_TEST); gl.uniform1i(u.mode, 0); gl.drawArrays(gl.TRIANGLES, 0, QU * (NV - 1) * 6); }
    if (rmode === 3) { gl.enable(gl.DEPTH_TEST); gl.uniform1i(u.mode, 2); gl.uniform1f(u.psize, P.fPSize ?? 1.5); gl.drawArrays(gl.POINTS, 0, NU * NV); }
    gl.disable(gl.DEPTH_TEST);
    if (rmode === 1 || rmode === 2) { // fibras: líneas sumadas (el aspecto de hilo del original)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(u.mode, 1); gl.uniform1f(u.fiber, (P.fFiber ?? 0.5) * (rmode === 2 ? 0.35 : 1));
      gl.drawArrays(gl.LINES, 0, NU * (NV - 1) * 2); gl.disable(gl.BLEND); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, outT.fb);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  }
}
