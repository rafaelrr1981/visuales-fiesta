# Pálpito · compilar, probar y rehacer el ejemplo

Se trabaja en `/tmp/us/` y `/tmp/fi/` con un servidor en la raíz del repositorio (`python3 -m http.server 8765`), Chromium por Playwright y un entorno de Python con onnxruntime, onnx y opencv. Los guiones tienen esas rutas escritas.

- **Motor:** `hazlo.sh` compila `v2/nucleo-palpito.c` en `v2/palpito.wasm`. El mismo código, sin navegador: `gcc -O3 -march=native -ffast-math -DNATIVO -shared -fPIC -o /tmp/us/pal3.so v2/nucleo-palpito.c -lm`.
- **IA:** `vda/exporta.py vda518.onnx da2.onnx <salida>` prepara los seis grafos (tres con memoria, tres para mirar de cerca) y los pesos, que comparten (los dos archivos de entrada están en la publicación «blobs» de DisplayXR/displayxr-models; sus huellas, en `pages.yml`). En local, cópialos a `video/lib/vda/` (ignorado por git).
- `prueba/nat3.py`: el motor en C desde Python (clase `Nucleo`: `funde`, `campo`, `luz`). `prueba/olas.py` y `prueba/pinta3.py`: el prototipo que aprobó el usuario, para comparar.
- **La cocina entera en la app:** `prueba/servidor.py <carpeta de la IA>` (la IA fuera del navegador; dentro, sin gráfica, tarda más de una hora) y `prueba/cocina3.py <vídeo> <salida> [profundidad ya hecha] [opciones]`. `prueba/ia.py cpu|gpu apaisado|depie|cuadrado`: la IA dentro del navegador.
- `prueba/vibra.py`, `prueba/mide.py`: cuánto tiemblan los bordes. Hay que compararlo con los vídeos de referencia (tabla en `notas/palpito.md`).
- **Ejemplo** (`v2/palpito.mp4` y `v2/palpito-hondo.bin`): `escena/vuelca.py` (ocho cabezas inventadas), `escena/fiesta.c` (imagen y profundidad exacta) y `prueba/ejemplo.py`.

Los vídeos del usuario no se suben nunca al repositorio.
