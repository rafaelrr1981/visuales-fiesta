// La cuenta de la guía al grabar, sin cámara ni pantalla: node materia/tools/pruebas/guia.mjs
import assert from 'node:assert'; import { Vuelta, mirada } from '../../graba.js'; import { plomada } from '../../funde.js';
const G = Math.PI / 180, cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cerca = (a, b, e = 0.6) => Math.abs(((a - b + 540) % 360) - 180) < e;
// 1. giroscopio: cualquier rumbo e inclinación, con el móvil de pie y tumbado a los dos lados
for (const ang of [0, 90, 270]) for (let y = -170; y < 180; y += 35) for (const pi of [-85, -60, -30, 0.5, 25, 50]) {
  const f = [Math.sin(y * G) * Math.cos(pi * G), Math.cos(y * G) * Math.cos(pi * G), Math.sin(pi * G)], der = [Math.cos(y * G), -Math.sin(y * G), 0], up = cru(der, f), Z = f.map(v => -v), X = ang === 0 ? der : ang === 90 ? up : up.map(v => -v), Y = cru(Z, X);
  const be = Math.asin(Math.max(-1, Math.min(1, Y[2]))) / G, al = Math.atan2(-Y[0], Y[1]) / G, ga = Math.atan2(-X[2], Z[2]) / G, m = mirada(al, be, ga, ang); assert(cerca(m.yaw / G, y), `giroscopio ${ang} ${y} ${pi}: ${m.yaw / G}`); assert(Math.hypot(m.arriba[0], m.arriba[1] + Math.cos(pi * G), m.arriba[2] - Math.sin(pi * G)) < 0.01, `arriba ${ang} ${y} ${pi}: ${m.arriba}`); }
// 2. recorridos: vel en grados por segundo; pos(a) = dónde está la cámara; el objeto a 2 m
const corre = ({ vel, seg, radio = 2, luz = 110, sensor = true, r = 2, hasta = 1e9 }) => { const V = new Vuelta(), cams = []; V.sensor = sensor; let a = 0, uk = -99, t = 0; const av = new Set(); V.t0 = V.tA = 0; for (; t < seg * 1000; t += 1000 / 60) { const v = typeof vel === 'function' ? vel(t / 1000) : vel; if (Math.abs(a) < hasta) a += v / 60; if (sensor) V.mira(a * G, Math.abs(v) / 60 * G, t); if (Math.floor(t / 125) !== Math.floor((t - 17) / 125)) { if (Math.abs(a - uk) > 5) { uk = a; cams.push(-Math.sin(a * G) * radio, 0, 2 - Math.cos(a * G) * radio, Math.sin(a * G), 0, Math.cos(a * G)); } V.sigue({ r, cams, hon: 2, luz, claves: cams.length / 6 }, t); } V.pasa(t); const x = V.aviso(); if (x) av.add(x); } return { V, av: [...av], g: V.grados }; };
let x = corre({ vel: 14, seg: 28 }); console.log('vuelta tranquila', x.av, x.g); assert(x.g === 360 && x.av.join() === 'empieza,cerrada');
x = corre({ vel: -14, seg: 28 }); assert(x.g === 360 && x.V.v.every(Boolean));
x = corre({ vel: 14, seg: 28, sensor: false }); console.log('sin giroscopio', x.av, x.g); assert(x.g >= 345);
x = corre({ vel: 55, seg: 8 }); console.log('deprisa', x.av, x.g); assert(x.av.includes('prisa') && x.g < 90);
x = corre({ vel: t => t > 8 && t < 10 ? 60 : 12, seg: 40 }); console.log('un tirón', x.av, x.g); assert(x.av.includes('prisa'));
x = corre({ vel: 14, seg: 24, radio: 0.1 }); console.log('girar sin andar', x.av, x.g, x.V.paso.toFixed(2)); assert(x.av.includes('gira') && x.g < 180);
x = corre({ vel: 14, seg: 24, radio: 0.8 }); console.log('interior, andando', x.av, x.g, x.V.paso.toFixed(2)); assert(!x.av.includes('gira'));
x = corre({ vel: 14, seg: 20, luz: 25 }); assert(x.av.includes('oscuro'));
x = corre({ vel: 14, seg: 20, r: 6 }); assert(x.av.includes('perdido') && x.g < 60);
x = corre({ vel: 12, seg: 50, hasta: 230 }); console.log('falta un lado', x.av, x.g); assert(x.av.includes('falta'));
// 3. la vertical: cámaras que rodean algo mirando hacia abajo, con el pulso de una mano (balanceo) y con y sin giroscopio
let sem = 5; const azar = () => (sem = sem * 16807 % 2147483647) / 2147483647, gau = () => Math.sqrt(-2 * Math.log(azar())) * Math.cos(6.283 * azar());
const prueba = (arco, cae, bal, fijo, conG) => { const C = [], pl = [], n = 24; for (let i = 0; i < n; i++) { const y = arco * (i / (n - 1) - 0.5) * G, p = -cae * G, F = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], X0 = [-Math.cos(y), 0, Math.sin(y)], Y0 = cru(F, X0), b = (fijo + bal * gau()) * G, X = X0.map((v, k) => v * Math.cos(b) + Y0[k] * Math.sin(b)), Y = Y0.map((v, k) => v * Math.cos(b) - X0[k] * Math.sin(b)); C.push({ R: [...X, ...Y, ...F] }); pl.push(conG ? [X[1] + 0.02 * gau(), Y[1] + 0.02 * gau(), F[1] + 0.02 * gau()] : null); } const r = plomada(C, conG ? pl : null); return [Math.acos(Math.min(1, r.u[1])) / G, r.por]; };
for (const [a, c, b, f, g, max] of [[170, 15, 3, 0, 0, 2.5], [90, 15, 2, 0, 0, 3], [340, 25, 4, 3, 0, 2.5], [170, 20, 4, 6, 1, 1], [40, 20, 3, 5, 1, 1], [5, 12, 1, 0, 0, 13]]) { const [e, por] = prueba(a, c, b, f, g); console.log(`vertical: arco ${a}°, mira ${c}° abajo, balanceo ${b}°, ladeado ${f}° → ${e.toFixed(1)}° (${por})`); assert(e < max); }
console.log('informe', JSON.stringify(x.V.informe())); console.log('guía: bien');
