// la marioneta sin navegador: puntos de MediaPipe sacados de una postura conocida del propio cuerpo → ¿la copia? (y en espejo, ¿el reflejo?)
globalThis.self = globalThis; globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem: () => {} }; globalThis.location = { href: 'http://x/v2/' };
const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib');
const V2 = new URL('../../', import.meta.url).pathname;
const { parsea, Cuerpo, qEje, qMul, v3 } = await import(V2 + 'cuerpo.js'); const { Marioneta } = await import(V2 + 'marioneta.js');
let b = gunzipSync(readFileSync(V2 + 'lib/body/cuerpo.bin.gz')); const M = parsea(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const ix = M.ix, iz = M.izq, up = M.arriba, fr = M.frente;
function prueba(nombre, giros, espejo) {
  const C = new Cuerpo(M), q = Array.from({ length: M.nj }, () => [0, 0, 0, 1]); for (const [n, e, a] of giros) q[ix[n]] = qEje(e, a); C.posa(q, [0, 0, 0]);
  const J = n => C.junta(ix[n]), mh = v3.k(v3.add(J('left_leg'), J('right_leg')), 0.5);
  const aMP = p => { const d = v3.sub(p, mh); return { x: v3.dot(d, iz), y: -v3.dot(d, up), z: -v3.dot(d, fr), visibility: 1 }; };
  const L = Array(33).fill(null), pon = (i, p) => { L[i] = p; };
  const cab = J('head'), nariz = v3.add(cab, v3.add(v3.k(fr, 0.1), v3.k(up, 0.05)));
  pon(0, nariz); for (const i of [1, 2, 3, 4, 5, 6, 9, 10]) pon(i, nariz); pon(7, v3.add(cab, v3.add(v3.k(iz, 0.075), v3.k(up, 0.05)))); pon(8, v3.add(cab, v3.add(v3.k(iz, -0.075), v3.k(up, 0.05))));
  for (const [s, o] of [['left', 1], ['right', 0]]) { const k = o ? 0 : 1; pon(11 + k, J(s + '_arm')); pon(13 + k, J(s + '_elbow')); pon(15 + k, J(s + '_hand')); pon(17 + k, J(s + '_hand_pinky_1')); pon(19 + k, J(s + '_hand_index_1')); pon(21 + k, J(s + '_hand_thumb_2'));
    pon(23 + k, J(s + '_leg')); pon(25 + k, J(s + '_knee')); pon(27 + k, J(s + '_foot')); pon(29 + k, v3.sub(J(s + '_foot'), v3.k(fr, 0.05))); pon(31 + k, J(s + '_toe_base')); }
  // con espejo, la cámara ve a la persona al revés: sus puntos «izquierdos» están donde nuestro cuerpo tiene los derechos
  let wl = L.map(aMP);   // MediaPipe mira la imagen de la cámara tal cual: el espejo lo pone la marioneta
  const il = wl.map(p => ({ x: 0.5 + p.x * 0.4, y: 0.5 + p.y * 0.4, visibility: 1 }));
  const C2 = new Cuerpo(M), mar = new Marioneta(); mar.prepara(C2); mar.det = { state: 'ready', faceState: 'ready' };
  let t = 0; for (let f = 0; f < 120; f++) { t += 1 / 60; mar.wl = wl; mar.il = il; mar.pT = performance.now(); mar.nuevo = true; mar.paso({}, t, 1 / 60, null, { espejo, suave: 0.5 }); }
  C2.posa(mar.q, [0, 0, 0]); const K = n => C2.junta(ix[n]);
  const dir = (C_, a, c) => v3.nor(v3.sub(C_.junta(ix[c]), C_.junta(ix[a])));
  const refl = v => [v[0] - 2 * v3.dot(v, iz) * iz[0], v[1] - 2 * v3.dot(v, iz) * iz[1], v[2] - 2 * v3.dot(v, iz) * iz[2]];
  const lados = espejo ? { left: 'right', right: 'left' } : { left: 'left', right: 'right' };
  let peor = 0, txt = [];
  for (const [a, c] of [['_arm', '_elbow'], ['_elbow', '_hand'], ['_leg', '_knee'], ['_knee', '_foot']]) for (const s of ['left', 'right']) {
    const real = dir(C, s + a, s + c), esperado = espejo ? refl(real) : real, sale = dir(C2, lados[s] + a, lados[s] + c), ang = Math.acos(Math.min(1, v3.dot(esperado, sale))) * 180 / Math.PI; peor = Math.max(peor, ang); txt.push(`${s}${a}→${ang.toFixed(1)}°`); }
  console.log(`${nombre}${espejo ? ' (espejo)' : ''}: peor ${peor.toFixed(1)}°  ` + txt.join(' '));
}
const P1 = [['left_arm', fr, 1.3], ['left_elbow', v3.nor(v3.cr(v3.nor(v3.sub([M.jp[ix.left_hand*3], M.jp[ix.left_hand*3+1], M.jp[ix.left_hand*3+2]], [M.jp[ix.left_elbow*3], M.jp[ix.left_elbow*3+1], M.jp[ix.left_elbow*3+2]])), fr)), 0.9], ['right_arm', iz, -0.6], ['right_knee', v3.nor(v3.cr([0, -1, 0], v3.k(fr, -1))), 0.6], ['right_leg', iz, -0.5]];
prueba('brazo izquierdo arriba, pierna derecha doblada', P1, false); prueba('brazo izquierdo arriba, pierna derecha doblada', P1, true);
prueba('reposo', [], false);
