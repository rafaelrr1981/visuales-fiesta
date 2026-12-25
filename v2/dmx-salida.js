// DMX · la salida: la placa RF-Nano (radio a las cápsulas) y la tira LED con WLED, las dos por USB, y la grabadora del programa de la placa.
// En el ordenador se usa Web Serial. En Android, Chrome no lo tiene: WebUSB con el chip CH340 que llevan estas placas.
const espera = ms => new Promise(r => setTimeout(r, ms));
export const hayUSB = () => typeof navigator !== 'undefined' && ('serial' in navigator || 'usb' in navigator);
const CH = 0x1a86, FIL = [CH, 0x0403, 0x10c4, 0x2341, 0x303a].map(v => ({ usbVendorId: v }));

// ---------- puerto por Web Serial ----------
class Serie { constructor(p) { this.p = p; this.oye = null; this.fin = null; }
  get clave() { const i = this.p.getInfo?.() || {}; return i.usbVendorId + ':' + i.usbProductId; }
  async abre(baud) { this.cerrando = false; await this.p.open({ baudRate: baud, bufferSize: 4096 }); this.w = this.p.writable.getWriter(); this.bucle(); }
  async bucle() { while (this.p.readable && !this.cerrando) { this.r = this.p.readable.getReader(); try { for (;;) { const { value, done } = await this.r.read(); if (done) break; this.oye?.(value); } } catch { break; } finally { try { this.r.releaseLock(); } catch {} } } if (!this.cerrando) this.fin?.(); }
  // si el cable va lleno se salta el cuadro: vale más el siguiente que acumular retraso
  manda(b, segura) { if (!this.w || !segura && this.w.desiredSize <= 0) return false; this.w.write(b).catch(() => {}); return true; }
  senales(dtr, rts) { return this.p.setSignals({ dataTerminalReady: dtr, requestToSend: rts }); }
  async cierra() { this.cerrando = true; try { await this.r?.cancel(); } catch {} try { await this.w?.close(); } catch {} try { this.w?.releaseLock(); } catch {} this.w = null; await espera(20); try { await this.p.close(); } catch {} } }

// ---------- puerto por WebUSB: el CH340 hablado a mano (los registros son los del controlador ch341 de Linux) ----------
export function divisor340(baud) { const C = 48e6, k = (ps, f) => 1 << (12 - 3 * ps - f); let ps = 3, f = 1; for (; ps > 0; ps--) if (baud > C / (k(ps, 1) * 512)) break; let d = k(ps, f), n = Math.floor(C / (d * baud)); if (n < 9 || n > 255) { n = n >> 1; d *= 2; f = 0; } if (n < 2) n = 2; if (16 * C / (d * n) - 16 * baud >= 16 * baud - 16 * C / (d * (n + 1))) n++; if (f && n % 2 === 0) { n /= 2; f = 0; } return (256 - n) << 8 | f << 2 | ps; }
class Usb340 { constructor(d) { this.d = d; this.oye = null; this.fin = null; this.q = 0; }
  get clave() { return this.d.vendorId + ':' + this.d.productId; }
  out(req, v, i) { return this.d.controlTransferOut({ requestType: 'vendor', recipient: 'device', request: req, value: v, index: i }); }
  async abre(baud) { const d = this.d; this.cerrando = false; if (!d.opened) await d.open(); if (!d.configuration) await d.selectConfiguration(1); const it = d.configuration.interfaces[0]; if (!it.claimed) await d.claimInterface(it.interfaceNumber); this.it = it.interfaceNumber; const E = it.alternate.endpoints.filter(e => e.type === 'bulk'); this.ei = E.find(e => e.direction === 'in').endpointNumber; this.eo = E.find(e => e.direction === 'out').endpointNumber;
    await this.out(0xa1, 0, 0); await this.out(0x9a, 0x1312, divisor340(baud) | 0x80); await this.out(0x9a, 0x2518, 0xc3); await this.senales(true, true); this.bucle(); }
  async bucle() { while (!this.cerrando) { try { const r = await this.d.transferIn(this.ei, 64); if (r.data?.byteLength) this.oye?.(new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength)); if (r.status === 'stall') await this.d.clearHalt('in', this.ei); } catch { break; } } if (!this.cerrando) this.fin?.(); }
  manda(b, segura) { if (!segura && this.q > 2) return false; this.q++; this.d.transferOut(this.eo, b).catch(() => {}).finally(() => { this.q--; }); return true; }
  senales(dtr, rts) { return this.out(0xa4, ~((dtr ? 0x20 : 0) | (rts ? 0x40 : 0)) & 0xffff, 0); }
  async cierra() { this.cerrando = true; try { await this.d.releaseInterface(this.it); } catch {} try { await this.d.close(); } catch {} } }
