# LEA-FAR Materia: estado y traspaso

Lo primero que se lee en un chat nuevo sobre Materia, después de `CLAUDE.md` (cómo trabajamos y cómo está hecho cada archivo).
Aquí va lo que el código no cuenta: qué se quiere, qué está probado de verdad, qué falta y en qué ya se tropezó.
**Al terminar cada entrega se pone al día este archivo**, en la misma subida. Repositorio público: nada personal aquí.

Última revisión: 30 de diciembre de 2026 · caché publicada `leafar-materia-v29` (`captura.js` y `viva.js` admiten una imagen recortada, `recorta`: el foco de la cámara de Visuales 2; dentro de Materia no cambia nada · los mismos gestos que Visuales 2: 1 dedo ↔ gira, ↕ velocidad; el aviso sale siempre arriba y en el centro, el menú de deslizar es un 25 % más pequeño y corre el doble. «Cuánto se suelta» ya no tiene gesto: es la primera opción del menú. `v2/notas/deslizar.md`) · web: https://rafaelrr1981.github.io/visuales-fiesta/materia/

## Qué es y qué quiere el usuario

Grabar un sitio con el móvil y convertirlo en granos que se mueven con la música. Cada grano recuerda su sitio, así que la forma se deshace y vuelve.

- App aparte de Visuales 2, con puente (lo eligió él). Se entra por el segundo botón de la portada de Visuales 2.
- Para dos usos: **directo en fiestas** y **instalaciones o piezas de arte**.
- Lo primero que grabará: **un bosque o un árbol, objetos o antigüedades, interiores, fiestas o personas**. Edificios, no.
- Quiere afinadas las siete materias, no una sola. Listón: que parezca hecha por un diseñador de primera.
- Tiene que ir en su móvil (S23 Ultra) y en su portátil (Iris Xe, 16 GB, pantalla táctil). **Salida en HD; 4K no.**
- Todo se calcula en el aparato: sin nube, sin pagar, sin subir sus vídeos.

## Qué hay hecho (diecinueve entregas, publicadas el 22 y el 23-dic-2026)

