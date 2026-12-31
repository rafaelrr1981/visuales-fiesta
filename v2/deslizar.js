// MENÚ DE DESLIZAR, calcado del de Snapseed (medido fotograma a fotograma en el vídeo 1000530106 del usuario; lee notas/deslizar.md). El mismo en la app, en el mando a distancia y en Materia.
// Un círculo con la inicial del ajuste, en el centro. Dedo ↕: sale una tira de círculos con la inicial de cada ajuste, que sigue al dedo uno a uno; el elegido se queda siempre en el mismo sitio y es el
// único que se lee entero. Al levantar, la tira se va y queda el círculo. Dedo ↔: cambia el valor, que se ve en el anillo del círculo. Mientras el círculo siga ahí (ESPERA), cualquier dedo, donde sea,
// vuelve a elegir (↕) o a cambiar (↔) sin tener que tocar antes. Un toque, sea donde sea, lo abre en el centro de la pantalla con la primera opción marcada, y ahí se queda (lo pidió el usuario, 29-dic-2026).
// Los gestos sin menú (girar, velocidad, luz, pellizco…) tienen su propio aviso, siempre en el mismo sitio: arriba, en el centro de lo que se ve, con el nombre, el número y una barra (avisa(); lo pidió el usuario, 30-dic-2026,
// para no confundirlo con el menú, que sale en el centro). Quien lo usa pone la altura en --dzy.
// La tira se crea una vez y después solo se mueve con transform, una vez por fotograma. a = lo que presta quien lo usa:
//   lista() → [{ k, l, min, max, step, u, opts }]   val(k)   pon(k, valor, fin)   texto(q, valor)   elegido() / elige(k)
//   rel(q, fracción, fase)  para los que no tienen valor sino recorrido (rebobinar): q.rel, fase 0 empieza, 1 sigue, 2 acaba
const FILA = 22.5, ESPERA = 6000, PASO = 6.8,   // PASO: cuántos píxeles de dedo pasan una opción. El usuario pidió dos veces el doble de sensibilidad (30-dic-2026): 30 → 13,6 → 6,8. Todo el menú es un 25 % más pequeño que el original (también lo pidió ese día)
  ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), INI = s => (String(s).match(/[\p{L}\p{N}]/u) || ['·'])[0].toUpperCase();
