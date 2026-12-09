// Entrada de juego: mando por Bluetooth (PlayStation, Xbox o cualquiera con mapeo estándar), teclado y cruceta táctil.
// Todo se resume en un estado común: dirección (x, y de -1 a 1), saltar, golpear y acción, con «recién pulsado».
// PlayStation: ✕ saltar · □ golpear · ○ acción · △ cambiar de personaje · OPTIONS pausa. Xbox: A, X, B, Y, Menú.
// Teclado: flechas o WASD, Espacio saltar, J golpear, K acción, L cambiar de personaje.
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'jump', KeyJ: 'hit', KeyK: 'act', KeyL: 'swap', Enter: 'start' };
export class GameInput {
  constructor() {
    this.k = {}; this.latch = {}; this.touch = { x: 0, y: 0, jump: false, hit: false, act: false }; this.prev = {}; this.state = { x: 0, y: 0 };
    this.pad = null; this.padId = ''; this.used = false; this.enabled = false;
    addEventListener('keydown', e => { if (!this.enabled || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return; const a = KEYS[e.code]; if (a) { if (!e.repeat) this.latch[a] = true; this.k[a] = true; this.used = true; e.preventDefault(); } });
    addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) this.k[a] = false; });
    addEventListener('gamepadconnected', e => { this.padId = e.gamepad.id; this.onchange && this.onchange(); });
    addEventListener('gamepaddisconnected', () => { this.padId = ''; this.onchange && this.onchange(); });
  }
  // lee el mando (hay que llamarlo en cada fotograma: el navegador no avisa de los botones)
  poll() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [], g = pads.find(p => p.mapping === 'standard') || pads[0] || null; this.pad = g;
    const b = i => !!(g && g.buttons[i] && g.buttons[i].pressed), ax = i => (g && g.axes[i]) || 0, dz = v => Math.abs(v) < 0.22 ? 0 : v;
    let x = dz(ax(0)) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0) + (this.k.r ? 1 : 0) - (this.k.l ? 1 : 0) + this.touch.x;
    let y = dz(ax(1)) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0) + (this.k.d ? 1 : 0) - (this.k.u ? 1 : 0) + this.touch.y;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    const L = this.latch, T = this.touch;   // «latch»: un toque rápido entre dos fotogramas también cuenta
    const now = { jump: b(0) || !!this.k.jump || T.jump || !!L.jump, hit: b(2) || !!this.k.hit || T.hit || !!L.hit, act: b(1) || !!this.k.act || T.act || !!L.act, swap: b(3) || !!this.k.swap || !!L.swap, start: b(9) || !!this.k.start || !!L.start };
    this.latch = {};
    if (g && (m > 0.3 || Object.values(now).some(Boolean))) this.used = true;
    const s = { x, y }; for (const k in now) { s[k] = now[k]; s[k + 'P'] = now[k] && !this.prev[k]; } this.prev = now;
    if (m > 0.3 || now.jump || now.hit || now.act) this.used = true;
    this.state = s; return s;
  }
  rumble(ms = 120, s = 0.6) { const a = this.pad && this.pad.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * 0.6 }).catch(() => {}); }
  label() { return this.pad ? (/054c|sony|dualshock|dualsense|wireless controller/i.test(this.pad.id) ? 'Mando PlayStation' : /xbox|045e/i.test(this.pad.id) ? 'Mando Xbox' : 'Mando') + ' conectado' : this.padId ? 'Mando conectado' : 'Sin mando (pulsa un botón para activarlo)'; }
}
// cruceta y botones en pantalla para jugar sin mando (se dibujan encima de la imagen)
export function mountTouchPad(root, input) {
  const el = document.createElement('div'); el.id = 'tpad'; el.innerHTML = '<div class="tp-stick"><i></i></div><div class="tp-btns"><b data-k="hit">□</b><b data-k="jump">✕</b><b data-k="act">○</b></div>';
  root.appendChild(el); const st = el.querySelector('.tp-stick'), knob = st.querySelector('i');
  let sid = null; const move = e => { const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2);
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } input.touch.x = Math.abs(x) < 0.2 ? 0 : x; input.touch.y = Math.abs(y) < 0.2 ? 0 : y; knob.style.transform = `translate(${x * 28}px, ${y * 28}px)`; };
  st.addEventListener('pointerdown', e => { sid = e.pointerId; st.setPointerCapture(sid); move(e); input.used = true; e.stopPropagation(); });
  st.addEventListener('pointermove', e => { if (e.pointerId === sid) move(e); });
  const end = e => { if (e.pointerId !== sid) return; sid = null; input.touch.x = input.touch.y = 0; knob.style.transform = ''; };
  st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  el.querySelectorAll('.tp-btns b').forEach(b => { const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { input.touch[k] = true; input.latch[k] = true; input.used = true; b.classList.add('on'); e.stopPropagation(); });
    const up = () => { input.touch[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); });
  return el;
}
