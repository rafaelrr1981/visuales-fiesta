// LEA-FAR · proyectos: se guardan en el propio dispositivo (IndexedDB) con una biblioteca de medios sin duplicados
// (cada vídeo o foto se guarda una sola vez aunque lo usen varios proyectos) y se exportan/importan como un único
// archivo .leafar.zip con todo dentro (project.json + miniatura + medios).
const DB = 'leafar2-proyectos';   // Visuales 2: base de datos propia (ver v2data.js)
let dbp = null;
function db() {
  return dbp ||= new Promise((res, rej) => { const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('projects', { keyPath: 'id' }); d.createObjectStore('media', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function tx(name, mode, fn) {
  return db().then(d => new Promise((res, rej) => { const t = d.transaction(name, mode), q = fn(t.objectStore(name)); let out;
    if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error || new Error('Sin espacio para guardar')); }));
}
export const projects = {
  list: () => tx('projects', 'readonly', s => s.getAll()),
  get: id => tx('projects', 'readonly', s => s.get(id)),
  put: p => tx('projects', 'readwrite', s => s.put(p)),
  del: id => tx('projects', 'readwrite', s => s.delete(id)),
};
// huella rápida de un archivo: tamaño + primeros y últimos 64 KB (FNV-1a doble)
async function fingerprint(b) {
  const n = b.size, a = new Uint8Array(await b.slice(0, 65536).arrayBuffer()), z = new Uint8Array(await b.slice(Math.max(0, n - 65536)).arrayBuffer());
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ n; for (const u of [a, z]) for (let i = 0; i < u.length; i++) { h1 = Math.imul(h1 ^ u[i], 16777619); h2 = Math.imul(h2 ^ u[i], 2246822519) ^ (h2 >>> 13); }
  return 'm' + n.toString(36) + '-' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
export const media = {
  async put(b, name) {
    if (!b) return null; const id = await fingerprint(b);
    const has = await tx('media', 'readonly', s => s.getKey(id));
    if (has == null) await tx('media', 'readwrite', s => s.put({ id, blob: b, name: name || b.name || 'archivo', type: b.type || '', size: b.size, added: Date.now() }));
    return id;
  },
  async get(id) { if (!id) return null; const r = await tx('media', 'readonly', s => s.get(id)); return r ? new File([r.blob], r.name, { type: r.type }) : null; },
  async meta(id) { const r = await tx('media', 'readonly', s => s.get(id)); return r ? { name: r.name, type: r.type, size: r.size } : null; },
  keys: () => tx('media', 'readonly', s => s.getAllKeys()),
  del: id => tx('media', 'readwrite', s => s.delete(id)),
};
// borra los medios que ya no usa ningún proyecto (ni la sesión, que pasa sus referencias en keep)
export async function collectGarbage(keep = []) {
  const used = new Set(keep.filter(Boolean)); for (const p of await projects.list()) (p.media || []).forEach(id => used.add(id));
  for (const id of await media.keys()) if (!used.has(id)) await media.del(id);
}

// ---------------------------------------------------------------- ZIP (sin compresión; lee también zips comprimidos)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
async function crc32(b, prog) {
  let c = 0xFFFFFFFF; const CH = 4 << 20;
  for (let o = 0; o < b.size; o += CH) { const u = new Uint8Array(await b.slice(o, o + CH).arrayBuffer()); for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); prog && prog(Math.min(1, (o + CH) / b.size)); }
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function dosTime(d) { return [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()]; }
export async function zip(entries, prog) {
  const enc = new TextEncoder(), parts = [], central = [], [tm, dt] = dosTime(new Date()); let off = 0;
  const total = entries.reduce((a, e) => a + e.blob.size, 0) || 1; let done = 0;
  for (const e of entries) {
    const nm = enc.encode(e.name), sz = e.blob.size, crc = await crc32(e.blob, f => prog && prog((done + f * sz) / total)); done += sz;
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
    parts.push(h.buffer, nm, e.blob);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, nm); off += 30 + nm.length + sz;
  }
  const cd = central.reduce((a, b) => a + b.byteLength, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cd, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}
export async function unzip(b) {
  const tn = Math.min(b.size, 65557), tail = new DataView(await b.slice(b.size - tn).arrayBuffer()); let e = -1;
  for (let i = tn - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Ese archivo no es un proyecto de LEA-FAR');
  const n = tail.getUint16(e + 10, true), cdSize = tail.getUint32(e + 12, true), cdOff = tail.getUint32(e + 16, true);
  const cd = new DataView(await b.slice(cdOff, cdOff + cdSize).arrayBuffer()), dec = new TextDecoder(), out = {}; let p = 0;
  for (let k = 0; k < n; k++) {
    const method = cd.getUint16(p + 10, true), csz = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), lo = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl)); p += 46 + nl + xl + cl;
    const lh = new DataView(await b.slice(lo, lo + 30).arrayBuffer()), st = lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    let data = b.slice(st, st + csz);
    if (method === 8) data = await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    else if (method !== 0) throw new Error('El archivo usa una compresión que no conozco');
    out[name] = data;
  }
  return out;
}
const safe = s => (s || 'archivo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').slice(0, 60);
// proyecto → archivo único
export async function exportProject(P, prog) {
  const files = [], map = {};
  for (const id of P.media || []) { const f = await media.get(id); if (!f) continue; const path = 'media/' + id + '-' + safe(f.name); map[id] = { path, name: f.name, type: f.type }; files.push({ name: path, blob: f }); }
  const json = JSON.stringify({ format: 'leafar-project', version: 1, app: 'LEA-FAR Visuals', name: P.name, created: P.created, updated: P.updated, summary: P.summary, state: P.state, media: map },
    (k, v) => ArrayBuffer.isView(v) ? Array.from(v) : v);
  const entries = [{ name: 'project.json', blob: new Blob([json], { type: 'application/json' }) }];
  if (P.thumb) entries.push({ name: 'thumb.webp', blob: P.thumb });
  return { blob: await zip([...entries, ...files], prog), name: safe(P.name) + '.leafar.zip' };
}
// archivo único → proyecto nuevo en este dispositivo
export async function importProject(file, prog) {
  const z = await unzip(file); if (!z['project.json']) throw new Error('Ese archivo no es un proyecto de LEA-FAR');
  const J = JSON.parse(await z['project.json'].text()); if (J.format !== 'leafar-project') throw new Error('Ese archivo no es un proyecto de LEA-FAR');
  const remap = {}, ids = Object.keys(J.media || {}); let k = 0;
  for (const id of ids) { const m = J.media[id], b = z[m.path]; if (!b) continue; remap[id] = await media.put(new File([b], m.name, { type: m.type }), m.name); prog && prog(++k / ids.length); }
  const fix = o => { if (Array.isArray(o)) return o.map(fix); if (o && typeof o === 'object') { const r = {}; for (const key in o) r[key] = fix(o[key]); return r; } return typeof o === 'string' && remap[o] ? remap[o] : o; };
  const P = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: J.name || 'Proyecto importado', created: J.created || Date.now(), updated: Date.now(),
    summary: J.summary || '', state: fix(J.state), media: Object.values(remap), thumb: z['thumb.webp'] || null };
  P.bytes = 0; for (const id of P.media) { const m = await media.meta(id); if (m) P.bytes += m.size; }
  await projects.put(P); return P;
}
export async function storageInfo() { try { const e = await navigator.storage.estimate(); return e; } catch { return null; } }
export async function askPersist() { try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist(); } catch {} return false; }
