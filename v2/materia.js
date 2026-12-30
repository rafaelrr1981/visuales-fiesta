// VISUALES 2 · MATERIA: el motor de LEA-FAR Materia (carpeta materia/) como familia de aquí, para usarlo en capas, con Dope!, el mando y el proyector.
// Un preset es un aspecto (de qué está hecho y cómo se mueve); la escena es la del usuario: una suya (foto, vídeo, archivo 3D, paseo) o lo que entra por IN.
// mtEsc: 0-2 ejemplos · 3 lo de IN · 4 una suya (mtId) · 5 la que tenga puesta (MateriaFX.ult); si no hay ninguna, lo de IN, y si tampoco, un ejemplo
import { Compas } from './trazo.js';
const DONDE = new URL(/\/v2\//.test(import.meta.url) ? '../materia/' : './materia/', import.meta.url).href, IDS = ['iglesia', 'bosque', 'anfora', 'vivo'];
let mod = null; export const carga = () => mod ||= import(DONDE + 'puente.js').catch(e => { mod = null; throw e; });
export const misEscenas = async () => (await carga()).fichas(), borraEscena = async id => (await carga()).borra(id), tipoArchivo = async f => (await carga()).tipoDe(f); export const MT_COL = [['#6b4a2f', '#c9b48a', '#7f8f3a', '#e0a03c', '#12242c'], ['#1c0708', '#5e0f14', '#b5341c', '#ec7a2a', '#ffd08a'], ['#050b1e', '#16305f', '#4a78b8', '#a6cdf0', '#f3faff'], ['#04130f', '#0e4034', '#3d7a3e', '#a7c94a', '#f0f0a0'], ['#12061f', '#45195e', '#a23a78', '#ef7f77', '#ffd6bd'], ['#0b0c0d', '#3a3d3f', '#808483', '#c5c7c2', '#ffffff']];
export class MateriaFX { static ult = null;   // la escena que el usuario tiene puesta: { e, id }
  constructor(gl, R) { this.gl = gl; this.R = R; this.co = new Compas(); this.lt = null; this.T0 = 0; }
  // qué escena toca. hay: hay imagen; P.entra: esta capa o zona tiene su propia imagen
  static que(P, hay) { let e = Math.round(P.mtEsc ?? 5), id = P.mtId || ''; if (e === 5) { const u = MateriaFX.ult; [e, id] = P.entra ? [3, ''] : u ? [u.e, u.id || ''] : hay ? [3, ''] : [1, '']; } if (e === 4 && !id) e = 3; return { e, id }; }
  get ocupado() { return !!this.pu?.haciendo; }
  cierra() { this.pu?.cierra(); }
  draw(P, W, H, t, out) { const gl = this.gl, R = this.R, dt = this.lt == null ? 1 / 60 : Math.max(0.001, Math.min(0.05, t - this.lt)); this.lt = t; const v = (k, d) => P[k] ?? d, co = this.co.paso(t, P.lv, 1, [v('mtGrave', 1), v('mtMedio', 1), v('mtAgudo', 1)]); if (!this.pu) { if (!this.pide) { this.pide = true; carga().then(m => { this.pu = new m.Puente(gl, { con: f => R?.mem ? R.mem.con('mate', f) : f() }); }).catch(e => { console.warn('Materia', e); setTimeout(() => this.pide = false, 4000); }); } return this.negro(out, W, H); }
    // la imagen de IN: tal cual (cámara, vídeo o foto) o, si es una capa o sabe su distancia exacta, la que ya está en la gráfica
    const el = P.srcEl, fresca = performance.now() - (R?.imgT || 0) < 1500, exacta = fresca && !!R.depthOverride, tex = fresca && (exacta || !el) && R.dTex ? { t: R.vidRaw, w: R.vw, h: R.vh, dep: R.dTex, rango: R.range, espejo: !!P.mirror, exacta, recorta: !!R.rangoF, n: R.imgN } : null;
    let { e, id } = MateriaFX.que(P, !!(el || tex)); if (e === 4 && this.pu.falta === id) e = 3; if (e === 3 && !el && !tex) e = 1; const escena = e === 4 ? id : e === 3 ? 'vivo' : IDS[e];
    const ok = this.pu.draw({ escena, el, tex: e === 3 ? tex : null, espejo: !!P.mirror, materia: Math.round(v('mtMat', 1)), color: Math.round(v('mtCol', 0)), granos: Math.round(v('mtN', 400)) * 1000, sue: v('mtSue', 0.5), vie: v('mtVie', 1), rem: v('mtRem', 1), vel: v('mtVel', 1), tam: v('mtTam', 1), luz: v('mtLuz', 1), cam: v('mtCam', 0.6), zoom: v('mtZoom', 1), yaw: v('mtYaw', 0) * Math.PI / 180, pit: v('mtPit', 0) * Math.PI / 180, relieve: v('mtRel', 1), fon: v('mtFon', 1), fondo: v('mtNegro', 1), bandas: co.b, golpe: co.fuerte, estalla: co.kn % 16 === 0, pulsos: co.kn, cambia: Math.round(v('mtCambia', 0)), espectro: null, alivio: Math.min(2, self.__justo || 0) }, W, H, dt, this.fbo(out, W, H)); if (!ok) this.negro(out, W, H); this.status = this.pu.estado; this.parte = this.pu.parte; this.puesta = { e, id }; }
  fbo(o, W, H) { return o && o.fb !== undefined ? o.fb : o; }
  negro(o, W, H) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo(o, W, H)); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
}
