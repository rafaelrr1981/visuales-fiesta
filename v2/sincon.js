// SIN INTERNET (31-dic-2026, lo pidió el usuario): ☰ → «Sin internet». Guarda en el teléfono todo lo que puede pedir la app (la lista es todo.json, la crea el
// despliegue con tools/todo.py) en la caché 'visuales2-todo', que el service worker usa antes que la red (sw.js). Lo baja la propia página, no el service worker:
// así no lo corta el navegador a los pocos minutos. Una vez hecho, cada vez que la app se abre con red se ponen al día solos los archivos que cambiaron.
const $ = id => document.getElementById(id), mb = b => Math.round(b / 1048576) + ' MB', T = 'visuales2-todo';
let corre = false;
async function guarda(calla) {
  if (corre || !self.caches) return; corre = true; const est = $('todoest'), bar = $('todollena'), di = t => { if (est && (!calla || est.offsetParent)) est.textContent = t; };
  try {
    let L; try { const r = await fetch('todo.json?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; L = await r.json(); } catch { di('Sin conexión: no puedo saber qué falta. Prueba con wifi o con mejor cobertura.'); return; }
    const t = await caches.open(T), viejo = await t.match('__lista').then(r => r ? r.json() : {}).catch(() => ({})), huellas = {}, falta = [];
    const total = L.f.reduce((s, f) => s + f[1], 0); let hecho = 0, fallos = 0, i = 0, ult = 0;
    for (const [p, b, h] of L.f) { if (viejo[p] === h && await t.match(p)) { hecho += b; huellas[p] = h; } else falta.push([p, b, h]); }
    const pinta = () => { if (bar) bar.style.width = (100 * hecho / Math.max(1, total)).toFixed(1) + '%'; di(`Guardando… ${mb(hecho)} de ${mb(total)} (${Math.floor(100 * hecho / Math.max(1, total))} %)`); };
    pinta(); try { await navigator.storage?.persist?.(); } catch {}
    const obrero = async () => { while (i < falta.length) { const [p, b, h] = falta[i++];
      try { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw 0; await t.put(p, r); huellas[p] = h; hecho += b; } catch { fallos++; }
      if (performance.now() - ult > 250) { ult = performance.now(); pinta(); } if (i % 40 === 0) await t.put('__lista', new Response(JSON.stringify(huellas))); } };
    await Promise.all([obrero(), obrero(), obrero(), obrero()]); await t.put('__lista', new Response(JSON.stringify(huellas)));
    const vale = new Set(L.f.map(f => new URL(f[0], location.href).href)); vale.add(new URL('__lista', location.href).href);
    for (const k of await t.keys()) if (!vale.has(k.url) && new URL(k.url).origin === location.origin) await t.delete(k);   /* lo que ya no usa la app */
    pinta(); di(fallos ? `Guardado ${mb(hecho)} de ${mb(total)}. Faltan ${fallos} archivos: vuelve a pulsar con mejor conexión.` : `Todo guardado (${mb(total)}). La app ya funciona sin internet.`);
    try { localStorage.setItem('vf2.todo', '1'); } catch {}
  } finally { corre = false; }
}
export function monta() {
  $('todook')?.addEventListener('click', () => guarda(false));
  /* ya lo guardó alguna vez: con red, se pone al día solo a los 20 s (solo lo que cambió) */
  try { if (localStorage.getItem('vf2.todo') && navigator.onLine) setTimeout(() => guarda(true), 20000); } catch {}
  self.__todo = guarda;
}
