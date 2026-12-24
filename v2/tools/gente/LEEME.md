# Gente bailando: cómo se crea `v2/gente.bin`

Todo corre en `/tmp/gente` (copia aquí estos archivos) con Python, numpy, scipy, OpenCV y `fast-simplification`.

1. **Cuerpos.** `pip download anny==0.6.2` y extrae `anny/data/mpfb2/` en `/tmp/anny/w/` (malla, formas y pesos de MakeHuman, **CC0**). No bajes las piezas opcionales de Anny: algunas no son libres.
2. **Bailes.** `motions.zip` de las publicaciones de `github.com/google/aistplusplus_dataset` (**CC BY 4.0**) en `/tmp/aist/zip/`. `lee.py` abre los `.pkl` sin ejecutar nada (solo admite matrices).
   Del modelo SMPL no se usa nada: solo los giros de las articulaciones, que se pasan a nuestro esqueleto (`esq.py`).
3. `gcc -O3 -march=native -ffast-math -shared -fPIC -o ras.so ras.c -lm` (dibujo rápido para mirar los pasos).
4. `mide.py` (ritmo, energía y brazos de cada baile → `mide.json`), `todos.py` (limpia el temblor, clava los pies y busca el mejor bucle de 8 golpes → `bucles.pkl`), `lista.py` (los elegidos) y `empaca.py` → `gente.bin`.

- Persona nueva = una línea en `gentes.py` (cuerpo, ropa y peinado). Ropa: `Cuerpo.camiseta`, `tirantes`, `pantalon`, `falda`, `zapatillas`; pelo: `cabellera`, `melena`, `tubo`, `bola`, `gorro`, `gorra` (`ropa.py`).
- Baile nuevo = su nombre en `lista.py`. En los nombres, `mXXn` da el tempo: 80 + 10·n golpes por minuto (en `HO`, 110 + 5·n) y los `sBM` duran 16 golpes justos.
- `prueba.html` dibuja la escena avanzando el reloj a mano: `await nueva(); va({ esc: 1 }, segundos, ancho, alto, { bpm, cada, hondo })`.
- `video.py` (con `pr.py`) saca un MP4 de muestra con un ritmo inventado; tarda unos 0,5 s por fotograma sin gráfica.
