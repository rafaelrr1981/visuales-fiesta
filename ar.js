// Modo AR (WebXR + ARCore en Chrome Android): profundidad del mundo real con el móvil en mano.
// Efectos: «ar-scan» (escaneo volumétrico acumulado de la sala) y «ar-rain» (lluvia que choca con la gente).
import { compile } from './depth.js';

const VS = `#version 300 es
precision highp float; precision highp int;
layout(location = 0) in vec4 a; // xyz + info
uniform mat4 proj, view; uniform float psize, viewH, t, low, high, wave, waveFreq, bright; uniform vec3 pal[4]; uniform int mode;
out vec3 vCol;
vec3 palette(float x){ x = clamp(x, 0.0, 1.0) * 3.0;
  return x < 1.0 ? mix(pal[0], pal[1], x) : x < 2.0 ? mix(pal[1], pal[2], x - 1.0) : mix(pal[2], pal[3], x - 2.0); }
void main(){
  vec3 p = a.xyz;
  if (mode == 0) { // escaneo: onda que recorre la sala con los graves
    float d = length(p.xz);
    p.y += sin(d * waveFreq * 2.0 - t * 3.0) * wave * 0.08 * (0.3 + low);
    vec4 vp = view * vec4(p, 1.0); gl_Position = proj * vp;
    gl_PointSize = clamp(psize * viewH / 900.0 * (2.2 / max(-vp.z, 0.2)), 1.0, 24.0);
    float ring = smoothstep(0.08, 0.0, abs(fract(d * 0.5 - t * 0.4) - 0.5) - 0.42) * (0.4 + 1.6 * low);
    vCol = palette(fract(p.y * 0.35 + 0.5) * 0.6 + 0.2 + a.w * 0.2) * (0.6 + ring + high * 0.4) * bright;
  } else { // lluvia: segmentos; a.w = brillo del impacto
    vec4 vp = view * vec4(p, 1.0); gl_Position = proj * vp;
    vCol = mix(palette(0.55), palette(1.0) * 2.5, clamp(a.w, 0.0, 1.0)) * (0.7 + high * 0.6) * bright;
  }
}`;
const FS = `#version 300 es
precision highp float; precision highp int; in vec3 vCol; out vec4 o; uniform int mode;
void main(){ if (mode == 0) { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; o = vec4(vCol * (1.0 - r), 1.0); }
  else o = vec4(vCol, 1.0); }`;

