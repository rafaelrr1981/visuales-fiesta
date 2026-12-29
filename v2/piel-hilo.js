// LA PIEL VIVA, EN EL HILO DEL DETECTOR DE CUERPO 3D (marioneta-worker.js): con los puntos de la cara que ya ha encontrado, calca la cabeza GNM justo encima (calca.js) y devuelve sus 17.821 puntos,
// para que piel-viva.js sepa qué trozo de la imagen le toca a cada trozo de piel. Se carga solo si alguien pide «Tu cara»: no hace falta otro detector.
import { leeGNM } from './gnm.js';
import { Calca, puntosDe, mm, expo } from './calca.js';
import { Molde } from './molde.js';
let L = null;
export const piel = () => L ||= leeGNM(true).then(M => { const S = puntosDe(M, 'mp'), Mo = new Molde(M, S), f = Mo.fijo(); postMessage({ tipo: 'pielMolde', f: { b: f.b, ix: f.ix, n: f.n } }, [f.b, f.ix.buffer]); let K = new Calca(M, S), mal = 0, vio = -9, ide = 0, ver = -1, F = null, x0 = null;
  // cara: 478 puntos (0-1); g: 52 gestos; W, H: tamaño de la imagen; ts: su hora
  return (cara, g, W, H, ts) => { const n = 468, p = new Float64Array(n * 2), z = new Float64Array(n); let x = 0, y = 0; for (let i = 0; i < n; i++) { p[i * 2] = cara[i].x * W; p[i * 2 + 1] = cara[i].y * H; z[i] = cara[i].z * W; x += p[i * 2] / n; y += p[i * 2 + 1] / n; } const an = Math.hypot(p[908] - p[468], p[909] - p[469], z[454] - z[234]);
    if (ts - vio > 2200 || x0 && Math.hypot(x - x0[0], y - x0[1]) > an * 1.4) { K = new Calca(M, S); ver = -1; if (vio > 0) ide++; } vio = ts; x0 = [x, y]; const o = { p, z, gestos: g }; K.paso(o, W, H); if (!isFinite(K.err) || K.err > 9) { if (++mal > 4 || !isFinite(K.err)) { K = new Calca(M, S); ver = -1; mal = 0; } return null; } mal = 0; if (K.n < 3) return null; if (K.verId !== ver) { ver = K.verId; F = Mo.forma(K.be, F); }
    const buf = Mo.hace(F, K.ps, K.mira, K.resto(o), 0.85); return { buf, A: Array.from(K.A), B: Array.from(mm(K.A, expo(...K.ro))), t: [...K.t], fx: K.f / W, fy: K.f / H, ide, err: K.err, n: K.n }; }; }).catch(e => { L = null; throw e; });