| Entrega | Qué hace | Archivos |
|---|---|---|
| 1 La prueba | Motor de granos, siete materias, tres escenas de ejemplo, música, Dope!, «Medir» | `motor.js`, `app.js`, `datos.js`, `ojo.js` |
| 2 Rápida | Foto, vídeo o cámara a granos, con profundidad por IA | `captura.js`, `viva.js` |
| 3 Paseo | Vídeo andando → el sitio entero en 3D | `paseo.js`, `paseo-worker.js`, `nucleo/`, `luz.js`, `hondo.js`, `relleno.js`, `funde.js` |
| 4 Directo | Familia «Materia» dentro de Visuales 2, 13 presets | `puente.js`, `../v2/materia.js` |
| 5 Taller | Clips MP4 en bucle o con canción, PNG sin fondo, PLY; abre PLY, SPLAT y SPZ | `taller.js`, `archivo-worker.js` |
| 6 Sala | La habitación en granos con realidad aumentada | `ra.js` |
| 7 Paseo seguro | Guía mientras grabas; ningún Paseo se pierde (vídeo guardado, reintentar, informe); «Medir» y calidad automática corregidos | `graba.js`, `ritmo.js` |
| 8 Paseo de verdad | La profundidad la mide el procesador, no la gráfica; vídeos con poca luz; siempre sale algo; reintentar de una vez los que fallaron | `nucleo/hondo.c`, `hondo.js`, `hondo-worker.js`, `luz.js` |
| 9 Relieve casado | En los vídeos de Rápida, la profundidad sigue a la imagen; contornos llevados al color; los vídeos ya guardados se vuelven a medir solos al abrirlos | `cuadros.js`, `encaje.js`, `captura.js`, `viva.js` |
| 10 Sin fantasma | Lo tapado se rellena sin hileras y con el tono de la pared; los granos atados llegan a la vez que su color; granos pequeños sin poros | `captura.js`, `motor.js` |
| 11 Dos capas limpias | La franja mezclada del borde de lo cercano ya no se queda en la pared; en Cotas la superficie tapa lo de detrás | `captura.js` (`ORILLA`), `motor.js` (`tapa`) |
| 12 Paseo completo | Nada de lo que enseña una vista puede faltar en la escena; no quema los vídeos claros; con poco recorrido prepara y abre también el vídeo en relieve | `funde.js`, `paseo-worker.js`, `app.js` |
| 13 El Paseo manda | Si la versión en vídeo falla, se queda el Paseo abierto; la red caída se levanta sola; avisos con la causa de verdad | `app.js`, `captura.js`, `viva.js` |
| 14 El árbol | Paseos con hojas: la distancia de cada píxel se vota entre las vistas; bordes en su sitio; sin cielo pegado; granos pequeños en lo que no es plano, hasta el doble de granos y volumen en el acabado | `funde.js` (entero), `hondo.js` (`pule`), `paseo-worker.js`, `motor.js` (`relieve`), `ritmo.js` (`lento`) |
| 15 Windows | Materia no abría en Windows: el programa de los granos no compilaba en Direct3D y tumbaba la gráfica | `motor.js` (`FS_SIM`) |
| 16 Encuadre | Un vídeo grabado de pie se ve entero en pantalla ancha (`alto` en la escena) | `ojo.js`, `funde.js` |
| 17 Motores | Elegir la red de los Paseos (☰ → «Motor de los Paseos»): Depth Anything 2 o 3 (pequeño, mediano, grande), en el navegador. Si el elegido falla, sigue el de siempre | `motores.js`, `motores-worker.js` |
| 18-19 Cielo con motor nuevo | Depth Anything 3 pequeño pone el cielo casi a la distancia del árbol (medido en su ordenador: 1,16 frente a 1,46, con la hierba lejana en 0,65), así que por distancia no se separa. La red de siempre mira diez vistas y enseña su color | `paseo-worker.js`, `funde.js` (`redCielo`) |
| 22 Rehacer | Un Paseo de una versión anterior a la 14 avisa al abrirse y se rehace en su sitio con un toque; el vídeo de todos los Paseos se guarda (antes solo el de los grabados aquí); al acabar se abre en Fiel, porque Onda es casi negra | `app.js` (`viejo`, `rehaz`), `rehacer.py` |
| 23 Dentro de Visuales | En Visuales 2 se mete foto, vídeo, cámara o archivo 3D sin salir; los presets son aspectos y se queda la escena puesta; lo de IN entra directo; los archivos 3D ya se abren allí y los paseos llevan los mismos granos. `apaga`, `cerca`, `quiere`, `nombra` y `recorte` pasan a `datos.js`, comunes a las dos | `puente.js`, `viva.js` (`directo`, `ponTex`), `../v2/materia-ui.js` |
| 25 Vuelven los Paseos | Del 27 al 29-dic ningún Paseo terminaba: `detail.js` empezó a usar `../v2/memoria.js`, que miraba `document` dentro del hilo. Los que fallaron se pueden reintentar. Además, `figura: true` da solo el objeto rodeado, como malla, para Ídolo | `../v2/memoria.js`, `paseo-worker.js`, `paseo.js` |

## Qué está probado y qué no

