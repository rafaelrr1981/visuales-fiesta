# Doble (29-dic-2026)
El usuario mandó una captura de b2bk.fr: el modelo de cabeza de Google (GNM Head) en TouchDesigner, una cabeza de arcilla pegada a la cara en directo, con luz cálida a un lado y azul al otro. Pidió llevarlo al S23 y al portátil, «comprobado y optimizado al máximo de fps».
En Cara 3D la misma cabeza va centrada y gira con cada preset; aquí **es tu cabeza, en tu sitio**.

**Cómo funciona.** Cámara → `doble-worker.js` (MediaPipe, 468 puntos + 52 gestos → `Calca` → `Molde`) → `doble.js` dibuja. Todo el cálculo va en el hilo; el principal solo sube una malla de 17.821 puntos (12 bytes cada uno).
- *Calca* (`calca.js`): Gauss-Newton por fotograma para postura, cuello y gesto. La forma de la cara se aprende con 12 fotogramas clave bien repartidos y se sigue afinando; si cambia la persona (hueco de más de 0,7 s o error que no baja) vuelve a empezar.
- *Nunca se despega*: la imagen de la cámara se guarda en un anillo y se enseña la del instante exacto de la cabeza calculada (50-70 ms de retraso a propósito). Como hay un fotograma de margen, el temblor se quita con un filtro simétrico, que no retrasa.
- *Detalle*: arrugas, barba y tela salen del brillo de la cámara, solo lo pequeño (1-7 mm) y encima de la forma de verdad. Nada de relieve sacado de la imagen entera (el «emboss» que rechazó en Pálpito).
- *Música*: graves = luz principal, agudos = contraluz y destellos, golpe = onda que nace en la nariz o rodajas que se abren de abajo arriba con muelles, drop = se apaga y se cierra, y estalla.

**Medido.**
- Detector: el de Google tarda 9 veces más que MediaPipe (94 ms contra 10,7 en el mismo procesador). Se usa MediaPipe con sus puntos corregidos con el de Google (`calibra.mjs`). En personas que no se usaron para corregir, la cara pasa de 5,8 / 7,2 / 5,3 mm de error a 2,1 / 2,8 / 2,8. Solo había tres personas para medir.
- Hilo, sin la red: encajar 2,55 ms, malla 1,8, detalle 0,17; aprender, 6 ms más, solo mientras aprende. Hilo del dibujo: 0,5 ms por fotograma (eran 2,7 con `createImageBitmap`; ahora se manda un `VideoFrame`, y si el aparato no sabe, vuelve solo a lo de antes).
- Vértices por fotograma: de 811 mil a 362 mil en el peor (ecos y sombras usan una malla ligera de 12.400 triángulos). Memoria: 49 MB de gráfica y unos 148 de proceso; a los 6 s de dejarlo se suelta todo, hilo incluido.

**Qué se quitó para que vuele** (no lo deshagas): un programa por materia y necesidad (`prog(mat, corta, cam)`), sin `discard` si no hay cortes; caras traseras fuera; de delante a atrás y la cámara al final, en una sola pasada; sombra en caché; la cámara solo se sube si se ve o hace falta para el detalle; suavizado de bordes 4× (2× en pantallas grandes, 0 si va justo).

**Como capa**: lleva tu cámara, sin su imagen detrás, y `P.sinNegro` pone un suelo de 0,21 a lo oscuro de la cabeza: en «Sin fondo negro» lo negro es transparente y salían agujeros.

**Fallos encontrados de paso, ya arreglados.** (1) `DetectorHilo`: al cambiar cuánta gente se busca llegaba una respuesta atrasada y ya no volvía a detectar; ahora se tira la que no toca (`n`). (2) MediaPipe en el procesador reventaba con la silueta si el ancho de la imagen no es par: Motion Detect y la máscara de personas usan múltiplos de 4.

