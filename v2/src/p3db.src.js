// VISUALES 2 · PARTÍCULAS 3D CON BABYLON.JS
// El mismo preset de Partículas 3D (mismos modos, mandos, paleta, audio y dedo) dibujado con otro motor: Babylon.js 9 sobre
// WebGPU. La simulación va en compute shaders WGSL (hasta un millón de partículas) y la imagen pasa por la cadena de
// posprocesado de Babylon: bloom HDR, tono ACES, aberración cromática, grano de película, viñeta, nitidez y FXAA.
// Misma interfaz que p3d.js (three.js): create(), frame() → lienzo, probe(), dispose(). La app copia el lienzo a su textura.
// Este archivo se empaqueta con esbuild en ../p3db.js (ver ../tools/build-p3db.sh) y la app solo lo descarga al elegir Babylon.
import { Scene } from '@babylonjs/core/scene.js';   // antes que el motor: los módulos de Babylon tienen dependencias circulares
import { WebGPUEngine } from '@babylonjs/core/Engines/webgpuEngine.js';
import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera.js';
import { Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector.js';
import { Color4 } from '@babylonjs/core/Maths/math.color.js';
import { ComputeShader } from '@babylonjs/core/Compute/computeShader.js';
import { StorageBuffer } from '@babylonjs/core/Buffers/storageBuffer.js';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial.js';
import { ShaderLanguage } from '@babylonjs/core/Materials/shaderLanguage.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateIcoSphere } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder.js';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture.js';
import { HtmlElementTexture } from '@babylonjs/core/Materials/Textures/htmlElementTexture.js';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration.js';
import { Constants } from '@babylonjs/core/Engines/constants.js';
import '@babylonjs/core/Engines/WebGPU/Extensions/engine.computeShader.js';

const COUNTS = [16, 32, 64, 128, 256, 512, 1024].map(k => k * 1024);
const SPACE = [
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 25], s: 0.07, dt: 0.005 }, { c: [0, 0, 0.6], s: 1.2, dt: 0.008 }, { c: [0, 0, 0], s: 0.42, dt: 0.06 },
  { c: [-2.2, -2.2, -2.2], s: 0.16, dt: 0.0045 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
];
const hexRGB = h => { const s = String(h || '#ffffff').replace('#', ''), n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const srgb2lin = c => c.map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));

// parámetros compartidos por la simulación y el dibujo (todo vec4: sin problemas de alineación)
const PARAMS = /* wgsl */`struct Params { C: vec4f, touch: vec4f, bpos: vec4f, pal0: vec4f, pal1: vec4f, pal2: vec4f, pal3: vec4f,
  a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f, g: vec4f, h: vec4f, i: vec4f, l1p: vec4f, l2p: vec4f, l1c: vec4f, l2c: vec4f, };`;
// a: t dt mode speed · b: turb nscale life damp · c: grav spin shapeA shapeB · d: morph radius emitR bass · e: mid high kickNow burstFrac
// f: burst touchF frame adt · g: size bright stretch colorBy · h: focus dof depthAmt camOn · i: camAsp fade N init
const NP = 80, IINIT = 63;   // i.w: «nacen todas»
const COMMON = /* wgsl */`
fn hashu(x: u32) -> f32 { let s = x * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967295.0; }
const PI2: f32 = 6.2831853;
fn ramp(t: f32) -> vec3f { let x = clamp(t, 0.0, 1.0) * 3.0; let i = floor(x); let f = smoothstep(0.0, 1.0, fract(x));
  var a = U.pal0.xyz; var b = U.pal1.xyz; if (i >= 0.5) { a = U.pal1.xyz; b = U.pal2.xyz; } if (i >= 1.5) { a = U.pal2.xyz; b = U.pal3.xyz; } if (i >= 2.5) { a = U.pal3.xyz; b = U.pal3.xyz; }
  return mix(a, b, f); }
`;

