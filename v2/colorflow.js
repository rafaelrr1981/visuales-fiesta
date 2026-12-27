// FLUJO DE COLOR: retícula de puntos desplazada por crestas afiladas (cordilleras que se mueven) y coloreada por
// bandas que fluyen. Réplica de un vídeo de referencia, con extras:
//  · una «tela» elástica (ecuación de ondas en GPU) que recorre la retícula: la mueven los toques en pantalla y,
//    en la versión con cámara, el movimiento de la gente (ondas sutiles que se propagan como en el agua);
//  · la silueta de la gente (profundidad) levanta muy suavemente el relieve y desvía las bandas de color.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Pulso, VIAJA } from './luces.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
// ---------- tela elástica: r = altura, g = altura anterior, b = tinte inyectado ----------
const FS_WAVE = HEAD + `
uniform sampler2D S, V, Vp; uniform vec2 res; uniform float damp, speed, camAmt, mirror; uniform vec4 touch; uniform vec4 fit;
out vec4 o;
float lumAt(sampler2D T, vec2 uv){ vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0; return dot(texture(T, q).rgb, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec2 uv = gl_FragCoord.xy / res, px = 1.0 / res;
  vec4 c = texture(S, uv);
  float l = texture(S, uv - vec2(px.x, 0.0)).r, r = texture(S, uv + vec2(px.x, 0.0)).r, d = texture(S, uv - vec2(0.0, px.y)).r, u = texture(S, uv + vec2(0.0, px.y)).r;
  float h = (2.0 * c.r - c.g + speed * (l + r + d + u - 4.0 * c.r)) * damp;
  float tint = c.b * 0.985;
  // movimiento de la cámara: diferencia de brillo entre fotogramas (golpecitos suaves, no manchas)
  if (camAmt > 0.0) { float m = abs(lumAt(V, uv) - lumAt(Vp, uv)); h += smoothstep(0.05, 0.3, m) * camAmt * 0.03; tint = max(tint, smoothstep(0.08, 0.35, m) * camAmt * 0.6); }
  if (touch.z > 0.0) { vec2 dd = (uv - touch.xy) * vec2(res.x / res.y, 1.0); float k = exp(-dot(dd, dd) / 0.0015);
    h += k * touch.z * 0.25; tint = max(tint, k * touch.w); }
  o = vec4(clamp(h, -1.5, 1.5), c.r, clamp(tint, 0.0, 1.0), 1.0);
}`;
const FS_COPY = HEAD + `uniform sampler2D V; uniform vec2 res; out vec4 o; void main(){ o = texture(V, gl_FragCoord.xy / res); }`;

