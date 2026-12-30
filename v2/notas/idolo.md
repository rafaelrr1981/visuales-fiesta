# Ídolo (28-dic-2026)
Del vídeo del usuario 1000537857 (46 s, 720×1280): una escultura de Xochipilli que pasa de piedra a cristal irisado con grecas de luz y vuelve a piedra. Pidió: escanear un objeto suyo girando el teléfono alrededor, **los mismos planos y cortes** calculando dónde
estaría la cámara sobre ese objeto, y convertir el resultado en vídeo para liberar la memoria y poder aplicarle los filtros de la app.

**Medido.** Siete cortes secos (10,73 · 14,77 · 20,10 · 30,53 · 33,83 · 37,30 · 42,43 s) = ocho planos. Cámaras con COLMAP (`pip install pycolmap`): 276 fotogramas, 0,5 px de error; siete planos salen en el mismo espacio (los cortes 1→3 y 6→7 se casan por los fotogramas de los
extremos, con proporción 0,87 en vez de 0,8) y el cuarto se une por siete puntos de la cara y después por forma. Mediana de lo que baila la figura entre planos: 2,5 milésimas de su alto (el vídeo parece hecho con IA: el ojo, por ejemplo, cambia).

| Plano | Dura | Rumbo | Se ve (altos de figura) | Qué es |
|---|---|---|---|---|
| 1 La vuelta | 10,7 | -3° → -231° | 0,78 → 0,72 | giro completo; la piedra se va tiñendo |
| 2 La cara | 4,0 | -44° → -3° | 0,44 → 0,17 | desde abajo, entrando hasta la boca |
| 3 Media vuelta | 5,3 | 124° → -1° | 0,77 → 1,09 | el otro lado, alejándose |
| 4 Pegada al cuerpo | 10,4 | -175° → -60° | 0,24 → 0,32 | espalda, brazo, mano y perfil |
| 5 Hacia el rostro | 3,3 | -2° | 0,53 → 0,34 | sube y entra; las manos, desenfocadas |
| 6 Se aleja | 3,5 | -7° → 1° | 0,62 → 0,98 | foco en las piernas |
| 7 Arco bajo | 5,1 | -50° → 35° | 0,58 → 0,54 | de abajo arriba |
| 8 Vuelve la piedra | 3,6 | -69° → -7° | 1,18 → 0,83 | el cristal se apaga |

**Cómo funciona.**
- `idolo-planos.js` + `idolo-datos.js` (generado por `tools/idolo/planos.py`): claves de cada plano en medidas de la figura (medias anchuras y altos), así que valen para cualquiera. `adapta()`: el punto mirado va a su sitio equivalente; en los planos cortos un rayo busca la superficie que
  hay de verdad y la cámara se queda a la misma distancia de la piel; las figuras anchas reciben más aire. **En el repositorio solo hay números: ni imágenes ni la forma del vídeo.**
- `idolo-malla.js` (en un hilo, `idolo-worker.js`): GLB o PLY con caras, o splats y puntos (PLY, SPLAT, SPZ). `aisla()` busca el suelo (una capa ancha sin casi nada debajo) y el trozo principal; `superficie()` pasa los splats a malla (densidad + redes de superficie, rejilla de 256); aligera con meshoptimizer
  (MIT, `lib/meshopt_simplifier.js`) y mide relieve, hueco y normal suavizada. Si el archivo trae normales, mandan ellas: el detalle fino está ahí y no en la forma.
- `idolo.js`: las grecas son fórmulas (laberinto por casillas con `muros()`), proyectadas desde el plano que dice la normal suavizada, simétricas en x. Tres tamaños: calles (graves), signos y trazos (medios), laberinto (agudos). La luz acompaña a la cámara. La figura sale sobre transparente y
  `FS_LIMPIA` separa cobertura y distancia: si se mezclan en el borde, la lente echa pelusa alrededor.
- `idolo-cine.js`: `rueda()` calcula la película en un lienzo aparte, fotograma a fotograma, 1080p a 30, cada plano empieza en un fotograma clave. Guarda la profundidad (160 px, 15 por segundo). `Cine`: dos reproductores, uno espera colocado en el plano siguiente, y el corte cae en el golpe.
  Con la película puesta no hay malla en memoria (`suelta3D`). Entra en cualquier efecto como fuente `idolo` (`fuentes.js`), con su distancia.