const CS = /* wgsl */`${PARAMS}
@group(0) @binding(0) var<storage, read> U: Params;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> col: array<vec4f>;
@group(0) @binding(4) var camTex: texture_2d<f32>;
@group(0) @binding(5) var depTex: texture_2d<f32>;
${COMMON}
var<private> II: u32;
fn rnd(k: u32) -> f32 { return hashu(II + u32(U.f.z) * 7919u + k); }
fn rnd0(k: u32) -> f32 { return hashu(II + k); }
fn unitv(a: f32, b: f32) -> vec3f { let z = a * 2.0 - 1.0; let r = sqrt(max(0.0, 1.0 - z * z)); let ph = b * PI2; return vec3f(r * cos(ph), z, r * sin(ph)); }
// ruido de gradiente 3D (tipo Perlin) y su versión vectorial
fn g3(p: vec3i) -> vec3f { let h = (u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u) ^ (u32(p.z) * 83492791u); return unitv(hashu(h), hashu(h ^ 0x9e3779b9u)); }
fn gn(p: vec3f) -> f32 { let i = vec3i(floor(p)); let f = fract(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let n000 = dot(g3(i), f); let n100 = dot(g3(i + vec3i(1, 0, 0)), f - vec3f(1, 0, 0)); let n010 = dot(g3(i + vec3i(0, 1, 0)), f - vec3f(0, 1, 0)); let n110 = dot(g3(i + vec3i(1, 1, 0)), f - vec3f(1, 1, 0));
  let n001 = dot(g3(i + vec3i(0, 0, 1)), f - vec3f(0, 0, 1)); let n101 = dot(g3(i + vec3i(1, 0, 1)), f - vec3f(1, 0, 1)); let n011 = dot(g3(i + vec3i(0, 1, 1)), f - vec3f(0, 1, 1)); let n111 = dot(g3(i + vec3i(1, 1, 1)), f - vec3f(1, 1, 1));
  return 1.4 * mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y), mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z); }
fn nz3(p: vec3f) -> vec3f { return vec3f(gn(p), gn(p + vec3f(31.4, 17.1, 5.9)), gn(p + vec3f(-11.7, 41.3, 23.9))); }
fn curl(p: vec3f) -> vec3f { let e = 0.08; let n0 = nz3(p); let nx = nz3(p + vec3f(e, 0, 0)); let ny = nz3(p + vec3f(0, e, 0)); let nz = nz3(p + vec3f(0, 0, e));
  return vec3f((ny.z - n0.z) - (nz.y - n0.y), (nz.x - n0.x) - (nx.z - n0.z), (nx.y - n0.y) - (ny.x - n0.x)) / e; }
fn shapeOf(sh: f32) -> vec3f {
  let u = hashu(II + 11u); let v = hashu(II + 23u); let w = hashu(II + 37u);
  if (sh < 0.5) { return unitv(u, v); }
  let a = u * PI2; let b = v * PI2;
  if (sh < 1.5) { return vec3f(cos(a) * (1.0 + cos(b) * 0.38), sin(b) * 0.38, sin(a) * (1.0 + cos(b) * 0.38)); }
  if (sh < 2.5) { let q = vec3f(u, v, w) * 2.0 - 1.0; return q / max(abs(q.x), max(abs(q.y), abs(q.z))) * 0.8; }
  if (sh < 3.5) { let ha = u * 18.849556 + step(0.5, w) * 3.1415927; return vec3f(cos(ha) * 0.55, u * 2.4 - 1.2, sin(ha) * 0.55); }
  let k = floor(w * 3.0); let rr = 0.7 + k * 0.28; let ra = vec3f(cos(a) * rr, 0.0, sin(a) * rr); let tl = k * 1.05;
  return vec3f(ra.x, ra.y * cos(tl) - ra.z * sin(tl), ra.y * sin(tl) + ra.z * cos(tl)); }
fn spawn(first: bool) {
  let m = U.a.z; var age = 0.0; if (first) { age = rnd(5u); }
  col[II] = vec4f(rnd(31u), rnd(32u), rnd(33u), 0.0);
  if (m < 0.5) { pos[II] = vec4f(unitv(rnd(1u), rnd(2u)) * pow(rnd(3u), 0.33) * U.d.z, age); vel[II] = vec4f(unitv(rnd(6u), rnd(7u)) * 0.2, rnd0(9u)); }
  else if (m < 4.5) { let sc = 1.0 / U.C.w; pos[II] = vec4f(U.C.xyz + (vec3f(rnd(1u), rnd(2u), rnd(3u)) - 0.5) * sc * 2.2, age); vel[II] = vec4f(0, 0, 0, rnd0(9u)); }
  else if (m < 5.5) { let r = pow(rnd(1u), 0.6) * 3.2 + 0.15; let arm = floor(rnd(2u) * 3.0) * (PI2 / 3.0); let a = arm + r * 1.3 + (rnd(3u) - 0.5) * 0.9;
    pos[II] = vec4f(cos(a) * r, (rnd(4u) - 0.5) * 0.12 / (r + 0.4), sin(a) * r, age); let vo = sqrt(1.4 / (r + 0.1)) * U.c.y; vel[II] = vec4f(-sin(a) * vo, 0.0, cos(a) * vo, rnd0(9u)); }
  else if (m < 6.5) { pos[II] = vec4f(shapeOf(U.c.z) * U.d.y, age); vel[II] = vec4f(0, 0, 0, rnd0(9u)); }
  else if (m < 7.5) { var a2 = 1.5; if (first) { a2 = rnd(5u) + 1.0; } pos[II] = vec4f(0.0, -50.0, 0.0, a2); vel[II] = vec4f(0, 0, 0, rnd0(9u)); }
  else if (m < 8.5) { let a = rnd(1u) * PI2; let r = mix(1.1, 4.5, pow(rnd(2u), 0.7)); var z = rnd(3u) * -6.0 - 42.0; if (first) { z = rnd(3u) * -48.0 + 6.0; }
    pos[II] = vec4f(cos(a) * r, sin(a) * r, z, 0.0); vel[II] = vec4f(0, 0, 0, rnd0(9u)); }
  else { let q = vec2f(rnd(1u), rnd(2u)); let dd = vec2f(textureDimensions(depTex)); let cd = vec2f(textureDimensions(camTex));
    let d = textureLoad(depTex, vec2i(min(q * dd, dd - 1.0)), 0).r; let im = textureLoad(camTex, vec2i(min(vec2f(q.x, 1.0 - q.y) * cd, cd - 1.0)), 0);
    let ok = d > 0.06 && U.h.w > 0.5; var a3 = 1.5; if (ok) { a3 = age * 0.2; }
    pos[II] = vec4f((q.x - 0.5) * U.i.x * 3.2, (q.y - 0.5) * 3.2, d * U.h.z - U.h.z * 0.5, a3); vel[II] = vec4f(unitv(rnd(6u), rnd(7u)) * 0.05, rnd0(9u)); col[II] = vec4f(im.rgb, 1.0); }
}
fn lor(Q: vec3f, m: f32) -> vec3f { let x = Q.x; let y = Q.y; let z = Q.z;
  if (m < 1.5) { return vec3f((y - x) * 10.0, x * (28.0 - z) - y, x * y - z * (8.0 / 3.0)); }
  if (m < 2.5) { return vec3f((z - 0.7) * x - y * 3.5, x * 3.5 + (z - 0.7) * y, 0.6 + z * 0.95 - z * z * z / 3.0 - (x * x + y * y) * (1.0 + z * 0.25) + z * x * x * x * 0.1); }
  if (m < 3.5) { return vec3f(sin(y) - x * 0.208186, sin(z) - y * 0.208186, sin(x) - z * 0.208186); }
  return vec3f(-1.89 * x - 4.0 * y - 4.0 * z - y * y, -1.89 * y - 4.0 * z - 4.0 * x - z * z, -1.89 * z - 4.0 * x - 4.0 * y - x * x); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  II = gid.x; if (II >= u32(U.i.z)) { return; }
  if (U.i.w > 0.5) { spawn(true); return; }
  let m = U.a.z; let dt = U.a.y * U.a.w;
  let isAtt = m > 0.5 && m < 4.5; let ages = m < 0.5 || isAtt || (m > 6.5 && m < 7.5) || m > 8.5;
  var lifeK = 0.0; if (ages) { lifeK = 1.0; if (isAtt) { lifeK = 0.35; } }
  var p = pos[II]; var v = vel[II];
  let age = p.w + U.a.y / (U.b.z * (0.6 + v.w * 0.8)) * lifeK; p.w = age; pos[II].w = age;
  if (age >= 1.0 && (m < 0.5 || isAtt || m > 8.5)) { spawn(false); p = pos[II]; v = vel[II]; }
  var P3 = p.xyz; var V3 = v.xyz; let mus = 1.0 + U.d.w * 1.5;
  if (m < 0.5) {
    V3 += curl(P3 * U.b.y + vec3f(0.0, U.a.x * 0.07, 0.0)) * U.b.x * mus * dt * 0.9; V3.y += U.c.x * dt; V3 -= P3 * dt * 0.05;
    V3 *= max(0.0, 1.0 - U.b.w * dt * 6.0); P3 += V3 * dt;
  } else if (m < 4.5) {
    let h = min(U.f.w * U.a.w * min(U.a.y * 60.0, 2.0), U.f.w * 3.0);
    let k1 = lor(P3, m); let k2 = lor(P3 + k1 * h * 0.5, m);
    V3 = k2 * h / U.a.y; P3 += k2 * h; P3 += nz3(P3 * 3.0 + U.a.x) * U.b.x * 0.0015 / U.C.w;
    if (!(length(P3 - U.C.xyz) * U.C.w < 3.0)) { spawn(false); P3 = pos[II].xyz; V3 = vel[II].xyz; }
  } else if (m < 5.5) {
    let r2 = dot(P3, P3) + 0.08; V3 += -P3 * (1.4 / (r2 * sqrt(r2))) * dt; V3.y += -P3.y * 2.5 * dt;
    V3 += curl(P3 * U.b.y * 0.8 + U.a.x * 0.05) * U.b.x * 0.25 * mus * dt; V3 *= 1.0 - U.b.w * dt * 0.5; P3 += V3 * dt;
  } else if (m < 6.5) {
    let tgt = mix(shapeOf(U.c.z), shapeOf(U.c.w), smoothstep(0.0, 1.0, U.d.x)) * U.d.y * (1.0 + U.d.w * 0.35);
    V3 += (tgt - P3) * dt * 9.0; V3 += curl(P3 * U.b.y * 1.6 + U.a.x * 0.2) * U.b.x * mus * dt * 0.6;
    V3 *= max(0.0, 1.0 - (U.b.w + 0.15) * dt * 10.0); P3 += V3 * dt;
  } else if (m < 7.5) {
    if (U.e.z > 0.5 && hashu(II + 17u + u32(U.f.z)) < U.e.w) {
      P3 = U.bpos.xyz; V3 = unitv(rnd(41u), rnd(42u)) * (1.3 + rnd(43u) * 1.6) * U.f.x; pos[II].w = 0.0; col[II] = vec4f(fract(U.bpos.w * 0.618), rnd(44u), 0.0, 0.0); }
    V3.y += (U.c.x - 0.9) * dt; V3 *= 1.0 - (U.b.w + 0.5) * dt; P3 += V3 * dt;
  } else if (m < 8.5) {
    let sp = dt * 14.0 * mus; let an = U.c.y * dt * 0.25; let ca = cos(an); let sa = sin(an);
    P3 = vec3f(P3.x * ca - P3.y * sa, P3.x * sa + P3.y * ca, P3.z + sp); V3 = vec3f(0.0, 0.0, sp / max(dt, 0.0001));
    P3 += curl(P3 * U.b.y * 0.3) * U.b.x * dt * 0.3; if (P3.z > 7.0) { P3.z -= 48.0; }
  } else {
    V3 += curl(P3 * U.b.y * 1.5 + U.a.x * 0.15) * U.b.x * mus * dt * 0.5; V3.y += U.c.x * dt * 0.5; V3 *= max(0.0, 1.0 - U.b.w * dt * 4.0); P3 += V3 * dt;
  }
  if (U.touch.w > 0.5) { let d = U.touch.xyz - P3; let r2 = max((dot(d, d) + 0.05) / (U.C.w * U.C.w), 0.05);
    V3 += normalize(d) * U.f.y * dt * 3.0 / r2 / U.C.w; if (m < 0.5 || m > 4.5) { P3 += normalize(d) * U.f.y * dt * 0.6 / r2; } }
  if (U.e.z > 0.5 && (m < 0.5 || (m > 5.5 && m < 6.5) || m > 8.5)) { V3 += normalize(P3 + vec3f(0.0001)) * U.f.x * (rnd(45u) * 1.5 + 0.5); }
  pos[II] = vec4f(P3, pos[II].w); vel[II] = vec4f(V3, vel[II].w);
}`;

