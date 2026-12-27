// NITIDEZ: la escena se dibuja más pequeña que la pantalla y aquí se amplía reconstruyendo los bordes, como en los juegos de móvil. Antes la ampliaba el navegador, borrosa.
// El algoritmo es Snapdragon Game Super Resolution 1 (Qualcomm, BSD-3-Clause, third_party/snapdragon-gsr-LICENSE-BSD-3.txt), pensado para la gráfica Adreno del S23: una sola pasada.
// Cambio nuestro: WebGL2 no tiene textureGather; cada lectura de cuatro puntos son cuatro texelFetch (12 en total, sin repetir ninguno).
import { compile, FULLSCREEN_VS } from './depth.js';
const FS = `#version 300 es
precision mediump float; precision highp int; uniform highp sampler2D S; uniform highp vec2 des, ori; uniform float fil; out vec4 o;
float lan(float x){ float a = x - 4., b = x * a - a; a *= a; return b * a; }
vec2 peso(float dx, float dy, float c, float s){ float x = (dx * dx + dy * dy) * .55 + clamp(abs(c) * s, 0., 1.), w = lan(x); return vec2(w, w * c); }
void main(){ highp vec2 uv = gl_FragCoord.xy / des, p = uv * ori - .5; highp vec2 b = floor(p); vec2 pl = vec2(p - b); ivec2 q = ivec2(b), m = ivec2(ori) - 1;
  vec3 c = textureLod(S, uv, 0.).rgb; if (fil < .01) { o = vec4(c, 1.); return; }
  #define G(x, y) texelFetch(S, clamp(q + ivec2(x, y), ivec2(0), m), 0).g
  float f = G(0, 0), g = G(1, 0), j = G(0, 1), k = G(1, 1), v = abs(f - j) + abs(c.g - f) + abs(c.g - j) + abs(g - k);   // los cuatro que rodean al punto
  if (v > 8. / 255.) { float e = G(-1, 0), h = G(2, 0), i = G(-1, 1), l = G(2, 1), a = G(0, -1), d = G(1, -1), n = G(0, 2), r = G(1, 2), me = (f + g + j + k) * .25;
    float s = 2.181818 / max(1e-3, abs(f - me) + abs(g - me) + abs(j - me) + abs(k - me) + abs(e - me) + abs(h - me) + abs(i - me) + abs(l - me) + abs(a - me) + abs(d - me) + abs(n - me) + abs(r - me));
    vec2 w = peso(pl.x, pl.y + 1., a - me, s) + peso(pl.x - 1., pl.y + 1., d - me, s) + peso(pl.x + 1., pl.y, e - me, s) + peso(pl.x, pl.y, f - me, s) + peso(pl.x - 1., pl.y, g - me, s) + peso(pl.x - 2., pl.y, h - me, s)
      + peso(pl.x + 1., pl.y - 1., i - me, s) + peso(pl.x, pl.y - 1., j - me, s) + peso(pl.x - 1., pl.y - 1., k - me, s) + peso(pl.x - 2., pl.y - 1., l - me, s) + peso(pl.x, pl.y - 2., n - me, s) + peso(pl.x - 1., pl.y - 2., r - me, s);
    float y = clamp((1. + fil) * w.y / w.x, min(min(f, g), min(j, k)) - me, max(max(f, g), max(j, k)) - me), dy = clamp(y - (c.g - me), -23. / 255., 23. / 255.); c = clamp(c + dy, 0., 1.); }
  o = vec4(c, 1.); }`;
export class Nitidez {
  constructor(gl) { this.gl = gl; this.p = compile(gl, FULLSCREEN_VS, FS); this.t = null; this.w = this.h = 0; }
  // la escena está en el lienzo, abajo a la izquierda (W×H); sale ocupando el lienzo entero (CW×CH)
  pinta(W, H, CW, CH, fil = 1) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
    if (this.w !== W || this.h !== H) { if (this.t) gl.deleteTexture(this.t); this.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB8, W, H); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); this.w = W; this.h = H; } else gl.bindTexture(gl.TEXTURE_2D, this.t);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR]); for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST]) gl.disable(c); gl.bindVertexArray(null); gl.useProgram(this.p.p); gl.uniform1i(this.p.u.S, 0); gl.uniform2f(this.p.u.des, CW, CH); gl.uniform2f(this.p.u.ori, W, H); gl.uniform1f(this.p.u.fil, fil); gl.viewport(0, 0, CW, CH); gl.drawArrays(gl.TRIANGLES, 0, 3); }
}
