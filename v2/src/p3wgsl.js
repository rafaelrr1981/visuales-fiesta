// VISUALES 2 · PARTÍCULAS 3D EN WGSL (compartido por los motores WebGPU: Babylon.js y PlayCanvas)
// La misma simulación y el mismo aspecto que p3d.src.js (three.js), escritos una vez en WGSL. Cada motor pone delante sus
// declaraciones de recursos (U, pos, vel, col, camTex, depTex) con su propia sintaxis.
export const PARAMS = /* wgsl */`struct Params { C: vec4f, touch: vec4f, bpos: vec4f, pal0: vec4f, pal1: vec4f, pal2: vec4f, pal3: vec4f,
  a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f, g: vec4f, h: vec4f, i: vec4f, l1p: vec4f, l2p: vec4f, l1c: vec4f, l2c: vec4f, };`;
// a: t dt mode speed · b: turb nscale life damp · c: grav spin shapeA shapeB · d: morph radius emitR bass · e: rkind high kickNow burstFrac
// f: burst touchF frame adt · g: size bright stretch colorBy · h: focus dof depthAmt camOn · i: camAsp fade N init
export const NP = 80, IINIT = 63;   // i.w: «nacen todas»
export const COMMON = /* wgsl */`
fn hashu(x: u32) -> f32 { let s = x * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967295.0; }
const PI2: f32 = 6.2831853;
fn ramp(t: f32) -> vec3f { let x = clamp(t, 0.0, 1.0) * 3.0; let i = floor(x); let f = smoothstep(0.0, 1.0, fract(x));
  var a = U.pal0.xyz; var b = U.pal1.xyz; if (i >= 0.5) { a = U.pal1.xyz; b = U.pal2.xyz; } if (i >= 1.5) { a = U.pal2.xyz; b = U.pal3.xyz; } if (i >= 2.5) { a = U.pal3.xyz; b = U.pal3.xyz; }
  return mix(a, b, f); }
`;
// simulación (compute shader): un hilo por partícula
export const SIM = /* wgsl */`
fn rnd(ii: u32, k: u32) -> f32 { return hashu(ii + u32(U.f.z) * 7919u + k); }
fn rnd0(ii: u32, k: u32) -> f32 { return hashu(ii + k); }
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
fn shapeOf(ii: u32, sh: f32) -> vec3f {
  let u = hashu(ii + 11u); let v = hashu(ii + 23u); let w = hashu(ii + 37u);
  if (sh < 0.5) { return unitv(u, v); }
  let a = u * PI2; let b = v * PI2;
  if (sh < 1.5) { return vec3f(cos(a) * (1.0 + cos(b) * 0.38), sin(b) * 0.38, sin(a) * (1.0 + cos(b) * 0.38)); }
  if (sh < 2.5) { let q = vec3f(u, v, w) * 2.0 - 1.0; return q / max(abs(q.x), max(abs(q.y), abs(q.z))) * 0.8; }
  if (sh < 3.5) { let ha = u * 18.849556 + step(0.5, w) * 3.1415927; return vec3f(cos(ha) * 0.55, u * 2.4 - 1.2, sin(ha) * 0.55); }
  let k = floor(w * 3.0); let rr = 0.7 + k * 0.28; let ra = vec3f(cos(a) * rr, 0.0, sin(a) * rr); let tl = k * 1.05;
  return vec3f(ra.x, ra.y * cos(tl) - ra.z * sin(tl), ra.y * sin(tl) + ra.z * cos(tl)); }
fn spawn(ii: u32, first: bool) {
  let m = U.a.z; var age = 0.0; if (first) { age = rnd(ii, 5u); }
  col[ii] = vec4f(rnd(ii, 31u), rnd(ii, 32u), rnd(ii, 33u), 0.0);
  if (m < 0.5) { pos[ii] = vec4f(unitv(rnd(ii, 1u), rnd(ii, 2u)) * pow(rnd(ii, 3u), 0.33) * U.d.z, age); vel[ii] = vec4f(unitv(rnd(ii, 6u), rnd(ii, 7u)) * 0.2, rnd0(ii, 9u)); }
  else if (m < 4.5) { let sc = 1.0 / U.C.w; pos[ii] = vec4f(U.C.xyz + (vec3f(rnd(ii, 1u), rnd(ii, 2u), rnd(ii, 3u)) - 0.5) * sc * 2.2, age); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else if (m < 5.5) { let r = pow(rnd(ii, 1u), 0.6) * 3.2 + 0.15; let arm = floor(rnd(ii, 2u) * 3.0) * (PI2 / 3.0); let a = arm + r * 1.3 + (rnd(ii, 3u) - 0.5) * 0.9;
    pos[ii] = vec4f(cos(a) * r, (rnd(ii, 4u) - 0.5) * 0.12 / (r + 0.4), sin(a) * r, age); let vo = sqrt(1.4 / (r + 0.1)) * U.c.y; vel[ii] = vec4f(-sin(a) * vo, 0.0, cos(a) * vo, rnd0(ii, 9u)); }
  else if (m < 6.5) { pos[ii] = vec4f(shapeOf(ii, U.c.z) * U.d.y, age); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else if (m < 7.5) { var a2 = 1.5; if (first) { a2 = rnd(ii, 5u) + 1.0; } pos[ii] = vec4f(0.0, -50.0, 0.0, a2); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else if (m < 8.5) { let a = rnd(ii, 1u) * PI2; let r = mix(1.1, 4.5, pow(rnd(ii, 2u), 0.7)); var z = rnd(ii, 3u) * -6.0 - 42.0; if (first) { z = rnd(ii, 3u) * -48.0 + 6.0; }
    pos[ii] = vec4f(cos(a) * r, sin(a) * r, z, 0.0); vel[ii] = vec4f(0, 0, 0, rnd0(ii, 9u)); }
  else { let q = vec2f(rnd(ii, 1u), rnd(ii, 2u)); let dd = vec2f(textureDimensions(depTex)); let cd = vec2f(textureDimensions(camTex));
    let d = textureLoad(depTex, vec2i(min(q * dd, dd - 1.0)), 0).r; let im = textureLoad(camTex, vec2i(min(vec2f(q.x, 1.0 - q.y) * cd, cd - 1.0)), 0);
    let ok = d > 0.06 && U.h.w > 0.5; var a3 = 1.5; if (ok) { a3 = age * 0.2; }
    pos[ii] = vec4f((q.x - 0.5) * U.i.x * 3.2, (q.y - 0.5) * 3.2, d * U.h.z - U.h.z * 0.5, a3); vel[ii] = vec4f(unitv(rnd(ii, 6u), rnd(ii, 7u)) * 0.05, rnd0(ii, 9u)); col[ii] = vec4f(im.rgb, 1.0); }
}
fn lor(Q: vec3f, m: f32) -> vec3f { let x = Q.x; let y = Q.y; let z = Q.z;
  if (m < 1.5) { return vec3f((y - x) * 10.0, x * (28.0 - z) - y, x * y - z * (8.0 / 3.0)); }
  if (m < 2.5) { return vec3f((z - 0.7) * x - y * 3.5, x * 3.5 + (z - 0.7) * y, 0.6 + z * 0.95 - z * z * z / 3.0 - (x * x + y * y) * (1.0 + z * 0.25) + z * x * x * x * 0.1); }
  if (m < 3.5) { return vec3f(sin(y) - x * 0.208186, sin(z) - y * 0.208186, sin(x) - z * 0.208186); }
  return vec3f(-1.89 * x - 4.0 * y - 4.0 * z - y * y, -1.89 * y - 4.0 * z - 4.0 * x - z * z, -1.89 * z - 4.0 * x - 4.0 * y - x * x); }
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let ii = gid.x; if (ii >= u32(U.i.z)) { return; }
  if (U.i.w > 0.5) { spawn(ii, true); return; }
  // cada partícula con su propio reloj (0,35 a 2,2 veces): unas pocas corren y la mayoría pasea
  let own = 0.35 + 1.5 * hashu(ii + 91u) * hashu(ii + 92u) + 0.35 * hashu(ii + 93u);
  let m = U.a.z; let dt = U.a.y * U.a.w * own;
  let isAtt = m > 0.5 && m < 4.5; let ages = m < 0.5 || isAtt || (m > 6.5 && m < 7.5) || m > 8.5;
  var lifeK = 0.0; if (ages) { lifeK = 1.0; if (isAtt) { lifeK = 0.35; } }
  var p = pos[ii]; var v = vel[ii];
  let age = p.w + U.a.y / (U.b.z * (0.6 + v.w * 0.8)) * lifeK; p.w = age; pos[ii].w = age;
  if (age >= 1.0 && (m < 0.5 || isAtt || m > 8.5)) { spawn(ii, false); p = pos[ii]; v = vel[ii]; }
  var P3 = p.xyz; var V3 = v.xyz; let mus = 1.0 + U.d.w * 0.5;
  if (m < 0.5) {
    V3 += curl(P3 * U.b.y + vec3f(0.0, U.a.x * 0.07, 0.0)) * U.b.x * mus * dt * 0.9; V3.y += U.c.x * dt; V3 -= P3 * dt * 0.05;
    V3 *= max(0.0, 1.0 - U.b.w * dt * 6.0); P3 += V3 * dt;
  } else if (m < 4.5) {
    let h = min(U.f.w * U.a.w * min(U.a.y * 60.0, 2.0) * own, U.f.w * 3.0);
    let k1 = lor(P3, m); let k2 = lor(P3 + k1 * h * 0.5, m);
    V3 = k2 * h / U.a.y; P3 += k2 * h; P3 += nz3(P3 * 3.0 + U.a.x) * U.b.x * 0.0015 / U.C.w;
    if (!(length(P3 - U.C.xyz) * U.C.w < 3.0)) { spawn(ii, false); P3 = pos[ii].xyz; V3 = vel[ii].xyz; }
  } else if (m < 5.5) {
    let r2 = dot(P3, P3) + 0.08; V3 += -P3 * (1.4 / (r2 * sqrt(r2))) * dt; V3.y += -P3.y * 2.5 * dt;
    V3 += curl(P3 * U.b.y * 0.8 + U.a.x * 0.05) * U.b.x * 0.25 * mus * dt; V3 *= 1.0 - U.b.w * dt * 0.5; P3 += V3 * dt;
  } else if (m < 6.5) {
    let tgt = mix(shapeOf(ii, U.c.z), shapeOf(ii, U.c.w), smoothstep(0.0, 1.0, U.d.x)) * U.d.y * (1.0 + U.d.w * 0.06);
    V3 += (tgt - P3) * dt * 9.0; V3 += curl(P3 * U.b.y * 1.6 + U.a.x * 0.2) * U.b.x * mus * dt * 0.6;
    V3 *= max(0.0, 1.0 - (U.b.w + 0.15) * dt * 10.0); P3 += V3 * dt;
  } else if (m < 7.5) {
    if (U.e.z > 0.5 && hashu(ii + 17u + u32(U.f.z)) < U.e.w) {
      P3 = U.bpos.xyz; V3 = unitv(rnd(ii, 41u), rnd(ii, 42u)) * (1.3 + rnd(ii, 43u) * 1.6) * U.f.x; pos[ii].w = 0.0; col[ii] = vec4f(fract(U.bpos.w * 0.618), rnd(ii, 44u), 0.0, 0.0); }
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
  if (U.e.z > 0.5 && (m < 0.5 || (m > 5.5 && m < 6.5) || m > 8.5)) { V3 += normalize(P3 + vec3f(0.0001)) * U.f.x * (rnd(ii, 45u) * 1.5 + 0.5); }
  pos[ii] = vec4f(P3, pos[ii].w); vel[ii] = vec4f(V3, vel[ii].w);
}`;
// dibujo: color, desenfoque de profundidad y fundido de vida (igual que en three.js)
export const LOOK = /* wgsl */`
fn look(ii: u32, wpos: vec3f, vz: f32) -> vec4f {   // rgb = color, a = tamaño
  let p = pos[ii]; let v = vel[ii]; let c = col[ii]; let ageA = p.w; let m = U.a.z;
  let speed = length(v.xyz) * U.C.w; let pr = hashu(ii + 77u); let cby = U.g.w;
  var tc = pr; if (cby < 0.5) { tc = speed / 2.5; } else if (cby < 1.5) { tc = ageA; } else if (cby < 2.5) { tc = wpos.y * 0.25 + 0.5; }
  var base = ramp(tc); if (m > 6.5 && m < 7.5) { base = ramp(fract(c.x + c.y * 0.25)); } if (m > 8.5) { base = c.rgb * 1.4; }
  let fades = m < 4.5 || (m > 6.5 && m < 7.5) || m > 8.5;
  var lf = 1.0; if (fades) { lf = smoothstep(0.0, 0.08, ageA) * (1.0 - smoothstep(0.65, 1.0, ageA)) * step(ageA, 0.999); }
  let coc = abs(vz - U.h.x) * U.h.y * 0.35; let bok = 1.0 + coc;
  // pocas grandes y pocas encendidas; un frente de luz sale del centro y las va encendiendo al pasar
  let hb = hashu(ii + 78u); let fw = length(wpos) - fract(U.a.x * 0.11 + hb * 0.07) * 3.4; base *= 0.5 + 2.0 * hb * hb * hb * hb + 1.1 * exp(-fw * fw * 26.0);
  let pr2 = pr * pr; let sz = U.g.x * (0.42 + 0.3 * pr + 1.5 * pr2 * pr2 * pr2) * (1.0 + U.e.y * 0.15) * pow(max(lf, 0.0001), 0.3);
  return vec4f(base * lf / (bok * bok), sz * bok); }
`;

