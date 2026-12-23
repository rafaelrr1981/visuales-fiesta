# LEA-FAR Materia: estado y traspaso

Lo primero que se lee en un chat nuevo sobre Materia, después de `CLAUDE.md` (cómo trabajamos y cómo está hecho cada archivo).
Aquí va lo que el código no cuenta: qué se quiere, qué está probado de verdad, qué falta y en qué ya se tropezó.
**Al terminar cada entrega se pone al día este archivo**, en la misma subida. Repositorio público: nada personal aquí.

Última revisión: 23 de diciembre de 2026 · caché publicada `leafar-materia-v6` · web: https://rafaelrr1981.github.io/visuales-fiesta/materia/

## Qué es y qué quiere el usuario

Grabar un sitio con el móvil y convertirlo en granos que se mueven con la música. Cada grano recuerda su sitio, así que la forma se deshace y vuelve.

- App aparte de Visuales 2, con puente (lo eligió él). Se entra por el segundo botón de la portada de Visuales 2.
- Para dos usos: **directo en fiestas** y **instalaciones o piezas de arte**.
- Lo primero que grabará: **un bosque o un árbol, objetos o antigüedades, interiores, fiestas o personas**. Edificios, no.
- Quiere afinadas las siete materias, no una sola. Listón: que parezca hecha por un diseñador de primera.
- Tiene que ir en su móvil (S23 Ultra) y en su portátil (Iris Xe, 16 GB, pantalla táctil). **Salida en HD; 4K no.**
- Todo se calcula en el aparato: sin nube, sin pagar, sin subir sus vídeos.

## Qué hay hecho (seis entregas, publicadas el 22 y el 23-dic-2026)

| Entrega | Qué hace | Archivos |
|---|---|---|
| 1 La prueba | Motor de granos, siete materias, tres escenas de ejemplo, música, Dope!, «Medir» | `motor.js`, `app.js`, `datos.js`, `ojo.js` |
| 2 Rápida | Foto, vídeo o cámara a granos, con profundidad por IA | `captura.js`, `viva.js` |
| 3 Paseo | Vídeo andando → el sitio entero en 3D | `paseo.js`, `paseo-worker.js`, `nucleo/`, `estereo.js`, `relleno.js`, `funde.js` |
| 4 Directo | Familia «Materia» dentro de Visuales 2, 13 presets | `puente.js`, `../v2/materia.js` |
| 5 Taller | Clips MP4 en bucle o con canción, PNG sin fondo, PLY; abre PLY, SPLAT y SPZ | `taller.js`, `archivo-worker.js` |
| 6 Sala | La habitación en granos con realidad aumentada | `ra.js` |

## Qué está probado y qué no

**Nada se ha probado todavía en una gráfica de verdad ni con un vídeo real suyo.** Aquí solo hay un navegador sin gráfica y escenas inventadas.

| Parte | Comprobado aquí | Falta comprobar en sus aparatos |
|---|---|---|
| Motor y materias | Se ven bien en las tres escenas | Fotogramas por segundo y cuántos granos aguantan |
| Rápida | Foto, vídeo, cámara, cancelar, borrar y reabrir, con la red rápida | La red buena (Depth Anything V2): aquí no se puede bajar |
| Paseo | Error del recorrido 0,06-0,12 % en el ánfora; iglesia y bosque inventados reconocibles; focal al 1 % en una secuencia pública | Un paseo real de 30 s: calidad, minutos y memoria. Es lo que más puede fallar |
| Directo | Los 13 presets, el panel y una escena guardada | Fluidez con capas y proyector |
| Taller | PLY (puntos y splat), SPZ 2, PNG, PLY de salida, clips a un cuarto de tamaño | `.splat`, SPZ 3 y cuánto tarda un clip a 1080p |
| Sala | Solo con una sesión simulada | Todo, en Chrome del móvil |

## Qué se prometió en la propuesta y no está

Repasado contra el código el 23-dic-2026. Ordenado por lo que más cambiaría el resultado:

