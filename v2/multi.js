// VISUALES 2 · MULTI: el realizador de la fiesta (lo pidió y lo definió el usuario, 29-dic-2026). Cada capa con la cámara de un amigo (QR) es una cámara; aquí se decide cuál está en el aire. Sin pantalla ni gráfica: se prueba en node.
//  · Secuencia: N pasos que se repiten. SIEMPRE se cambia una cámara por otra: nunca dos pasos seguidos con la misma, tampoco al volver del último al primero.
//  · Random: sortea el patrón y ese patrón se repite. · Director: no sigue pasos; mira las cámaras (gente, brazos arriba, movimiento) y la canción, y decide a cuál, cuándo y por cuánto tiempo.
//  · Lo que se corta pasa antes por «prepara»: la capa que va a entrar se dibuja unos fotogramas sin que se vea, para que nunca entre en negro.
export const PASOS = ['Sin transición', 'Datamosh', 'Derretido', 'Latigazo', 'Por la luz', 'Rodajas', 'Atravesar', 'Quemado', 'Granos', 'Mezcla'], DUR = [0, 1.7, 1.5, 0.5, 1.0, 0.8, 0.75, 1.3, 1.9], MEZCLA = 9;
export const DE_SERIE = { on: false, dir: false, azar: false, paso: 0, seg: 6, n: 8, trT: 1, nervio: 0.5, compas: true, entra: true, pat: [], mio: false, pm: 0 };
const PREPARA = 1.6;   // segundos antes del cambio en que se empieza a preparar la siguiente
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mez = (a, b, k) => a + (b - a) * k;

export class Multi {
  constructor(o = {}, azar = Math.random) { this.r = azar; this.o = { ...DE_SERIE, ...o, on: !!o.on }; this.o.pat = [...(this.o.pat || [])]; this.V = []; this.M = new Map(); this.act = null; this.ant = null; this.k = 1; this.tr = 0; this.t = 0; this.t0 = 0; this.p = 0; this.pend = null; this.fija = null; this.E = 0.4; this.dur = 5; this.por = ''; this.lv0 = 0; this.uG = -9; this.est = ''; this.n = 0; this.espera = false; this.fut = null; this.R = { previo: PREPARA, tope: 5, min: [3.4, 0.9], max: [17, 4.6], e: 0.7, m: 0.55, adelanta: false }; }   // R: el ritmo de Multi; la Pila lleva el suyo (pila-ui.js)
  // ---------- los pasos ----------
  // el patrón se guarda como números de cámara (0 = la primera), así vale aunque entren o salgan amigos
  // si entra o se va alguien, el orden se rehace para que todos salgan, menos cuando el usuario ha elegido las casillas a mano (`mio`)
  patron() { const o = this.o, m = Math.max(1, this.V.length); if (m !== o.pm && !o.mio && this.V.length) { const p = this.p; if (o.azar) this.sortea(); else this.ordena(); this.p = p % o.n; } while (o.pat.length < o.n) o.pat.push(o.azar ? this.otra(o.pat.at(-1), m) : o.pat.length % m); return o.pat.slice(0, o.n); }
  otra(no, m, no2) { if (m < 2) return 0; const L = []; for (let i = 0; i < m; i++) if (i !== no && i !== no2) L.push(i); return L.length ? L[this.r() * L.length | 0] : (no + 1) % m; }
  ordena() { const m = Math.max(1, this.V.length), n = this.o.n; this.o.pm = m; this.o.mio = false; this.o.azar = false; this.o.pat = Array.from({ length: n }, (_, i) => i % m); if (m > 2 && n > 1 && this.o.pat[n - 1] === this.o.pat[0]) this.o.pat[n - 1] = this.otra(this.o.pat[n - 2], m, this.o.pat[0]); this.p = 0; }
  sortea() { const m = Math.max(1, this.V.length), n = this.o.n, P = []; this.o.pm = m; this.o.mio = false; for (let i = 0; i < n; i++) P.push(i === n - 1 && i ? this.otra(P[i - 1], m, P[0]) : this.otra(P[i - 1], m)); this.o.pat = P; this.o.azar = true; this.p = 0; }
  // tocar una casilla: la cámara siguiente que no sea la de los pasos vecinos
  casilla(i) { const m = this.V.length, P = this.patron(), n = P.length; if (m < 3 || i >= n) return false; const a = P[(i - 1 + n) % n] % m, b = P[(i + 1) % n] % m; for (let k = 1; k <= m; k++) { const q = (P[i] + k) % m; if (n > 1 && (q === a || q === b)) continue; this.o.pat[i] = q; this.o.mio = true; return true; } return false; }
  pasos(n) { this.o.n = Math.round(lim(n, 2, 16)); if (!this.o.mio) this.o.pm = 0; this.o.pat.length = Math.min(this.o.pat.length, this.o.n); this.patron(); if (this.p >= this.o.n) this.p = 0; }
  // qué cámara toca en el paso p. Si la del patrón es la que ya se ve, la siguiente que sea distinta
  toca(p) { const P = this.patron(), m = this.V.length; if (!m) return null; let i = (P[p % P.length] ?? 0) % m; for (let k = 0; k < m; k++) { const c = this.V[(i + k) % m]; if (this.vale(c)) return c; } return null; }
  // ¿se puede entrar en ella? Viva y con otra cámara que la que está en el aire (dos capas pueden llevar la misma)
  vale(c) { const a = this.de(this.act); return c && c.vivo && c.id !== this.act && (!a || c.sel !== a.sel || !this.V.some(q => q.vivo && q.sel !== a.sel)); }
  de(id) { return this.V.find(c => c.id === id) || null; }

