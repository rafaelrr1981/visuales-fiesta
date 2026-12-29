# Doble: herramientas
Servidor en la raíz del repositorio (`python3 -m http.server 8780`). Los vídeos de prueba no van en git (`test_*` está ignorado): sirven los de caras de `google-ai-edge/mediapipe`.

- `saca.py`: pasa un vídeo por los dos detectores (MediaPipe y el de Google, GNM Landmark Regressor) y guarda los puntos en `*.json`.
- `node calibra.mjs <carpeta>`: con esos puntos corrige dónde cae cada punto de MediaPipe en la malla y reescribe `calca-datos.js`. Con `prueba` no escribe: deja fuera a una persona cada vez y mide en ella.
- `node prueba.mjs <carpeta> [salida]`: cuánto se separa la malla de la cara, cuánto tiembla y cuánto tarda; `pinta.py` la dibuja sobre el fotograma.
- `node tiempos.mjs <carpeta>`: milisegundos de cada parte del hilo. `retraso.py`: cuánto se retrasa MediaPipe por su propio suavizado.
- `mira.py <vídeo o -> <salida.jpg> '[{"P":{…},"s":2,"d":0.4}]' [ancho] [alto]`: el motor solo (`prueba.html`) con un vídeo de cámara y reloj propio. `-` = sin cámara.
- `app.py <cámara.mjpeg> <salida.jpg> [regex] [segundos]`: la app entera, como en el móvil, con un vídeo que hace de cámara.
- `node mallas.mjs <carpeta con node_modules/meshoptimizer>`: rehace las tres mallas ligeras (`v2/doble-mallas.bin`).
- `capturas.py [regex]`: miniaturas y capturas de los materiales, siempre con cabezas inventadas.

Si una prueba se queda colgada, mira si han quedado Chromium de antes dando vueltas.