const VS_DOTS = HEAD + `
uniform int NX, NY; uniform float t, top, bot, amp, freq, rowF, sharp, oct2, scroll, evolve, peaks, camLift, aspect, wrapAmp, pointSz, viewH, mirror;
uniform float bands, flow, flowAng, hard, hueShift, byHeight, darkB, darkF, sparkle, sat, bright, wave2col, ncol, swirl;
uniform vec3 pal[8]; uniform vec4 fit;
uniform sampler2D W, G; uniform float hasG, ph, luz;
out vec4 vc;
` + VIAJA + `float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
float ridge(vec2 p){ float a = 0.0, w = 0.6, s = 0.0; for (int i = 0; i < 4; i++) { float n = 1.0 - abs(vn(p) * 2.0 - 1.0); a += w * n * n; s += w; p = p * 2.03 + 7.1; w *= oct2; } return a / s; }
vec3 hsv2rgb(vec3 c){ vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0); return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y); }
vec3 rgb2hsv(vec3 c){ vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x); }
vec3 palAt(float x){ float n = ncol; x = fract(x) * n; float i = floor(x), f = fract(x);
  int a = int(mod(i, n)), b = int(mod(i + 1.0, n)); f = mix(f, step(0.5, f), hard); return mix(pal[a], pal[b], smoothstep(0.0, 1.0, f)); }
void main(){
  int id = gl_VertexID; int ix = id % NX, iy = id / NX;
  float fx = (float(ix) + 0.5) / float(NX), fy = (float(iy) + 0.5) / float(NY);
  // fila base (de abajo arriba) y relieve en crestas que avanza en horizontal y evoluciona
  float x = (fx * 2.0 - 1.0) * aspect, yb = mix(bot, top, fy);
  vec2 np = vec2(fx * freq * aspect + t * scroll, fy * rowF + t * evolve);
  float r = ridge(np), h = pow(r, sharp) * pow(r, sharp) * amp * (0.35 + 0.65 * smoothstep(0.0, 0.35, peaks + vn(np * 0.35 + 3.0)));
  // tela elástica (toques y movimiento)
  vec2 wuv = vec2(fx, mix(bot, top, fy) * 0.5 + 0.5);
  vec4 w = texture(W, wuv); h += w.r * wrapAmp;
  // silueta de la gente: levanta suavemente
  float g = 0.0; if (hasG > 0.5 && camLift > 0.0) { vec2 sc = vec2(fx, wuv.y); vec2 q = (sc - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
    if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) g = smoothstep(0.35, 0.8, texture(G, q).r); h += g * camLift * 0.12; }
  float y = yb + h * 0.24;
  float x2 = x + sin(fy * 9.0 + t * 0.7) * swirl * 0.04 * h;
  gl_Position = vec4(x2 / aspect, y, 0.0, 1.0);
  // color: bandas que fluyen (dirección, ancho, dureza), opcionalmente por altura; la tela y la gente las tuercen
  float ca = cos(flowAng), sa = sin(flowAng);
  float coord = (fy * ca + fx * sa) * bands + flow + byHeight * h * 2.0 + g * 0.35 + w.r * wave2col * 3.0;
  vec3 col = palAt(coord);
  vec3 hs = rgb2hsv(col); hs.x = fract(hs.x + hueShift + w.b * 0.35); hs.y = clamp(hs.y * sat, 0.0, 1.0); col = hsv2rgb(hs);
  // franjas oscuras que van y vienen
  float dk = mix(1.0, 0.12 + 0.88 * smoothstep(0.25, 0.6, vn(vec2(fy * darkF * 8.0 + t * 0.05, 1.7))), darkB);
  // destellos en las cumbres (pendiente fuerte)
  float sl = abs(ridge(np + vec2(0.01, 0.0)) - r) * 60.0;
  float spk = sparkle * smoothstep(0.4, 1.2, sl * h) * (0.5 + 0.5 * sin(t * (0.6 + 3.0 * h2(vec2(float(id), 3.0))) + float(id)));
  col = mix(col, vec3(1.0), clamp(spk, 0.0, 1.0)) * dk * bright * (1.0 + w.b * 0.8);
  // cada punto con su brillo y su tamaño; por cada fila corren luces, cada una a su velocidad
  float q = h2(vec2(float(ix) * 1.7, float(iy) * 2.3)), lz = luz <= 0.0 ? 0.0 : luz * viaja(float(iy), mod(float(iy), 2.0) < 0.5 ? fx : 1.0 - fx, ph, 3.0, 0.009);
  col = col * (0.6 + 1.05 * q * q) + mix(col / max(0.2, max(col.r, max(col.g, col.b))), vec3(1.0), 0.4) * lz * 1.5;
  gl_PointSize = max(1.5, pointSz * viewH / 1000.0 * 1.6 * (0.88 + 0.5 * q * q + min(lz, 1.5) * 0.6));
  vc = vec4(col, 1.0);
}`;
const FS_DOTS = HEAD + `in vec4 vc; out vec4 o; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.25, length(d)); if (a < 0.01) discard; o = vec4(vc.rgb * a, 1.0); }`;
const FS_FADE = HEAD + `uniform float k; uniform vec3 bg; out vec4 o; void main(){ o = vec4(bg, k); }`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// paletas de flujo (la primera es la del vídeo original)
export const CF_PALS = {
  'Original': ['#29e3d6', '#f4f4ee', '#f2d23a', '#3fd36b', '#d13ad0', '#d8323a', '#3a46e0', '#7a2bd0'],
  'Neón': ['#00f0ff', '#ff00c8', '#fff200', '#00ff6a', '#ff3b00', '#7a00ff'],
  'Ártico': ['#e8fbff', '#7fdcff', '#2a7bff', '#1b2a9a', '#9ad7ff', '#ffffff'],
  'Lava': ['#ffe08a', '#ff9a1f', '#ff3b1f', '#a8102a', '#4a0a2a', '#ff6a3d'],
  'Bosque': ['#d7ff6a', '#5be37a', '#1f9a6a', '#0a5a4a', '#a6ff3d', '#ffffff'],
  'Vapor': ['#ff71ce', '#01cdfe', '#05ffa1', '#b967ff', '#fffb96', '#ffffff'],
  'Mono': ['#ffffff', '#9a9a9a', '#4a4a4a', '#dcdcdc', '#1e1e1e', '#bdbdbd'],
};

