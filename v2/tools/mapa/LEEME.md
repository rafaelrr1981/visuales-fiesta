# Pruebas del mapping

`sh v2/tools/mapa/prepara.sh` deja todo en `/tmp/mapa` (modelo de npm, paredes de mentira, sala simulada). Necesita `pip install opencv-contrib-python playwright` y Chromium.

**Sin navegador** (`cd /tmp/mapa`): los `.mjs` importan los módulos de `/home/claude/visuales-fiesta/v2`; cambia la ruta si el repositorio está en otro sitio.
- `node t_obj.mjs`: la IA y el trazado. Error de cada esquina, y «Buscar todo».
- `node t_esc.mjs cerca lejos --ia`: el escáner contra la respuesta exacta y los objetos vistos desde el proyector.
- `node t_cv.mjs && python3 compara_cv.py`: contra OpenCV.
- `python3 video.py cerca v.mp4 2.37 30 1.0 && node t_vid.mjs v.mp4,cerca,2.37,30,1.0`: un vídeo de otro móvil, sin saber cuándo empieza.
- `python3 genera.py cerca '{"nom":"movido","proy":[[0.16,-0.07,0.12],[0.012,-0.02,0.025]]}' && node t_esc.mjs movido && node t_reg.mjs`: el proyector se ha movido.

**En la app** (servidor en la raíz del repositorio, puerto 8780): `app-editar.py` (elegir, mover, agrandar, deformar, sumar, unir, separar, deshacer; `--h` apaisado, `--pc` portátil), `app-dedos.py` (táctil, dibujo, deshacer, proyectos), `app-foto.py`, `app-tocar.py`, `app-escaner.py` (en directo: una cámara
simulada mira lo que la app proyecta), `app-video.py` (con un `.webm`: el Chromium de aquí no lee H.264), `app-presets.py`, `app-ventana.py`, `app-mando.py` (`npx peerjs --port 9000`) y `app-repaso.py` (dieciséis presets con el mapping apagado y encendido).