// ---------- lado JS común a los motores nuevos (WebGPU directo, OGL): tamaños, espacios de cada modo y parámetros por fotograma
export const COUNTS = [16, 32, 64, 128, 256, 512, 1024].map(k => k * 1024);
export const SPACE = [
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 25], s: 0.07, dt: 0.005 }, { c: [0, 0, 0.6], s: 1.2, dt: 0.008 }, { c: [0, 0, 0], s: 0.42, dt: 0.06 },
  { c: [-2.2, -2.2, -2.2], s: 0.16, dt: 0.0045 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
  { c: [0, 0, 0], s: 1, dt: 1 }, { c: [0, 0, 0], s: 1, dt: 1 },
];
export const hexRGB = h => { const s = String(h || '#ffffff').replace('#', ''), n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const srgb2lin = c => c.map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
// cuántas partículas y de qué tipo pide el preset
export function p3Config(P) {
  const N = COUNTS[Math.max(0, Math.min(COUNTS.length - 1, Math.round(P.p3Count ?? 4)))], rk = Math.round(P.p3Render || 0);
  return { N: rk >= 2 ? Math.min(N, 65536) : N, rk, mode: Math.round(P.p3Mode || 0) };
}
// estado del fotograma (golpe, figuras, cámara, dedo) y búfer de parámetros en el orden de Params. st guarda lo que dura
// entre fotogramas; devuelve la cámara (posición, objetivo, fov en grados)
export function p3Params(st, P, W, H, t, dt, ext, U, V) {
  const { rk, mode } = p3Config(P), S = SPACE[mode] || SPACE[0];
  if (mode !== st.modeNow) { st.modeNow = mode; st.needInit = true; }
  const lv = P.lv || [0, 0, 0, 0], mu = P.p3Music ?? 1; st.frameN = ((st.frameN || 0) + 1) >>> 0;
  const kick = lv[3] || 0, edge = kick > 0.5 && (st.kickPrev || 0) <= 0.5; st.kickPrev = kick;
  const auto = mode === 7 && t - (st.lastBurst || 0) > 1.4, kickNow = (edge && (P.p3Kick ?? 1) > 0) || auto ? 1 : 0;
  if (kickNow) { st.lastBurst = t; st.bseed = ((st.bseed || 0) + 1) % 997; st.bpos = [(Math.random() - 0.5) * 3.2, Math.random() * 1.4 - 0.1, (Math.random() - 0.5) * 2]; }
  st.sA ??= 0; st.sB ??= 1; st.morphT ??= 0; st.shapeIdx ??= 0;
  if (mode === 6) { const per = P.p3MorphT ?? 8; st.morphT += dt / Math.max(0.5, per);
    if ((edge && P.p3MorphKick) || st.morphT >= 1.6) { st.morphT = 0; st.sA = st.sB; st.shapeIdx = (st.shapeIdx + 1 + Math.floor(Math.random() * 3)) % 5; st.sB = P.p3Auto ? st.shapeIdx : Math.round(P.p3Shape || 0); }
    if (!P.p3Auto) { st.sA = st.sB = Math.round(P.p3Shape || 0); st.morphT = 0; } }
  st.yaw = (st.yaw || 0) + dt * (P.p3Orbit ?? 0.15); const dist = P.p3Dist ?? 7, el = P.p3Elev ?? 0.15;
  let cp, tg; if (mode === 8) { cp = [Math.sin(t * 0.3) * 0.3, Math.cos(t * 0.23) * 0.3, 8]; tg = [0, 0, -20]; }
  else { const yw = st.yaw + (P.p3Yaw || 0) * Math.PI / 180; cp = [Math.sin(yw) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(yw) * Math.cos(el) * dist]; tg = [0, mode === 7 ? 0.6 : 0, 0]; }
  const fov = P.p3Fov ?? 45;
  // dedo: punto del plano que pasa por el centro de la escena mirando a la cámara
  const T = ext && ext.touch; let touch = [0, 0, 0, 0];
  if (T && T.on) { const sub = (a, b) => a.map((v, i) => v - b[i]), nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const fw = nrm(sub(tg, cp)), rt = nrm(crs(fw, [0, 1, 0])), up = crs(rt, fw), th = Math.tan(fov * Math.PI / 360);
    const dir = nrm(fw.map((v, i) => v + rt[i] * (T.x * 2 - 1) * th * W / H + up[i] * (1 - T.y * 2) * th)), k = -dot(cp, fw) / Math.max(1e-4, dot(dir, fw)), w = cp.map((v, i) => v + dir[i] * k);
    touch = [w[0] / S.s + S.c[0], w[1] / S.s + S.c[1], w[2] / S.s + S.c[2], 1]; }
  const pal = P.palette || ['#00f0ff', '#2f74ff', '#ff3df0', '#ffffff'], top = hexRGB(pal[3 % pal.length]).map(v => v + (1 - v) * 0.35);
  const rp = [hexRGB(pal[1 % pal.length]), hexRGB(pal[2 % pal.length]), hexRGB(pal[3 % pal.length]), top].map(srgb2lin);
  const li = 14 * (1 + lv[0] * mu * 0.35) * 0.08, c1 = srgb2lin(hexRGB(pal[1 % pal.length])), c2 = srgb2lin(hexRGB(pal[2 % pal.length]));
  const bright = (P.p3Bright ?? 1) * (rk >= 2 ? 1 : Math.min(1.6, Math.max(0.22, Math.sqrt(32768 / Math.max(1, st.N || 1)))));
  U.set([
    ...S.c, S.s, ...touch, ...(st.bpos || [0, 0, 0]), st.bseed || 0, ...rp[0], 0, ...rp[1], 0, ...rp[2], 0, ...rp[3], 0,
    t, Math.min(1 / 20, Math.max(1 / 240, dt)), mode, P.p3Speed ?? 1,
    P.p3Turb ?? 1, P.p3NScale ?? 0.6, P.p3Life ?? 6, P.p3Damp ?? 0.08,
    P.p3Grav ?? 0, P.p3Spin ?? 1, st.sA, st.sB,
    Math.min(1, st.morphT), P.p3Radius ?? 2, P.p3Emit ?? 1.5, lv[0] * mu,
    rk, lv[2] * mu, kickNow, 0.12,
    (P.p3Kick ?? 1) * (mode === 7 ? 1.6 : 0.6), P.p3Touch ?? 1, st.frameN % 16777216, S.dt,
    (P.p3Size ?? 1) * 0.02, bright, P.p3Stretch ?? 2, Math.round(P.p3ColorBy || 0),
    P.p3Focus ?? 6, P.p3Dof ?? 0, 1.4, st.camOn || 0,
    st.camAsp || 16 / 9, P.master ?? 1, st.N || 0, 0,
    Math.cos(t * 0.7) * 4, 2, Math.sin(t * 0.7) * 4, li, Math.cos(t * 0.5 + 3) * 4, -1.5, Math.sin(t * 0.5 + 3) * 4, li, ...c1, V || 4, ...c2, 0,
  ]);
  return { pos: cp, target: tg, fov, lv, mu, bg: srgb2lin(hexRGB(P.p3Bg || '#000000')) };
}
// figuras para cubos y esferas: posición y normal por vértice (cubo de 36 vértices, icosaedro de 60)
export function shapeData(rk) {
  if (rk === 2) { const f = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]], out = [];
    for (const [n, u, v] of f) { const Pt = (a, b) => [0, 1, 2].map(k => n[k] * 0.5 + u[k] * a * 0.5 + v[k] * b * 0.5); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) out.push(...Pt(a, b), 0, ...n, 0); }
    return new Float32Array(out); }
  const t = (1 + Math.sqrt(5)) / 2, Vv = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l * 0.6); });
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const out = []; for (const f of F) for (const i of f) { const p = Vv[i], l = Math.hypot(...p); out.push(...p, 0, ...p.map(x => x / l), 0); } return new Float32Array(out);
}
// matrices (columnas, como WGSL/GLSL): cámara mirando a un punto y perspectiva con profundidad 0..1 (WebGPU) o -1..1 (WebGL)
export function lookAt(e, c) { const z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], lz = Math.hypot(...z) || 1; z.forEach((v, i) => z[i] = v / lz);
  let x = [z[2], 0, -z[0]];   // (0,1,0) × z
  const lx = Math.hypot(...x) || 1; x = x.map(v => v / lx); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]); }
export function perspective(fovDeg, asp, n, f, zeroToOne) { const t = 1 / Math.tan(fovDeg * Math.PI / 360);
  return zeroToOne ? new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, f / (n - f), -1, 0, 0, n * f / (n - f), 0])
    : new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
