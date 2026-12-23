// Pálpito, la cocina: recibe de cada fotograma las dos pasadas de la red, la imagen y el movimiento, y devuelve el fotograma acabado y comprimido (dos más tarde: espera a los siguientes para promediar)
import * as N from './palpito-nucleo.js';
let c = null, fila = null, hist = null, L = [], ln = null, lp = null;
const luz = (px, n) => { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255; return y; };
const aprieta = async u => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
async function acaba(o) { const { W, H, w, h, fw, fh } = c, k = L.findIndex(q => q.i === o.i), q = L[k], y = q.y; L = L.filter(z => z.i > o.i); const g = N.afina(o.d, w, h, y, W, H, fila.R), ra = N.rasgos(y, W, H);
  if (!c.lo) { const [a, b] = N.trozos(g, [.004, .996]), R = b - a; c.lo = a - R * .35; c.hi = b + R * .7; hist = new Float64Array(1024); } const e = 1023.99 / (c.hi - c.lo); for (let i = 0; i < g.length; i += 5) hist[N.lim(Math.floor((g[i] - c.lo) * e), 0, 1023)]++;
  // el movimiento va con el fotograma del que sale: el de después lo trae
  const F = q.sig || new Uint8Array(fw * fh * 5).fill(128); const b = await aprieta(N.empaca(g, ra, W, H, c.lo, c.hi, F, fw, fh)); postMessage({ t: 'hecho', i: o.i, b }, [b.buffer]); }
const mov = (f, m, rw, rh) => { const { fw, fh } = c, F = new Uint8Array(fw * fh * 5); for (let k = 0; k < 5; k++) { const e = N.escala(k < 4 ? f.subarray(k * rw * rh, (k + 1) * rw * rh) : m, rw, rh, fw, fh), t = k % 2 ? rh : rw; for (let i = 0; i < e.length; i++) if (k < 4) { const z = e[i] / t; F[i * 4 + k] = 128 + Math.round(Math.sign(z) * Math.sqrt(Math.min(1, Math.abs(z) / .25)) * 127); } else F[fw * fh * 4 + i] = N.lim(e[i]) * 255; } return F; };
let cadena = Promise.resolve(); onmessage = ({ data: m }) => { cadena = cadena.then(() => paso(m)).catch(e => postMessage({ t: 'error', e: String(e?.message || e) })); };
async function paso(m) {
  if (m.t === 'abre') { c = m; fila = new N.Fila(m.w, m.h); L = []; hist = null; return; }
  if (m.t === 'cuadro') { const { W, H, w, h } = c, y = luz(m.px, W * H), J = m.D2 ? N.junta(m.D1, m.w1, m.h1, m.D2, m.w2, m.h2) : m.D1, a = m.D2 ? [m.w2, m.h2] : [m.w1, m.h1], d = N.escala(J, a[0], a[1], w, h), yb = N.escala(y, W, H, w, h);
    if (m.f && L.length) L.at(-1).sig = mov(m.f, m.m, m.rw, m.rh); L.push({ i: m.i, y }); const o = fila.pon(d, yb, m.f ? new N.Flujo(m.f, m.rw, m.rh) : null); if (o) await acaba(o); postMessage({ t: 'visto', i: m.i }); return; }
  if (m.t === 'fin') { for (const o of fila.resto()) await acaba(o); postMessage({ t: 'fin', curva: [...N.reparto(hist)].map(v => +v.toFixed(4)) }); } }
