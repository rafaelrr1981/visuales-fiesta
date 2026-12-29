// PESTAÑA «GENTE» · todo lo que tiene que ver con personas en un sitio (lo pidió el usuario, 25-dic-2026):
//   quién sale (la cámara, los bailarines, Cuerpo 3D o la película de Pálpito) con sus opciones · dónde se ve el efecto (solo en la gente, o invertido) · los presets hechos para personas, por grupos.
// Debajo van los mandos movidos con el cuerpo y el detector (motion-ui.js). app.js le pasa lo que necesita (A).
export const GRUPOS_G = [
  ['Cuerpo entero', p => p.view === 'cuer' || p.view === 'aura', 'Motion Detect · Aura'],
  ['Silueta', p => p.view === 'apar' || p.view === 'body' || p.view === 'escu' && Math.round(p.euFig || 0) === 1, 'Apariciones · Talla'],
  ['Esqueletos', p => p.view === 'skel', 'Cara · Esqueletos neón'],
  ['Manos', p => p.view === 'esfera' || p.view === 'manos', 'Motion Detect · Esfera'],
  ['Cara', p => p.view === 'rx' || p.view === 'doble', 'Doble · Arcilla'],
];
const QUIEN = [['cam', 'Cámara'], ['gente', 'Bailarines'], ['cuerpo', 'Cuerpo 3D'], ['palpito', 'Pálpito']];
export function montaGenteTab(A) { const { $ } = A, box = $('gtab'), S1 = A.sec('Quién sale', 'p-md/quien', true), S2 = A.sec('El efecto en la gente', 'p-md/donde', true), S3 = A.sec('Presets de gente', 'p-md/pre', true), S4 = A.sec('Opciones', 'p-md/ops', true); box.append(S1.s, S2.s, S4.s, S3.s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };
  const ids = g => { const G = GRUPOS_G.find(q => q[0] === g); return G ? A.all().map((p, i) => p.oculto || !G[1](p) ? -1 : i).filter(i => i >= 0) : null; };
  const casilla = (t, v, f, hijo) => { const l = el('label', 'chk' + (hijo ? ' hijo' : '')), i = el('input'); i.type = 'checkbox'; i.checked = v; i.onchange = () => f(i.checked); l.append(i, ' ' + t); return l; };
  const fila = (t, L, v, f) => { const w = el('div', 'genf hijo'), r = el('div', 'btns'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', t); for (const [k, n] of L) { const b = el('button', k === v ? 'on' : '', n); b.setAttribute('aria-pressed', k === v); b.onclick = () => f(k); r.append(b); } w.append(el('p', 'srct', t), r); return w; };
  let firma = '';
  function pinta() { const now = A.fuente(), L = A.capa(); if (!L) return; const M = A.mascara(L), f = [now, A.hayImagen(), L.id, A.cur().name, !!L.pp, M && [M.invert, M.resto, M.part, A.personas.multi]].join(); if (f === firma && S1.b.firstChild) return; firma = f;
    // quién sale
    const g = el('div', 'srcg'); for (const [k, n] of QUIEN) { const on = k === 'cam' ? (now === 'cam-back' || now === 'cam-front') && A.hayImagen() : now === k, b = el('button', on ? 'on' : ''); b.innerHTML = A.ico(k === 'cam' ? 'cam-back' : k) + '<span></span>'; b.lastChild.textContent = n; b.setAttribute('aria-pressed', on); b.onclick = () => { if (!on) A.elige(k === 'cam' ? A.camara() : k); setTimeout(repinta, 30); }; g.append(b); }
    S1.b.replaceChildren(g); let P = null; try { P = A.panel(now); } catch (e) { console.warn('Gente', e); } S4.s.hidden = !P; if (P) { S4.s.querySelector('.lrh span').textContent = QUIEN.find(q => q[0] === now)?.[1] || 'Opciones'; S4.b.replaceChildren(P); }
    const nota = el('p', 'note'); nota.innerHTML = '<b>Bailarines</b>: personas inventadas que bailan al compás y valen para cualquier efecto. Los bailes son de bailarines profesionales: AIST++ (Google, CC BY 4.0). Los cuerpos parten de MakeHuman (CC0). <b>Cuerpo 3D</b>: un cuerpo que copia lo que haces. <b>Pálpito</b>: tu vídeo ya procesado.'; S1.b.append(nota);
    // dónde se ve: la máscara de gente de esta capa
    S2.b.replaceChildren(casilla('Solo en la gente', !!M, v => { if (v) { A.pon(L); if (!A.hayImagen()) A.elige(A.camara()); } else A.quita(M, L); repinta(); })); if (M) { const e = el('p', 'note hijo'); e.id = 'gtest'; e.setAttribute('role', 'status'); S2.b.append(e); estado(); S2.b.append(casilla('Invertir', !!M.invert, v => { M.invert = v; A.sucia(); repinta(); }, true), fila('Lo demás', [[0, 'Negro'], [1, 'La imagen']], M.resto ? 1 : 0, k => { M.resto = k; A.sucia(); repinta(); }));
      if (A.personas.multi) S2.b.append(fila('Qué parte', Object.entries(A.partes), M.part || 'all', k => { M.part = k; A.sucia(); repinta(); })); } S2.b.append(casilla('Un color por persona', !!L.pp, v => { L.pp = v; if (v && !A.hayImagen()) A.elige(A.camara()); A.sucia(); repinta(); })); if (L.pp) { const e = el('p', 'note hijo'); e.id = 'gtpp'; e.setAttribute('role', 'status'); S2.b.append(e); estado(); }
    const n2 = el('p', 'note', 'Recorta el efecto por la silueta de las personas. «Invertir» lo deja solo en el fondo. «Lo demás» es lo que se ve donde no hay efecto. Vale para cualquier preset y para la capa que estés editando. «Un color por persona» tiñe el efecto con el color de quien esté más cerca: hasta seis colores, y cada uno conserva el suyo al cruzarse.'); S2.b.append(n2);
    // presets, en cinco fichas
    const c = el('div', 'gtp'), all = A.all(); for (const [n, q, cara] of GRUPOS_G) { const I = ids(n); if (!I.length) continue; const mia = I.find(i => all[i].name === A.cur().name), i = mia ?? I.find(i => all[i].name === cara) ?? I[0], b = A.thumb(all[i], n, I.length); b.className = mia != null ? 'on' : ''; b.removeAttribute('role'); b.onclick = () => A.abre(n); c.append(b); } S3.b.replaceChildren(c); }
  // lo que está haciendo la máscara, mientras no se ve
  function estado() { const e = $('gtest'), L = A.capa(), q = $('gtpp'); if (q) { const n = A.gente(L); q.textContent = !n ? A.hayImagen() ? 'Buscando a la gente…' : 'Falta la imagen: enciende la cámara o elige los bailarines.' : n === 1 ? '1 persona' : n + ' personas'; } if (!e || !L) return; const s = A.personas.state; e.textContent = s === 'error' ? 'No arranca: ' + A.personas.err : s !== 'ready' ? 'Preparando el detector…' : !L.maskTex ? A.hayImagen() ? 'Buscando a la gente…' : 'Falta la imagen: enciende la cámara o elige los bailarines.' : ''; }
  const repinta = () => { firma = ''; pinta(); };
  // el modelo por partes tarda en llegar: cuando está, salen sus botones
  setInterval(() => { if (box.offsetParent) { pinta(); estado(); } }, 700);
  return { pinta: repinta, ids, mando: () => { const L = A.capa(), M = L && A.mascara(L); return { s: M ? 1 : 0, i: M?.invert ? 1 : 0, c: L?.pp ? 1 : 0 }; }, orden: d => { const L = A.capa(); if (!L) return; let M = A.mascara(L); if (d.s != null && !!d.s !== !!M) { if (d.s) M = A.pon(L); else { A.quita(M, L); M = null; } } if (d.i != null && M) { M.invert = !!d.i; A.sucia(); } if (d.c != null) { L.pp = !!d.c; A.sucia(); } if (box.offsetParent) repinta(); } }; }
