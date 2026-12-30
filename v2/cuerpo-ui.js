// CUERPO 3D como fuente · lo que se elige en la pestaña IN: estilo, colores, suelo, qué cámara copia y cuánta fluidez. Vale para la capa principal y para las demás.
import { DeCuerpo } from './fuentes.js';
import { CU_PARAMS } from './presets.js';
const FILAS = [['Cuerpo', 'cuForma'], ['Cabeza', 'cuCab'], ['Quién lo mueve', 'cuQuien'], ['Estilo', 'cuEstilo'], ['Colores', 'cuPal'], ['Suelo', 'cuSuelo'], ['Encuadre', 'cuEnc'], ['Seguir las manos', 'cuManos'], ['Seguir la cara', 'cuCara'], ['Detector del cuerpo', 'cuModelo'], ['Detalle de la malla', 'cuMalla'], ['Resolución', 'cuRes'], ['Bordes suaves', 'cuAA']];
export function montaCuerpo({ store, toast, fuentes }) {
  const O = DeCuerpo.op, D = { camara: 0, cuEcos: 0 }, pon = v => { for (const k in v || {}) if (Number.isFinite(v[k])) O[k] = v[k]; }, guarda = () => store.set('cuerpoFu', { ...O });
  Object.assign(O, D); pon(store.get('cuerpoFu', null));
  const bot = (t, on, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = on ? 'on' : ''; b.textContent = t; b.onclick = f; return b; };
  function fuente() { const d = document.createElement('div'); d.id = 'cufu'; let est = null, tm = 0;
    const pinta = () => { d.innerHTML = ''; est = document.createElement('p'); est.className = 'note'; est.id = 'cufuest';
      const fila = (t, k, N, val = O[k] ?? CU_PARAMS.find(q => q.k === k)?.d ?? 0) => { const w = document.createElement('div'), h = document.createElement('p'); w.className = 'genf'; h.className = 'srct'; h.textContent = t; const r = document.createElement('div'); r.className = 'btns'; N.forEach((n, i) => { if (k === 'cuForma' && i === 0 && Math.round(val) !== 0) return; r.append(bot(n, Math.round(val) === i, () => { O[k] = i; guarda(); pinta(); })); }); w.append(h, r); return w; };
      d.append(est, fila('Cámara que te copia', 'camara', ['Delante', 'Detrás', 'Ninguna']));
      for (const [t, k] of FILAS) d.append(fila(t, k, CU_PARAMS.find(q => q.k === k).opts));
      d.append(fila('Ecos', 'cuEcos', ['0', '1', '2', '3', '4']));
      const otra = document.createElement('div'); otra.className = 'btns'; otra.append(bot('Otra persona', false, () => { O.cuSem = 1 + Math.floor(Math.random() * 998); guarda(); toast('Otra persona'); })); d.append(otra); };
    pinta(); clearInterval(tm); tm = setInterval(() => { if (!d.isConnected) { clearInterval(tm); return; } const f = fuentes()?.f?.cuerpo; est.textContent = f ? f.estado : 'Preparando el cuerpo…'; }, 700); return d; }
  return { fuente, estado: () => ({ ...O }), pon: v => { Object.assign(O, D); pon(v); guarda(); } };
}
