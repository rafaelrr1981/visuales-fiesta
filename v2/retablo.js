// VISUALES 2 · FOTO 3D · RETABLO: VELA Y KINTSUGI (foMode 5 y 6; lo pidió el usuario el 31-dic-2026 para cuadros antiguos y fotos de arquitectura, como los mocárabes de la Alhambra).
// Con una sola foto, mover mucho la cámara enseña que detrás no hay nada: aquí la cámara casi no se mueve y lo que se mueve es la luz.
//   Vela      el cuadro es un relieve (la profundidad + el empaste de las pinceladas) en grisalla, yeso, mármol, oro o bronce; una vela pasa muy despacio
//             y donde da aparecen los colores de verdad, que se quedan un rato y se apagan. Los graves avivan la llama, los agudos la hacen titilar y cada
//             frase (16 golpes) entra luz fría por una ventana. El barniz brilla con la vela: así se ven las pinceladas y las grietas.
//   Kintsugi  el oro corre por las juntas de las teselas (grietas, estrellas nazaríes o panal) y por las grietas del barniz, empujado por la música.
//             Cada frase el cuadro se rompe por ahí: las teselas se levantan, se dan la vuelta en ola y vuelven formando el siguiente cuadro.
// Las teselas están en la pantalla (no en el cuadro), así el cuadro de detrás puede tener otra forma. Cada píxel busca entre las teselas vecinas
// cuál le cubre (la inversa de su movimiento); en reposo, una sola consulta.
import { compile, FULLSCREEN_VS } from './depth.js';
import { tex } from './nuevos.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sua = x => { x = lim(x); return x * x * (3 - 2 * x); };
const H = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 dec(vec3 c){ return pow(c, vec3(2.2)); }
// del sitio en la pantalla (en altos de pantalla, centro = 0) a la textura del cuadro. pl = (alto del cuadro, su proporción, desplazamiento)
vec2 alCuadro(vec2 s, vec4 pl, out float dentro){ vec2 q = s / pl.x + vec2(pl.y, 1.) * .5 + pl.zw, uv = q / vec2(pl.y, 1.); vec2 e = min(uv, 1. - uv); dentro = step(0., min(e.x, e.y)); return vec2(uv.x, 1. - uv.y); }
// la normal del relieve: la profundidad (forma grande) más el empaste (la luz de la pincelada cambia de golpe donde hay pasta)
float pasta(sampler2D A, vec2 t){ return lum(textureLod(A, t, 0.).rgb) - lum(textureLod(A, t, 1.8).rgb); }
vec3 relieve(sampler2D A, sampler2D G, vec2 t, float pa, float rel, float imp){ /* imp = 0: solo la profundidad */ vec2 e = 1.5 / vec2(textureSize(G, 0)), ea = 1. / vec2(textureSize(A, 0));
  float gx = (textureLod(G, t + vec2(e.x, 0), 1.2).r - textureLod(G, t - vec2(e.x, 0), 1.2).r) * rel * .06 / (2. * e.x * pa), gy = -(textureLod(G, t + vec2(0, e.y), 1.2).r - textureLod(G, t - vec2(0, e.y), 1.2).r) * rel * .06 / (2. * e.y);
  float ix = (pasta(A, t + vec2(ea.x, 0)) - pasta(A, t - vec2(ea.x, 0))) / (2. * ea.x * pa), iy = -(pasta(A, t + vec2(0, ea.y)) - pasta(A, t - vec2(0, ea.y))) / (2. * ea.y);
  float sa = mix(.3, 1., 1. - smoothstep(.06, .25, textureLod(G, t, 0.).b)); gx = clamp(gx * sa, -2.5, 2.5); gy = clamp(gy * sa, -2.5, 2.5); /* en los saltos de profundidad, sin filos de relieve */
  return normalize(vec3(-gx - ix * imp * .0012, -gy - iy * imp * .0012, 1.)); }
