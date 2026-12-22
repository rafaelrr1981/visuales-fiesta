// Las dos familias de MediaPipe conviven mal: Face Mesh y Selfie Segmentation (las antiguas) dejan una variable global «Module» y los detectores nuevos
// (tasks-vision: cuerpos, caras, manos, personas) la usan sin querer y no arrancan. tarea() la aparta mientras se crea un detector nuevo.
export async function tarea(f) { const m = self.Module; if (m !== undefined) self.Module = undefined; try { return await f(); } finally { if (m !== undefined && self.Module === undefined) self.Module = m; } }
