# Dentro: lo que pasa dentro de la cara (15 vídeos del usuario, 29-dic-2026)

Encargo: «me interesa lo que pasa dentro de la cabeza y las animaciones que hay de cuadrados y rectángulos y líneas que se generan, pero no las fijas del fondo, especialmente los códigos de barras… que sorprendan a una persona que lleva haciendo este tipo de trabajos más de 20 años». Vídeos 1000538432 a 456 (720×960, 24 fps, 6,75 s). Dijo 12; mandó 15.

Decidido: una capa «Dentro» (desplegable debajo de Contorno, con sus mandos) y los presets hechos con ella. Sin fondos fijos y sin códigos de barras. No se copian: se mide la regla y se hace en directo.

## Primera mirada (falta medir fotograma a fotograma)

**La gramática común:** la cara partida por su eje; cada mitad, un tratamiento distinto. A veces también frente / franja de los ojos / mandíbula. Una cosa no se toca casi nunca: **el ojo**. Blanco y negro duro en la piel y solo dos o tres acentos (magenta y cian; verde o amarillo de detector). Lo que cambia es el tratamiento, a cortes secos; la cara está quieta o la cámara se acerca despacio.

| Vídeo | Lo que pasa dentro |
|---|---|
| 432 | media cara en tiras que se deslizan a los lados; la otra en ajedrez fino; líneas de nivel que siguen el relieve; el ojo en bloques |
| 433 | media cara en trama de puntos dura; barras de color que cruzan solo la altura de los ojos; recuadro de detector que aparece y se va |
| 434 | la piel se estira hacia abajo (píxeles ordenados) desde el ojo; la otra mitad en bloques de color, luego ajedrez deformado por el relieve |
| 435 | trozos de otras caras (cejas, ojos) pegados en frente y mejillas; franja de los ojos sustituida por barras; bloques que caen de la barbilla |
| 436 | media cara en franjas horizontales estiradas que se salen de la silueta; en medio, la cara entera en líneas de moiré que siguen el volumen; cuello de puntos |
| 437 | líneas de nivel de color que rodean el ojo como un remolino; mandíbula en bloques magenta y cian |
| 439 | lágrimas: dos columnas de píxeles ordenados que bajan de los ojos; un instante, la cara entera en franjas |
| 441 | media cara en ajedrez que se curva con el relieve; franjas finas que barren; la boca en glitch de color |
| 448 | mitad en contraste duro con bloques grandes; franjas a la altura de ojos y boca que se deslizan; líneas de moiré en la frente |
| 449 | la cara de frente sobre sus dos perfiles; tramado fino con agujeros de línea en la frente y la mandíbula; cámara que se acerca |
| 451 | un óvalo dentro de la cabeza con media cara en franjas y media en líneas de relieve; de golpe se llena de color y vuelve |
| 452 | trama de puntos; mitad derecha en olas; mejilla rota en bloques de color que crecen; otra cara fantasma encima |
| 453 | frente en franjas ordenadas dentro de un óvalo; ojos en cian y magenta; hilos que bajan de los ojos; barbilla en bloques |
| 454 | media cabeza en ruido ordenado; ojos y boca tapados por rectángulos magenta y cian que saltan de lado; líneas de relieve |
| 456 | trama dura; media cara en franjas de color un instante; boca que se corre; recuadro en un ojo |

**Qué transmite:** una máquina intenta leer a una persona y falla a trozos. Lo humano resiste en el ojo.

**Lo que podemos hacer y ellos no:** sabemos en 3D qué punto de la piel es cada píxel (posición en reposo del modelo), así que las zonas (mitades, frente, ojos, mandíbula) y las tramas van pegadas a la cara cuando gira y gesticula, y es la música la que corta.

## Lo que se midió

- **Cortes:** pocos. La cara está 1-2 s en un estado, llegan 2-5 fotogramas de señal rota (a 24 fps, 80-200 ms) y cae en otro distinto. Un corte limpio, sin ruido, parece un pase de diapositivas; el ruido solo, un filtro.
- **Zonas:** eje de la cara, línea de las cejas y línea de la nariz. Las fronteras son rectas y duras. El ojo se respeta casi siempre.
- **Color:** blanco y negro duro en la piel, dos o tres acentos que viven en las franjas y en los recuadros.
- **Trama:** el tamaño del punto sale de la luz de la cara, y por eso se sigue leyendo una cara.

