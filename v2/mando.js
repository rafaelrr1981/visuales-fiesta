// VISUALES 2 · MANDO A DISTANCIA (el lado de la app). Otro teléfono o una tableta escanea el QR, abre mando.html y se conecta directamente a esta app
// directo si se ven (WebRTC, cifrado; el servidor de PeerJS solo presenta a los dos aparatos) y, si no, por internet (rele.js: no hace falta la misma wifi). Llega por dos caminos: uno seguro para las órdenes y otro sin
// repetir envíos para los dedos y los niveles de audio, que así no se atascan. El enlace lleva la sala y una llave: sin la llave no se entra.
// Los dedos del mando se convierten en toques sobre la imagen, así que valen los mismos gestos de siempre. A = lo que presta app.js.
import { loadPeer, SIG, pintaQR } from './remote.js';
import { ReleApp } from './rele.js';
import { MC, MC_VIS, MC_PASO } from './multicam.js';
import { Vuelo } from './vuelo.js';

const rand = n => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map(v => a[v % a.length]).join(''); };
export function montaMando(A) {
  const { $, store, toast, RC, mcui } = A, C = new Map(); let sala = store.get('mandoSala', ''), llave = store.get('mandoLlave', ''), peer = null, estado = 'off', fallo = '', rt = 0, tM = 0, tL = 0, tV = 0, tMi = 0, iMi = 0, lista = '', manT = 0, manC = null, espera = null, cola = [], ocupado = false, k0 = 0; const vuelo = new Vuelo({ cur: A.cur, spec: A.curSpec, top: A.top, info: A.info, semilla: A.semilla });
  const nueva = () => { sala = 'vf2m-' + rand(10); llave = rand(12); store.set('mandoSala', sala); store.set('mandoLlave', llave); }; if (!/^vf2m-[a-z0-9]{10}$/.test(sala) || !/^[a-z0-9]{12}$/.test(llave)) nueva();
  const url = () => { const u = new URL('./mando.html', location.href); u.search = SIG ? '?sig=' + encodeURIComponent(new URLSearchParams(location.search).get('sig')) : ''; u.hash = sala + '.' + llave; return u.href; };

  // ---------- conexión ----------
  let rele = null; /* por internet, para cuando el mando no ve a la app directamente (rele.js) */
  async function abre() { try { self.LeaFar?.lan?.(); } catch {} if (!rele || rele.sala !== sala || rele.llave !== llave) { rele?.cierra(); rele = new ReleApp(sala, llave, entra); } if (peer && !peer.destroyed) return; store.set('mandoOn', true); estado = 'connecting'; pinta(); let Peer; try { Peer = await loadPeer(); } catch (e) { estado = 'error'; fallo = e.message; pinta(); return; } const p = peer = new Peer(sala, { debug: 1, ...(SIG || {}) }); let int = 0;
    p.on('open', () => { estado = 'ready'; fallo = ''; pinta(); }); p.on('connection', entra); p.on('call', llamada);
    p.on('disconnected', () => { if (p.destroyed) return; estado = 'reconnecting'; pinta(); clearTimeout(rt); rt = setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch {} }, 2000); });
    p.on('error', e => { if (e.type === 'peer-unavailable') return; console.warn('Mando', e.type, e); if (peer !== p) return; fallo = e.type === 'unavailable-id' ? 'liberando el código anterior' : /network|server|socket/.test(e.type) ? 'no hay internet o el servidor de enlace no responde' : e.type; if (e.type === 'unavailable-id' && ++int > 8) nueva(); if (p.destroyed || /unavailable-id|network|server|socket/.test(e.type)) { estado = 'error'; pinta(); clearTimeout(rt); rt = setTimeout(() => { if (peer !== p) return; try { p.destroy(); } catch {} peer = null; abre(); }, 4000); } }); }
  function cierra() { store.set('mandoOn', false); clearTimeout(rt); const r = rele; rele = null; setTimeout(() => r?.cierra(), 200); for (const c of C.values()) { manda(c, { t: 'adios' }); setTimeout(() => { try { c.o.close(); } catch {} }, 150); } C.clear(); const p = peer; peer = null; estado = 'off'; setTimeout(() => { try { p?.destroy(); } catch {} }, 250); pinta(); }
  function entra(o) { const m = o.metadata || {}; if (m.k !== llave || !m.id) { o.on('open', () => { try { o.send({ t: 'no' }); } catch {} setTimeout(() => o.close(), 200); }); return; } const id = String(m.id).slice(0, 24);
    if (o.label === 'dedos') { o.on('open', () => { const c = C.get(id); if (c) c.d = o; }); o.on('data', d => { try { if (C.has(id)) rapido(d, C.get(id)); } catch (e) { console.warn(e); } }); return; }
    o.on('open', () => { const v = C.get(id); if (v && v.o !== o) { suelta(v); try { v.o.close(); } catch {} } const c = { id, o, d: v?.d, nombre: String(m.nombre || 'Mando').slice(0, 24), ver: new Set(), s: {}, dedos: new Map() }; C.set(id, c); pinta(); toast(c.nombre + ' conectado como mando'); });
    o.on('data', d => { const c = C.get(id); if (!c || c.o !== o) return; try { Promise.resolve(orden(d, c)).catch(e => dile(c, 'No se pudo: ' + (e.message || e), true)); } catch (e) { console.warn('Mando', e); dile(c, 'No se pudo: ' + (e.message || e), true); } });
    const fin = () => { const c = C.get(id); if (!c || c.o !== o) return; suelta(c); C.delete(id); pinta(); }; o.on('close', fin); o.on('error', fin); const pc = o.peerConnection; if (pc) pc.addEventListener('connectionstatechange', () => { if (/failed|closed/.test(pc.connectionState)) fin(); }); }
  // el micrófono del mando: suena aquí como si fuera el nuestro
  function llamada(q) { const m = q.metadata || {}; if (m.k !== llave || m.tipo !== 'mic') { q.close(); return; } q.answer(); q.on('stream', async s => { try { await A.audio.useStream(s, 'Micrófono del mando'); A.updateAudioLabel(); } catch (e) { toast('No se pudo usar su micrófono: ' + e.message); } }); q.on('close', () => { if (A.audio.label === 'Micrófono del mando') { A.audio.disconnect(); A.updateAudioLabel(); } }); }
  const manda = (c, d) => { try { if (c.o.open) c.o.send(d); } catch {} }, todos = d => { for (const c of C.values()) manda(c, d); }, dile = (c, x, mal) => manda(c, { t: 'aviso', x, mal: !!mal });

  // ---------- los dedos: toques sobre la imagen, con el mismo tamaño aparente ----------
  function toque(tipo, id, x, y, antes) { const el = A.canvas, r = el.getBoundingClientRect(), m = Math.min(r.width, r.height); A.tocando(true); try { const ev = new PointerEvent(tipo, { pointerId: 9000 + id, pointerType: 'touch', isPrimary: id === 0, bubbles: true, cancelable: true, clientX: r.left + r.width / 2 + x * m, clientY: r.top + r.height / 2 + y * m, button: tipo === 'pointermove' ? -1 : 0, buttons: tipo === 'pointerup' ? 0 : 1 }); ev.antes = Math.min(2500, antes || 0); el.dispatchEvent(ev); } finally { A.tocando(false); } }
  const suelta = c => { vuelo.inclina(null); for (const [id, p] of c.dedos) toque('pointercancel', id, p[0], p[1]); c.dedos.clear(); };
  function rapido(d, c) { if (d.t === 'm') { for (const [id, x, y] of d.p) if (c.dedos.has(id)) { c.dedos.set(id, [x, y]); toque('pointermove', id, x, y); } } else if (d.t === 'inc') vuelo.inclina(Array.isArray(d.v) ? d.v : null); }

  // ---------- órdenes ----------
  const quien = n => A.all().findIndex(p => p.name === n);
  function pon(n, modo) { const i = quien(n); if (i < 0) return; if (modo === 'golpe') { espera = { n, t: performance.now() }; return; } A.notaReciente(n); if (modo === 'capa') { A.addPresetLayer(i); return; } A.selectPreset(i); }
  const capa = id => A.layers().find(L => String(L.id) === String(id)), hueco = id => MC.de(id);
  async function orden(d, c) { if (!d || typeof d !== 'object') return; const cur = A.cur(); switch (d.t) {
    case 'd': c.dedos.set(d.i, [d.x, d.y]); toque('pointerdown', d.i, d.x, d.y, +d.h || 0); break;
    case 'u': if (c.dedos.delete(d.i)) toque(d.c ? 'pointercancel' : 'pointerup', d.i, d.x, d.y); break;
    case 'lt': A.capaTool(String(d.k)); break;
    case 'pre': pon(d.n, d.m); break;
    case 'k': { const p = A.info(d.k); if (!p || typeof d.v !== 'number' || !isFinite(d.v)) break; let v = Math.min(p.max, Math.max(p.min, d.v)); if (p.step === 1) v = Math.round(v); cur[d.k] = v; A.syncParam(d.k); break; }
    case 'mov': if (/^(lado|sube|baja|aire|cae)$/.test(d.q)) vuelo.golpe(d); break;
    case 'sem': A.semilla(); break;
    case 'dope': if (d.on != null) await A.dirPulsa(!!d.on); if (d.f != null) A.dopeFuerza(d.f); if (d.c != null) A.dopeCambia(!!d.c); break;
    case 'fo': A.foco.orden(d); break;
    case 'gt': A.gtab()?.orden(d); break;
    case 'mp': A.mapa()?.orden(d); break;
    case 'mt': A.materia()?.orden(d); break;
    case 'mu': A.multi()?.orden(d); break;
    case 'pi': A.pila()?.orden(d); break;
    case 'dmx': if (d.n != null) A.dmx.negro(!!d.n); if (typeof d.m === 'number' && isFinite(d.m)) A.dmx.master(d.m); break;
    case 'fav': A.favorito(d.n); break;
    case 'ui': A.menus(!!d.on); break;
    case 'dom': { const M = await import('./espejo.js'); if (d.ev === 'hola') { A.menus(false); manda(c, { t: 'esp', ...M.foto() }); } else M.repite(d); break; }   /* el mando avanzado (espejo.js); al entrar se esconden los botones de aquí, que van al proyector */
    case 'rec': $('rec').click(); break;
    case 'capa': { const L = capa(d.id); if (!L) break; if (d.o != null) { L.opacity = Math.min(1, Math.max(0, d.o)); A.syncLayerOp(L); } if (d.v != null) { L.visible = !!d.v; A.renderLayers(); } if (d.a) A.activateLayer(L, true); if (d.x) A.removeLayer(L); break; }
    case 'ver': d.on ? c.ver.add(d.q) : c.ver.delete(d.q); if (d.q === 'cam') c.s.rc = null; break;
    case 'mc': await camaras(d, c); break;
    case 'foto': cola.push({ d, c }); retrato(); break;
    case 'cara': if (d.x) A.quitaCara(d.id); break;
    case 'mundo': { const i = A.all().findIndex(p => p.view === 'world'); if (cur.view !== 'world' && i >= 0) A.selectPreset(i); break; }
    case 'nombre': c.nombre = String(d.n || 'Mando').slice(0, 24); pinta(); break;
    case 'todo': c.s = {}; lista = ''; break; } }
  async function camaras(d, c) { const val = mcui.valor, S = d.id && hueco(d.id); if (d.a === 'abre') { if (!mcui.anfitrion()) A.selectPreset(A.all().findIndex(p => p.view === 'mc')); return; }
    if (d.a === 'qr') { if (RC.state === 'off') RC.start(); store.set('rcOn', true); return; } if (!mcui.anfitrion() && d.a !== 'pon') { dile(c, 'Abre primero Multicámara', true); return; }
    switch (d.a) { case 'corta': if (S) { if (!mcui.el(S)) return dile(c, 'Esa cámara no manda imagen ahora', true); MC.corta(S, 0, Math.min(8, val('mcPaso')), MC.slots.filter(q => !q.off && mcui.el(q))); } break;
      case 'val': if (/^mc(Dir|Quien|Vis|Paso|PasoT|Dur|Min|Max|Compas|Entera)$/.test(d.k) && isFinite(d.v)) mcui.pon(d.k, d.v); break;
      case 'off': if (S) mcui.fuera(S, !!d.v); break; case 'quita': if (S) mcui.quita(S); break; case 'nombre': if (S) mcui.bautiza(S, String(d.n).slice(0, 18)); break;
      case 'mas': await mcui.anade(d.tipo, d.sel); break;
      case 'preset': { const i = d.n ? quien(d.n) : -1; if (d.id === 'escena') i < 0 ? mcui.limpiaEscena() : await mcui.presetEscena(i); else if (S) i < 0 ? mcui.quitaPreset(S) : await mcui.presetEn(MC.slots.indexOf(S), i); break; } } }
  // retratos para Mundos: de uno en uno, porque recortar la cara lleva unos segundos
  async function retrato() { if (ocupado || !cola.length) return; ocupado = true; const { d, c } = cola.shift(); try { dile(c, 'Recortando la cara…'); const im = await createImageBitmap(new Blob([d.b], { type: 'image/jpeg' })), cv = document.createElement('canvas'), q = Math.min(1, 1600 / Math.max(im.width, im.height)); cv.width = Math.round(im.width * q); cv.height = Math.round(im.height * q); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const it = await A.cara(cv, String(d.n || '').trim().slice(0, 18)); dile(c, it ? '«' + it.name + '» ya está en Mundos' + (A.cur().view === 'world' ? '' : '. Toca «Ir a Mundos» para verlo') : 'No encuentro una cara en la foto: acércate un poco y con luz de frente', !it); } catch (e) { console.warn(e); dile(c, 'No se pudo procesar la foto: ' + (e.message || e), true); } ocupado = false; retrato(); }

  // ---------- lo que ve el mando ----------
  const minis = new Map(); const cara = it => { const k = it.id; if (minis.has(k)) return minis.get(k); let u = ''; try { const s = it.thumb || it.head || it.sprite, q = document.createElement('canvas'); q.width = q.height = 64; const z = Math.max(64 / s.width, 64 / s.height); q.getContext('2d').drawImage(s, (64 - s.width * z) / 2, (64 - s.height * z) / 2, s.width * z, s.height * z); u = q.toDataURL('image/webp', 0.7); } catch {} minis.set(k, u); return u; };
  function secciones(now) { const cur = A.cur(), D = A.dir, o = {}; o.cur = { n: cur.name, s: A.corto(cur), f: A.famUI(cur), fav: A.isFav(cur.name), sem: A.haySemilla(), esp: espera ? espera.n : '', mundo: cur.view === 'world', audio: A.audio.src ? A.audio.label : '' };
    if (!manC || manC.n !== cur.name || now - manT > 700) { manT = now; manC = { n: cur.name, L: A.mandos() }; } o.man = manC.L.map(q => [q.k, q.l, q.min, q.max, q.step || 0, q.u || '', q.opts || null, q.g || '']); o.top = A.top(); o.lt = A.capaSel(); o.val = Object.fromEntries(manC.L.map(q => [q.k, +A.gval(q.k).toFixed(3)]));
    o.dope = { on: D.on, x: $('dirb').textContent, f: D.cfg.fuerza ?? 1, c: !!D.cfg.cambia }; o.dmx = A.dmx.mando(); o.fo = A.foco.vista(); o.gt = A.gtab()?.mando() || null; o.mp = A.mapa()?.mando() || null; o.mt = A.materia()?.mando() || null; o.mu = A.multi()?.vista() || null; o.pi = A.pila()?.vista() || null; o.caps = A.layers().filter(L => !L.mcP && !L.removed && L.kind !== 'mask').map(L => ({ id: L.id, n: A.titulo(L), v: L.visible !== false, o: +(L.opacity ?? 1).toFixed(2), a: L === A.activa() }));
    const H = mcui.anfitrion(), v = mcui.valor, uso = MC.enUso(); o.mc = H ? { S: MC.slots.map(S => ({ id: S.id, n: mcui.nombre(S), off: S.off, air: uso.has(S), el: !!mcui.el(S), p: S.L ? A.corto(A.curOf(S.L)) : '', tipo: S.tipo })), dir: v('mcDir'), vis: v('mcVis'), paso: v('mcPaso'), pasoT: v('mcPasoT'), dur: v('mcDur'), min: v('mcMin'), max: v('mcMax'), quien: v('mcQuien'), comp: v('mcCompas'), ent: v('mcEntera'), escena: mcui.escena() || '', VIS: MC_VIS, PASO: MC_PASO } : null;
    if (o.mc) o.ene = [MC.est || '', Math.round((MC.energia || 0) * 20) / 20]; o.rc = { st: RC.state, x: RC.status(), url: RC.state === 'off' ? '' : RC.url, L: RC.cams.filter(q => q.on && !MC.slots.some(S => S.sel === q.id)).map(q => ({ id: q.id, n: q.name || 'Cámara ' + q.n })) }; o.caras = A.caras().map(it => ({ id: it.id, n: it.name, u: cara(it) })); o.ui = { menus: !document.body.classList.contains('hidden'), rec: $('rec').classList.contains('on') || /■/.test($('rec').textContent) }; o.hud = A.hud(); return o; }
  const catalogo = () => { const G = A.dropGroups(), L = A.all(); return { G: [...G.keys()].map(g => [g, G.get(g).map(i => L[i].name), '', L[A.famCara(g, G.get(g))].name]), P: Object.fromEntries([...new Set([...G.values()].flat())].map(i => { const p = L[i], u = A.thumbOf(p); return [p.name, [A.corto(p), u, (p.palette || []).slice(0, 3)]]; })) }; };
  // las imágenes para el mando se comprimen en un hilo aparte: canvas.toBlob espera a que la página esté ociosa, y dibujando a tope no lo está nunca
  let hilo = null, nH = 0, bV = false, bM = false; const esperan = new Map();
  function comprime(src, w, h, W, H, llena, espejo, q) { if (!hilo) { hilo = new Worker(URL.createObjectURL(new Blob([`let c = null, x = null; onmessage = async e => { const { n, b, W, H, m, q } = e.data; try { if (!c || c.width !== W || c.height !== H) { c = new OffscreenCanvas(W, H); x = c.getContext('2d'); } x.setTransform(m ? -1 : 1, 0, 0, 1, m ? W : 0, 0); x.drawImage(b, 0, 0, W, H); b.close(); const a = await (await c.convertToBlob({ type: 'image/jpeg', quality: q })).arrayBuffer(); postMessage({ n, a }, [a]); } catch (er) { postMessage({ n, a: null }); } }`], { type: 'text/javascript' }))); hilo.onmessage = e => { const f = esperan.get(e.data.n); esperan.delete(e.data.n); f?.(e.data.a); }; }
    const z = llena ? Math.min(w / W, h / H) : 1, sw = llena ? W * z : w, sh = llena ? H * z : h; return createImageBitmap(src, (w - sw) / 2, (h - sh) / 2, sw, sh, { resizeWidth: W, resizeHeight: H, resizeQuality: 'low' }).then(b => new Promise(ok => { const n = ++nH; esperan.set(n, ok); hilo.postMessage({ n, b, W, H, m: espejo, q }, [b]); })); }
  // se llama al final de cada fotograma, con la imagen recién dibujada
  function paso(now) { if (espera) { const k = A.lv()[3] > 0.5; if (k && k0 <= 0.5 && now - espera.t > 60 || now - espera.t > 4000) { const n = espera.n; espera = null; pon(n); } } k0 = A.lv()[3]; if (!C.size) return;
    if (now - tM > 110) { tM = now; const o = secciones(now); for (const c of C.values()) { const e = {}; let hay = false; for (const k in o) { const j = JSON.stringify(o[k]); if (c.s[k] !== j) { c.s[k] = j; e[k] = o[k]; hay = true; } } if (hay) manda(c, { t: 'e', e }); } const f = JSON.stringify([A.recientes(), A.favs(), A.nUser()]); if (f !== lista) { lista = f; const q = catalogo(); todos({ t: 'lis', q }); } for (const c of C.values()) if (!c.s.lis) { c.s.lis = 1; manda(c, { t: 'lis', q: catalogo() }); } }
    if (now - tL > 60) { tL = now; const l = A.lv(), m = { t: 'lv', l: [l[0], l[1], l[2], l[3]].map(x => Math.round(Math.min(1, x || 0) * 100) / 100) }; for (const c of C.values()) try { if (c.d && c.d.open) c.d.send(m); } catch {} }
    const ven = q => [...C.values()].filter(c => c.ver.has(q));
    if (now - tV > 150 && !bV) { const V = ven('img'); if (V.length) { tV = now; bV = true; const w = A.canvas.width, h = A.canvas.height, z = 340 / Math.max(w, h); comprime(A.canvas, w, h, Math.round(w * z), Math.round(h * z), false, false, 0.6).then(b => { if (b) for (const c of V) manda(c, { t: 'img', b }); }).catch(() => {}).finally(() => { bV = false; }); } }
    if (now - tMi > 70 && !bM) { const V = ven('cam'), S = V.length && MC.slots.length ? MC.slots[iMi++ % MC.slots.length] : null, el = S && mcui.el(S), w = el && (el.videoWidth || el.width), h = el && (el.videoHeight || el.height); if (w && h) { tMi = now; bM = true; comprime(el, w, h, 256, 144, true, S.tipo === 'cam-front', 0.6).then(b => { if (b) for (const c of V) manda(c, { t: 'mini', id: S.id, b }); }).catch(() => {}).finally(() => { bM = false; }); } } }

  // ---------- panel con el QR ----------
  function pinta() { const e = $('mandoest'); if (!e) return; const on = estado !== 'off'; $('mandoon').textContent = on ? 'Apagar el mando' : 'Encender el mando'; $('mandoon').classList.toggle('primary', !on); $('mandoqrw').hidden = !on; e.textContent = estado === 'off' ? '' : C.size ? [...C.values()].map(c => c.nombre).join(', ') + (C.size === 1 ? ' conectado' : ' conectados') : estado === 'connecting' ? 'Preparando el código…' : estado === 'reconnecting' ? 'Sin internet: los mandos ya conectados siguen funcionando' : estado === 'error' ? 'Sin conexión: ' + fallo + '. Reintentando…' : C.size ? [...C.values()].map(c => c.nombre).join(', ') + (C.size === 1 ? ' conectado' : ' conectados') : 'Escanea este código con el otro teléfono o la tableta'; if (on) { const q = pintaQR(url(), 8), d = $('mandoqr'); if (d.dataset.r !== sala) { d.dataset.r = sala; d.width = q.width; d.height = q.height; d.getContext('2d').drawImage(q, 0, 0); } } lanPinta(on); }
  /* SIN INTERNET (31-dic-2026, lo pidió el usuario): en la app Android, dos códigos más: la wifi del punto de acceso de este teléfono y el mando servido desde él (Lan.java) */
  const W = store.get('wifi', { n: '', c: '' });
  const dibuja = (cv, t) => { if (!t) { cv.width = cv.height = 0; cv.dataset.t = ''; return; } if (cv.dataset.t === t) return; cv.dataset.t = t; const q = pintaQR(t, 6); cv.width = q.width; cv.height = q.height; cv.getContext('2d').drawImage(q, 0, 0); };
  function lanPinta(on) { const box = $('mandolan'), L = self.LeaFar; if (!box) return; box.hidden = !on || !L?.lan; if (box.hidden) return; let ip = '';
    try { const r = JSON.parse(L.lan()); if (r.ok && r.ip) ip = r.ip + ':' + r.puerto; } catch {}
    const esc = v => v.replace(/([\\;,:"])/g, '\\$1'), wifi = W.n ? 'WIFI:T:' + (W.c ? 'WPA' : 'nopass') + ';S:' + esc(W.n) + ';' + (W.c ? 'P:' + esc(W.c) + ';' : '') + ';' : '';
    $('lanest').textContent = !ip ? 'Enciende el punto de acceso de este teléfono y vuelve a abrir esta ventana' : !W.n ? 'Escribe el nombre y la clave de tu wifi' : '';
    dibuja($('qrwifi'), wifi); dibuja($('qrlan'), ip ? 'http://' + ip + '/mando.html#' + sala + '.' + llave : ''); }
  for (const [id, k] of [['wifinom', 'n'], ['wificla', 'c']]) { const i = $(id); if (!i) continue; i.value = W[k]; i.oninput = () => { W[k] = i.value.trim(); store.set('wifi', W); lanPinta(estado !== 'off'); }; }
  $('mandoon').onclick = () => estado === 'off' ? abre() : cierra();
  $('mandonew').onclick = () => { cierra(); nueva(); setTimeout(abre, 600); toast('Código nuevo: el anterior ya no sirve'); };
  $('mandolink').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Mando de LEA-FAR Visuals', url: url() }); else { await navigator.clipboard.writeText(url()); toast('Enlace copiado'); } } catch {} };
  if (store.get('mandoOn', false)) setTimeout(abre, 2500); pinta();
  return { paso, abre, cierra, url, vuelo, hay: () => C.size };
}
