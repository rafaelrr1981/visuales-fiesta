// NINGÚN VÍDEO SUENA NUNCA (lo pidió el usuario, 25-dic-2026). Va antes que todo lo demás en cada página de Visuales 2 y no depende de quién cree el vídeo ni de cómo entre:
//   1. cualquier <video> o <audio> está siempre en silencio: no se puede quitar el «muted» ni subir el volumen, ni desde el código
//   2. Web Audio puede escuchar (micrófono), pero nada llega al altavoz. Los cálculos fuera de tiempo real (OfflineAudioContext) no suenan y se dejan
// La música la oye la app por el micrófono. Materia y LEA-FAR Vídeo son otras apps y no cargan este archivo.
(() => {
  const M = HTMLMediaElement.prototype, de = k => Object.getOwnPropertyDescriptor(M, k), mu = de('muted'), vo = de('volume'), calla = e => { if (!mu.get.call(e)) mu.set.call(e, true); if (vo.get.call(e)) vo.set.call(e, 0); };
  Object.defineProperty(M, 'muted', { ...mu, set() { calla(this); } }); Object.defineProperty(M, 'volume', { ...vo, set() { calla(this); } });
  for (const k of ['src', 'srcObject', 'autoplay']) { const d = de(k); if (d?.set) Object.defineProperty(M, k, { ...d, set(v) { calla(this); d.set.call(this, v); } }); }
  for (const k of ['play', 'load']) { const f = M[k]; M[k] = function () { calla(this); return f.apply(this, arguments); }; }
  for (const t of ['loadstart', 'play', 'volumechange']) addEventListener(t, e => { if (e.target instanceof HTMLMediaElement) calla(e.target); }, true);   // los que ya vienen escritos en la página
  const N = window.AudioNode?.prototype, D = window.AudioDestinationNode, O = window.OfflineAudioContext; if (N && D) { const c = N.connect; N.connect = function (a) { return a instanceof D && !(O && a.context instanceof O) ? a : c.apply(this, arguments); }; }
})();
