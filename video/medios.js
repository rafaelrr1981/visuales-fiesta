// LEA-FAR VÍDEO · leer y escribir vídeos en el propio aparato (WebCodecs, con Mediabunny, MPL-2.0). Nada sale del móvil.
import * as MB from './lib/mediabunny.min.mjs';
export { MB };
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mmss = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
// ceder el turno (0 ms) con un mensaje y no con un reloj: con la app detrás, el navegador deja los relojes a uno por segundo
const canal = new MessageChannel(), turno = []; canal.port1.onmessage = () => turno.shift()?.(); export const espera = ms => new Promise(r => { if (ms) setTimeout(r, ms); else { turno.push(r); canal.port2.postMessage(0); } });
// dentro de la app de Android (android/video): trabaja minimizada, con su notificación, y guarda en la galería
export const APP = globalThis.LeaFarVideo || null; let faena = 0;
export async function aGaleria(f) { if (f.uri) return f.uri; const id = APP.abre(f.name); if (!id) return ''; let bien = false; try { for (let i = 0; i < f.size; i += 1572864) { const b = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(f.slice(i, i + 1572864)); }); if (!APP.escribe(id, b)) throw 0; } bien = true; } catch { bien = false; } if (!APP.cierra(id, bien)) return ''; return f.uri = id; }
export class Cancelado extends Error { constructor() { super('Cancelado'); this.name = 'Cancelado'; } }

// abre un archivo: pistas, tamaño ya girado, duración y fotogramas por segundo
export async function abre(file) {
  if (!('VideoDecoder' in window)) throw new Error('Este navegador no puede tratar vídeo. Usa Chrome actualizado.');
  const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS }); let v, a;
  try { v = await input.getPrimaryVideoTrack(); a = await input.getPrimaryAudioTrack(); } catch (e) { throw new Error('No reconozco el formato de «' + file.name + '»'); }
  if (!v) throw new Error('«' + file.name + '» no tiene imagen'); if (!await v.canDecode()) throw new Error('Tu móvil no puede leer el códec de «' + file.name + '» (' + (await v.getCodec() || 'desconocido') + ')');
  if (a && !await a.canDecode()) a = null; const w = await v.getDisplayWidth(), h = await v.getDisplayHeight(), st = await v.computePacketStats(120).catch(() => null), t0 = await v.getFirstTimestamp(), t1 = await v.computeDuration();
  return { file, nombre: file.name, input, v, a, w, h, rot: await v.getRotation(), t0, dur: t1 - t0, fps: st && st.averagePacketRate ? Math.min(240, st.averagePacketRate) : 30, bps: st && st.averageBitrate || 0 }; }
export const cierra = c => { try { c.input.dispose(); } catch {} };

// códec y calidad que puede escribir este aparato: H.264 primero (se abre en cualquier sitio)
export async function codifica(w, h, fps, bps) { const bitrate = Math.round(lim(bps, 2e6, 90e6)), o = { width: w, height: h, frameRate: fps, bitrate }; let c = null; for (const k of ['avc', 'hevc', 'vp9', 'av1', 'vp8']) if (await MB.canEncodeVideo(k, o).catch(() => false)) { c = k; break; } if (!c) throw new Error('Este móvil no puede guardar un vídeo de ' + w + '×' + h); return { codec: c, bitrate, keyFrameInterval: 1 }; }
export async function codificaAudio(sr, ch) { for (const k of ['aac', 'opus', 'mp3']) if (await MB.canEncodeAudio(k, { numberOfChannels: ch, sampleRate: sr, bitrate: 192e3 }).catch(() => false)) return { codec: k, bitrate: 192e3 }; return null; }
// tasa de bits de sobra para no perder calidad al volver a guardar
export const tasa = (w, h, fps, k = 0.14) => w * h * Math.min(fps, 60) * k;

// archivo de salida: se escribe en el disco privado de la app (así cabe un vídeo largo); si no se puede, en memoria
export async function limpia() { try { const d = await navigator.storage.getDirectory(); await d.removeEntry('videos', { recursive: true }); } catch {} }
export async function salida(nombre) { let fh = null, ws = null, target = null; try { const d = await navigator.storage.getDirectory(), dir = await d.getDirectoryHandle('videos', { create: true }); fh = await dir.getFileHandle(Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.mp4', { create: true }); ws = await fh.createWritable(); target = new MB.StreamTarget(ws, { chunked: true, chunkSize: 4 << 20 }); } catch { fh = null; target = new MB.BufferTarget(); }
  const o = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: fh ? false : 'in-memory' }), target }); return { o, async fin() { await o.finalize(); if (fh) { const f = await fh.getFile(); return new File([f], nombre, { type: 'video/mp4' }); } return new File([target.buffer], nombre, { type: 'video/mp4' }); }, async cancela() { try { await o.cancel(); } catch {} } }; }

// todo el sonido de un clip en memoria: [canal][muestra]; al empezar en t0 del vídeo
export async function sonido(c, avisa) { if (!c.a) return null; const sr = await c.a.getSampleRate(), n = Math.ceil(c.dur * sr), ch = Math.min(2, await c.a.getNumberOfChannels()), D = Array.from({ length: ch }, () => new Float32Array(n)); let u = 0;
  for await (const { buffer, timestamp } of new MB.AudioBufferSink(c.a).buffers(c.t0, c.t0 + c.dur)) { const i0 = Math.round((timestamp - c.t0) * sr); for (let k = 0; k < ch; k++) { const s = buffer.getChannelData(Math.min(k, buffer.numberOfChannels - 1)), a = Math.max(0, -i0), b = Math.min(s.length, n - i0); if (b > a) D[k].set(s.subarray(a, b), i0 + a); } const t = performance.now(); if (avisa && t - u > 200) { u = t; avisa(lim((timestamp - c.t0) / c.dur)); await espera(0); } } return { sr, D }; }
export const bufer = (D, sr) => { const b = new AudioBuffer({ length: Math.max(1, D[0].length), numberOfChannels: D.length, sampleRate: sr }); D.forEach((d, i) => b.copyToChannel(d, i)); return b; };
// guarda el sonido por trozos de un segundo
export async function ponAudio(src, D, sr) { const n = D[0].length; for (let i = 0; i < n; i += sr) { const m = Math.min(sr, n - i); await src.add(bufer(D.map(d => d.subarray(i, i + m)), sr)); } }

// pantalla encendida mientras trabaja
export async function despierta() { if (APP) { if (!faena++) APP.trabaja(); let ya = false; return () => { if (ya) return; ya = true; setTimeout(() => { if (!--faena) APP.descansa(); }, 1500); }; } let l = null; const pide = async () => { try { l = await navigator.wakeLock.request('screen'); } catch {} }; await pide(); const v = () => { if (document.visibilityState === 'visible') pide(); }; document.addEventListener('visibilitychange', v); return () => { document.removeEventListener('visibilitychange', v); try { l?.release(); } catch {} }; }