`;
// ---------- Vela ----------
// la estela del color: por donde pasa la luz el cuadro recupera sus colores y luego se apagan despacio (en el sitio del cuadro, no de la pantalla)
const FS_EST = H + `uniform sampler2D E; uniform vec3 Lp; uniform float pa, lr, llama, baja, ven; out vec4 o;
void main(){ vec2 t = gl_FragCoord.xy / vec2(textureSize(E, 0)), q = vec2(t.x * pa, 1. - t.y); float d = length(vec3(q, 0.) - Lp), at = llama / (1. + d * d / (lr * lr)); float v = max(texture(E, t).r - baja, max(smoothstep(.22, .8, at), ven)); o = vec4(v, 0, 0, 1); }`;
const FS_VELA = H + `uniform sampler2D A, G, E; uniform vec2 res; uniform vec4 pl; uniform vec3 Lp, cc, amC, wD, wC; uniform float asp, lr, llama, amb, ven, barniz, rel, imp, color0, mat, fade, t; out vec4 o;
void main(){ vec2 s = (gl_FragCoord.xy / res - .5) * vec2(asp, 1.); float dn; vec2 tc = alCuadro(s, pl, dn); if (dn < .5) { o = vec4(0, 0, 0, 1); return; }
  vec3 C = dec(textureLod(A, tc, 0.).rgb); float d = textureLod(G, tc, .5).r, l = lum(C); vec3 N = relieve(A, G, tc, pl.y, rel, 0.), Ns = relieve(A, G, tc, pl.y, rel, imp); vec2 q = vec2(tc.x * pl.y, 1. - tc.y);
  /* la materia cuando no le da la luz: grisalla, yeso, mármol, oro o bronce; el tono sale del cuadro para que se siga leyendo */
  float tn = pow(l, .75), m = floor(mat + .5); vec3 pie = C;
  if (m > .5 && m < 1.5) pie = vec3(.80, .74, .64) * (.18 + .82 * tn);
  else if (m > 1.5 && m < 2.5) { float ve = abs(sin(q.x * 7. + q.y * 3. + fbm(q * 3.) * 7.)); pie = vec3(.86, .84, .80) * (.2 + .8 * tn) * (1. - .35 * smoothstep(.08, 0., ve)); }
  else if (m > 2.5 && m < 3.5) pie = vec3(1., .70, .30) * (.10 + .90 * pow(l, .9));
  else if (m > 3.5) pie = mix(vec3(.22, .13, .06), vec3(.16, .34, .27), smoothstep(.35, .7, fbm(q * 5.))) * (.25 + .75 * tn);
  float rv = max(texture(E, tc).r, color0); vec3 al = mix(pie, C, rv), P = vec3(q, d * rel * .06), Lv = Lp - P; float di = length(Lv); vec3 L = Lv / di; float at = llama / (1. + di * di / (lr * lr));
  float ao = clamp(1. - (textureLod(G, tc, 3.5).r - d) * 3.5 * rel, .35, 1.), df = max(dot(N, L), 0.), es = pow(max(dot(Ns, normalize(L + vec3(0, 0, 1))), 0.), 70.) * barniz;
  vec3 me = m > 2.5 && m < 3.5 ? vec3(1., .75, .4) * 2.2 : m > 3.5 ? vec3(.9, .7, .5) : vec3(.9, .85, .75);
  vec3 c = al * (cc * at * df * 1.7 + amC * amb * ao) + cc * at * es * me * (.4 + .6 * rv);
  c += ven * (al * max(dot(N, wD), 0.) * wC * 1.3 + wC * pow(max(dot(Ns, normalize(wD + vec3(0, 0, 1))), 0.), 40.) * barniz * .4);
  /* el filo del cuadro: apenas una línea donde acaba */
  vec2 e = min(tc, 1. - tc) * vec2(pl.y, 1.); c *= .55 + .45 * smoothstep(0., .006, min(e.x, e.y));
  o = vec4(c * fade, 1.); }`;
// ---------- Kintsugi ----------
const FS_KIN = H + `uniform sampler2D A, G, A2, G2; uniform vec4 pl, pl2; uniform vec2 res, vi; uniform float asp, S, frac, sep, fp, eje, ancho, oro, barniz, rel, imp, anillo, luzA, t, golpe, brillo; out vec4 o;
/* las teselas: centro, número y distancia a la junta (en altos de pantalla) */
vec3 hexc(vec2 u){ const vec2 r = vec2(1.7320508, 1.); vec2 h = r * .5, a = mod(u, r) - h, b = mod(u - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b; vec2 p = abs(g); return vec3(.5 - max(dot(p, vec2(.8660254, .5)), p.y), u - g); }
vec4 parte(vec2 s){ vec2 x = s * S; float f = floor(frac + .5);
  if (f < .5) { vec2 n = floor(x), fr = x - n, mg = vec2(0), mr = vec2(0); float md = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), r = g + .15 + .7 * h22(n + g) - fr; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
    md = 8.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), r = g + .15 + .7 * h22(n + g) - fr; vec2 dd = mr - r; if (dot(dd, dd) > 1e-6) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); }
    vec2 c = n + mg + .15 + .7 * h22(n + mg); return vec4(c / S, h2(n + mg), md / S); }
  if (f < 1.5) { vec2 r = floor(x + .5), q = x - r; float a1 = max(abs(q.x), abs(q.y)), a2 = (abs(q.x) + abs(q.y)) * .70710678, de = min(a1, a2) - .3536; if (de < 0.) return vec4(r / S, h2(r), -de / S); vec2 cc = floor(x) + .5; return vec4(cc / S, h2(cc + 17.), de / S); }
  vec3 hc = hexc(x * 1.1547); return vec4(hc.yz / 1.1547 / S, h2(hc.yz), hc.x / 1.1547 / S); }
