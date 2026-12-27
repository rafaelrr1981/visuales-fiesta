// VISUALES 2 · PARTÍCULAS 3D
// Simulación de partículas en la tarjeta gráfica con three.js (WebGPU y compute shaders, con WebGL2 de reserva) y render 3D:
// puntos luminosos, estelas, cubos o esferas iluminados, con bloom, estela de fotogramas y desenfoque de profundidad por
// partícula (las que están fuera del plano de foco se hacen grandes y tenues, como en TouchDesigner).
// Este archivo se empaqueta con esbuild en ../p3d.js (ver ../tools/build-p3d.sh) y la app lo carga solo al usar la familia.
import * as THREE from 'three/webgpu';
import {
  Fn, If, float, uint, vec2, vec3, vec4, uniform, instancedArray, instanceIndex, hash, mix, smoothstep, clamp, max, min, abs, sin, cos,
  sqrt, length, normalize, cross, mx_noise_vec3, pass, positionLocal, normalLocal, texture, uv, atan, pow, fract, floor, step, select,
  cameraViewMatrix, transformNormalToView, rotate, uniformArray, PI, exp,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { afterImage } from 'three/addons/tsl/display/AfterImageNode.js';
import { lensflare } from 'three/addons/tsl/display/LensflareNode.js';
import { gaussianBlur } from 'three/addons/tsl/display/GaussianBlurNode.js';
import { radialBlur } from 'three/addons/tsl/display/radialBlur.js';
import { chromaticAberration } from 'three/addons/tsl/display/ChromaticAberrationNode.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { film } from 'three/addons/tsl/display/FilmNode.js';

// la bolita: 42 vértices compartidos en vez de 240 sueltos (con 64 mil bolas, 15,8 millones de vértices por fotograma pasan a unos 2,7)
const esfera = () => { const g = new THREE.IcosahedronGeometry(0.6, 1); g.deleteAttribute('uv'); return mergeVertices(g); };
export const P3_MODES = ['Flujo', 'Lorenz', 'Aizawa', 'Thomas', 'Halvorsen', 'Galaxia', 'Formas', 'Fuegos', 'Túnel', 'Cuerpo'];
export const P3_RENDERS = ['Puntos', 'Estelas', 'Cubos', 'Esferas'];
export const P3_SHAPES = ['Esfera', 'Toro', 'Cubo', 'Hélice', 'Anillos'];
export const P3_COLORBY = ['Velocidad', 'Vida', 'Altura', 'Azar'];
// espacio de cada modo: los atractores viven en sus propias coordenadas; se centran y escalan al dibujar
const SPACE = [
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 25], s: 0.07, dt: 0.005 }, { c: [0, 0, 0.6], s: 1.2, dt: 0.008 }, { c: [0, 0, 0], s: 0.42, dt: 0.06 },
  { c: [-2.2, -2.2, -2.2], s: 0.16, dt: 0.0045 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
];
const COUNTS = [16, 32, 64, 128, 256, 512, 1024].map(k => k * 1024);
const hex = h => new THREE.Color(h || '#ffffff');

