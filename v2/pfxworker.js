// VISUALES 2 · PIXEL FX (en segundo plano): calcula los efectos de pixelfx (patch-gg, MIT) y devuelve cada capa
// como píxeles RGBA. Cada capa es una rejilla de píxeles (por ejemplo 320×180) donde viven varios efectos a la vez.
import { createFrame, clearFrame, createFx, composite } from './lib/pixelfx/src/core/index.js';

const mods = new Map(), live = new Map(), frames = new Map();
const load = id => { if (!/^[a-z]+\/[a-z0-9-]+$/.test(id)) return Promise.reject(new Error('efecto desconocido: ' + id));
  if (!mods.has(id)) mods.set(id, import(`./lib/pixelfx/src/fx/${id}.js`).catch(e => { mods.delete(id); throw e; })); return mods.get(id); };
self.onmessage = async e => {
  const m = e.data;
  if (m.t === 'play') {
    try { const mod = await load(m.id); if (m.cancel) return; const meta = mod.meta || {}, o = { ...m.o };
      const org = meta.origin || [0, 0]; if (o.x == null) o.x = org[0]; if (o.y == null) o.y = org[1];
      if (m.rel) { o.x += org[0]; o.y += org[1]; }   // en mosaico: x, y es la esquina de la baldosa, no el punto de anclaje del efecto
      live.set(m.h, { fx: createFx(mod, o), layer: m.layer || 'world', loop: !!meta.loop, dur: meta.duration || 1, life: m.life || 0, age: 0, z: m.z || 0, mv: m.mv || null }); }
    catch (err) { self.postMessage({ t: 'err', h: m.h, msg: String(err && err.message || err) }); self.postMessage({ t: 'done', hs: [m.h] }); }
  } else if (m.t === 'stop') { const L = live.get(m.h); if (L) L.fx.stop(); }
  else if (m.t === 'kill') live.delete(m.h);
  else if (m.t === 'clear') { for (const [h, L] of live) if (!m.layer || L.layer === m.layer) { if (m.soft) L.fx.stop(); else live.delete(h); } }
  else if (m.t === 'meta') { try { const mod = await load(m.id); self.postMessage({ t: 'meta', id: m.id, meta: JSON.parse(JSON.stringify(mod.meta || {})) }); } catch (err) { self.postMessage({ t: 'meta', id: m.id, err: String(err) }); } }
  else if (m.t === 'tick') {
    const dt = Math.min(0.1, Math.max(0, m.dt)), out = {}, done = [], tr = [];
    for (const [h, L] of live) { L.fx.update(dt); L.age += dt;
      // los que se mueven (bichos que cruzan la pantalla): avanzan y se van al salir por un lado
      if (L.mv) { const o = L.fx.options, v = L.mv; o.x += (v.vx || 0) * dt; o.y += (v.vy || 0) * dt + (v.bob ? Math.sin(L.age * v.bob) * v.bobA * dt : 0);
        if (v.x0 != null && (o.x < v.x0 || o.x > v.x1)) { live.delete(h); done.push(h); continue; } }
      if (L.life && L.age > L.life) L.fx.stop(); if (L.fx.done()) { live.delete(h); done.push(h); } }
    for (const [name, [w, h]] of Object.entries(m.sizes)) {
      let F = frames.get(name); if (!F || F.w !== w || F.h !== h) { F = createFrame(w, h); frames.set(name, F); }
      clearFrame(F); let n = 0; const list = [...live.values()].filter(L => L.layer === name).sort((a, b) => a.z - b.z);
      for (const L of list) { try { L.fx.draw(F); n++; } catch (err) { console.warn('pixelfx', err); } }
      const buf = m.bufs && m.bufs[name] && m.bufs[name].byteLength === w * h * 4 ? new Uint8ClampedArray(m.bufs[name]) : new Uint8ClampedArray(w * h * 4);
      if (n) composite(F, buf, null); else buf.fill(0);
      out[name] = { w, h, buf: buf.buffer, n }; tr.push(buf.buffer);
    }
    self.postMessage({ t: 'frame', layers: out, done, alive: [...live.keys()] }, tr);
  }
};