## Cómo está hecho

1. **El mapa** (`ATL`, `progA`): la cabeza se pinta primero desenrollada en una imagen de 1024 (ángulo × altura, en centímetros), con la luz de retrato, las cejas, los labios y, si hay cámara, la foto de tu piel. Es lo que permite arrastrar, estirar y pegar trozos de cara como si fueran píxeles de una foto, y que sigan pegados al volumen.
2. **`dentro_()`** (`dentro.js`): en cada píxel de la cabeza mira en qué zona cae y le aplica uno de los quince tratamientos (`trat`). Todo va en centímetros de piel: la trama no resbala al girar.
3. **La mezcla con el volumen:** luz lateral y filo claro (`FSD`). Sin ellos las tramas parecían papel pegado; es la lección de «El listón».
4. **Lo que se sale** (`VSW`/`FSW`, `alrededor()`): tiras que siguen la fila de la cara más allá de la silueta, perfiles, casco transparente, barras.
5. **El detector** (`detector.js`): recuadros con muelle que persiguen a los ojos con retraso. Los números son verdad: giro, compás, graves y agudos. Un rótulo no sale si va a pisar a otro.

**Con la música:** el golpe hincha los puntos y las líneas; el compás decide cuándo cambia de estado (`dlDenV`), con 2-5 fotogramas rotos por medio; el drop rompe todo a la vez.

**Recetas** (`RECETAS[1..15]`): una por vídeo, en el orden en que llegaron. «La música elige» (16) va pasando por todas. Receta nueva = una fila en `RECETAS`, otra en `HUDS`, su nombre en `dlDen` y su captura (`opts/dldens-…webp`).

Vale en Sola, con rodajas, con ecos y en las seis escenas de multitud; en los actos (`dlEsc` 8-14) no, porque traen su propia piel. Al quitarlo, el mapa se suelta en segundo y medio. Prueba en la app: `python3 v2/tools/doble/dentro.py [carpeta]`.

## Las dos de Jano (29-dic-2026)

Sus favoritos de los quince: **Lágrimas, Perfiles y Franjas** («Perfiles es increíble, crea otros 2 extra con el mismo sistema, pero distinto y sorprendente»). Qué tienen en común: media cara limpia y esculpida contra media rota, y un solo gesto grande que cambia la silueta o cae. Los motores están en `jano.js`.

- **Torno** (`dlDen` 17): la cabeza gira hasta fundirse, como en una foto de larga exposición, y a los dos lados queda siempre tu perfil. Es la forma de verdad: se mide el radio de la piel en cada ángulo y altura (`FS_RAD`, 256×192), se guarda lo más saliente de lo que ha pasado por cada sitio en el último instante (`FS_BAR`) y una malla nueva lo dibuja con luz y sombra propias (`FS_TOR`, sombra andando por el mapa de radios). En el compás frena en seco y vuelves tú. Las tramas no giran con la cabeza: si girasen, parpadearían.
- **Tríptico** (`dlDen` 18): la cara se parte por el eje y se abre como dos puertas; cada hoja queda de perfil, hueca y con los ojos calados, y dentro hay otra cara. Hasta cinco parejas abiertas. En el drop, tres seguidas; con la tensión se cierran.
- «Se sale de la cabeza» (`dlDenS`) es aquí cuánto salen los discos o cuánto se abren las hojas. Sin la cámara detrás, la cabeza se aleja lo justo para que quepan. En la multitud no actúan.

## Los gestos de la piel (30-dic-2026)

En vez de igualar los otros doce a sus tres favoritos (acabarían pareciéndose), se rehicieron los cuatro más flojos: Huella, Columnas, Óvalo y Mejilla rota. Regla de las cuatro: media cara limpia, un solo gesto grande con una causa física y que cambie la silueta. Motor: `gestos-piel.js` (clase `Gesto`); lo llama `doble.js` cuando `GESTO[D.rec]` existe y no hay multitud (en la multitud y en las demás cabezas queda solo la trama).

