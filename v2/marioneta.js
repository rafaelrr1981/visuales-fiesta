// VISUALES 2 · CUERPO 3D, la marioneta: la cámara mueve el cuerpo GNM. MediaPipe (Google, Apache 2.0) da el cuerpo en metros (33 puntos),
// las manos (21 puntos cada una) y la cara (478 puntos y 52 gestos). De ahí salen los giros de las 64 juntas:
//  · cada hueso gira lo justo para apuntar hacia donde apunta en la persona, desde el giro de su padre (columna, brazos, piernas, dedos);
//  · la torsión del brazo y del muslo se elige para que el codo y la rodilla doblen sobre su bisagra; estirados, manda la anterior o el pie;
//  · la columna y el cuello se reparten el giro entre sus juntas; la cabeza sale de la cara si se ve, y si no, de orejas y nariz;
//  · los gestos de la cara pasan a los 68 de nuestra cabeza (mismos nombres que «que me imite») y la mirada gira los ojos.
// Sin nadie delante, el cuerpo respira y se balancea con la música. Con «Espejo» (cámara de delante) el cuerpo hace de tu reflejo.
import { Detector, Euro } from './skel.js';
import { CANON_V } from './facemodel.js';
import { COPIA, COPIA1 } from './cabeza.js';
import { qMul, qInv, qRot, qEje, qNor, qSlerp, qDe, qBase, v3, lim } from './cuerpo.js';
const { sub, add, k: esc, dot, cr, nor } = v3;
const ID = [0, 0, 0, 1], sua = (x, a, b) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const canon = q => q[3] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q;   // el giro de menos de media vuelta (como espera el aparejo de torsión)
const qPot = (q, s) => qSlerp(ID, canon(q), s);
const ang = q => 2 * Math.acos(lim(Math.abs(q[3]), 0, 1));
const tope = (q, mx) => { const a = ang(q); return a > mx ? qPot(q, mx / a) : q; };
// matriz de columnas → cuaternión, y base ortonormal desde un eje principal y uno secundario
const marco = (x, y) => { x = nor(x); y = nor(sub(y, esc(x, dot(x, y)))); return [x, y, cr(x, y)]; };
const desde = (T, R) => { // giro G con G·R[i] = T[i]  (G = T·Rᵀ)
  const m = (r, c) => T[0][r] * R[0][c] + T[1][r] * R[1][c] + T[2][r] * R[2][c];
  return qBase([m(0, 0), m(1, 0), m(2, 0)], [m(0, 1), m(1, 1), m(2, 1)], [m(0, 2), m(1, 2), m(2, 2)]); };
// BlazePose: impares = lado izquierdo de la persona; con espejo se cambian los lados
const CAMBIA = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 28, 27, 30, 29, 32, 31];
const DEDOS = { thumb: [1, 2, 3, 4], index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], pinky: [17, 18, 19, 20] };
const R_SIDE = [33, 133, 159, 145, 70, 105, 127, 234, 93, 50], L_SIDE = [263, 362, 386, 374, 300, 334, 356, 454, 323, 280], TOP = [10, 151, 9, 109, 338, 67, 297], BOT = [1, 2, 98, 327, 4, 5, 195];
const CV = i => [CANON_V[i * 3], CANON_V[i * 3 + 1], CANON_V[i * 3 + 2]], media = (L, f) => { let s = [0, 0, 0]; for (const i of L) s = add(s, f(i)); return esc(s, 1 / L.length); };
const CANF = marco(sub(media(L_SIDE, CV), media(R_SIDE, CV)), sub(media(TOP, CV), media(BOT, CV)));
const cambiaNombre = s => s.replace(/_(l|r)(b|t)?$/, (m, a, b) => '_' + (a === 'l' ? 'r' : 'l') + (b || '')).replace(/_(left|right)$/, (m, a) => '_' + (a === 'left' ? 'right' : 'left'));

