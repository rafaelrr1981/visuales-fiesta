// MENÚ DE DESLIZAR, calcado del de Snapseed (medido fotograma a fotograma en el vídeo 1000530106 del usuario; lee notas/deslizar.md). El mismo en la app, en el mando a distancia y en Materia.
// Un círculo con la inicial del ajuste, en el centro. Dedo ↕: sale una tira de círculos con la inicial de cada ajuste, que sigue al dedo uno a uno; el elegido se queda siempre en el mismo sitio y es el
// único que se lee entero. Al levantar, la tira se va y queda el círculo. Dedo ↔: cambia el valor, que se ve en el anillo del círculo. Mientras el círculo siga ahí (ESPERA), cualquier dedo, donde sea,
// vuelve a elegir (↕) o a cambiar (↔) sin tener que tocar antes. Un toque, sea donde sea, lo abre en el centro de la pantalla con la primera opción marcada, y ahí se queda (lo pidió el usuario, 29-dic-2026).
// Diferencia con el original, a propósito: el nombre y el valor van junto al círculo y no arriba. Los gestos sin menú (velocidad, pellizco…) sí salen junto a los dedos: avisa() y sitio().
// La tira se crea una vez y después solo se mueve con transform, una vez por fotograma. a = lo que presta quien lo usa:
//   lista() → [{ k, l, min, max, step, u, opts }]   val(k)   pon(k, valor, fin)   texto(q, valor)   elegido() / elige(k)
//   rel(q, fracción, fase)  para los que no tienen valor sino recorrido (rebobinar): q.rel, fase 0 empieza, 1 sigue, 2 acaba
const FILA = 30, ESPERA = 6000, SENS = 2.2,   // SENS: la tira corre 2,2 veces lo que el dedo (lo pidió el usuario, 30-dic-2026: «el doble o un poquito más»)
  ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), INI = s => (String(s).match(/[\p{L}\p{N}]/u) || ['·'])[0].toUpperCase();
