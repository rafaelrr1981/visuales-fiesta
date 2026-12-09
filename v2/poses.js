// VISUALES 2 · POSES DE LOS JUEGOS (Imita la pose, Muro imposible, Simón dice, Foto de grupo)
// ---------- IMITA LA POSE ----------
// Cada pose es la dirección (en grados, en pantalla: 0 = derecha, 90 = abajo, −90 = arriba) de 8 segmentos: brazo y
// antebrazo del hombro que se ve a la IZQUIERDA de la pantalla, los del de la derecha, y muslo y espinilla de cada lado
// (null = da igual). Se compara por el lado de la pantalla y no por el del cuerpo: así vale igual con la cámara en espejo,
// sin espejo o de espaldas, y cada uno copia lo que ve.
export const POSES = [
  { name: '¡EN Y!', a: [-125, -120, -55, -60, 95, 92, 85, 88] },
  { name: '¡SUPERHÉROE!', a: [120, 40, -80, -92, 100, 95, 80, 85] },
  { name: '¡DISCO!', a: [125, 120, -50, -55, 95, 90, 85, 90] },
  { name: '¡AVIÓN!', a: [180, 180, 0, 0, null, null, null, null] },
  { name: '¡BÍCEPS!', a: [175, -95, 5, -85, null, null, null, null] },
  { name: '¡ESTRELLA!', a: [-150, -145, -30, -35, 115, 115, 65, 65] },
  { name: '¡ROBOT!', a: [175, 90, 5, 90, null, null, null, null] },
  { name: '¡VICTORIA!', a: [-105, -100, -75, -80, null, null, null, null] },
  { name: '¡MANOS A LA CABEZA!', a: [-140, -10, -40, -170, null, null, null, null] },
  { name: '¡KAMEHAMEHA!', a: [175, 180, 175, 180, 115, 100, 65, 80] },
  { name: '¡SALUDO!', a: [95, 95, -10, -90, null, null, null, null] },
  { name: '¡DAB!', a: [-20, -60, -35, -35, null, null, null, null] },
];
export const SEG_W = [1.2, 1, 1.2, 1, 0.45, 0.35, 0.45, 0.35];
export const RATE = [[0.86, '¡PERFECTO!', 300, '#ffe600', true], [0.72, '¡GENIAL!', 200, '#39ff14', true], [0.55, 'BIEN', 100, '#00f0ff', false], [-1, 'FALLO', 0, '#9aa4b0', false]];
export function segsOf(p) { const c = p.c, l = c[22] <= c[24], A = l ? [11, 13, 15, 23, 25, 27] : [12, 14, 16, 24, 26, 28], B = l ? [12, 14, 16, 24, 26, 28] : [11, 13, 15, 23, 25, 27];
  return [[A[0], A[1]], [A[1], A[2]], [B[0], B[1]], [B[1], B[2]], [A[3], A[4]], [A[4], A[5]], [B[3], B[4]], [B[4], B[5]]]; }
export const angDiff = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
export function segAngles(p) { const c = p.c, S = segsOf(p), out = []; for (let i = 0; i < 8; i++) { const [a, b] = S[i]; out.push(p.vis[a] > 0.45 && p.vis[b] > 0.45 ? Math.atan2(c[b * 2 + 1] - c[a * 2 + 1], c[b * 2] - c[a * 2]) * 180 / Math.PI : null); } return out; }
export function poseSim(p, pose, per) {
  const c = p.c, v = p.vis, S = segsOf(p); let sum = 0, w = 0;
  for (let i = 0; i < 8; i++) { const t = pose.a[i]; per[i] = -1; if (t == null) continue; const [a, b] = S[i], seen = v[a] > 0.45 && v[b] > 0.45;
    if (!seen) { if (i < 4) w += SEG_W[i]; continue; }
    const an = Math.atan2(c[b * 2 + 1] - c[a * 2 + 1], c[b * 2] - c[a * 2]) * 180 / Math.PI, q = Math.max(0, Math.cos(angDiff(an, t) * Math.PI / 180)); per[i] = q; sum += q * SEG_W[i]; w += SEG_W[i]; }
  return w ? sum / w : 0;
}
export function drawPoseFig(x, cx, cy, s, pose, col, k) {
  const sh = [[cx - 0.2 * s, cy - 0.22 * s], [cx + 0.2 * s, cy - 0.22 * s]], hp = [[cx - 0.12 * s, cy + 0.22 * s], [cx + 0.12 * s, cy + 0.22 * s]], L = [0.27, 0.25, 0.27, 0.25, 0.32, 0.3, 0.32, 0.3].map(f => f * s);
  const def = [100, 100, 80, 80, 95, 90, 85, 90], P = [], go = (o, i) => { const a = (pose.a[i] ?? def[i]) * Math.PI / 180; return [o[0] + Math.cos(a) * L[i], o[1] + Math.sin(a) * L[i]]; };
  P[0] = go(sh[0], 0); P[1] = go(P[0], 1); P[2] = go(sh[1], 2); P[3] = go(P[2], 3); P[4] = go(hp[0], 4); P[5] = go(P[4], 5); P[6] = go(hp[1], 6); P[7] = go(P[6], 7);
  const path = () => { x.beginPath(); x.moveTo(sh[0][0], sh[0][1]); x.lineTo(sh[1][0], sh[1][1]); x.lineTo(hp[1][0], hp[1][1]); x.lineTo(hp[0][0], hp[0][1]); x.closePath();
    for (const [o, a, b] of [[sh[0], 0, 1], [sh[1], 2, 3], [hp[0], 4, 5], [hp[1], 6, 7]]) { x.moveTo(o[0], o[1]); x.lineTo(P[a][0], P[a][1]); x.lineTo(P[b][0], P[b][1]); } };
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = s * 0.12; path(); x.strokeStyle = '#000'; x.lineWidth = s * 0.12; x.stroke(); x.shadowBlur = 0; path(); x.strokeStyle = col; x.lineWidth = s * 0.07; x.stroke();
  x.beginPath(); x.arc(cx, cy - 0.42 * s, 0.13 * s, 0, Math.PI * 2); x.fillStyle = col; x.fill(); x.lineWidth = s * 0.035; x.strokeStyle = '#000'; x.stroke(); x.restore();
}

