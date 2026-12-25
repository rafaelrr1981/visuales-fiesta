// DMX · el motor (sin pantalla ni WebGL): de cada foco, qué luz le toca en este instante, y de ahí los 512 canales y la tira.
// Los colores van en luz lineal (0-1): es como responden los LED y como se promedian bien. Lo prueba tools/dmx/motor.mjs.
export const MAXF = 4, MAXL = 300;
export const GRUPOS = [['Rojo', '#ff2a2a'], ['Verde', '#19e03a'], ['Pistacho', '#c8f02a'], ['Azul', '#2a5cff'], ['Morado', '#c02aff'], ['Turquesa', '#19e6d8'], ['Blanco', '#ffffff']];   // el color de la cápsula es el número de grupo
// qué es cada canal de un foco: d intensidad · r g b w (blanco) a (ámbar) u (ultravioleta) · e estrobo del foco · 0 siempre a cero · 1 siempre al máximo
export const FUNC = [['d', 'Intensidad'], ['r', 'Rojo'], ['g', 'Verde'], ['b', 'Azul'], ['w', 'Blanco'], ['a', 'Ámbar'], ['u', 'Ultravioleta'], ['e', 'Estrobo'], ['0', 'A cero'], ['1', 'Al máximo']];
export const PERFILES = [['rgb', 'RGB', 'rgb'], ['rgbw', 'RGBW', 'rgbw'], ['drgb', 'Intensidad + RGB', 'drgb'], ['drgbw', 'Intensidad + RGBW', 'drgbw'], ['par7', 'PAR de 7 canales', 'drgbe00'], ['par8', 'PAR de 8 canales', 'drgbwe00'], ['mio', 'A medida', '']];
export const FUENTES = [['img', 'Los visuales'], ['fuego', 'Fuego'], ['lineas', 'Líneas'], ['vid', 'Vídeo propio']];
export const MODOS = [['dope', 'Dope!'], ['paleta', 'Paleta'], ['musica', 'Música'], ['ola', 'Ola'], ['golpe', 'Golpe'], ['fijo', 'Fijo']];
export const BANDAS = [['mid', 'Medios'], ['low', 'Graves'], ['high', 'Agudos'], ['kick', 'Golpe'], ['no', 'Fijo']];
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, onda = x => 0.5 + 0.5 * Math.cos(2 * Math.PI * x);
export const lin = v => Math.pow(v, 2.2), pant = v => Math.pow(lim(v), 1 / 2.2);
export const hexLin = h => { const n = parseInt((h || '#ffffff').slice(1), 16); return [lin((n >> 16 & 255) / 255), lin((n >> 8 & 255) / 255), lin((n & 255) / 255)]; };
export const cuadro = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];   // esquinas de 0 a 1, desde arriba a la izquierda
export function focoNuevo(L) { const us = new Set(L.map(f => f.id)); let id = 1; while (us.has(id)) id++;
  // cada foco tiene su sitio (1-4) y, si están libres, sus 16 canales: el 2 empieza en el 17, el 3 en el 33…
  const cabe = d => d > 0 && d < 498 && L.every(f => d + 16 <= f.dir || d >= f.dir + Math.max(1, ancho(f))), dir = [1 + 16 * (id - 1), Math.max(0, ...L.map(f => f.dir)) + 16, 1, 17, 33, 49].find(cabe) || 1;
  return { id, tipo: 'rec', q: cuadro(0.2 * id, 0.5, 0.14, 0.2), fu: 'img', sal: 'uno', leds: 60, por: 'usb', modo: 'dope', color: '#ff2e6a', dope: true, gan: 1, sat: 1.25, sua: 0.05, blanco: 0.8, perfil: 'rgb', canales: 'rgb', dir, par: { on: false, banda: 'mid', min: 20, max: 300, ciclo: 0.5, con: 'placa' } }; }
