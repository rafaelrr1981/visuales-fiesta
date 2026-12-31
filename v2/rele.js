// VISUALES 2 · RELÉ POR INTERNET PARA EL MANDO A DISTANCIA (lo pidió el usuario el 31-dic-2026: que el mando funcione como las cámaras, solo con el QR,
// sin estar en la misma wifi; la seguridad le da igual).
// El mando intenta primero ir directo (WebRTC, lo más rápido). Si los dos aparatos no se ven (redes distintas, datos móviles), los mensajes van por
// un servidor MQTT público por WebSocket: sin cuentas y sin coste. Lo que pase por ahí lo podría leer quien sepa la sala: se acepta a propósito.
// `Linea` imita lo que usan mando.js y mando-ui.js de una conexión de PeerJS (open, send, on, close, metadata, label), así el resto no cambia.
// Para probar en local: ?rele=ws://127.0.0.1:8883 en las dos páginas, y ?solorele en el mando para saltarse el camino directo.
const P = new URLSearchParams(location.search), PROPIO = P.get('rele');
// SIN INTERNET (31-dic-2026): la app Android (Lan.java) sirve el mando desde el propio teléfono, en el puerto 8765, y hace de MQTT mínimo. El mando que se abre desde ahí
// solo usa ese camino («lan:»); la app de ese teléfono entra por su puente («puente:», LeaFar.lanSub/lanPub) además de por internet.
const EN_S23 = location.port === '8765', PUENTE = !!self.LeaFar?.lanPub;
export const BROKERS = PROPIO ? [PROPIO] : EN_S23 ? ['lan:ws://' + location.host + '/ws'] : [...(PUENTE ? ['puente:'] : []), 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
export const SOLO_RELE = P.has('solorele') || EN_S23;
let lib = null; const carga = () => lib ||= import('./lib/mqtt/mqtt.esm.js').then(m => m.default || m).catch(e => { lib = null; throw e; });
const rnd = () => Math.random().toString(36).slice(2, 10);

// los datos binarios (las imágenes del mando) van en base64 dentro del JSON
const B64 = '\u0000b';
function empaca(v) { if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) { const u = v instanceof ArrayBuffer ? new Uint8Array(v) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return B64 + btoa(s); }
  if (Array.isArray(v)) return v.map(empaca); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = empaca(v[k]); return o; } return v; }