1. **Guía mientras grabas** el Paseo (arco que se llena, avisos de prisa, poca luz o lado sin cubrir). Ahora solo hay un texto antes de grabar. Un vídeo mal grabado no lo arregla ningún modelo.
2. **Quitar trozos malos** de una escena (cristales, gente que pasa, suelo sobrante) con el dedo.
3. **Splats con acabado de foto**: los de otras apps se abren, pero convertidos en granos. No se entrenan (Brush) ni se dibujan como splats (Spark), y no existe la materia «Mezcla», de foto a polvo.
4. **Línea de tiempo** en el portátil para colocar cámara y materias sobre la canción.
5. **Pasar el vídeo del móvil al portátil** por conexión directa y mandar Materia desde el otro teléfono (por el puente sí se puede, con el mando de Visuales 2).
6. **Ventana de salida** para proyector o Resolume: ahora solo pantalla completa; por el puente vale la de Visuales 2.
7. Exportar SPZ y mapas de profundidad. Profundidad pensada para vídeo (Video Depth Anything): ahora es Depth Anything V2 foto a foto, suavizada.

Cambios decididos: motor en WebGL2 y no en WebGPU (va en los dos aparatos y dibuja dentro de Visuales 2); la colocación de cámaras es propia (`nucleo/paseo.c`) y no COLMAP.
Descartado: LiDAR, Meshroom, Nerfstudio, escáner comprado.

## Lo siguiente

1. **Medir** en el S23 y en el portátil (botón «Medir», «Copiar el resultado») y ajustar granos, resolución y claves de Paseo a esos números.
2. **Un Paseo real**: 30 s rodeando un árbol o un objeto, con luz y despacio. Sus fallos deciden qué se arregla.
3. **La guía al grabar** (punto 1 de la lista de arriba).

En el portátil puede medir Claude directamente con la extensión de Chrome, cuando el usuario diga que lo tiene abierto.

## Probar

`python3 materia/tools/pruebas/prepara.py` crea los recorridos inventados (minuto y medio) y `sh materia/tools/pruebas/todas.sh [nombres]` pasa las pruebas:
`nucleo` (error de cámara, 3 s), `fija` y `viva` (motor, segundos), `paseo_web` (reconstrucción entera, 3 min), y las de la app con dedos y pantallas: `app_movil`, `paseo_app`, `ruta`, `taller`,
`sala`, `sala_app`, `visuales`. Las once pasaron el 23-dic-2026. Dejan capturas en `/tmp/paseo`: hay que mirarlas. Aparte: `larga.py` (la música durante un rato), `ver_mapas.py` y `ver_nube.py` (ver lo que calcula Paseo).
En la página: `?prueba` (deja `window.MT`), `?claves=9` (Paseo corto), `?mini` (clips pequeños). `materia/tools/pruebas` no se publica en la web.
Si cambia `motor.js`, probar también `visuales`; si cambian `audio.js`, `director.js` o `deslizar.js` de `../v2/`, probar Materia.

## En qué ya se tropezó

- **Focal:** con una sola estimación de partida se iba a soluciones falsas. Se prueban cinco y se ajusta todo junto.
- **Seguimiento que resbala** en zonas repetidas: se comprueba contra la clave anterior y con filtro epipolar.
- **Rodeos:** las claves quedaban demasiado lejos entre sí; manda también el ángulo recorrido (`lejos`).
- **Zonas lisas:** la ventana de búsqueda crece según el dibujo que haya; lo que ni así, lo pone la red a escala.
- **Suelo torcido:** la vertical sale del histograma de alturas; no volver a limitar tanto las normales.
- **Capas dobles** al juntar vistas: el relleno se promedia entre claves antes de fundir.
- **Miniatura de la escena anterior:** `viva.ocupada = true` desde el primer momento.
- **Sala:** la imagen de la cámara puede venir boca abajo; `vota()` pide dos votos de ventaja y limpia lo escaneado al cambiar.
- **Nombres largos** no caben en la barra del móvil: «Foto 1», «Paseo 1», «Sala 1».
- Sin gráfica, la página no responde si dibuja todos los granos: en las pruebas se baja `MT.gob.n` y `MT.gob.res`.

## Límites que no se tocan

- Los modelos que están en servidores no alcanzables desde aquí los baja el aparato del usuario al usarlos; no se buscan rodeos. Las claves las escribe él en la app.
- Ni fotos ni vídeos de personas reales ni material de otros en el repositorio. Las escenas de prueba son inventadas.
- Substance (la app que enseñó) se estudió para entenderla: ni código, ni nombres, ni aspecto copiados.
- Cada cambio sube `leafar-materia-vN` en `sw.js`; las escenas de ejemplo van en su propia caché.
