// VISUALES 2 · VECTOR 3D · Worker: hace los cortes y el reparto de partículas sin parar la imagen
import { buildVec } from './vec3dgeo.js';
import { MODELS } from './vec3dmodels.js';
const cache = {};
onmessage = e => { const { id, name, mesh, key, opt } = e.data;
  try { let m = mesh; if (name) m = cache[name] ||= MODELS[name](); else if (m) { cache.ext = { key, m }; } else if (cache.ext && cache.ext.key === key) m = cache.ext.m; if (!m) throw new Error('sin modelo');
    const g = buildVec(m, opt); g.base.uv = Float32Array.from(g.base.uv);
    postMessage({ id, g }, [g.inst, g.base.uv.buffer]); } catch (err) { postMessage({ id, err: (err && err.message) || String(err) }); } };