- El ejemplo es el cráneo de Babylon.js (CC BY 4.0) que ya usaba la app.

**Objeto nuevo desde un vídeo, con la mejor calidad (en el ordenador de Claude):** COLMAP → `materia/nucleo/hondo.c` compilado con `ML 1288` (720×1280, 18 s por mapa) → TSDF con pesos → normales leídas de los mapas. Poisson no va bien: amplifica el baile entre vistas.

**Probado aquí, sin gráfica:** `tools/idolo/prueba.py` (la app entera), seis casos de `aisla`, y la secuencia contra el vídeo (`mira.py`, `rueda.py`). **Sin probar en el móvil:** cuánto tarda «Pasar a vídeo», si cabe la malla de 400 000 triángulos junto a la codificación, y un escaneo de Scaniverse de verdad.

**Entradas (29-dic-2026).** Ídolo no lee la pestaña IN: necesita un cuerpo entero para dar la vuelta. Los granos que guarda Materia en PLY también entran (probado con un archivo simulado del mismo formato). `aisla()` mide la casilla normal entre las llenas (percentil 85): con la mediana, los puntos sueltos sin opacidad hacían que no quitara la mesa.

**Un vídeo dando la vuelta → la figura, dentro de la app (29-dic-2026; lo pidió: «que yo pueda adjuntar un archivo girando alrededor del objeto y tú directamente generes el archivo 3D»).** Panel de Ídolo: Vídeo · Materia · Archivo. Todo en el aparato, sin subir nada.
- `idolo-ui.js` (`deVideo`) usa `Paseo` de Materia con `figura: true`; `materia/paseo-worker.js` sigue la cámara y mide la profundidad a poca resolución (`z = 2.4`). Con eso `idolo-figura.js`: `busca()` (donde se cruzan las miradas, la vertical, el apoyo y qué trozo es el objeto),
  `acerca()` (las mismas cámaras giradas hacia él y con el zoom justo; se mide otra vez solo eso, con toda la resolución del vídeo) y `esculpe()` (rejilla de 256: lo de cerca pone la piel; lo de lejos, qué es aire; lo que nadie ve y está detrás de la piel es interior, así sale cerrada).
- El margen de distancias de la segunda pasada tiene que ser **ancho** (0,62 a 4 veces): si es justo, los pasos salen tan finos que el suavizado aplana el relieve (medido: normales a 9,5° en vez de 6,9°).
- La mesa pegada a la base se quita por color, solo junto al apoyo y solo si ese color no es del objeto. El frente es el lado por el que empieza el vídeo. El archivo que se guarda es una malla PLY con color y normales («Guardar el 3D»).
- Desde Materia: si el paseo guarda su vídeo se mide de nuevo (sale mejor); si no, se usan sus granos.
- **Medido** con fotos reales de un busto (alicevision/dataset_buddha, 48 vistas; no van en el repositorio) y con un vídeo hecho a partir de él (23 s, 720×1280, temblor, ruido, H.264, mesa lisa): 62 cámaras de 62, focal 496 (la real, 500), error mediano 0,4 % del alto, vertical a 0,3°.
  `tools/idolo/figura-video.mjs` (node, guarda los mapas), `figura-real.mjs` (fotos con cámara conocida), `prueba-video.py` (la app entera). **Sin probar:** un vídeo suyo de verdad, cuánto tarda en su S23, y la red de apoyo (aquí no se puede bajar), que ayuda en lo liso.

**Avatares (29-dic-2026):** además de lo escaneado, la figura puede ser la cabeza de Google, viva (`avatar.js`; ver `caras.md`). No se hornea en la malla: el sombreador lleva la variante `VIVO`.

**Los avatares se quedaban en negro (30-dic-2026).** Al pasar de un avatar a otro se cerraba el nuevo en vez del viejo y, como `pide` seguía puesto, nadie lo volvía a pedir. `suelta3D()` olvida también lo pedido, y se suelta lo viejo **antes** de pedir lo nuevo. Si algo no carga, `falla()` prueba dos veces más y luego avisa y vuelve la calavera. Ayer se probó cada uno solo desde la calavera: **las cargas se prueban de cualquiera a cualquiera**, pulsando el menú (`tools/idolo/avatares.py`, sin y con cámara).
