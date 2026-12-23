# Pálpito · compilar, probar y rehacer el ejemplo

Se trabaja en `/tmp/us/` y `/tmp/fi/` con un servidor en la raíz del repositorio (`python3 -m http.server 8765`), Chromium por Playwright y un entorno de Python con onnxruntime, onnx y opencv. Los guiones tienen esas rutas escritas.

- **Motor:** `hazlo.sh` compila `v2/nucleo-palpito.c` en `v2/palpito.wasm`. El mismo código, sin navegador: `gcc -O3 -march=native -ffast-math -DNATIVO -shared -fPIC -o /tmp/us/pal.so v2/nucleo-palpito.c -lm`.
- **IA:** `vda/exporta.py vda518.onnx da2.onnx <salida>` prepara los tres grafos y los pesos (los dos archivos de entrada están en la publicación «blobs» de DisplayXR/displayxr-models; sus huellas, en `pages.yml`). En local, cópialos a `video/lib/vda/` (ignorado por git).
- `prueba/corre.py vda`: la IA sobre los fotogramas de un vídeo. `prueba/nat.py 40 40 foto`: el motor en C sobre un fotograma, en cinco momentos de la ola; `nat.py 36 58 peli`: un trozo. `prueba/vibra.py <carpeta> 36 58`: cuánto vibran bordes y cuerpos
  siguiendo el movimiento (con el vídeo del usuario: 19,9 y 7,5 de 255; no tienen que subir).
- `prueba/ia.py cpu|gpu apaisado|depie|cuadrado`: la IA dentro del navegador (con `gpu`, WebGPU por software: diez minutos). `prueba/nueva.py`: subir un vídeo en la app y esperar al MP4 (`MODO=cpu` = IA de verdad; si no, la guardada en `test_vda.f32`).
- **Ejemplo** (`v2/palpito.mp4`): `escena/vuelca.py` (ocho cabezas inventadas), `escena/fiesta.c` (imagen y profundidad exacta) y `prueba/ejemplo.py`.

Los vídeos del usuario no se suben nunca al repositorio.
