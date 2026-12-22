# Mosaico: del vídeo a `mosaico-datos.js`

Se copian a una carpeta vacía con el vídeo (que no va en el repositorio) y se lanzan en este orden: `bits.py` (vídeo → 480×270 de un bit), `desv.py` (tiras de columnas), `hpistas.py` y `deshaz.py` (tiras de filas), `det.py` (habitaciones y
tramas de cada fotograma), `enlaza.py` (las une en el tiempo), `vp.py` (punto de fuga; antes, `gcc -O3 -shared -fPIC -o vp.so vp.c -lm` y lo mismo con `mod.c`), `arma.py` (hondura), `cadenas.py` (qué pista es cada recuadro, con lo que hubo que poner a
mano), `afina.py`, `final.py` (compara con el vídeo) y `exporta.py`.
