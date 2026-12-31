// VISUALES 2 · MANDO AVANZADO (espejo). index.html?espejo#sala.llave en el otro teléfono: la misma app, con su índice, sus subtipos y sus paneles, pero sin
// dibujar nada (fondo negro; ni cámara ni micrófono: app.js no arranca frame()). Entra como un mando más (mando.js en el teléfono de los visuales): lo que se toca
// aquí viaja como órdenes ('pre', 'k') y lo que cambia alla (Dope!, otro mando) llega con el estado ('e') y se pone aquí sin volver a mandarlo.
import { loadPeer, SIG } from './remote.js';
import { releMando, SOLO_RELE } from './rele.js';

export function montaEspejo(A) {
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem('vf2espejo.' + k); localStorage.setItem('vf2espejo.' + k, v); } catch {} };
  const h0 = location.hash.slice(1); if (/^vf2m-[a-z0-9]{10}\.[^.]+$/.test(h0)) ls('cod', h0); try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  const cod = (ls('cod') || '').split('.'), id = ls('id') || 'e' + Math.random().toString(36).slice(2, 12); ls('id', id);
  const md = navigator.mediaDevices; if (md) { md.getUserMedia = async c => { const st = new MediaStream(); if (c?.video) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; cv.getContext('2d').fillRect(0, 0, 64, 36); st.addTrack(cv.captureStream(1).getVideoTracks()[0]); } if (c?.audio) { const ac = new AudioContext(); st.addTrack(ac.createMediaStreamDestination().stream.getAudioTracks()[0]); } return st; }; md.enumerateDevices = async () => []; }
  const sinArchivo = () => A.toast?.('Los archivos se abren en el teléfono de los visuales'); const ck = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') return sinArchivo(); return ck.call(this); }; self.showOpenFilePicker = async () => { sinArchivo(); throw new DOMException('espejo', 'AbortError'); };
  let peer = null, cam = null, ded = null, vivo = false, viaRele = false, enRele = false, rT = 0, intento = 0, S = null, quien = A.cur().name, pend = null, alla = '';
  const T = {}, pill = document.createElement('div'), tx = document.createElement('span'), vuelta = document.createElement('a');
  pill.id = 'espejo'; pill.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:60;display:flex;gap:10px;align-items:center;padding:6px 12px;border-radius:16px;background:rgba(20,20,20,.85);color:#ccc;font:13px system-ui;pointer-events:auto;max-width:92vw;white-space:nowrap;overflow:hidden';
  vuelta.textContent = 'Mando simple'; vuelta.href = 'mando.html' + location.search.replace(/[?&]espejo\b/, '').replace(/^&/, '?'); vuelta.style.cssText = 'color:#8cf';
  pill.append(tx, vuelta); document.body.append(pill); document.documentElement.style.background = document.body.style.background = '#000';
  const estado = (t, ok) => { vivo = !!ok; tx.textContent = (ok ? '● ' : '○ ') + t; tx.style.color = ok ? '#9e9' : '#e99'; };
  const manda = d => { try { if (cam?.open) cam.send(d); } catch {} };
  function otra(x) { clearTimeout(rT); try { cam?.close(); } catch {} try { ded?.close(); } catch {} cam = ded = null; intento++; estado(x || 'Reconectando…'); rT = setTimeout(llama, Math.min(6000, 700 + intento * 700)); }
  function listo() { intento = 0; S = null; estado('Espejo' + (alla ? ' · ' + alla : ''), true); manda({ t: 'dom', ev: 'hola' }); }
  async function llama() { if (cod.length !== 2) return estado('Falta el código: ábrelo desde el mando'); clearTimeout(rT); if (SOLO_RELE || viaRele) return porRele();
    try { if (!peer || peer.destroyed) { const Peer = await loadPeer(); peer = new Peer({ debug: 1, ...(SIG || {}) }); peer.on('error', e => { if (e.type !== 'peer-unavailable') { try { peer.destroy(); } catch {} peer = null; } if (!vivo) porRele(); }); } else if (peer.disconnected) peer.reconnect(); if (!peer.open) await new Promise((ok, ko) => { const t = setTimeout(ko, 8000); peer.once('open', () => { clearTimeout(t); ok(); }); }); } catch { return porRele(); }
    const m = { k: cod[1], id, nombre: 'Espejo' }, c = cam = peer.connect(cod[0], { metadata: m, reliable: true, label: 'orden' });
    c.on('open', () => { ded = peer.connect(cod[0], { metadata: m, reliable: false, serialization: 'json', label: 'dedos' }); listo(); });
    c.on('data', lee); c.on('close', () => { if (c === cam) otra(); }); c.on('error', () => { if (c === cam) porRele(); }); const pc = c.peerConnection; pc?.addEventListener('connectionstatechange', () => { if (c === cam && pc.connectionState === 'failed') porRele(); }); setTimeout(() => { if (c === cam && !c.open) porRele(); }, 6000); }
  async function porRele() { if (enRele) return; enRele = true; const c0 = cam; cam = null; try { if (c0 && !c0.rele) c0.close(); } catch {} estado('Buscando los visuales por internet…');
    try { const L = await releMando(cod[0], cod[1], id, 'Espejo'); viaRele = true; const c = cam = L.orden; ded = L.dedos; c.on('data', lee); c.on('close', () => { if (c === cam) otra(); }); listo(); }
    catch { viaRele = false; otra('No encuentro los visuales. ¿Tienen el mando encendido?'); } finally { enRele = false; } }
  const foto = () => { const c = A.cur(), o = {}; for (const k in c) if (typeof c[k] === 'number' && A.info(k)) o[k] = c[k]; return o; };
  function lee(d) { if (!d || typeof d !== 'object') return; if (d.t === 'esp') return ponFoto(d); if (d.t === 'no') { clearTimeout(rT); return estado('Este código ya no vale: escanea el nuevo'); } if (d.t === 'adios') return otra('Han apagado el mando en los visuales');
    if (d.t !== 'e' || !d.e) return; const q = d.e, n = performance.now();
    if (q.cur) { alla = q.cur.n; estado('Espejo · ' + (q.cur.s || alla), true); if (pend && (alla === pend.n || n - pend.t > 3000)) pend = null;
      if (!pend && alla !== A.cur().name) { const i = A.all().findIndex(p => p.name === alla); if (i >= 0) { A.selectPreset(i); obj = A.cur(); quien = obj.name; S = foto(); } } }
    if (q.dope && q.dope.on !== A.dope() && n - (T.dope || 0) > 2500) A.dirPulsa(q.dope.on);
    if (q.val && !pend && alla === A.cur().name) { const c = A.cur(); for (const k in q.val) { const v = q.val[k], p = A.info(k); if (!p || typeof c[k] !== 'number' || n - (T[k] || 0) < 1500) continue; if (Math.abs(c[k] - v) > 1e-3 * ((p.max - p.min) || 1)) { c[k] = v; if (S) S[k] = v; A.syncParam(k); } } } }
  /* los mandos del preset: cada 90 ms, lo que ha cambiado en cur. Si cur es otro objeto (otra capa, otro preset) solo se vuelve a tomar nota */
  let obj = A.cur(); setInterval(() => { if (!vivo) return; const c = A.cur(), n = performance.now();
    if (c !== obj || !S) { obj = c; quien = c.name; S = foto(); return; }
    for (const k in c) { const v = c[k]; if (typeof v === 'number' && v !== S[k] && A.info(k)) { S[k] = v; T[k] = n; manda({ t: 'k', k, v }); } } }, 90);
  /* un preset elegido aquí (índice, subtipos, capa nueva): el estado de allá puede llegar aún con el anterior; pend lo aguanta hasta 3 s */
  const elige = (n, m) => { pend = { n, t: performance.now() }; quien = n; S = null; manda(m ? { t: 'pre', n, m } : { t: 'pre', n }); };
  /* el calco: toques de verdad (isTrusted) en la interfaz, menos el índice, los subtipos y los mandos del preset (esos van por cur) */
  let ult = null; const QUE = 'button,a,input,select,textarea,label,summary,[role=button],[role=option],[role=tab],[data-v],[data-sec]';
  function oye(ev) { if (!ev.isTrusted || !vivo || !(ev.target instanceof Element)) return; let el = ev.type === 'click' ? ev.target.closest(QUE) || ev.target : ev.target;
    if (el.closest('#espejo,#pdrop')) return; if (el.tagName === 'LABEL' && el.control) el = el.control; const ty = el.type || '', n = performance.now();
    if (ev.type === 'click') { if (el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit)$/.test(ty))) return; if (ult && ult.el === el && n - ult.t < 80) return; ult = { el, t: n }; }
    else if (/^(checkbox|radio|file|button|submit)$/.test(ty) || (el.id || '').startsWith('prm-')) return;
    if (el.id === 'dirb') T.dope = n; const d = { t: 'dom', ev: ev.type, q: ruta(el) }; if (ev.type !== 'click') d.v = el.value; manda(d); }
  for (const t of ['click', 'input', 'change']) document.addEventListener(t, oye, true);
  function ponFoto(d) { const c = document.getElementById('cams'); if (c && d.cams) { c.innerHTML = ''; for (const [v, t] of d.cams) c.add(new Option(t, v)); c.value = d.cam || ''; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !vivo) { intento = 0; llama(); } });
  estado('Conectando…'); llama();
  return { manda, elige, vivo: () => vivo };
}

