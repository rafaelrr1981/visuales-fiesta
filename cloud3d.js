// IA EN LA NUBE para Cara 3D: genera una cabeza 3D completa (con pelo y textura) a partir de la foto de frente usando
// modelos abiertos que corren en Hugging Face Spaces (GPU gratuita con cuota). Pensado para el portátil: necesita red y
// tarda entre medio minuto y unos minutos. Devuelve un .glb que la pestaña carga como cualquier escaneo.
const ENGINES = {
  trellis2: { space: 'microsoft/TRELLIS.2', label: 'TRELLIS.2 (Microsoft)' },
  trellis: { space: 'trellis-community/TRELLIS', label: 'TRELLIS (comunidad)' },
};
export const CLOUD_ENGINES = Object.entries(ENGINES).map(([k, v]) => [k, v.label]);

function friendly(e) {
  const m = String(e && (e.message || e) || '');
  if (/quota|exceeded|GPU.*(limit|time)|ZeroGPU/i.test(m)) return 'Se acabó la cuota gratuita de GPU por ahora. Pega tu token de Hugging Face (cuenta gratuita) para tener más, o prueba más tarde.';
  if (/401|403|token|auth/i.test(m)) return 'El servidor no aceptó el token de Hugging Face. Revísalo o déjalo vacío.';
  if (/Failed to fetch|NetworkError|network|timed? ?out/i.test(m)) return 'No hay conexión con el servidor de la IA. Comprueba la red o prueba el otro motor.';
  if (/metadata|paused|sleeping|building|runtime error|not found|404/i.test(m)) return 'El servidor de este motor no está disponible ahora. Prueba el otro motor.';
  return 'La IA en la nube falló: ' + m.slice(0, 160);
}

export async function cloudHead(engine, photo, token, status) {
  const E = ENGINES[engine] || ENGINES.trellis2;
  const { Client, handle_file } = await import('./third_party/gradio/client.js');
  try {
    status('Conectando con ' + E.label + '…');
    const app = await Client.connect(E.space, { hf_token: token || undefined, events: ['data', 'status'],
      status_callback: s => { if (s && s.status === 'sleeping') status('El servidor se está despertando (puede tardar un minuto)…'); } });
    const call = async (ep, data, label) => {
      let res = null; const job = app.submit(ep, data);
      for await (const m of job) {
        if (m.type === 'status') {
          if (m.stage === 'error') throw new Error(m.message || 'error del servidor');
          if (m.stage === 'pending' && m.queue && m.position != null) status(`${label}: en cola, puesto ${m.position + 1}${m.eta ? ' (~' + Math.round(m.eta) + ' s)' : ''}…`);
          else if (m.stage === 'generating' || m.stage === 'pending') status(label + '…');
        } else if (m.type === 'data') res = m.data;
      }
      return res;
    };
    try { await call('/start_session', {}, 'Abriendo sesión'); } catch {}
    const seed = Math.floor(Math.random() * 2147483647);
    let file;
    if (engine === 'trellis') {
      const pre = await call('/preprocess_image', { image: handle_file(photo) }, 'Recortando el fondo');
      const out = await call('/generate_and_extract_glb', { image: pre[0], multiimages: [], seed, ss_guidance_strength: 7.5, ss_sampling_steps: 12,
        slat_guidance_strength: 3, slat_sampling_steps: 12, multiimage_algo: 'stochastic', mesh_simplify: 0.95, texture_size: 1024 }, 'Generando la cabeza en la GPU');
      file = out && (out[2] || out[1]);
    } else {
      const pre = await call('/preprocess_image', { input: handle_file(photo) }, 'Recortando el fondo');
      await call('/image_to_3d', { image: pre[0], seed, resolution: '1024' }, 'Generando forma y textura en la GPU');
      const out = await call('/extract_glb', { decimation_target: 200000, texture_size: 2048 }, 'Exportando el modelo');
      file = out && (out[1] || out[0]);
    }
    const url = file && (file.url || (typeof file === 'string' ? file : null));
    if (!url) throw new Error('el servidor no devolvió el modelo');
    status('Descargando el modelo…');
    const r = await fetch(url, token ? { headers: { Authorization: 'Bearer ' + token } } : {});
    if (!r.ok) throw new Error('descarga ' + r.status);
    return new File([await r.blob()], 'cabeza-ia.glb', { type: 'model/gltf-binary' });
  } catch (e) { console.warn(e); throw new Error(friendly(e)); }
}
