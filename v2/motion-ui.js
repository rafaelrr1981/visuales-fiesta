// MOTION DETECT · la pestaña: encenderlo para cualquier preset, ver lo que ve la cámara, elegir motor, repartir señales y gestos.
// app.js le pasa lo que necesita (A) y llama a paso() una vez por fotograma y a aplica(P) con los parámetros de cada preset.
import { Motion, MOTORES, SENALES, GESTOS, ACCIONES, GESTOS_DEF, aplicaRutas, Acciones, pintaVista } from './motion.js';

export function montaMotion(A) {
  const { $, store } = A, M = new Motion(), acc = new Acciones();
  const cfg = Object.assign({ on: false, motor: 'mp', suave: 0.45, maxP: 2, gest: { ...GESTOS_DEF } }, store.get('md', {})), rutas = store.get('mdRutas', {}); let golpe = 0, negro = 0, tono = 0, tonoA = 0, src = null, cam = false;
  const guarda = () => store.set('md', cfg), guardaR = () => store.set('mdRutas', rutas), propio = p => p.view === 'aura' || p.view === 'esfera';
  // reparto automático: los mismos mandos que mueven los dedos en la pantalla, ahora con las manos
  function auto() { const sp = A.curSpec(), k = g => sp[g] && sp[g].k, L = [['my', k('v1') || k('v2'), 0.85], ['mx', sp.h1 && sp.h1.k || sp.h2 && sp.h2.k, 0.8], ['mab', k('v2'), 0.8], ['sep', k('h2'), 0.8], ['mgi', 'hue', 0.5]], u = new Set(), out = []; for (const [s, q, a] of L) { if (!q || u.has(q) || !A.info(q)) continue; u.add(q); out.push({ s, k: q, a }); } return out; }
  const deEste = () => rutas[A.cur().name] || auto(), mias = () => rutas[A.cur().name] ||= auto().map(r => ({ ...r }));
  const activo = () => cfg.on || A.vistas().some(v => v === 'aura' || v === 'esfera' || v === 'apar');
  // ---------- un paso por fotograma ----------
  function paso(t) { golpe = 0; if (!activo()) { src = null; return; } src = A.src(); const vs = A.vistas(), aura = vs.includes('aura') || vs.includes('apar'), esf = vs.includes('esfera');
    M.paso(src, { manos: cfg.on || esf, cuerpo: true, silueta: aura, maxP: cfg.maxP, mirror: !!A.cur().mirror, motor: cfg.motor, suave: cfg.suave }, t); const ev = M.eventos(); M.evs = ev;
    if (cfg.on) acc.paso(M, cfg.gest, ev, hacer); tonoA += (tono - tonoA) * 0.12; }
  function hacer(a, g) { const l = (GESTOS.find(x => x.k === g) || {}).l; if (a === 'golpe') { golpe = 1; return; } if (a === 'tono') tono += 60; else if (a === 'sig') A.salta(1); else if (a === 'ant') A.salta(-1); else if (a === 'dope') A.dope(); else if (a === 'negro') negro = negro ? 0 : 1; A.aviso(l, (ACCIONES.find(x => x.k === a) || {}).l); }
  function aplica(P) { P.motion = activo() ? M : null; P.mdGolpe = golpe; if (!cfg.on) return; if (golpe) { P.lv = [Math.max(0.95, P.lv[0] || 0), P.lv[1], P.lv[2], 1]; } aplicaRutas(P, deEste(), M, A.info); if (tonoA > 0.5) P.hue = (((P.hue || 0) + tonoA + 180) % 360 + 360) % 360 - 180; if (negro) P.master = 0; }
  async function enciende(on) { cfg.on = on; guarda(); if (on && !A.hay()) { try { await A.camara(); } catch (e) { A.toast('No se pudo abrir la cámara: ' + (e.message || e)); } } pinta(); }
  // ---------- la pestaña ----------
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, opts = (s, L, v) => { for (const o of L) { const e = el('option', '', o.l); e.value = o.k; s.appendChild(e); } s.value = v; };
  function pinta() { const cur = A.cur(); $('mdon').classList.toggle('on', cfg.on); $('mdon').setAttribute('aria-pressed', cfg.on); $('mdon').textContent = cfg.on ? 'Motion Detect: encendido' : 'Encender Motion Detect';
    $('mdpre').innerHTML = ''; for (const n of A.presets()) { const b = el('button', 'mdp' + (cur.name === n ? ' on' : '')); b.type = 'button'; const im = el('img'); im.src = 'thumbs/' + A.slug(n) + '.webp'; im.alt = ''; im.onerror = () => im.remove(); b.append(im, el('span', '', n.split(' · ').pop())); b.onclick = async () => { A.elige(n); if (!A.hay()) try { await A.camara(); } catch {} pinta(); }; $('mdpre').appendChild(b); }
    $('mdmot').innerHTML = ''; for (const m of MOTORES) { const b = el('button', cfg.motor === m.id ? 'on' : '', m.l); b.type = 'button'; b.setAttribute('aria-pressed', cfg.motor === m.id); b.onclick = () => { cfg.motor = m.id; guarda(); pinta(); }; $('mdmot').appendChild(b); } $('mdmotd').textContent = MOTORES.find(m => m.id === cfg.motor).d;
    // rutas señal → mando
    const box = $('mdrut'), L = deEste(); box.innerHTML = ''; if (!L.length) box.appendChild(el('p', 'note', 'Nada asignado: pulsa «＋ Añadir» o «Automático».'));
    L.forEach((r, i) => { const row = el('div', 'mod'), s1 = el('select'), s2 = el('select'), w = el('div'), a = el('input'), o = el('output'), x = el('button', '', '×'); s1.setAttribute('aria-label', 'Señal'); let g = null, og; for (const s of SENALES) { if (s.g !== g) { og = el('optgroup'); og.label = g = s.g; s1.appendChild(og); } const e = el('option', '', s.l); e.value = s.k; og.appendChild(e); } s1.value = r.s;
      s2.setAttribute('aria-label', 'Mando'); let hay = false; for (const [gl, it] of A.mandos()) { if (!it.length) continue; const G = el('optgroup'); G.label = gl; for (const t of it) { const e = el('option', '', t.l); e.value = t.k; G.appendChild(e); if (t.k === r.k) hay = true; } s2.appendChild(G); } if (!hay) { const e = el('option', '', (A.info(r.k) || { l: r.k }).l); e.value = r.k; s2.prepend(e); } s2.value = r.k;
      a.type = 'range'; a.min = -1; a.max = 1; a.step = 0.05; a.value = r.a; a.setAttribute('aria-label', 'Cuánto'); o.textContent = Math.round(r.a * 100) + '%'; x.type = 'button'; x.setAttribute('aria-label', 'Quitar'); x.style.padding = '0'; w.style.cssText = 'display:grid;gap:2px'; w.append(a, o);
      s1.onchange = () => { mias()[i].s = s1.value; guardaR(); }; s2.onchange = () => { mias()[i].k = s2.value; guardaR(); }; a.oninput = () => { mias()[i].a = +a.value; o.textContent = Math.round(a.value * 100) + '%'; guardaR(); }; x.onclick = () => { mias().splice(i, 1); guardaR(); pinta(); }; row.append(s1, s2, w, x); box.appendChild(row); });
    $('mdauto').disabled = !rutas[cur.name];
    // gestos → acciones
    const G = $('mdges'); G.innerHTML = ''; for (const g of GESTOS) { const r = el('label', 'mdg'), s = el('select'); opts(s, ACCIONES, cfg.gest[g.k] || ''); s.onchange = () => { cfg.gest[g.k] = s.value; guarda(); }; r.append(el('span', '', g.l), s); G.appendChild(r); }
    $('mdsua').value = cfg.suave; $('mdnp').value = cfg.maxP; $('mdnpo').textContent = cfg.maxP; }
  const barras = $('mdbar'); for (const s of SENALES.filter(s => ['mx', 'my', 'mab', 'mpi', 'mgi', 'sep', 'cbr', 'cal', 'mov'].includes(s.k))) { const r = el('div', 'mdb'), i = el('i'); r.append(el('span', '', s.l), i); r.dataset.k = s.k; r.dataset.c = s.c; barras.appendChild(r); }
  $('mdon').onclick = () => enciende(!cfg.on); $('mdadd').onclick = () => { const L = mias(), u = new Set(L.map(r => r.s)), s = SENALES.find(q => !u.has(q.k)) || SENALES[0], k = A.mandos().flatMap(g => g[1]).find(q => !L.some(r => r.k === q.k) && A.info(q.k)); L.push({ s: s.k, k: k ? k.k : 'bright', a: 0.6 }); guardaR(); pinta(); };
  $('mdauto').onclick = () => { delete rutas[A.cur().name]; guardaR(); pinta(); }; $('mdsua').oninput = e => { cfg.suave = +e.target.value; guarda(); }; $('mdnp').oninput = e => { cfg.maxP = +e.target.value; $('mdnpo').textContent = cfg.maxP; guarda(); };
  $('mdre').onclick = () => { M.det.restart(M.det.dlg === 'GPU' ? 'CPU' : 'GPU'); A.toast('Detector: ahora con ' + (M.det.force === 'CPU' ? 'el procesador' : 'la tarjeta gráfica')); };
  // vista previa, estado y barras: solo con la pestaña a la vista
  let tv = 0; const vista = () => { if (!A.visible() || performance.now() - tv < 66) return; tv = performance.now(); const c = $('mdview'); if (!activo()) { const x = c.getContext('2d'); x.fillStyle = '#04070c'; x.fillRect(0, 0, c.width, c.height); $('mdst').textContent = 'Apagado. Enciéndelo para mover este preset con las manos y el cuerpo, o abre uno de los dos presets.'; return; }
    pintaVista(c, src, M, !!A.cur().mirror); $('mdst').textContent = M.estado(); for (const r of barras.children) { r.lastChild.style.transform = 'scaleX(' + (M.S[r.dataset.k] || 0).toFixed(3) + ')'; r.style.opacity = 0.35 + 0.65 * M.pres[r.dataset.c]; } };
  if (cfg.on) cfg.on = false;   // al abrir la app, apagado: que la cámara no se encienda sola
  return { M, cfg, paso: t => { paso(t); vista(); }, aplica, pinta, enciende, activo, auto };
}
