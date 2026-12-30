# La cabeza de toda la app (30-dic-2026)

El usuario pidió un solo generador, «el definitivo»: el de Doble. `v2/cabeza-viva.js` lo saca de Doble y lo sirve a los demás. Antes había tres: la cabeza hecha con fotos (con pelo en hebras), la foto plana con relieve y la de Doble.

## Qué hace

- **Malla:** la de `doble-worker.js` (12 bytes por punto), sin copiarla: los sombreadores la abren con `CAB_VS` y la pasan a las unidades de siempre de Cara 3D (1 = de la frente a la barbilla, origen entre los ojos). Por eso los encuadres y el Long Movie no han cambiado.
- **Color:** `tezGL(k)` devuelve una `Mate` (color, metal, rugosidad, luz propia, relieve). k = 0, la piel de verdad (`piel-viva.js`) sobre una persona pintada por fórmula, que rellena lo que la cámara no ha visto (pelo del color del suyo, tono de su piel). k = 1-10, los personajes de `caras.js`. Se compila solo la cara puesta.
- **Relieve de la piel:** sale del grano de la foto, solo donde el mapa está bien visto (`fi`); sin eso, el borde de lo visto dejaba una línea en relieve.
- **Sin nadie:** el hilo la «posa» (parpadea, respira, canta). `hdVida`, `hdGesto` y `hdAsiente` mandan ahí.
- **Una foto** se mira unas 15 veces y luego la cara vive sola.
- **Cara guardada** (`fija`): su identidad y su piel, con los gestos de quien esté delante (`op.mascara` en el hilo).
- **Espejo:** se le da la vuelta a la cabeza en el modelo, no a la imagen: la luz y el giro del preset no cambian. Por eso se invierte `frontFace`.
- **Memoria:** es de todos los motores (`mem.sin`) y la suelta `ocioso('cabeza viva')` a los 6 s.

## Encuadre

Sin melena la figura quedaba baja y pequeña: `sube()` la acerca y la sube en los planos abiertos (zoom < 1,9). En los primeros planos no toca nada.

## Pruebas (`v2/tools/cara3d/`)

- `mira.py`: capturas de cualquier preset sin la app, con o sin vídeo de cámara (`{"P":{"pre":"Cara · Oro","cara":7},"s":2}`).
- `app.py <cámara.mjpeg o -> <carpeta> [ancho]x[alto]`: la app entera. Panel, personajes, galería (guardar dos, reabrir, ponerse una, borrar), proyecto, preset propio, Esculturas, Vector 3D, «Usar en todos los efectos» y memoria.
- Las miniaturas de los presets de líneas se capturan a 960×720 y se reducen: a 320×240 las líneas se juntan y salen quemadas.

## Medido el 30-dic-2026 (antes → ahora)

- Vértices por fotograma, mediana de los 42 presets: 699 000 → 101 000 (el pelo en hebras eran casi todos).
- Milisegundos por fotograma aquí, sin gráfica: 257 → 144 de mediana; Avatar, 2 415 → 148.
- Memoria: 186 MB → 146-162 MB. Esculturas con la cabeza, 208; Vector 3D con la cabeza, 248 mientras la mira y 123 en cuanto la tiene (v156: allí es una figura quieta, así que `cabeza3D()` deja de pedirla y a los 6 s se sueltan ella y el detector).
- Lo que ahora cuesta y antes no: leer la cámara (0,92 megapíxeles por imagen) y copiarla para la piel (unos 0,4). Es lo mismo que hace Doble.