export class ColorFlow {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float');
    this.pW = compile(gl, FULLSCREEN_VS, FS_WAVE); this.pC = compile(gl, FULLSCREEN_VS, FS_COPY); this.pD = compile(gl, VS_DOTS, FS_DOTS); this.pF = compile(gl, FULLSCREEN_VS, FS_FADE);
    this.vao = gl.createVertexArray(); this.lt = 0; this.flow = 0; this.kick = 0; this.touch = [0, 0, 0, 0]; this.drift = 0; this.fresh = true;
  }
  poke(x, y, strength, tint) { this.touch = [x, y, strength, tint]; }
  T(key, w, h, fmt) { const gl = this.gl, o = this[key]; if (o && o.w === w && o.h === h) return o;
    if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (fmt === 'f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return (this[key] = { t, fb, w, h }); }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3];
    // música bien visible: envolventes con ataque rápido y caída suave para que el movimiento siga al ritmo sin temblar
    const env = (k, v, up, dn) => { const e = this[k] || 0; return (this[k] = e + (v - e) * Math.min(1, dt * (v > e ? up : dn))); };
    const eb = env('eb', lv[0], 30, 5), em = env('em', lv[1], 20, 3), eh = env('eh', lv[2], 40, 8), kj = P.cfKickJump ?? 1;
    this.kv = Math.max(0, (this.kv || 0) - dt * 4); if (edge) this.kv = 1;
    // el flujo avanza; los medios lo empujan; el bombo da un salto de banda y lanza una onda por la tela
    this.flow += dt * (P.cfFlow ?? 0.08) * 0.6 * (1 + em * (P.cfMid ?? 1) * 0.8); (this.pu ||= new Pulso()).paso(t, lv, P.cfLuzV ?? 1, P.cfBass ?? 1);
    if (edge && kj > 0) { this.flow += 0.06 / Math.max(1, P.cfBands ?? 6) * kj;
      if (!this.touch[2]) this.touch = [0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5, 1.6 * kj, 0.35 * kj]; }
    this.mus = [eb, em, eh];
    this.drift = (this.drift + dt * (P.cfDrift || 0)) % 1;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // tela elástica (dos texturas alternas) + memoria del fotograma anterior de la cámara
    const ww = 160, wh = 160, A = this.T('wa', ww, wh, 'f'), B = this.T('wb', ww, wh, 'f'), prev = this.T('vp', 96, 72);
    const cam = P.cfCam || 0;
    { const u = this.pW.u; gl.useProgram(this.pW.p); R.bind(0, A.t, u.S); R.bind(1, cam > 0 ? R.video : R._v, u.V); R.bind(2, prev.t, u.Vp);
      gl.uniform2f(u.res, ww, wh); gl.uniform1f(u.damp, 1 - 0.004 - (1 - (P.cfRing ?? 0.7)) * 0.05); gl.uniform1f(u.speed, 0.22);
      gl.uniform1f(u.camAmt, cam * (this.fresh ? 0 : 1)); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform4fv(u.fit, R.coverFit(W, H));
      gl.uniform4fv(u.touch, this.touch); R.quad(this.pW, B, ww, wh); this.wa = B; this.wb = A; this.touch = [0, 0, 0, 0]; }
    if (cam > 0) { const u = this.pC.u; gl.useProgram(this.pC.p); R.bind(0, R.video, u.V); gl.uniform2f(u.res, 96, 72); R.quad(this.pC, prev, 96, 72); }
    this.fresh = false;
    // puntos
    gl.bindFramebuffer(gl.FRAMEBUFFER, outT.fb); gl.viewport(0, 0, W, H);
    const bg = hexc(P.cfBg || '#050505'), trail = P.cfTrail || 0;
    if (trail > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const u = this.pF.u; gl.useProgram(this.pF.p);
      gl.uniform1f(u.k, 1 - trail * 0.93); gl.uniform3fv(u.bg, bg); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const u = this.pD.u; gl.useProgram(this.pD.p);
    const NX = Math.round(P.cfCols ?? 120), NY = Math.round(P.cfRows ?? 100), a = W / H, fill = P.cfFill ?? 0.76;
    gl.uniform1i(u.NX, NX); gl.uniform1i(u.NY, NY); gl.uniform1f(u.t, t); gl.uniform1f(u.aspect, Math.min(1, a) * (P.cfWidth ?? 1));
    gl.uniform1f(u.top, fill * Math.min(1, a) * (a < 1 ? 1 : 1)); gl.uniform1f(u.bot, -fill * Math.min(1, a));
    gl.uniform1f(u.amp, (P.cfAmp ?? 1) * (1 + this.mus[0] * (P.cfBass ?? 1) * 0.4 + this.kv * 0.06 * kj)); gl.uniform1f(u.freq, P.cfFreq ?? 2.4); gl.uniform1f(u.rowF, P.cfRowF ?? 2.6);
    gl.uniform1f(u.sharp, P.cfSharp ?? 1.2); gl.uniform1f(u.oct2, P.cfDetail ?? 0.5); gl.uniform1f(u.scroll, (P.cfScroll ?? 0.06) * 0.25); gl.uniform1f(u.evolve, (P.cfEvolve ?? 0.04) * 0.3); gl.uniform1f(u.ph, this.pu.ph * 0.13); gl.uniform1f(u.luz, (P.cfLuz ?? 1) * (1 + this.kv * kj));
    gl.uniform1f(u.peaks, P.cfPeaks ?? 0.7); gl.uniform1f(u.camLift, P.cfLift || 0); gl.uniform1f(u.wrapAmp, P.cfWave ?? 1); gl.uniform1f(u.swirl, P.cfSwirl || 0);
    gl.uniform1f(u.pointSz, (P.cfDot ?? 2.2) * (1 + this.mus[2] * (P.cfHigh ?? 1) * 0.15)); gl.uniform1f(u.viewH, H); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
    const pal = CF_PALS[P.cfPal] || CF_PALS.Original; const pc = pal.flatMap(hexc); while (pc.length < 24) pc.push(0);
    gl.uniform3fv(u.pal, pc); gl.uniform1f(u.ncol, Math.min(8, Math.max(2, Math.round(P.cfNCol ?? pal.length))));
    gl.uniform1f(u.bands, P.cfBands ?? 6); gl.uniform1f(u.flow, this.flow); gl.uniform1f(u.flowAng, (P.cfAngle || 0) * Math.PI / 180); gl.uniform1f(u.hard, P.cfHard ?? 0.7);
    gl.uniform1f(u.hueShift, (P.cfHue || 0) / 360 + this.drift); gl.uniform1f(u.byHeight, P.cfByH ?? 0.3); gl.uniform1f(u.darkB, P.cfDark ?? 0.6); gl.uniform1f(u.darkF, P.cfDarkF ?? 1);
    gl.uniform1f(u.sparkle, (P.cfSpark ?? 0.6) * (1 + this.mus[2] * (P.cfHigh ?? 1) * 2)); gl.uniform1f(u.sat, P.cfSat ?? 1); gl.uniform1f(u.bright, (P.cfBright ?? 1) * (1 + this.kv * 0.1 * kj + this.mus[0] * 0.1 * (P.cfBass ?? 1))); gl.uniform1f(u.wave2col, P.cfWaveCol ?? 0.5);
    gl.uniform4fv(u.fit, R.coverFit(W, H)); const G = (P.cfLift || 0) > 0 ? R.grid : null; gl.uniform1f(u.hasG, G ? 1 : 0);
    R.bind(0, this.wa.t, u.W); R.bind(1, G ? G.t : R._v, u.G);
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.POINTS, 0, NX * NY); gl.disable(gl.BLEND);
  }
}
