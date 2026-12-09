// VISUALES 2 · SALÓN DE LA FAMA
// Cada ronda deja su carta: la foto del campeón y la de cada premio especial, con su título, su cifra y la hora. Se guardan en
// el teléfono (IndexedDB, «visuales2-fama»), salen en un mural entre partidas y se pueden exportar en una sola imagen.
import { drawCard, mangaText, PIX, outlined, burst, ease } from './fx2d.js';

const DB = 'visuales2-fama', ST = 'e', MAX = 200;
let dbP = null;
const db = () => dbP ||= new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export class Fame {
  constructor() { this.list = []; this.imgs = new Map(); this.fresh = -1e9; this.ready = this.load(); }
  async load() {
    try { const d = await db(); const all = await req(d.transaction(ST).objectStore(ST).getAll()); this.list = all.sort((a, b) => b.t - a.t); this.list.slice(0, 24).forEach(e => this.img(e)); }
    catch (e) { console.warn('Salón de la fama', e); }
  }
  img(e) { let im = this.imgs.get(e.id); if (im) return im; if (!e.photo) return null; im = new Image(); im.src = e.photo; this.imgs.set(e.id, im); return im; }
  // e = { title, value, col, crown, frame, game, photo: lienzo }
  async add(e) {
    const rec = { t: Date.now(), title: e.title, value: e.value, col: e.col, crown: e.crown, frame: e.frame, game: e.game, photo: null };
    try { if (e.photo) rec.photo = e.photo.toDataURL('image/jpeg', 0.85); } catch (er) { console.warn(er); }
    try { const d = await db(); rec.id = await req(d.transaction(ST, 'readwrite').objectStore(ST).add(rec)); }
    catch (er) { rec.id = 'm' + rec.t + Math.random(); console.warn('Salón de la fama', er); }
    this.list.unshift(rec); this.img(rec); this.fresh = performance.now();
    if (this.list.length > MAX) { const old = this.list.splice(MAX); try { const d = await db(), s = d.transaction(ST, 'readwrite').objectStore(ST); old.forEach(o => typeof o.id === 'number' && s.delete(o.id)); } catch (er) {} }
    return rec;
  }
  async clear() { this.list = []; this.imgs.clear(); try { const d = await db(); await req(d.transaction(ST, 'readwrite').objectStore(ST).clear()); } catch (e) { console.warn(e); } }
  // mural animado: las últimas cartas flotando, la más reciente con «¡NUEVA!»
  drawWall(x, W, H, k, t, u = 9) {
    const L = this.list.slice(0, 8); if (!L.length) return false;
    x.save(); x.globalAlpha = Math.min(1, u / 0.3); x.fillStyle = 'rgba(6,0,18,0.72)'; x.fillRect(-20, -20, W + 40, H + 40);
    // rayos de fondo
    x.save(); x.translate(W / 2, H * 0.55); x.rotate(t * 0.08); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.fillStyle = 'rgba(0,200,255,0.05)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.hypot(W, H), -60 * k); x.lineTo(Math.hypot(W, H), 60 * k); x.fill(); } x.restore();
    mangaText(x, 'SALÓN DE LA FAMA', W / 2, H * 0.09, 52, k, { fill: '#7ff3ff', fill2: '#0096d6', halo: '#fff', rot: -0.02 });
    const rows = L.length > 4 ? 2 : 1, cols = Math.min(4, Math.ceil(L.length / rows)), ch = Math.min(H * (rows === 2 ? 0.37 : 0.58), (W * 0.9 / cols) / 0.72), cw = ch * 0.72;
    const y0 = H * 0.2 + ch / 2 + (rows === 1 ? H * 0.06 : 0);
    L.forEach((e, i) => { const r = Math.floor(i / cols), c = i % cols, n = Math.min(cols, L.length - r * cols), cx = W / 2 + (c - (n - 1) / 2) * cw * 1.12, cy = y0 + r * ch * 1.08 + Math.sin(t * 1.3 + i) * 5 * k;
      const isNew = i === 0 && performance.now() - this.fresh < 20000, pop = ease.outBack(Math.min(1, Math.max(0, (u - 0.15 - i * 0.12) / 0.45)));
      drawCard(x, cx, cy, cw, ch, { photo: this.img(e), title: e.title, value: e.value, col: e.col, crown: e.crown, frame: e.frame || 'fama', k, t: t + i * 0.37, rot: (i % 2 ? 1 : -1) * 0.025, badge: isNew ? '¡NUEVA!' : null, scale: Math.max(0.01, pop) });
      x.font = PIX(8, k); x.textAlign = 'center'; outlined(x, `${e.game || ''} · ${new Date(e.t).toTimeString().slice(0, 5)}`.toUpperCase(), cx, cy + ch / 2 + 14 * k, '#bfefff', '#000', 3 * k); });
    x.restore(); return true;
  }
  // todas las cartas en una imagen grande (para compartir o guardar)
  async exportPNG() {
    await this.ready; const L = this.list; if (!L.length) return 'El salón de la fama está vacío';
    const cols = Math.min(6, L.length), rows = Math.ceil(L.length / cols), cw = 360, ch = 500, g = 40, W = cols * (cw + g) + g, H = 200 + rows * (ch + g + 30) + 80;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = 1.4;
    await Promise.all(L.map(e => { const im = this.img(e); return im && !im.complete ? new Promise(r => { im.onload = im.onerror = r; }) : null; }));
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1a0030'); bg.addColorStop(1, '#000a1a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    mangaText(x, 'SALÓN DE LA FAMA', W / 2, 100, 70, k, { fill: '#7ff3ff', fill2: '#0096d6', halo: '#fff' });
    L.forEach((e, i) => { const cx = g + (i % cols) * (cw + g) + cw / 2, cy = 200 + Math.floor(i / cols) * (ch + g + 30) + ch / 2;
      drawCard(x, cx, cy, cw, ch, { photo: this.img(e), title: e.title, value: e.value, col: e.col, crown: e.crown, frame: e.frame || 'fama', k: 1, t: i });
      x.font = '18px "Press Start 2P", monospace'; x.textAlign = 'center'; x.fillStyle = '#bfefff'; x.fillText(`${e.game || ''} · ${new Date(e.t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}`, cx, cy + ch / 2 + 28); });
    x.font = '20px "Press Start 2P", monospace'; x.fillStyle = '#ff3df0'; x.textAlign = 'center'; x.fillText('LEA-FAR VISUALS · VISUALES 2', W / 2, H - 36);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')), name = `salon-de-la-fama-${new Date().toISOString().slice(0, 10)}.png`;
    try { const f = new File([blob], name, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Salón de la fama' }); return 'Compartido'; } } catch (e) { if (e && e.name === 'AbortError') return 'Cancelado'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return 'Imagen guardada';
  }
}
