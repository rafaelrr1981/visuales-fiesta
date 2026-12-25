// LEER DE LA GRÁFICA SIN PARARLA: un readPixels directo la vacía y la app entera espera (medido: de 2 a 168 ms por fotograma en la v107). Aquí se pide ahora y se recoge unos
// fotogramas después. La primera vez, o si cambia el tamaño, se lee de golpe para no empezar en blanco.
export class Lee { constructor(gl) { this.gl = gl; this.k = ''; }
  // de: destino (framebuffer) de w × h en RGBA8; a: Uint8Array donde quedan los píxeles. Devuelve true si acaban de llegar nuevos
  pasa(de, w, h, a) { const gl = this.gl, k = w + 'x' + h; let hay = false; gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    if (this.v) { const s = gl.clientWaitSync(this.v, 0, 0); if (s !== gl.ALREADY_SIGNALED && s !== gl.CONDITION_SATISFIED) return false; gl.deleteSync(this.v); this.v = null; if (this.k === k) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); hay = true; } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, de); if (this.k !== k) { this.k = k; gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); if (this.b) gl.deleteBuffer(this.b); this.b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return true; }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.b); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.v = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return hay; } }
