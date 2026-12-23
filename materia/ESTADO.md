# LEA-FAR Materia: estado y traspaso

Lo primero que se lee en un chat nuevo sobre Materia, después de `CLAUDE.md` (cómo trabajamos y cómo está hecho cada archivo).
Aquí va lo que el código no cuenta: qué se quiere, qué está probado de verdad, qué falta y en qué ya se tropezó.
**Al terminar cada entrega se pone al día este archivo**, en la misma subida. Repositorio público: nada personal aquí.

Última revisión: 23 de diciembre de 2026 · caché publicada `leafar-materia-v8` · web: https://rafaelrr1981.github.io/visuales-fiesta/materia/

## Qué es y qué quiere el usuario

Grabar un sitio con el móvil y convertirlo en granos que se mueven con la música. Cada grano recuerda su sitio, así que la forma se deshace y vuelve.

- App aparte de Visuales 2, con puente (lo eligió él). Se entra por el segundo botón de la portada de Visuales 2.
- Para dos usos: **directo en fiestas** y **instalaciones o piezas de arte**.
- Lo primero que grabará: **un bosque o un árbol, objetos o antigüedades, interiores, fiestas o personas**. Edificios, no.
- Quiere afinadas las siete materias, no una sola. Listón: que parezca hecha por un diseñador de primera.
- Tiene que ir en su móvil (S23 Ultra) y en su portátil (Iris Xe, 16 GB, pantalla táctil). **Salida en HD; 4K no.**
- Todo se calcula en el aparato: sin nube, sin pagar, sin subir sus vídeos.

## Qué hay hecho (ocho entregas, publicadas el 22 y el 23-dic-2026)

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

## Qué está probado y qué no

**Su primer Paseo real falló con v7 (23-dic-2026, S23 Ultra, vídeo de la galería, de día).** El informe: 1280×720, 19 s, 91 claves de 91 buenas, 5156 puntos, error 0,44 px, 59 vueltas cerradas; red 18 s; profundidad 195 s; «Red: 0 claves» y sin granos. O sea: la cámara, perfecta, y la medida en la gráfica (Adreno 740), vacía.
No se averiguó qué operación falla en esa gráfica: aquí no hay ninguna. En v8 la hace el procesador, que da lo mismo en todas partes. **Falta que lo reintente con v8 y mande el informe.**
**Ningún Paseo suyo ha salido todavía.** Aquí solo hay un navegador sin gráfica y escenas inventadas. Del S23 Ultra ya hay medidas (abajo); del portátil, no.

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

1. **Que reintente los que fallaron** (al abrir v8 sale una ventana con «Reintentar todos») y mande el informe (☰ → «Copiar el informe del Paseo»). Decide qué se arregla.
2. **Medir otra vez** con v7 en el S23 y en el portátil, y ajustar claves de Paseo y granos de serie a esos números.
3. **Quitar trozos malos** con el dedo, cuando haya un Paseo real que limpiar. Hasta entonces, ninguna función nueva.

En el portátil puede medir Claude directamente con la extensión de Chrome, cuando el usuario diga que lo tiene abierto.

## Probar

`python3 materia/tools/pruebas/prepara.py` crea los recorridos inventados (minuto y medio) y `sh materia/tools/pruebas/todas.sh [nombres]` pasa las pruebas:
`nucleo` (error de cámara, 3 s), `fija` y `viva` (motor, segundos), `paseo_web` (reconstrucción entera, 3 min), y las de la app con dedos y pantallas: `app_movil`, `paseo_app`, `ruta`, `taller`,
`sala`, `sala_app`, `visuales`, y las de v7: `guia` (la cuenta de la guía y la vertical, en node), `medir` (medición y gobernador), `grabar` (cámara falsa; con `entero` reconstruye lo grabado) y `vertical` (vídeo con el móvil de pie), y las de v8: `hondo` (profundidad contra la exacta, de día y a oscuras, en node) y `oscuro` (vídeo a oscuras, con un corte en medio y reintento de los viejos; necesita `prepara.py i`). Las diecisiete pasaron el 23-dic-2026. Dejan capturas en `/tmp/paseo`: hay que mirarlas. Aparte: `larga.py` (la música durante un rato), `ver_mapas.py`, `ver_nube.py` y `ver_mat.py` (ver lo que calcula Paseo).
En la página: `?prueba` (deja `window.MT`), `?claves=9` (Paseo corto), `?mini` (clips pequeños). `materia/tools/pruebas` no se publica en la web.
Si cambia `motor.js`, probar también `visuales`; si cambian `audio.js`, `director.js` o `deslizar.js` de `../v2/`, probar Materia.

## En qué ya se tropezó

- **Fiarse de la gráfica:** lo que aquí sale bien con una gráfica simulada puede salir vacío en la del móvil, sin dar error. Lo que no se pueda comprobar aquí, mejor en el procesador, y con un número en el informe que lo delate (`cub`, % medido).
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
