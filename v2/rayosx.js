// RAYOS X · una lente de escáner sobre la cámara: dentro del recuadro, la cabeza se vuelve un cráneo de cristal que sigue la cara (giro,
// inclinación, distancia) y abre la mandíbula cuando abres la boca. El recuadro se estira con la pinza de los dedos (pulgar + índice):
// la pinza es una esquina y la cara queda en el centro; al soltar, se queda del tamaño que tenía y sigue a la cara.
// Encima, un HUD de seguimiento: puntos de la cara, líneas de mira, regla de distancia, lecturas y gráficas que se mueven con la música.
// Música (ARTE: pocos enlaces y claros): el bombo enciende el cráneo y le pasa un barrido de luz de abajo arriba; los agudos, el polvo; un
// subidón fuerte (o el mando «Desintegrar») lo deshace en esquirlas que se lleva el viento y luego se recompone.
// Cara y manos: MediaPipe (Google, Apache 2.0) en el propio teléfono. Cráneo: Babylon.js Assets (CC BY 4.0), ver craneo.js.
import { compile, FULLSCREEN_VS } from './depth.js';
import { aparte, deReserva, Euro } from './skel.js';
import { Craneo, M4 } from './craneo.js';
import { Pulso } from './luces.js';
import { CANON_V } from './facemodel.js';