function abre_(v) { if (typeof v === 'string' && v.startsWith(B64)) { const s = atob(v.slice(2)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  if (Array.isArray(v)) return v.map(abre_); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = abre_(v[k]); return o; } return v; }

// un cliente con un servidor; `alLlegar(tema, mensaje)`
/* el MQTT mínimo del teléfono (Lan.java): por WebSocket ("s\n<tema>", "p\n<tema>\n<texto>"; llega "<tema>\n<texto>") o, en la propia app, por el puente */
function mini(url) {
  const H = {}, c = { connected: false, on(k, f) { (H[k] ||= []).push({ f }); return c; }, once(k, f) { (H[k] ||= []).push({ f, una: 1 }); return c; } };
  const emite = (k, ...a) => { const l = H[k] || []; H[k] = l.filter(x => !x.una); for (const x of l) try { x.f(...a); } catch {} }, llega = (t, m) => emite('message', t, new TextEncoder().encode(m));
  if (url === 'puente:') { const L = self.LeaFar, S = self.__lanS ||= new Set(); S.add(llega); self.__lanLlega = (t, m) => { for (const f of S) f(t, m); };
    c.subscribe = ts => { for (const t of [].concat(ts)) L.lanSub(t); }; c.publish = (t, m) => L.lanPub(t, m); c.end = () => S.delete(llega); setTimeout(() => { c.connected = true; emite('connect'); }, 0); return c; }
  let ws = null; const temas = [], abre = () => { ws = new WebSocket(url.slice(4)); ws.onopen = () => { c.connected = true; for (const t of temas) ws.send('s\n' + t); emite('connect'); };
    ws.onmessage = e => { const i = String(e.data).indexOf('\n'); if (i > 0) llega(e.data.slice(0, i), e.data.slice(i + 1)); }; ws.onclose = () => { c.connected = false; if (!c.fin) setTimeout(abre, 1500); }; };
  c.subscribe = ts => { for (const t of [].concat(ts)) { if (!temas.includes(t)) temas.push(t); if (c.connected) ws.send('s\n' + t); } }; c.publish = (t, m) => { if (c.connected) ws.send('p\n' + t + '\n' + m); }; c.end = () => { c.fin = true; try { ws.close(); } catch {} };
  abre(); return c;
}
async function cliente(url, temas, alLlegar) { const c = /^(puente|lan):/.test(url) ? mini(url) : (await carga()).connect(url, { clientId: 'vf2-' + rnd(), clean: true, connectTimeout: 7000, reconnectPeriod: 3000, keepalive: 30, protocolVersion: 4 });
  c.on('connect', () => c.subscribe(temas, { qos: 0 })); c.on('message', (t, b) => { let m; try { m = JSON.parse(new TextDecoder().decode(b)); } catch { return; } alLlegar(t, m); }); c.on('error', () => {}); return c; }
const pub = (c, t, m) => { try { if (c && c.connected) c.publish(t, JSON.stringify(m), { qos: 0 }); } catch {} };

// lo que imita una conexión de PeerJS
export class Linea {
  constructor(tx, label, metadata, env) { this.tx = tx; this.label = label; this.metadata = metadata; this.env = env; this.open = false; this.rele = true; this.h = {}; this.ti = {}; this.c = null; }
  on(e, f) { (this.h[e] ||= []).push(f); return this; } once(e, f) { const g = x => { this.h[e] = this.h[e].filter(y => y !== g); f(x); }; return this.on(e, g); } emit(e, x) { for (const f of [...(this.h[e] || [])]) try { f(x); } catch (er) { console.warn('Relé', er); } }
  // por el relé, las imágenes del mando van a menos fotogramas: el servidor es de todos
  send(d) { if (!this.open) return; if (d && (d.t === 'img' || d.t === 'mini')) { const k = d.t + (d.id ?? ''), n = performance.now(); if (n - (this.ti[k] || 0) < 600) return; this.ti[k] = n; } pub(this.c, this.tx, { ...this.env, l: this.label, h: 'd', d: empaca(d) }); }
  close() { if (!this.open) return; this.open = false; pub(this.c, this.tx, { ...this.env, l: this.label, h: 'adios' }); this.emit('close'); }
  llega(d) { this.emit('data', abre_(d)); } cae() { if (!this.open) return; this.open = false; this.emit('close'); }
}

// ---------- el lado de la app: escucha en todos los servidores a la vez, por si al mando solo le llega uno ----------
export class ReleApp {
  constructor(sala, llave, entra) { this.sala = sala; this.llave = llave; this.entra = entra; this.cs = []; this.L = new Map(); this.vivo = true; this.t = setInterval(() => this.vigila(), 5000); this.arranca(); }
  async arranca() { for (const url of BROKERS) { try { const c = await cliente(url, ['vf2m/' + this.sala + '/app'], (t, m) => this.llega(c, m)); if (!this.vivo) { c.end(true); return; } this.cs.push(c); } catch (e) { console.warn('Relé', url, e); } } }
  llega(c, m) { if (!m || !m.id || m.k !== this.llave) return; const id = String(m.id).slice(0, 24), clave = id + '·' + m.l, tx = 'vf2m/' + this.sala + '/m/' + id; let L = this.L.get(clave);
    if (m.h === 'hola') { if (L) L.cae(); L = new Linea(tx, m.l, { k: m.k, id, nombre: m.nombre }, { de: 'app' }); L.c = c; L.visto = performance.now(); this.L.set(clave, L); this.entra(L); L.open = true; pub(c, tx, { de: 'app', l: m.l, h: 'ok' }); L.emit('open'); return; }
    if (!L) return; L.visto = performance.now(); L.c = c; if (m.h === 'd') L.llega(m.d); else if (m.h === 'adios') { this.L.delete(clave); L.cae(); } }
  vigila() { const n = performance.now(); for (const [k, L] of this.L) if (n - L.visto > 20000) { this.L.delete(k); L.cae(); } }
  cierra() { this.vivo = false; clearInterval(this.t); for (const L of this.L.values()) L.close(); this.L.clear(); setTimeout(() => { for (const c of this.cs) try { c.end(true); } catch {} this.cs = []; }, 300); }
}

// ---------- el lado del mando: el primer servidor que conteste; devuelve las dos líneas (órdenes y dedos) ya abiertas, o falla ----------
export async function releMando(sala, k, id, nombre, espera = 7000) {
  const rx = 'vf2m/' + sala + '/m/' + id, tx = 'vf2m/' + sala + '/app', env = { id, k, nombre }, L = { orden: new Linea(tx, 'orden', {}, env), dedos: new Linea(tx, 'dedos', {}, env) };
  let c = null, ping = 0; const fin = () => { clearInterval(ping); try { c?.end(true); } catch {} };
  for (const url of BROKERS) { try {
      c = await cliente(url, [rx], (t, m) => { if (m.de !== 'app') return; const l = L[m.l]; if (!l) return; if (m.h === 'ok' && !l.open) { l.open = true; l.emit('open'); } else if (m.h === 'd') l.llega(m.d); else if (m.h === 'adios') l.cae(); });
      const ok = await new Promise(res => { const t = setTimeout(() => res(false), espera); let n = 0; const mira = () => { if (L.orden.open && L.dedos.open) { clearTimeout(t); res(true); } else if (++n < espera / 200) setTimeout(mira, 200); };
        c.once('connect', () => { L.orden.c = L.dedos.c = c; for (const l of Object.values(L)) pub(c, tx, { ...env, l: l.label, h: 'hola' }); mira(); }); });
      if (ok) { ping = setInterval(() => { if (!L.orden.open) { fin(); return; } pub(c, tx, { ...env, l: 'orden', h: 'p' }); }, 5000); L.orden.on('close', fin); return L; }
      fin(); } catch (e) { console.warn('Relé', url, e); fin(); } }
  throw new Error('sin relé');
}