// ---------- dibujo: color, desenfoque de profundidad y fundido de vida (igual que en three.js)
const LOOK = /* wgsl */`
fn look(ii: u32, wpos: vec3f, vz: f32) -> vec4f {   // rgb = color, a = tamaño
  let p = pos[ii]; let v = vel[ii]; let c = col[ii]; let ageA = p.w; let m = U.a.z;
  let speed = length(v.xyz) * U.C.w; let pr = hashu(ii + 77u); let cby = U.g.w;
  var tc = pr; if (cby < 0.5) { tc = speed / 2.5; } else if (cby < 1.5) { tc = ageA; } else if (cby < 2.5) { tc = wpos.y * 0.25 + 0.5; }
  var base = ramp(tc); if (m > 6.5 && m < 7.5) { base = ramp(fract(c.x + c.y * 0.25)); } if (m > 8.5) { base = c.rgb * 1.4; }
  let fades = m < 4.5 || (m > 6.5 && m < 7.5) || m > 8.5;
  var lf = 1.0; if (fades) { lf = smoothstep(0.0, 0.08, ageA) * (1.0 - smoothstep(0.65, 1.0, ageA)) * step(ageA, 0.999); }
  let coc = abs(vz - U.h.x) * U.h.y * 0.35; let bok = 1.0 + coc;
  let sz = U.g.x * (0.45 + pr * 0.9) * (1.0 + U.e.y * 0.6) * pow(max(lf, 0.0001), 0.3);
  return vec4f(base * lf / (bok * bok), sz * bok); }
`;
const VS_PT = /* wgsl */`${PARAMS}
attribute position: vec3f;
uniform view: mat4x4f;
uniform projection: mat4x4f;
var<storage, read> U: Params;
var<storage, read> pos: array<vec4f>;
var<storage, read> vel: array<vec4f>;
var<storage, read> col: array<vec4f>;
varying vUV: vec2f;
varying vCol: vec4f;
${COMMON}${LOOK}
@vertex
fn main(input: VertexInputs) -> FragmentInputs {
  let ii = vertexInputs.instanceIndex;
  let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w;
  let vp = uniforms.view * vec4f(wpos, 1.0);
  let L = look(ii, wpos, -vp.z);
  var q = vertexInputs.position.xy; var w = L.a; var hgt = L.a;
  let st = U.e.x;   // 1 = estelas: el sprite se alarga y gira con la velocidad
  if (st > 0.5) { let vv = (uniforms.view * vec4f(vel[ii].xyz, 0.0)).xy; let ang = atan2(vv.y, vv.x); let k = 1.0 + length(vel[ii].xyz) * U.C.w * U.g.z * 0.6;
    q = vec2f(q.x * k, q.y); q = vec2f(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang)); }
  vertexOutputs.position = uniforms.projection * vec4f(vp.xyz + vec3f(q * w, 0.0), 1.0);
  vertexOutputs.vUV = vertexInputs.position.xy + 0.5;
  var sharp = 1.8; if (st > 0.5) { sharp = 1.2; }
  vertexOutputs.vCol = vec4f(L.rgb * U.g.y * U.i.y, sharp);
}`;
const FS_PT = /* wgsl */`varying vUV: vec2f;
varying vCol: vec4f;
@fragment
fn main(input: FragmentInputs) -> FragmentOutputs {
  let d = length(fragmentInputs.vUV - 0.5) * 2.0; let soft = pow(clamp(1.0 - d, 0.0, 1.0), fragmentInputs.vCol.a);
  fragmentOutputs.color = vec4f(fragmentInputs.vCol.rgb * soft, 1.0);
}`;
const VS_MESH = /* wgsl */`${PARAMS}
attribute position: vec3f;
attribute normal: vec3f;
uniform view: mat4x4f;
uniform projection: mat4x4f;
var<storage, read> U: Params;
var<storage, read> pos: array<vec4f>;
var<storage, read> vel: array<vec4f>;
var<storage, read> col: array<vec4f>;
varying vN: vec3f;
varying vW: vec3f;
varying vCol: vec3f;
${COMMON}${LOOK}
fn rot(p: vec3f, e: vec3f) -> vec3f { let cx = cos(e.x); let sx = sin(e.x); let cy = cos(e.y); let sy = sin(e.y);
  let a = vec3f(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3f(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy); }
@vertex
fn main(input: VertexInputs) -> FragmentInputs {
  let ii = vertexInputs.instanceIndex; let pr = hashu(ii + 77u);
  let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w;
  let vp = uniforms.view * vec4f(wpos, 1.0);
  let L = look(ii, wpos, -vp.z);
  let e = vec3f(pr * 6.28 + U.a.x * (pr - 0.5), hashu(ii + 78u) * 6.28 + U.a.x * 0.7, 0.0);
  var s = L.a * 1.3; if (U.e.x > 2.5) { s = L.a * 1.1; }
  let w = rot(vertexInputs.position, e) * s + wpos;
  vertexOutputs.position = uniforms.projection * uniforms.view * vec4f(w, 1.0);
  vertexOutputs.vN = rot(vertexInputs.normal, e); vertexOutputs.vW = w; vertexOutputs.vCol = L.rgb;
}`;
const FS_MESH = /* wgsl */`${PARAMS}
var<storage, read> U: Params;
uniform cameraPosition: vec3f;
varying vN: vec3f;
varying vW: vec3f;
varying vCol: vec3f;
@fragment
fn main(input: FragmentInputs) -> FragmentOutputs {
  let n = normalize(fragmentInputs.vN); let w = fragmentInputs.vW; let vdir = normalize(uniforms.cameraPosition - w); let base = fragmentInputs.vCol * 0.8;
  var c = base * 0.12;
  let kd = normalize(vec3f(3.0, 5.0, 4.0)); c += base * max(dot(n, kd), 0.0) * 0.9 + pow(max(dot(n, normalize(kd + vdir)), 0.0), 40.0) * 0.5;
  for (var k = 0; k < 2; k++) { var lp = U.l1p; var lc = U.l1c; if (k == 1) { lp = U.l2p; lc = U.l2c; }
    let ld = lp.xyz - w; let dd = length(ld); let l = ld / dd; let att = lp.w / (1.0 + dd * dd * 0.35);
    c += (base * max(dot(n, l), 0.0) + pow(max(dot(n, normalize(l + vdir)), 0.0), 60.0) * 0.8) * lc.rgb * att; }
  c += fragmentInputs.vCol * U.g.y * 0.18 * U.i.y;
  fragmentOutputs.color = vec4f(c, 1.0);
}`;

