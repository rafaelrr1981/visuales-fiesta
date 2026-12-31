// VISUALES 2 · MANDO AVANZADO (espejo). index.html?espejo#sala.llave en el otro teléfono: la misma app, con su índice, sus subtipos y sus paneles, pero sin
// dibujar nada (fondo negro; ni cámara ni micrófono: app.js no arranca frame()). Entra como un mando más (mando.js en el teléfono de los visuales): lo que se toca
// aquí viaja como órdenes ('pre', 'k') y lo que cambia alla (Dope!, otro mando) llega con el estado ('e') y se pone aquí sin volver a mandarlo.
import { loadPeer, SIG } from './remote.js';
import { releMando, SOLO_RELE } from './rele.js';

export function montaEspejo(A) {
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem('vf2espejo.' + k); localStorage.setItem('vf2espejo.' + k, v); } catch {} };
  const h0 = location.hash.slice(1); if (/^vf2m-[a-z0-9]{10}\.[^.]+$/.test(h0)) ls('cod', h0); try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  const cod = (ls('cod') || '').split('.'), id = ls('id') || 'e' + Math.random().toString(36).slice(2, 12); ls('id', id);
  let peer = null, cam = null, ded = null, vivo = false, viaRele = false, enRele = false, rT = 0, intento = 0, S = null, quien = A.cur().name, pend = null, alla = '';
  const T = {}, pill = document.createElement('div'), tx = document.createElement('span'), vuelta = document.createElement('a');
  pill.id = 'espejo'; pill.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:60;display:flex;gap:10px;align-items:center;padding:6px 12px;border-radius:16px;background:rgba(20,20,20,.85);color:#ccc;font:13px system-ui;pointer-events:auto;max-width:92vw;white-space:nowrap;overflow:hidden';
  vuelta.textContent = 'Mando simple'; vuelta.href = 'mando.html' + location.search.replace(/[?&]espejo\b/, '').replace(/^&/, '?'); vuelta.style.cssText = 'color:#8cf';
  pill.append(tx, vuelta); document.body.append(pill); document.documentElement.style.background = document.body.style.background = '#000';
  const estado = (t, ok) => { vivo = !!ok; tx.textContent = (ok ? '● ' : '○ ') + t; tx.style.color = ok ? '#9e9' : '#e99'; };
  const manda = d => { try { if (cam?.open) cam.send(d); } catch {} };
  function otra(x) { clearTimeout(rT); try { cam?.close(); } catch {} try { ded?.close(); } catch {} cam = ded = null; intento++; estado(x || 'Reconectando…'); rT = setTimeout(llama, Math.min(6000, 700 + intento * 700)); }
  function listo() { intento = 0; S = null; estado('Espejo' + (alla ? ' · ' + alla : ''), true); }
  async function llama() { if (cod.length !== 2) return estado('Falta el código: ábrelo desde el mando'); clearTimeout(rT); if (SOLO_RELE || viaRele) return porRele();
    try { if (!peer || peer.destroyed) { const Peer = await loadPeer(); peer = new Peer({ debug: 1, ...(SIG || {}) }); peer.on('error', e => { if (e.type !== 'peer-unavailable') { try { peer.destroy(); } catch {} peer = null; } if (!vivo) porRele(); }); } else if (peer.disconnected) peer.reconnect(); if (!peer.open) await new Promise((ok, ko) => { const t = setTimeout(ko, 8000); peer.once('open', () => { clearTimeout(t); ok(); }); }); } catch { return porRele(); }
    const m = { k: cod[1], id, nombre: 'Espejo' }, c = cam = peer.connect(cod[0], { metadata: m, reliable: true, label: 'orden' });
    c.on('open', () => { ded = peer.connect(cod[0], { metadata: m, reliable: false, serialization: 'json', label: 'dedos' }); listo(); });
    c.on('data', lee); c.on('close', () => { if (c === cam) otra(); }); c.on('error', () => { if (c === cam) porRele(); }); const pc = c.peerConnection; pc?.addEventListener('connectionstatechange', () => { if (c === cam && pc.connectionState === 'failed') porRele(); }); setTimeout(() => { if (c === cam && !c.open) porRele(); }, 6000); }
  async function porRele() { if (enRele) return; enRele = true; const c0 = cam; cam = null; try { if (c0 && !c0.rele) c0.close(); } catch {} estado('Buscando los visuales por internet…');
    try { const L = await releMando(cod[0], cod[1], id, 'Espejo'); viaRele = true; const c = cam = L.orden; ded = L.dedos; c.on('data', lee); c.on('close', () => { if (c === cam) otra(); }); listo(); }
    catch { viaRele = false; otra('No encuentro los visuales. ¿Tienen el mando encendido?'); } finally { enRele = false; } }
  const foto = () => { const c = A.cur(), o = {}; for (const k in c) if (typeof c[k] === 'number' && A.info(k)) o[k] = c[k]; return o; };
  function lee(d) { if (!d || typeof d !== 'object') return; if (d.t === 'no') { clearTimeout(rT); return estado('Este código ya no vale: escanea el nuevo'); } if (d.t === 'adios') return otra('Han apagado el mando en los visuales');
    if (d.t !== 'e' || !d.e) return; const q = d.e, n = performance.now();
    if (q.cur) { alla = q.cur.n; estado('Espejo · ' + (q.cur.s || alla), true); if (pend && (alla === pend.n || n - pend.t > 3000)) pend = null;
      if (!pend && alla !== A.cur().name) { const i = A.all().findIndex(p => p.name === alla); if (i >= 0) { A.selectPreset(i); quien = A.cur().name; S = foto(); } } }
    if (q.val && !pend && alla === A.cur().name) { const c = A.cur(); for (const k in q.val) { const v = q.val[k], p = A.info(k); if (!p || typeof c[k] !== 'number' || n - (T[k] || 0) < 1500) continue; if (Math.abs(c[k] - v) > 1e-3 * ((p.max - p.min) || 1)) { c[k] = v; if (S) S[k] = v; A.syncParam(k); } } } }
  /* lo que se toca aquí: se mira cada 90 ms qué ha cambiado y se manda solo eso */
  setInterval(() => { if (!vivo) return; const c = A.cur(), n = performance.now();
    /* al cambiar de preset aquí, el estado de allá puede llegar aún con el anterior: pend lo aguanta hasta 3 s */
    if (c.name !== quien) { quien = c.name; pend = { n: c.name, t: n }; manda({ t: 'pre', n: c.name }); S = foto(); return; }
    if (!S) { S = foto(); return; }
    for (const k in c) { const v = c[k]; if (typeof v === 'number' && v !== S[k] && A.info(k)) { S[k] = v; T[k] = n; manda({ t: 'k', k, v }); } } }, 90);
  /* pend guarda el nombre: el estado de alla puede llegar con el preset anterior mientras cambia */
  const pon = pend; void pon;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !vivo) { intento = 0; llama(); } });
  estado('Conectando…'); llama();
  return { manda, vivo: () => vivo };
}
