// LONG MOVIE · motor de imagen: guion de efectos del vídeo de referencia aplicado al montaje (o a la imagen en vivo).
// Cada fotograma: aspecto pictórico (Kuwahara) y guion de color → máscara de entrada del plano nuevo según el hueco del
// guion (oscuros primero, bajo los oscuros del anterior, crecer desde el sujeto, datamosh, bloques) → mezcla con la
// realimentación, que arrastra el plano anterior con el movimiento del nuevo (datamosh) y deja huecos negros de bloque.
import { hija } from './mandos.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { scriptAt, LOOP } from './montage.js';
import { LongFX } from './longfx.js';

const HEAD = `#version 300 es
precision highp float;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 rgb2hsv(vec3 c){ vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x); }
vec3 hsv2rgb(vec3 c){ vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0); return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y); }
`;
// 1) encuadre: vídeo → resolución de trabajo, guarda la luminancia anterior para el movimiento
const FS_PREP = HEAD + `
uniform sampler2D V; uniform vec4 fit; uniform vec2 res;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec2 q = fit.xy + vec2(uv.x, 1.0 - uv.y) * fit.zw; vec3 c = texture(V, q).rgb; o = vec4(c, luma(c)); }`;
// 2) aspecto: Kuwahara (zonas planas de pintura) + guion de color + tinte azul de entrada
const FS_LOOK = HEAD + `
uniform sampler2D C, G; uniform vec2 res; uniform vec4 fit; uniform float rad, grade, sat, con, hue, tint, flat_, hasG, t;
uniform vec3 p0, p1, p2, p3, p4, cool, mag, warm;
out vec4 o;
vec3 gmap(float l){ return l < 0.25 ? mix(p0, p1, l / 0.25) : l < 0.5 ? mix(p1, p2, (l - 0.25) / 0.25) : l < 0.75 ? mix(p2, p3, (l - 0.5) / 0.25) : mix(p3, p4, (l - 0.75) / 0.25); }
void main(){
  vec2 uv = gl_FragCoord.xy / res, px = 1.0 / res; vec3 col = texture(C, uv).rgb;
  if (rad > 0.5) { // Kuwahara de 4 sectores
    float st = max(1.0, floor(rad / 3.0)); int R = int(min(rad, 9.0) / st);
    vec3 m[4]; vec3 s2[4]; for (int k = 0; k < 4; k++) { m[k] = vec3(0.0); s2[k] = vec3(0.0); }
    float n = 0.0;
    for (int j = 0; j <= 3; j++) for (int i = 0; i <= 3; i++) { if (i > R || j > R) continue; n += 1.0; vec2 d = vec2(float(i), float(j)) * st * px;
      vec3 a = texture(C, uv + vec2(-d.x, -d.y)).rgb, b = texture(C, uv + vec2(d.x, -d.y)).rgb, c = texture(C, uv + vec2(-d.x, d.y)).rgb, e = texture(C, uv + d).rgb;
      m[0] += a; s2[0] += a * a; m[1] += b; s2[1] += b * b; m[2] += c; s2[2] += c * c; m[3] += e; s2[3] += e * e; }
    float best = 1e9; for (int k = 0; k < 4; k++) { vec3 mu = m[k] / n, v = s2[k] / n - mu * mu; float s = v.r + v.g + v.b; if (s < best) { best = s; col = mu; } } }
  if (flat_ > 0.0) { vec3 q = floor(col * (14.0 - 9.0 * flat_) + 0.5) / (14.0 - 9.0 * flat_); col = mix(col, q, flat_); }
  // guion de color: lo poco saturado se vuelve un degradado azul-noche/magenta según la luz; lo saturado se intensifica
  vec3 h = rgb2hsv(col); float l = luma(col);
  vec3 low = gmap(clamp((l - 0.5) * con + 0.5, 0.0, 1.0));
  // lo saturado se lleva a tres acentos del guion: naranjas → cálido, verdes/cian/azules → azul, rojos/rosas/violetas → magenta
  float hh = fract(h.x + hue);
  float wK = smoothstep(0.025, 0.055, hh) * (1.0 - smoothstep(0.13, 0.19, hh));
  float cK = smoothstep(0.17, 0.3, hh) * (1.0 - smoothstep(0.72, 0.79, hh));
  float mK = max(0.0, 1.0 - wK - cK);
  vec3 acc = wK * warm + cK * cool + mK * mag;
  float vv = clamp((h.z - 0.5) * con + 0.5, 0.0, 1.0);
  vec3 hi = acc * (0.3 + 1.15 * vv); hi = mix(hi, p4, smoothstep(0.75, 1.0, vv) * 0.35); hi = mix(low, hi, smoothstep(0.12, 0.5, vv) * (0.25 + 0.75 * smoothstep(0.1, 0.5, h.y)));
  float s = clamp(h.y * sat, 0.0, 1.0);
  vec3 g = mix(low, hi, smoothstep(0.12, 0.45, s));
  g = mix(vec3(luma(g)), g, clamp(sat, 0.0, 2.0) * 0.5 + 0.5);
  col = mix(col, g, grade);
  // entrada teñida de azul (como la flor al aparecer)
  col = mix(col, col * vec3(0.32, 0.36, 1.25) + vec3(0.03, 0.03, 0.22) * l, tint);
  // sujeto (para quitar el fondo): saturación, contraste con el entorno y cercanía
  float prox = hasG > 0.5 ? texture(G, fit.xy + vec2(uv.x, 1.0 - uv.y) * fit.zw).r : 0.5;
  float sub = clamp(0.55 * h.y + 0.25 * h.z + 0.5 * (prox - 0.35), 0.0, 1.0);
  o = vec4(col, sub);
}`;
// 3) movimiento (baja resolución): Lucas-Kanade sobre la luminancia
const FS_FLOW = HEAD + `
uniform sampler2D C, P; uniform vec2 res, cres;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res, d = 1.0 / res; float a = 0.0, b = 0.0, c = 0.0, e = 0.0, f = 0.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 q = uv + vec2(i, j) * d * 0.5;
    float ix = (texture(C, q + vec2(d.x, 0.0)).a - texture(C, q - vec2(d.x, 0.0)).a) * 0.5, iy = (texture(C, q + vec2(0.0, d.y)).a - texture(C, q - vec2(0.0, d.y)).a) * 0.5, it = texture(C, q).a - texture(P, q).a;
    a += ix * ix; b += ix * iy; c += iy * iy; e += ix * it; f += iy * it; }
  float det = a * c - b * b; vec2 v = abs(det) > 1e-7 ? -vec2(c * e - b * f, a * f - b * e) / det : vec2(0.0);
  v = clamp(v, -3.0, 3.0) * d; o = vec4(v, 0.0, 1.0);
}`;
// 4) composición con la realimentación según el hueco del guion
const FS_COMP = HEAD + `
uniform sampler2D F, L, C, P, FL; uniform vec2 res; uniform float mode, p, blk, seed, drop, mosh, t, kick, first;
out vec4 o;
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / res; vec2 bid = floor(fc / blk), bc = (bid + 0.5) * blk / res;
  float r = h21(bid + seed), r2 = h21(bid * 1.37 + seed + 9.0);
  vec2 fl = texture(FL, bc).xy;
  // datamosh: lo anterior se arrastra con el movimiento del plano nuevo, a bloques
  vec2 drag = fl * mosh * 2.5 * (1.0 + kick * 2.0);
  vec3 fb = texture(F, uv - drag).rgb;
  vec4 cur = texture(L, uv); vec4 curB = texture(L, bc);
  float lb = luma(curB.rgb), ob = luma(texture(F, bc).rgb), res_ = abs(texture(C, bc).a - texture(P, bc).a);
  float m = 1.0;
  if (mode < 0.5) m = 1.0;
  else if (mode < 1.5) m = step(lb + (r - 0.5) * 0.06, p * 1.12);                          // oscuros del plano nuevo primero
  else if (mode < 2.5) m = step(ob + (r - 0.5) * 0.07, p * 1.25);                           // el nuevo asoma en los oscuros del anterior
  else if (mode < 3.5) m = step(1.0 - p * 1.05, curB.a + (r - 0.5) * 0.06);                 // crece desde el sujeto, sin fondo
  else if (mode < 4.5) m = max(step((1.0 - uv.y) * 0.8 + r * 0.6, p * 1.5), step(1.0 - p * 0.9, res_ * 6.0) * step(r2, p));  // datamosh: bloques que se renuevan
  else m = step(r, p * 1.05);                                                               // bloques al azar
  if (first > 0.5) m = 1.0;
  vec3 col = mix(fb, cur.rgb, m);
  // huecos negros de bloque (errores de compresión) que duran unos fotogramas
  float dr = h21(floor(fc / (blk * 0.75)) + floor(t * 7.0) * 3.1 + seed);
  if (dr < drop * 0.004 * (1.0 + kick * 4.0)) col = mix(col, vec3(0.03, 0.02, 0.05), 0.9);
  o = vec4(col, 1.0);
}`;
const FS_OUT = HEAD + `
uniform sampler2D S; uniform vec2 res;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec3 c = texture(S, uv).rgb; o = vec4(c, 1.0); }`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// 5 paradas del degradado de las zonas poco saturadas (de sombras a luces) + acentos frío, magenta y cálido
export const LM_PALS = {
  'Noche magenta': ['#070c2a', '#15285d', '#2a56b8', '#8a9fd6', '#eef0ff', '#3173d0', '#d04ac4', '#ff6a1a'],
  'Ácido': ['#04100a', '#0f3a22', '#20a050', '#b8e86a', '#fbffe0', '#2fd06a', '#ff3a9a', '#fff03a'],
  'Ámbar': ['#100604', '#3a1408', '#9a3c10', '#e8a050', '#fff2d8', '#c04a12', '#ff2a4a', '#ffb03a'],
  'Glaciar': ['#02060e', '#0a2440', '#2a78c0', '#9ad8f4', '#ffffff', '#2a8ad0', '#b8f4ff', '#ff7a3a'],
  'Rosa mono': ['#0e0410', '#34102e', '#8a2070', '#e080c8', '#fff0fa', '#a0207a', '#ff6ad0', '#ffd040'],
};