const R_SIDE = [33, 133, 159, 145, 70, 105, 127, 234, 93, 50], L_SIDE = [263, 362, 386, 374, 300, 334, 356, 454, 323, 280];
const TOP = [10, 151, 9, 109, 338, 67, 297], BOT = [1, 2, 98, 327, 4, 5, 195];
const RIGID = [...R_SIDE, ...L_SIDE, ...TOP, ...BOT];
const C = i => [CANON_V[i * 3], CANON_V[i * 3 + 1], CANON_V[i * 3 + 2]];
const mean = (ids, f) => { const s = [0, 0, 0]; for (const i of ids) { const p = f(i); s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map(v => v / ids.length); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frame = (x, y) => { const e1 = nrm(x), e2 = nrm(sub(y, e1.map(v => v * dot(y, e1)))); return [e1, e2, cross(e1, e2)]; };
const CX = sub(mean(L_SIDE, C), mean(R_SIDE, C)), CY = sub(mean(TOP, C), mean(BOT, C)), CC = mean(RIGID, C), CF = frame(CX, CY);
const PIV = [0, 2.6, -1.0];   // el cráneo se agranda desde aquí (entre los ojos, algo hacia dentro)

// ---------- cámara (con la lente) + cráneo + recorte ----------
const FS_COMP = `#version 300 es
precision highp float;
uniform sampler2D V, S; uniform vec2 res; uniform vec4 fit, box; uniform float mirror, dim, hide, desat, open, expo, t, full; uniform vec3 tint; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
  vec3 cam = texture(V, clamp(q, 0.0, 1.0)).rgb;
  vec2 fc = gl_FragCoord.xy; float inb = full > 0.5 ? 1.0 : step(box.x, fc.x) * step(fc.x, box.z) * step(box.y, fc.y) * step(fc.y, box.w);
  inb *= open;
  vec4 s = texture(S, uv); float m = textureLod(S, uv, 4.0).a;   // la silueta del cráneo, desenfocada: oscurece la cabeza de debajo
  vec3 c = cam;
  // dentro de la lente: la imagen se enfría, pierde color y baja (y más donde está el cráneo, para que mande)
  vec3 g = vec3(dot(cam, vec3(0.299, 0.587, 0.114)));
  vec3 lens = mix(cam, g * tint, desat) * (1.0 - dim) * (1.0 - hide * clamp(m * 2.2, 0.0, 1.0));
  lens += (h2(fc + fract(t) * 91.0) - 0.5) * 0.025;   // grano fino del sensor
  c = mix(cam, lens, inb);
  vec3 sk = 1.0 - exp(-s.rgb * expo);
  c += sk * inb;
  o = vec4(c, 1.0); }`;

// ---------- trazos del HUD y esquirlas: segmentos con borde suave ----------
const VS_L = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec2 res; out float vA; out float vV; out vec3 vC;
void main(){ vA = b.x; vV = b.y; vC = mix(vec3(1.0), vec3(0.74, 0.64, 1.0), b.z); gl_Position = vec4(a.xy / res * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_L = `#version 300 es
precision highp float; in float vA; in float vV; in vec3 vC; out vec4 o;
void main(){ float k = 1.0 - smoothstep(0.45, 1.0, abs(vV)); o = vec4(vC * vA * k, vA * k); }`;
const VS_T = `#version 300 es
layout(location=0) in vec4 a; uniform vec2 res; out vec2 vU;
void main(){ vU = a.zw; gl_Position = vec4(a.xy / res * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_T = `#version 300 es
precision highp float; uniform sampler2D T; in vec2 vU; out vec4 o; void main(){ vec4 c = texture(T, vU); o = vec4(c.rgb, c.a); }`;

class Trazos {
  constructor() { this.n = 0; this.a = new Float32Array(8 * 6 * 4096); }
  reset() { this.n = 0; }
  // segmento de (x0,y0) a (x1,y1), ancho w (px), alfa a, tinte c (0 blanco, 1 lila)
  seg(x0, y0, x1, y1, w, a, c = 0) { if (this.n >= 4096 || a <= 0.003) return; let dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    if (l < 1e-3) { dx = 1; dy = 0; l = 1; x0 -= w * 0.5; x1 += w * 0.5; } const hw = w * 0.5 + 0.75, nx = -dy / l * hw, ny = dx / l * hw, ex = dx / l * 0.5, ey = dy / l * 0.5;
    const A = this.a, o = this.n * 48, k = (w + 1.5) / Math.max(w, 0.5);
    const P = [[x0 - ex + nx, y0 - ey + ny, 1], [x0 - ex - nx, y0 - ey - ny, -1], [x1 + ex + nx, y1 + ey + ny, 1], [x1 + ex + nx, y1 + ey + ny, 1], [x0 - ex - nx, y0 - ey - ny, -1], [x1 + ex - nx, y1 + ey - ny, -1]];
    for (let i = 0; i < 6; i++) { const q = o + i * 8; A[q] = P[i][0]; A[q + 1] = P[i][1]; A[q + 2] = 0; A[q + 3] = 0; A[q + 4] = Math.min(1, a * Math.min(1, w + 0.4)); A[q + 5] = P[i][2] * k; A[q + 6] = c; A[q + 7] = 0; }
    this.n++; }
  rect(x0, y0, x1, y1, w, a, c) { this.seg(x0, y0, x1, y0, w, a, c); this.seg(x1, y0, x1, y1, w, a, c); this.seg(x1, y1, x0, y1, w, a, c); this.seg(x0, y1, x0, y0, w, a, c); }
  dash(x0, y0, x1, y1, w, a, on, off, c) { const l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l; for (let s = 0; s < l; s += on + off) { const e = Math.min(l, s + on); this.seg(x0 + dx * s, y0 + dy * s, x0 + dx * e, y0 + dy * e, w, a, c); } }
}

export class RayosX {
  constructor(gl, R) { this.gl = gl; this.R = R; this.cr = new Craneo(gl); this.cr.load(); this.det = aparte({ sinCuerpo: true, cara: 1 });
    this.pC = compile(gl, FULLSCREEN_VS, FS_COMP); this.pL = compile(gl, VS_L, FS_L); this.pT = compile(gl, VS_T, FS_T);
    this.tr = new Trazos(); this.eu = new Euro(10, 1.1, 0.45); this.face = null; this.lost = 9; this.vis = 0; this.jaw = 0; this.hands = []; this.lastF = 0; this.lastH = 0; this.srcT = -1; this.flip = 0;
    this.box = null; this.rel = null; this.open = 0; this.pinch = null; this.frag = []; this.disS = 0; this.disT = -99; this.slow = 0; this.fast = 0; this.coolT = -99; this.hist = [[], [], [], []]; this.tAcc = 0; this.pu = new Pulso();
    this.txt = document.createElement('canvas'); this.tx = this.txt.getContext('2d'); this.id = Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, '0');
    this.vb = gl.createBuffer(); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null);
    this.tb = gl.createBuffer(); this.tvao = gl.createVertexArray(); gl.bindVertexArray(this.tvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.tb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null);
    this.ttex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ttex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  status() { const d = this.det; if (this.cr.state === 'error') return 'No se pudo cargar el cráneo'; return d.state === 'error' ? 'No arranca el detector de caras (reintentando): ' + ((d.err && d.err.message) || d.err || '') : d.state !== 'ready' || !d.face ? 'Cargando el detector de caras y manos… ' + Math.round((d.prog || 0) * 100) + ' %' : this.lost < 0.3 ? 'Cara encontrada' + (this.hands.some(h => h.pin) ? ' · pinza' : this.hands.length ? ' · mano' : '') : 'Busca una cara: ponte delante de la cámara'; }
  // búfer de acumulación del cráneo (coma flotante, con mipmaps para la silueta borrosa)
  S(W, H) { const o = this.sb; if (o && o.w === W && o.h === H) return o; const gl = this.gl; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); }
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const lv = Math.floor(Math.log2(Math.max(W, H))) + 1; let fmt = gl.RGBA16F;
    gl.texStorage2D(gl.TEXTURE_2D, lv, fmt, W, H);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteTexture(t); const t2 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t2); gl.texStorage2D(gl.TEXTURE_2D, lv, gl.RGBA8, W, H);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t2, 0); this.sb = { t: t2, fb, w: W, h: H, ldr: true }; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return this.sb; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return (this.sb = { t, fb, w: W, h: H }); }

  // ---------- seguimiento ----------
  oye(r, dt) { const L = r && r.faceLandmarks && r.faceLandmarks[0]; if (L) { this.face = L; this.lost = 0; const bs = r.faceBlendshapes && r.faceBlendshapes[0]; let jo = 0; if (bs) for (const c of bs.categories) if (c.categoryName === 'jawOpen') jo = c.score; this.jawRaw = jo; this.fresh = true; } else this.lost += Math.max(dt, 0.03); }
  detect(P, src, vw, vh, dt) { const D = this.det = deReserva(this.det), now = performance.now(); if (D.hilo) { const q = D.toma(); if (q.manos) { this.hands = q.manos.landmarks || []; this.handsT = now; } if (q.cara) this.oye(q.cara, q.dt); }
    if (D.state === 'off') D.init(1, false, D.force || null); else if (D.state === 'error' && (D.tries || 0) < 4 && now - D.errAt > 4000) D.init(1, false);
    if (D.state !== 'ready' || !D.puede()) return;
    const vid = typeof src.currentTime === 'number', vt = vid ? src.currentTime : now; if (vid && vt === this.srcT && now - this.lastF < 300) return;
    const wantH = Math.round(P.rxBox ?? 0) === 0;
    // cara en casi todos los fotogramas; manos uno de cada tres (con la lente de pinza)
    this.flip = (this.flip + 1) % 2;
    if (wantH && D.hands && this.flip === 1 && now - this.lastH > 45) { const r = D.detectHands(src); this.lastH = now; this.srcT = vt; if (!D.hilo) { this.hands = (r && r.landmarks || []).map(l => l); this.handsT = now; } return; }
    if (D.face && now - this.lastF > (vid ? 30 : 200)) { const r = D.detectFace(src); this.lastF = now; this.srcT = vt; if (!D.hilo) this.oye(r, dt); } }

  pose(W, H, vw, vh, mir, dt, sm, ks = 1) { const L = this.face; if (!L) return null; const s0 = Math.max(W / vw, H / vh), ox = (W - vw * s0) / 2, oy = (H - vh * s0) / 2;
    const D = i => { const p = L[i]; return [ox + p.x * vw * s0, H - (oy + p.y * vh * s0), -p.z * vw * s0]; };
    if (this.fresh) { const x = sub(mean(L_SIDE, D), mean(R_SIDE, D)), y = sub(mean(TOP, D), mean(BOT, D)), c = mean(RIGID, D); this.fresh = false;
      this.raw = Float32Array.from([...x, ...y, ...c, this.jawRaw || 0]); }
    if (!this.raw) return null; const f = this.eu.f(this.raw, dt, sm); const x = [f[0], f[1], f[2]], y = [f[3], f[4], f[5]], c = [f[6], f[7], f[8]];
    const Fd = frame(x, y); let s = (len(x) / len(CX) + len(y) / len(CY)) * 0.5;
    // R = Fd · CFᵀ  (filas de CF = ejes canónicos)
    const R = [0, 1, 2].map(r => [0, 1, 2].map(k => Fd[0][r] * CF[0][k] + Fd[1][r] * CF[1][k] + Fd[2][r] * CF[2][k]));
    const Rc = [0, 1, 2].map(r => dot(R[r], CC)), t = [c[0] - s * Rc[0], c[1] - s * Rc[1], c[2] - s * Rc[2]];
    // el cráneo un poco más grande que la cara medida (como en el vídeo: llega a los cascos y pasa de la barbilla), crece desde los ojos
    const Rp = [0, 1, 2].map(r => dot(R[r], PIV)); for (let i = 0; i < 3; i++) t[i] += s * (1 - ks) * Rp[i]; const s1 = s; s = s * ks;
    // del cráneo (cm) a la pantalla (px, y arriba); con espejo, se da la vuelta a x al final
    const MS = new Float32Array([s * R[0][0], s * R[1][0], s * R[2][0], 0, s * R[0][1], s * R[1][1], s * R[2][1], 0, s * R[0][2], s * R[1][2], s * R[2][2], 0, t[0], t[1], t[2], 1]);
    const Mi = mir ? new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, W, 0, 0, 1]) : M4.tr(0, 0, 0);
    const O = new Float32Array([2 / W, 0, 0, 0, 0, 2 / H, 0, 0, 0, 0, -1 / (s * 40), 0, -1, -1, 0, 1]);
    const toS = M4.mul(Mi, MS), MVP = M4.mul(O, toS), Rm = new Float32Array([R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, 0, 0, 0, 1]);
    const proj = p => { const q = toS; return [q[0] * p[0] + q[4] * p[1] + q[8] * p[2] + q[12], q[1] * p[0] + q[5] * p[1] + q[9] * p[2] + q[13], q[2] * p[0] + q[6] * p[1] + q[10] * p[2] + q[14]]; };
    // ángulos para las lecturas (grados)
    const ry = Math.atan2(R[0][2], R[2][2]) * 57.3 * (mir ? -1 : 1), rx = Math.asin(Math.max(-1, Math.min(1, -R[1][2]))) * 57.3, rz = Math.atan2(R[1][0], R[0][0]) * 57.3 * (mir ? -1 : 1);
    const lm = i => { const p = D(i); return [mir ? W - p[0] : p[0], p[1]]; };
    return { MVP, M: Rm, s, s1, proj, lm, jaw: f[9], ang: [rx, ry, rz] }; }

  // rasgos de cada mano (en píxeles de pantalla, y arriba): pinza, dedos doblados, punta del índice
  hand(W, H, vw, vh, mir) { const s0 = Math.max(W / vw, H / vh), ox = (W - vw * s0) / 2, oy = (H - vh * s0) / 2, out = [];
    const old = this.hp || []; for (const l of this.hands) { const g = i => { const x = ox + l[i].x * vw * s0; return [mir ? W - x : x, H - (oy + l[i].y * vh * s0)]; };
      const a = g(4), b = g(8), w = g(0), m = g(9), size = Math.max(10, Math.hypot(m[0] - w[0], m[1] - w[1])), sp = Math.hypot(a[0] - b[0], a[1] - b[1]), d = sp / size, pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const dw = i => { const p = g(i); return Math.hypot(p[0] - w[0], p[1] - w[1]); }, curl = (tip, pip) => dw(tip) < dw(pip) * 1.12;
      const others = curl(12, 10) && curl(16, 14) && curl(20, 18), idx = dw(8) > dw(6) * 1.15;
      const prev = old.find(o => Math.hypot(o.w[0] - w[0], o.w[1] - w[1]) < size * 1.6); const pin = prev && prev.pin ? d < 0.42 : d < 0.26;
      out.push({ pt, pin, size, a, b, d, sp, w, tip: b, others, idx, prev }); }
    this.hp = out; return out; }

  // la lente con gestos: pellizco que se abre = se crea; abrir o cerrar los dedos = tamaño; un golpe rápido con el índice = sale volando
  gestos(P, W, H, t, pz, k) { const L = this.lens, now = this.handsT || 0, fresh = now !== this.gT; this.gT = now; const hs = this.hp || [];
    if (fresh) for (const h of hs) { const q = h.prev; h.closedAt = h.pin ? t : q ? q.closedAt : -9; h.tips = [...(q && q.tips || []), [t, h.tip[0], h.tip[1]]].filter(x => t - x[0] < 0.25); h.wh = [...(q && q.wh || []), [t, h.w[0], h.w[1]]].filter(x => t - x[0] < 0.25); h.pts = [...(q && q.pts || []), [t, h.pt[0], h.pt[1]]].filter(x => t - x[0] < 0.25); }
    else for (const h of hs) if (h.prev) { h.closedAt ??= h.prev.closedAt; h.tips ??= h.prev.tips; h.wh ??= h.prev.wh; h.pts ??= h.prev.pts; }
    const vel = a => { if (!a || a.length < 2) return [0, 0, 0]; const p = a[0], q = a[a.length - 1], dt = Math.max(0.03, q[0] - p[0]); return [(q[1] - p[1]) / dt, (q[2] - p[2]) / dt, Math.hypot(q[1] - p[1], q[2] - p[2])]; };
    const hc = pz ? pz.proj([0, 1.5, -2.2]) : null, s = pz ? pz.s : 1;
    // volar: la lente se mueve sola hasta salir de la pantalla
    if (L && L.fly) { L.x += L.vx * this.dtL; L.y += L.vy * this.dtL; L.vx *= 1 + this.dtL * 0.6; L.vy *= 1 + this.dtL * 0.6;
      if (L.x + L.w / 2 < 0 || L.x - L.w / 2 > W || L.y + L.h / 2 < 0 || L.y - L.h / 2 > H) this.lens = null; return; }
    for (const h of hs) { if (!h.tips) continue; const [vx, vy, dist] = vel(h.tips), sp = Math.hypot(vx, vy), [wx, wy] = vel(h.wh), ws = Math.hypot(wx, wy), [px, py] = vel(h.pts), ps = Math.hypot(px, py);
      // crear: pinza cerrada y, en menos de un segundo, abierta (como ampliar en la pantalla)
      if (!L && pz && h.d > 0.5 && t - h.closedAt < 0.9 && t - h.closedAt > 0.05) { const side = Math.max(90 * k, h.sp * 1.9);
        this.lens = { ox: (h.pt[0] - hc[0]) / s, oy: (h.pt[1] - hc[1]) / s, w: side * 0.86 / s, h: side / s, tw: side * 0.86 / s, th: side / s, born: t }; this.open = 0; h.closedAt = -9; return; }
      if (!L) continue;
      const bx = hc[0] + L.ox * s, by = hc[1] + L.oy * s, hw = L.w * s / 2, hh = L.h * s / 2;
      // golpe con el índice: punta rápida, el resto de dedos doblados, cerca de la lente
      const near = Math.max(Math.abs(h.tip[0] - bx) - hw, Math.abs(h.tip[1] - by) - hh) < h.size * 1.4;
      if (h.idx && sp > h.size * 7 && dist > h.size * 0.7 && near && t - L.born > 0.6) { const v = Math.max(sp * 2.2, 2400 * k);
        this.lens = { fly: true, x: bx, y: by, w: hw * 2, h: hh * 2, vx: vx / sp * v, vy: vy / sp * v }; return; }
      // tamaño: abrir o cerrar pulgar e índice con la mano quieta (no mientras golpea)
      if (sp < h.size * 7 && ps < h.size * 5 && ws < h.size * 3 && t - L.born > 0.25 && h.others) { const side = Math.max(70 * k, h.sp * 1.9); L.tw = side * 0.86 / s; L.th = side / s; } }
    if (L && !L.fly) { const e = Math.min(1, this.dtL * 7); L.w += (L.tw - L.w) * e; L.h += (L.th - L.h) * e; } }

  draw(P, W, H, t, out) { const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0.001, t - (this.lt ?? t))), lv = P.lv || [0, 0, 0, 0], src = P.srcEl; this.lt = t;
    const vw = src ? src.videoWidth || src.naturalWidth || src.width || 0 : 0, vh = src ? src.videoHeight || src.naturalHeight || src.height || 0 : 0, has = vw > 0 && vh > 0 && !(src.readyState < 2), mir = !!P.mirror;
    if (has) this.detect(P, src, vw, vh, dt); else this.lost += dt;
    if (this.handsT && performance.now() - this.handsT > 600) this.hands = [];
    const pz = this.pz = has ? this.pose(W, H, vw, vh, mir, dt, P.rxSmooth ?? 0.5, P.rxScale ?? 1.18) : null; const ok = pz && this.lost < 0.6;
    this.vis += ((ok ? 1 : 0) - this.vis) * Math.min(1, dt * (ok ? 5 : 2.5));
    const k = Math.min(W, H) / 720;
    // ---------- música ----------
    this.pu.paso(t, lv, 1, 1); const kick = Math.exp(-this.pu.r * 3.2) * (P.rxMusic ?? 1), hi = Math.min(1, (lv[2] || 0) * 1.3) * (P.rxMusic ?? 1);
    for (let i = 0; i < 4; i++) { const h = this.hist[i]; h.push(Math.min(1, lv[i] || 0)); if (h.length > 48) h.shift(); }
    // subidón: el bombo de golpe por encima de lo que venía sonando → se desintegra (si está puesto «Desintegrar con la música»)
    const bass = lv[0] || 0; this.slow += (bass - this.slow) * Math.min(1, dt * 0.12); this.fast += (bass - this.fast) * Math.min(1, dt * 3);
    if ((P.rxDisAuto ?? 1) > 0.5 && ok && t - this.coolT > 18 && this.fast > 0.45 && this.fast > this.slow * 1.75 + 0.08 && t - this.disT > 6) { this.disT = t; this.coolT = t; }
    const dT = t - this.disT, seq = dT < 0 ? 0 : dT < 1.5 ? dT / 1.5 * 1.08 : dT < 2.2 ? 1.08 : dT < 4.0 ? 1.08 * (1 - (dT - 2.2) / 1.8) : 0;
    const dis = Math.max(seq, P.rxDis || 0); const disV = dis > this.disS ? 1 : -1; this.disS = dis;
    // ---------- recuadro (lente) ----------
    const mode = Math.round(P.rxBox ?? 0); let target = null;
    if (pz) { const hc = pz.proj([0, 1.5, -2.2]); const hr = pz.s * 11.6 * (P.rxSize ?? 1); const H2 = this.hand(W, H, vw, vh, mir), pin = H2.filter(h => h.pin);
      this.pinch = pin.length ? pin : null;
      if (mode === 0) { this.dtL = dt; this.gestos(P, W, H, t, pz, k); const L = this.lens;
        if (L && !L.fly) { const cx = hc[0] + L.ox * pz.s, cy = hc[1] + L.oy * pz.s, hx = L.w * pz.s / 2, hy = L.h * pz.s / 2; target = [cx - hx, cy - hy, cx + hx, cy + hy]; } }
      else { const hx = hr * 0.8, hy = hr * 1.02; target = [hc[0] - hx, hc[1] - hy, hc[0] + hx, hc[1] + hy]; } }
    if (mode === 0 && !pz) { this.dtL = dt; if (this.lens && this.lens.fly) this.gestos(P, W, H, t, null, k); }
    const fl = mode === 0 && this.lens && this.lens.fly;
    if (fl) { const L = this.lens; this.box = [L.x - L.w / 2, L.y - L.h / 2, L.x + L.w / 2, L.y + L.h / 2]; }
    else if (target) { if (!this.box || (mode === 0 && this.open < 0.02)) this.box = target.slice(); const e = Math.min(1, dt * 14); for (let i = 0; i < 4; i++) this.box[i] += (target[i] - this.box[i]) * e; }
    const want = mode === 0 ? (this.lens ? (fl ? 1 : ok ? 1 : 0) : 0) : ok ? 1 : 0;
    this.open += (want - this.open) * Math.min(1, dt * (want ? 3.2 : 5)); if (fl) this.open = 1;
    this.hint = mode === 0 && !this.lens && ok;
    const full = mode === 2; let B = this.box || [W * 0.3, H * 0.3, W * 0.7, H * 0.7];
    { const o = 0.15 + 0.85 * (1 - Math.pow(1 - this.open, 3)), cx = (B[0] + B[2]) / 2, cy = (B[1] + B[3]) / 2; B = [cx + (B[0] - cx) * o, cy + (B[1] - cy) * o, cx + (B[2] - cx) * o, cy + (B[3] - cy) * o]; }
    // ---------- cráneo ----------
    const S = this.S(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (pz && this.vis > 0.01 && dis < 1.07 && (mode === 2 || this.open > 0.01)) { const jaw = Math.max(0, (pz.jaw - 0.04) * 1.2) * 0.55 * (P.rxJaw ?? 1);
      const sw = this.pu.r < 0.7 ? -9.5 + this.pu.r / 0.62 * 24 : -99;
      this.cr.draw({ MVP: pz.MVP, M: pz.M, jaw, t, glow: (P.rxGlow ?? 1) * this.vis * (1 + 0.55 * kick), lines: P.rxLines ?? 0.7, edge: P.rxEdge ?? 1, teeth: P.rxTeeth ?? 1, dust: (P.rxDust ?? 1) * (1 + 2.5 * hi),
        sweep: (P.rxSweep ?? 1) > 0.01 ? sw : -99, sweepW: 1.6, dis: Math.min(1.08, dis), colA: [1, 0.98, 1], colB: hueCol(P.rxHue ?? 0) }); }
    gl.bindTexture(gl.TEXTURE_2D, S.t); gl.generateMipmap(gl.TEXTURE_2D);
    // ---------- cámara + lente + cráneo ----------
    const u = this.pC.u; gl.useProgram(this.pC.p); gl.disable(gl.BLEND);
    R.bind(0, R.video, u.V); R.bind(1, S.t, u.S); gl.uniform2f(u.res, W, H); gl.uniform4fv(u.fit, R.coverFit(W, H)); gl.uniform4fv(u.box, B); gl.uniform1f(u.mirror, mir ? 1 : 0);
    gl.uniform1f(u.dim, P.rxDim ?? 0.3); gl.uniform1f(u.hide, (P.rxHide ?? 0.55) * this.vis); gl.uniform1f(u.desat, P.rxDesat ?? 0.55); gl.uniform1f(u.open, full ? 1 : Math.min(1, this.open * 1.4)); gl.uniform1f(u.expo, 1.1); gl.uniform1f(u.t, t % 100); gl.uniform1f(u.full, full ? 1 : 0); gl.uniform3fv(u.tint, [0.86, 0.9, 1.08]);
    R.quad(this.pC, out, W, H);
    // ---------- HUD ----------
    if ((P.rxHud ?? 1) > 0.01) this.hud(P, W, H, t, dt, pz, B, full, k, lv, dis, disV, out); }

  hud(P, W, H, t, dt, pz, B, full, k, lv, dis, disV, out) { const gl = this.gl, T = this.tr, A = (P.rxHud ?? 1), op = this.open, lw = Math.max(1, 1.15 * k); T.reset();
    const [x0, y0, x1, y1] = B, bw = x1 - x0, bh = y1 - y0;
    if (!full && op > 0.02) { const a = A * op;
      T.rect(x0, y0, x1, y1, lw * 0.8, a * 0.4);   // marco fino
      const c = Math.min(bw, bh) * 0.07 + 6 * k, cw = lw * 2.1;   // esquinas en L
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { T.seg(x, y, x + sx * c, y, cw, a); T.seg(x, y, x, y + sy * c, cw, a); }
      // marcas en el centro de cada lado y regla vertical a la izquierda
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; T.seg(mx, y1, mx, y1 - 5 * k, lw, a * 0.8); T.seg(mx, y0, mx, y0 + 5 * k, lw, a * 0.8); T.seg(x0, my, x0 + 5 * k, my, lw, a * 0.8); T.seg(x1, my, x1 - 5 * k, my, lw, a * 0.8);
      const rx = Math.max(8 * k, x0 - 26 * k); T.seg(rx, y0 - 10 * k, rx, y1 + 10 * k, lw * 0.8, a * 0.45); for (let i = 0; i <= 20; i++) { const y = y0 + bh * i / 20; T.seg(rx, y, rx + (i % 5 ? 3 : 6) * k, y, lw * 0.8, a * 0.5); }
      const dist = pz ? Math.max(0.05, Math.min(0.99, 260 / (pz.s * 30))) : 0.5, dy = y1 - bh * dist; T.rect(rx - 4 * k, dy - 4 * k, rx + 4 * k, dy + 4 * k, lw, a); this.distY = dy; this.distX = rx; this.dist = dist;
      // barrido del escáner: una línea que recorre la lente con cada bombo
      const sr = this.pu.r; if (sr < 0.7 && (P.rxSweep ?? 1) > 0.01) { const yy = y0 + bh * Math.min(1, sr / 0.62); T.seg(x0, yy, x1, yy, lw * 1.2, a * 0.5 * (1 - sr / 0.7), 1); }
    }
    // seguimiento de la cara: cuadritos en los puntos clave y líneas de mira
    if (pz && this.vis > 0.05) { const a = A * this.vis, sq = 3.2 * k;
      const pts = [151, 168, 1, 13, 152, 234, 454].map(i => pz.lm(i)), eyeR = avg2(pz.lm(33), pz.lm(133)), eyeL = avg2(pz.lm(263), pz.lm(362)); pts.push(eyeR, eyeL);
      for (const p of pts) T.rect(p[0] - sq, p[1] - sq, p[0] + sq, p[1] + sq, lw, a * 0.95);
      const top = pz.lm(10), chin = pz.lm(152), ext = (y1 - y0) * 0.08;
      const ya = full ? 0 : y0, yb = full ? H : y1, xa = full ? 0 : x0, xb = full ? W : x1;
      T.dash(top[0], Math.min(yb, top[1] + ext * 2.2), chin[0], Math.max(ya, chin[1] - ext * 1.6), lw * 0.8, a * 0.6, 4 * k, 3 * k);
      T.dash(Math.max(xa, eyeR[0] - (eyeL[0] - eyeR[0]) * 1.6), (eyeR[1] + eyeL[1]) / 2, Math.min(xb + 30 * k, eyeL[0] + (eyeL[0] - eyeR[0]) * 1.8), (eyeR[1] + eyeL[1]) / 2, lw * 0.8, a * 0.5, 4 * k, 3 * k);
      this.trkX = full ? Math.min(W - 40 * k, eyeL[0] + (eyeL[0] - eyeR[0]) * 1.3) : x1 - cwTrk(k) - 4 * k; this.trkY = (eyeR[1] + eyeL[1]) / 2 + 30 * k; }
    // pinza: un retículo donde están los dedos
    if (this.pinch && !full) for (const h of this.pinch) { const [x, y] = h.pt, r = 7 * k; T.seg(x - r, y, x - r * 0.35, y, lw, A * 0.8); T.seg(x + r * 0.35, y, x + r, y, lw, A * 0.8); T.seg(x, y - r, x, y - r * 0.35, lw, A * 0.8); T.seg(x, y + r * 0.35, x, y + r, lw, A * 0.8); }
    // esquirlas: trocitos de línea que se sueltan del hueso (pocas siempre, muchas al desintegrarse)
    this.frags(P, t, dt, pz, k, lw, dis, disV, B, full);
    // ---------- textos ----------
    this.texts(P, W, H, t, pz, B, full, k, lv);
    // dibujar trazos
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (T.n) { gl.useProgram(this.pL.p); gl.uniform2f(this.pL.u.res, W, H); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, T.a.subarray(0, T.n * 48), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, T.n * 6); }
    if (this.tq && this.tq.length) { gl.useProgram(this.pT.p); gl.uniform2f(this.pT.u.res, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ttex); gl.uniform1i(this.pT.u.T, 0); gl.bindVertexArray(this.tvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.tq), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, this.tq.length / 4); }
    gl.bindVertexArray(null); gl.disable(gl.BLEND); }

  frags(P, t, dt, pz, k, lw, dis, disV, B, full) { const F = this.frag, cr = this.cr, T = this.tr;
    if (pz && cr.state === 'ready' && this.vis > 0.2) { const amb = (P.rxFrag ?? 1) * 0.9, n = cr.nV;
      let want = amb * dt * 40 * this.vis; if (dis > 0.02 && dis < 1.08) want += 1400 * dt * (disV > 0 ? 1 : 0.35);
      while (want > 0 && F.length < 2600) { if (want < 1 && Math.random() > want) break; want -= 1; const p = cr.vert(Math.floor(Math.random() * n));
        if (dis > 0.02) { // del frente que se deshace: se elige el vértice más cerca del filo de entre unos cuantos
          let best = p, bd = 9; for (let j = 0; j < 4; j++) { const q = cr.vert(Math.floor(Math.random() * n)); const e = Math.abs(noise3(q) - (1 - dis)); if (e < bd) { bd = e; best = q; } } p[0] = best[0]; p[1] = best[1]; p[2] = best[2]; }
        const big = dis > 0.02, a = Math.random() * 6.283, sp = big ? 2 + Math.random() * 6 : 0.4 + Math.random() * 1.2;
        F.push({ p, v: big ? [3 + Math.random() * 7, 2 + Math.random() * 6, (Math.random() - 0.5) * 6] : [Math.cos(a) * sp, Math.sin(a) * sp, (Math.random() - 0.5) * sp], age: 0, life: big ? 0.8 + Math.random() * 1.6 : 1.2 + Math.random() * 2.5, l: (big ? 0.15 : 0.25) + Math.pow(Math.random(), 3) * (big ? 0.9 : 0.8), ang: Math.random() * 6.283, dot: Math.random() < (big ? 0.6 : 0.3) }); } }
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.age += dt; if (f.age > f.life) { F[i] = F[F.length - 1]; F.pop(); continue; }
      const g = 1 + f.age * 0.8; f.p[0] += f.v[0] * dt * g; f.p[1] += f.v[1] * dt * g + Math.sin(t * 3 + f.ang) * dt * 0.6; f.p[2] += f.v[2] * dt; f.ang += dt * 1.5;
      if (!pz) continue; const s = pz.proj(f.p), x = s[0], y = s[1]; if (!full && (x < B[0] || x > B[2] || y < B[1] || y > B[3])) continue;
      const fa = Math.sin(Math.PI * Math.min(1, f.age / f.life)) * (P.rxHud ?? 1) * 0.95, L = f.l * pz.s;
      if (f.dot) T.seg(x, y, x, y, Math.max(1, 1.6 * k), fa, 0.5); else T.seg(x - Math.cos(f.ang) * L, y - Math.sin(f.ang) * L, x + Math.cos(f.ang) * L, y + Math.sin(f.ang) * L, lw * 0.9, fa * 0.85, 0.35); } }

  // lecturas: se pintan en un lienzo pequeño y se colocan como texturas (barato: solo se sube lo que ocupa el texto)
  texts(P, W, H, t, pz, B, full, k, lv) { const c = this.txt, x = this.tx, fs = Math.round(Math.max(6, 9.5 * k)), lh = Math.round(fs * 1.35), cw = Math.round(fs * 0.62);
    const a = (P.rxHud ?? 1) * Math.max(full ? 1 : this.open, 0.0);
    if (this.hint && pz) { // sin lente: una indicación bajo la barbilla
      const msg = 'PELLIZCA Y ABRE LOS DEDOS · LENTE', w = Math.ceil(cw * (msg.length + 1)), h = lh + 2; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      x.clearRect(0, 0, w, h); x.font = `${fs}px ui-monospace, "DejaVu Sans Mono", Menlo, monospace`; x.textBaseline = 'top'; x.fillStyle = `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 3)})`; x.fillText(msg, 0, 1);
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.ttex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const ch = pz.lm(152), X = Math.max(4, Math.min(W - w - 4, ch[0] - w / 2)), Y = Math.min(H - h - 4, H - ch[1] + 24 * k);
      this.tq = [X, H - Y, 0, 0, X, H - Y - h, 0, 1, X + w, H - Y, 1, 0, X + w, H - Y, 1, 0, X, H - Y - h, 0, 1, X + w, H - Y - h, 1, 1]; return; }
    if (a < 0.02) { this.tq = []; return; }
    const f3 = v => (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(1).padStart(5, '0'), n3 = v => v.toFixed(3);
    const hc = pz ? pz.proj([0, 2.6, -2.2]) : [W / 2, H / 2]; this.tAcc += 1 / 60;
    const L1 = [`LENS-01  OPEN ${Math.round(this.open * 100)}%  SZ ${((B[2] - B[0]) / W).toFixed(2)}`, `X ${n3(hc[0] / W)}  Y ${n3(1 - hc[1] / H)}`,
      pz ? `RX ${f3(pz.ang[0])}  RY ${f3(pz.ang[1])}  RZ ${f3(pz.ang[2])}` : 'RX ----.-  RY ----.-  RZ ----.-', `ID ${this.id}  T ${(t % 10000).toFixed(2).padStart(7, '0')}`];
    const graphs = ['FAN', 'PAR', 'TMP', 'OCC'];
    const pw = cw * 34, ph = lh * (L1.length + 0.6) + lh * graphs.length * 0.95, tw = cw * 6, th = lh * 4.2, dw = cw * 10, dh = lh * 1.2;
    const CW = Math.ceil(pw + tw + dw + 8), CH = Math.ceil(Math.max(ph, th, dh) + 4); if (c.width !== CW || c.height !== CH) { c.width = CW; c.height = CH; }
    x.clearRect(0, 0, CW, CH); x.font = `${fs}px ui-monospace, "DejaVu Sans Mono", Menlo, monospace`; x.textBaseline = 'top'; x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    L1.forEach((s, i) => x.fillText(s, 0, i * lh));
    graphs.forEach((g, i) => { const y = (L1.length + 0.6) * lh + i * lh * 0.95; x.globalAlpha = 0.9; x.fillText(g, 0, y); const h = this.hist[i], gx = cw * 4.5, gw = cw * 12, gh = lh * 0.7; x.globalAlpha = 0.85; x.lineWidth = Math.max(1, k * 0.9); x.beginPath();
      for (let j = 0; j < h.length; j++) { const xx = gx + gw * j / 47, yy = y + gh * (1 - h[j]) + Math.sin(j * 1.7 + t * 9 + i) * gh * 0.12 * h[j]; j ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); x.globalAlpha = 1; });
    // columna TRK (a la derecha de la cara)
    const tx0 = pw + 4, trk = pz ? [`TRK`, String(Math.round(40 + pz.ang[1])).padStart(3, '0'), f3(pz.ang[0]).slice(0, 3), f3(pz.ang[2]).slice(0, 3)] : ['TRK', '---', '---', '---'];
    trk.forEach((s, i) => x.fillText(s, tx0, i * lh));
    const dx0 = tx0 + tw + 4; x.fillText('DIST ' + (this.dist || 0).toFixed(2), dx0, 0);
    // subir y colocar
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.ttex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const q = []; const put = (sx, sy, sw, sh, X, Y, al) => { // X,Y: esquina de arriba a la izquierda en pantalla (y hacia abajo desde arriba = H - Y)
      const u0 = sx / CW, v0 = sy / CH, u1 = (sx + sw) / CW, v1 = (sy + sh) / CH, xa = X, xb = X + sw, ya = H - Y, yb = H - Y - sh;
      // el alfa va en la textura; para atenuar, se escala con la posición de un 5º componente… aquí basta con no pintar si al≈0
      if (al < 0.02) return; q.push(xa, ya, u0, v0, xa, yb, u0, v1, xb, ya, u1, v0, xb, ya, u1, v0, xa, yb, u0, v1, xb, yb, u1, v1); };
    const yTop = H - B[3];   // borde de arriba de la lente, contado desde arriba
    let px = full ? W - pw - 12 * k : B[2] + 8 * k, py = full ? 14 * k : yTop; if (px + pw > W - 4) px = Math.max(4, B[2] - pw - 8 * k); if (py < 4) py = 4;
    put(0, 0, pw, ph, px, py, a);
    if (pz && this.vis > 0.1 && this.trkX) put(tx0, 0, tw, th, this.trkX, H - this.trkY, a);
    if (!full && this.distY != null) put(dx0, 0, dw, dh, this.distX + 8 * k, H - this.distY - lh * 0.5, a);
    this.tq = q; }
}

const cwTrk = k => Math.round(Math.round(Math.max(6, 9.5 * k)) * 0.62) * 6;
const avg2 = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
function hueCol(h) { // lila de serie; «Tono» lo gira
  const a = h * 6.283, base = [0.7, 0.62, 1]; if (!h) return base; const c = Math.cos(a), s = Math.sin(a), k = [0.57735, 0.57735, 0.57735];
  const d = base[0] * k[0] + base[1] * k[1] + base[2] * k[2]; return [0, 1, 2].map(i => { const cr = [k[1] * base[2] - k[2] * base[1], k[2] * base[0] - k[0] * base[2], k[0] * base[1] - k[1] * base[0]][i]; return Math.max(0, base[i] * c + cr * s + k[i] * d * (1 - c)); }); }
// el mismo ruido que el sombreador del cráneo usa para desintegrar (aproximado, para sembrar esquirlas en el filo)
function h3(x, y, z) { x = x * 0.3183099 + 0.1; y = y * 0.3183099 + 0.1; z = z * 0.3183099 + 0.1; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z); x *= 17; y *= 17; z *= 17; const v = x * y * z * (x + y + z); return v - Math.floor(v); }
function n3(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const m = (a, b, t) => a + (b - a) * t, H = (a, b, c) => h3(ix + a, iy + b, iz + c);
  return m(m(m(H(0, 0, 0), H(1, 0, 0), fx), m(H(0, 1, 0), H(1, 1, 0), fx), fy), m(m(H(0, 0, 1), H(1, 0, 1), fx), m(H(0, 1, 1), H(1, 1, 1), fx), fy), fz); }
function noise3(p) { return n3(p[0] * 0.45 + 3, p[1] * 0.45 + 3, p[2] * 0.45 + 3) * 0.65 + n3(p[0] * 1.7, p[1] * 1.7, p[2] * 1.7) * 0.35 + (p[0] * 0.5 + p[1]) * 0.025; }
