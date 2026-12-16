// VISUALES 2 · PARTÍCULAS 3D CON PLAYCANVAS
// El mismo preset de Partículas 3D dibujado con un tercer motor: PlayCanvas 2 sobre WebGPU. Usa la misma simulación WGSL que
// Babylon (p3wgsl.js) en un compute shader de PlayCanvas, y su cadena de cámara (CameraFrame): HDR, bloom, tono ACES, franjas
// de color (aberración), viñeta, gradación (contraste y saturación), viveza y nitidez.
// Misma interfaz que p3d.js: create(), frame() → lienzo (o ImageData si hay que leer la imagen de la GPU), probe(), dispose().
// Se empaqueta con esbuild en ../p3dp.js (ver ../tools/build-p3dp.sh) y la app solo lo descarga al elegir PlayCanvas.
import {
  AppBase, AppOptions, CameraComponentSystem, Entity, Color, Vec3, Mesh, MeshInstance, ShaderMaterial, Shader, Compute, StorageBuffer,
  BUFFERUSAGE_COPY_DST, BUFFERUSAGE_COPY_SRC, SHADERLANGUAGE_WGSL, BLEND_ADDITIVE, BLEND_NORMAL, CULLFACE_NONE, CULLFACE_BACK,
  SORTMODE_MANUAL, TONEMAP_ACES, FILLMODE_NONE, RESOLUTION_FIXED, CameraFrame, RenderTarget, Texture, PIXELFORMAT_RGBA8,
  createGraphicsDevice, DEVICETYPE_WEBGPU, version as PC_VERSION,
} from 'playcanvas';
import { PARAMS, NP, IINIT, COMMON, SIM, LOOK } from './p3wgsl.js';

const COUNTS = [16, 32, 64, 128, 256, 512, 1024].map(k => k * 1024);
const SPACE = [
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 25], s: 0.07, dt: 0.005 }, { c: [0, 0, 0.6], s: 1.2, dt: 0.008 }, { c: [0, 0, 0], s: 0.42, dt: 0.06 },
  { c: [-2.2, -2.2, -2.2], s: 0.16, dt: 0.0045 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
];
const hexRGB = h => { const s = String(h || '#ffffff').replace('#', ''), n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const srgb2lin = c => c.map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));

// recursos con la sintaxis simplificada de PlayCanvas (sin @group/@binding: el motor los refleja solo)
const RES = (rw) => `var<storage, read> U: Params;
var<storage, ${rw}> pos: array<vec4f>;
var<storage, ${rw}> vel: array<vec4f>;
var<storage, ${rw}> col: array<vec4f>;
`;
const CS = /* wgsl */`${PARAMS}
${RES('read_write')}var camTex: texture_2d<f32>;
var depTex: texture_2d<f32>;
${COMMON}${SIM}`;