**Su primer Paseo real falló con v7 (23-dic-2026, S23 Ultra, vídeo de la galería, de día).** El informe: 1280×720, 19 s, 91 claves de 91 buenas, 5156 puntos, error 0,44 px, 59 vueltas cerradas; red 18 s; profundidad 195 s; «Red: 0 claves» y sin granos. O sea: la cámara, perfecta, y la medida en la gráfica (Adreno 740), vacía.
No se averiguó qué operación falla en esa gráfica: aquí no hay ninguna. En v8 la hace el procesador, que da lo mismo en todas partes. **Falta que lo reintente con v8 y mande el informe.**
**«Vídeo 3» (v8, su S23): con Cotas, las líneas no caían sobre una lámpara negra colgada del techo.** Su vídeo no se ha visto aquí: solo está en su móvil. Se reprodujo con una habitación y una lámpara inventadas, la cámara en la mano y el número de cada fotograma dibujado en el vídeo (`lampara.py`). Causas medidas:
(1) se pedía el instante justo entre dos fotogramas y una de cada tres profundidades era del anterior; (2) entre dos medidas se hacía la media de las dos sin seguir el movimiento, y la lámpara salía doble; (3) el suavizado en el tiempo dejaba rastro; (4) al lado de un objeto, un techo inclinado se tomaba por algo que tapa y salían rayitas de «fondo tapado». Desfase, peor décima parte y en marcha: **de 20-24 px a 0-2 px** (en un vídeo de 1280). **Falta que lo mire en su móvil.**
**v9 no le arregló la lámpara** (mandó captura: materia Arena, granos pequeños, silueta doble y rayada). El diagnóstico de v9 era de otro defecto, real pero menor: se medía el mapa de profundidad y no la imagen final, y sin girar la vista. La causa: la cámara de la app oscila sola (`VIVA.gira`), se ve lo que hay detrás de la lámpara y ese relleno eran 2 de cada 5 granos de una misma sucesión, que caen en hileras, más claros;
además el grano atado tardaba 130 ms en llegar a su sitio y 40 en cambiar de color. Reproducido y corregido en v10 (`fantasma.py`). **v10 quitó la silueta rayada, no todo** (24-dic, tres capturas: contorno fino de la lámpara en la pared con Arena; en Cotas, lámpara transparente y su hueco detrás. Dijo que pasa con lo más cercano). Causas de base: el borde de un objeto en un vídeo real son varios píxeles mezclados y se quedaban en la pared; y Cotas solo dibujaba líneas, nada tapaba.
La prueba no lo veía porque los bordes del vídeo inventado eran nítidos; ahora van borrosos y se compara con la misma escena sin lámpara. **Falta que mire v11 en su móvil.**
**Primer Paseo suyo que sale (v11, 24-dic) y le pareció mucho peor que el vídeo: «han desaparecido elementos como la lámpara».** Informe: 5,7 s, 9 vistas, 46 % medido, red con error 0,1, tramos 2. Causas vistas al reproducirlo: `funde` tiraba lo que no confirmaban otras dos vistas; al partirse en dos tramos se descarta uno entero; y `aclara` quemaba vídeos ya claros. v12 completa lo que falta, y si el recorrido es corto abre el vídeo. **Falta que lo mire.**
**Paseo de un árbol, 20 s (v12, 24-dic): se hizo, pero salió «Ese vídeo no se puede abrir. Prueba con un MP4».** Era el paso del vídeo que v12 hacía después; daba ese aviso ante cualquier fallo y abría la iglesia. Reproducido provocando una caída de la gráfica; **la causa en su móvil no se sabe** (v13 la apunta en el informe: «Versión en vídeo: no salió»). Ese Paseo tiene que seguir en su lista.
**Ese árbol, visto (v12, «Paseo 6»): «una malla casi transparente, sin solidez ni coherencia».** Informe: 85 claves de 85, 27 vueltas, 55 % medido, 623 mil granos. Reproducido con un árbol inventado (`esc_arbol.c`: 95 mil hojas, viento, cielo entre las ramas): salen 85 de 85 claves y 666 mil granos. Causas medidas:
(1) `acuerdo` tiraba casi toda la copa aunque la medida en bruto acertaba en 6 o 7 de cada 10 píxeles, y el hueco lo ponía la red, que falla en casi la mitad (sobre todo hacia delante); (2) la medida engorda 3 o 4 píxeles los bordes y se llevaba hierba y cielo pegados al tronco y a las hojas; (3) al promediar vistas en celdas de 3 cm se perdían las hojas, y el móvil enseñaba además solo una parte al azar de los granos, más gordos.
Con el mismo vídeo, v13 → v14: granos que flotan delante, 18 → 10 %; en su sitio, 73 → 77 %; diferencia de color, 26 → 19. El detalle de cada hoja no se puede calcar: entre dos fotogramas seguidos ya cambia casi entero. Ojo: «completados» del informe viejo no se podía comparar con «granos» (uno se contaba antes de juntar y otro después); ahora dice «huecos rellenados N %». **Falta que lo mire.**
**La red rápida no se cargaba dentro de Visuales en la web publicada** (se pedía `../v2/model.json` desde la raíz: 404). Hasta v22, allí una foto o la cámara no enseñaban nada hasta bajar la red buena entera. Corregido en v23 con la ruta del módulo.
**Antes de v11, ningún Paseo suyo había salido.** Aquí solo hay un navegador sin gráfica y escenas inventadas. Del S23 Ultra ya hay medidas (abajo); del portátil, no.

### El ordenador del usuario (24-dic-2026, por la extensión de Chrome)

AMD Radeon integrada (0x1638, D3D11, WebGPU con f16), 16 hilos, 32 GB, Chrome 158. **No es el portátil Intel Iris.** El árbol de prueba entero con la red de verdad (70 claves): seguir 5 s, red 22 s, profundidad 63 s, juntar 41 s. Dibujar un Paseo a 1417×810: 820 mil granos 31 ms, 500 mil 23 ms, 250 mil 16 ms.
Los fotogramas por segundo no se pueden contar con `requestAnimationFrame` si su ventana está tapada (Chrome la frena a uno por segundo): se mide con `readPixels`.