const CSS = `.dz,.dzh{--lit:#00f0ff;--baja:#ff2bd6;--disco:transparent;--out:0 0 2px #000,0 0 4px #000,0 1px 8px #000;font-family:var(--tx);pointer-events:none}.dz{position:absolute;inset:0;visibility:hidden}
.dz.on{visibility:visible}
.dz .dzp{position:absolute;left:0;top:0;width:26px;height:203px;margin:-101.5px 0 0 -13px;overflow:hidden;contain:strict;visibility:hidden;-webkit-mask:linear-gradient(transparent,#000 24%,#000 76%,transparent);mask:linear-gradient(transparent,#000 24%,#000 76%,transparent)}
.dz.on.lis .dzp{visibility:visible}
.dz .dzl{position:absolute;left:0;right:0;top:90.25px;background:rgba(6,10,14,.5);border-radius:3px;will-change:transform}
.dz .it{height:${FILA}px;display:flex;align-items:center;justify-content:center}.dz .it b{width:15px;height:15px;border-radius:50%;background:rgba(222,230,233,.86);color:#11181c;font:700 9px/15px system-ui,sans-serif;text-align:center}
.dz .it.sel b{visibility:hidden}
.dz .dzo{position:absolute;left:0;top:0;width:22.5px;height:22.5px;margin:-11.25px 0 0 -11.25px;transition:opacity .25s}.dz .dzo svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 3px rgba(0,0,0,.8))}
.dz .dzo b{position:absolute;inset:0;font:700 10px/22.5px system-ui,sans-serif;text-align:center;color:#fff;text-shadow:var(--out)}
.dz .dzn{position:absolute;left:0;top:0;width:200px;height:0;display:flex;align-items:center;gap:7px;color:#fff;text-shadow:var(--out);font-size:16px;line-height:15px;transition:opacity .12s}.dz .dzn.izq{justify-content:flex-end;text-align:right}
.dz .dzn span{min-width:0;overflow-wrap:anywhere}.dz .dzn b{flex:none;font-weight:400;color:var(--lit)}
.dz.esp .dzn{opacity:0;transition:opacity .35s 1.1s}.dz.adios .dzo,.dz.adios .dzn{opacity:0;transition:opacity .25s}
.dzh{position:absolute;left:var(--dzx,50%);top:var(--dzy,14px);width:min(216px,var(--dzw,80%));box-sizing:border-box;padding:7px 11px 9px;transform:translateX(-50%);background:rgba(6,10,14,.55);border-radius:4px;color:#fff;font-size:16px;line-height:16px;text-shadow:0 0 3px #000;visibility:hidden;opacity:0;transition:opacity .25s,visibility 0s .25s}
.dzh.on{visibility:visible;opacity:1;transition:none}.dzh p{margin:0 0 6px;display:flex;justify-content:center;gap:8px;white-space:nowrap}.dzh span{min-width:0;overflow:hidden;text-overflow:ellipsis}.dzh b{flex:none;font-weight:400;color:var(--lit)}
.dzh i{display:block;position:relative;height:4px;border-radius:2px;background:rgba(255,255,255,.26);overflow:hidden}.dzh u{position:absolute;inset:0;background:var(--lit);transform-origin:0 0}`;
// la hora del toque, no la del dibujo: con los fotogramas lentos, el dedo que resbala al levantar parecía llevar rato en la opción de al lado
const hora = () => globalThis.event?.timeStamp || performance.now();
export class Deslizar {
  constructor(host, a) {
    this.h = host; this.a = a; this.on = false; this.S = null; this.L = []; this.f = ''; this.i = 0; this.selF = 0; this.tC = 0; this.raf = 0; this.fin = -1e9; this.X = this.Y = 0; this.sen = 1; this.M = {};
    if (!document.getElementById('dzcss')) { const s = document.createElement('style'); s.id = 'dzcss'; s.textContent = CSS; document.head.append(s); }
    const e = this.e = document.createElement('div'); e.className = 'dz'; e.innerHTML = '<div class="dzp"><div class="dzl"></div></div><div class="dzn"><span></span><b></b></div><div class="dzo"><svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="var(--disco)"/><circle cx="15" cy="15" r="12.6" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.4"/><circle class="ar" cx="15" cy="15" r="12.6" fill="none" stroke="var(--lit)" stroke-width="3.6" pathLength="100" stroke-dasharray="0 200"/></svg><b></b></div>'; const h = this.eh = document.createElement('div'); h.className = 'dzh'; h.innerHTML = '<p><span></span><b></b></p><i><u></u></i>'; host.append(e, h);
    const q = s => e.querySelector(s); this.E = { p: q('.dzp'), l: q('.dzl'), n: q('.dzn'), t: q('.dzn span'), v: q('.dzn b'), o: q('.dzo'), i: q('.dzo b'), r: q('.ar'), ht: h.querySelector('span'), hv: h.querySelector('b'), hb: h.querySelector('i'), hu: h.querySelector('u') }; this.H = {};
  }
  clase(...c) { this.e.className = 'dz ' + c.join(' '); }
  // se llama al poner el dedo: cuando llega el gesto, la tira ya está hecha
  prepara() { if (this.S) return; const L = this.a.lista(), f = L.map(q => q.k + '|' + q.l).join('/'); this.L = L; if (f !== this.f) { this.f = f; this.E.l.innerHTML = L.map(q => `<div class="it"><b>${ESC(INI(q.l))}</b></div>`).join(''); this.R = [...this.E.l.children]; this.marc = -1; }
    const k = this.a.elegido(); this.i = Math.max(0, L.findIndex(q => q.k === k)); this.selF = this.i; }
  valores() {}
  centro() { const r = this.h.getBoundingClientRect(), W = r.width || innerWidth; this.coloca(Math.round(W / 2), Math.round((r.height || innerHeight) / 2), W); }
  coloca(X, Y, W) { this.X = X; this.Y = Y; const der = W - X >= X, an = Math.min(230, (der ? W - X : X) - 26), n = this.E.n; for (const e of [this.E.p, this.E.o]) { e.style.left = X + 'px'; e.style.top = Y + 'px'; } n.style.width = an + 'px'; n.style.top = Y + 'px'; n.style.left = (der ? X + 18 : X - 18 - an) + 'px'; n.classList.toggle('izq', !der); }
  // lo que se lee: inicial, nombre, valor y anillo (f de 0 a 1; z = dónde está el cero)
  rotula(l, v, f, z = 0) { const E = this.E, M = this.M, a = INI(l); if (M.i !== a) E.i.textContent = M.i = a; if (M.t !== l) E.t.textContent = M.t = l; if (M.v !== v) E.v.textContent = M.v = v; const d = f == null ? 0 : f - z, n = Math.abs(d) / Math.max(0.001, d < 0 ? z : 1 - z) * 100, c = Math.round(n * 2) / 2 * (d < 0 ? -1 : 1); if (M.c !== c) { M.c = c; E.r.setAttribute('stroke-dasharray', `${Math.abs(c)} 200`); E.r.setAttribute('transform', c < 0 ? 'translate(30 0) scale(-1 1) rotate(-90 15 15)' : 'rotate(-90 15 15)'); E.r.style.stroke = c < 0 ? 'var(--baja)' : 'var(--lit)'; } }
  // el aviso de los demás gestos: nombre, número y barra, siempre arriba y en el centro. f = 0-1 (null: sin barra) · z = dónde está el cero · vive: el gesto sigue
  avisa(l, v, f, z = 0, vive) { if (this.on) return; clearTimeout(this.tH); if (this.fin > 0) { this.fin = -1e9; clearTimeout(this.tC); this.clase(); } const E = this.E, M = this.H; if (!this.avi) { this.a.zona?.(this.eh); this.avi = true; this.eh.classList.add('on'); } f = f == null || !isFinite(f) ? null : Math.max(0, Math.min(1, f));
    if (M.t !== l) E.ht.textContent = M.t = l; if (M.v !== v) E.hv.textContent = M.v = v; const c = f == null ? '' : `translateX(${(Math.min(f, z) * 100).toFixed(1)}%) scaleX(${Math.max(0.006, Math.abs(f - z)).toFixed(4)})`; if (M.c !== c) { M.c = c; E.hb.style.display = c ? '' : 'none'; E.hu.style.transform = c; E.hu.style.background = f < z ? 'var(--baja)' : ''; } M.f = f == null ? null : +f.toFixed(3); M.z = +z.toFixed(3); if (!vive) this.avisaFin(); }
  avisaFin(ms = 900) { if (!this.avi) return; clearTimeout(this.tH); this.tH = setTimeout(() => this.avisaYa(), ms); }
  avisaYa() { clearTimeout(this.tH); this.avi = false; this.eh.classList.remove('on'); }
  apaga() { this.clase('on', this.e.classList.contains('esp') ? 'esp' : '', 'adios'); clearTimeout(this.tC); this.tC = setTimeout(() => { if (!this.on) this.clase(); }, 260); }
  // un toque: la tira se abre con el dedo levantado
  abre(x, y, ms = 9000) { this.centro(); this.prepara(); if (!this.L.length) return; this.i = this.selF = 0; this.sen = 0; this.enciende(); this.clase('on', 'lis'); this.pinta(0); this.luego(ms); }
  enciende() { this.avisaYa(); if (!this.on) { this.on = true; this.a.cambia?.(true); } }
  apagado() { if (this.on) { this.on = false; this.S = null; this.a.cambia?.(false); } }
  cierra() { clearTimeout(this.tC); this.fin = -1e9; this.apagado(); this.clase(); }
  luego(ms) { clearTimeout(this.tC); this.tC = setTimeout(() => this.S ? this.luego(ms) : this.cierra(), ms); }
  // dedo levantado: queda el círculo y el menú sigue a la espera, para elegir otro (↕) o cambiar este (↔) sin tocar antes
  espera() { this.apagado(); this.fin = performance.now(); this.pinta(0); this.clase('on', 'esp'); clearTimeout(this.tC); this.tC = setTimeout(() => { this.fin = -1e9; this.apaga(); }, ESPERA); }
  sigue() { return !this.on && performance.now() - this.fin < ESPERA; }
  get lis() { return this.on && this.e.classList.contains('lis'); }
  // un toque con la tira abierta: sobre un círculo lo elige; en cualquier otro sitio cierra
  toca(x, y) { if (!this.lis) { this.abre(x, y); return true; } const r = this.h.getBoundingClientRect(), dx = Math.abs(x - r.left - this.X), dy = y - r.top - this.Y; if (dx < 30 && Math.abs(dy) < 90) { const j = this.i + Math.round(dy / FILA); if (this.L[j]) { this.selF = j; this.marca(j); this.guarda(); this.espera(); return true; } } this.cierra(); return false; }
  marca(i) { if (i === this.marc) { this.i = i; return; } this.R[this.marc]?.classList.remove('sel'); this.R[i]?.classList.add('sel'); if (this.marc >= 0 && this.S) try { navigator.vibrate?.(4); } catch {} this.i = this.marc = i; }
  guarda() { const q = this.L[this.i]; if (q) this.a.elige(q.k); }
  // eje: 'v' elige, 'h' cambia el valor
  empieza(eje, x, y) { if (!this.on) this.prepara(); if (!this.L.length) return false; this.centro(); this.enciende(); clearTimeout(this.tC); this.S = { eje: '', x: 0, y: 0, ax: 0, ay: 0, vy: 0, t: performance.now() }; this.eje(eje); return true; }
  eje(n) { const S = this.S; if (S.eje === 'h') this.suelta(); S.eje = n; S.ax = S.x; S.ay = S.y; S.py = S.y; S.bx = S.x; this.clase('on', n === 'v' ? 'lis' : ''); if (n === 'h') { this.guarda(); const q = this.L[this.i]; if (q.rel) this.a.rel(q, 0, 0); else S.b = this.a.val(q.k); } else this.selF = this.i; this.pinta(0); }
  mueve(x, y) { const S = this.S; if (!S) return; S.x = x; S.y = y; S.tm = hora(); const dx = Math.abs(x - S.ax), dy = Math.abs(y - S.ay);
    // cambiar de eje sin levantar el dedo: hay que moverse claramente en el otro sentido y casi nada en este
    if (S.eje === 'v') { if (dy > 11) { S.ax = x; S.ay = y; S.ia = null; } else if (dx > 24) { this.cuadro(); if (S.ia != null) this.marca(S.ia); this.guarda(); this.eje('h'); return; } else if (dx > 7 && S.ia == null) S.ia = this.firme(); }   // ia: la fila en la que el dedo empezó a irse a un lado; el temblor de después no la cambia
    else if (dx > 12) { S.ax = x; S.ay = y; } else if (dy > 38) { this.eje('v'); return; }
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; if (this.S) this.cuadro(); }); }
  cuadro() { const S = this.S, now = performance.now(), dt = Math.max(1, now - S.t); S.t = now; const ms = dt > 20 ? Math.min(dt, 50) : 0;
    if (S.eje === 'v') { // la tira sigue al dedo (subirlo = bajar por la lista); pero recién abierta, en la primera opción, bajar el dedo también baja por la lista, y ese sentido vale hasta el toque siguiente
      if (!this.sen) { const a = S.py - S.y; if (Math.abs(a) < 3) return; this.sen = a < 0 && this.selF < 0.5 ? -1 : 1; } const d = (S.py - S.y) * this.sen; S.py = S.y; const v = Math.abs(d) / dt; S.vy += (v - S.vy) * 0.5; this.selF = Math.max(0, Math.min(this.L.length - 1, this.selF + d / PASO * (1 + Math.min(1.8, Math.max(0, S.vy - 0.35) * 1.4)))); const j = Math.round(this.selF); if (j !== this.i) { S.ant = this.i; const h = S.tm || now; S.dur = h - (S.tc || 0); S.tc = h; } this.marca(j); this.pinta(ms); return; }
    const q = this.L[this.i], W = Math.max(200, this.a.ancho?.() || innerWidth); if (q.rel) { this.a.rel(q, (S.x - S.bx) / W, 1); return; }
    const n = q.max - q.min, e = q.step >= 1 && n / q.step <= 40; let v = e ? S.b + Math.trunc((S.x - S.bx) / Math.min(W / (n / q.step), 54)) * q.step : S.b + (S.x - S.bx) / W * n * 1.1; v = Math.max(q.min, Math.min(q.max, v)); if (q.step >= 1) v = Math.round(v); this.a.pon(q.k, v, false); this.pinta(ms); }
  // la opción en la que el dedo se había parado: al levantarlo o al empezar a irse a un lado resbala unos píxeles, y con esta sensibilidad eso ya era otra opción
  firme() { const S = this.S; return S.ant != null && hora() - S.tc < 90 && S.dur > 160 && Math.abs(S.ant - this.i) === 1 ? S.ant : this.i; }
  suelta() { const q = this.L[this.i]; if (!q) return; if (q.rel) this.a.rel(q, (this.S.x - this.S.bx) / Math.max(200, this.a.ancho?.() || innerWidth), 2); else this.a.pon(q.k, this.a.val(q.k), true); }
  acaba() { const S = this.S; if (!S) return; if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } this.cuadro(); if (S.eje === 'h') this.suelta(); else { this.marca(this.firme()); this.selF = this.i; this.guarda(); } this.S = null; this.espera(); }
  pinta(ms) { const E = this.E, q = this.L[this.i]; if (!q) return; if (this.marc !== this.i) this.marca(this.i); if (this.lis) { E.l.style.transition = ms ? `transform ${Math.round(ms)}ms linear` : 'none'; E.l.style.transform = `translate3d(0,${(-this.selF * FILA).toFixed(2)}px,0)`; }
    if (q.rel) { this.rotula(q.l, '↔', null); return; } const n = (q.max - q.min) || 1, v = this.a.val(q.k); this.rotula(q.l, this.a.texto(q, v), Math.max(0, Math.min(1, (v - q.min) / n)), q.min < 0 && q.max > 0 ? -q.min / n : 0); }
}
