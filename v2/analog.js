// MESA: simulación de mesa de vídeo analógica (síntesis de vídeo + señal VHS/TBC + monitor CRT).
// Paso A (señal): a resolución SD, con realimentación del fotograma anterior.
// Paso B (CRT): a resolución de salida: curvatura, convergencia, halo, líneas de barrido, máscara de fósforo.
import { compile, FULLSCREEN_VS } from './depth.js';
import { BARRE_GL } from './luces.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
`;

const FS_SIG = HEAD + `
uniform sampler2D S; uniform sampler2D F; uniform sampler2D G;
uniform vec2 res; uniform float t, lines, hasG, keyCut, keyOn, rollOff, rollBar, useF;
uniform vec4 fit;
uniform float fold, foldFreq, foldPhase, colorize, poster, bgFlat, bgTex, fb, fbZoom, fbRot, fbHue;
uniform float tear, sync, tracking, dropout, bleed, ring, melt, mosh, swap, persist, neg;
uniform float raster, rSpace, rAmp, foldX, foldY, rainbow, solar, bgNoise, bgDens, edges, edgeOnly, emboss, warp, vsmear;
uniform vec3 edgeCol; uniform float hatch, hatchV, htone, hueA;
uniform vec3 pal[4]; uniform vec3 bgCol;
out vec4 o;
vec3 PF(vec2 q){ return textureLod(F, q, 0.0).rgb; }
vec3 hsv(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
vec3 yiq(vec3 c){ return vec3(luma(c), dot(c, vec3(0.596, -0.274, -0.322)), dot(c, vec3(0.211, -0.523, 0.312))); }
vec3 rgb(vec3 y){ return vec3(y.x + 0.956 * y.y + 0.621 * y.z, y.x - 0.272 * y.y - 0.647 * y.z, y.x - 1.106 * y.y + 1.703 * y.z); }
vec3 palette(float x){ x = clamp(x, 0.0, 1.0) * 3.0;
  return x < 1.0 ? mix(pal[0], pal[1], x) : x < 2.0 ? mix(pal[1], pal[2], x - 1.0) : mix(pal[2], pal[3], x - 2.0); }
float keyAt(vec2 uv){ // 1 = persona (por profundidad; sin profundidad, por luminosidad)
  if (hasG > 0.5) { vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0;
    return smoothstep(keyCut - 0.07, keyCut + 0.07, texture(G, q).r); }
  return smoothstep(keyCut - 0.1, keyCut + 0.1, luma(texture(S, uv).rgb));
}
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  float y = fract(uv.y + rollOff);
  float L = floor((1.0 - y) * lines);
  float fr = floor(t * 30.0), bs = floor(t * 6.0);
  float dx = 0.0;
  // sincronía horizontal: ondulación, temblor por línea y doblez en la parte de arriba
  dx += sync * (sin(L * 0.045 + t * 2.3) * 0.006 + (h1(L + fr * 7.0) - 0.5) * 0.004);
  dx += sync * 0.06 * pow(max(0.0, 1.0 - (1.0 - y) / 0.08), 2.0) * sin(t * 1.7 + L * 0.3);
  // desgarro: bandas de altura variable desplazadas
  float band = floor(L / (3.0 + floor(h1(bs) * 40.0)));
  if (h1(band * 3.1 + bs * 17.3) > 1.0 - tear * 0.55) dx += (h1(band + bs * 1.7) - 0.5) * 0.35 * tear;
  // banda de tracking que recorre la imagen
  float tp = fract(t * 0.13), inT = tracking * smoothstep(0.07, 0.0, abs((1.0 - y) - tp));
  dx += inT * (h1(L + fr) - 0.5) * 0.08;
  vec2 su = vec2(uv.x + dx, y);
  // deformación líquida
  if (warp > 0.0) su += vec2(sin(su.y * 7.0 + t * 0.9 + sin(su.x * 5.0 + t * 0.6) * 2.0), cos(su.x * 6.0 - t * 0.7 + sin(su.y * 4.0) * 2.0)) * warp * 0.03;
  // estiramiento vertical: columnas cuyos píxeles se alargan desde un punto de corte
  if (vsmear > 0.0) { float cx = floor(su.x * res.x / 2.0);
    if (h1(cx * 1.37 + bs * 3.1) < vsmear * 0.8) { float cut = h1(cx + bs * 7.7); su.y = h1(cx * 5.3 + bs) > 0.5 ? max(su.y, cut) : min(su.y, cut); } }
  float px = 1.0 / res.x;
  vec3 Y = yiq(texture(S, su).rgb);
  if (ring > 0.0) { float yl = luma(texture(S, su - vec2(px * 2.5, 0.0)).rgb); Y.x += (Y.x - yl) * ring * 1.6; }
  if (bleed > 0.0) { vec2 iq = vec2(0.0); float wd = bleed * px * 9.0;
    for (int k = 0; k < 5; k++) iq += yiq(texture(S, su - vec2(wd * (float(k) + 1.0), 0.0)).rgb).yz;
    Y.yz = mix(Y.yz, iq / 5.0, min(1.0, bleed * 1.5)) * (1.0 + bleed * 0.6); }
  vec3 c = rgb(Y);
  // Rutt-Etra: líneas horizontales que se levantan con el brillo
  if (raster > 0.0) {
    float ypx = su.y * res.y, n0 = floor(ypx / rSpace); vec3 acc = vec3(0.0);
    for (int k = -3; k <= 2; k++) {
      float yl = (n0 + float(k) + 0.5) * rSpace;
      vec3 cs = textureLod(S, vec2(su.x, yl / res.y), 1.0).rgb; float lq = luma(cs);
      float yc = yl + lq * rAmp * rSpace * 3.0, w = rSpace * 0.2 * (0.4 + lq);
      acc = max(acc, cs * 1.35 * smoothstep(w + 0.8, w * 0.3, abs(ypx - yc)) * smoothstep(0.03, 0.12, lq));
    }
    c = mix(c, acc, raster);
  }
  // trama de líneas: el grosor de cada línea depende del brillo y se ondula con el relieve
  if (hatch > 0.0) { float lh = luma(textureLod(S, su, 1.5).rgb);
    float d = abs(fract((hatchV > 0.5 ? gl_FragCoord.x : gl_FragCoord.y) / rSpace + lh * rAmp * 1.5) - 0.5) * 2.0;
    c = mix(c, clamp(c / max(luma(c), 0.15), 0.0, 1.6) * 0.85 * smoothstep(lh + 0.12, lh - 0.12, d), hatch); }
  // trama de puntos (LED / fósforo): el tamaño de cada punto depende del brillo
  if (htone > 0.0) { vec2 cc = (floor(gl_FragCoord.xy / rSpace) + 0.5) * rSpace;
    vec3 cs = textureLod(S, cc / res, 1.0).rgb; float lq = luma(cs), r = 0.5 * sqrt(lq);
    float dt = smoothstep(r + 0.07, r - 0.07, length(gl_FragCoord.xy - cc) / rSpace) * step(0.05, lq);
    c = mix(c, clamp(cs / max(lq, 0.2), 0.0, 1.6) * 0.85 * dt, htone); }
  float l = clamp(luma(c), 0.0, 1.0);
  float m = keyOn > 0.5 ? keyAt(su) * smoothstep(0.03, 0.14, luma(textureLod(S, su, 2.5).rgb)) : 1.0; // las zonas muy oscuras cuentan como fondo
  // sintetizador: plegado de luminancia (cebra) y coloreado, solo sobre las personas
  float z = l;
  // luminosidad suavizada: bandas limpias que siguen el relieve; «Líneas H/V» las convierten en rayas onduladas
  float ls = clamp(luma(textureLod(S, su, 2.5).rgb) * 0.7 + l * 0.3, 0.0, 1.0);
  float f = ls * foldFreq + foldPhase + gl_FragCoord.y * 0.25 * foldY + gl_FragCoord.x * 0.25 * foldX;
  if (fold > 0.0) z = mix(l, smoothstep(0.38, 0.62, abs(fract(f) * 2.0 - 1.0)), fold);
  vec3 pc = mix(mix(c, vec3(z), fold), palette(z), colorize);
  if (rainbow > 0.0) pc = mix(pc, hsv(fract(f * 0.37 + t * 0.05)) * (0.25 + 0.85 * z), rainbow);
  if (poster > 0.0) { float lv = mix(24.0, 2.0, poster); pc = floor(pc * lv + 0.5) / lv; }
  vec3 bg = mix(c, bgCol * mix(1.0, 0.3 + 1.1 * l, bgTex), bgFlat);
  if (bgNoise > 0.0) { float nz = h2(floor(gl_FragCoord.xy / 1.5) + fr * 1.31);
    bg = mix(bg, bgCol * step(1.0 - (0.03 + 0.6 * bgDens), nz) * (0.6 + 0.8 * h2(gl_FragCoord.xy + fr)), bgNoise); }
  vec3 outc = mix(bg, pc, m);
  // cambio de canales por zonas
  vec2 blk = floor(su * vec2(6.0, 10.0));
  if (h2(blk + bs * 0.37) < swap * 0.35) outc = outc.gbr;
  outc = mix(outc, 1.0 - abs(1.0 - 2.0 * outc), solar);
  // bordes de neón y relieve
  if (edges > 0.0 || emboss > 0.0 || edgeOnly > 0.0) {
    vec2 e = vec2(1.2 / res.x, 1.2 / res.y);
    float lx1 = luma(textureLod(S, su + vec2(e.x, 0.0), 1.5).rgb), lx0 = luma(textureLod(S, su - vec2(e.x, 0.0), 1.5).rgb);
    float ly1 = luma(textureLod(S, su + vec2(0.0, e.y), 1.5).rgb), ly0 = luma(textureLod(S, su - vec2(0.0, e.y), 1.5).rgb);
    float ed = smoothstep(0.14, 0.5, length(vec2(lx1 - lx0, ly1 - ly0)) * 3.0); ed *= ed; // líneas finas, no manchas
    outc = mix(outc, outc * ed, edgeOnly) + edgeCol * ed * edges + ((lx0 - lx1) + (ly1 - ly0)) * emboss * 2.5;
  }
  if (hueA != 0.0) { vec3 q = yiq(outc); float ch = cos(hueA), sh = sin(hueA); q.yz = mat2(ch, -sh, sh, ch) * q.yz; outc = rgb(q); } // deriva de tono
  outc = mix(outc, 1.0 - outc, neg);
  // realimentación de vídeo (en el fondo): zoom, giro, ondulación y giro de tono
  if (fb > 0.0 && useF > 0.5) {
    vec2 c0 = uv - 0.5; float cs = cos(fbRot), sn = sin(fbRot);
    c0 = mat2(cs, -sn, sn, cs) * c0 / fbZoom;
    c0 += vec2(sin(uv.y * 9.0 + t * 1.3), cos(uv.x * 7.0 + t)) * 0.003;
    vec3 pv = yiq(PF(c0 + 0.5)); float ch = cos(fbHue), sh = sin(fbHue);
    pv.yz = mat2(ch, -sh, sh, ch) * pv.yz * 1.02;
    outc = mix(outc, rgb(pv), fb * (keyOn > 0.5 ? 1.0 - m : 0.9));
  }
  // derretido: los píxeles claros del fotograma anterior gotean hacia abajo
  if (melt > 0.0 && useF > 0.5) { vec3 pa = PF(uv + vec2(0.0, (1.0 + melt * 5.0) / res.y));
    if (luma(pa) > luma(outc) + 0.04) outc = mix(outc, pa, melt * 0.97); }
  // datamosh: bloques que se quedan con la imagen anterior desplazada
  vec2 bk = floor(gl_FragCoord.xy / 16.0);
  if (useF > 0.5 && h2(bk + floor(t * 4.0)) < mosh * 0.6) outc = PF(uv + (vec2(h2(bk + 1.3), h2(bk + 7.1)) - 0.5) * 0.02 * mosh);
  // pérdidas de señal (dropouts) y ruido en la banda de tracking
  if (h1(L * 1.7 + fr * 13.0) < dropout * 0.05 && abs(uv.x - h1(L + fr)) < 0.3 * h1(L * 3.0 + fr)) outc = mix(outc, vec3(h2(gl_FragCoord.xy + fr)), 0.85);
  outc = mix(outc, vec3(h2(gl_FragCoord.xy * 0.7 + fr)), inT * 0.55 * step(0.5, h1(L * 5.0 + fr)));
  if (persist > 0.0 && useF > 0.5) outc = max(outc, PF(uv) * persist * 0.92);
  if (rollBar > 0.5) outc *= smoothstep(0.0, 0.012, y) * smoothstep(0.0, 0.012, 1.0 - y) * 0.9 + 0.1 * step(0.03, y);
  o = vec4(clamp(outc, 0.0, 1.0), 1.0);
}`;

const FS_CRT = HEAD + BARRE_GL + `
uniform vec4 bar; uniform float vig;
uniform sampler2D H; uniform sampler2D D; uniform vec2 res; uniform float t, lines, scan, beam, mask, maskType, curve, halo, conv, flicker, snow, tbar, blk;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res, cuv = uv; float ins = 1.0;
  if (curve > 0.0) { vec2 c = uv * 2.0 - 1.0; c *= 1.0 + curve * 0.14 * dot(c, c); cuv = c * 0.5 + 0.5;
    vec2 e = smoothstep(0.0, 0.008, cuv) * smoothstep(0.0, 0.008, 1.0 - cuv); ins = e.x * e.y; }
  vec2 cv = vec2(conv * 0.004, conv * 0.0015);
  vec3 c = vec3(texture(H, cuv + cv).r, texture(H, cuv).g, texture(H, cuv - cv).b);
  if (halo > 0.0) c += (textureLod(H, cuv, 3.0).rgb * 0.5 + textureLod(H, cuv, 5.0).rgb) * halo * 0.5;
  // líneas de barrido: el haz se ensancha en las zonas claras
  float L = min(lines, res.y / 2.5), fy = fract((1.0 - cuv.y) * L) - 0.5;
  float w = mix(0.33, 0.22 + 0.3 * clamp(luma(c), 0.0, 1.0), beam);
  c *= mix(1.0, exp(-fy * fy / (2.0 * w * w)) * 1.65, scan);
  // máscara de fósforo: 0 rejilla de apertura, 1 ranuras, 2 puntos
  vec2 p = gl_FragCoord.xy; float sz = max(1.0, floor(res.y / 540.0 + 0.5));
  float col = floor(p.x / sz), row = floor(p.y / sz), gap = 1.0;
  if (maskType > 1.5) col += mod(row, 2.0) * 1.5;
  if (maskType > 0.5 && maskType < 1.5) gap = mod(row + mod(floor(col / 3.0), 2.0) * 2.0, 4.0) < 1.0 ? 0.4 : 1.0;
  if (maskType > 1.5) gap = mod(row, 2.0) < 1.0 ? 1.0 : 0.7;
  float k = mod(floor(col), 3.0);
  vec3 mk = (k < 1.0 ? vec3(1.0, 0.22, 0.22) : k < 2.0 ? vec3(0.22, 1.0, 0.22) : vec3(0.22, 0.22, 1.0)) * gap;
  c *= mix(vec3(1.0), mk * 1.7, mask);
  c *= 1.0 - flicker * (0.14 * (0.5 + 0.5 * sin((cuv.y - t * 0.22) * 6.2832)) + 0.05 * h1(floor(t * 50.0)));
  c = mix(c, vec3(h2(p + fract(t * 7.0) * 100.0)), snow * 0.6);
  c *= ins; c = barre(c, uv, res, bar); { vec2 vq = (uv - 0.5) * res / min(res.x, res.y); c *= 1.0 - vig * smoothstep(0.35, 1.05, length(vq)); }   // luz que barre y caída hacia el negro
  vec3 fc = mix(texture(D, uv).rgb, clamp(c, 0.0, 1.0), tbar);
  o = vec4(max(fc - blk, 0.0) / max(1.0 - blk, 0.05), 1.0);   // cantidad de negro al final de la cadena
}`;

function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

export class Analog {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    this.pSig = compile(gl, FULLSCREEN_VS, FS_SIG); this.pCrt = compile(gl, FULLSCREEN_VS, FS_CRT);
    this.hi = 0; this.n = 0; this.roll = 0; this.fp = 0; this.lt = 0; this.hist = null; this.src = null;
  }
  // destino donde el posprocesado normal deja la imagen antes de la mesa
  target(W, H) {
    const gl = this.gl;
    if (!this.src || this.src.w !== W || this.src.h !== H) { if (this.src) this.R.free(this.src); this.src = this.R.mipTarget(W, H); }
    const aH = Math.min(H, 540), aW = Math.max(2, Math.round(aH * W / H));
    if (!this.hist || this.hist[0].w !== aW || this.hist[0].h !== aH) {
      if (this.hist) this.hist.forEach(h => this.R.free(h));
      this.hist = [this.R.mipTarget(aW, aH), this.R.mipTarget(aW, aH)];
      this.fresh = 2; // al crear la memoria no hay fotograma anterior: no se usa hasta tener dos
    }
    return this.src;
  }
  run(P, W, H, t) {
    const gl = this.gl, R = this.R;
    const dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    // rodado vertical: avanza con «roll» y vuelve a encajar el cuadro al soltarlo
    if (P.roll > 0.01) this.roll += dt * P.roll * 1.6;
    else this.roll += (Math.round(this.roll) - this.roll) * Math.min(1, dt * 6);
    const rollOff = this.roll - Math.floor(this.roll), rolling = Math.abs(this.roll - Math.round(this.roll)) > 0.004;
    this.fp += dt * (P.foldSpeed || 0) + (P.foldKick || 0);
    const hold = 1 + Math.round((P.stutter || 0) * 7);
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, this.src.t); gl.generateMipmap(gl.TEXTURE_2D);
    if (this.fresh || (!P.freeze && (this.n++ % hold === 0))) {
      const src = this.hist[this.hi], dst = this.hist[1 - this.hi]; this.hi = 1 - this.hi;
      const u = this.pSig.u; gl.useProgram(this.pSig.p);
      R.bind(0, this.src.t, u.S); R.bind(1, src.t, u.F);
      const hasG = P.keyOn !== false && R.grid ? 1 : 0; R.bind(2, hasG ? R.grid.t : this.src.t, u.G);
      gl.uniform2f(u.res, dst.w, dst.h); gl.uniform1f(u.t, t); gl.uniform1f(u.lines, P.lines || 288);
      gl.uniform1f(u.hasG, hasG); gl.uniform1f(u.keyCut, P.keyCut); gl.uniform1f(u.keyOn, P.keyOn === false ? 0 : 1);
      gl.uniform1f(u.useF, this.fresh ? 0 : 1); if (this.fresh) this.fresh--; gl.uniform1f(u.rollOff, rollOff); gl.uniform1f(u.rollBar, rolling ? 1 : 0); gl.uniform4fv(u.fit, R.coverFit(W, H));
      for (const k of ['fold', 'foldFreq', 'colorize', 'poster', 'bgFlat', 'bgTex', 'fb', 'fbZoom', 'fbRot', 'fbHue', 'tear', 'sync', 'tracking', 'dropout', 'bleed', 'ring', 'melt', 'mosh', 'swap', 'neg', 'raster', 'rAmp', 'foldX', 'foldY', 'rainbow', 'solar', 'bgNoise', 'bgDens', 'edges', 'edgeOnly', 'emboss', 'warp', 'vsmear', 'hatch', 'hatchV', 'htone'])
        gl.uniform1f(u[k], +P[k] || 0);
      gl.uniform1f(u.fbZoom, P.fbZoom || 1); gl.uniform1f(u.hueA, (P.hueA || 0) * Math.PI / 180); gl.uniform1f(u.rSpace, (P.rSpace || 6) * dst.h / 540); gl.uniform3fv(u.edgeCol, hex(P.edgeColor || P.palette[3])); gl.uniform1f(u.persist, +P.phos || 0); gl.uniform1f(u.foldPhase, this.fp);
      gl.uniform3fv(u.pal, P.palette.flatMap(hex)); gl.uniform3fv(u.bgCol, P.bgRGB || hex(P.bgColor || P.palette[2]));
      R.quad(this.pSig, dst, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, dst.t); gl.generateMipmap(gl.TEXTURE_2D);
    }
    const u = this.pCrt.u; gl.useProgram(this.pCrt.p); gl.uniform1f(u.blk, P.black || 0);
    R.bind(0, this.hist[this.hi].t, u.H); // el último fotograma de señal escrito
    R.bind(1, this.src.t, u.D); gl.uniform4fv(u.bar, R.barU || [0, 0, 9, 0]); gl.uniform1f(u.vig, P.vignette || 0);
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, t); gl.uniform1f(u.lines, P.lines || 288);
    for (const k of ['beam', 'mask', 'curve', 'halo', 'conv', 'flicker', 'snow']) gl.uniform1f(u[k], +P[k] || 0);
    gl.uniform1f(u.scan, +P.scanl || 0); gl.uniform1f(u.maskType, Math.round(P.maskType || 0)); gl.uniform1f(u.tbar, P.tbar ?? 1);
    R.quad(this.pCrt, null, W, H);
  }
}
