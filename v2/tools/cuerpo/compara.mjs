// Mide cuánto se aparta cuerpo.js del código de Google (referencia.py) en las mismas posturas. Lo corre el despliegue con el modelo de verdad.
//   node compara.mjs <cuerpo.bin.gz> <ref.json>      → sale con error si la media pasa de 3 mm o alguna junta de 0,5 mm (eso sería un fallo de las cuentas, no de redondeo)
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parsea, Cuerpo, deHueso } from '../../cuerpo.js';
const [, , fb, fr] = process.argv; let b = readFileSync(fb); if (b[0] === 31 && b[1] === 139) b = gunzipSync(b);
const M = parsea(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), R = JSON.parse(readFileSync(fr, 'utf8')), C = new Cuerpo(M), out = new Float32Array(M.nv * 3);
let peor = 0, suma = 0, n = 0, jpeor = 0;
for (const c of R.casos) { C.identidad([...c.zs, ...c.zb, ...c.zf]); const q = c.rot.map((r, j) => deHueso(M, j, r)); C.posa(q, c.tr); C.cpu(out);
  let cp = 0, cs = 0, cn = 0; c.v.forEach((v, k) => { const i = k * c.paso, d = Math.hypot(out[i * 3] - v[0], out[i * 3 + 1] - v[1], out[i * 3 + 2] - v[2]); cp = Math.max(cp, d); cs += d; cn++; });
  c.j.forEach((v, j) => { const p = C.junta(j); jpeor = Math.max(jpeor, Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2])); });
  console.log(`postura: media ${(cs / cn * 1000).toFixed(3)} mm, máxima ${(cp * 1000).toFixed(3)} mm`); peor = Math.max(peor, cp); suma += cs; n += cn; }
const media = suma / n * 1000; console.log(`Cuerpo 3D contra Google: media ${media.toFixed(3)} mm, máxima ${(peor * 1000).toFixed(3)} mm, juntas ${(jpeor * 1000).toFixed(3)} mm (${M.nv} vértices)`);
if (media > 3 || jpeor * 1000 > 0.5) { console.log('::error::Cuerpo 3D no cuadra con el código de Google'); process.exit(1); }
if (peor * 1000 > 10) console.log('::warning::Cuerpo 3D: algún vértice se aparta más de 1 cm (los 4 pesos más fuertes no bastan ahí)');