  // ---------- cortar ----------
  // pide una cámara: entra en cuanto está preparada (y, si se corta al compás, con el golpe)
  pide(id, paso, por = '', ya = false) { const c = this.de(id); if (!c || id === this.act || !c.vivo) return; this.pend = { id, paso, por, t: this.t, n: 0, ya }; }
  urge() { const q = this.pend; return !!q && (q.n < 3 || this.t > (q.hora || 0) - 0.12); }
  preparada(id) { if (this.pend?.id === id) this.pend.n++; }
  corta() { const q = this.pend; this.pend = null; let paso = q.paso ?? this.o.paso; if (paso === MEZCLA) paso = this.elige(); this.ant = this.act; this.act = q.id; this.tr = this.ant ? paso : 0; this.k = this.tr ? 0 : 1; this.t0 = this.t; this.por = q.por; this.lado = this.r() < 0.5 ? -1 : 1; this.sem = this.r(); this.n++; const m = this.M.get(q.id); if (m) m.uso = this.t; const i = this.V.findIndex(c => c.id === q.id); if (q.p != null) this.p = q.p; else if (!this.o.dir) { const P = this.patron(); for (let k = 1; k <= P.length; k++) if (P[(this.p + k) % P.length] % this.V.length === i) { this.p = (this.p + k) % P.length; break; } } }
  // Mezcla: el paso va con el momento de la canción
  elige() { const e = this.est, L = e === 'estallido' ? [7, 5, 6, 8] : e === 'subida' ? [0, 3, 0, 6] : e === 'calma' || e === 'hueco' ? [4, 2, 1, 8] : [1, 3, 5, 6, 0, 1, 4, 2, 8, 7]; let q = this.uT; for (let i = 0; i < 4 && q === this.uT; i++) q = L[this.r() * L.length | 0]; return this.uT = q; }
  dura() { return (DUR[this.tr] || 0) * this.o.trT; }
  // dejar una fija (o soltarla)
  clava(id) { this.fija = this.fija === id ? null : id; if (this.fija && this.fija !== this.act) this.pide(this.fija, undefined, 'La has dejado fija', true); }

