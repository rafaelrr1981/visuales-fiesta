// Prueba la grabadora de la app contra los dos gestores de arranque que llevan estas placas, simulados.
//   node graba.mjs /tmp/gestor optiboot_atmega328.hex ATmegaBOOT_168_atmega328.hex
import { spawn } from 'node:child_process'; import { graba, marco, Lee } from '../../dmx-salida.js'; import { programa } from '../../dmx-placa.js';
const [, , G, ...H] = process.argv; let mal = 0;
class Falso { constructor(hex, baud) { this.hex = hex; this.bien = baud; } async abre(b) { this.b = b; } nace() { this.h?.kill(); this.h = spawn(G, [this.hex], { stdio: ['pipe', 'pipe', 'inherit'] }); this.h.stdout.on('data', d => this.oye?.(this.b === this.bien ? new Uint8Array(d) : new Uint8Array(d).map(v => v ^ 0x5a))); }
  async senales(d) { if (d) { this.nace(); await new Promise(r => setTimeout(r, 30)); } } manda(b) { this.h?.stdin.write(this.b === this.bien ? Buffer.from(b) : Buffer.from(b).map(v => v ^ 0x33)); } async cierra() {} }
for (const [i, h] of H.entries()) { const P = new Falso(h, i ? 57600 : 115200); let a = 0; const t = Date.now(); try { await graba(P, programa(), v => { a = v; }); console.log('  bien  grabada y releída con', h.split('/').pop(), a === 1 ? '' : 'avance ' + a, (Date.now() - t) + ' ms'); } catch (e) { mal++; console.log('  MAL  ', h, e.message); continue; }
  // el programa recién grabado arranca solo y se presenta
  const r = await new Promise(ok => { const L = new Lee((o, d) => ok(o + d.join())); P.b = P.bien; P.oye = b => L.entra(b); const q = setInterval(() => P.manda(marco('?')), 300); setTimeout(() => { clearInterval(q); ok(null); }, 6000); }); if (!r) mal++; console.log(r ? '  bien  arranca y contesta ' + r : '  MAL   no arranca'); P.h.kill(); }
process.exit(mal);