const CSS = `.dz{position:absolute;inset:0;pointer-events:none;visibility:hidden;--lit:#00f0ff;--baja:#ff2bd6;--disco:#0a6fd6;--out:0 0 2px #000,0 0 4px #000,0 1px 8px #000;font-family:var(--tx)}
.dz.on{visibility:visible}
.dz .dzp{position:absolute;left:0;top:0;width:34px;height:270px;margin:-135px 0 0 -17px;overflow:hidden;contain:strict;visibility:hidden;-webkit-mask:linear-gradient(transparent,#000 24%,#000 76%,transparent);mask:linear-gradient(transparent,#000 24%,#000 76%,transparent)}
.dz.on.lis .dzp{visibility:visible}
.dz .dzl{position:absolute;left:0;right:0;top:120px;background:rgba(6,10,14,.5);border-radius:4px;will-change:transform}
.dz .it{height:${FILA}px;display:flex;align-items:center;justify-content:center}.dz .it b{width:20px;height:20px;border-radius:50%;background:rgba(222,230,233,.86);color:#11181c;font:700 12px/20px system-ui,sans-serif;text-align:center}
.dz .it.sel b{visibility:hidden}
.dz .dzo{position:absolute;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;transition:opacity .25s}.dz .dzo svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 3px rgba(0,0,0,.8))}
.dz .dzo b{position:absolute;inset:0;font:700 13px/30px system-ui,sans-serif;text-align:center;color:#fff}
.dz .dzn{position:absolute;left:0;top:0;width:200px;height:0;display:flex;align-items:center;gap:9px;color:#fff;text-shadow:var(--out);font-size:21px;line-height:19px;transition:opacity .12s}.dz .dzn.izq{justify-content:flex-end;text-align:right}
.dz .dzn span{min-width:0;overflow-wrap:anywhere}.dz .dzn b{flex:none;font-weight:400;color:var(--lit)}
.dz.esp .dzn{opacity:0;transition:opacity .35s 1.1s}.dz.adios .dzo,.dz.adios .dzn{opacity:0;transition:opacity .25s}`;
export class Deslizar {
  constructor(host, a) {
    this.h = host; this.a = a; this.on = false; this.S = null; this.L = []; this.f = ''; this.i = 0; this.selF = 0; this.tC = 0; this.raf = 0; this.fin = -1e9; this.X = this.Y = 0; this.sen = 1; this.M = {};
    if (!document.getElementById('dzcss')) { const s = document.createElement('style'); s.id = 'dzcss'; s.textContent = CSS; document.head.append(s); }
    const e = this.e = document.createElement('div'); e.className = 'dz'; e.innerHTML = '<div class="dzp"><div class="dzl"></div></div><div class="dzn"><span></span><b></b></div><div class="dzo"><svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="var(--disco)"/><circle cx="15" cy="15" r="12.6" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.4"/><circle class="ar" cx="15" cy="15" r="12.6" fill="none" stroke="var(--lit)" stroke-width="3.6" pathLength="100" stroke-dasharray="0 200"/></svg><b></b></div>'; host.append(e);
    const q = s => e.querySelector(s); this.E = { p: q('.dzp'), l: q('.dzl'), n: q('.dzn'), t: q('.dzn span'), v: q('.dzn b'), o: q('.dzo'), i: q('.dzo b'), r: q('.ar') };
  }
  clase(...c) { this.e.className = 'dz ' + c.join(' '); }
  // se llama al poner el dedo: cuando llega el gesto, la tira ya está hecha
  prepara() { if (this.S) return; const L = this.a.lista(), f = L.map(q => q.k + '|' + q.l).join('/'); this.L = L; if (f !== this.f) { this.f = f; this.E.l.innerHTML = L.map(q => `<div class="it"><b>${ESC(INI(q.l))}</b></div>`).join(''); this.R = [...this.E.l.children]; this.marc = -1; }
    const k = this.a.elegido(); this.i = Math.max(0, L.findIndex(q => q.k === k)); this.selF = this.i; }
  valores() {}
  // junto al dedo y nunca debajo: un poco por encima y a su izquierda (a su derecha si el dedo está en el borde izquierdo). El nombre va hacia donde hay más sitio. x, y: en coordenadas de la ventana
  sitio(x, y) { const r = this.h.getBoundingClientRect(), W = r.width || innerWidth, H = r.height || innerHeight, lim = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v)); if (x == null) { x = r.left + W / 2 - 20; y = r.top + H / 2 + 44; } x -= r.left; y -= r.top;
    this.coloca(Math.round(lim(x + (x < W * 0.28 ? 58 : -58), 24, W - 24)), Math.round(lim(y - 44, 70, H - 70)), W); }
  centro() { const r = this.h.getBoundingClientRect(), W = r.width || innerWidth; this.coloca(Math.round(W / 2), Math.round((r.height || innerHeight) / 2), W); }
  coloca(X, Y, W) { this.X = X; this.Y = Y; const der = W - X >= X, an = Math.min(270, (der ? W - X : X) - 34), n = this.E.n; for (const e of [this.E.p, this.E.o]) { e.style.left = X + 'px'; e.style.top = Y + 'px'; } n.style.width = an + 'px'; n.style.top = Y + 'px'; n.style.left = (der ? X + 24 : X - 24 - an) + 'px'; n.classList.toggle('izq', !der); }
  // lo que se lee: inicial, nombre, valor y anillo (f de 0 a 1; z = dónde está el cero)
  rotula(l, v, f, z = 0) { const E = this.E, M = this.M, a = INI(l); if (M.i !== a) E.i.textContent = M.i = a; if (M.t !== l) E.t.textContent = M.t = l; if (M.v !== v) E.v.textContent = M.v = v; const d = f == null ? 0 : f - z, n = Math.abs(d) / Math.max(0.001, d < 0 ? z : 1 - z) * 100, c = Math.round(n * 2) / 2 * (d < 0 ? -1 : 1); if (M.c !== c) { M.c = c; E.r.setAttribute('stroke-dasharray', `${Math.abs(c)} 200`); E.r.setAttribute('transform', c < 0 ? 'translate(30 0) scale(-1 1) rotate(-90 15 15)' : 'rotate(-90 15 15)'); E.r.style.stroke = c < 0 ? 'var(--baja)' : 'var(--lit)'; } }
  // el mismo círculo para los demás gestos (velocidad, pellizco, girar…): sale junto a los dedos y no arriba en el centro. vive: sigue el gesto
  avisa(l, v, f, x, y, vive) { if (this.on) return; clearTimeout(this.tC); this.fin = -1e9; if (x !== undefined && !(this.avi && x === this.ux && y === this.uy)) this.sitio(x, y); this.ux = x ?? this.ux; this.uy = y ?? this.uy; f = f == null ? null : Math.max(0, Math.min(1, f)); this.rotula(l, v, f); this.M.f = f == null ? null : +f.toFixed(3); this.clase('on'); this.avi = true; if (!vive) this.avisaFin(); }
  avisaFin(ms = 900) { if (!this.avi) return; clearTimeout(this.tC); this.tC = setTimeout(() => this.apaga(), ms); }
  apaga() { this.avi = false; this.clase('on', this.e.classList.contains('esp') ? 'esp' : '', 'adios'); clearTimeout(this.tC); this.tC = setTimeout(() => { if (!this.on) this.clase(); }, 260); }
  // un toque: la tira se abre con el dedo levantado
  abre(x, y, ms = 9000) { this.centro(); this.prepara(); if (!this.L.length) return; this.i = this.selF = 0; this.sen = 0; this.enciende(); this.clase('on', 'lis'); this.pinta(0); this.luego(ms); }
  enciende() { this.avi = false; if (!this.on) { this.on = true; this.a.cambia?.(true); } }
  apagado() { if (this.on) { this.on = false; this.S = null; this.a.cambia?.(false); } }
  cierra() { clearTimeout(this.tC); this.fin = -1e9; this.avi = false; this.apagado(); this.clase(); }
  luego(ms) { clearTimeout(this.tC); this.tC = setTimeout(() => this.S ? this.luego(ms) : this.cierra(), ms); }
  // dedo levantado: queda el círculo y el menú sigue a la espera, para elegir otro (↕) o cambiar este (↔) sin tocar antes
  espera() { this.apagado(); this.fin = performance.now(); this.pinta(0); this.clase('on', 'esp'); clearTimeout(this.tC); this.tC = setTimeout(() => { this.fin = -1e9; this.apaga(); }, ESPERA); }
  sigue() { return !this.on && performance.now() - this.fin < ESPERA; }
  get lis() { return this.on && this.e.classList.contains('lis'); }
  // un toque con la tira abierta: sobre un círculo lo elige; en cualquier otro sitio cierra
  toca(x, y) { if (!this.lis) { this.abre(x, y); return true; } const r = this.h.getBoundingClientRect(), dx = Math.abs(x - r.left - this.X), dy = y - r.top - this.Y; if (dx < 30 && Math.abs(dy) < 118) { const j = this.i + Math.round(dy / FILA); if (this.L[j]) { this.selF = j; this.marca(j); this.guarda(); this.espera(); return true; } } this.cierra(); return false; }
  marca(i) { if (i === this.marc) { this.i = i; return; } this.R[this.marc]?.classList.remove('sel'); this.R[i]?.classList.add('sel'); if (this.marc >= 0 && this.S) try { navigator.vibrate?.(4); } catch {} this.i = this.marc = i; }
  guarda() { const q = this.L[this.i]; if (q) this.a.elige(q.k); }
  // eje: 'v' elige, 'h' cambia el valor
  empieza(eje, x, y) { if (!this.on) this.prepara(); if (!this.L.length) return false; this.centro(); this.enciende(); clearTimeout(this.tC); this.S = { eje: '', x: 0, y: 0, ax: 0, ay: 0, vy: 0, t: performance.now() }; this.eje(eje); return true; }
  eje(n) { const S = this.S; if (S.eje === 'h') this.suelta(); S.eje = n; S.ax = S.x; S.ay = S.y; S.py = S.y; S.bx = S.x; this.clase('on', n === 'v' ? 'lis' : ''); if (n === 'h') { this.guarda(); const q = this.L[this.i]; if (q.rel) this.a.rel(q, 0, 0); else S.b = this.a.val(q.k); } else this.selF = this.i; this.pinta(0); }
  mueve(x, y) { const S = this.S; if (!S) return; S.x = x; S.y = y; const dx = Math.abs(x - S.ax), dy = Math.abs(y - S.ay);
    // cambiar de eje sin levantar el dedo: hay que moverse claramente en el otro sentido y casi nada en este
    if (S.eje === 'v') { if (dy > 11) { S.ax = x; S.ay = y; S.ia = null; } else if (dx > 24) { this.cuadro(); if (S.ia != null) this.marca(S.ia); this.guarda(); this.eje('h'); return; } else if (dx > 7 && S.ia == null) S.ia = this.i; }   // ia: la fila en la que el dedo empezó a irse a un lado; el temblor de después no la cambia
    else if (dx > 12) { S.ax = x; S.ay = y; } else if (dy > 38) { this.eje('v'); return; }
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; if (this.S) this.cuadro(); }); }
  cuadro() { const S = this.S, now = performance.now(), dt = Math.max(1, now - S.t); S.t = now; const ms = dt > 20 ? Math.min(dt, 50) : 0;
    if (S.eje === 'v') { // la tira sigue al dedo (subirlo = bajar por la lista); pero recién abierta, en la primera opción, bajar el dedo también baja por la lista, y ese sentido vale hasta el toque siguiente
      if (!this.sen) { const a = S.py - S.y; if (Math.abs(a) < 3) return; this.sen = a < 0 && this.selF < 0.5 ? -1 : 1; } const d = (S.py - S.y) * this.sen; S.py = S.y; const v = Math.abs(d) / dt; S.vy += (v - S.vy) * 0.5; this.selF = Math.max(0, Math.min(this.L.length - 1, this.selF + d * SENS / FILA * (1 + Math.min(1.8, Math.max(0, S.vy - 0.35) * 1.4)))); this.marca(Math.round(this.selF)); this.pinta(ms); return; }
    const q = this.L[this.i], W = Math.max(200, this.a.ancho?.() || innerWidth); if (q.rel) { this.a.rel(q, (S.x - S.bx) / W, 1); return; }
    const n = q.max - q.min, e = q.step >= 1 && n / q.step <= 40; let v = e ? S.b + Math.trunc((S.x - S.bx) / Math.min(W / (n / q.step), 54)) * q.step : S.b + (S.x - S.bx) / W * n * 1.1; v = Math.max(q.min, Math.min(q.max, v)); if (q.step >= 1) v = Math.round(v); this.a.pon(q.k, v, false); this.pinta(ms); }
  suelta() { const q = this.L[this.i]; if (!q) return; if (q.rel) this.a.rel(q, (this.S.x - this.S.bx) / Math.max(200, this.a.ancho?.() || innerWidth), 2); else this.a.pon(q.k, this.a.val(q.k), true); }
  acaba() { const S = this.S; if (!S) return; if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } this.cuadro(); if (S.eje === 'h') this.suelta(); else { this.selF = this.i; this.guarda(); } this.S = null; this.espera(); }
  pinta(ms) { const E = this.E, q = this.L[this.i]; if (!q) return; if (this.marc !== this.i) this.marca(this.i); if (this.lis) { E.l.style.transition = ms ? `transform ${Math.round(ms)}ms linear` : 'none'; E.l.style.transform = `translate3d(0,${(-this.selF * FILA).toFixed(2)}px,0)`; }
    if (q.rel) { this.rotula(q.l, '↔', null); return; } const n = (q.max - q.min) || 1, v = this.a.val(q.k); this.rotula(q.l, this.a.texto(q, v), Math.max(0, Math.min(1, (v - q.min) / n)), q.min < 0 && q.max > 0 ? -q.min / n : 0); }
}