### Motores grandes (los pidió el usuario el 24-dic-2026, para el ordenador)

Quiere todos los que se nombraron (VGGT, Depth Anything 3, DUSt3R, MASt3R y los demás), aunque pesen: primero con gráfica integrada y más adelante con una Nvidia. Un motor es una fila de `MOTORES`; lo que da (más cerca = más grande) pasa por `encaja` como la red de siempre.

Medidos en su ordenador contra la distancia exacta del árbol inventado (solo el árbol, 8 vistas, error mediano): Depth Anything 2 pequeño 11,8 %; Depth Anything 3 pequeño 13-14 % (de una en una, 23 %); mediano 14,8 %; **grande 9,9 %**, y pone delante de su sitio el 22 % en vez del 37 %. O sea: con hojas solo mejora el grande, que pesa 1,4 GB (10 minutos de bajada), tarda 3,4 s por vista y no permite uso comercial; por eso el de serie sigue siendo el 2. Un Paseo entero con el pequeño, en su ordenador: 70 vistas de 70, error 0,058 (0,071 con el 2). Falta medirlos con interiores y con vídeos suyos. Tiempos por vista: 0,55 s el pequeño, 1,1-1,5 s el mediano.
VGGT, DUSt3R y MASt3R no tienen versión para el navegador (buscado el 24-dic-2026): salen en la lista sin poder elegirse. **Falta el programa para el ordenador** (Python; Nvidia con CUDA, el resto con el procesador o DirectML) que hable con la app. DUSt3R, MASt3R y Depth Anything 3 grande no permiten uso comercial, y sus fiestas o instalaciones pueden serlo: se avisa en la lista.

**Su «Paseo 6» (el árbol) sigue siendo de la v12** (capturas del 24-dic-2026, 17:55): creyó que nada había cambiado porque la app no avisaba. Por las capturas no es un árbol de hojas como el inventado (`esc_arbol.c`): se ven tiras y flores que cuelgan alrededor de algo, sobre una base redonda. **Lo ganado con el árbol inventado puede no valer igual: hasta ver el suyo rehecho, no dar el árbol por arreglado.**

### Acabado de foto (Gaussian Splatting con Brush): parado, en la rama `materia-foto`

La v20 lo llevaba escondido y la v21 lo quitó (24-dic-2026): `main` es la v19, la última probada en su ordenador. **No se ha entrenado ni un árbol, así que no se sabe si mejora.** Se retoma solo cuando él haya visto su árbol con la v21 y si hace falta.
Hecho en la rama: `gauss.js` y `gauss-worker.js` (sacan de un Paseo las cámaras, las fotos y los puntos, y entrenan con Brush), `manchas.js` y `orden-worker.js` (dibujo; `manchas.py` da igual que el cálculo a mano), materia «Foto» y `?foto`. `brush.yml` compila Brush y lo deja en la publicación `motores`.
Falta: entrenar en una gráfica de verdad. Su AMD cumple lo que pide (`subgroups` y 16 memorias por programa; hacen falta 12). Aquí, sin gráfica, no llega a dar ni 10 pasos en varios minutos: no insistir. Primera prueba al retomarlo, corta y con imagen para enseñar: el árbol inventado en su ordenador con `?foto`.

### Medidas del S23 Ultra (23-dic-2026, con la medición antigua, v6)

| Granos | Con ahorro de energía | A tope |
|---|---|---|
| 150 mil | 9,7 ms | 8,9 ms |
| 300 mil | 18,6 | 19,1 |
| 500 mil | 18,4 | 23,2 |
| 800 mil | 23,3 | 32,1 |
| 1,2 millones | 25,9 | 23,8 |
| 1,8 millones | 35,7 | 31,2 |
| 2,5 millones | 46,1 | 40,7 |

Profundidad: 193 ms por fotograma con ahorro y 164 a tope, con WebGPU (a 392 px). Tiene realidad aumentada.
La tabla está torcida (800 mil no puede costar más que 1,2 millones): el móvil baja la velocidad de la gráfica si la ve ociosa y se empezaba por lo ligero. Con los tres niveles altos de la segunda columna sale
**8 ms fijos + 1,3 ms cada 100 mil granos: unos 500 mil granos a 60** (deducido, falta confirmarlo con la medición de v7). Lo fijo son sobre todo píxeles, por eso ahora se baja antes la resolución que los granos.

