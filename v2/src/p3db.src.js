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
import { ColorCurves } from '@babylonjs/core/Materials/colorCurves.js';
import { Constants } from '@babylonjs/core/Engines/constants.js';
import '@babylonjs/core/Engines/WebGPU/Extensions/engine.computeShader.js';
import { PARAMS, NP, IINIT, COMMON, SIM, LOOK } from './p3wgsl.js';

const COUNTS = [16, 32, 64, 128, 256, 512, 1024].map(k => k * 1024);
const SPACE = [
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 25], s: 0.07, dt: 0.005 }, { c: [0, 0, 0.6], s: 1.2, dt: 0.008 }, { c: [0, 0, 0], s: 0.42, dt: 0.06 },
  { c: [-2.2, -2.2, -2.2], s: 0.16, dt: 0.0045 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
];
const hexRGB = h => { const s = String(h || '#ffffff').replace('#', ''), n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const srgb2lin = c => c.map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));

// parámetros compartidos por la simulación y el dibujo (todo vec4: sin problemas de alineación)



const CS = /* wgsl */`${PARAMS}
@group(0) @binding(0) var<storage, read> U: Params;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> col: array<vec4f>;
@group(0) @binding(4) var camTex: texture_2d<f32>;
@group(0) @binding(5) var depTex: texture_2d<f32>;
${COMMON}${SIM}`;

// ---------- dibujo: color, desenfoque de profundidad y fundido de vida (igual que en three.js)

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
  if (st > 0.5) { let v3 = (uniforms.view * vec4f(vel[ii].xyz, 0.0)).xyz; let vv = vec2f(vp.x * v3.z - v3.x * vp.z, vp.y * v3.z - v3.y * vp.z); let ang = atan2(vv.y, vv.x);   /* dirección en pantalla, también hacia la cámara */ let k = 1.0 + length(vel[ii].xyz) * U.C.w * U.g.z * 0.6;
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
    if (this.canvas.width !== W || this.canvas.height !== H) e.setSize(W, H, true);   // el motor cambia el lienzo y su profundidad (si se toca antes el lienzo, no redimensiona)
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
    const li = 14 * (1 + lv[0] * mu * 0.35) * 0.08, c1 = srgb2lin(hexRGB(pal[1 % pal.length])), c2 = srgb2lin(hexRGB(pal[2 % pal.length]));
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
    pp.chromaticAberration.aberrationAmount = (P.p3bCA ?? 0.6) * 12 * (1 + lv[0] * mu * 0.4); pp.chromaticAberration.radialIntensity = 1.6;   // casi nada en el centro, más en los bordes y con el bombo
    pp.grain.intensity = (P.p3bGrain ?? 0.4) * 9; pp.grain.animated = true; ip.vignetteWeight = (P.p3bVign ?? 0.6) * 3; ip.vignetteStretch = 0.2;
    pp.sharpen.edgeAmount = P.p3bSharp ?? 0.3; pp.sharpen.colorAmount = 1;
    if (!ip.colorCurves) ip.colorCurves = new ColorCurves(); ip.colorCurvesEnabled = true; ip.colorCurves.globalSaturation = ((P.p3bSat ?? 1.1) - 1) * 100;
    const tp = P.p3bTemp ?? 0; ip.colorCurves.globalHue = tp >= 0 ? 35 : 215; ip.colorCurves.globalDensity = Math.min(100, Math.abs(tp) * 70);   // temperatura: ámbar o azul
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
  probe(W, H) { const e = this.engine; e.setSize(W, H, true); e.beginFrame(); e.clear(new Color4(1, 0, 0, 1), true, true); e.endFrame(); return this.canvas; }
  dispose() { try { this.scene.dispose(); this.engine.dispose(); } catch {} }
}