- **Huella** (1): hasta seis copias de la cabeza agrandadas desde dentro, de las que solo se dibujan las líneas de nivel. Van sumadas y después del fondo (si se dibujan antes, el fondo las borra: no escriben profundidad). El golpe empuja la siguiente capa.
- **Columnas** (3): tiras en instancias que cuelgan de lo más saliente que tienen encima (`tela()`), así no se meten bajo la barbilla. Crecen con muelle, el compás suelta unas cuantas y caen con gravedad; el drop las suelta todas. El dibujo va pegado a la punta: por eso se ve caer.
- **Óvalo** (11): la cara se desprende como una careta con tres ecos y en la cabeza hueca quedan los ojos enteros (`bola()`) y los dientes. Se cierra de golpe en el siguiente cambio; en el drop, da una vuelta entera. Con la cámara detrás y poco sitio a los lados se queda más cerca (`sitio`).
- **Mejilla rota** (12): la mejilla se reparte en casillas de 1,05 cm (algunas de 2×2) con un muelle por pieza. La casilla que se separa abre su agujero de verdad (`casillas()`, una textura de 32×32); cerrada, la piel está intacta. La cara de delante de cada cubo es la foto; los lados, color.
- La cabeza inventada se gira un poco hacia el lado roto (`gd` en `doble.js`): de frente, la mitad que se rompe es lo que hay que ver.
- Las partes de la malla: 0-1 piel, 2-5 ojo, 6 dientes, 7 encías, 8 lengua, 9 boca por dentro, 16 o más piezas de los personajes (y piel del Polígono): trátalas como piel (`pt > 15.5`).

## «Dentro» como capa de Cara 3D (30-dic-2026)

Lo pidió el usuario: las recetas de Dentro, en otro desplegable con miniaturas junto a «Quién es» y «Contorno», «así será una capa más de modificación de los otros presets». Los presets de Doble se quedan donde están.

- **Dónde:** `v2/capa-dentro.js` (`CapaDentro`, hija de `Doble` sin hilo ni cámara). La llama `render.js` después de la cabeza y antes de Contorno. Mandos: los mismos `dlDen…` (`DN_PARAMS` en `presets.js`) y uno nuevo, `dlDenT` «Color del preset». No vale en Coche en llamas (es un vídeo).
- **La idea:** la persona es el preset. Su imagen acabada se desenrolla sobre la cabeza (mapa: rgb = lo que pinta el preset, a = la luz de tu cara). Donde la receta deja la cara limpia (tratamiento 1) se copia la imagen del preset píxel a píxel; las tramas usan la luz de tu cara y cogen el color del preset; caretas, hojas, cubos y perfiles
  llevan pegada su piel. El cráneo y el cuello se dejan siempre como están. Por eso vale para cualquiera sin tocar ninguno.
- **En los sombreadores de Dentro:** `capa` (x encima de otro preset, y color, z la cabeza está en su sitio, w solo una mitad), `lu_()` (la luz), `tinte()` (el color) y `crudo` (este punto está limpio). En Doble `capa` vale 0 y no cambia nada. Una receta nueva tiene que leer la luz con `lA`/`lu_` y teñir con `tinte()`.
- **La postura:** `head3d.js` y `facefx.js` dejan en `head.mt` las matrices con las que han dibujado la cabeza (y `mt.off` si la han partido en dos); la capa las pasa a metros. Un preset nuevo que dibuje la cabeza de otra manera tiene que dejarlas también.
- **Lo que no enseña el preset** (el otro lado de la cabeza) sale de su simétrico y, si tampoco, del color de alrededor (`JUNTA`).
- **Coste:** el mapa se rehace 30 veces por segundo y se reparte entre dos fotogramas; dos muestras por píxel y profundidad de 16 bits. Unos 26 MB más de gráfica a 720p. Aquí, el dibujo cuesta entre el doble y el triple que el preset solo. **Sin medir en el S23.**
- **Prueba:** `python3 v2/tools/cara3d/dentro.py [carpeta]` (las 18 sobre el oro y una distinta sobre cada preset; también en GitHub).

