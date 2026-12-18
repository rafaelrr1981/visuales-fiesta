// CRÁNEO DE RAYOS X · el cráneo (malla de Babylon.js Assets, «skull.babylon», CC BY 4.0, encajado y comprimido en craneo.bin con
// tools/rayosx/convierte.py) en el espacio de la cara canónica de MediaPipe: centímetros, x a la derecha de la imagen, y arriba, z hacia la
// cámara (ojos en y≈2,6; punta de la nariz en z≈7,5). Con la matriz de pose de la cara queda encima de la cabeza sin más ajustes.
// Se dibuja como una radiografía de cristal: todas las capas de la malla, sumadas y sin tapar unas a otras, cada una más brillante cuanto más de
// lado se ve (los bordes y los contornos interiores se encienden, lo de frente se transparenta). La mandíbula gira sobre los cóndilos.
import { compile } from './depth.js';

export const CR_HINGE = [0, 0.3, -3.6];   // eje de la mandíbula (cóndilos), en cm del espacio canónico

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aPart;
uniform mat4 MVP, M; uniform vec3 mn, mx, hinge, eye; uniform float jaw, persp;
out vec3 vN; out vec3 vP; out vec3 vV; out float vPart;
void main(){
  vec3 p = mn + (aP * 0.5 + 0.5) * (mx - mn), n = aN;
  if (aPart > 0.5) { float c = cos(jaw), s = sin(jaw); vec3 q = p - hinge; q.yz = mat2(c, s, -s, c) * q.yz; p = q + hinge; n.yz = mat2(c, s, -s, c) * n.yz; }
  vP = p; vPart = aPart;
  vec4 w = M * vec4(p, 1.0); vN = normalize(mat3(M) * n);
  vV = persp > 0.5 ? normalize(eye - w.xyz) : vec3(0.0, 0.0, 1.0);
  gl_Position = MVP * vec4(p, 1.0); }`;
const FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; in vec3 vV; in float vPart;
uniform float t, glow, lines, edge, teeth, sweep, sweepW, dis, dust; uniform vec3 colA, colB; out vec4 o;
float h3(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 n = normalize(vN); float fr = 1.0 - abs(dot(n, vV));
  vec3 p = vP;
  // contorno: suave (volumen de cristal) + fino (la línea dibujada)
  float L = pow(fr, 2.5) * 0.2 + pow(fr, 10.0) * 1.0 * edge;
  // grabado: trazos que corren por el hueso, a ratos
  vec3 pw = p + vec3(n3(p * 0.4) * 2.6, 0.0, n3(p * 0.4 + 7.0) * 2.6);
  float ln = (1.0 - smoothstep(0.0, 0.05, abs(fract(pw.y * 1.3 + pw.x * 0.35 + n3(p * 1.9) * 1.1) - 0.5) - 0.44)) * smoothstep(0.4, 0.65, n3(p * 0.8 + 11.0));
  L += ln * lines * 0.35 * (0.3 + fr);
  // polvo que centellea
  vec3 cell = floor(p * 9.0); vec3 fp = fract(p * 9.0) - 0.5; float sp = step(1.0 - dust * 0.006, h3(cell)) * smoothstep(0.16, 0.05, length(fp));
  L += sp * (0.55 + 0.45 * sin(t * 4.0 + h3(cell + 3.0) * 60.0)) * 3.0;
  // dientes: más blancos (esmalte)
  float tz = smoothstep(-5.6, -5.0, p.y) * smoothstep(-3.2, -3.7, p.y) * smoothstep(0.0, 2.0, p.z);
  L += tz * teeth * (0.35 + 1.2 * fr);
  // barrido de luz que recorre el cráneo
  float sw = exp(-pow((p.y - sweep) / max(sweepW, 0.05), 2.0)); L *= 1.0 + 2.5 * sw;
  // desintegración: el ruido se come el hueso y deja un filo encendido
  if (dis > 0.0) { float e = n3(p * 0.45 + 3.0) * 0.65 + n3(p * 1.7) * 0.35 + (p.x * 0.5 + p.y) * 0.025; float k = 1.0 - e - dis;
    if (k < 0.0) discard; L += smoothstep(0.06, 0.0, k) * 2.5; }
  vec3 c = mix(colB, colA, clamp(pow(fr, 6.0) + tz * 0.5 + sw * 0.6, 0.0, 1.0));
  o = vec4(c * L * glow, (0.06 + 0.25 * fr) * glow); }`;

