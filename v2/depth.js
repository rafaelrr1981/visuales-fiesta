// Estimación de profundidad monocular en la GPU (WebGL2).
// Red FastDepth (MIT, MobileNet + decoder NNConv5) ejecutada capa a capa con shaders.
// Cada tensor C×H×W se guarda en una textura RGBA16F de (W·ceil(C/4)) × H:
// el «slice» s (canales 4s..4s+3) ocupa las columnas [s·W, (s+1)·W).

const VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); gl_Position = vec4(p*2.0-1.0,0.0,1.0); }`;

const FS_INPUT = `#version 300 es
precision highp float;
uniform sampler2D src; uniform vec4 crop; uniform float mirror;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / 224.0;            // fila 0 = parte superior de la imagen
  if (mirror > 0.5) uv.x = 1.0 - uv.x;
  uv = crop.xy + uv * crop.zw;
  o = vec4(texture(src, uv).rgb, 0.0);
}`;

const FS_CONV = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D X; uniform highp sampler2D Wt;
uniform int Win, Hin, Sin, Cin, K, Str, Pad, Wo, wOff, bOff, act, dw;
out vec4 o;
vec4 W(int i){ return texelFetch(Wt, ivec2(i & 2047, i >> 11), 0); }
void main(){
  ivec2 f = ivec2(gl_FragCoord.xy);
  int so = f.x / Wo; int ox = f.x - so*Wo; int oy = f.y;
  vec4 acc = W(bOff + so);
  int ix0 = ox*Str - Pad, iy0 = oy*Str - Pad;
  int KK = K*K;
  if (dw == 1) {
    for (int ky = 0; ky < K; ky++) { int iy = iy0 + ky; if (iy < 0 || iy >= Hin) continue;
      for (int kx = 0; kx < K; kx++) { int ix = ix0 + kx; if (ix < 0 || ix >= Win) continue;
        acc += W(wOff + so*KK + ky*K + kx) * texelFetch(X, ivec2(so*Win + ix, iy), 0);
      } }
  } else {
    for (int cs = 0; cs < Sin; cs++) {
      for (int ky = 0; ky < K; ky++) { int iy = iy0 + ky; if (iy < 0 || iy >= Hin) continue;
        for (int kx = 0; kx < K; kx++) { int ix = ix0 + kx; if (ix < 0 || ix >= Win) continue;
          vec4 v = texelFetch(X, ivec2(cs*Win + ix, iy), 0);
          int b = wOff + (so*Cin + cs*4)*KK + ky*K + kx;
          acc += W(b)*v.x + W(b+KK)*v.y + W(b+2*KK)*v.z + W(b+3*KK)*v.w;
        } }
    }
  }
  if (act == 1) acc = max(acc, 0.0); else if (act == 2) acc = clamp(acc, 0.0, 6.0);
  o = acc;
}`;