export class P3D {
  static async create(opt = {}) { const p = new P3D(); await p.init(opt); return p; }
  async init(opt) {
    this.canvas = document.createElement('canvas'); this.canvas.width = 640; this.canvas.height = 360;
    const r = this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, alpha: false, powerPreference: 'high-performance', forceWebGL: !!opt.webgl, preserveDrawingBuffer: !!opt.webgl });
    r.setPixelRatio(1); r.setClearColor(0x000000, 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    await r.init();
    this.gpu = !!(r.backend && r.backend.isWebGPUBackend);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.05, 300);
    // luces para los modos 3D (cubos y esferas): ambiente suave, una principal y dos de color de la paleta que giran
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    this.key = new THREE.DirectionalLight(0xffffff, 0.9); this.key.position.set(3, 5, 4); this.scene.add(this.key);
    this.l1 = new THREE.PointLight(0xff00ff, 40, 0, 1.6); this.l2 = new THREE.PointLight(0x00ffff, 40, 0, 1.6); this.scene.add(this.l1, this.l2);
    const U = this.U = {
      t: uniform(0), dt: uniform(1 / 60), mode: uniform(0), speed: uniform(1), turb: uniform(1), nscale: uniform(0.6), life: uniform(6), damp: uniform(0.08),
      grav: uniform(0), spin: uniform(1), shapeA: uniform(0), shapeB: uniform(1), morph: uniform(0), radius: uniform(2), emitR: uniform(1.5),
      bass: uniform(0), mid: uniform(0), high: uniform(0), kickNow: uniform(0), burstPos: uniform(new THREE.Vector3()), burstSeed: uniform(0), burstFrac: uniform(0.12), burst: uniform(1),
      touch: uniform(new THREE.Vector3()), touchOn: uniform(0), touchF: uniform(1), frame: uniform(0, 'uint'), adt: uniform(0.005),
      C: uniform(new THREE.Vector3()), S: uniform(1), size: uniform(0.02), bright: uniform(1), stretch: uniform(0), colorBy: uniform(0),
      focus: uniform(6), dof: uniform(0), aspect: uniform(16 / 9), depthAmt: uniform(1.4), camOn: uniform(0), camAsp: uniform(16 / 9), fade: uniform(1),
    };
    this.pal = uniformArray([hex('#00f0ff'), hex('#2f74ff'), hex('#ff3df0'), hex('#ffffff')]);
    // texturas de la cámara (para «Cuerpo»): la imagen y su profundidad (de la app)
    const c1 = document.createElement('canvas'); c1.width = c1.height = 2; c1.getContext('2d').fillRect(0, 0, 2, 2); this.camTex = new THREE.Texture(c1); this.camTex.colorSpace = THREE.SRGBColorSpace; this.camTex.needsUpdate = true;
    this.depTex = new THREE.DataTexture(new Uint8Array(96 * 96 * 4), 96, 96); this.depTex.needsUpdate = true;   // tamaño fijo: la app manda la profundidad a 96×96
    this.camSrc = null; this.kickPrev = 0; this.lastBurst = 0; this.morphT = 0; this.shapeIdx = 0; this.N = 0; this.rkind = -1; this.modeNow = -1;
    this.fxU = { flare: uniform(0), rad: uniform(0), radC: uniform(new THREE.Vector2(0.5, 0.5)), ca: uniform(0), film: uniform(0) };
    this.buildPost('');
  }
  // acabado propio de three.js (nodos TSL): destellos de lente, rayos (desenfoque radial), aberración cromática y grano de película.
  // Cada efecto solo se monta si está encendido: la cadena se rehace cuando cambia qué efectos hay.
  buildPost(key) {
    if (this.pipe) { try { this.pipe.dispose(); } catch {} }
    this.postKey = key; const F = this.fxU;
    const sp = this.scenePass = pass(this.scene, this.camera), col = sp.getTextureNode('output');
    this.bl = bloom(col, 0.8, 0.4, 0.05);
    this.trail = this.trail || uniform(0);
    let o = col.add(this.bl);
    if (key.includes('f')) o = o.add(gaussianBlur(lensflare(this.bl, { ghostTint: vec3(0.7, 0.85, 1.0), threshold: float(0.55), ghostSamples: float(4), ghostSpacing: float(0.3), ghostAttenuationFactor: float(28) }), null, 2).mul(F.flare.mul(0.45)));
    this.ai = afterImage(o, this.trail); o = this.ai;
    if (key.includes('r')) o = o.add(radialBlur(o, { center: F.radC, weight: float(0.9), decay: float(0.94), count: 32, exposure: F.rad.mul(1.2) }).sub(o).mul(F.rad.min(1)).max(0));
    if (key.includes('c')) o = chromaticAberration(o, F.ca.mul(1.5), vec2(0.5, 0.5), float(1.1));
    if (key.includes('g')) o = film(o, F.film);
    this.pipe = new THREE.RenderPipeline(this.renderer); this.pipe.outputNode = o;
  }
  // ---------- simulación ----------
  build(N, rkind) {
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
    const U = this.U, pos = this.pos = instancedArray(N, 'vec4'), vel = this.vel = instancedArray(N, 'vec4'), col = this.col = instancedArray(N, 'vec4');
    const rnd = k => hash(instanceIndex.add(U.frame.mul(uint(7919))).add(uint(k)));
    const rnd0 = k => hash(instanceIndex.add(uint(k)));   // fijo por partícula
    const unit = (a, b) => { const z = a.mul(2).sub(1), r = sqrt(float(1).sub(z.mul(z))), ph = b.mul(Math.PI * 2); return vec3(r.mul(cos(ph)), z, r.mul(sin(ph))); };
    const camTex = this.camTex, depTex = this.depTex;
    // forma de destino para cada partícula (modo Formas), según su índice
    const shapeOf = (sh, i) => {
      const u = hash(i.add(uint(11))), v = hash(i.add(uint(23))), w = hash(i.add(uint(37)));
      const sph = unit(u, v);
      const a = u.mul(Math.PI * 2), b = v.mul(Math.PI * 2), tor = vec3(cos(a).mul(float(1).add(cos(b).mul(0.38))), sin(b).mul(0.38), sin(a).mul(float(1).add(cos(b).mul(0.38))));
      const q = vec3(u, v, w).mul(2).sub(1), cub = q.div(max(abs(q.x), max(abs(q.y), abs(q.z)))).mul(0.8);
      const s2 = step(0.5, w), ha = u.mul(Math.PI * 6).add(s2.mul(PI)), hel = vec3(cos(ha).mul(0.55), u.mul(2.4).sub(1.2), sin(ha).mul(0.55));
      const k = floor(w.mul(3)), rr = float(0.7).add(k.mul(0.28)), ra = vec3(cos(a).mul(rr), 0, sin(a).mul(rr));
      const tilt = k.mul(1.05), ring = vec3(ra.x, ra.y.mul(cos(tilt)).sub(ra.z.mul(sin(tilt))), ra.y.mul(sin(tilt)).add(ra.z.mul(cos(tilt))));
      return select(sh.lessThan(0.5), sph, select(sh.lessThan(1.5), tor, select(sh.lessThan(2.5), cub, select(sh.lessThan(3.5), hel, ring))));
    };
    // ruido de rotacional (curl) por diferencias finitas: remolinos sin fuentes, el «humo» de TouchDesigner
    const curl = p => { const e = 0.08, n0 = mx_noise_vec3(p), nx = mx_noise_vec3(p.add(vec3(e, 0, 0))), ny = mx_noise_vec3(p.add(vec3(0, e, 0))), nz = mx_noise_vec3(p.add(vec3(0, 0, e)));
      return vec3(ny.z.sub(n0.z).sub(nz.y.sub(n0.y)), nz.x.sub(n0.x).sub(nx.z.sub(n0.z)), nx.y.sub(n0.y).sub(ny.x.sub(n0.x))).div(e); };
    const spawn = (p, v, c, first) => {
      const m = U.mode, age = first ? rnd(5) : float(0);
      c.assign(vec4(rnd(31), rnd(32), rnd(33), 0));
      If(m.lessThan(0.5), () => {   // Flujo: desde una esfera
        p.assign(vec4(unit(rnd(1), rnd(2)).mul(pow(rnd(3), 0.33).mul(U.emitR)), age)); v.assign(vec4(unit(rnd(6), rnd(7)).mul(0.2), rnd0(9)));
      }).ElseIf(m.lessThan(4.5), () => {   // atractores: cerca de su centro, en sus coordenadas
        const sc = float(1).div(U.S); p.assign(vec4(U.C.add(vec3(rnd(1), rnd(2), rnd(3)).sub(0.5).mul(sc.mul(2.2))), age)); v.assign(vec4(0, 0, 0, rnd0(9)));
      }).ElseIf(m.lessThan(5.5), () => {   // Galaxia: disco con brazos y velocidad orbital
        const r = pow(rnd(1), 0.6).mul(3.2).add(0.15), arm = floor(rnd(2).mul(3)).mul((Math.PI * 2 / 3)), a = arm.add(r.mul(1.3)).add(rnd(3).sub(0.5).mul(0.9));
        p.assign(vec4(cos(a).mul(r), rnd(4).sub(0.5).mul(0.12).mul(float(1).div(r.add(0.4))), sin(a).mul(r), age));
        const vo = sqrt(float(1.4).div(r.add(0.1))).mul(U.spin); v.assign(vec4(sin(a).mul(vo).negate(), 0, cos(a).mul(vo), rnd0(9)));
      }).ElseIf(m.lessThan(6.5), () => {   // Formas
        p.assign(vec4(shapeOf(U.shapeA, instanceIndex).mul(U.radius), age)); v.assign(vec4(0, 0, 0, rnd0(9)));
      }).ElseIf(m.lessThan(7.5), () => {   // Fuegos: muertas hasta la próxima explosión
        p.assign(vec4(0, -50, 0, first ? rnd(5).add(1) : float(1.5))); v.assign(vec4(0, 0, 0, rnd0(9)));
      }).ElseIf(m.lessThan(8.5), () => {   // Túnel: cilindro que viene hacia la cámara
        const a = rnd(1).mul(Math.PI * 2), r = mix(1.1, 4.5, pow(rnd(2), 0.7)), z = first ? rnd(3).mul(-48).add(6) : rnd(3).mul(-6).sub(42);
        p.assign(vec4(cos(a).mul(r), sin(a).mul(r), z, 0)); v.assign(vec4(0, 0, 0, rnd0(9)));
      }).Else(() => {   // Cuerpo: un píxel de la cámara, en relieve con su profundidad
        const q = vec2(rnd(1), rnd(2)), d = texture(depTex, q).level(0).r, im = texture(camTex, q).level(0);
        const ok = d.greaterThan(0.06).and(U.camOn.greaterThan(0.5));
        p.assign(vec4(q.x.sub(0.5).mul(U.camAsp).mul(3.2), q.y.sub(0.5).mul(3.2), d.mul(U.depthAmt).sub(U.depthAmt.mul(0.5)), select(ok, age.mul(0.2), float(1.5))));
        v.assign(vec4(unit(rnd(6), rnd(7)).mul(0.05), rnd0(9))); c.assign(vec4(im.rgb, 1));
      });
    };
    this.cInit = Fn(() => { const p = pos.element(instanceIndex), v = vel.element(instanceIndex), c = col.element(instanceIndex); spawn(p, v, c, true); })().compute(N);
    this.cUpd = Fn(() => {
      const p = pos.element(instanceIndex), v = vel.element(instanceIndex), c = col.element(instanceIndex), m = U.mode;
      // cada partícula con su propio reloj (0,35 a 2,2 veces): unas pocas corren y la mayoría pasea
      const h1 = k => hash(instanceIndex.add(uint(k))), own = float(0.35).add(h1(91).mul(h1(92)).mul(1.5)).add(h1(93).mul(0.35)).toVar(), dt = U.dt.mul(U.speed).mul(own).toVar();
      const isAtt = m.greaterThan(0.5).and(m.lessThan(4.5)), ages = m.lessThan(0.5).or(isAtt).or(m.greaterThan(6.5).and(m.lessThan(7.5))).or(m.greaterThan(8.5));
      const lifeK = select(ages, select(isAtt, float(0.35), float(1)), float(0));
      const age = p.w.add(U.dt.div(U.life.mul(float(0.6).add(v.w.mul(0.8)))).mul(lifeK));
      p.w.assign(age);
      If(age.greaterThanEqual(1).and(m.lessThan(0.5).or(isAtt).or(m.greaterThan(8.5))), () => { spawn(p, v, c, false); });
      const P3 = p.xyz.toVar(), V3 = v.xyz.toVar();
      const mus = float(1).add(U.bass.mul(0.5));
      If(m.lessThan(0.5), () => {   // Flujo
        V3.addAssign(curl(P3.mul(U.nscale).add(vec3(0, U.t.mul(0.07), 0))).mul(U.turb.mul(mus).mul(dt).mul(0.9)));
        V3.addAssign(vec3(0, U.grav.mul(dt), 0)); V3.subAssign(P3.mul(dt.mul(0.05)));
        V3.mulAssign(float(1).sub(U.damp.mul(dt).mul(6)).max(0)); P3.addAssign(V3.mul(dt));
      }).ElseIf(m.lessThan(4.5), () => {   // atractores extraños (método del punto medio: estable con pasos grandes)
        const f = Q => { const x = Q.x, y = Q.y, z = Q.z;
          const lor = vec3(y.sub(x).mul(10), x.mul(float(28).sub(z)).sub(y), x.mul(y).sub(z.mul(8 / 3)));
          const aiz = vec3(z.sub(0.7).mul(x).sub(y.mul(3.5)), x.mul(3.5).add(z.sub(0.7).mul(y)), float(0.6).add(z.mul(0.95)).sub(z.mul(z).mul(z).div(3)).sub(x.mul(x).add(y.mul(y)).mul(float(1).add(z.mul(0.25)))).add(z.mul(x).mul(x).mul(x).mul(0.1)));
          const tho = vec3(sin(y).sub(x.mul(0.208186)), sin(z).sub(y.mul(0.208186)), sin(x).sub(z.mul(0.208186)));
          const hal = vec3(x.mul(-1.89).sub(y.mul(4)).sub(z.mul(4)).sub(y.mul(y)), y.mul(-1.89).sub(z.mul(4)).sub(x.mul(4)).sub(z.mul(z)), z.mul(-1.89).sub(x.mul(4)).sub(y.mul(4)).sub(x.mul(x)));
          return select(m.lessThan(1.5), lor, select(m.lessThan(2.5), aiz, select(m.lessThan(3.5), tho, hal))); };
        const h = U.adt.mul(U.speed).mul(U.dt.mul(60).min(2)).mul(own).min(U.adt.mul(3)).toVar();
        const k1 = f(P3), k2 = f(P3.add(k1.mul(h.mul(0.5)))).toVar();
        V3.assign(k2.mul(h).div(U.dt)); P3.addAssign(k2.mul(h));   // velocidad real (por segundo), para el color y las estelas
        P3.addAssign(mx_noise_vec3(P3.mul(3).add(U.t)).mul(U.turb.mul(0.0015).div(U.S)));
        // si una se escapa (o da un valor imposible) vuelve a nacer cerca del atractor
        If(P3.sub(U.C).length().mul(U.S).lessThan(3).not(), () => { spawn(p, v, c, false); P3.assign(p.xyz); V3.assign(v.xyz); });
      }).ElseIf(m.lessThan(5.5), () => {   // Galaxia: gravedad central suave, aplanado y giro
        const r2 = P3.dot(P3).add(0.08);
        V3.addAssign(P3.negate().mul(float(1.4).div(r2.mul(sqrt(r2)))).mul(dt));
        V3.addAssign(vec3(0, P3.y.mul(-2.5), 0).mul(dt));
        V3.addAssign(curl(P3.mul(U.nscale.mul(0.8)).add(U.t.mul(0.05))).mul(U.turb.mul(0.25).mul(mus).mul(dt)));
        V3.mulAssign(float(1).sub(U.damp.mul(dt).mul(0.5))); P3.addAssign(V3.mul(dt));
      }).ElseIf(m.lessThan(6.5), () => {   // Formas: muelle hacia la figura (que cambia sola) y ruido
        const tA = shapeOf(U.shapeA, instanceIndex), tB = shapeOf(U.shapeB, instanceIndex);
        const tgt = mix(tA, tB, U.morph.smoothstep(0, 1)).mul(U.radius.mul(float(1).add(U.bass.mul(0.06))));
        V3.addAssign(tgt.sub(P3).mul(dt.mul(9)));
        V3.addAssign(curl(P3.mul(U.nscale.mul(1.6)).add(U.t.mul(0.2))).mul(U.turb.mul(mus).mul(dt).mul(0.6)));
        V3.mulAssign(float(1).sub(U.damp.add(0.15).mul(dt).mul(10)).max(0)); P3.addAssign(V3.mul(dt));
      }).ElseIf(m.lessThan(7.5), () => {   // Fuegos: con cada golpe, una parte nace en la explosión
        If(U.kickNow.greaterThan(0.5).and(hash(instanceIndex.add(uint(17)).add(U.frame)).lessThan(U.burstFrac)), () => {
          P3.assign(U.burstPos); V3.assign(unit(rnd(41), rnd(42)).mul(float(1.3).add(rnd(43).mul(1.6))).mul(U.burst)); p.w.assign(0);
          c.assign(vec4(fract(U.burstSeed.mul(0.618)), rnd(44), 0, 0));
        });
        V3.addAssign(vec3(0, U.grav.sub(0.9).mul(dt), 0)); V3.mulAssign(float(1).sub(U.damp.add(0.5).mul(dt)));
        P3.addAssign(V3.mul(dt));
      }).ElseIf(m.lessThan(8.5), () => {   // Túnel: hacia la cámara, girando; al pasarla vuelve al fondo
        const sp = dt.mul(14).mul(mus), ang = U.spin.mul(dt).mul(0.25), ca = cos(ang), sa = sin(ang);
        P3.assign(vec3(P3.x.mul(ca).sub(P3.y.mul(sa)), P3.x.mul(sa).add(P3.y.mul(ca)), P3.z.add(sp)));
        V3.assign(vec3(0, 0, sp.div(dt.max(0.0001)))); P3.addAssign(curl(P3.mul(U.nscale.mul(0.3))).mul(U.turb.mul(dt).mul(0.3)));
        If(P3.z.greaterThan(7), () => { P3.z.subAssign(48); });
      }).Else(() => {   // Cuerpo: se deshace en humo
        V3.addAssign(curl(P3.mul(U.nscale.mul(1.5)).add(U.t.mul(0.15))).mul(U.turb.mul(mus).mul(dt).mul(0.5)));
        V3.addAssign(vec3(0, U.grav.mul(dt).mul(0.5), 0)); V3.mulAssign(float(1).sub(U.damp.mul(dt).mul(4)).max(0)); P3.addAssign(V3.mul(dt));
      });
      // el dedo: atrae (o repele) en 3D; el golpe empuja hacia fuera
      If(U.touchOn.greaterThan(0.5), () => { const d = U.touch.sub(P3), r2 = d.dot(d).add(0.05).div(U.S.mul(U.S)).max(0.05);
        V3.addAssign(normalize(d).mul(U.touchF.mul(dt).mul(3).div(r2).div(U.S))); If(m.lessThan(0.5).or(m.greaterThan(4.5)), () => { P3.addAssign(normalize(d).mul(U.touchF.mul(dt).mul(0.6).div(r2))); }); });
      If(U.kickNow.greaterThan(0.5).and(m.lessThan(0.5).or(m.greaterThan(5.5).and(m.lessThan(6.5))).or(m.greaterThan(8.5))), () => {
        V3.addAssign(normalize(P3.add(vec3(0.0001))).mul(U.burst.mul(rnd(45).mul(1.5).add(0.5)))); });
      p.xyz.assign(P3); v.xyz.assign(V3);
    })().compute(N);
    // ---------- dibujo ----------
    const wpos = pos.toAttribute().xyz.sub(U.C).mul(U.S), velA = vel.toAttribute(), ageA = pos.toAttribute().w, cA = col.toAttribute();
    const speed = velA.xyz.length().mul(U.S), pr = hash(instanceIndex.add(uint(77)));
    const ramp = t => { const x = clamp(t, 0, 1).mul(3), i = floor(x), f = fract(x);
      const a = select(i.lessThan(0.5), this.pal.element(0), select(i.lessThan(1.5), this.pal.element(1), select(i.lessThan(2.5), this.pal.element(2), this.pal.element(3))));
      const b = select(i.lessThan(0.5), this.pal.element(1), select(i.lessThan(1.5), this.pal.element(2), this.pal.element(3)));
      return mix(a, b, f.smoothstep(0, 1)); };
    const m = U.mode, isFire = m.greaterThan(6.5).and(m.lessThan(7.5)), isCam = m.greaterThan(8.5);
    const cby = U.colorBy, tcol = select(cby.lessThan(0.5), speed.div(2.5), select(cby.lessThan(1.5), ageA, select(cby.lessThan(2.5), wpos.y.mul(0.25).add(0.5), pr)));
    const hb = hash(instanceIndex.add(uint(78))), fw = wpos.length().sub(fract(U.t.mul(0.11).add(hb.mul(0.07))).mul(3.4)), lzP = float(0.5).add(hb.mul(hb).mul(hb).mul(hb).mul(2)).add(exp(fw.mul(fw).mul(-26)).mul(1.1));   // pocas encendidas; un frente de luz sale del centro
    const base = lzP.mul(select(isCam, cA.rgb.mul(1.4), select(isFire, ramp(fract(cA.x.add(cA.y.mul(0.25)))), ramp(tcol))));
    const fades = m.lessThan(4.5).or(m.greaterThan(6.5).and(m.lessThan(7.5))).or(m.greaterThan(8.5));
    const lifeFade = select(fades, smoothstep(0, 0.08, ageA).mul(float(1).sub(smoothstep(0.65, 1, ageA))).mul(step(ageA, 0.999)), float(1));
    // desenfoque de profundidad por partícula: fuera del foco, más grandes y más tenues
    const vz = cameraViewMatrix.mul(vec4(wpos, 1)).z.negate(), coc = abs(vz.sub(U.focus)).mul(U.dof).mul(0.35);
    const bok = float(1).add(coc), sz = U.size.mul(float(0.42).add(pr.mul(0.3)).add(pr.pow(6).mul(1.5))).mul(float(1).add(U.high.mul(0.15))).mul(lifeFade.max(0.0001).pow(0.3));
    const N3 = this.N = N;
    let mat, geo;
    if (rkind < 2) {
      mat = new THREE.SpriteNodeMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
      mat.positionNode = wpos;
      // dirección de la estela en pantalla (también cuando van hacia la cámara, como en el túnel)
      const vp4 = cameraViewMatrix.mul(vec4(wpos, 1)), v3 = cameraViewMatrix.mul(vec4(velA.xyz, 0)).xyz, vv = vec2(vp4.x.mul(v3.z).sub(v3.x.mul(vp4.z)), vp4.y.mul(v3.z).sub(v3.y.mul(vp4.z))), st = rkind === 1 ? float(1).add(velA.xyz.length().mul(U.S).mul(U.stretch).mul(0.6)) : float(1);
      if (rkind === 1) mat.rotationNode = atan(vv.y, vv.x);
      mat.scaleNode = vec2(sz.mul(bok).mul(st), sz.mul(bok));
      const d = uv().sub(0.5).length().mul(2), soft = float(1).sub(d).clamp(0, 1).pow(rkind === 1 ? 1.2 : 1.8);
      mat.colorNode = vec4(base.mul(U.bright).mul(soft).mul(lifeFade).div(bok.mul(bok)).mul(U.fade), 1);
      geo = new THREE.PlaneGeometry(1, 1);
    } else {
      mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.32, metalness: 0.55 });
      const eul = vec3(pr.mul(6.28).add(U.t.mul(pr.sub(0.5))), hash(instanceIndex.add(uint(78))).mul(6.28).add(U.t.mul(0.7)), 0);
      const s = sz.mul(rkind === 2 ? 1.3 : 1.1).mul(lifeFade);
      mat.positionNode = rotate(positionLocal, eul).mul(s).add(wpos);
      mat.normalNode = transformNormalToView(rotate(normalLocal, eul));
      mat.colorNode = base.mul(0.8); mat.emissiveNode = base.mul(U.bright.mul(0.18)).mul(U.fade);
      geo = rkind === 2 ? new THREE.BoxGeometry(1, 1, 1) : esfera();
    }
    const mesh = this.mesh = new THREE.InstancedMesh(geo, mat, N3); mesh.frustumCulled = false; this.scene.add(mesh);
    this.renderer.compute(this.cInit); this.rkind = rkind;
  }
  // ---------- un fotograma ----------
  frame(P, W, H, t, dt, ext) {
    const U = this.U, r = this.renderer;
    const N = COUNTS[Math.max(0, Math.min(COUNTS.length - 1, Math.round(P.p3Count ?? 4)))], rk = Math.round(P.p3Render || 0);
    const NN = rk >= 2 ? Math.min(N, 65536) : N;   // cubos y esferas: hasta 64K (cada uno es una figura entera)
    if (NN !== this.N || rk !== this.rkind) this.build(NN, rk);
    if (this.canvas.width !== W || this.canvas.height !== H) { r.setSize(W, H, false); }
    const mode = Math.round(P.p3Mode || 0), S = SPACE[mode] || SPACE[0];
    U.mode.value = mode; U.C.value.set(...S.c); U.S.value = S.s; U.adt.value = S.dt;
    if (mode !== this.modeNow) { this.modeNow = mode; r.compute(this.cInit); }
    const lv = P.lv || [0, 0, 0, 0], mu = P.p3Music ?? 1;
    U.t.value = t; U.dt.value = Math.min(1 / 20, Math.max(1 / 240, dt)); U.frame.value = (U.frame.value + 1) >>> 0;
    U.speed.value = P.p3Speed ?? 1; U.turb.value = P.p3Turb ?? 1; U.nscale.value = P.p3NScale ?? 0.6; U.life.value = P.p3Life ?? 6; U.damp.value = P.p3Damp ?? 0.08;
    U.grav.value = P.p3Grav ?? 0; U.spin.value = P.p3Spin ?? 1; U.radius.value = P.p3Radius ?? 2; U.emitR.value = P.p3Emit ?? 1.5;
    U.bass.value = lv[0] * mu; U.mid.value = lv[1] * mu; U.high.value = lv[2] * mu;
    U.size.value = (P.p3Size ?? 1) * 0.02; U.bright.value = (P.p3Bright ?? 1) * (this.rkind >= 2 ? 1 : Math.min(1.6, Math.max(0.22, Math.sqrt(32768 / Math.max(1, this.N))))); U.stretch.value = P.p3Stretch ?? 2; U.colorBy.value = Math.round(P.p3ColorBy || 0);
    U.dof.value = P.p3Dof ?? 0; U.focus.value = P.p3Focus ?? 6; U.fade.value = P.master ?? 1;
    // golpe: explosión en Fuegos e impulso en los demás
    const kick = lv[3] || 0, edge = kick > 0.5 && this.kickPrev <= 0.5; this.kickPrev = kick;
    const auto = mode === 7 && t - this.lastBurst > 1.4;
    U.kickNow.value = (edge && (P.p3Kick ?? 1) > 0) || auto ? 1 : 0; U.burst.value = (P.p3Kick ?? 1) * (mode === 7 ? 1.6 : 0.6);
    if (U.kickNow.value) { this.lastBurst = t; U.burstSeed.value = (U.burstSeed.value + 1) % 997; U.burstPos.value.set((Math.random() - 0.5) * 3.2, Math.random() * 1.4 - 0.1, (Math.random() - 0.5) * 2); }
    // Formas: cambia de figura con el golpe o cada cierto tiempo
    if (mode === 6) { const per = P.p3MorphT ?? 8; this.morphT += dt / Math.max(0.5, per);
      if ((edge && P.p3MorphKick) || this.morphT >= 1.6) { this.morphT = 0; U.shapeA.value = U.shapeB.value; this.shapeIdx = (this.shapeIdx + 1 + Math.floor(Math.random() * 3)) % 5; U.shapeB.value = P.p3Auto ? this.shapeIdx : Math.round(P.p3Shape || 0); }
      if (!P.p3Auto) { U.shapeA.value = U.shapeB.value = Math.round(P.p3Shape || 0); this.morphT = 0; }
      U.morph.value = Math.min(1, this.morphT); }
    // paleta (4 colores de la app)
    const pal = P.palette || ['#00f0ff', '#2f74ff', '#ff3df0', '#ffffff'];
    const top = new THREE.Color(pal[3 % pal.length]).lerp(new THREE.Color('#ffffff'), 0.35), rp = [pal[1 % pal.length], pal[2 % pal.length], pal[3 % pal.length], '#' + top.getHexString()]; for (let i = 0; i < 4; i++) this.pal.array[i].set(rp[i]);
    this.l1.color.set(pal[1 % pal.length]); this.l2.color.set(pal[2 % pal.length]);
    this.l1.position.set(Math.cos(t * 0.7) * 4, 2, Math.sin(t * 0.7) * 4); this.l2.position.set(Math.cos(t * 0.5 + 3) * 4, -1.5, Math.sin(t * 0.5 + 3) * 4);
    this.l1.intensity = this.l2.intensity = 14 * (1 + lv[0] * mu * 0.35);
    // cámara: órbita automática + gesto; en el túnel, mirando hacia dentro
    const cam = this.camera; cam.aspect = W / H; cam.fov = P.p3Fov ?? 45; cam.updateProjectionMatrix();
    this.yaw = (this.yaw || 0) + dt * (P.p3Orbit ?? 0.15); const dist = P.p3Dist ?? 7, el = (P.p3Elev ?? 0.15);
    if (mode === 8) { cam.position.set(Math.sin(t * 0.3) * 0.3, Math.cos(t * 0.23) * 0.3, 8); cam.lookAt(0, 0, -20); }
    else { const yw = this.yaw + (P.p3Yaw || 0) * Math.PI / 180; cam.position.set(Math.sin(yw) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(yw) * Math.cos(el) * dist); cam.lookAt(0, mode === 7 ? 0.6 : 0, 0); }
    cam.updateMatrixWorld();
    // dedo: punto del plano que pasa por el centro de la escena, mirando a la cámara, pasado a las coordenadas del modo
    const T = ext && ext.touch;
    if (T && T.on) { const ndc = new THREE.Vector3(T.x * 2 - 1, 1 - T.y * 2, 0.5).unproject(cam), dir = ndc.sub(cam.position).normalize();
      const n = new THREE.Vector3(); cam.getWorldDirection(n); const k = -cam.position.dot(n) / Math.max(1e-4, dir.dot(n)); const w = cam.position.clone().add(dir.multiplyScalar(k));
      U.touch.value.copy(w.divideScalar(S.s).add(new THREE.Vector3(...S.c))); U.touchOn.value = 1; U.touchF.value = P.p3Touch ?? 1; } else U.touchOn.value = 0;
    // cámara de la app (modo Cuerpo)
    if (mode === 9) this.feedCam(ext); else U.camOn.value = 0;
    // posprocesado
    this.bl.strength.value = P.p3Bloom ?? 0.8; this.bl.radius.value = P.p3BloomR ?? 0.4; this.bl.threshold.value = 0.18;
    this.trail.value = Math.min(0.985, P.p3Trail ?? 0); r.toneMappingExposure = P.p3Exp ?? 1;
    const F = this.fxU, fl = P.p3tFlare ?? 0, rd = P.p3tRadial ?? 0, ca = P.p3tCA ?? 0, fm = P.p3tFilm ?? 0;
    const key = (fl > 0.01 ? 'f' : '') + (rd > 0.01 ? 'r' : '') + (ca > 0.01 ? 'c' : '') + (fm > 0.01 ? 'g' : '');
    if (key !== this.postKey) this.buildPost(key);
    F.flare.value = fl; F.rad.value = rd * (1 + lv[0] * mu * 0.2); F.ca.value = ca * (1 + lv[3] * mu * 0.8); F.film.value = fm;
    const bg = P.p3Bg || '#000000'; r.setClearColor(bg, 1);
    r.compute(this.cUpd); this.pipe.render();
    return this.canvas;
  }
  feedCam(ext) {
    const U = this.U, el = ext && ext.srcEl; U.camOn.value = 0; if (!el) return;
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) return;
    // una textura nueva (con su tamaño) cada vez que cambia la imagen de entrada: las texturas no cambian de tamaño en WebGL2
    if (this.camSrc !== el || this.camW !== w || this.camH !== h) { this.camSrc = el; this.camW = w; this.camH = h; this.camTex.dispose();
      this.camTex = el.tagName === 'VIDEO' ? new THREE.VideoTexture(el) : new THREE.Texture(el); this.camTex.colorSpace = THREE.SRGBColorSpace; this.camTex.needsUpdate = true;
      this.build(this.N, this.rkind); }
    else if (el.tagName !== 'VIDEO') this.camTex.needsUpdate = !!el.live;   // lienzo vivo (Long Movie): se sube en cada fotograma
    const d = ext.depth && ext.depth(); if (d && d.w === 96) { this.depTex.image.data.set(d.data); this.depTex.needsUpdate = true; }
    U.camAsp.value = w / h; U.camOn.value = 1;
  }
  // pinta un fotograma de un color (para comprobar que la app puede copiar este lienzo)
  probe(W, H) { const r = this.renderer; r.setSize(W, H, false); r.setClearColor(0xff0000, 1); r.clear(); return this.canvas; }
  dispose() { try { this.renderer.dispose(); } catch {} }
}