export class LongMovie {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float');
    this.pP = compile(gl, FULLSCREEN_VS, FS_PREP); this.pL = compile(gl, FULLSCREEN_VS, FS_LOOK); this.pF = compile(gl, FULLSCREEN_VS, FS_FLOW);
    this.pC = compile(gl, FULLSCREEN_VS, FS_COMP); this.pO = compile(gl, FULLSCREEN_VS, FS_OUT);
    this.lt = 0; this.kick = 0; this.kv = 0; this.tau = 0; this.k = -1; this.seed = 1; this.first = true; this.player = null; this.liveT = 0;
  }
  T(key, w, h) { const gl = this.gl, o = this[key]; if (o && o.w === w && o.h === h) return o; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.first = true; return (this[key] = { t, fb, w, h }); }
  // reloj del guion: el del montaje si hay uno sonando; si no, el de la imagen en vivo
  clock(P, dt) { const pl = this.R.lmPlayer; if (pl && pl.playing) return pl.lastTau ?? 0; this.liveT += dt * (P.lmSpeed ?? 1); return this.liveT; }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0]; if (lv[3] > 0.5 && this.kick <= 0.5) this.kv = 1; this.kick = lv[3]; this.kv = Math.max(0, this.kv - dt * 3);
    if (!R.vw) { gl.bindFramebuffer(gl.FRAMEBUFFER, outT ? outT.fb : null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    const q = Math.min(1, (P.lmRes ?? 720) / Math.max(W, H)), w = Math.max(64, Math.round(W * q)), h = Math.max(64, Math.round(H * q));
    const pl = this.R.lmPlayer, loopLen = pl && pl.playing && this.R.lmLoop ? this.R.lmLoop : LOOP, tau = this.clock(P, dt), sc = scriptAt(tau, loopLen, P.lmEntry ?? 1);
    if (sc.k !== this.k || sc.loop !== this.loopN) { this.k = sc.k; this.loopN = sc.loop; this.seed = Math.random() * 100; }
    const C0 = this.T('c0', w, h), C1 = this.T('c1', w, h), Lk = this.T('lk', w, h), FA = this.T('fa', w, h), FB = this.T('fb', w, h), Fl = this.T('fl', Math.max(8, w >> 3), Math.max(8, h >> 3));
    const [Cc, Cp] = this.ci ? [C1, C0] : [C0, C1], [Fsrc, Fdst] = this.fi ? [FB, FA] : [FA, FB];
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // 1) encuadre
    let fit; { const va = R.vw / R.vh, oa = w / h; fit = va > oa ? [(1 - oa / va) / 2, 0, oa / va, 1] : [0, (1 - va / oa) / 2, 1, va / oa]; }
    { const u = this.pP.u; gl.useProgram(this.pP.p); R.bind(0, R.video, u.V); gl.uniform4fv(u.fit, fit); gl.uniform2f(u.res, w, h); R.quad(this.pP, Cc, w, h); }
    // 2) aspecto
    { const u = this.pL.u, pal = (LM_PALS[P.lmPal] || LM_PALS['Noche magenta']).map(hexc); gl.useProgram(this.pL.p); R.bind(0, Cc.t, u.C); R.bind(1, R.grid ? R.grid.t : Cc.t, u.G);
      gl.uniform2f(u.res, w, h); gl.uniform4fv(u.fit, fit); gl.uniform1f(u.rad, (P.lmPaint ?? 3) * w / 720); gl.uniform1f(u.grade, P.lmGrade ?? 1); gl.uniform1f(u.sat, P.lmSat ?? 1.15);
      gl.uniform1f(u.con, P.lmCon ?? 1.1); gl.uniform1f(u.hue, (P.lmHue || 0) / 360); gl.uniform1f(u.flat_, P.lmFlat ?? 0.25); gl.uniform1f(u.hasG, R.grid ? 1 : 0); gl.uniform1f(u.t, t);
      const tintK = sc.slot.tint ? (P.lmTint ?? 0.8) * (1 - Math.min(1, Math.max(0, (sc.local - sc.len) / Math.max(0.3, sc.dur * 0.3)))) : 0; gl.uniform1f(u.tint, tintK);
      ['p0', 'p1', 'p2', 'p3', 'p4', 'cool', 'mag', 'warm'].forEach((k, i) => gl.uniform3fv(u[k], pal[i])); R.quad(this.pL, Lk, w, h); }
    // 3) movimiento
    { const u = this.pF.u; gl.useProgram(this.pF.p); R.bind(0, Cc.t, u.C); R.bind(1, Cp.t, u.P); gl.uniform2f(u.res, Fl.w, Fl.h); gl.uniform2f(u.cres, w, h); R.quad(this.pF, Fl, Fl.w, Fl.h); }
    // 4) composición
    { const u = this.pC.u, MODES = { none: 0, dark: 1, under: 2, grow: 3, mosh: 4, blocks: 5 }; gl.useProgram(this.pC.p);
      R.bind(0, Fsrc.t, u.F); R.bind(1, Lk.t, u.L); R.bind(2, Cc.t, u.C); R.bind(3, Cp.t, u.P); R.bind(4, Fl.t, u.FL);
      const entering = sc.local < sc.len, keyK = P.lmKey ?? 0.8, hold = 1 - (1 - (sc.slot.hold ?? 1)) * keyK;
      const mode = MODES[sc.slot.entry] ?? 0, p = sc.p * hold;
      gl.uniform2f(u.res, w, h); gl.uniform1f(u.mode, mode); gl.uniform1f(u.p, p); gl.uniform1f(u.blk, Math.max(4, (P.lmBlock ?? 12) * w / 720));
      gl.uniform1f(u.seed, this.seed); gl.uniform1f(u.drop, (P.lmDrop ?? 1) * (sc.slot.drop + 0.15)); gl.uniform1f(u.mosh, (P.lmMosh ?? 1) * (sc.slot.entry === 'mosh' && entering ? 1 : 0.25));
      gl.uniform1f(u.t, t); gl.uniform1f(u.kick, this.kv * (P.lmKick ?? 1)); gl.uniform1f(u.first, this.first ? 1 : 0); R.quad(this.pC, Fdst, w, h); }
    this.first = false; this.ci = !this.ci; this.fi = !this.fi;
    // acabados nuevos (longfx.js) sobre el montaje en color natural, y partículas 3D nacidas de la imagen con el motor elegido
    if ((P.lmFx || 0) > 0.5) { (this.fx ||= new LongFX(gl, R)).draw(P, Fdst, W, H, t, outT);
      if ((P.lmPart || 0) > 0.01 && outT && R.drawP3D) { const n = this.pn = (this.pn || 0) + 1; if (n % 2 || !this.sm) this.sm = this.fx.small(outT, W, H); const X = this.fx.T('pt', W, H, 0); R.drawP3D(hija(P, { srcEl: this.sm.cv, p3Mode: 9 }), W, H, t, X, this.sm.depth); this.fx.add(X.t, P.lmPart, W, H, outT); } }
    else { const u = this.pO.u; gl.useProgram(this.pO.p); R.bind(0, Fdst.t, u.S); gl.uniform2f(u.res, W, H); R.quad(this.pO, outT, W, H); }
    this.lastSlot = sc;
  }
}
