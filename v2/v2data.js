// VISUALES 2 · datos propios. Visuales 1 (la app de la raíz) y Visuales 2 comparten el mismo sitio web, así que comparten
// el almacenamiento del navegador. Para que Visuales 2 no toque nunca lo de Visuales 1, todo lo suyo va con otros nombres
// (vf2.*, visuales2-kv, leafar2-proyectos, leafar2-mundos). La primera vez que se abre, copia lo que ya tenías en
// Visuales 1 (ajustes, presets, favoritos, fotos de la cabeza, proyectos y medios, piezas de Mundos) y a partir de ahí
// cada versión sigue por su cuenta.
export const V2 = { ls: 'vf2.', kv: 'visuales2-kv', projects: 'leafar2-proyectos', worlds: 'leafar2-mundos' };
const COPY = [['visuales-kv', V2.kv], ['leafar-proyectos', V2.projects], ['leafar-mundos', V2.worlds]];
const done = () => localStorage.getItem('vf2.__desdeV1');
function req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function cloneDB(from, to) {
  const list = indexedDB.databases ? await indexedDB.databases() : null;
  if (list && !list.some(d => d.name === from)) return 0;
  const src = await req(indexedDB.open(from)); let n = 0;
  try {
    const names = [...src.objectStoreNames]; if (!names.length) return 0;
    const meta = {}; { const t = src.transaction(names); for (const s of names) { const o = t.objectStore(s); meta[s] = { keyPath: o.keyPath, autoIncrement: o.autoIncrement }; } }
    const dstOpen = indexedDB.open(to, src.version);
    dstOpen.onupgradeneeded = () => { const d = dstOpen.result; for (const s of names) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, meta[s].keyPath == null ? { autoIncrement: meta[s].autoIncrement } : meta[s]); };
    const dst = await req(dstOpen);
    try {
      for (const s of names) {
        // de una tienda en una tienda, por tandas, para no tener todos los vídeos en memoria a la vez
        let last = null;
        for (;;) {
          const t = src.transaction(s), o = t.objectStore(s);
          const range = last == null ? null : IDBKeyRange.lowerBound(last, true);
          const keys = await req(o.getAllKeys(range, 20)); if (!keys.length) break;
          const vals = await req(o.getAll(range, 20));
          await new Promise((res, rej) => { const w = dst.transaction(s, 'readwrite'), wo = w.objectStore(s);
            keys.forEach((k, i) => meta[s].keyPath == null ? wo.put(vals[i], k) : wo.put(vals[i])); w.oncomplete = res; w.onerror = w.onabort = () => rej(w.error); });
          n += keys.length; last = keys[keys.length - 1]; if (keys.length < 20) break;
        }
      }
    } finally { dst.close(); }
  } finally { src.close(); }
  return n;
}
if (!done()) {
  try {
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('vf.') && k !== 'vf.glLost') localStorage.setItem('vf2.' + k.slice(3), localStorage.getItem(k)); }
  } catch {}
  for (const [a, b] of COPY) { try { await cloneDB(a, b); } catch (e) { console.warn('Visuales 2: no se pudo copiar ' + a, e); } }
  try { localStorage.setItem('vf2.__desdeV1', String(Date.now())); } catch {}
}