// puntos y estelas: cuatro vértices por partícula, sin búfer de vértices (se leen del búfer de la simulación)
const VS_PT = /* wgsl */`${PARAMS}
uniform matrix_view: mat4x4f;
uniform matrix_projection: mat4x4f;
${RES('read')}varying vUV: vec2f;
varying vCol: vec4f;
${COMMON}${LOOK}
@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  let ii = input.vertexIndex / 4u; let qi = input.vertexIndex % 4u;
  var corner = vec2f(-0.5, -0.5); if (qi == 1u) { corner = vec2f(0.5, -0.5); } else if (qi == 2u) { corner = vec2f(-0.5, 0.5); } else if (qi == 3u) { corner = vec2f(0.5, 0.5); }
  let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w;
  let vp = uniform.matrix_view * vec4f(wpos, 1.0);
  let L = look(ii, wpos, -vp.z);
  var q = corner;
  if (U.e.x > 0.5 && U.e.x < 1.5) { let v3 = (uniform.matrix_view * vec4f(vel[ii].xyz, 0.0)).xyz; let vv = vec2f(vp.x * v3.z - v3.x * vp.z, vp.y * v3.z - v3.y * vp.z); let ang = atan2(vv.y, vv.x);   /* dirección en pantalla, también hacia la cámara */ let k = 1.0 + length(vel[ii].xyz) * U.C.w * U.g.z * 0.6;
    q = vec2f(q.x * k, q.y); q = vec2f(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang)); }
  output.position = uniform.matrix_projection * vec4f(vp.xyz + vec3f(q * L.a, 0.0), 1.0);
  output.vUV = corner + 0.5;
  var sharp = 1.8; if (U.e.x > 0.5) { sharp = 1.2; }
  output.vCol = vec4f(L.rgb * U.g.y * U.i.y, sharp);
  return output;
}`;
const FS_PT = /* wgsl */`${PARAMS}   // PlayCanvas declara los búferes en las dos etapas: el tipo tiene que existir también aquí
varying vUV: vec2f;
varying vCol: vec4f;
@fragment
fn fragmentMain(input: FragmentInput) -> FragmentOutput {
  var output: FragmentOutput;
  let d = length(input.vUV - 0.5) * 2.0; let soft = pow(clamp(1.0 - d, 0.0, 1.0), input.vCol.a);
  output.color = vec4f(input.vCol.rgb * soft, 1.0);
  return output;
}`;
// cubos y esferas: la figura (posición y normal de cada vértice) va en otro búfer; V vértices por partícula
const VS_MESH = /* wgsl */`${PARAMS}
uniform matrix_view: mat4x4f;
uniform matrix_projection: mat4x4f;
${RES('read')}var<storage, read> shape: array<vec4f>;
varying vN: vec3f;
varying vW: vec3f;
varying vCol: vec3f;
${COMMON}${LOOK}
fn rot(p: vec3f, e: vec3f) -> vec3f { let cx = cos(e.x); let sx = sin(e.x); let cy = cos(e.y); let sy = sin(e.y);
  let a = vec3f(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3f(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy); }
@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  let V = u32(U.l1c.w); let ii = input.vertexIndex / V; let vi = input.vertexIndex % V; let pr = hashu(ii + 77u);
  let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w;
  let vp = uniform.matrix_view * vec4f(wpos, 1.0);
  let L = look(ii, wpos, -vp.z);
  let e = vec3f(pr * 6.28 + U.a.x * (pr - 0.5), hashu(ii + 78u) * 6.28 + U.a.x * 0.7, 0.0);
  var s = L.a * 1.3; if (U.e.x > 2.5) { s = L.a * 1.1; }
  let w = rot(shape[vi * 2u].xyz, e) * s + wpos;
  output.position = uniform.matrix_projection * uniform.matrix_view * vec4f(w, 1.0);
  output.vN = rot(shape[vi * 2u + 1u].xyz, e); output.vW = w; output.vCol = L.rgb;
  return output;
}`;
const FS_MESH = /* wgsl */`${PARAMS}
var<storage, read> U: Params;
uniform view_position: vec3f;
varying vN: vec3f;
varying vW: vec3f;
varying vCol: vec3f;
@fragment
fn fragmentMain(input: FragmentInput) -> FragmentOutput {
  var output: FragmentOutput;
  let n = normalize(input.vN); let w = input.vW; let vdir = normalize(uniform.view_position - w); let base = input.vCol * 0.8;
  var c = base * 0.12;
  let kd = normalize(vec3f(3.0, 5.0, 4.0)); c += base * max(dot(n, kd), 0.0) * 0.9 + pow(max(dot(n, normalize(kd + vdir)), 0.0), 40.0) * 0.5;
  for (var k = 0; k < 2; k++) { var lp = U.l1p; var lc = U.l1c; if (k == 1) { lp = U.l2p; lc = U.l2c; }
    let ld = lp.xyz - w; let dd = length(ld); let l = ld / dd; let att = lp.w / (1.0 + dd * dd * 0.35);
    c += (base * max(dot(n, l), 0.0) + pow(max(dot(n, normalize(l + vdir)), 0.0), 60.0) * 0.8) * lc.rgb * att; }
  c += input.vCol * U.g.y * 0.18 * U.i.y;
  output.color = vec4f(c, 1.0);
  return output;
}`;
// estela de fotogramas: velo del color de fondo a pantalla completa, antes que las partículas
const VS_FADE = /* wgsl */`@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
  var output: VertexOutput; let i = input.vertexIndex;
  var p = vec2f(-1.0, -1.0); if (i == 1u || i == 4u) { p = vec2f(3.0, -1.0); } if (i == 2u || i == 5u) { p = vec2f(-1.0, 3.0); }
  output.position = vec4f(p, 0.0, 1.0); return output;
}`;
const FS_FADE = /* wgsl */`uniform fade: vec4f;
@fragment
fn fragmentMain(input: FragmentInput) -> FragmentOutput { var output: FragmentOutput; output.color = uniform.fade; return output; }`;