const FS_UP = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D X; uniform int Win, Wo, F;
out vec4 o;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy); int s = f.x / Wo; int x = f.x - s*Wo;
  o = texelFetch(X, ivec2(s*Win + x/F, f.y/F), 0); }`;

const FS_ADD = `#version 300 es
precision highp float;
uniform sampler2D A; uniform sampler2D B; out vec4 o;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy); o = texelFetch(A, f, 0) + texelFetch(B, f, 0); }`;

export function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
export const FULLSCREEN_VS = VS;

export function makeTarget(gl, w, h, fmt = 'RGBA16F', filter = gl.NEAREST) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  const f = { RGBA16F: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], RGBA8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], R16F: [gl.R16F, gl.RED, gl.HALF_FLOAT], RGBA32F: [gl.RGBA32F, gl.RGBA, gl.FLOAT] }[fmt];
  gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, f[1], f[2], null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok) throw new Error('No se puede renderizar a ' + fmt + ' en esta GPU');
  return { t, fb, w, h };
}

export class DepthNet {
  constructor(gl, model, weights) {
    this.gl = gl; this.model = model;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
      throw new Error('La GPU no admite texturas de coma flotante');
    this.pInput = compile(gl, VS, FS_INPUT); this.pConv = compile(gl, VS, FS_CONV);
    this.pUp = compile(gl, VS, FS_UP); this.pAdd = compile(gl, VS, FS_ADD);
    // pesos en una textura RGBA16F de 2048 de ancho
    const n = model.n, rows = Math.ceil(n / 2048);
    const buf = new Uint16Array(2048 * rows * 4); buf.set(weights);
    this.wt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.wt);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 2048, rows, 0, gl.RGBA, gl.HALF_FLOAT, buf);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    // planificar tamaños y asignar texturas
    const shape = { input: [3, 224, 224] };
    for (const L of model.layers) {
      const [c, h, w] = shape[L.x];
      if (L.op === 'conv') { const ho = Math.floor((h + 2 * L.p - L.k) / L.s) + 1, wo = Math.floor((w + 2 * L.p - L.k) / L.s) + 1; shape[L.y] = [L.cout, ho, wo]; }
      else if (L.op === 'up') shape[L.y] = [c, h * L.f, w * L.f];
      else shape[L.y] = [c, h, w];
    }
    this.shape = shape; this.tex = {};
    for (const k in shape) { const [c, h, w] = shape[k]; this.tex[k] = makeTarget(gl, w * Math.ceil(c / 4), h); }
    this.out = this.tex[model.out];
  }
  // solo prepara la imagen 224×224 (sirve de guía de color aunque la profundidad venga de otro modelo)
  prep(srcTex, crop = [0, 0, 1, 1], mirror = 0) {
    const gl = this.gl; gl.disable(gl.BLEND);
    const T = this.tex;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.input.fb); gl.viewport(0, 0, 224, 224);
    gl.useProgram(this.pInput.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex);
    gl.uniform1i(this.pInput.u.src, 0); gl.uniform4fv(this.pInput.u.crop, crop); gl.uniform1f(this.pInput.u.mirror, mirror);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  run(srcTex, crop = [0, 0, 1, 1], mirror = 0) {
    const gl = this.gl; const T = this.tex;
    this.prep(srcTex, crop, mirror);
    for (const L of this.model.layers) {
      const o = T[L.y]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.viewport(0, 0, o.w, o.h);
      const [c, h, w] = this.shape[L.x];
      if (L.op === 'conv') {
        const P = this.pConv, u = P.u; gl.useProgram(P.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[L.x].t); gl.uniform1i(u.X, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.wt); gl.uniform1i(u.Wt, 1);
        gl.uniform1i(u.Win, w); gl.uniform1i(u.Hin, h); gl.uniform1i(u.Sin, Math.ceil(c / 4)); gl.uniform1i(u.Cin, L.cin);
        gl.uniform1i(u.K, L.k); gl.uniform1i(u.Str, L.s); gl.uniform1i(u.Pad, L.p); gl.uniform1i(u.Wo, this.shape[L.y][2]);
        gl.uniform1i(u.wOff, L.w); gl.uniform1i(u.bOff, L.b); gl.uniform1i(u.act, L.act === 'relu' ? 1 : L.act === 'relu6' ? 2 : 0); gl.uniform1i(u.dw, L.dw ? 1 : 0);
      } else if (L.op === 'up') {
        const P = this.pUp; gl.useProgram(P.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[L.x].t); gl.uniform1i(P.u.X, 0);
        gl.uniform1i(P.u.Win, w); gl.uniform1i(P.u.Wo, w * L.f); gl.uniform1i(P.u.F, L.f);
      } else {
        const P = this.pAdd; gl.useProgram(P.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[L.x].t); gl.uniform1i(P.u.A, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T[L.x2].t); gl.uniform1i(P.u.B, 1);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return this.out.t; // canal R = profundidad en metros (mayor = más lejos)
  }
  // Para pruebas: ejecuta la red con un tensor de entrada CHW Float32 ya preparado
  runTensor(chw) {
    const gl = this.gl, px = new Float32Array(224 * 224 * 4);
    for (let i = 0; i < 224 * 224; i++) { px[i * 4] = chw[i]; px[i * 4 + 1] = chw[224 * 224 + i]; px[i * 4 + 2] = chw[2 * 224 * 224 + i]; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 224, 224, 0, gl.RGBA, gl.FLOAT, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.run(t);
    return this.read();
  }
  read() {
    const gl = this.gl, o = this.out, px = new Float32Array(o.w * o.h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.readPixels(0, 0, o.w, o.h, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const r = new Float32Array(o.w * o.h); for (let i = 0; i < r.length; i++) r[i] = px[i * 4];
    return r;
  }
}