// pedir un puerto (tiene que salir de un toque) o recuperar uno ya permitido
export async function pide() { if ('serial' in navigator) return new Serie(await navigator.serial.requestPort({ filters: FIL })); if ('usb' in navigator) return new Usb340(await navigator.usb.requestDevice({ filters: [{ vendorId: CH }] })); throw new Error('Este navegador no puede usar aparatos USB. Abre la app en Chrome.'); }
export async function conocidos() { try { if ('serial' in navigator) return (await navigator.serial.getPorts()).map(p => new Serie(p)); if ('usb' in navigator) return (await navigator.usb.getDevices()).filter(d => d.vendorId === CH).map(d => new Usb340(d)); } catch {} return []; }

// ---------- mensajes de la placa (ver tools/dmx/placa.c) ----------
export function marco(o, d = []) { const b = new Uint8Array(d.length + 4); b[0] = 0xe7; b[1] = o.charCodeAt(0); b[2] = d.length; b.set(d, 3); let s = b[1] + b[2]; for (const v of d) s += v; b[d.length + 3] = s & 255; return b; }
export class Lee { constructor(f) { this.f = f; this.e = 0; }
  entra(B) { for (const c of B) switch (this.e) { case 0: if (c === 0xe7) this.e = 1; break; case 1: this.o = this.s = c; this.e = 2; break; case 2: this.n = c; this.s += c; this.d = []; this.e = c ? 3 : 4; break; case 3: this.d.push(c); this.s += c; if (this.d.length === this.n) this.e = 4; break; default: this.e = 0; if (c === (this.s & 255)) this.f(String.fromCharCode(this.o), this.d); } } }
export class Placa {
  constructor(cambia) { this.cambia = cambia; this.est = 'off'; this.info = null; this.mesa = null; this.ult = new Uint8Array(512); this.tT = 0; this.tP = 0; this.pp = ''; this.uni = new Uint8Array(512); this.conf = null; }
  get lista() { return this.est === 'emite' && this.info?.chip > 0; }
  async conecta(P) { await this.suelta(true); this.P = P; this.est = 'abre'; this.info = null; this.mesa = null; this.cambia(); const L = new Lee((o, d) => this.llega(o, d)); P.oye = b => L.entra(b); P.fin = () => { if (this.P === P) { this.P = null; this.est = 'off'; this.info = null; this.cambia('Se ha desconectado la placa'); } };
    try { await P.abre(250000); } catch (e) { this.P = null; this.est = 'off'; this.cambia(); throw new Error(/open|access|claim/i.test(e.message || '') ? 'Otro programa está usando la placa. Ciérralo y prueba otra vez.' : e.message); }
    for (let i = 0; i < 12 && !this.info; i++) { await espera(i < 3 ? 350 : 250); if (!this.info) P.manda(marco('?'), true); }   // al abrir el puerto la placa se reinicia y tarda un segundo
    if (!this.info) { this.est = 'muda'; this.cambia(); return false; } if (this.info.chip) { this.pon(this.conf); } else this.est = 'sinradio'; this.cambia(); return true; }
  async suelta(calla) { const P = this.P; this.P = null; this.est = 'off'; this.info = null; this.mesa = null; if (P) { P.fin = null; P.manda(marco('S'), true); await espera(30); await P.cierra(); } if (!calla) this.cambia(); return P; }
  llega(o, d) { if (o === 'I' && d.length === 6) { this.info = { v: d[0], chip: d[1], ce: d[2], csn: d[3], rf: d[4] }; this.cambia(); } else if (o === 'V') { const a = this.mesa; this.mesa = d[0] ? { canal: d[1], grupo: d[2], magias: d[3], alto: d[4] | d[5] << 8, pps: d[6] | d[7] << 8 } : { busca: d[1] || 0 }; if (d[0] && !(a && a.grupo)) this.uni.fill(0); this.cambia(); } else if (o === 'U' && d.length === 29) { const s = d[0] * 28; for (let i = 0; i < 28 && s + i < 512; i++) this.uni[s + i] = d[1 + i]; } }
  // a emitir: grupo, canal de radio y potencia; «rápido» solo manda los paquetes que hacen falta, sin esperas
  pon(c) { this.conf = c; if (!this.P || !this.info?.chip || !c) return; const alto = c.rapido ? Math.min(512, Math.ceil((c.hasta || 28) / 28) * 28) : c.alto || 512, sep = c.rapido ? 1420 : 1850; this.hastaP = alto; this.P.manda(marco('G', [c.grupo, c.canal, c.magia || 0, alto & 255, alto >> 8, sep & 255, sep >> 8, c.pot ?? 3]), true); this.ult.fill(0); this.tT = 0; this.pp = '?'; this.mesa = null; this.est = 'emite'; }
  escucha() { if (this.P && this.info?.chip) { this.est = 'oye'; this.mesa = { busca: 0 }; this.P.manda(marco('L'), true); this.cambia(); } }
  // un cuadro: solo lo que ha cambiado, y todo cada medio segundo por si algo se perdió
  cuadro(U, par, hasta, now) { if (this.est !== 'emite') return; if (this.conf.rapido && Math.min(512, Math.ceil(hasta / 28) * 28) !== this.hastaP) { this.conf.hasta = hasta; this.pon(this.conf); }
    const todo = now - this.tT > 500, n = Math.min(512, Math.max(hasta, this.hastaV || 0)); this.hastaV = hasta; for (let a = 0; a < n; a += 128) { const e = Math.min(n, a + 128); let i = a; if (!todo) { while (i < e && U[i] === this.ult[i]) i++; if (i === e) continue; } const B = U.subarray(i, e); if (this.P.manda(marco('D', [i & 255, i >> 8, ...B]))) this.ult.set(B, i); } if (todo) this.tT = now;
    const L = []; for (const p of par.slice(0, 8)) { const h = Math.round(Math.min(300, p.hz) * 10); L.push(p.d & 255, p.d >> 8, p.n, h & 255, h >> 8, Math.round(p.ciclo * 256)); } const k = L.join(); if (k !== this.pp && (now - this.tP > 40 || !L.length) || now - this.tP > 500) { if (this.P.manda(marco('P', L))) { this.pp = k; this.tP = now; } } }
}