export class Marioneta {
  constructor() { this.det = new Detector(); this.det.poseModel = 'pose_landmarker_full.task'; this.eu = new Euro(99, 1.0, 0.9); this.euM = [new Euro(63, 1.2, 0.8), new Euro(63, 1.2, 0.8)]; this.euC = new Euro(6, 1.1, 0.7);
    this.W = null; this.vis = new Float32Array(33); this.manos = [null, null]; this.manT = [0, 0]; this.cara = null; this.caraT = 0; this.gestos = {}; this.hay = 0; this.visto = -9; this.nivN = 0; this.hEst = 'off'; this.hErr = 0; this.srcT = -1; this.turno = 0; this.tw = {}; this.lengua = 0; this.boca = 0; this.estado = ''; }
  // a qué modelo y cuerpo: direcciones en reposo de cada hueso (cambian con la identidad)
  prepara(C) { const M = C.M, J = j => [C.J[j * 3], C.J[j * 3 + 1], C.J[j * 3 + 2]], ix = M.ix; this.C = C; this.M = M; this.ix = ix; this.ver = C.ver;
    this.K = [M.izq, M.arriba, M.frente]; this.R0 = [M.izq, M.arriba, M.frente];
    const d = (a, b) => nor(sub(J(ix[b]), J(ix[a]))), r = this.r = {};
    for (const s of ['left', 'right']) { r[s] = { up: d(s + '_arm', s + '_elbow'), fo: d(s + '_elbow', s + '_hand'), th: d(s + '_leg', s + '_knee'), sh: d(s + '_knee', s + '_foot'), ft: d(s + '_foot', s + '_toe_base') };
      const H = J(ix[s + '_hand']); r[s].mano = marco(sub(J(ix[s + '_hand_middle_1']), H), sub(J(ix[s + '_hand_index_1']), J(ix[s + '_hand_pinky_1'])));
      r[s].dedos = {}; for (const f in DEDOS) { const c = [1, 2, 3, 4].map(k => ix[`${s}_hand_${f}_${k}`]); if (c.some(x => x === undefined)) continue; const p = c.map(J), base = f !== 'thumb' && Math.hypot(...sub(p[0], H)) < 0.045;
        // GNM Body v4 (medido en el despliegue): el pulgar empieza en su base (c1 = CMC, como el punto 1 de MediaPipe) y los demás en el nudillo; c4 es la punta,
        // sin pesos. Si otra versión trajera los metacarpianos (c1 junto a la muñeca), c1→c2 sería muñeca→nudillo
        const mp = DEDOS[f], seg = base ? [[0, mp[0]], [mp[0], mp[1]], [mp[1], mp[2]], [mp[2], mp[3]]] : [[mp[0], mp[1]], [mp[1], mp[2]], [mp[2], mp[3]]];
        r[s].dedos[f] = { c, seg, d0: seg.map((_, k) => k < 3 ? nor(sub(p[k + 1], p[k])) : nor(sub(p[3], p[2]))) }; } }
    // altura de tobillo y punta sobre el suelo en reposo (para clavar los pies)
    this.pie = ['left', 'right'].flatMap(s => [[ix[s + '_foot'], J(ix[s + '_foot'])[1]], [ix[s + '_toe_base'], J(ix[s + '_toe_base'])[1]]]);
    this.q = Array.from({ length: M.nj }, () => [0, 0, 0, 1]); this.qt = this.q.map(q => q.slice()); this.tr = [0, 0, 0]; }
  // de las coordenadas de la cámara (x derecha, y abajo, z lejos) a los ejes del cuerpo
  aM(x, y, z, mir) { const K = this.K, X = mir ? -x : x, Y = -y, Z = -z; return [K[0][0] * X + K[1][0] * Y + K[2][0] * Z, K[0][1] * X + K[1][1] * Y + K[2][1] * Z, K[0][2] * X + K[1][2] * Y + K[2][2] * Z]; }
  // ---- detección (cuando llega un fotograma nuevo)
  // ---- detección en otro hilo (marioneta-worker.js): el dibujo no espera. Si no arranca, la de siempre (detecta)
  hilo(src, now, op) { const cfg = { modelo: op.modelo, manos: op.manos, cara: op.cara, piel: op.piel }, k = JSON.stringify(cfg);
    if (this.hEst === 'off') { try { const w = this.w = new Worker(new URL('./marioneta-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => this.oye(e.data); w.onerror = e => { console.warn('Cuerpo 3D, detector aparte', e.message || e); this.hiloMal(); }; this.hEst = 'carga'; this.hT = now; this.hK = k; w.postMessage({ tipo: 'arranca', ...cfg }); } catch (e) { this.hiloMal(); } return; }
    if (this.hEst === 'carga') { if (now - this.hT > 45000) this.hiloMal(); return; }
    if (this.hEst !== 'listo') return;
    if (k !== this.hK) { this.hK = k; this.hEst = 'carga'; this.hT = now; this.w.postMessage({ tipo: 'arranca', ...cfg }); return; }
    if (this.ocupado && now - this.ocT < 3000) return;
    const vid = typeof src.currentTime === 'number', vt = vid ? src.currentTime : now; if (vid && vt === this.srcT && now - this.at < 250) return; if (now - (this.at || 0) < 1000 / (op.ritmo || 30) - 4) return;
    this.srcT = vt; this.at = now; this.vw = src.videoWidth || src.naturalWidth || src.width; this.vh = src.videoHeight || src.naturalHeight || src.height; this.ocupado = true; this.ocT = now; const n = this.mandada = (this.mandada || 0) + 1;
    createImageBitmap(src).then(bm => this.w.postMessage({ tipo: 'mira', bm, ts: now, manos: op.manos, cara: op.cara, piel: op.piel, n }, [bm])).catch(() => { this.ocupado = false; }); }
  oye(d) { const now = performance.now();
    if (d.tipo === 'listo') { this.hEst = 'listo'; this.hDlg = d.dlg; this.hMod = d.modelo; return; }
    if (d.tipo === 'error') { console.warn('Cuerpo 3D, detector aparte:', d.msg); this.ocupado = false; if (this.hEst === 'carga' || ++this.hErr > 6) this.hiloMal(); return; }
    if (d.tipo === 'pielMolde') { this.pielF = d.f; return; }
    // solo la respuesta a la última imagen deja mandar otra: si la primera tarda más de 3 s (la gráfica compila las redes), se manda una de repuesto y, sin esto, iba siempre varias por detrás y la piel de «Tu cara» no encajaba nunca con su imagen (30-dic-2026)
    if (d.tipo !== 'visto') return; if (d.piel) this.piel = { ...d.piel, n: d.n, vez: d.piel.n }; if (d.n === this.mandada) this.ocupado = false; this.coste = (this.coste || 0) * 0.8 + d.ms * 0.2;
    if (d.wl && d.il) { this.wl = d.wl; this.il = d.il; this.pT = now; this.nuevo = true; }
    if (d.hR) { this.hR = d.hR; this.hT = now; }
    if (d.cara) { this.cara = d.cara; this.caraT = now; if (d.gestos) this.gestos = d.gestos; } }
  hiloMal() { try { this.w?.terminate(); } catch {} this.w = null; this.piel = this.pielF = null; this.hEst = 'mal'; this.ocupado = false; }
  cierra() { try { this.w?.postMessage({ tipo: 'cierra' }); } catch {} this.w = null; this.piel = this.pielF = null; this.hEst = 'off'; const D = this.det; try { D.restart(); } catch {} }
  detecta(src, now, op = {}) { const D = this.det, quiere = op.modelo || 'pose_landmarker_full.task';
    if (D.poseModel !== quiere && D.state !== 'loading' && !(quiere === 'pose_landmarker_full.task' && D.bajado)) { D.poseModel = quiere; D.restart(); }
    if (D.state === 'off') { D.init(1, false); return; }
    if (D.state === 'error') { if (D.poseModel !== 'pose_landmarker_lite.task') { D.poseModel = 'pose_landmarker_lite.task'; D.bajado = true; D.state = 'off'; } else if ((D.tries || 0) < 4 && now - D.errAt > 4000) D.init(1, false); return; }
    if (D.state !== 'ready') return; if (op.cara !== false && !D.faceState) D.initFace(1); if (!D.puede()) return;
    const vid = typeof src.currentTime === 'number', vt = vid ? src.currentTime : now; if (vid && vt === this.srcT && now - this.at < 250) return; if (now - (this.at || 0) < 1000 / (op.ritmo || 30) - 4) return; this.srcT = vt; this.at = now;
    const t0 = performance.now(), r = D.detectPose(src); this.vw = src.videoWidth || src.naturalWidth || src.width; this.vh = src.videoHeight || src.naturalHeight || src.height;
    const wl = r && r.worldLandmarks && r.worldLandmarks[0], il = r && r.landmarks && r.landmarks[0];
    if (wl && il) { this.wl = wl; this.il = il; this.pT = now; this.nuevo = true; }
    // manos y cara: si sobra tiempo, en el mismo fotograma; si no, por turnos
    const caro = (this.coste || 0) > 22; this.turno ^= 1;
    if (op.manos !== false && D.hands && (!caro || this.turno)) { const h = D.detectHands(src); if (h && h.landmarks) { this.hR = h; this.hT = now; } }
    if (op.cara !== false && D.face && (!caro || !this.turno)) { const f = D.detectFace(src); const L = f && f.faceLandmarks && f.faceLandmarks[0]; if (L) { this.cara = L; this.caraT = now; const bs = f.faceBlendshapes && f.faceBlendshapes[0]; if (bs) { const g = {}; for (const c of bs.categories) g[c.categoryName] = c.score; this.gestos = g; } } }
    this.coste = (this.coste || 0) * 0.8 + (performance.now() - t0) * 0.2; }
  // ---- un paso: devuelve los giros listos (this.q), la traslación y los gestos
  paso(P, t, dt, src, op = {}) { const C = this.C, M = this.M, ix = this.ix, now = performance.now(); if (!C) return; if (this.ver !== C.ver) this.prepara(C);
    const mir = !!op.espejo, sm = op.suave ?? 0.5; this.sinManos = op.manos === false; this.sinCara = op.cara === false;
    if (src && op.camara !== false) { if (op.hilo !== false && this.hEst !== 'mal' && typeof Worker !== 'undefined' && typeof createImageBitmap === 'function') this.hilo(src, now, op); else this.detecta(src, now, op); }
    const fresco = this.wl && now - this.pT < 700, qt = this.qt;
    this.hay += ((fresco ? 1 : 0) - this.hay) * Math.min(1, dt * (fresco ? 4 : 1.2));
    if (fresco && this.nuevo) { this.nuevo = false; const raw = new Float32Array(99), vis = this.vis;
      for (let i = 0; i < 33; i++) { const s = mir ? CAMBIA[i] : i, l = this.wl[s], m = this.aM(l.x, l.y, l.z, mir); raw[i * 3] = m[0]; raw[i * 3 + 1] = m[1]; raw[i * 3 + 2] = m[2]; vis[i] = this.il[s].visibility ?? 1; }
      const dtf = Math.max(0.016, (now - (this.ft || now - 33)) / 1000), f = this.eu.f(raw, dtf, sm); this.ft = now; let W = Array.from({ length: 33 }, (_, i) => [f[i * 3], f[i * 3 + 1], f[i * 3 + 2]]);
      // nivel: la cámara suele mirar inclinada (desde arriba, de lado) y MediaPipe da el cuerpo en sus ejes. La media lenta de «hacia arriba»
      // de la persona cuando está derecha es la inclinación de la cámara: se le quita (hasta 40°), así el cuerpo queda de pie en el suelo
      const piern = Math.min(vis[27], vis[28]) > 0.6, ab = piern ? esc(add(W[27], W[28]), 0.5) : esc(add(W[23], W[24]), 0.5), u = nor(sub(esc(add(W[11], W[12]), 0.5), ab));
      if (!this.niv) this.niv = u; const dif = Math.acos(lim(dot(u, this.niv), -1, 1)); if (dif < 0.45 || this.nivN < 20) { const k = 1 - Math.exp(-dtf / (this.nivN < 20 ? 0.3 : 4)); this.niv = nor(add(this.niv, esc(sub(u, this.niv), k))); this.nivN = (this.nivN || 0) + 1; }
      const qn = tope(canon(qDe(this.niv, this.M.arriba)), 0.7); this.W = W.map(p => qRot(qn, p));
      this.resuelve(mir, sm); this.sigue = op.sigue ?? 0; if (this.sigue) { const cx = (this.il[23].x + this.il[24].x) / 2; this.cx = (mir ? 0.5 - cx : cx - 0.5); } }
    const bai = op.baile; if (bai) { this.W = bai.W; this.vis.fill(1); this.resuelve(false, 0.2); } else if (this.hay < 0.5) this.reposo(t, P, op);   // con baile, los puntos vienen de danza.js
    // cada junta se acerca a su destino (más deprisa cuanto menos suavizado)
    const k = 1 - Math.exp(-dt * (bai ? 30 : (34 - 24 * sm) * (this.hay > 0.5 ? 1 : 0.25)));
    for (let j = 0; j < M.nj; j++) this.q[j] = canon(qSlerp(this.q[j], qt[j], k));
    // gestos de la cara
    this.cara3(mir, dt, op);
    // los pies al suelo: un paso del esqueleto sin traslación, y se sube o baja la cadera
    C.posa(this.q, [0, 0, 0]); let mn = 9; for (const [j, h] of this.pie) mn = Math.min(mn, C.junta(j)[1] - h * 0.85);
    const xz = (op.sigue ?? 0) * (this.cx || 0) * 1.4 * (this.hay > 0.5 ? 1 : 0); const zf = bai ? bai.z * 0.7 : 0, xf = bai ? bai.x * 0.7 : xz, kt = Math.min(1, dt * (bai ? 14 : 6)); for (const i of [0, 2]) this.tr[i] += (M.izq[i] * xf + M.frente[i] * zf - this.tr[i]) * kt;
    this.tr[1] += (-mn + (bai ? bai.salto : 0) - this.tr[1]) * Math.min(1, dt * (bai ? 26 : 12)); }
  // ---- de los puntos a los giros (destino)
  resuelve(mir, sm) { const W = this.W, V = this.vis, M = this.M, ix = this.ix, qt = this.qt, R0 = this.R0, r = this.r;
    const midH = esc(add(W[23], W[24]), 0.5), midS = esc(add(W[11], W[12]), 0.5), arriba = nor(sub(midS, midH)), piernas = Math.min(V[25], V[26], V[27], V[28]) > 0.55;
    const Gh = desde(marco(sub(W[23], W[24]), piernas ? nor(add(arriba, M.arriba)) : M.arriba), R0);
    const Gc = desde(marco(sub(W[11], W[12]), arriba), R0), rel = tope(canon(qMul(qInv(Gh), Gc)), 1.4), r3 = qPot(rel, 1 / 3);
    qt[0] = Gh; qt[ix.spine_1] = r3; qt[ix.spine_2] = r3; qt[ix.spine_3] = r3; const G3 = qMul(Gh, rel);
    // cabeza: de la cara si está fresca; si no, de orejas y nariz
    let Ghd = null; const now = performance.now();
    if (!this.sinCara && this.cara && now - this.caraT < 500) { const L = this.cara, vw = this.vw || 640, vh = this.vh || 480, P = i => [L[i].x * vw, -L[i].y * vh, -L[i].z * vw];
      const raw = [...sub(media(L_SIDE, P), media(R_SIDE, P)), ...sub(media(TOP, P), media(BOT, P))], f = this.euC.f(raw, 1 / 30, sm), F = marco([f[0], f[1], f[2]], [f[3], f[4], f[5]]);
      let Rc = desde(F, CANF); if (mir) Rc = [Rc[0], -Rc[1], -Rc[2], Rc[3]];   // reflejo: F·R·F con F = diag(−1, 1, 1)
      const K = this.K; Ghd = qMul(qMul(desde(K, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), Rc), qInv(desde(K, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]))); }
    else if (V[7] > 0.4 && V[8] > 0.4) { const ce = esc(add(W[7], W[8]), 0.5), F = marco(sub(W[7], W[8]), cr(nor(sub(W[0], ce)), nor(sub(W[7], W[8])))); Ghd = qMul(desde(F, R0), qEje(M.izq, 0.2)); }
    if (Ghd) { const hr = tope(canon(qMul(qInv(G3), Ghd)), 1.3); qt[ix.neck] = qPot(hr, 0.45); qt[ix.head] = qPot(hr, 0.55); }
    // brazos
    for (const [s, sh, el, wr] of [['left', 11, 13, 15], ['right', 12, 14, 16]]) { const R = r[s], Gp = G3;
      if (Math.min(V[sh], V[el], V[wr]) < 0.35) { this.relaja(s, 'brazo'); continue; }
      const d = nor(sub(W[el], W[sh])), e = nor(sub(W[wr], W[el])), Gs = qMul(qDe(qRot(Gp, R.up), d), Gp), h1 = qRot(Gs, nor(cr(R.up, M.frente)));
      const dob = Math.acos(lim(dot(d, e), -1, 1)); let th = this.tw[s + 'a'] || 0;
      if (dob > 0.1) { const n = nor(cr(d, e)), a = Math.atan2(dot(cr(h1, n), d), dot(h1, n)); th = mezAng(th, a, sua(dob, 0.1, 0.5)); } this.tw[s + 'a'] = th;
      const Ga = qMul(qEje(d, th), Gs), Ge = qMul(qDe(qRot(Ga, R.fo), e), Ga); qt[ix[s + '_shoulder']] = ID.slice(); qt[ix[s + '_arm']] = canon(qMul(qInv(Gp), Ga)); qt[ix[s + '_elbow']] = canon(qMul(qInv(Ga), Ge));
      // mano: de su detector si la hay cerca de esta muñeca; si no, de los puntos del cuerpo
      const H = this.mano(s, mir, wr); let Gm;
      if (H) { Gm = desde(marco(sub(H[9], H[0]), sub(H[5], H[17])), R.mano); }
      else { const pk = s === 'left' ? 17 : 18, ii = s === 'left' ? 19 : 20, a = esc(add(W[pk], W[ii]), 0.5); Gm = qSlerp(Ge, desde(marco(sub(a, W[wr]), sub(W[ii], W[pk])), R.mano), 0.5); }
      const qm = tope(canon(qMul(qInv(Ge), Gm)), 1.4); qt[ix[s + '_hand']] = qm; const Gmf = qMul(Ge, qm);
      for (const f in R.dedos) { const D = R.dedos[f]; let Gp2 = Gmf;
        D.c.forEach((j, k) => { if (k >= D.seg.length) { qt[j] = ID.slice(); return; } if (!H) { qt[j] = qSlerp(qt[j], ID, 0.2); return; } const [a, b] = D.seg[k], dd = nor(sub(H[b], H[a])), Gk = qMul(qDe(qRot(Gp2, D.d0[k]), dd), Gp2), ql = tope(canon(qMul(qInv(Gp2), Gk)), 1.75); qt[j] = ql; Gp2 = qMul(Gp2, ql); }); } }
    // piernas
    for (const [s, hi, kn, an, he, to] of [['left', 23, 25, 27, 29, 31], ['right', 24, 26, 28, 30, 32]]) { const R = r[s], Gp = Gh;
      if (!piernas) { this.relaja(s, 'pierna'); continue; }
      const d = nor(sub(W[kn], W[hi])), e = nor(sub(W[an], W[kn])), f = nor(sub(W[to], W[he])), Gs = qMul(qDe(qRot(Gp, R.th), d), Gp), h1 = qRot(Gs, nor(cr(R.th, esc(M.frente, -1))));
      const dob = Math.acos(lim(dot(d, e), -1, 1)), F = nor(sub(f, esc(d, dot(f, d)))), nAlt = nor(cr(d, esc(F, -1))); let n = nAlt;
      if (dob > 0.15) { const nb = nor(cr(d, e)); n = dot(nb, nAlt) > -0.2 ? nb : nAlt; }   // rodilla al revés = ruido: manda el pie
      let th = Math.atan2(dot(cr(h1, n), d), dot(h1, n)); th = mezAng(this.tw[s + 'l'] ?? th, th, 0.6); this.tw[s + 'l'] = th;
      const Gl = qMul(qEje(d, th), Gs), Gk = qMul(qDe(qRot(Gl, R.sh), e), Gl), Gf = qMul(qDe(qRot(Gk, R.ft), f), Gk);
      qt[ix[s + '_leg']] = canon(qMul(qInv(Gp), Gl)); qt[ix[s + '_knee']] = canon(qMul(qInv(Gl), Gk)); qt[ix[s + '_foot']] = tope(canon(qMul(qInv(Gk), Gf)), 1.0); qt[ix[s + '_toe_base']] = ID.slice(); } }
  // la mano de MediaPipe más cercana a esta muñeca (en la imagen), en ejes del cuerpo
  mano(s, mir, wr) { const h = this.hR, now = performance.now(); if (this.sinManos || !h || !h.landmarks || now - this.hT > 400 || !this.il) return null; const wi = this.il[mir ? CAMBIA[wr] : wr];
    let b = -1, bd = 0.12; h.landmarks.forEach((L, i) => { const d = Math.hypot(L[0].x - wi.x, L[0].y - wi.y); if (d < bd) { bd = d; b = i; } }); if (b < 0 || !h.worldLandmarks || !h.worldLandmarks[b]) return null;
    const wlm = h.worldLandmarks[b], raw = new Float32Array(63); for (let i = 0; i < 21; i++) { const m = this.aM(wlm[i].x, wlm[i].y, wlm[i].z, mir); raw[i * 3] = m[0]; raw[i * 3 + 1] = m[1]; raw[i * 3 + 2] = m[2]; }
    const f = this.euM[s === 'left' ? 0 : 1].f(raw, 1 / 30, 0.45); return Array.from({ length: 21 }, (_, i) => [f[i * 3], f[i * 3 + 1], f[i * 3 + 2]]); }
  relaja(s, que) { const qt = this.qt, ix = this.ix, M = this.M;
    if (que === 'brazo') { qt[ix[s + '_arm']] = qSlerp(qt[ix[s + '_arm']], qEje(M.frente, (s === 'left' ? -1 : 1) * 0.55), 0.15); qt[ix[s + '_elbow']] = qSlerp(qt[ix[s + '_elbow']], qEje(nor(cr(this.r[s].fo, M.frente)), 0.25), 0.15); qt[ix[s + '_hand']] = qSlerp(qt[ix[s + '_hand']], ID, 0.15); }
    else for (const j of ['_leg', '_knee', '_foot', '_toe_base']) qt[ix[s + j]] = qSlerp(qt[ix[s + j]], ID, 0.12); }
  // sin nadie: respira, se balancea al compás y deja los brazos caídos
  reposo(t, P, op) { const qt = this.qt, ix = this.ix, M = this.M, ph = op.fase ?? t * 0.5, e = op.energia ?? 0, b = Math.sin(ph * Math.PI) * (0.03 + 0.05 * e), up = M.arriba, iz = M.izq, fr = M.frente;
    qt[0] = qNor(qMul(qEje(up, Math.sin(ph * Math.PI * 0.5) * 0.12), qEje(fr, b)));
    for (const j of ['spine_1', 'spine_2', 'spine_3']) qt[ix[j]] = qEje(iz, 0.015 * Math.sin(t * 1.4));
    qt[ix.neck] = qEje(iz, 0.04 * Math.sin(ph * Math.PI * 2) * e); qt[ix.head] = qNor(qMul(qEje(fr, -b * 0.8), qEje(iz, 0.03 * Math.sin(t * 0.7))));
    for (const s of ['left', 'right']) { const sg = s === 'left' ? -1 : 1; qt[ix[s + '_arm']] = qMul(qEje(fr, sg * (0.6 + 0.05 * Math.sin(t * 1.4 + sg))), qEje(iz, 0.08)); qt[ix[s + '_elbow']] = qEje(nor(cr(this.r[s].fo, fr)), 0.3 + 0.1 * e * Math.max(0, Math.sin(ph * Math.PI + sg)));
      for (const j of ['_leg', '_knee', '_foot', '_toe_base']) qt[ix[s + j]] = ID.slice(); qt[ix[s + '_knee']] = qEje(nor(cr(this.r[s].sh, esc(fr, -1))), 0.04 + 0.06 * e * (0.5 + 0.5 * Math.sin(ph * Math.PI * 2))); } }
  // gestos: los 52 de MediaPipe → los 68 OpenXR; la lengua sale si abres mucho la boca un momento
  cara3(mir, dt, op) { const M = this.M, w = this.gw ||= new Float32Array(M.ex.length), g = this.gestos, fresco = !this.sinCara && this.cara && performance.now() - this.caraT < 600 && this.hay > 0.3;
    const T = this.gT ||= new Float32Array(M.ex.length); T.fill(0); const pon = (n, a) => { if (!mir) n = cambiaNombre(n); const i = M.ixEx[n]; if (i !== undefined) T[i] = Math.max(T[i], a); };
    if (fresco) { for (const n in g) { if (/^eyeLook/.test(n)) continue; const a = g[n], m = n.match(/^(.*)(Left|Right)$/); if (COPIA1[n]) for (const e of COPIA1[n]) pon(e, a); else if (m && COPIA[m[1]]) for (const e of COPIA[m[1]]) pon(e + (m[2] === 'Left' ? '_r' : '_l'), a * (m[1] === 'eyeBlink' ? 1.15 : 1)); }
      const jaw = g.jawOpen || 0; this.boca = jaw > 0.5 ? this.boca + dt : 0; this.lengua += ((op.lengua && this.boca > 0.3 ? 1 : 0) - this.lengua) * Math.min(1, dt * (this.boca > 0.3 ? 6 : 3)); }
    else { this.lengua *= Math.exp(-dt * 3); const p = (op.t || 0) % 4.3; if (p < 0.12) { pon('eyes_closed_l', 1); pon('eyes_closed_r', 1); } }   // sin cara: parpadea solo
    const tg = M.ixEx.tongue_out; if (tg !== undefined) T[tg] = Math.max(T[tg], this.lengua);
    const ka = 1 - Math.exp(-dt * 28), kb = 1 - Math.exp(-dt * 12); for (let i = 0; i < w.length; i++) w[i] += (T[i] - w[i]) * (T[i] > w[i] ? ka : kb);
    // mirada: gira los ojos
    const L = n => (fresco ? g[n] || 0 : 0), hz = ((L('eyeLookOutLeft') - L('eyeLookInLeft')) + (L('eyeLookInRight') - L('eyeLookOutRight'))) * 0.5, vt = (L('eyeLookUpLeft') + L('eyeLookUpRight') - L('eyeLookDownLeft') - L('eyeLookDownRight')) * 0.5;
    const yaw = (mir ? -hz : hz) * 0.45, pit = -vt * 0.35, qe = qMul(qEje(M.arriba, yaw), qEje(M.izq, pit)); for (const j of ['left_eye', 'right_eye']) if (this.ix[j] !== undefined) this.qt[this.ix[j]] = qe; }
}
function mezAng(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; }