  // ---------- un fotograma ----------
  // V: cámaras [{ id, sel, nombre, vivo }] en orden; lv: niveles; oi: el oído de Dope! o null
  paso(dt, V, lv, oi) { this.t += dt; const o = this.o, t = this.t, golpe = lv[3] > 0.5 && this.lv0 <= 0.5; this.lv0 = lv[3]; if (golpe) this.uG = t; const musica = t - this.uG < 2.2; this.V = V; if (this.fija && !this.de(this.fija)) this.fija = null; if (this.act && !this.de(this.act)) this.act = null; if (this.ant && !this.de(this.ant)) { this.ant = null; this.k = 1; }
    if (this.k < 1 && !this.espera) { this.k = Math.min(1, this.k + dt / Math.max(0.05, this.dura())); if (this.k >= 1) this.ant = null; }
    const e = oi && oi.estado !== 'silencio' && oi.estado !== 'escucha' ? oi.estado : '', nuevo = e !== this.est; this.est = e;
    let mv = 0, n = 0; for (const c of V) { const m = this.M.get(c.id); if (m && c.vivo) { mv += m.mov; n++; } } mv = n ? mv / n : 0; const En = e === 'estallido' ? 1 : e === 'pleno' ? 0.5 + 0.45 * oi.I : e === 'subida' ? 0.4 + 0.5 * oi.u : e === 'hueco' ? 0.15 : e === 'calma' ? 0.15 : lim(0.5 * lv[0] + 0.3 * lv[1] + 0.3 * lv[2]); this.E += (lim(this.R.e * En + this.R.m * mv) - this.E) * (1 - Math.exp(-dt * 0.9));
    const vivas = V.filter(c => c.vivo), a = this.de(this.act), T0 = t - this.t0; if (this.pend && !this.de(this.pend.id)?.vivo) this.pend = null;
    if (this.pend) { const q = this.pend, w = t - Math.max(q.t, q.hora || 0); if (w >= 0 && (q.n >= 3 || t - q.t > this.R.tope) && (q.ya || !o.compas || !musica || golpe || w > 0.55)) this.corta(); return; }
    if (!o.on) return;
    if (!vivas.length) return;
    // nadie en el aire, o su cámara se ha caído: entra otra sin esperar
    if (!a || !a.vivo) { const c = a ? vivas.find(q => q.sel !== a.sel) || vivas[0] : vivas[0]; const q = a ? null : this.toca(0) || c, z = q || c; if (z.id !== this.act) { this.pide(z.id, 0, a ? 'Se ha caído ' + a.nombre : '', true); if (!a) this.pend.n = 3; if (q && !o.dir) this.pend.p = 0; } return; }
    if (this.fija) { if (this.fija !== this.act) this.pide(this.fija, undefined, 'La has dejado fija', true); return; }
    if (!vivas.some(c => this.vale(c))) return;
    if (o.dir) return this.dirige(vivas, T0, oi, nuevo, golpe, musica);
    const S = Math.max(0.2, a.seg || o.seg); if (T0 < S - this.R.previo) return; const p = (this.p + 1) % this.patron().length, c = this.toca(p); if (c) { this.pide(c.id, undefined, ''); if (this.pend) { this.pend.p = p; this.pend.hora = this.t0 + S - (o.compas && musica ? 0.3 : 0); } } }

