# Cabeza 3D: medir la reconstrucción con una cabeza de forma conocida

1. `python3 -m http.server 8765` en la raíz del repositorio.
2. `python3 v2/tools/cabeza/orbita/rueda.py 77`: inventa la persona 77 (`Cabeza.inventa`), la dibuja girando de un perfil al otro (59 fotogramas, 5 s) y guarda `orbita.mp4`, los fotogramas y su forma de verdad (`P0.json`) en `$SALIDA/s77` (por defecto `/tmp/orbita`).
3. `python3 v2/tools/cabeza/orbita/mide.py 77`: crea la cabeza con cuatro recetas (foto de frente, frente + lateral, el vídeo con 3 y con 5 vistas), como lo hace la app, y mide cuánto se aleja de la de verdad: en mm, sin la escala (las fotos no la dicen) y por ejes.
   Guarda tres retratos de cada resultado (`r_<receta>_<0,40,75 grados>.jpg`). Para una sola receta: `mide.py 77 "vídeo, 3" '[{}]'`.

Mide también la piel: color de fondo (las dos pieles suavizadas por la malla, sin pecas: costuras, rayas, tono) y nitidez (detalle fino comparado con el original). Por defecto las caras llevan pecas por todas partes y pelo rapado (`MARCA_JS` en `comun.py`), para que los lados tengan detalle de verdad; `MARCA=0` las deja tal cual (pelo largo: el caso difícil). Las mismas pecas se ponen en el original con el que se compara.

Cada receta tarda 1-3 min sin gráfica. `CHROMIUM` elige el navegador. Resultados y conclusiones: `v2/notas/cabeza.md`.