function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function invert(m) {
  const r = new Float32Array(16), a = m;
  const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5];
  const b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12];
  const b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!det) return null; det = 1 / det;
  r[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * det; r[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * det; r[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * det; r[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * det;
  r[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * det; r[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * det; r[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * det; r[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * det;
  r[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * det; r[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * det; r[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * det; r[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * det;
  r[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * det; r[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * det; r[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * det; r[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * det;
  return r;
}
const mulv = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w];

export class ARMode {
  constructor(gl, tick, onEnd) {
    this.gl = gl; this.tick = tick; this.onEnd = onEnd; this.session = null;
    this.prog = compile(gl, VS, FS);
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer();
    this.max = 0; this.head = 0; this.count = 0;
  }
  // se llama directamente dentro del toque del usuario, sin esperas previas
  static request(xr, overlay) {
    return xr.requestSession('immersive-ar', {
      optionalFeatures: ['depth-sensing', 'dom-overlay', 'local-floor'], domOverlay: { root: overlay },
      depthSensing: { usagePreference: ['cpu-optimized', 'gpu-optimized'], dataFormatPreference: ['luminance-alpha', 'float32'] },
    });
  }
  async start(req) {
    const gl = this.gl;
    const s = await req;
    try { await gl.makeXRCompatible(); } catch {}
    this.session = s;
    this.cpuDepth = !s.depthUsage || s.depthUsage === 'cpu-optimized';
    s.updateRenderState({ baseLayer: new XRWebGLLayer(s, gl, { alpha: true, antialias: false }) });
    try { this.ref = await s.requestReferenceSpace('local-floor'); } catch { this.ref = await s.requestReferenceSpace('local'); }
    s.addEventListener('end', () => { this.session = null; this.onEnd?.(); });
    this.last = 0; this.points = null; this.rain = null; this.status = 'Mueve el móvil despacio para que ARCore calcule la profundidad';
    this.noDepth = s.enabledFeatures ? !s.enabledFeatures.includes('depth-sensing') : false;
    s.requestAnimationFrame((t, f) => this.frame(t, f));
  }
  stop() { this.session?.end().catch(() => {}); }
  ensureBuf(n) {
    const gl = this.gl; if (this.max === n) return;
    this.max = n; this.data = new Float32Array(n * 4); this.head = 0; this.count = 0;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null);
  }
  frame(t, frame) {
    const s = this.session; if (!s) return; s.requestAnimationFrame((tt, ff) => this.frame(tt, ff));
    const gl = this.gl, time = t / 1000, dt = this.last ? Math.min(0.1, time - this.last) : 1 / 60; this.last = time;
    const P = this.tick(dt); const lv = P.lv || [0, 0, 0, 0];
    const pose = frame.getViewerPose(this.ref); const layer = s.renderState.baseLayer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!pose) return;
    const view = pose.views[0]; const vp = layer.getViewport(view);
    let depth = null; if (!this.noDepth && this.cpuDepth) { try { depth = frame.getDepthInformation(view); } catch { depth = null; } }
    const mode = P.view === 'ar-rain' ? 1 : 0;
    const proj = view.projectionMatrix, viewM = view.transform.inverse.matrix, camM = view.transform.matrix, invP = invert(proj);
    if (mode === 0) this.scan(P, depth, invP, camM, lv);
    else this.updateRain(P, depth, proj, viewM, camM, dt, lv);
    this.status = this.noDepth ? 'AR activo, pero Chrome no ha dado la profundidad de ARCore: la lluvia caerá sin chocar' : !this.cpuDepth ? 'Profundidad solo en GPU: actualiza Chrome' : depth ? '' : 'Mueve el móvil despacio para que ARCore calcule la profundidad';
    gl.viewport(vp.x, vp.y, vp.width, vp.height);
    const u = this.prog.u; gl.useProgram(this.prog.p);
    gl.uniformMatrix4fv(u.proj, false, proj); gl.uniformMatrix4fv(u.view, false, viewM);
    gl.uniform1f(u.psize, P.size); gl.uniform1f(u.viewH, vp.height); gl.uniform1f(u.t, time); gl.uniform1f(u.low, lv[0]); gl.uniform1f(u.high, lv[2]);
    gl.uniform1f(u.wave, P.wave + 0.3); gl.uniform1f(u.waveFreq, P.waveFreq); gl.uniform1f(u.bright, P.bright * P.master); gl.uniform3fv(u.pal, P.palette.flatMap(hex)); gl.uniform1i(u.mode, mode);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vao);
    if (mode === 0 && this.count) gl.drawArrays(gl.POINTS, 0, this.count);
    if (mode === 1 && this.rain) gl.drawArrays(gl.LINES, 0, this.rain.n * 2);
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  // convierte un punto de la imagen (0..1, origen arriba a la izquierda) + distancia en un punto del mundo
  unproject(nx, ny, d, invP, camM) {
    const q = mulv(invP, nx * 2 - 1, 1 - ny * 2, -1, 1); const k = 1 / q[3]; let x = q[0] * k, y = q[1] * k, z = q[2] * k;
    const s = d / -z; x *= s; y *= s; z = -d;
    const w = mulv(camM, x, y, z, 1); return w;
  }
  scan(P, depth, invP, camM, lv) {
    if (this.mode !== 0) { this.mode = 0; this.max = 0; }
    this.ensureBuf(Math.round(30000 + 170000 * Math.min(1.5, P.density)));
    if (!depth || !invP) return;
    const gl = this.gl, cols = 56, rows = 42, start = this.head; let added = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const nx = (i + Math.random()) / cols, ny = (j + Math.random()) / rows; let d;
      try { d = depth.getDepthInMeters(nx, ny); } catch { continue; }
      if (!(d > 0.15 && d < 8)) continue;
      const w = this.unproject(nx, ny, d, invP, camM), o = this.head * 4;
      this.data[o] = w[0]; this.data[o + 1] = w[1]; this.data[o + 2] = w[2]; this.data[o + 3] = Math.min(1, d / 6);
      this.head = (this.head + 1) % this.max; this.count = Math.min(this.max, this.count + 1); added++;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    if (start + added <= this.max) gl.bufferSubData(gl.ARRAY_BUFFER, start * 16, this.data, start * 4, added * 4);
    else { gl.bufferSubData(gl.ARRAY_BUFFER, start * 16, this.data, start * 4, (this.max - start) * 4); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.head * 4); }
  }
  updateRain(P, depth, proj, viewM, camM, dt, lv) {
    if (this.mode !== 1) { this.mode = 1; this.max = 0; this.rain = null; }
    const n = Math.round(800 + 3200 * Math.min(1.5, P.density));
    this.ensureBuf(n * 2);
    const cx = camM[12], cy = camM[13], cz = camM[14];
    if (!this.rain || this.rain.n !== n) { this.rain = { n, p: new Float32Array(n * 3), v: new Float32Array(n * 3), hit: new Float32Array(n) }; for (let i = 0; i < n; i++) this.respawn(i, cx, cy, cz, true); }
    const R = this.rain, g = -3.5 * (1 + P.gravity), burst = lv[3] * P.expl;
    for (let i = 0; i < n; i++) {
      const k = i * 3; let x = R.p[k], y = R.p[k + 1], z = R.p[k + 2];
      R.v[k + 1] += g * dt; if (burst > 0.5 && Math.random() < 0.02) R.v[k + 1] = 1.5 + Math.random() * 2;
      x += R.v[k] * dt; y += R.v[k + 1] * dt; z += R.v[k + 2] * dt;
      R.hit[i] *= Math.pow(0.02, dt);
      if (depth) { // colisión con el mundo real
        const vp = mulv(viewM, x, y, z, 1), c = mulv(proj, vp[0], vp[1], vp[2], vp[3]);
        if (c[3] > 0.1) { const nx = (c[0] / c[3]) * 0.5 + 0.5, ny = 0.5 - (c[1] / c[3]) * 0.5;
          if (nx > 0 && nx < 1 && ny > 0 && ny < 1) { let sd = 0; try { sd = depth.getDepthInMeters(nx, ny); } catch {}
            const vd = -vp[2];
            if (sd > 0 && vd > sd - 0.02 && vd < sd + 0.3 && R.v[k + 1] < 0) { R.v[k + 1] = -R.v[k + 1] * 0.35; R.v[k] *= 0.5; R.v[k + 2] *= 0.5; y += 0.03; R.hit[i] = 1; } } }
      }
      R.p[k] = x; R.p[k + 1] = y; R.p[k + 2] = z;
      if (y < cy - 3 || Math.hypot(x - cx, z - cz) > 5) this.respawn(i, cx, cy, cz, false);
      const o = i * 8, len = 0.04 + 0.02 * Math.abs(R.v[k + 1]);
      this.data[o] = R.p[k]; this.data[o + 1] = R.p[k + 1]; this.data[o + 2] = R.p[k + 2]; this.data[o + 3] = R.hit[i];
      this.data[o + 4] = R.p[k] - R.v[k] * len * 0.2; this.data[o + 5] = R.p[k + 1] - R.v[k + 1] * len * 0.2; this.data[o + 6] = R.p[k + 2] - R.v[k + 2] * len * 0.2; this.data[o + 7] = R.hit[i] * 0.5;
    }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, n * 8);
  }
  respawn(i, cx, cy, cz, anyHeight) {
    const R = this.rain, k = i * 3, a = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 3;
    R.p[k] = cx + Math.cos(a) * r; R.p[k + 2] = cz + Math.sin(a) * r; R.p[k + 1] = cy + (anyHeight ? Math.random() * 3 - 1 : 1.2 + Math.random() * 1.5);
    R.v[k] = (Math.random() - 0.5) * 0.2; R.v[k + 1] = -Math.random(); R.v[k + 2] = (Math.random() - 0.5) * 0.2; R.hit[i] = 0;
  }
}