export const cfgNueva = () => ({ v: 1, on: true, master: 1, negro: false, focos: [], grupo: 1, canal: 78, rapido: false, pot: 3 });
const num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? lim(v, a, b) : d, uno = (v, L, d) => L.some(x => x[0] === v) ? v : d;
// una configuración guardada o de un proyecto ajeno: se queda solo con lo que vale
export function repasa(c) { const o = cfgNueva(); if (!c || typeof c !== 'object') return o; o.on = c.on !== false; o.master = num(c.master, 1, 0, 1); o.negro = !!c.negro; o.grupo = Math.round(num(c.grupo, 1, 1, 7)); o.canal = Math.round(num(c.canal, 78, 1, 83)); o.rapido = !!c.rapido; o.pot = Math.round(num(c.pot, 3, 0, 3));
  for (const f of (Array.isArray(c.focos) ? c.focos : []).slice(0, MAXF)) { if (!f || typeof f !== 'object') continue; const n = focoNuevo(o.focos), p = f.par || {}; const q = Array.isArray(f.q) && f.q.length === 4 && f.q.every(e => Array.isArray(e) && e.length === 2 && e.every(v => isFinite(v))) ? f.q.map(e => [num(+e[0], 0.5, -0.5, 1.5), num(+e[1], 0.5, -0.5, 1.5)]) : n.q;
    const can = String(f.canales || 'rgb').replace(/[^drgbwaue01]/g, '').slice(0, 32) || 'rgb';
    o.focos.push({ ...n, id: Number.isInteger(f.id) && f.id > 0 && f.id <= MAXF && !o.focos.some(g => g.id === f.id) ? f.id : n.id, tipo: f.tipo === 'ctl' ? 'ctl' : 'rec', q, fu: uno(f.fu, FUENTES, 'img'), sal: f.sal === 'tira' ? 'tira' : 'uno', leds: Math.round(num(f.leds, 60, 2, MAXL)), por: f.por === 'dmx' ? 'dmx' : 'usb', modo: uno(f.modo, MODOS, 'dope'), color: /^#[0-9a-f]{6}$/i.test(f.color) ? f.color : n.color, dope: f.dope !== false, gan: num(f.gan, 1, 0, 1), sat: num(f.sat, 1.25, 0, 2.5), sua: num(f.sua, 0.05, 0, 1), blanco: num(f.blanco, 0.8, 0, 1), perfil: uno(f.perfil, PERFILES, 'rgb'), canales: can, dir: Math.round(num(f.dir, n.dir, 1, 512)),
      par: { on: !!p.on, banda: uno(p.banda, BANDAS, 'mid'), min: num(p.min, 20, 1, 300), max: num(p.max, 300, 1, 300), ciclo: num(p.ciclo, 0.5, 0.05, 0.95), con: p.con === 'foco' ? 'foco' : 'placa' } }); }
  return o; }
export const ancho = f => f.sal === 'tira' ? (f.por === 'dmx' ? f.leds * 3 : 0) : f.canales.length;   // canales DMX que ocupa
export function choques(L) { const m = new Set(), D = L.filter(f => ancho(f)); for (const f of D) { if (f.dir + ancho(f) - 1 > 512) m.add(f.id); for (const g of D) if (f !== g && f.dir < g.dir + ancho(g) && g.dir < f.dir + ancho(f)) m.add(f.id); } return m; }

