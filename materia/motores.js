// MATERIA · MOTORES: las redes que miran cada vista de un Paseo y dicen qué está cerca y qué lejos. La cámara y la medida fina son siempre las nuestras
// (paseo.wasm y hondo.wasm); esto rellena lo que no se puede medir, así que añadir un motor es añadir una fila aquí.
// donde: «web» se ejecuta en el navegador; «programa» necesita un programa en el ordenador (todavía no está: se enseña, pero no se puede elegir)
// juntas: cuántas vistas mira a la vez · mb: lo que se descarga la primera vez
const HF = 'https://huggingface.co/onnx-community/';
export const MOTORES = [
  { id: 'da2', n: 'Depth Anything 2', donde: 'web', mb: 50, juntas: 1, lic: 'Apache 2.0' },
  { id: 'da3s', n: 'Depth Anything 3 pequeño', donde: 'web', mb: 105, juntas: 4, url: HF + 'depth-anything-v3-small/resolve/main/onnx/', lic: 'Apache 2.0' },
  { id: 'da3b', n: 'Depth Anything 3 mediano', donde: 'web', mb: 412, juntas: 4, url: HF + 'depth-anything-v3-base/resolve/main/onnx/', lic: 'Apache 2.0' },
  { id: 'da3l', n: 'Depth Anything 3 grande', donde: 'web', mb: 1380, juntas: 4, url: HF + 'depth-anything-v3-large/resolve/main/onnx/', lic: 'CC BY-NC 4.0 (no comercial)' },
  { id: 'vggt', n: 'VGGT', donde: 'programa', lic: 'propia de Meta; la versión comercial se pide' },
  { id: 'dust3r', n: 'DUSt3R', donde: 'programa', lic: 'CC BY-NC-SA 4.0 (no comercial)' },
  { id: 'mast3r', n: 'MASt3R', donde: 'programa', lic: 'CC BY-NC-SA 4.0 (no comercial)' } ];
export const motor = id => MOTORES.find(m => m.id === id && m.donde === 'web') || MOTORES[0];
// Depth Anything 3 en su propio hilo. mira([{ d: Uint8 rgb, w, h }…]) → [{ data, w, h }…], con «más cerca = más grande», como la red de siempre
export class Vistas {
  constructor(m) { this.m = m; this.n = 0; this.esp = new Map(); }
  abre(dice) { return this.p ||= new Promise((si, no) => { const w = this.w = new Worker(new URL('./motores-worker.js', import.meta.url)); w.onerror = e => { no(new Error(e.message || 'motor')); this.cae(e.message); }; w.onmessage = ({ data: q }) => { if (q.t === 'baja') dice?.(q.k); else if (q.t === 'listo') si(q); else if (q.t === 'mal' && q.id == null) no(new Error(q.msg)); else { const e = this.esp.get(q.id); this.esp.delete(q.id); if (e) q.t === 'mal' ? e[1](new Error(q.msg)) : e[0](q.L); } }; w.postMessage({ t: 'abre', url: this.m.url, mb: this.m.mb }); }); }
  cae(m) { for (const [, no] of this.esp.values()) no(new Error(m || 'motor')); this.esp.clear(); }
  mira(L) { return new Promise((si, no) => { const id = this.n++; this.esp.set(id, [si, no]); this.w.postMessage({ t: 'mira', id, L: L.map(({ d, w, h }) => ({ d, w, h })) }); }); }
  cierra() { this.w?.terminate(); this.w = null; this.cae('cerrado'); }
}
