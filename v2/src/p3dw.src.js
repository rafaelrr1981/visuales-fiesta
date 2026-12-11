// VISUALES 2 · PARTÍCULAS 3D CON WEBGPU DIRECTO (motor propio, sin librerías)
// El cuarto motor: la misma simulación WGSL (p3wgsl.js) y el dibujo escritos directamente sobre WebGPU, con una cadena de
// posprocesado propia pensada para conciertos: HDR, bloom en cascada, destello anamórfico (rayas horizontales azules como las
// lentes de cine), halación (resplandor rojizo de la película), dispersión de lente (los colores se separan hacia los bordes,
// con algo de barril), fugas de luz que se mueven, grano y viñeta. Pesa unos pocos KB: no descarga ningún motor.
// Misma interfaz que p3d.js: create(), frame() → lienzo (o ImageData si hay que leer la imagen), probe(), dispose().
import { PARAMS, NP, IINIT, COMMON, SIM, LOOK, p3Config, p3Params, shapeData, lookAt, perspective } from './p3wgsl.js';

const RES = `@group(0) @binding(0) var<storage, read> U: Params;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read> col: array<vec4f>;
struct Cam { view: mat4x4f, proj: mat4x4f, eye: vec4f };
@group(0) @binding(4) var<uniform> cam: Cam;
`;
const CS = /* wgsl */`${PARAMS}
@group(0) @binding(0) var<storage, read> U: Params;
@group(0) @binding(1) var<storage, read_write> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> vel: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> col: array<vec4f>;
@group(0) @binding(4) var camTex: texture_2d<f32>;
@group(0) @binding(5) var depTex: texture_2d<f32>;
${COMMON}${SIM}`;
const PT = /* wgsl */`${PARAMS}
${RES}
struct VO { @builtin(position) p: vec4f, @location(0) uv: vec2f, @location(1) c: vec4f };
${COMMON}${LOOK}
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {
  var cs = array<vec2f, 6>(vec2f(-0.5, -0.5), vec2f(0.5, -0.5), vec2f(-0.5, 0.5), vec2f(0.5, -0.5), vec2f(0.5, 0.5), vec2f(-0.5, 0.5));
  let corner = cs[vi];
  let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w;
  let vp = cam.view * vec4f(wpos, 1.0);
  let L = look(ii, wpos, -vp.z);
  var q = corner;
  if (U.e.x > 0.5 && U.e.x < 1.5) { let v3 = (cam.view * vec4f(vel[ii].xyz, 0.0)).xyz; let vv = vec2f(vp.x * v3.z - v3.x * vp.z, vp.y * v3.z - v3.y * vp.z); let ang = atan2(vv.y, vv.x);
    let k = 1.0 + length(vel[ii].xyz) * U.C.w * U.g.z * 0.6; q = vec2f(q.x * k, q.y); q = vec2f(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang)); }
  var o: VO; o.p = cam.proj * vec4f(vp.xyz + vec3f(q * L.a, 0.0), 1.0); o.uv = corner + 0.5;
  var sharp = 1.8; if (U.e.x > 0.5) { sharp = 1.2; }
  o.c = vec4f(L.rgb * U.g.y * U.i.y, sharp); return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let d = length(i.uv - 0.5) * 2.0; let soft = pow(clamp(1.0 - d, 0.0, 1.0), i.c.a); return vec4f(i.c.rgb * soft, 1.0);
}`;
const MESH = /* wgsl */`${PARAMS}
${RES}@group(0) @binding(5) var<storage, read> shape: array<vec4f>;
struct VO { @builtin(position) p: vec4f, @location(0) n: vec3f, @location(1) w: vec3f, @location(2) c: vec3f };
${COMMON}${LOOK}
fn rot(p: vec3f, e: vec3f) -> vec3f { let cx = cos(e.x); let sx = sin(e.x); let cy = cos(e.y); let sy = sin(e.y);
  let a = vec3f(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3f(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {
  let pr = hashu(ii + 77u); let wpos = (pos[ii].xyz - U.C.xyz) * U.C.w; let vp = cam.view * vec4f(wpos, 1.0); let L = look(ii, wpos, -vp.z);
  let e = vec3f(pr * 6.28 + U.a.x * (pr - 0.5), hashu(ii + 78u) * 6.28 + U.a.x * 0.7, 0.0);
  var s = L.a * 1.3; if (U.e.x > 2.5) { s = L.a * 1.1; }
  let w = rot(shape[vi * 2u].xyz, e) * s + wpos;
  var o: VO; o.p = cam.proj * cam.view * vec4f(w, 1.0); o.n = rot(shape[vi * 2u + 1u].xyz, e); o.w = w; o.c = L.rgb; return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let n = normalize(i.n); let vdir = normalize(cam.eye.xyz - i.w); let base = i.c * 0.8; var c = base * 0.12;
  let kd = normalize(vec3f(3.0, 5.0, 4.0)); c += base * max(dot(n, kd), 0.0) * 0.9 + pow(max(dot(n, normalize(kd + vdir)), 0.0), 40.0) * 0.5;
  for (var k = 0; k < 2; k++) { var lp = U.l1p; var lc = U.l1c; if (k == 1) { lp = U.l2p; lc = U.l2c; }
    let ld = lp.xyz - i.w; let dd = length(ld); let l = ld / dd; let att = lp.w / (1.0 + dd * dd * 0.35);
    c += (base * max(dot(n, l), 0.0) + pow(max(dot(n, normalize(l + vdir)), 0.0), 60.0) * 0.8) * lc.rgb * att; }
  return vec4f(c + i.c * U.g.y * 0.18 * U.i.y, 1.0);
}`;
// pasadas a pantalla completa: un triángulo grande
const FSQ = `struct FO { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> FO { var P = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0)); var o: FO; o.p = vec4f(P[i], 0.0, 1.0); o.uv = vec2f(P[i].x * 0.5 + 0.5, 0.5 - P[i].y * 0.5); return o; }
`;
const PP = `struct PP { a: vec4f, b: vec4f, c: vec4f, d: vec4f };   // a: res.xy, texel del origen .zw · b: bloom, umbral, t, exposición · c: anamórfico, halación, dispersión, fugas · d: grano, viñeta, paso, fondo
@group(0) @binding(0) var<uniform> pp: PP;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var src: texture_2d<f32>;
`;
const FADE = /* wgsl */`${FSQ}
@group(0) @binding(0) var<uniform> fade: vec4f;
@fragment fn fs(i: FO) -> @location(0) vec4f { return fade; }`;
// reducción con filtro de 13 muestras (como en los juegos) y, en la primera, umbral suave de brillo
const DOWN = /* wgsl */`${FSQ}${PP}
fn tap(uv: vec2f) -> vec3f { return textureSampleLevel(src, smp, uv, 0.0).rgb; }
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let t = pp.a.zw; let u = i.uv;
  let a = tap(u + t * vec2f(-2.0, -2.0)); let b = tap(u + t * vec2f(0.0, -2.0)); let c = tap(u + t * vec2f(2.0, -2.0));
  let d = tap(u + t * vec2f(-1.0, -1.0)); let e = tap(u + t * vec2f(1.0, -1.0)); let f = tap(u + t * vec2f(-2.0, 0.0)); let g = tap(u);
  let h = tap(u + t * vec2f(2.0, 0.0)); let j = tap(u + t * vec2f(-1.0, 1.0)); let k = tap(u + t * vec2f(1.0, 1.0));
  let l = tap(u + t * vec2f(-2.0, 2.0)); let m = tap(u + t * vec2f(0.0, 2.0)); let n = tap(u + t * vec2f(2.0, 2.0));
  var o = g * 0.125 + (d + e + j + k) * 0.125 + (a + c + l + n) * 0.03125 + (b + f + h + m) * 0.0625;
  if (pp.d.z > 0.5) { let br = max(o.r, max(o.g, o.b)); let th = pp.b.y; o = o * clamp((br - th) / max(br, 1e-4), 0.0, 1.0); o = min(o, vec3f(20.0)); }
  return vec4f(o, 1.0);
}`;
const UP = /* wgsl */`${FSQ}${PP}
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let t = pp.a.zw; let u = i.uv; var o = vec3f(0.0);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let w = (2.0 - f32(abs(x))) * (2.0 - f32(abs(y))); o += textureSampleLevel(src, smp, u + t * vec2f(f32(x), f32(y)), 0.0).rgb * w; } }
  return vec4f(o / 16.0, 1.0);
}`;
// destello anamórfico: desenfoque solo horizontal, cada pasada más ancha
const STREAK = /* wgsl */`${FSQ}${PP}
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let s = pp.d.z; var o = vec3f(0.0); var wsum = 0.0;
  for (var k = -6; k <= 6; k++) { let w = exp(-f32(k * k) / 18.0); o += textureSampleLevel(src, smp, i.uv + vec2f(f32(k) * s * pp.a.z, 0.0), 0.0).rgb * w; wsum += w; }
  return vec4f(o / wsum, 1.0);
}`;
// composición final: escena + bloom + anamórfico + halación, dispersión y barril, fugas de luz, grano, viñeta y tono ACES
const FINAL = /* wgsl */`${FSQ}${PP}
@group(0) @binding(3) var bloomT: texture_2d<f32>;
@group(0) @binding(4) var streakT: texture_2d<f32>;
@group(0) @binding(5) var haloT: texture_2d<f32>;
fn aces(x: vec3f) -> vec3f { let a = x * (x * 2.51 + 0.03); let b = x * (x * 2.43 + 0.59) + 0.14; return clamp(a / b, vec3f(0.0), vec3f(1.0)); }
fn h21(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453); }
@fragment fn fs(i: FO) -> @location(0) vec4f {
  let uv = i.uv; let cc = uv - 0.5; let asp = pp.a.x / pp.a.y; let r2 = dot(cc * vec2f(asp, 1.0), cc * vec2f(asp, 1.0));
  let disp = pp.c.z; let bar = 1.0 + disp * 0.06 * r2;
  let uR = 0.5 + cc * bar * (1.0 + disp * 0.012); let uG = 0.5 + cc * bar; let uB = 0.5 + cc * bar * (1.0 - disp * 0.012);
  var col = vec3f(textureSampleLevel(src, smp, uR, 0.0).r, textureSampleLevel(src, smp, uG, 0.0).g, textureSampleLevel(src, smp, uB, 0.0).b);
  col += textureSampleLevel(bloomT, smp, uG, 0.0).rgb * pp.b.x;
  col += textureSampleLevel(streakT, smp, uG, 0.0).rgb * vec3f(0.35, 0.6, 1.4) * pp.c.x * 0.18;
  let hal = textureSampleLevel(haloT, smp, uG, 0.0).rgb; col += vec3f(dot(hal, vec3f(0.5, 0.35, 0.15))) * vec3f(1.0, 0.32, 0.12) * pp.c.y * 0.08;
  // fugas de luz: dos manchas cálidas que entran por los bordes y se mueven despacio
  let t = pp.b.z; let l1 = vec2f(-0.1 + 0.25 * sin(t * 0.13), 0.2 + 0.3 * sin(t * 0.21)); let l2 = vec2f(1.1 - 0.2 * sin(t * 0.17 + 1.0), 0.8 + 0.25 * cos(t * 0.11));
  let lk = exp(-dot((uv - l1) * vec2f(asp, 1.0), (uv - l1) * vec2f(asp, 1.0)) * 3.0) * vec3f(1.0, 0.45, 0.15) + exp(-dot((uv - l2) * vec2f(asp, 1.0), (uv - l2) * vec2f(asp, 1.0)) * 4.0) * vec3f(1.0, 0.2, 0.5);
  col += lk * pp.c.w * 0.16 * (0.2 + min(dot(col, vec3f(0.3, 0.59, 0.11)), 1.5));   // sobre todo donde ya hay luz: el negro sigue negro
  col = aces(col * pp.b.w);
  col *= 1.0 - pp.d.y * smoothstep(0.25, 1.1, r2 * 1.6);
  let g = h21(uv * pp.a.xy + vec2f(t * 61.0, t * 37.0)) - 0.5; let L = dot(col, vec3f(0.3, 0.59, 0.11)); col += g * pp.d.x * 0.16 * smoothstep(0.0, 0.12, L) * (1.15 - L);   // grano de película: en los medios tonos, nada en el negro
  return vec4f(pow(clamp(col, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2)), 1.0);
}`;