**La multitud (`multitud.js`, 29-dic-2026; la pidió el usuario: «es muy importante»).** Desplegable «Escena»: sola, se divide, de lado a lado, espejo infinito, túnel, corro, muro y «la música elige».
- Todas las cabezas son la misma malla repetida (instancias, atributos 6-9): sitio, tamaño, giro, estirón, paleta, luz y ola. Se agrupan por materia, malla, retraso y persona; con dos personas delante se reparten las copias.
- *Qué hace la música*: la energía mueve el reloj de cada escena y decide en cuántas se divide; el golpe manda una ola de luz que las recorre y hace dar la vuelta a algunas; otras tiemblan; cada una escucha una banda. Tu gesto les llega con retraso (`dlOla`, cinco tiempos).
- *Detalle*: cuatro mallas (33.788, 12.400, 4.600 y 1.699 triángulos) según el tamaño en pantalla. Las hace `tools/doble/mallas.mjs` con meshoptimizer (MIT) mirando también cómo se mueven boca y ojos. Juntar puntos por casillas, como antes, rompía orejas, ojos y busto. **Si la app no llega, `detalle()` baja de malla y después quita cabezas, en medio segundo: antes de que `Ritmo` toque la resolución** (lo pidió así).
- Sin cámara detrás, tu cabeza va al centro de la escena; con cámara, sigue pegada a tu cara y las demás van alrededor.
- Escena nueva = una función en `FORMA`, su nombre en `dlEsc` y su captura (`tools/doble/capturas.py dlescs`).

**Sin detector** (primera vez sin internet) sale la cabeza inventada; antes, negro. Lo descubrió el repaso de GitHub, que no tiene MediaPipe.

**Sin comprobar**: fotogramas por segundo y calor en el S23 y en el Intel Iris del portátil.

Desde el 30-dic-2026 esta cabeza es también la de Cara 3D, Esculturas y Vector 3D (`cabeza-viva.js`, `notas/cabeza.md`): si cambias `doble-worker.js`, `molde.js`, `piel-viva.js` o `caras.js`, pasa `tools/cara3d/app.py`.

**Tu cara de verdad (`piel.js`, mando `dlFoto`, 29-dic-2026).** El usuario vio su piel en «Dentro» («me ha gustado mucho») y pidió una casilla para los demás presets de Doble. En «Dentro» ya existía (`dlDenP`, en blanco y negro); aquí va en color y en todo: las cinco materias, la multitud y los siete actos.
- Un mapa de 1024 por persona (el mismo desplegado de `dentro.js`: ángulo × altura en centímetros). Cada imagen nueva de la cámara pinta en él lo que se ve de frente, con la cabeza de ese mismo instante; lo que se ve de lado conserva lo último bueno, y al girar la cabeza se completa. Detrás y donde no se ha visto, sigue la materia.
- A la foto se le quita la luz del sitio (la media de 7 cm alrededor, sujeta por la media de la cara para que el fondo no engañe en los bordes). La luz la pone el preset: por eso la mueve la música.
- Se lee con `piel_(vR)` (`PIEL_GL`): vale en cualquier sombreador que sepa el punto en reposo. En los actos hay que importar `MAPA_GL` y no `ATL`: `Z0` ya es allí una sombra. En Látex solo asoma donde tu piel toca la goma; en Granos, cada grano es del color de su trozo de piel.
- La casilla se queda puesta al pasar de un preset de Doble a otro. Cuesta unos 8 MB por persona, y en los actos, además, el anillo de imágenes de la cámara (hasta 49 MB), que sin ella no lo usan.
- Prueba: `python3 v2/tools/doble/cara.py <cámara.mjpeg> <salida.jpg> [regex]` (cada preset sin y con). Hecho con la foto de dominio público de `skimage.data.astronaut()` movida. **Sin probar:** una cara que gire de verdad y el S23.

**Los Vigías** (`dlEsc` 15-17) tienen su nota, `vigia.md`; los diez personajes, `caras.md`. Con un personaje puesto, «Tu cara de verdad» no actúa: la pintura es suya.
