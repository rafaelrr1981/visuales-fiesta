// El hilo de Doble (doble-worker.js), visto desde la página: lo usan Doble y los avatares de Ídolo (avatar.js). `yo` recibe la malla (llegaMolde), los resultados de la cámara (llega) y la cabeza sin nadie (posado).
import { DetectorHilo } from './mp-hilo.js';
export class Hilo extends DetectorHilo { constructor(n, yo) { super({ manos: false, sinCuerpo: true, cara: n, guion: './doble-worker.js', tope: 1280 }); this.yo = yo; }
  oye(d) { if (d.tipo === 'molde') this.yo.llegaMolde(d.f); else if (d.tipo === 'visto') { if (d.n !== this.n) return; this.ocupado = false; this.fallos = 0; this.ms = d.ms; this.red = d.red; this.libre = performance.now() + Math.min(150, (d.ms || 0) * (self.__justo || 0)); this.vio(d.caras > 0); this.yo.llega(d); } else if (d.tipo === 'posado') this.yo.posado(d); else super.oye(d); }
  // la imagen se manda con la hora de su copia en el anillo: el resultado vuelve atado a ella
  manda1(src, ts, op) { if (this.state === 'ready' && this.face && !this.ocupado) this.envia(src, { ts, op }); } }