// ---------- tira LED: WLED por su USB (protocolo Adalight) ----------
export function ada(T) { const n = T.length / 3 - 1, b = new Uint8Array(6 + T.length), h = n >> 8 & 255, l = n & 255; b.set([65, 100, 97, h, l, h ^ l ^ 0x55]); b.set(T, 6); return b; }
export class Tira { constructor(cambia) { this.cambia = cambia; this.est = 'off'; this.baud = 115200; this.t = 0; }
  async conecta(P, baud) { await this.suelta(true); this.baud = baud || this.baud; this.P = P; P.oye = null; P.fin = () => { if (this.P === P) { this.P = null; this.est = 'off'; this.cambia('Se ha desconectado la tira'); } }; try { await P.abre(this.baud); } catch (e) { this.P = null; this.cambia(); throw e; } this.est = 'emite'; this.t0 = performance.now(); this.cambia(); }
  async suelta(calla) { const P = this.P; this.P = null; this.est = 'off'; if (P) { P.fin = null; await P.cierra(); } if (!calla) this.cambia(); }
  // no más deprisa de lo que cabe por el cable: 10 bits por byte
  cuadro(T, now) { if (this.est !== 'emite' || !T.length || now - this.t0 < 1200) return; const ms = (T.length + 6) * 10000 / this.baud; if (now - this.t < Math.max(12, ms * 1.08)) return; if (this.P.manda(ada(T))) this.t = now; } }

// ---------- grabar el programa en la placa (gestor de arranque de Arduino: STK500 v1) ----------
export async function graba(P, bin, avance = () => {}) {
  let buf = [], avisa = null; P.oye = b => { buf.push(...b); avisa?.(); }; const recibe = async (n, ms) => { const fin = performance.now() + ms; while (buf.length < n) { const q = fin - performance.now(); if (q <= 0) return null; await new Promise(r => { const t = setTimeout(r, q); avisa = () => { clearTimeout(t); r(); }; }); avisa = null; } return buf.splice(0, n); };
  const orden = async (d, n = 0, ms = 1200) => { buf = []; P.manda(Uint8Array.from([...d, 0x20]), true); const r = await recibe(n + 2, ms); if (!r || r[0] !== 0x14 || r[n + 1] !== 0x10) throw new Error('la placa no contesta'); return r.slice(1, n + 1); };
  let ok = false; for (const baud of [115200, 57600, 115200, 57600]) { await P.abre(baud); try { await P.senales(false, false); await espera(120); await P.senales(true, true); await espera(60); for (let i = 0; i < 8 && !ok; i++) try { await orden([0x30], 0, 160); ok = true; } catch {} } catch {} if (ok) break; await P.cierra(); await espera(150); }
  if (!ok) throw new Error('La placa no contesta. Comprueba que sea la RF-Nano y que el cable pase datos.');
  try { const [a, b, c] = await orden([0x75], 3); if (a !== 0x1e || b !== 0x95 || (c !== 0x0f && c !== 0x16)) throw new Error('Esta placa no lleva el procesador esperado (' + [a, b, c].map(v => v.toString(16)).join(' ') + ').'); await orden([0x50]); const N = Math.ceil(bin.length / 128), pag = i => { const p = new Uint8Array(128).fill(255); p.set(bin.subarray(i * 128, i * 128 + 128)); return p; };
    for (let i = 0; i < N; i++) { await orden([0x55, i * 64 & 255, i * 64 >> 8]); await orden([0x64, 0, 128, 0x46, ...pag(i)]); avance((i + 1) / N * 0.6); }
    for (let i = 0; i < N; i++) { await orden([0x55, i * 64 & 255, i * 64 >> 8]); const r = await orden([0x74, 0, 128, 0x46], 128); const p = pag(i); if (r.some((v, k) => v !== p[k])) throw new Error('El programa no ha quedado bien grabado. Prueba otra vez.'); avance(0.6 + (i + 1) / N * 0.4); }
    await orden([0x51]); } finally { P.oye = null; await P.cierra(); } }