/* cómo se ha movido una tesela: cuánto sube, gira, se aparta y se da la vuelta (la ola sale de donde se vierte el oro) */
void mueve(vec2 c, float k, out float su, out float an, out vec2 dr, out float th){ su = sep * (.35 + .65 * fract(k * 7.13)); an = sep * (fract(k * 3.7) - .5) * .45; dr = c * su * .10 + (vec2(fract(k * 11.3), fract(k * 5.9)) - .5) * su * .05;
  float dl = clamp(length(c - vi) / (asp * .95), 0., 1.) * .8 + fract(k * 2.3) * .2, lo = clamp(fp * 1.8 - dl, 0., 1.); th = 3.14159265 * lo * lo * (3. - 2. * lo); }
vec3 cuadro(sampler2D Ai, sampler2D Gi, vec4 pli, vec2 s, out float dn, out float gr, out vec3 N){ vec2 tc = alCuadro(s, pli, dn); vec3 C = dec(textureLod(Ai, tc, 0.).rgb) * dn; N = relieve(Ai, Gi, tc, pli.y, rel, 0.); gr = smoothstep(.035, .09, lum(textureLod(Ai, tc, 1.4).rgb) - lum(textureLod(Ai, tc, 0.).rgb)) * dn; return C; }
void main(){ vec2 s = (gl_FragCoord.xy / res - .5) * vec2(asp, 1.); vec4 pz = vec4(0); float su = 0., an = 0., th = 0., best = -1.; vec2 dr = vec2(0), p = s; bool hay = false;
  if (sep < .001 && fp < .001) { pz = parte(s); hay = true; }
  else { float r = sep * .7 / S; for (int i = 0; i < 9; i++) { vec2 of = i == 0 ? vec2(0) : vec2(cos(float(i) * .785398), sin(float(i) * .785398)) * r; vec4 c = parte(s + of); bool rep = false;
      float a, b, x; vec2 e; mueve(c.xy, c.z, a, b, e, x); float cs = cos(x); if (abs(cs) < .02) continue; vec2 v = rot((s - c.xy - e) / (1. + a * .35), -b); if (eje < .5) v.x /= cs; else v.y /= cs; vec2 q = c.xy + v; vec4 w = parte(q);
      if (length(w.xy - c.xy) > 1e-4) continue; float z = a + abs(sin(x)) * .3; if (z > best) { best = z; pz = w; su = a; an = b; dr = e; th = x; p = q; hay = true; } } }
  float cs = cos(th), ba = 0.; vec3 col = vec3(0), N = vec3(0, 0, 1); float dn = 0., gr = 0.;
  if (hay) { bool atras = cs < 0.; vec2 pb = atras ? (eje < .5 ? vec2(2. * pz.x - p.x, p.y) : vec2(p.x, 2. * pz.y - p.y)) : p; if (atras) col = cuadro(A2, G2, pl2, pb, dn, gr, N); else col = cuadro(A, G, pl, pb, dn, gr, N); /* sin ?: con parámetros de salida: algún traductor los calcula mal */
    vec3 L = normalize(vec3(cos(luzA), sin(luzA), 1.15)); float df = max(dot(N, L), 0.); col *= mix(1., .45 + .85 * df, min(rel, 1.)); col *= 1. + su * .35;
    ba = pz.w; }
  /* el oro: la junta, las grietas del barniz, el canto de la tesela al levantarse y lo que se ve por las rendijas */
  float w = ancho * (.75 + .5 * fract(pz.z * 9.1)), junta = hay ? 1. - smoothstep(w * .5, w, ba) : 0.; vec2 gd = vec2(dFdx(ba), dFdy(ba)); float gl0 = length(gd); vec2 gn = gl0 > 1e-6 ? gd / gl0 : vec2(0);
  float h = sqrt(max(0., 1. - ba * ba / (w * w))), x = clamp(ba / w, 0., 1.); vec3 nb = normalize(vec3(-gn * x / max(h, .25) * .9, 1.)), L = normalize(vec3(cos(luzA), sin(luzA), 1.15));
  float es = pow(max(dot(nb, normalize(L + vec3(0, 0, 1))), 0.), 28.), dv = length(s - vi), ola = pow(1. - fract(dv * 5. - anillo), 7.) * smoothstep(.0, .08, dv), o2 = (dv - fract(anillo * .25) * asp * 1.4) / .05, ola2 = exp(-o2 * o2); /* nunca pow con base negativa: da NaN */
  vec3 g = vec3(1., .66, .26), oroC = g * (.22 + 1.5 * es + (1.3 * ola + 1.8 * ola2) * oro) * (.85 + .5 * golpe);
  float dentro = max(dn, 1. - smoothstep(0., .03, length(max(abs(s) - vec2(asp, 1.) * .5, 0.))) * .0);
  col = mix(col, oroC, junta * dn);
  col = mix(col, g * (.5 + 1.2 * es + 1.5 * ola) * .9, gr * barniz * (.35 + .65 * ola));
  if (hay) { float canto = su * (1. - smoothstep(w, w * 2.6, ba)); col = mix(col, g * (.3 + 1.2 * es), canto * .7 * dn); if (abs(cs) < .15) col = mix(col, g * .5, (1. - abs(cs) / .15) * dn); }
  else col = g * .018 * smoothstep(.3, .9, fbm(s * 4. + t * .03)) * sep;
  o = vec4(col * brillo, 1.); }`;
// ---------- el acabado, para los dos ----------
const FS_FIN = H + `uniform sampler2D T; uniform vec2 res; uniform float halo, grano, vin, t, calor, bri; out vec4 o;
vec3 su(vec2 u, float l){ vec2 e = .75 * exp2(l) / res; return .25 * (textureLod(T, u + e * vec2(.5, 1.), l).rgb + textureLod(T, u + e * vec2(-1., .5), l).rgb + textureLod(T, u + e * vec2(-.5, -1.), l).rgb + textureLod(T, u + e * vec2(1., -.5), l).rgb); }
void main(){ vec2 u = gl_FragCoord.xy / res; float q = log2(min(res.x, res.y) / 420.); vec3 c = textureLod(T, u, 0.).rgb, b = su(u, max(2. + q, .5)) * .45 + su(u, max(3.4 + q, 1.)) * .33 + su(u, max(4.8 + q, 1.5)) * .22; c += b * halo; c *= bri;
  c *= 1. - vin * smoothstep(.4, 1.1, length((u - .5) * vec2(1.2, 1.))); c = mix(c, c * vec3(1.06, 1., .9), calor);
  c = max(c, 0.); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  float r = h2(gl_FragCoord.xy + fract(t) * 91.), r2 = h2(gl_FragCoord.yx + fract(t) * 47.); c += (r + r2 - 1.) * (grano * .03 + 1.1 / 255.); o = vec4(c, 1.); }`;

export class Retablo {
  constructor(gl) { this.gl = gl; const c = f => compile(gl, FULLSCREEN_VS, f); this.p = { est: c(FS_EST), vela: c(FS_VELA), kin: c(FS_KIN), fin: c(FS_FIN) }; this.L = {}; this.vacio = gl.createVertexArray();
    this.i = 0; this.a = 1.7; this.g = 0; this.ag = 0; this.ven = 0; this.vLado = 1; this.fade = 0; this.tc = 0; this.cambia = 0; this.nk = 0; this.tiro = null; this.est = 0; this.t0 = 0; this.sep = 0; this.fp = 0; this.anillo = 0; this.vi = [0, 0]; this.eje = 0; this.ep = 0; this.lt = null; }
  u(p, o) { const gl = this.gl; gl.useProgram(p.p); let q = 0; for (const k in o) { const l = p.u[k], v = o[k]; if (l == null) continue; if (v && v.t) { gl.activeTexture(gl.TEXTURE0 + q); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(l, q++); } else if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); } }
  // dónde va el cuadro: entero (con negro alrededor) o llenando la pantalla, y un vaivén muy lento
  sitio(s, asp, P, t) { const pa = s.asp, e = P.foEncaje ?? 0, z = (P.foZoom ?? 1) * (1 + .035 * Math.sin(t * .045)), Hp = (Math.min(1, asp / pa) * (1 - e) + Math.max(1, asp / pa) * e) * z, mv = P.foCam ?? 1; return [Hp, pa, .012 * mv * Math.sin(t * .037) * pa, .01 * mv * Math.sin(t * .029 + 1.3)]; }
  draw(P, W, Hh, t, out, L, golpe, hayMus) { const gl = this.gl, dt = this.lt == null ? 1 / 60 : lim(t - this.lt, .001, .08); this.lt = t; if (!L.length) { gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (this.tIni == null) { this.tIni = t; this.t0 = t; this.tc = t; } const asp = W / Hh, lv = P.lv || [0, 0, 0, 0], mus = P.foMus ?? 1, vel = P.foVel ?? 1, M = L.length, modo = Math.round(P.foMode || 0); if (golpe) this.nk++;
    const g0 = (lv[0] || 0) * mus; this.g += (g0 - this.g) * (1 - Math.exp(-dt * (g0 > this.g ? 9 : 1.4))); const a0 = (lv[2] || 0) * mus; this.ag += (a0 - this.ag) * (1 - Math.exp(-dt * (a0 > this.ag ? 12 : 3)));
    const cada = Math.max(4, Math.round(P.foCada ?? 16)), frase = golpe && this.nk % cada === 0 || !hayMus && t - this.t0 > 20 / Math.max(.2, vel), tiro = P.foTiro || 0, aMano = this.tiro != null && tiro !== this.tiro; this.tiro = tiro;
    const S = tex(gl, this.L, 'S', W, Hh, 'RGBA16F', true, false, true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.bindVertexArray(this.vacio);
    if (modo === 5) { // ---- Vela
      const s = L[this.i % M]; if (M > 1 && t - this.tc > (P.foCambio ?? 40) / Math.max(.2, vel) && this.cambia === 0) this.cambia = 1; if (t < this.tc) this.tc = t;
      if (this.cambia === 1) { this.fade -= dt / 1.4; if (this.fade <= 0) { this.fade = 0; this.i = (this.i + 1) % M; this.cambia = 2; this.borra = true; } } else this.fade = Math.min(1, this.fade + dt / 1.8); if (this.cambia === 2 && this.fade >= 1) { this.cambia = 0; this.tc = t; }
      this.a += dt * vel * (.05 + .2 * this.g); const a = this.a, pa = s.asp, Lp = [pa * (.5 + .37 * Math.sin(a) + .06 * Math.sin(a * 2.7 + .4)), .5 + .34 * Math.sin(a * 1.37 + .8) + .05 * Math.sin(a * 3.1), .09 + .06 * (.5 + .5 * Math.sin(a * .9))];
      const llama = (.84 + .09 * Math.sin(t * 6.1) * Math.sin(t * 4.3 + 1) + .07 * Math.sin(t * 17.3) * (.4 + this.ag)) * (1 + .4 * this.g), lr = (P.foLuzR ?? 1) * .34 * (1 + .18 * this.g);
      if ((frase || aMano) && (P.foVentana ?? 1) > 0) { this.ven = Math.max(this.ven, 1); this.vLado = -this.vLado; this.t0 = t; } else if (frase) this.t0 = t; const ven = (this.vEnv = (this.vEnv || 0) + (Math.min(1, this.ven) - (this.vEnv || 0)) * (1 - Math.exp(-dt * 14))) * (P.foVentana ?? 1); this.ven = Math.max(0, this.ven - dt / 2.4);
      // la estela del color, en el sitio del cuadro
      const E0 = tex(gl, this.L, 'E0', 384, 384, 'RGBA16F', true), E1 = tex(gl, this.L, 'E1', 384, 384, 'RGBA16F', true); if (this.borra || !this.eIni) { for (const e of [E0, E1]) { gl.bindFramebuffer(gl.FRAMEBUFFER, e.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } this.borra = false; this.eIni = true; }
      const [Ea, Eb] = this.ep ? [E1, E0] : [E0, E1]; this.ep ^= 1; gl.bindFramebuffer(gl.FRAMEBUFFER, Eb.fb); gl.viewport(0, 0, 384, 384); this.u(this.p.est, { E: Ea, Lp, pa, lr, llama: llama * this.fade, baja: dt / Math.max(.5, P.foMem ?? 9), ven: ven * .85 }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const wD = (() => { const v = [this.vLado * .9, .35, .5], n = Math.hypot(...v); return v.map(x => x / n); })();
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, W, Hh); this.u(this.p.vela, { A: s.A, G: s.G, E: Eb, res: [W, Hh], pl: this.sitio(s, asp, P, t), Lp, cc: [1, .6, .3], amC: [.42, .5, .7], wD, wC: [.55, .66, 1], asp, lr, llama, amb: (P.foAmb ?? .5) * .22, ven, barniz: P.foBarniz ?? 1, rel: P.foRel ?? 1, imp: P.foEmpaste ?? 1, color0: Math.round(P.foMat ?? 1) === 0 ? 1 : P.foColor ?? 0, mat: P.foMat ?? 1, fade: this.fade, t }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { // ---- Kintsugi
      const s = L[this.i % M], s2 = L[(this.i + (M > 1 ? 1 : 0)) % M], gira = (P.foGira ?? 1) > .5;
      if ((frase || aMano) && this.est === 0) { this.est = 1; this.t0 = t; this.vi = [(Math.random() - .5) * asp * .7, (Math.random() - .5) * .7]; this.eje = Math.random() < .65 ? 0 : 1; } else if (frase) this.t0 = t;
      const T = t - this.t0, dur = 2.6 / Math.max(.25, vel);
      if (this.est === 1) { this.sep = sua(T / .45); if (T > .5) { if (gira) { this.fp = lim((T - .5) / dur); if (this.fp >= 1) { this.i = (this.i + (M > 1 ? 1 : 0)) % M; this.fp = 0; this.est = 2; this.t1 = t; } } else if (T > 1.4) { this.est = 2; this.t1 = t; } } }
      else if (this.est === 2) { this.sep = 1 - sua((t - this.t1) / (3 / Math.max(.25, vel))); if (this.sep <= 0) { this.sep = 0; this.est = 0; } }
      this.anillo += dt * vel * (.18 + 1.1 * this.g); const A = this.est === 2 ? L[this.i % M] : s, B = this.est === 2 ? A : s2;
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, W, Hh); this.u(this.p.kin, { A: A.A, G: A.G, A2: B.A, G2: B.G, pl: this.sitio(A, asp, P, t), pl2: this.sitio(B, asp, P, t), res: [W, Hh], vi: this.vi, asp, S: 1 / Math.max(.02, (P.foTesela ?? .18)), frac: P.foFrac ?? 0, sep: this.sep * (P.foSepara ?? 1), fp: this.fp, eje: this.eje, ancho: (P.foOro ?? 1) * .0024, oro: P.foVierte ?? 1, barniz: P.foBarniz ?? .5, rel: P.foRel ?? 1, imp: P.foEmpaste ?? 1, anillo: this.anillo, luzA: 2.2 + .35 * Math.sin(t * .05), t, golpe: this.g, brillo: 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh);
    this.u(this.p.fin, { T: S, res: [W, Hh], halo: (P.foHalo ?? .6) * (modo === 5 ? .5 : .38), grano: P.foGrano ?? .6, vin: P.foVin ?? .7, t, calor: modo === 5 ? .5 : .2, bri: P.foBri ?? 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); }
  dispose() { const gl = this.gl; for (const k in this.L) { gl.deleteTexture(this.L[k].t); gl.deleteFramebuffer(this.L[k].fb); } gl.deleteVertexArray(this.vacio); for (const k in this.p) gl.deleteProgram(this.p[k].p); }
}