/* camino de un elemento: el antepasado con id más cercano, los índices hasta él y su texto (por si allá la lista está en otro orden) */
const txt = e => (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
function ruta(el) { const p = []; let e = el; while (e && e !== document.body && !e.id) { const pa = e.parentElement; if (!pa) break; p.unshift([...pa.children].indexOf(e)); e = pa; } return { id: e && e !== document.body ? e.id : '', p, tag: el.tagName, tx: txt(el) }; }
function busca(q) { const base = q.id ? document.getElementById(q.id) : document.body; if (!base) return null; if (!q.p.length) return base; let e = base; for (const i of q.p) e = e?.children?.[i];
  if (e && e.tagName === q.tag && txt(e) === q.tx) return e; if (q.tx) { const o = [...base.getElementsByTagName(q.tag)].find(x => txt(x) === q.tx); if (o) return o; } return e && e.tagName === q.tag ? e : null; }
/* en el teléfono de los visuales (mando.js): repetir el toque y contar lo que el espejo no puede saber solo */
export function repite(d) { const e = busca(d.q || {}); if (!e) return; if (d.ev === 'click') { e.click(); return; } if (typeof d.v === 'string' && 'value' in e) e.value = d.v; e.dispatchEvent(new Event(d.ev === 'change' ? 'change' : 'input', { bubbles: true })); }
export function foto() { const c = document.getElementById('cams'); return { cams: c ? [...c.options].map(o => [o.value, o.text]) : [], cam: c?.value || '' }; }