// figuras: cubo (36 vértices, normales por cara) e icosaedro (60 vértices, normal = posición)
function cubeShape() {
  const f = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
  const out = [];
  for (const [n, u, v] of f) { const P = (a, b) => [0, 1, 2].map(k => n[k] * 0.5 + u[k] * a * 0.5 + v[k] * b * 0.5);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) out.push(...P(a, b), 0, ...n, 0); }
  return new Float32Array(out);
}
function icoShape() {
  const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l * 0.6); });
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const out = []; for (const f of F) for (const i of f) { const p = V[i], l = Math.hypot(...p); out.push(...p, 0, ...p.map(x => x / l), 0); }
  return new Float32Array(out);
}

export class P3DP {
  static async create(opt = {}) { const p = new P3DP(); await p.init(opt); return p; }
  async init(opt = {}) {
    if (!navigator.gpu) throw new Error('Este navegador no tiene WebGPU');
    this.canvas = document.createElement('canvas'); this.canvas.width = 640; this.canvas.height = 360;
    const dev = this.device = await createGraphicsDevice(this.canvas, { deviceTypes: [DEVICETYPE_WEBGPU], antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!dev.isWebGPU || !dev.supportsCompute) { try { dev.destroy(); } catch {} throw new Error('PlayCanvas no tiene WebGPU con compute aquí'); }
    dev.maxPixelRatio = 1;
    const o = new AppOptions(); o.graphicsDevice = dev; o.componentSystems = [CameraComponentSystem]; o.resourceHandlers = [];
    const app = this.app = new AppBase(this.canvas); app.init(o);
    app.setCanvasFillMode(FILLMODE_NONE, 640, 360); app.setCanvasResolution(RESOLUTION_FIXED, 640, 360);
    this.gpu = true; this.name = 'PlayCanvas ' + PC_VERSION;
    const cam = this.cam = new Entity('cam'); cam.addComponent('camera', { clearColor: new Color(0, 0, 0, 1), nearClip: 0.05, farClip: 300, fov: 45 });
    app.root.addChild(cam);
    this.world = app.scene.layers.getLayerByName('World'); this.world.transparentSortMode = SORTMODE_MANUAL;
    // cadena de cámara de PlayCanvas: HDR + bloom + ACES + franjas de color + viñeta + gradación + viveza + nitidez
    const cf = this.cf = new CameraFrame(app, cam.camera);
    cf.rendering.toneMapping = TONEMAP_ACES; cf.rendering.samples = 1; cf.bloom.intensity = 0.02; cf.bloom.blurLevel = 12;
    cf.grading.enabled = true; cf.vignette.intensity = 0.5; cf.fringing.intensity = 10; cf.update();
    this.U = new Float32Array(NP); this.ub = new StorageBuffer(dev, NP * 4, BUFFERUSAGE_COPY_DST);
    this.csh = new Shader(dev, { name: 'p3p-sim', shaderLanguage: SHADERLANGUAGE_WGSL, cshader: CS });
    this.cs = new Compute(dev, this.csh, 'p3p-sim');
    this.depData = new Uint8Array(96 * 96 * 4); this.depTex = new Texture(dev, { width: 96, height: 96, format: PIXELFORMAT_RGBA8, mipmaps: false, levels: [this.depData] });
    this.blank = new Texture(dev, { width: 2, height: 2, format: PIXELFORMAT_RGBA8, mipmaps: false, levels: [new Uint8Array(16).fill(255)] }); this.camTex = this.blank;
    this.cs.setParameter('U', this.ub); this.cs.setParameter('camTex', this.camTex); this.cs.setParameter('depTex', this.depTex);
    // velo de la estela
    const fm = this.fadeM = new ShaderMaterial({ uniqueName: 'p3p-fade', vertexWGSL: VS_FADE, fragmentWGSL: FS_FADE });
    fm.blendType = BLEND_NORMAL; fm.depthTest = false; fm.depthWrite = false; fm.cull = CULLFACE_NONE; fm.update();
    const fmesh = new Mesh(dev); fmesh.setIndices(new Uint32Array([0, 1, 2])); fmesh.update();
    this.node = new Entity('p3p'); app.root.addChild(this.node);
    this.fadeMI = new MeshInstance(fmesh, fm, this.node); this.fadeMI.cull = false; this.fadeMI.drawOrder = 0;
    this.readback = !!opt.readback; this.N = 0; this.rkind = -1; this.modeNow = -1; this.kickPrev = 0; this.lastBurst = 0; this.morphT = 0; this.shapeIdx = 0; this.sA = 0; this.sB = 1; this.frameN = 0; this.yaw = 0;
    this.fadeOn = false;
  }
  build(N, rk) {
    const dev = this.device;
    if (this.mi) { this.world.removeMeshInstances([this.mi]); this.mi.mesh.destroy(); this.mat.destroy(); this.mi = null; }
    for (const b of [this.pos, this.vel, this.col]) if (b) b.destroy();
    const fl = BUFFERUSAGE_COPY_SRC;
    this.pos = new StorageBuffer(dev, N * 16, fl); this.vel = new StorageBuffer(dev, N * 16, fl); this.col = new StorageBuffer(dev, N * 16, fl);
    this.cs.setParameter('pos', this.pos); this.cs.setParameter('vel', this.vel); this.cs.setParameter('col', this.col);
    const mesh = new Mesh(dev); let mat;
    if (rk < 2) {
      const ix = new Uint32Array(N * 6); for (let i = 0; i < N; i++) { const v = i * 4, t = i * 6; ix[t] = v; ix[t + 1] = v + 1; ix[t + 2] = v + 2; ix[t + 3] = v + 1; ix[t + 4] = v + 3; ix[t + 5] = v + 2; }
      mesh.setIndices(ix);
      mat = new ShaderMaterial({ uniqueName: 'p3p-pt', vertexWGSL: VS_PT, fragmentWGSL: FS_PT });
      mat.blendType = BLEND_ADDITIVE; mat.depthWrite = false; mat.cull = CULLFACE_NONE; this.V = 4;
    } else {
      const sh = rk === 2 ? cubeShape() : icoShape(), V = this.V = sh.length / 8;
      if (this.shapeB) this.shapeB.destroy(); this.shapeB = new StorageBuffer(dev, sh.byteLength, BUFFERUSAGE_COPY_DST); this.shapeB.write(0, sh);
      const ix = new Uint32Array(N * V); for (let i = 0; i < ix.length; i++) ix[i] = i; mesh.setIndices(ix);
      mat = new ShaderMaterial({ uniqueName: 'p3p-mesh', vertexWGSL: VS_MESH, fragmentWGSL: FS_MESH });
      mat.cull = CULLFACE_BACK; mat.setParameter('shape', this.shapeB);
    }
    mesh.update();
    for (const [k, b] of [['U', this.ub], ['pos', this.pos], ['vel', this.vel], ['col', this.col]]) mat.setParameter(k, b);
    mat.update();
    const mi = new MeshInstance(mesh, mat, this.node); mi.cull = false; mi.drawOrder = 1; this.world.addMeshInstances([mi]);
    this.mi = mi; this.mat = mat; this.N = N; this.rkind = rk; this.needInit = true;
  }
  frame(P, W, H, t, dt, ext) {
    const app = this.app, U = this.U;
    const N = COUNTS[Math.max(0, Math.min(COUNTS.length - 1, Math.round(P.p3Count ?? 4)))], rk = Math.round(P.p3Render || 0);
    const NN = rk >= 2 ? Math.min(N, 65536) : N;
    if (NN !== this.N || rk !== this.rkind) this.build(NN, rk);
    if (this.canvas.width !== W || this.canvas.height !== H) { app.setCanvasFillMode(FILLMODE_NONE, W, H); app.setCanvasResolution(RESOLUTION_FIXED, W, H); }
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
    const cam = this.cam; cam.camera.fov = P.p3Fov ?? 45;
    this.yaw += dt * (P.p3Orbit ?? 0.15); const dist = P.p3Dist ?? 7, el = P.p3Elev ?? 0.15;
    let cp, tg;
    if (mode === 8) { cp = [Math.sin(t * 0.3) * 0.3, Math.cos(t * 0.23) * 0.3, 8]; tg = [0, 0, -20]; }
    else { const yw = this.yaw + (P.p3Yaw || 0) * Math.PI / 180; cp = [Math.sin(yw) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(yw) * Math.cos(el) * dist]; tg = [0, mode === 7 ? 0.6 : 0, 0]; }
    cam.setPosition(...cp); cam.lookAt(new Vec3(...tg));
    // dedo: punto del plano que pasa por el centro de la escena mirando a la cámara
    const T = ext && ext.touch; let touch = [0, 0, 0, 0];
    if (T && T.on) { const C = new Vec3(...cp), fw = new Vec3(...tg).sub(C).normalize(), rt = new Vec3().cross(fw, Vec3.UP).normalize(), up = new Vec3().cross(rt, fw);
      const th = Math.tan((P.p3Fov ?? 45) * Math.PI / 360), dir = fw.clone().add(rt.clone().mulScalar((T.x * 2 - 1) * th * W / H)).add(up.clone().mulScalar((1 - T.y * 2) * th)).normalize();
      const k = -C.dot(fw) / Math.max(1e-4, dir.dot(fw)), w = C.clone().add(dir.mulScalar(k)); touch = [w.x / S.s + S.c[0], w.y / S.s + S.c[1], w.z / S.s + S.c[2], 1]; }
    if (mode === 9) this.feedCam(ext); else this.camOn = 0;
    // paleta, luces y parámetros (mismo orden que Params en p3wgsl.js)
    const pal = P.palette || ['#00f0ff', '#2f74ff', '#ff3df0', '#ffffff'], top = hexRGB(pal[3 % pal.length]).map(v => v + (1 - v) * 0.35);
    const rp = [hexRGB(pal[1 % pal.length]), hexRGB(pal[2 % pal.length]), hexRGB(pal[3 % pal.length]), top].map(srgb2lin);
    const li = 14 * (1 + lv[0] * mu * 0.35) * 0.08, c1 = srgb2lin(hexRGB(pal[1 % pal.length])), c2 = srgb2lin(hexRGB(pal[2 % pal.length]));
    const bright = (P.p3Bright ?? 1) * (rk >= 2 ? 1 : Math.min(1.6, Math.max(0.22, Math.sqrt(32768 / Math.max(1, this.N)))));
    U.set([
      ...S.c, S.s, ...touch, ...(this.bpos || [0, 0, 0]), this.bseed || 0, ...rp[0], 0, ...rp[1], 0, ...rp[2], 0, ...rp[3], 0,
      t, Math.min(1 / 20, Math.max(1 / 240, dt)), mode, P.p3Speed ?? 1,
      P.p3Turb ?? 1, P.p3NScale ?? 0.6, P.p3Life ?? 6, P.p3Damp ?? 0.08,
      P.p3Grav ?? 0, P.p3Spin ?? 1, this.sA, this.sB,
      Math.min(1, this.morphT), P.p3Radius ?? 2, P.p3Emit ?? 1.5, lv[0] * mu,
      rk, lv[2] * mu, kickNow, 0.12,
      (P.p3Kick ?? 1) * (mode === 7 ? 1.6 : 0.6), P.p3Touch ?? 1, this.frameN % 16777216, S.dt,
      (P.p3Size ?? 1) * 0.02, bright, P.p3Stretch ?? 2, Math.round(P.p3ColorBy || 0),
      P.p3Focus ?? 6, P.p3Dof ?? 0, 1.4, this.camOn || 0,
      this.camAsp || 16 / 9, P.master ?? 1, this.N, 0,
      Math.cos(t * 0.7) * 4, 2, Math.sin(t * 0.7) * 4, li, Math.cos(t * 0.5 + 3) * 4, -1.5, Math.sin(t * 0.5 + 3) * 4, li, ...c1, this.V || 4, ...c2, 0,
    ]);
    // acabado (cadena de cámara)
    // mandos propios de PlayCanvas (p3p*); los primeros ajustes guardados usaban los de Babylon (p3b*) y se siguen leyendo
    const g = (k, b, d) => P[k] ?? P[b] ?? d, cf = this.cf, ca = g('p3pFringe', 'p3bCA', 0.6);
    cf.bloom.intensity = Math.min(0.12, (P.p3Bloom ?? 0.8) * 0.03); cf.bloom.blurLevel = 6 + (P.p3BloomR ?? 0.4) * 14;
    cf.fringing.intensity = ca * 12 * (1 + lv[0] * mu * 0.4); cf.vignette.intensity = Math.min(1, g('p3pVign', 'p3bVign', 0.6) * 0.7); cf.vignette.inner = 0.45; cf.vignette.outer = 1.1;
    cf.grading.contrast = g('p3pContrast', 'p3bContrast', 1.15); cf.grading.saturation = g('p3pSat', 'p3bSat', 1.1); cf.grading.brightness = P.p3Exp ?? 1;
    cf.rendering.sharpness = Math.min(1, g('p3pSharp', 'p3bSharp', 0.3) * 0.5);
    const ce = cf.colorEnhance, vib = P.p3pVib ?? 0.25, dh = P.p3pDehaze ?? 0, sh = P.p3pShadows ?? 0, hi = P.p3pHighlights ?? 0;
    ce.enabled = Math.abs(vib) + Math.abs(dh) + Math.abs(sh) + Math.abs(hi) > 0.01; ce.vibrance = vib; ce.dehaze = dh; ce.shadows = sh; ce.highlights = hi; ce.midtones = 0;
    cf.update();
    const bg = srgb2lin(hexRGB(P.p3Bg || '#000000')), tr = Math.min(0.985, P.p3Trail ?? 0), trail = tr > 0.01 && !this.needInit;
    cam.camera.clearColor = new Color(bg[0], bg[1], bg[2], 1); cam.camera.clearColorBuffer = !trail;
    if (trail !== this.fadeOn) { this.fadeOn = trail; if (trail) this.world.addMeshInstances([this.fadeMI]); else this.world.removeMeshInstances([this.fadeMI]); }
    if (trail) this.fadeM.setParameter('fade', [bg[0], bg[1], bg[2], Math.pow(1 - tr, Math.min(3, dt * 60))]);
    if (this.readback) { if (!this.rt || this.rt.width !== W || this.rt.height !== H) { if (this.rt) { this.rt.destroyTextureBuffers(); this.rt.destroy(); }
        this.rt = new RenderTarget({ colorBuffer: new Texture(this.device, { width: W, height: H, format: PIXELFORMAT_RGBA8, mipmaps: false }), depth: false }); this.img = null; this.imgOK = false;
        // la cadena de cámara arma sus pasadas con el destino de la cámara: se rehace al cambiarlo
        cam.camera.renderTarget = this.rt; this.cf.enabled = false; this.cf.enabled = true; } }
    // simulación (nacer y mover en fotogramas distintos: las escrituras al búfer se aplican antes del fotograma) y dibujo
    if (this.needInit) { U[IINIT] = 1; this.ub.write(0, U); this.cs.setupDispatch(Math.ceil(this.N / 64)); this.device.computeDispatch([this.cs], 'p3p-init'); this.needInit = false; U[IINIT] = 0; }
    else { this.ub.write(0, U); this.cs.setupDispatch(Math.ceil(this.N / 64)); this.device.computeDispatch([this.cs], 'p3p-sim'); }
    app.update(dt); app.render();
    if (this.readback) { this.readOut(W, H); return this.imgOK && this.img && this.img.width === W && this.img.height === H ? this.img : null; }
    return this.canvas;
  }
  // sin copia directa del lienzo WebGPU: la imagen se copia de la textura a un búfer y se lee con dos búferes que se turnan
  readOut(W, H) {
    const dev = this.device.wgpu, gt = this.rt && this.rt.colorBuffer && this.rt.colorBuffer.impl && this.rt.colorBuffer.impl.gpuTexture; if (!dev || !gt) return;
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
        for (let i = 3; i < dst.length; i += 4) dst[i] = 255;
        this.imgOK = true; }
      slot.buf.unmap(); slot.busy = false; }).catch(() => { slot.busy = false; });
  }
  feedCam(ext) {
    this.camOn = 0; const el = ext && ext.srcEl; if (!el) return;
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) return;
    if (this.camSrc !== el || this.camW !== w || this.camH !== h) { this.camSrc = el; this.camW = w; this.camH = h; if (this.camTex !== this.blank) this.camTex.destroy();
      this.camTex = new Texture(this.device, { width: w, height: h, format: PIXELFORMAT_RGBA8, mipmaps: false }); this.cs.setParameter('camTex', this.camTex); }
    try { this.camTex.setSource(el); this.camTex.upload(); } catch {}
    const d = ext.depth && ext.depth(); if (d && d.w === 96) { this.depData.set(d.data); const l = this.depTex.lock(); l.set(this.depData); this.depTex.unlock(); }
    this.camAsp = w / h; this.camOn = 1;
  }
  probe(W, H) {
    const app = this.app, cam = this.cam.camera; app.setCanvasFillMode(FILLMODE_NONE, W, H); app.setCanvasResolution(RESOLUTION_FIXED, W, H);
    this.cf.enabled = false; if (this.mi) this.world.removeMeshInstances([this.mi]); cam.clearColor = new Color(1, 0, 0, 1); cam.clearColorBuffer = true;
    app.update(0); app.render();
    this.cf.enabled = true; if (this.mi) this.world.addMeshInstances([this.mi]);
    return this.canvas;
  }
  dispose() { try { this.cf.destroy(); this.app.destroy(); } catch {} }
}