// estela de fotogramas: en vez de borrar cada fotograma, se oscurece lo anterior con un velo del color de fondo
const VS_FADE = /* wgsl */`attribute position: vec3f;
@vertex
fn main(input: VertexInputs) -> FragmentInputs { vertexOutputs.position = vec4f(vertexInputs.position.xy * 2.0, 0.0, 1.0); }`;
const FS_FADE = /* wgsl */`uniform fade: vec4f;
@fragment
fn main(input: FragmentInputs) -> FragmentOutputs { fragmentOutputs.color = uniforms.fade; }`;

export class P3DB {
  static async create(opt = {}) { const p = new P3DB(); await p.init(opt); return p; }
  async init(opt = {}) {
    if (!navigator.gpu) throw new Error('Este navegador no tiene WebGPU');
    this.canvas = document.createElement('canvas'); this.canvas.width = 640; this.canvas.height = 360;
    const e = this.engine = new WebGPUEngine(this.canvas, { antialias: false, powerPreference: 'high-performance', adaptToDeviceRatio: false, premultipliedAlpha: false, stencil: false });
    await e.initAsync();
    this.gpu = true; this.name = 'Babylon.js ' + (WebGPUEngine.Version || '');
    const s = this.scene = new Scene(e); s.useRightHandedSystem = true; s.clearColor = new Color4(0, 0, 0, 1); s.skipPointerMovePicking = true; s.autoClear = true;
    const cam = this.camera = new TargetCamera('cam', new Vector3(0, 0, 7), s); cam.minZ = 0.05; cam.maxZ = 300; cam.setTarget(Vector3.Zero());
    this.U = new Float32Array(NP); this.ub = new StorageBuffer(e, NP * 4, Constants.BUFFER_CREATIONFLAG_STORAGE | Constants.BUFFER_CREATIONFLAG_WRITE, 'p3b-params');
    this.cs = new ComputeShader('p3b-sim', e, { computeSource: CS }, { bindingsMapping: {
      U: { group: 0, binding: 0 }, pos: { group: 0, binding: 1 }, vel: { group: 0, binding: 2 }, col: { group: 0, binding: 3 }, camTex: { group: 0, binding: 4 }, depTex: { group: 0, binding: 5 } } });
    this.depData = new Uint8Array(96 * 96 * 4); this.depTex = RawTexture.CreateRGBATexture(this.depData, 96, 96, s, false, false, Constants.TEXTURE_NEAREST_SAMPLINGMODE);
    this.blankCam = RawTexture.CreateRGBATexture(new Uint8Array(16).fill(255), 2, 2, s, false, false, Constants.TEXTURE_NEAREST_SAMPLINGMODE); this.camTex = this.blankCam;
    this.cs.setStorageBuffer('U', this.ub); this.cs.setTexture('camTex', this.camTex, false); this.cs.setTexture('depTex', this.depTex, false);
    // posprocesado de Babylon: HDR + bloom + tono ACES + aberración cromática + grano + viñeta + nitidez + FXAA
    const pp = this.pipe = new DefaultRenderingPipeline('p3b', true, s, [cam]);
    pp.samples = 1; pp.fxaaEnabled = true; pp.bloomEnabled = true; pp.bloomThreshold = 0.18; pp.bloomScale = 0.5;
    pp.imageProcessingEnabled = true; const ip = pp.imageProcessing; ip.toneMappingEnabled = true; ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    pp.chromaticAberrationEnabled = true; pp.grainEnabled = true; pp.sharpenEnabled = true; ip.vignetteEnabled = true; ip.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    // velo de la estela: un cuadrado a pantalla completa que se dibuja antes que las partículas
    const fq = this.fadeQ = new Mesh('p3b-fade', s); const fv = new VertexData(); fv.positions = [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]; fv.indices = [0, 1, 2, 0, 2, 3]; fv.applyToMesh(fq);
    const fm = this.fadeM = new ShaderMaterial('p3b-fadem', s, { vertexSource: VS_FADE, fragmentSource: FS_FADE }, { attributes: ['position'], uniforms: ['fade'], shaderLanguage: ShaderLanguage.WGSL, needAlphaBlending: true });
    fm.alphaMode = Constants.ALPHA_COMBINE; fm.disableDepthWrite = true; fm.depthFunction = Constants.ALWAYS; fm.backFaceCulling = false; fq.material = fm; fq.alwaysSelectAsActiveMesh = true; fq.isPickable = false; fq.renderingGroupId = 0;
    this.readback = !!opt.readback; this.pending = false; this.img = null;
    this.N = 0; this.rkind = -1; this.modeNow = -1; this.kickPrev = 0; this.lastBurst = 0; this.morphT = 0; this.shapeIdx = 0; this.sA = 0; this.sB = 1; this.frameN = 0; this.yaw = 0;
  }
  build(N, rk) {
    const e = this.engine, s = this.scene;
    for (const b of [this.pos, this.vel, this.col]) if (b) b.dispose();
    if (this.mesh) { this.mesh.dispose(false, true); this.mesh = null; }
    const flags = Constants.BUFFER_CREATIONFLAG_READWRITE;
    this.pos = new StorageBuffer(e, N * 16, flags, 'p3b-pos'); this.vel = new StorageBuffer(e, N * 16, flags, 'p3b-vel'); this.col = new StorageBuffer(e, N * 16, flags, 'p3b-col');
    this.cs.setStorageBuffer('pos', this.pos); this.cs.setStorageBuffer('vel', this.vel); this.cs.setStorageBuffer('col', this.col);
    let mesh, mat;
    if (rk < 2) {
      mesh = new Mesh('p3b-q', s); const vd = new VertexData(); vd.positions = [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]; vd.indices = [0, 1, 2, 0, 2, 3]; vd.applyToMesh(mesh);
      mat = new ShaderMaterial('p3b-pt', s, { vertexSource: VS_PT, fragmentSource: FS_PT }, { attributes: ['position'], uniforms: ['view', 'projection'], storageBuffers: ['U', 'pos', 'vel', 'col'], shaderLanguage: ShaderLanguage.WGSL, needAlphaBlending: true });
      mat.alphaMode = Constants.ALPHA_ONEONE; mat.disableDepthWrite = true; mat.backFaceCulling = false;
    } else {
      mesh = rk === 2 ? CreateBox('p3b-b', { size: 1 }, s) : CreateIcoSphere('p3b-s', { radius: 0.6, subdivisions: 2 }, s);
      mat = new ShaderMaterial('p3b-mesh', s, { vertexSource: VS_MESH, fragmentSource: FS_MESH }, { attributes: ['position', 'normal'], uniforms: ['view', 'projection', 'cameraPosition'], storageBuffers: ['U', 'pos', 'vel', 'col'], shaderLanguage: ShaderLanguage.WGSL });
      mat.backFaceCulling = true;
    }
    for (const [k, b] of [['U', this.ub], ['pos', this.pos], ['vel', this.vel], ['col', this.col]]) mat.setStorageBuffer(k, b);
    mesh.material = mat; mesh.renderingGroupId = 1; mesh.forcedInstanceCount = N; mesh.alwaysSelectAsActiveMesh = true; mesh.doNotSyncBoundingInfo = true; mesh.isPickable = false;
    this.mesh = mesh; this.mat = mat; this.N = N; this.rkind = rk; this.needInit = true;
  }
  frame(P, W, H, t, dt, ext) {
    const e = this.engine, U = this.U;
    const N = COUNTS[Math.max(0, Math.min(COUNTS.length - 1, Math.round(P.p3Count ?? 4)))], rk = Math.round(P.p3Render || 0);
    const NN = rk >= 2 ? Math.min(N, 65536) : N;
    if (NN !== this.N || rk !== this.rkind) this.build(NN, rk);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; e.setSize(W, H); }
    const mode = Math.round(P.p3Mode || 0), S = SPACE[mode] || SPACE[0];
    if (mode !== this.modeNow) { this.modeNow = mode; this.needInit = true; }
    const lv = P.lv || [0, 0, 0, 0], mu = P.p3Music ?? 1; this.frameN = (this.frameN + 1) >>> 0;
    const kick = lv[3] || 0, edge = kick > 0.5 && this.kickPrev <= 0.5; this.kickPrev = kick;
    const auto = mode === 7 && t - this.lastBurst > 1.4, kickNow = (edge && (P.p3Kick ?? 1) > 0) || auto ? 1 : 0;
    if (kickNow) { this.lastBurst = t; this.bseed = ((this.bseed || 0) + 1) % 997; this.bpos = [(Math.random() - 0.5) * 3.2, Math.random() * 1.4 - 0.1, (Math.random() - 0.5) * 2]; }
    if (mode === 6) { const per = P.p3MorphT ?? 8; this.morphT += dt / Math.max(0.5, per);
      if ((edge && P.p3MorphKick) || this.morphT >= 1.6) { this.morphT = 0; this.sA = this.sB; this.shapeIdx = (this.shapeIdx + 1 + Math.floor(Math.random() * 3)) % 5; this.sB = P.p3Auto ? this.shapeIdx : Math.round(P.p3Shape || 0); }
      if (!P.p3Auto) { this.sA = this.sB = Math.round(P.p3Shape || 0); this.morphT = 0; } }
    // cámara: órbita + gesto (túnel: mirando hacia dentro)
    const cam = this.camera; cam.fov = (P.p3Fov ?? 45) * Math.PI / 180;
    this.yaw += dt * (P.p3Orbit ?? 0.15); const dist = P.p3Dist ?? 7, el = P.p3Elev ?? 0.15;
    if (mode === 8) { cam.position.set(Math.sin(t * 0.3) * 0.3, Math.cos(t * 0.23) * 0.3, 8); cam.setTarget(new Vector3(0, 0, -20)); }
    else { const yw = this.yaw + (P.p3Yaw || 0) * Math.PI / 180; cam.position.set(Math.sin(yw) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(yw) * Math.cos(el) * dist); cam.setTarget(new Vector3(0, mode === 7 ? 0.6 : 0, 0)); }
    // dedo: punto del plano que pasa por el centro de la escena mirando a la cámara
    const T = ext && ext.touch; let touch = [0, 0, 0, 0];
    if (T && T.on) { const tg = cam.getTarget(), cp = cam.position, fw = tg.subtract(cp).normalize(), rt = Vector3.Cross(fw, Vector3.Up()).normalize(), up = Vector3.Cross(rt, fw);
      const th = Math.tan(cam.fov / 2), dir = fw.add(rt.scale((T.x * 2 - 1) * th * W / H)).add(up.scale((1 - T.y * 2) * th)).normalize();
      const k = -Vector3.Dot(cp, fw) / Math.max(1e-4, Vector3.Dot(dir, fw)), w = cp.add(dir.scale(k)); touch = [w.x / S.s + S.c[0], w.y / S.s + S.c[1], w.z / S.s + S.c[2], 1]; }
    if (mode === 9) this.feedCam(ext); else this.camOn = 0;
    // paleta y luces
    const pal = P.palette || ['#00f0ff', '#2f74ff', '#ff3df0', '#ffffff'], top = hexRGB(pal[3 % pal.length]).map(v => v + (1 - v) * 0.35);
    const rp = [hexRGB(pal[1 % pal.length]), hexRGB(pal[2 % pal.length]), hexRGB(pal[3 % pal.length]), top].map(srgb2lin);
    const li = 14 * (1 + lv[0] * mu) * 0.08, c1 = srgb2lin(hexRGB(pal[1 % pal.length])), c2 = srgb2lin(hexRGB(pal[2 % pal.length]));
    const bright = (P.p3Bright ?? 1) * (rk >= 2 ? 1 : Math.min(1.6, Math.max(0.22, Math.sqrt(32768 / Math.max(1, this.N)))));
    const vals = [
      ...S.c, S.s, ...touch, ...(this.bpos || [0, 0, 0]), this.bseed || 0, ...rp[0], 0, ...rp[1], 0, ...rp[2], 0, ...rp[3], 0,
      t, Math.min(1 / 20, Math.max(1 / 240, dt)), mode, P.p3Speed ?? 1,
      P.p3Turb ?? 1, P.p3NScale ?? 0.6, P.p3Life ?? 6, P.p3Damp ?? 0.08,
      P.p3Grav ?? 0, P.p3Spin ?? 1, this.sA, this.sB,
      Math.min(1, this.morphT), P.p3Radius ?? 2, P.p3Emit ?? 1.5, lv[0] * mu,
      rk === 1 ? 1 : rk >= 2 ? rk : 0, lv[2] * mu, kickNow, 0.12,
      (P.p3Kick ?? 1) * (mode === 7 ? 1.6 : 0.6), P.p3Touch ?? 1, this.frameN % 16777216, S.dt,
      (P.p3Size ?? 1) * 0.02, bright, P.p3Stretch ?? 2, Math.round(P.p3ColorBy || 0),
      P.p3Focus ?? 6, P.p3Dof ?? 0, 1.4, this.camOn || 0,
      this.camAsp || 16 / 9, P.master ?? 1, this.N, 0,
      Math.cos(t * 0.7) * 4, 2, Math.sin(t * 0.7) * 4, li, Math.cos(t * 0.5 + 3) * 4, -1.5, Math.sin(t * 0.5 + 3) * 4, li, ...c1, 0, ...c2, 0,
    ];
    // e.x lleva el tipo de dibujo (1 = estelas, 2 = cubos, 3 = esferas)
    if (vals.length !== NP) console.warn('p3b: parámetros', vals.length); U.set(vals);
    // posprocesado
    const pp = this.pipe, ip = pp.imageProcessing;
    pp.bloomWeight = Math.min(2, (P.p3Bloom ?? 0.8) * 0.85); pp.bloomKernel = 40 + (P.p3BloomR ?? 0.4) * 140; ip.exposure = P.p3Exp ?? 1; ip.contrast = P.p3bContrast ?? 1.15;
    pp.chromaticAberration.aberrationAmount = (P.p3bCA ?? 0.6) * 12 * (1 + lv[0] * mu * 1.2); pp.chromaticAberration.radialIntensity = 1.6;   // casi nada en el centro, más en los bordes y con el bombo
    pp.grain.intensity = (P.p3bGrain ?? 0.4) * 9; pp.grain.animated = true; ip.vignetteWeight = (P.p3bVign ?? 0.6) * 3; ip.vignetteStretch = 0.2;
    pp.sharpen.edgeAmount = P.p3bSharp ?? 0.3; pp.sharpen.colorAmount = 1;
    const bg = srgb2lin(hexRGB(P.p3Bg || '#000000')); this.scene.clearColor.set(...bg, 1);
    // estela: sin borrar, con velo; sin estela, borrado normal
    const tr = Math.min(0.985, P.p3Trail ?? 0), trail = tr > 0.01 && !this.needInit;
    this.scene.autoClear = !trail; this.fadeQ.setEnabled(trail); if (trail) this.fadeM.setVector4('fade', new Vector4(bg[0], bg[1], bg[2], Math.pow(1 - tr, Math.min(3, dt * 60))));
    for (const q of this.camera._postProcesses || []) if (q) { q.autoClear = !trail; break; }
    if (this.readback) { if (!this.rt || this.rt.getSize().width !== W || this.rt.getSize().height !== H) { if (this.rt) this.rt.dispose(); this.rt = new RenderTargetTexture('p3b-out', { width: W, height: H }, this.scene, false); this.img = null; this.imgOK = false; }
      this.camera.outputRenderTarget = this.rt; }
    // simulación (la primera vez, o al cambiar de modo, nacen todas) y dibujo
    e.beginFrame();
    try {
      // el compute shader se compila aparte: hasta que está listo no se da por hecho el nacimiento. Las escrituras al búfer de
      // parámetros se aplican antes de todo el fotograma, así que nacer y mover van en fotogramas distintos
      if (this.needInit) { U[IINIT] = 1; this.ub.update(U); if (this.cs.dispatch(Math.ceil(this.N / 64))) this.needInit = false; U[IINIT] = 0; }
      else { this.ub.update(U); this.cs.dispatch(Math.ceil(this.N / 64)); }
      // pruebas: el fotograma (con todo el posprocesado) en una textura aparte que se puede leer
      if (this.dbgRead) { this.dbgRead = false; const prev = this.camera.outputRenderTarget, rt = new RenderTargetTexture('dbg', { width: W, height: H }, this.scene, false); this.camera.outputRenderTarget = rt;
        this.scene.render(); this.camera.outputRenderTarget = prev; this.dbgPx = rt.readPixels(); }
      else this.scene.render();
    } finally { e.endFrame(); }
    if (this.readback) { this.readOut(W, H); return this.imgOK && this.img && this.img.width === W && this.img.height === H ? this.img : null; }
    return this.canvas;
  }
  // sin copia directa del lienzo WebGPU: la imagen se copia de la textura a un búfer y se lee (llega uno o dos fotogramas
  // después) con dos búferes que se turnan, y se entrega como ImageData
  readOut(W, H) {
    const dev = this.engine._device, tex = this.rt && this.rt.getInternalTexture(), gt = tex && tex._hardwareTexture && tex._hardwareTexture.underlyingResource; if (!dev || !gt) return;
    const bpr = Math.ceil(W * 4 / 256) * 256, size = bpr * H;
    if (!this.rbB || this.rbSize !== size) { (this.rbB || []).forEach(b => { try { b.buf.destroy(); } catch {} }); this.rbSize = size;
      this.rbB = [0, 1].map(() => ({ buf: dev.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), busy: false })); }
    const slot = this.rbB.find(b => !b.busy); if (!slot) return;
    const enc = dev.createCommandEncoder(); enc.copyTextureToBuffer({ texture: gt }, { buffer: slot.buf, bytesPerRow: bpr }, [W, H]); dev.queue.submit([enc.finish()]);
    slot.busy = true; const fmt = gt.format;
    slot.buf.mapAsync(GPUMapMode.READ).then(() => {
      if (this.rbSize === size) { if (!this.img || this.img.width !== W || this.img.height !== H) this.img = new ImageData(W, H);
        const src = new Uint8Array(slot.buf.getMappedRange()), dst = this.img.data;
        for (let y = 0; y < H; y++) dst.set(src.subarray(y * bpr, y * bpr + W * 4), y * W * 4);
        if (fmt && fmt.startsWith('bgra')) for (let i = 0; i < dst.length; i += 4) { const t = dst[i]; dst[i] = dst[i + 2]; dst[i + 2] = t; }
        this.imgOK = true; this.rbOK = (this.rbOK || 0) + 1; }
      slot.buf.unmap(); slot.busy = false; }).catch(() => { slot.busy = false; });
  }
  feedCam(ext) {
    this.camOn = 0; const el = ext && ext.srcEl; if (!el) return;
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) return;
    if (this.camSrc !== el || this.camW !== w || this.camH !== h) { this.camSrc = el; this.camW = w; this.camH = h; if (this.camTex !== this.blankCam) this.camTex.dispose();
      this.camTex = new HtmlElementTexture('p3b-cam', el, { engine: this.engine, scene: this.scene, generateMipMaps: false, samplingMode: Constants.TEXTURE_BILINEAR_SAMPLINGMODE }); this.cs.setTexture('camTex', this.camTex, false); }
    try { this.camTex.update(false); } catch {}
    const d = ext.depth && ext.depth(); if (d && d.w === 96) { this.depData.set(d.data); this.depTex.update(this.depData); }
    this.camAsp = w / h; this.camOn = 1;
  }
  probe(W, H) { const e = this.engine; this.canvas.width = W; this.canvas.height = H; e.setSize(W, H); e.beginFrame(); e.clear(new Color4(1, 0, 0, 1), true, true); e.endFrame(); return this.canvas; }
  dispose() { try { this.scene.dispose(); this.engine.dispose(); } catch {} }
}
