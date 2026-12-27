// MENÚ DE DESLIZAR (como el de Snapseed), el mismo en la app y en el mando a distancia.
// Un toque abre la lista. Con el dedo arriba y abajo se elige el ajuste; al levantarlo la lista se va y queda solo la línea del elegido. A los lados cambia
// su valor, y al levantar el dedo desaparece todo. Para volver a empezar, otro toque. Nunca se ven la lista y la línea a la vez con el dedo levantado.
// El menú flota donde está el dedo (sitio()): la fila elegida y su línea ocupan el mismo sitio, justo encima de la yema para que no la tape.
// Sin levantar el dedo se puede pasar de elegir a cambiar: basta con parar de subir y moverse a los lados.
// La lista se crea una vez y después solo se mueven capas con transform, una vez por fotograma. a = lo que presta quien lo usa:
//   lista() → [{ k, l, min, max, step, u, opts }]   val(k)   pon(k, valor, fin)   texto(q, valor)   elegido() / elige(k)
//   rel(q, fracción, fase)  para los que no tienen valor sino recorrido (rebobinar): q.rel, fase 0 empieza, 1 sigue, 2 acaba
const FILA = 30, ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `.dz{position:absolute;inset:0;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .1s,visibility 0s .1s;--off:#1596c8;--lit:#00f0ff;--out:0 0 2px #000,0 0 3px #000,1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;font-family:var(--tx);color:var(--lit)}
.dz.on{opacity:1;visibility:visible;transition:opacity .04s,visibility 0s}
.dz .dzp{position:absolute;left:0;top:0;width:min(66vw,280px);height:270px;margin-top:-135px;overflow:hidden;contain:strict;opacity:0;-webkit-mask:linear-gradient(transparent,#000 22%,#000 78%,transparent);mask:linear-gradient(transparent,#000 22%,#000 78%,transparent)}
.dz.lis .dzp{opacity:1}
.dz .dzl{position:absolute;left:0;right:0;top:120px;will-change:transform}
.dz .it{display:flex;align-items:center;gap:8px;height:${FILA}px;padding:0 8px;font-size:19px;line-height:${FILA}px;color:var(--off);text-shadow:var(--out);white-space:nowrap}
.dz .it span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.dz .it em{font-style:normal;max-width:48%;overflow:hidden;text-overflow:ellipsis}
.dz .it.sel,.dz .dzv{color:#3df6ff;text-shadow:var(--out),0 0 5px var(--lit),0 0 14px var(--lit),0 0 26px #00a8ff}.dz .it.sel{font-size:22px}
.dz .dzb{position:absolute;left:0;top:0;width:min(66vw,280px);margin-top:-16px}.dz.lis .dzb{display:none}
.dz .dzv{display:flex;align-items:center;justify-content:space-between;gap:10px;height:32px;padding:0 4px;font-size:22px;white-space:nowrap}
.dz .dzv span{min-width:0;overflow:hidden;text-overflow:ellipsis}.dz .dzv b{font-weight:400}
.dz .dzr{position:relative;height:4px;background:#003a5c;box-shadow:0 0 0 1px #000;overflow:hidden}
.dz .dzr i{position:absolute;inset:0;background:var(--lit);box-shadow:0 0 8px var(--lit);transform-origin:0 0;will-change:transform}`;
export class Deslizar {
  constructor(host, a) {
    this.h = host; this.a = a; this.on = false; this.S = null; this.L = []; this.f = ''; this.i = 0; this.selF = 0; this.tC = 0; this.raf = 0; this.fin = -1e9;
    if (!document.getElementById('dzcss')) { const s = document.createElement('style'); s.id = 'dzcss'; s.textContent = CSS; document.head.append(s); }
    const e = this.e = document.createElement('div'); e.className = 'dz'; e.innerHTML = '<div class="dzp"><div class="dzl"></div></div><div class="dzb"><div class="dzv"><span></span><b></b></div><div class="dzr"><i></i></div></div>'; host.append(e);
    const q = s => e.querySelector(s); this.E = { p: q('.dzp'), l: q('.dzl'), b: q('.dzb'), n: q('.dzv span'), v: q('.dzv b'), i: q('.dzr i') };
  }
  // se llama al poner el dedo: cuando llega el toque, la lista ya está hecha
  prepara() { if (this.S) return; const L = this.a.lista(), f = L.map(q => q.k + '|' + q.l).join('/'); this.L = L; if (f !== this.f) { this.f = f; this.E.l.innerHTML = L.map(q => `<div class="it"><span>${ESC(q.l)}</span><em></em></div>`).join(''); this.R = [...this.E.l.children]; this.T = []; this.marc = -1; }
    const k = this.a.elegido(); this.i = Math.max(0, L.findIndex(q => q.k === k)); this.selF = this.i; }
  valores() { this.L.forEach((q, i) => this.valor(i)); }
  valor(i) { const q = this.L[i], t = q.rel ? '↔' : this.a.texto(q, this.a.val(q.k)); if (this.T[i] !== t) { this.T[i] = t; this.R[i].lastChild.textContent = t; } return t; }
  // x, y: dónde está el dedo, en coordenadas de la ventana
  sitio(x, y) { const r = this.h.getBoundingClientRect(), W = r.width || innerWidth, H = r.height || innerHeight, w = Math.min(innerWidth * 0.66, 280), lim = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v)); if (x == null) { x = r.left + W / 2; y = r.top + H / 2 + 50; } const X = Math.round(lim(x - r.left - w / 2, 10, W - w - 10)), Y = Math.round(lim(y - r.top - 50, 84, H - 96)); for (const e of [this.E.p, this.E.b]) { e.style.left = X + 'px'; e.style.top = Y + 'px'; } }
  abre(x, y, ms = 9000) { this.sitio(x, y); this.prepara(); if (!this.L.length) return; this.valores(); this.on = true; this.pinta(0); this.e.classList.add('on', 'lis'); this.luego(ms); this.a.cambia?.(true); }
  cierra() { clearTimeout(this.tC); this.fin = -1e9; if (!this.on) return; this.on = false; this.S = null; this.e.classList.remove('on'); this.a.cambia?.(false); }
  luego(ms) { clearTimeout(this.tC); this.tC = setTimeout(() => this.S ? this.luego(ms) : this.cierra(), ms); }
  // solo la línea del ajuste elegido, lista para moverla a los lados
  linea(ms = 9000) { this.e.classList.remove('lis'); this.pinta(0); this.luego(ms); }
  // recién soltado el dedo tras cambiar un ajuste, otro empujón a los lados sigue con ese mismo ajuste: antes el menú ya estaba cerrado y el empujón cambiaba la velocidad (27-dic-2026)
  sigue(ms = 3000) { return !this.on && performance.now() - this.fin < ms; }
  // un toque: con solo la línea vuelve la lista; sobre una fila de la lista la elige y deja su línea; en cualquier otro sitio lo cierra
  toca(x, y) { if (!this.e.classList.contains('lis')) { this.abre(x, y); return true; } const r = this.E.p.getBoundingClientRect(); if (x > r.left && x < r.right && y > r.top + 20 && y < r.bottom - 20) { const j = this.i + Math.round((y - r.top - 135) / FILA); if (this.L[j]) { this.selF = j; this.marca(j); this.guarda(); this.linea(); return true; } } this.cierra(); return false; }
  marca(i) { if (i === this.marc) { this.i = i; return; } this.R[this.marc]?.classList.remove('sel'); this.R[i]?.classList.add('sel'); if (this.marc >= 0 && this.S) try { navigator.vibrate?.(4); } catch {} this.i = this.marc = i; }
  guarda() { const q = this.L[this.i]; if (q) this.a.elige(q.k); }
  // eje: 'v' elige, 'h' cambia el valor. x, y: desplazamiento en píxeles desde el principio del gesto
  empieza(eje, x, y) { if (x != null && !(eje === 'v' && this.e.classList.contains('lis'))) this.sitio(x, y); if (!this.on) { this.prepara(); if (!this.L.length) return false; this.valores(); this.on = true; this.a.cambia?.(true); } clearTimeout(this.tC); this.S = { eje: '', x: 0, y: 0, ax: 0, ay: 0, vy: 0, t: performance.now() }; this.eje(eje); this.e.classList.add('on'); return true; }
  eje(n) { const S = this.S; if (S.eje === 'h') this.suelta(); S.eje = n; S.ax = S.x; S.ay = S.y; S.py = S.y; S.bx = S.x; this.e.classList.toggle('lis', n === 'v'); if (n === 'h') { const q = this.L[this.i]; if (q.rel) this.a.rel(q, 0, 0); else S.b = this.a.val(q.k); } else { this.selF = this.i; this.pinta(0); } if (n === 'h') this.pinta(0); }
  mueve(x, y) { const S = this.S; if (!S) return; S.x = x; S.y = y; const dx = Math.abs(x - S.ax), dy = Math.abs(y - S.ay);
    // cambiar de eje sin levantar el dedo: hay que moverse claramente en el otro sentido y casi nada en este
    if (S.eje === 'v') { if (dy > 11) { S.ax = x; S.ay = y; S.ia = null; } else if (dx > 24) { this.cuadro(); if (S.ia != null) this.marca(S.ia); this.guarda(); this.eje('h'); return; } else if (dx > 7 && S.ia == null) S.ia = this.i; }   // ia: la fila en la que el dedo empezó a irse a un lado; el temblor de después no la cambia
    else if (dx > 12) { S.ax = x; S.ay = y; } else if (dy > 38) { this.eje('v'); return; }
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; if (this.S) this.cuadro(); }); }
  cuadro() { const S = this.S, now = performance.now(), dt = Math.max(1, now - S.t); S.t = now; const ms = dt > 20 ? Math.min(dt, 50) : 0;
    if (S.eje === 'v') { const d = S.py - S.y; S.py = S.y; const v = Math.abs(d) / dt; S.vy += (v - S.vy) * 0.5; this.selF = Math.max(0, Math.min(this.L.length - 1, this.selF + d / FILA * (1 + Math.min(1.8, Math.max(0, S.vy - 0.35) * 1.4)))); this.marca(Math.round(this.selF)); this.pinta(ms); return; }
    const q = this.L[this.i], W = Math.max(200, this.a.ancho?.() || innerWidth); if (q.rel) { this.a.rel(q, (S.x - S.bx) / W, 1); return; }
    const n = q.max - q.min, e = q.step >= 1 && n / q.step <= 40; let v = e ? S.b + Math.trunc((S.x - S.bx) / Math.min(W / (n / q.step), 54)) * q.step : S.b + (S.x - S.bx) / W * n * 1.1; v = Math.max(q.min, Math.min(q.max, v)); if (q.step >= 1) v = Math.round(v); this.a.pon(q.k, v, false); this.pinta(ms); }
  suelta() { const q = this.L[this.i]; if (!q) return; if (q.rel) this.a.rel(q, (this.S.x - this.S.bx) / Math.max(200, this.a.ancho?.() || innerWidth), 2); else this.a.pon(q.k, this.a.val(q.k), true); }
  // corta: Android se ha quedado con el gesto (el borde de la pantalla, por ejemplo): la línea se queda para seguir
  acaba(corta) { const S = this.S; if (!S) return; if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } this.cuadro(); if (S.eje === 'h') { this.suelta(); this.S = null; if (corta) this.linea(); else { this.cierra(); this.fin = performance.now(); } } else { this.selF = this.i; this.guarda(); this.S = null; this.linea(); } }
  pinta(ms, curva = 'linear') { const E = this.E, tr = ms ? `transform ${Math.round(ms)}ms ${curva}` : 'none', q = this.L[this.i]; if (!q) return; if (this.marc !== this.i) this.marca(this.i); E.l.style.transition = tr; E.l.style.transform = `translate3d(0,${(-this.selF * FILA).toFixed(2)}px,0)`;
    const t = this.valor(this.i); if (E.n._t !== q.l) E.n.textContent = E.n._t = q.l; if (E.v._t !== t) E.v.textContent = E.v._t = t; const n = (q.max - q.min) || 1, v = q.rel ? 0 : this.a.val(q.k), f = q.rel ? 0 : Math.max(0, Math.min(1, (v - q.min) / n)), z = q.min < 0 && q.max > 0 ? -q.min / n : 0;
    E.i.style.transition = tr; E.i.style.transform = `translateX(${(Math.min(f, z) * 100).toFixed(2)}%) scaleX(${Math.max(0.004, Math.abs(f - z)).toFixed(4)})`; }
}