| Parte | Comprobado aquí | Falta comprobar en sus aparatos |
|---|---|---|
| Motor y materias | Se ven bien en las tres escenas | Repetir «Medir» con v7 en los dos aparatos: la línea «En marcha» dice cómo va de verdad |
| Guía al grabar | Con cámara falsa y giroscopio inventado: el anillo, los avisos de prisa y «muy corto», móvil de pie y tumbado; luz, girar sin andar y perdido, solo con números | Todo en el móvil: que grabe en MP4, que el seguimiento dé abasto y que los umbrales (30°/s, gris 42) sean los buenos |
| Paseos guardados | Parar, cerrar la página a mitad, fallar, reintentar, rehacer e informe | Que quepan vídeos de verdad (unos 60 MB por 30 s) |
| Rápida | Foto, vídeo, cámara, cancelar, borrar y reabrir, con la red rápida | La red buena (Depth Anything V2): aquí no se puede bajar |
| Relieve de los vídeos (v9) | Con una red simulada (profundidad exacta, emborronada y con la escala bailando): vídeo normal, al doble de velocidad, a oscuras con ruido, con un corte, con el sonido desfasado y girado; 0-2 px de desfase y contorno a menos de 1 px. Con dos averías de gráfica provocadas, la reserva también casa | Con la red de verdad, su vídeo y su gráfica: qué dice «Encaje» en «Medir» y si va fluido |
| Paseo: profundidad (v8) | Contra la exacta: 78 % medido con 1 % de error de día; 63 % con 1,2 % casi a oscuras. Con fotos reales de móvil (50 imágenes públicas de un interior, solo para probar, fuera del repositorio): 70-87 % medido, y casi igual oscurecidas. Unos 2 s por clave y por hilo aquí | Que salga y cuánto tarda en el S23 (cálculo: 44 claves en 4 hilos, menos de un minuto) |
| Paseo con poca luz | Vídeo a oscuras inventado (luz ×5, ruido, movido, comprimido): sale entero y con color | Un vídeo suyo de verdad con poca luz |
| Paseo | Vídeo tumbado y de pie; error del recorrido 0,06-0,12 % en el ánfora; iglesia y bosque inventados reconocibles; focal al 1 % en una secuencia pública | Un paseo real de 30 s: calidad, minutos y memoria. Es lo que más puede fallar |
| Directo | Los 13 presets, el panel y una escena guardada | Fluidez con capas y proyector |
| Taller | PLY (puntos y splat), SPZ 2, PNG, PLY de salida, clips a un cuarto de tamaño | `.splat`, SPZ 3 y cuánto tarda un clip a 1080p |
| Sala | Solo con una sesión simulada | Todo, en Chrome del móvil |

## Qué se prometió en la propuesta y no está

Repasado contra el código el 23-dic-2026. Ordenado por lo que más cambiaría el resultado (la guía al grabar ya está, en v7):

1. **Quitar trozos malos** de una escena (cristales, gente que pasa, suelo sobrante) con el dedo.
2. **Splats con acabado de foto**: los de otras apps se abren, pero convertidos en granos. No se entrenan (Brush) ni se dibujan como splats (Spark), y no existe la materia «Mezcla», de foto a polvo.
3. **Línea de tiempo** en el portátil para colocar cámara y materias sobre la canción.
4. **Pasar el vídeo del móvil al portátil** por conexión directa y mandar Materia desde el otro teléfono (por el puente sí se puede, con el mando de Visuales 2).
5. **Ventana de salida** para proyector o Resolume: ahora solo pantalla completa; por el puente vale la de Visuales 2.
6. Exportar SPZ y mapas de profundidad. Profundidad pensada para vídeo (Video Depth Anything): ahora es Depth Anything V2 foto a foto, suavizada.

Cambios decididos: motor en WebGL2 y no en WebGPU (va en los dos aparatos y dibuja dentro de Visuales 2); la colocación de cámaras es propia (`nucleo/paseo.c`) y no COLMAP.
Descartado: LiDAR, Meshroom, Nerfstudio, escáner comprado.

## Lo siguiente

