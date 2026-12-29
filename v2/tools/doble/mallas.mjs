// Las mallas ligeras de la cabeza (doble-mallas.bin): los mismos puntos con menos triángulos, para cuando se ve pequeña o hay muchas (multitud.js). Las hace meshoptimizer (MIT): npm i meshoptimizer
// node mallas.mjs <carpeta donde está node_modules>   Mira también cómo se mueven boca, ojos y labios, para que al gesticular no se rompan.
// Archivo: Uint32 cuántas · por cada una Uint32 índices · todos los índices seguidos en Uint16
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { MeshoptSimplifier: S } = await import(pathToFileURL(path.resolve(process.argv[2] || '.', 'node_modules/meshoptimizer/index.js')));
globalThis.fetch = async u => { const b = fs.readFileSync(fileURLToPath(String(u))); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { leeGNM, normales } = await import('../../gnm.js'); await S.ready; const M = await leeGNM(true), n = M.nv, ix = Uint32Array.from(M.idx, k => M.orig[k]), V = Float32Array.from(M.v), N = normales(M, V);
// de cada punto, su normal y a dónde lo llevan los gestos que más abren la malla
const G = [['jaw_drop'], ['eyes_closed_l', 'eyes_closed_r'], ['lip_corner_puller_l', 'lip_corner_puller_r'], ['lip_funneler_lb', 'lip_funneler_lt', 'lip_funneler_rb', 'lip_funneler_rt']], na = 3 + G.length * 3, A = new Float32Array(n * na), pe = [0.35, 0.35, 0.35];
for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) A[v * na + c] = N[v * 3 + c]; G.forEach((g, k) => { for (const e of g) { const [ip, d, q] = M.ex[M.en[e]]; for (let i = 0; i < ip.length; i++) for (let c = 0; c < 3; c++) A[ip[i] * na + 3 + k * 3 + c] += d[i * 3 + c] * q; } pe.push(9, 9, 9); });
// los ojos y los párpados aguantan más tiempo enteros; el fondo de la boca y la nuca, menos
const fija = new Uint8Array(n), L = []; for (const [t, er, op] of [[12400, 0.02, ['LockBorder']], [4600, 0.05, []], [1700, 0.2, []]]) { const [I, e] = S.simplifyWithAttributes(ix, V, 3, A, na, pe, fija, t * 3, er, op); console.log(t, '→', I.length / 3, 'triángulos ·', new Set(I).size, 'puntos · error', (e * 100).toFixed(2), '%'); L.push(Uint16Array.from(I)); }
const o = Buffer.concat([Buffer.from(Uint32Array.from([L.length, ...L.map(x => x.length)]).buffer), ...L.map(x => Buffer.from(x.buffer))]); fs.writeFileSync(fileURLToPath(new URL('../../doble-mallas.bin', import.meta.url)), o); console.log(o.length, 'bytes');