export class Luces {
  constructor() { this.t = 0; this.fase = 0; this.vel = 0; this.M = new Map(); this.uni = new Uint8Array(512); this.tira = new Uint8Array(0); this.par = []; this.hasta = 1; this.est = ''; this.loc = null; }
  // los colores del preset, para luces: fuera los casi negros y los demás a plena intensidad
  colores(pal) { const k = (pal || []).join(); if (k !== this.kP || !this.P) { this.kP = k; const L = (pal || []).filter(h => Math.max(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))) > 90); this.P = (L.length ? L : ['#ff2e6a', '#ffb627', '#35d6ff', '#7f77dd']).map(h => { const c = hexLin(h), m = Math.max(...c, 1e-3); return c.map(v => v / m); }); } return this.P; }
  mem(f) { let m = this.M.get(f.id); if (!m) this.M.set(f.id, m = { e: new Float32Array(MAXL * 3), o: new Float32Array(MAXL * 3), n: 1, hz: 0, env: 0, ph: 0 }); return m; }   // e: lo leído de la imagen; o: lo que sale
  // la luz de Dope! en el punto x (0-1, de la primera luz a la última): tenue en la calma, ola que acelera en la subida, casi negro en el hueco, todo en el estallido
  dope(x, D) { const T = D.t - D.desde; switch (D.estado) {
    case 'silencio': return 0.03;
    case 'calma': return 0.07 + 0.06 * onda(x - this.t * 0.09);
    case 'subida': { const u = lim(D.u), p = onda(x - this.fase); return 0.03 + (0.3 + 0.7 * u) * p * p * p; }
    case 'hueco': return 0.008;
    case 'estallido': return Math.max(Math.exp(-T / 0.9), this.late(x, D));
    case 'pleno': return this.late(x, D);
    default: return 0.6; } }
  late(x, D) { const g = Math.exp(-3.4 * D.fase), par = (Math.floor(x * 4) + D.pulso) & 1; return 0.14 + 0.86 * g * (par ? 1 : 0.42); }
  // D = oído de Dope! ({ on, estado, t, desde, u, fase, pulso }), S = { low, mid, high, kick }, pal = colores del preset (hex)
  paso(dt, cfg, D, S, pal) {
    this.t += dt; const L = cfg.focos, N = L.length || 1, on = !!(D && D.on), P = this.colores(pal);
    const u = on && D.estado === 'subida' ? lim(D.u) : 0; this.vel += ((on && D.estado === 'subida' ? 0.35 + 6.5 * u * u : 0.35) - this.vel) * Math.min(1, dt * 6); this.fase += this.vel * dt; this.est = on ? D.estado : '';
    const golpes = on && D.bpm ? D.pulso + D.fase : this.t * 2, U = this.uni; U.fill(0); this.par.length = 0; this.hasta = 1; let nT = 0; for (const f of L) if (f.sal === 'tira' && f.por === 'usb') nT += f.leds; if (this.tira.length !== nT * 3) this.tira = new Uint8Array(nT * 3); let iT = 0;
    const todo = cfg.on && !cfg.negro ? cfg.master : 0;
    L.forEach((f, i) => { const m = this.mem(f), n = m.n = f.sal === 'tira' ? f.leds : 1, k0 = f.sua > 0.004 ? 1 - Math.exp(-dt / f.sua) : 1, kB = Math.min(1, k0 * 2.2); const cf = hexLin(f.color);
      // parpadeo: la banda elegida decide la frecuencia; por debajo de un hilo de sonido, luz fija
      const q = f.par, v = q.banda === 'no' ? 1 : lim(S ? S[q.banda] || 0 : 0); m.env += (v - m.env) * Math.min(1, dt * (v > m.env ? 30 : 9)); m.hz = q.on && m.env > 0.06 ? q.min + (q.max - q.min) * (q.banda === 'no' ? 1 : lim((m.env - 0.06) / 0.94)) : 0; m.ph = (m.ph + Math.min(m.hz, 28) * dt) % 1;   // la fase es solo para la tira por WLED, que va a los fotogramas de la app; en los focos el parpadeo exacto lo hace la placa
      for (let k = 0; k < n; k++) { const x = (i + (k + 0.5) / n) / N, j = k * 3; let r, g, b, a = 1;
        if (f.tipo === 'rec') { r = m.e[j]; g = m.e[j + 1]; b = m.e[j + 2]; const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; r = Math.max(0, y + (r - y) * f.sat); g = Math.max(0, y + (g - y) * f.sat); b = Math.max(0, y + (b - y) * f.sat); if (on && f.dope) a = this.dope(x, D); }
        else { let c = cf; switch (f.modo) {
          case 'dope': c = P[(i + Math.floor(golpes / 8)) % P.length]; a = on ? this.dope(x, D) : 0.5; break;
          case 'paleta': { const z = golpes / 4 + i + k / n, w = Math.floor(z), h = lim((z - w) * 4), A = P[(w + P.length - 1) % P.length], B = P[w % P.length]; c = [0, 1, 2].map(e => A[e] + (B[e] - A[e]) * h); break; }
          case 'musica': { const z = f.sal === 'tira' ? Math.min(2, Math.floor(k / n * 3)) : i % 3; c = [[1, 0.05, 0.16], [1, 0.47, 0.02], [0.03, 0.67, 1]][z]; a = S ? [S.low, S.mid, S.high][z] || 0 : 0; a *= a; break; }
          case 'ola': { const p = onda(x - golpes / 8); a = 0.01 + p * p * p; break; }
          case 'golpe': a = S ? lim(S.kick || 0) : 0; break; }
          r = c[0] * a; g = c[1] * a; b = c[2] * a; a = 1; if (f.dope && on && f.modo !== 'dope') a = this.dope(x, D); }
        if (this.loc && this.loc.id === f.id && this.t < this.loc.t) { r = g = b = a = 1; }   // «Localizar»: ese foco, a tope un momento
        const z = a * f.gan, O = m.o; r = lim(r * z); g = lim(g * z); b = lim(b * z); O[j] += (r - O[j]) * (r > O[j] ? kB : k0); O[j + 1] += (g - O[j + 1]) * (g > O[j + 1] ? kB : k0); O[j + 2] += (b - O[j + 2]) * (b > O[j + 2] ? kB : k0); }
      // a los canales
      const O = m.o, b8 = v => Math.round(lim(v) * todo * 255); let a = f.dir - 1;
      if (f.sal === 'tira' && f.por === 'usb') { const ap = m.hz && m.ph >= q.ciclo; for (let k = 0; k < n * 3; k++) this.tira[iT++] = ap ? 0 : b8(O[k]); return; }
      if (f.sal === 'tira') { for (let k = 0; k < n * 3 && a < 512; k++) U[a++] = b8(O[k]); if (m.hz) this.par.push({ d: f.dir - 1, n: Math.min(n * 3, 512 - f.dir + 1), hz: m.hz, ciclo: q.ciclo }); this.hasta = Math.max(this.hasta, Math.min(512, a)); return; }
      let [r, g, b] = O; const C = f.canales; let w = 0, am = 0, d = 1;
      if (C.includes('w')) { w = Math.min(r, g, b) * f.blanco; r -= w; g -= w; b -= w; } if (C.includes('a')) { am = Math.min(r, g * 2) * 0.6 * (b < 0.5 * r ? 1 : 0); r -= am * 0.4; g -= am * 0.2; }
      if (C.includes('d')) { d = Math.max(r, g, b, w, am); if (d > 0) { r /= d; g /= d; b /= d; w /= d; am /= d; } }
      // con canal de intensidad manda ella (los colores van a fondo: más finura en lo oscuro); si no, el máster va en los colores
      const T = C.includes('d') && todo > 0 ? 1 : todo, B = v => Math.round(lim(v) * T * 255), i0 = a; let p0 = -1, p1 = -1;
      for (const c of C) { if (a >= 512) break; U[a] = c === 'd' ? b8(d) : c === 'r' ? B(r) : c === 'g' ? B(g) : c === 'b' ? B(b) : c === 'w' ? B(w) : c === 'a' ? B(am) : c === 'u' ? B(Math.max(0, b - Math.max(r, g))) : c === 'e' ? (m.hz && q.con === 'foco' ? 10 + Math.round(245 * lim(m.hz / 25)) : 0) : c === '1' ? 255 : 0;
        if (C.includes('d') ? c === 'd' : 'rgbwau'.includes(c)) { if (p0 < 0) p0 = a; p1 = a; } a++; }
      if (m.hz && p0 >= 0 && !(q.con === 'foco' && C.includes('e'))) this.par.push({ d: p0, n: p1 - p0 + 1, hz: m.hz, ciclo: q.ciclo }); this.hasta = Math.max(this.hasta, Math.min(512, i0 + C.length)); });
    return this; }
}