1. **Que mire «Vídeo 3» con v11** y diga si queda algo del fantasma.
1. **Que reintente los que fallaron** (al abrir v8 sale una ventana con «Reintentar todos») y mande el informe (☰ → «Copiar el informe del Paseo»). Decide qué se arregla.
2. **Medir otra vez** con v7 en el S23 y en el portátil, y ajustar claves de Paseo y granos de serie a esos números.
3. **Quitar trozos malos** con el dedo, cuando haya un Paseo real que limpiar. Hasta entonces, ninguna función nueva.

En el portátil puede medir Claude directamente con la extensión de Chrome, cuando el usuario diga que lo tiene abierto.

## Probar

`python3 materia/tools/pruebas/prepara.py` crea los recorridos inventados (minuto y medio) y `sh materia/tools/pruebas/todas.sh [nombres]` pasa las pruebas:
`nucleo` (error de cámara, 3 s), `fija` y `viva` (motor, segundos), `paseo_web` (reconstrucción entera, 3 min), y las de la app con dedos y pantallas: `app_movil`, `paseo_app`, `ruta`, `taller`,
`sala`, `sala_app`, `visuales`, y las de v7: `guia` (la cuenta de la guía y la vertical, en node), `medir` (medición y gobernador), `grabar` (cámara falsa; con `entero` reconstruye lo grabado) y `vertical` (vídeo con el móvil de pie), y las de v8: `hondo` (profundidad contra la exacta, de día y a oscuras, en node) y `oscuro` (vídeo a oscuras, con un corte en medio y reintento de los viejos; necesita `prepara.py i`). Las de v9: `lampara` (relieve contra imagen, en píxeles; 5 min; acepta los nombres de las variantes) y `video_app` (un vídeo guardado con una versión vieja se arregla al abrirlo) y `video_directo` (lo mismo visto dentro de Visuales 2). `fantasma` mide la imagen final. El árbol: `prepara.py t` (7 min) y `node materia/tools/pruebas/arbol.mjs nombre` (sin navegador: nota y capturas en `/tmp/paseo/arbol`; `exacta=1` da el techo, con la distancia perfecta), y `arbol_app.py` para verlo en la app. Con v11 pasaron el 24-dic-2026 las de escenas vivas, taller, sala, Visuales 2 y `paseo_app`; las del núcleo de Paseo y `lampara`, con v9 (v10 no toca el núcleo). Dejan capturas en `/tmp/paseo`: hay que mirarlas. Aparte: `larga.py` (la música durante un rato), `ver_mapas.py`, `ver_nube.py` y `ver_mat.py` (ver lo que calcula Paseo).
En la página: `?prueba` (deja `window.MT`), `?claves=9` (Paseo corto), `?mini` (clips pequeños). `materia/tools/pruebas` no se publica en la web.
Si cambia `motor.js`, probar también `visuales`; si cambian `audio.js`, `director.js` o `deslizar.js` de `../v2/`, probar Materia.

## En qué ya se tropezó

