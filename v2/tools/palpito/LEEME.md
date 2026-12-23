# Pálpito · la escena de fábrica y las pruebas

Se trabaja en `/tmp/fi/` con un servidor en la raíz del repositorio (`python3 -m http.server 8765`) y Chromium por Playwright. Los guiones tienen esas rutas escritas.

1. `escena/vuelca.py`: ocho cabezas inventadas (`Cabeza.inventa`) a `c0.bin`…`c7.bin`.
2. `escena/fiesta.c` (`gcc -O3 -march=native -ffast-math fiesta.c -o fiesta -lm`): `./fiesta ancho alto fotogramas prefijo luz(0/1 = de flash) desde paso`. Deja imagen (`.ppm`) y profundidad exacta (`.f32`). `LIMPIO=1` = sin ruido.
3. `escena/rife.py`: el movimiento entre fotogramas. `cinta.mjs` lo junta todo en `v2/palpito.plp`.
4. `nucleo.mjs <carpeta> <n>`: estropea la profundidad como lo hace una red y mide cuánto la arregla `palpito-nucleo.js`. Si tocas el núcleo, estos números no pueden subir: error 3,95 %, bordes 11,65 %, temblor 0,64 % (12 fotogramas, luz normal).
5. `escena/coc.py`: la cocina entera con una red de mentira. `escena/ver.py` y `clip.py`: fotos y vídeo del resultado con `prueba.html` (cópiala a la raíz como `test_palpito.html`).