export class Craneo {
  constructor(gl) { this.gl = gl; this.state = 'off'; }
  async load(url = new URL('./craneo.bin', import.meta.url)) { if (this.state !== 'off') return; this.state = 'loading';
    try { const b = await (await fetch(url)).arrayBuffer(); this.parse(b); this.state = 'ready'; } catch (e) { console.warn('Cráneo', e); this.state = 'error'; this.err = e; } }
  parse(buf) { const gl = this.gl, dv = new DataView(buf); const nV = dv.getUint32(4, true), nI = dv.getUint32(8, true);
    this.mn = [0, 1, 2].map(i => dv.getFloat32(12 + i * 4, true)); this.mx = [0, 1, 2].map(i => dv.getFloat32(24 + i * 4, true));
    let off = 36; const P = new Int16Array(buf, off, nV * 3); off += nV * 6; const N = new Int8Array(buf, off, nV * 3); off += nV * 3; const part = new Uint8Array(buf, off, nV); off += nV;
    if (nV % 2) off += 1; off += (-off) & 3; const I = new Uint16Array(buf, off, nI * 3);
    this.n = nI * 3; this.nV = nV; this.P = P; this.part = part;
    const vao = this.vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = (arr, loc, size, type, norm) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); };
    vb(P, 0, 3, gl.SHORT, true); vb(N, 1, 3, gl.BYTE, true); vb(part, 2, 1, gl.UNSIGNED_BYTE, false);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.bindVertexArray(null); }
  // posición de un vértice (en cm) para sembrar partículas sobre el hueso
  vert(i) { const P = this.P, mn = this.mn, mx = this.mx; return [0, 1, 2].map(k => mn[k] + (P[i * 3 + k] / 32767 * 0.5 + 0.5) * (mx[k] - mn[k])); }
  // dibuja sumando (el destino ya enlazado). MVP: del cráneo a la pantalla; M: del cráneo a la cámara (para ver de lado)
  draw(o) { const gl = this.gl; if (this.state !== 'ready') return false; const p = this.pr ||= compile(gl, VS, FS), u = p.u; gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.MVP, false, o.MVP); gl.uniformMatrix4fv(u.M, false, o.M); gl.uniform3fv(u.mn, this.mn); gl.uniform3fv(u.mx, this.mx); gl.uniform3fv(u.hinge, o.hinge || CR_HINGE);
    gl.uniform3fv(u.eye, o.eye || [0, 0, 0]); gl.uniform1f(u.persp, o.eye ? 1 : 0); gl.uniform1f(u.jaw, o.jaw || 0);
    gl.uniform1f(u.t, o.t || 0); gl.uniform1f(u.glow, o.glow ?? 1); gl.uniform1f(u.lines, o.lines ?? 0.6); gl.uniform1f(u.edge, o.edge ?? 1); gl.uniform1f(u.teeth, o.teeth ?? 1); gl.uniform1f(u.dust, o.dust ?? 1);
    gl.uniform1f(u.sweep, o.sweep ?? -99); gl.uniform1f(u.sweepW, o.sweepW ?? 1.5); gl.uniform1f(u.dis, o.dis || 0); gl.uniform3fv(u.colA, o.colA || [1, 0.97, 1]); gl.uniform3fv(u.colB, o.colB || [0.6, 0.48, 1]);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); return true; }
}

// ---------- matrices (columna a columna, como WebGL) ----------
export const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  tr(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); },
};