- **Fiarse de la gráfica:** lo que aquí sale bien con una gráfica simulada puede salir vacío en la del móvil, sin dar error. Lo que no se pueda comprobar aquí, mejor en el procesador, y con un número en el informe que lo delate (`cub`, % medido).
- **Un vídeo no está donde se le pide:** «el segundo 0,5» cae entre dos fotogramas, y el reloj de `<video>` se adelanta al dar la vuelta. Lo que se empareje con una imagen usa el instante de la propia imagen (`instante()` y `t` en `cuadros.js`).
- **Medir un paso intermedio no es medir lo que se ve:** la prueba buena mira la imagen final, en marcha, con la vista girada y los granos en pequeño (`fantasma.py`). Y pedir una captura antes de suponer.
- **El borde de un objeto es una franja, no una raya:** el color de la pared junto a un salto sale del fondo limpio (`orilla`), nunca de la imagen.
- **Una materia de líneas también tiene que tapar:** lo que hay entre líneas se dibuja vacío, pero con profundidad.
- **Un aviso de error no adivina la causa:** «prueba con un MP4» salía también por falta de memoria. Y un paso añadido nunca puede tapar el resultado que ya estaba hecho.
- **Windows traduce los sombreadores a Direct3D (HLSL):** allí `sign()` devuelve un entero y `vec3(0, 0, sign(x))` no compila; la pérdida de contexto llega en el primer dibujo, no al compilar, y Chrome bloquea WebGL unos minutos. Ceros siempre con punto (`0.`) y un cambio de `motor.js` se prueba en un Windows de verdad: el ordenador del usuario (AMD Radeon integrada, 16 hilos, 32 GB) está a mano por la extensión de Chrome. Para encontrar la línea, se dibuja el programa a trozos cada vez más largos.
- **Imitar un motor sin mirar sus números:** v18 arregló el cielo en la simulación y no en el de verdad. Primero se piden los datos reales en su ordenador y luego se imita eso.
- **Tirar lo dudoso y rellenar con la red** sale peor que votar lo dudoso entre todas las vistas.
- **Mirar con todos los granos engaña:** el móvil enseña los que aguanta. Las capturas se hacen con 240, 500 y 950 mil (`arbol_app.py`).
- **Escoger «i % 5»** en una sucesión de reparto uniforme deja hileras: cada grupo lleva la suya.
- **Mezclar dos profundidades** da objetos dobles. Se mueven (`encaje.js`) y, donde no coinciden, se elige una.
- **`encaje.js` va en la gráfica**, así que se examina solo en cada aparato con un caso conocido (`prueba()`, nota en «Medir»). Si falla, solo se enseñan las imágenes medidas.
- **Muestrear de tres en tres** escondía el fallo, que iba de tres en tres: al medir, mirar todos los fotogramas al menos una vez.
- **Una cuesta no es un escalón:** votar por color en un techo inclinado lo rompía; se cuenta cuántos valores hay a medias.
- **clang 18** se cae al vectorizar solo `hondo.c`: va con los vectores a mano y sin vectorizador (`hazlo.sh`).
- **Todo negro** si ninguna clave tenía medida: la ganancia de color dividía por cero (`gana`).
- **Un corte o un arranque largo sin moverse** dejaban el seguimiento muerto hasta el final. Ahora avisa (8) y se empieza otro tramo.
- **Focal:** con una sola estimación de partida se iba a soluciones falsas. Se prueban cinco y se ajusta todo junto.
- **Seguimiento que resbala** en zonas repetidas: se comprueba contra la clave anterior y con filtro epipolar.
- **Rodeos:** las claves quedaban demasiado lejos entre sí; manda también el ángulo recorrido (`lejos`).
- **Zonas lisas:** el acuerdo se reparte desde lo de alrededor (SGM); lo que ni así, lo pone la red a escala.
- **Escena torcida:** con la media de las cámaras la vertical se iba de 4 a 10° si no se daba la vuelta entera, y con el móvil de pie el suelo no la corregía. Ahora manda el giroscopio (la guía lo graba con el vídeo), si no los ejes horizontales de las cámaras (0,1-0,6° en el ánfora) y al final un ajuste corto con el suelo (`plomada` y `vertical` en `funde.js`).
- **Capas dobles** al juntar vistas: el relleno se promedia entre claves antes de fundir.
- **Miniatura de la escena anterior:** `viva.ocupada = true` desde el primer momento.
- **Sala:** la imagen de la cámara puede venir boca abajo; `vota()` pide dos votos de ventaja y limpia lo escaneado al cambiar.
- **Nombres largos** no caben en la barra del móvil: «Foto 1», «Paseo 1», «Sala 1».
- **Medir falseaba:** ver la tabla de arriba. Ahora calienta, va de más a menos, dibuja en tandas y ajusta una recta que ignora los puntos raros (`recta`).
- **Media de fotogramas:** 54 por segundo de media se ven a tirones. El gobernador cuenta los que llegan tarde.
- **36 mil granos tras un Paseo:** la nube provisional dejaba puesto ese tope y tardaba minutos en recuperarse. Lo quita `gob.nube`.
- **Parar un Paseo** mientras el Worker iba lleno lo dejaba colgado: `rompe()` despierta a quien espera.
- Sin gráfica, la página no responde si dibuja todos los granos: en las pruebas se baja `MT.gob.n` y `MT.gob.res`.

## Límites que no se tocan

- Los modelos que están en servidores no alcanzables desde aquí los baja el aparato del usuario al usarlos; no se buscan rodeos. Las claves las escribe él en la app.
- Ni fotos ni vídeos de personas reales ni material de otros en el repositorio. Las escenas de prueba son inventadas.
- Substance (la app que enseñó) se estudió para entenderla: ni código, ni nombres, ni aspecto copiados.
- Cada cambio sube `leafar-materia-vN` en `sw.js`; las escenas de ejemplo van en su propia caché.