const HDR = 'rgba16float';
export class P3DW {
  static async create(opt = {}) { const p = new P3DW(); await p.init(opt); return p; }
  async init(opt = {}) {
    if (!navigator.gpu) throw new Error('Este navegador no tiene WebGPU');
    const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!ad) throw new Error('Sin adaptador WebGPU');
    const dev = this.dev = await ad.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: Math.min(ad.limits.maxStorageBufferBindingSize, 1 << 28) } });
    this.canvas = document.createElement('canvas'); this.canvas.width = 640; this.canvas.height = 360;
    this.ctx = this.canvas.getContext('webgpu'); this.fmt = navigator.gpu.getPreferredCanvasFormat();
    this.ctx.configure({ device: dev, format: this.fmt, alphaMode: 'opaque', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
    this.gpu = true; this.name = 'WebGPU directo'; this.readback = !!opt.readback; this.st = {}; this.N = 0; this.rkind = -1;
    const mod = code => dev.createShaderModule({ code });
    this.cs = dev.createComputePipeline({ layout: 'auto', compute: { module: mod(CS), entryPoint: 'main' } });
    const add = { color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' }, alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' } };
    const over = { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' } };
    const ds = (write) => ({ format: 'depth24plus', depthWriteEnabled: write, depthCompare: write ? 'less' : 'always' });
    const mPT = mod(PT), mMESH = mod(MESH), mFADE = mod(FADE);
    this.pPT = dev.createRenderPipeline({ layout: 'auto', vertex: { module: mPT, entryPoint: 'vs' }, fragment: { module: mPT, entryPoint: 'fs', targets: [{ format: HDR, blend: add }] }, primitive: { topology: 'triangle-list' }, depthStencil: ds(false) });
    this.pMESH = dev.createRenderPipeline({ layout: 'auto', vertex: { module: mMESH, entryPoint: 'vs' }, fragment: { module: mMESH, entryPoint: 'fs', targets: [{ format: HDR }] }, primitive: { topology: 'triangle-list', cullMode: 'back' }, depthStencil: ds(true) });
    this.pFADE = dev.createRenderPipeline({ layout: 'auto', vertex: { module: mFADE, entryPoint: 'vs' }, fragment: { module: mFADE, entryPoint: 'fs', targets: [{ format: HDR, blend: over }] }, depthStencil: ds(false) });
    const post = (code, fmt) => { const m = mod(code); return dev.createRenderPipeline({ layout: 'auto', vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint: 'fs', targets: [{ format: fmt, blend: fmt === HDR && code === UP ? add : undefined }] } }); };
    this.pDOWN = post(DOWN, HDR); this.pUP = post(UP, HDR); this.pSTREAK = post(STREAK, HDR);
    this.pFINAL = { [this.fmt]: post(FINAL, this.fmt) }; this.postF = post;
    this.smp = dev.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' });
    this.U = new Float32Array(NP); this.ub = dev.createBuffer({ size: NP * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    this.camB = dev.createBuffer({ size: 144, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.fadeB = dev.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.ppBufs = []; this.ppN = 0;
    const tex2 = (w, h, data) => { const t = dev.createTexture({ size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT }); if (data) dev.queue.writeTexture({ texture: t }, data, { bytesPerRow: w * 4 }, [w, h]); return t; };
    this.tex2 = tex2; this.camTex = tex2(2, 2, new Uint8Array(16).fill(255)); this.depTex = tex2(96, 96, new Uint8Array(96 * 96 * 4)); this.depData = new Uint8Array(96 * 96 * 4);
  }
  // un búfer de uniformes por pasada de posprocesado (se reescriben cada fotograma)
  ppBuf(vals) { const dev = this.dev; if (this.ppN >= this.ppBufs.length) this.ppBufs.push(dev.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }));
    const b = this.ppBufs[this.ppN++]; dev.queue.writeBuffer(b, 0, new Float32Array(vals)); return b; }
  build(N, rk) {
    const dev = this.dev; for (const b of [this.pos, this.vel, this.col]) if (b) b.destroy();
    const mk = () => dev.createBuffer({ size: N * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
    this.pos = mk(); this.vel = mk(); this.col = mk(); this.N = N; this.rkind = rk; this.st.N = N; this.st.needInit = true;
    if (rk >= 2) { const sh = shapeData(rk); if (this.shapeB) this.shapeB.destroy(); this.shapeB = dev.createBuffer({ size: sh.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }); dev.queue.writeBuffer(this.shapeB, 0, sh); this.V = sh.length / 8; } else this.V = 4;
    this.bindAll();
  }
  bindAll() {
    const dev = this.dev, B = (p, e) => dev.createBindGroup({ layout: p.getBindGroupLayout(0), entries: e });
    this.bgCS = B(this.cs, [{ binding: 0, resource: { buffer: this.ub } }, { binding: 1, resource: { buffer: this.pos } }, { binding: 2, resource: { buffer: this.vel } }, { binding: 3, resource: { buffer: this.col } },
      { binding: 4, resource: this.camTex.createView() }, { binding: 5, resource: this.depTex.createView() }]);
    const base = [{ binding: 0, resource: { buffer: this.ub } }, { binding: 1, resource: { buffer: this.pos } }, { binding: 2, resource: { buffer: this.vel } }, { binding: 3, resource: { buffer: this.col } }, { binding: 4, resource: { buffer: this.camB } }];
    this.bgPT = this.rkind < 2 ? B(this.pPT, base) : null;
    this.bgMESH = this.rkind >= 2 ? B(this.pMESH, [...base, { binding: 5, resource: { buffer: this.shapeB } }]) : null;
    this.bgFADE = B(this.pFADE, [{ binding: 0, resource: { buffer: this.fadeB } }]);
  }
  targets(W, H) {
    if (this.tw === W && this.th === H) return; this.tw = W; this.th = H; const dev = this.dev;
    for (const t of [this.scene, this.depth, ...(this.mips || []), ...(this.ups || []), ...(this.stk || []), this.outT]) if (t) t.destroy();
    const T = (w, h, f = HDR) => dev.createTexture({ size: [Math.max(1, w), Math.max(1, h)], format: f, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC });
    this.scene = T(W, H); this.depth = dev.createTexture({ size: [W, H], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT });
    this.mips = [1, 2, 3, 4, 5].map(k => T(W >> k, H >> k)); this.ups = [1, 2, 3, 4].map(k => T(W >> k, H >> k));
    this.stk = [T(W >> 1, H >> 3), T(W >> 1, H >> 3)];
    this.outT = this.readback ? T(W, H, 'rgba8unorm') : null; this.sceneFresh = true;
  }
  pass(enc, pipe, target, entries, clear) {
    const bg = this.dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries });
    const p = enc.beginRenderPass({ colorAttachments: [{ view: target.createView ? target.createView() : target, loadOp: clear === false ? 'load' : 'clear', clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: 'store' }] });
    p.setPipeline(pipe); p.setBindGroup(0, bg); p.draw(3); p.end();
  }
  frame(P, W, H, t, dt, ext) {
    const dev = this.dev, U = this.U, cfg = p3Config(P);
    if (cfg.N !== this.N || cfg.rk !== this.rkind) this.build(cfg.N, cfg.rk);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.targets(W, H);
    if (cfg.mode === 9) this.feedCam(ext); else this.st.camOn = 0;
    const camI = p3Params(this.st, P, W, H, t, dt, ext, U, this.V);
    const view = lookAt(camI.pos, camI.target), proj = perspective(camI.fov, W / H, 0.05, 300, true);
    const cb = new Float32Array(36); cb.set(view, 0); cb.set(proj, 16); cb.set([...camI.pos, 1], 32); dev.queue.writeBuffer(this.camB, 0, cb);
    const init = !!this.st.needInit; if (init) { U[IINIT] = 1; this.st.needInit = false; }
    dev.queue.writeBuffer(this.ub, 0, U);
    const enc = dev.createCommandEncoder(); this.ppN = 0;
    { const c = enc.beginComputePass(); c.setPipeline(this.cs); c.setBindGroup(0, this.bgCS); c.dispatchWorkgroups(Math.ceil(this.N / 64)); c.end(); }
    // escena en HDR (sin borrar si hay estela: se oscurece lo anterior con un velo)
    const tr = Math.min(0.985, P.p3Trail ?? 0), trail = tr > 0.01 && !init && !this.sceneFresh, bg = camI.bg;
    if (trail) dev.queue.writeBuffer(this.fadeB, 0, new Float32Array([bg[0], bg[1], bg[2], Math.pow(1 - tr, Math.min(3, dt * 60))]));
    const rp = enc.beginRenderPass({ colorAttachments: [{ view: this.scene.createView(), loadOp: trail ? 'load' : 'clear', clearValue: { r: bg[0], g: bg[1], b: bg[2], a: 1 }, storeOp: 'store' }],
      depthStencilAttachment: { view: this.depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' } });
    if (trail) { rp.setPipeline(this.pFADE); rp.setBindGroup(0, this.bgFADE); rp.draw(3); }
    if (!init) { if (this.rkind < 2) { rp.setPipeline(this.pPT); rp.setBindGroup(0, this.bgPT); rp.draw(6, this.N); } else { rp.setPipeline(this.pMESH); rp.setBindGroup(0, this.bgMESH); rp.draw(this.V, this.N); } }
    rp.end(); this.sceneFresh = false;
    // bloom en cascada (5 niveles) con umbral suave
    const lv = camI.lv, mu = camI.mu, ana = (P.p3wAna ?? 0.8) * (1 + lv[0] * mu * 0.6), hal = P.p3wHal ?? 0.5;
    const PPv = (w, h, sw, sh, z) => [w, h, 1 / sw, 1 / sh, (P.p3Bloom ?? 0.8) * 0.06, 1.0, t, P.p3Exp ?? 1, ana, hal, P.p3wDisp ?? 0.6, P.p3wLeak ?? 0.2, P.p3wGrain ?? 0.25, P.p3wVign ?? 0.6, z, 0];
    const E = (buf, tex) => [{ binding: 0, resource: { buffer: buf } }, { binding: 1, resource: this.smp }, { binding: 2, resource: tex.createView() }];
    let srcT = this.scene, sw = W, sh = H;
    this.mips.forEach((m, k) => { this.pass(enc, this.pDOWN, m, E(this.ppBuf(PPv(W, H, sw, sh, k === 0 ? 1 : 0)), srcT)); srcT = m; sw = m.width; sh = m.height; });
    let up = this.mips[4]; for (let k = 3; k >= 0; k--) { const dst = this.ups[k];
      // cada nivel: el de abajo ampliado + el de su tamaño (dos pasadas: copia del nivel y suma del ampliado)
      this.pass(enc, this.pUP, dst, E(this.ppBuf(PPv(W, H, this.mips[k].width, this.mips[k].height, 0)), this.mips[k]));
      this.pass(enc, this.pUP, dst, E(this.ppBuf(PPv(W, H, up.width, up.height, 0)), up), false); up = dst; }
    // anamórfico: del primer nivel (brillos) a una franja horizontal, tres pasadas cada vez más anchas
    const sk = this.stk; this.pass(enc, this.pSTREAK, sk[0], E(this.ppBuf(PPv(W, H, sk[0].width, sk[0].height, 1)), this.mips[0]));
    [4, 16, 48].forEach((s, k) => this.pass(enc, this.pSTREAK, sk[(k + 1) & 1], E(this.ppBuf(PPv(W, H, sk[0].width, sk[0].height, s)), sk[k & 1])));
    const streak = sk[1];
    // composición final (en la pantalla o en la textura que se lee)
    const outFmt = this.readback ? 'rgba8unorm' : this.fmt; if (!this.pFINAL[outFmt]) this.pFINAL[outFmt] = this.postF(FINAL, outFmt);
    const outV = this.readback ? this.outT.createView() : this.ctx.getCurrentTexture().createView();
    this.pass(enc, this.pFINAL[outFmt], { createView: () => outV }, [...E(this.ppBuf(PPv(W, H, W, H, 0)), this.scene), { binding: 3, resource: this.ups[0].createView() }, { binding: 4, resource: streak.createView() }, { binding: 5, resource: this.ups[2].createView() }]);
    let slot = null; if (this.readback) slot = this.queueRead(enc, W, H);
    dev.queue.submit([enc.finish()]); if (init) U[IINIT] = 0;
    if (slot) this.finishRead(slot, W, H);
    if (this.readback) return this.imgOK && this.img && this.img.width === W && this.img.height === H ? this.img : null;
    return this.canvas;
  }
  // lectura de la imagen (cuando el lienzo WebGPU no se puede copiar a la app): dos búferes que se turnan
  queueRead(enc, W, H) {
    const dev = this.dev, bpr = Math.ceil(W * 4 / 256) * 256, size = bpr * H;
    if (!this.rbB || this.rbSize !== size) { (this.rbB || []).forEach(b => { try { b.buf.destroy(); } catch {} }); this.rbSize = size;
      this.rbB = [0, 1].map(() => ({ buf: dev.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), busy: false })); }
    const slot = this.rbB.find(b => !b.busy); if (!slot) return null;
    enc.copyTextureToBuffer({ texture: this.outT }, { buffer: slot.buf, bytesPerRow: bpr }, [W, H]); slot.busy = true; slot.bpr = bpr; slot.size = size; return slot;
  }
  finishRead(slot, W, H) {
    slot.buf.mapAsync(GPUMapMode.READ).then(() => {
      if (this.rbSize === slot.size) { if (!this.img || this.img.width !== W || this.img.height !== H) this.img = new ImageData(W, H);
        const src = new Uint8Array(slot.buf.getMappedRange()), dst = this.img.data; for (let y = 0; y < H; y++) dst.set(src.subarray(y * slot.bpr, y * slot.bpr + W * 4), y * W * 4); this.imgOK = true; this.imgN = (this.imgN || 0) + 1; }
      slot.buf.unmap(); slot.busy = false; }).catch(() => { slot.busy = false; });
  }
  feedCam(ext) {
    const st = this.st; st.camOn = 0; const el = ext && ext.srcEl; if (!el) return;
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) return;
    if (this.camW !== w || this.camH !== h) { this.camW = w; this.camH = h; this.camTex.destroy(); this.camTex = this.tex2(w, h); this.bindAll(); }
    try { this.dev.queue.copyExternalImageToTexture({ source: el }, { texture: this.camTex }, [w, h]); } catch {}
    const d = ext.depth && ext.depth(); if (d && d.w === 96) { this.depData.set(d.data); this.dev.queue.writeTexture({ texture: this.depTex }, this.depData, { bytesPerRow: 96 * 4 }, [96, 96]); }
    st.camAsp = w / h; st.camOn = 1;
  }
  probe(W, H) { this.canvas.width = W; this.canvas.height = H; const enc = this.dev.createCommandEncoder();
    const p = enc.beginRenderPass({ colorAttachments: [{ view: this.ctx.getCurrentTexture().createView(), loadOp: 'clear', clearValue: { r: 1, g: 0, b: 0, a: 1 }, storeOp: 'store' }] }); p.end();
    this.dev.queue.submit([enc.finish()]); return this.canvas; }
  dispose() { try { this.dev.destroy(); } catch {} }
  get modeNow() { return this.st.modeNow; }
  set modeNow(v) { this.st.modeNow = v; }
}