  // ---------- el director ----------
  // lo que ha visto multi-worker.js en una cámara: mov (0-1), n (personas), br (0-1: cuántas con los brazos arriba), cerca (0-1), luz, vib (cámara sacudida)
  ve(id, d) { const t = this.t; let m = this.M.get(id); if (!m) this.M.set(id, m = { mov: 0, lar: 0.15, n: 0, br: 0, brN: 0, brT: -99, brX: -99, cerca: 0, luz: 0.4, vib: 0, man: 0, uso: -99, t }); const dt = Math.min(1, t - m.t); m.t = t; if (d.mov != null) { m.mov += (d.mov - m.mov) * (d.mov > m.mov ? 0.45 : 0.2); m.lar += (d.mov - m.lar) * Math.min(1, dt / 12); m.luz += (d.luz - m.luz) * 0.3; m.vib += ((d.vib || 0) - m.vib) * 0.3; m.man += ((d.man || 0) - m.man) * 0.4; } if (d.per != null) { m.n += (d.per - m.n) * 0.6; m.cerca += (d.cerca - m.cerca) * 0.5; m.br += (d.br - m.br) * 0.6; m.brN = d.br > 0.25 ? m.brN + 1 : 0; if (m.brN) m.brU = t; if (m.brN === 2) m.brT = t; } }
  // lo interesante que es ahora mismo (0-2, más o menos) y por qué
  valor(c) { const m = this.M.get(c.id); if (!m) return [0.3 + 0.2 * this.r(), 'Toca cambiar']; const mo = lim(0.55 * m.mov / 0.45 + 0.45 * lim(m.mov / (m.lar + 0.05) - 0.6)), ge = Math.max(lim(m.n / 5), lim((m.man - 0.15) * 1.6)), br = m.brN >= 2 ? 0.6 + 0.4 * lim(m.br) : 0, esp = lim((this.t - m.uso) / 25), L = [[0.85 * mo, 'Más movimiento'], [0.5 * ge, m.n > 1.5 ? Math.round(m.n) + ' personas' : m.man > 0.4 ? 'Mucha gente moviéndose' : 'Hay gente'], [1.5 * br, 'Brazos arriba'], [0.25 * m.cerca, 'Alguien cerca'], [0.45 * esp, 'Hacía rato que no salía']]; let s = 0, x = L[0]; for (const q of L) { s += q[0]; if (q[0] > x[0]) x = q; } return [s - (m.luz < 0.05 ? 0.7 : 0) - 0.4 * m.vib + 0.12 * this.r(), x[1]]; }
  dirige(V, T0, oi, nuevo, golpe, musica) { const N = this.o.nervio, min = mez(...this.R.min, N), max = mez(...this.R.max, N), t = this.t; if (this.uD !== this.n) { this.uD = this.n; const m = this.M.get(this.act), bz = m && m.brN >= 2; this.dur = mez(max, min * 1.5, lim(this.E)) * (0.8 + 0.4 * this.r()) * (m ? 0.75 + 0.6 * lim(this.valor(this.de(this.act))[0] / 1.4) : 1); if (bz) this.dur = Math.max(this.dur, 3.2 + 3.5 * m.br + 2 * this.E); }   // cuánto se queda: más si allí está pasando algo
    const mejor = () => { let q = null, v = -9, w = ''; for (const c of V) if (this.vale(c)) { const [s, p] = this.valor(c); if (s > v) { v = s; q = c; w = p; } } return [q, v, w]; };
    // en la subida ya se va preparando la que entrará en el estallido: si se empezara entonces, llegaría tarde
    if (this.R.adelanta && this.est === 'subida' && !this.fut) { const E = this.E; this.E = 1; const [c] = mejor(); this.E = E; if (c) this.fut = c.id; } else if (this.est !== 'subida' && this.est !== 'hueco' && this.est !== 'estallido') this.fut = null;
    if (this.est === 'hueco') return;
    // alguien levanta los brazos: esa cámara pasa a ser la principal ya. Luego descansa un rato, para que no mande siempre la misma
    let b = null; for (const c of V) { const m = this.M.get(c.id); if (this.vale(c) && m && m.brN >= 2 && t - m.brX > 9 && (!b || m.br > b.br)) b = { c, br: m.br, m }; } const ma = this.M.get(this.act), mios = ma && ma.brN >= 2 && T0 < 7; if (b && !mios && T0 > min * 0.55) { b.m.brX = t; this.pide(b.c.id, undefined, 'Brazos arriba'); return; }
    if (nuevo && this.est === 'estallido' && T0 > 0.4) { const [c] = mejor(), f = this.de(this.fut), z = f && this.vale(f) ? f : c; this.fut = null; if (z) this.pide(z.id, undefined, '¡Drop!', true); return; }
    let d = this.dur * (this.est === 'subida' ? 1 - 0.65 * (oi?.u || 0) : 1); if (this.por === 'Brazos arriba' && t - (ma?.brU ?? -9) > 1.3) d = Math.min(d, min * 1.4); /* ya los han bajado */ if (T0 < min) return; const [c, v, w] = mejor(); if (!c) return; if (T0 >= d) this.pide(c.id, undefined, w); else if (v > this.valor(this.de(this.act))[0] + 0.75) this.pide(c.id, undefined, w); }

  estado() { const { on, dir, azar, paso, seg, n, trT, nervio, compas, entra, pat, mio, pm } = this.o; return { mio, pm, on, dir, azar, paso, seg, n, trT, nervio, compas, entra, pat: pat.slice(0, n) }; }
}
