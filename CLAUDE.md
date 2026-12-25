# Cómo trabajamos

**Confrontar siempre (lo pidió el usuario, 25-dic-2026):** si en una idea suya hay algo que no está viendo, se le dice antes de hacerlo, en una o dos líneas y con criterio profesional y creativo. Sobre todo si manda quitar algo: primero, para qué sirve.

El usuario pidió integrar diez métodos (23-dic-2026). Se aplican solos: no hace falta que los nombre, no se le cuentan paso a paso y no añaden preguntas. En encargos pequeños (un fallo, un ajuste) se va directo.

**Antes de una pieza grande (app, familia o motor nuevos):**
1. *Problema de verdad:* qué quiere conseguir y dónde lo va a usar (fiesta, proyector, móvil, instalación). Las dudas se resuelven con el código, sus vídeos y lo que ya dijo. Solo se pregunta lo que saldría caro adivinar mal, todo junto y como mucho tres preguntas.
2. *Del resultado hacia atrás:* cómo tiene que verse y funcionar al final, y de ahí las piezas, las herramientas y las entregas. Primero la parte que más puede fallar.
3. *Crítica:* las debilidades reales del plan, lo que se da por supuesto y lo que podría hacerlo fracasar. Lo grave se arregla en el plan o se le dice claro, aunque la idea sea suya. Sin rellenar para llegar a un número.
4. *Nivel profesional:* qué hacen distinto los mejores de ese campo y en qué cae un principiante. Para lo visual, `ARTE.md`.

**Durante:**
5. *Decisiones:* entre dos caminos, comparar prioridades, riesgo, lo que se deja de hacer y las consecuencias a largo plazo. Decide Claude y lo cuenta en una línea; solo se consulta si no tiene vuelta atrás o es cuestión de gusto suyo.
6. *Sistemas:* lo que se repite dos veces se convierte en guion, prueba o regla escrita aquí.

**Cuando manda material (vídeos, documentos, webs):**
7. *Extraer, no resumir:* ideas valiosas, supuestos ocultos, lo que va contra la intuición y qué se aplica ya. Lo medido va a `v2/notas/`.

**Al entregar:**
8. *Estrategia:* qué se ha probado de verdad y qué no, qué conviene dejar de hacer y los siguientes pasos de más efecto, tres como mucho.

**Solo si lo pide:** *oportunidades* (huecos con pruebas de que existen, quién pagaría y cómo aprovecharlos) y *aprender algo* (práctica, recordar sin mirar, repaso espaciado y un proyecto real).

# Visuales de fiesta · dos versiones

- **Visuales 2** = carpeta `v2/`. **Es la app: todos los cambios nuevos van aquí.** Se publica en la raíz de la web
  (https://rafaelrr1981.github.io/visuales-fiesta/, que es la que abre la app Android) y también en `/v2/`.
- **Visuales 1** = los archivos de la raíz del repositorio. Solo es una **copia de seguridad**, congelada desde el 9 de
  diciembre de 2026 (commit `b03c37e`), publicada en https://rafaelrr1981.github.io/visuales-fiesta/v1/. No cambies los
  archivos de la raíz salvo que el usuario lo pida expresamente para Visuales 1.
- Visuales 2 tiene su propio nombre, icono, service worker (`visuales2-app-vN`) y almacenamiento (`vf2.*`, `visuales2-kv`,
  `leafar2-proyectos`, `leafar2-mundos`); la primera vez copia los datos de Visuales 1 (ver `v2/v2data.js`).
- `third_party/`, `model.json` y `weights.js` se comparten: el despliegue los copia a la raíz, a `/v1/` y a `/v2/`. En local, `v2/`
  usa enlaces simbólicos a ellos (ignorados por git).
- Archivos nuevos de Visuales 2: añádelos a `v2/sw.js` (FILES); el despliegue copia la carpeta `v2/` entera.
- Límites de GitHub: la web entera no puede pasar de 1 GB (445 MB el 23-dic-2026; el despliegue escribe cuánto ocupa y avisa desde 700 MB. Si aprieta, `_site/v2` y `_site/v1` repiten bibliotecas y modelos de la raíz), ningún archivo de 100 MB y el historial, mejor por debajo de 10 GB. No subas datos que un guion pueda volver a crear.
- Antes de trabajar y antes de subir: `git fetch` y avanzar en rápido (hay más de una sesión subiendo a este repositorio).
- Partículas 3D (`v2/p3d.js`) es un paquete generado: el código está en `v2/src/p3d.src.js` y se empaqueta con three.js
  (0.187, WebGPU) con `cd v2 && sh tools/build-p3d.sh`. No edites `p3d.js` a mano.
- Partículas 3D tiene motor seleccionable (`P3_ENGINES` en `v2/render.js`, mando «Motor 3D»): three.js (`p3d.js`), Babylon.js
  (`v2/p3db.js`, desde `v2/src/p3db.src.js`, `sh tools/build-p3db.sh`), PlayCanvas (`v2/p3dp.js`, desde `v2/src/p3dp.src.js`,
  `sh tools/build-p3dp.sh`), WebGPU directo (`v2/p3dw.js`, desde `v2/src/p3dw.src.js`, `sh tools/build-p3dw.sh`) y OGL, en WebGL2
  (`v2/p3do.js`, desde `v2/src/p3do.src.js`, `sh tools/build-p3do.sh`; su simulación es una traducción a GLSL de la de WGSL).
  Babylon, PlayCanvas y WebGPU directo comparten la simulación WGSL de `v2/src/p3wgsl.js`. Son paquetes generados: no los edites a
  mano. Otro motor = un módulo con la misma interfaz (create, frame, probe, dispose), una línea en `P3_ENGINES`, el archivo en `LAZY`
  de `v2/sw.js` y su grupo de mandos propios en `P3D_PARAMS` (`v2/presets.js`, con `eng: '<id>'`: solo se ve con ese motor).
- Partículas3 (`v2/part3.js`) es un motor propio en WebGL2, sin librerías ni paquete generado: diez sistemas (`Q3_SYS`), cada uno con su
  GLSL (`SYSn` dibuja, `SIMn` simula con transform feedback). Un sistema nuevo = su GLSL, su paleta en `Q3_SYSPAL`, sus uniformes en
  `sysUni` y, en `Q3_PARAMS` (`v2/presets.js`), `sys: [n]` en los mandos que solo actúan en él. No uses `pow` con base negativa en GLSL:
  en la GPU del móvil da NaN aunque aquí se vea bien.
- Capas con los dedos (bloque `LT` de `v2/app.js`): mantener 3 s elige la capa. Mientras está elegida se dibuja su último fotograma (`LT.hielo`, `Renderer.congela`) y las demás siguen vivas; dos dedos = sitio, tamaño y giro
  a la vez; un dedo a los lados = opacidad, o lo que diga `LT.tool` (`#lbar`); la × blanca la elimina. Modo de fusión 14 = «Sin fondo negro»: es el de las capas nuevas que se dibujan solas (entrada `nada`) y el que pone
  `autoBlend` cuando la imagen es casi toda negra. Una capa encogida necesita mipmaps (`composite` los hace): sin ellos sale negra.
- Mandos visibles (`v2/activos.js`): el panel, el menú de deslizar y el selector de audio solo enseñan los parámetros que actúan en el
  preset, el modo y los valores puestos. Un mando nuevo que dependa de otro o de un modo necesita su regla ahí (`PADRE`, `REGLA`…) y, si
  es un botón o un texto, en `OPC` de `v2/app.js`. Pixel FX y su galería solo salen en Mundos y en Lugares (`pfxHere`).
- Cara · Coche en llamas (`v2/coche.js`): el vídeo no va en el repositorio; lo elige el usuario y se guarda en IndexedDB (`leafar2-coche`).
- **Criterio artístico: lee `ARTE.md` antes de crear o cambiar un preset** (lo pidió el usuario para toda la app).
- **Luces viajeras** (`v2/luces.js`): la receta de Techotree para cualquier efecto. La estructura se queda casi quieta y lo que se mueve es la luz.
  `viaja()` (GLSL) y `cuentas()`/`Luces` (JS) reparten cuentas por un camino, cada una con su velocidad, tamaño y brillo; `Pulso` es la fase que
  los graves empujan (ataque rápido, caída lenta) y la onda del bombo; `barre()` es el frente de luz del posprocesado (mando «Luz que barre»).
  Cada motor tiene sus mandos `xxLuz` y `xxLuzV`. Los ajustes comunes a todos los presets (cuánto mueve la música la forma, `BARRE` por vista,
  fallos de señal de la mesa) están en el bloque «LA RECETA», al final de `FACTORY` en `v2/presets.js`. Versión anterior a esto: `df37fbd`.
- Techotree (`v2/techotree.js`, vista `techo`, familia Filamentos, mandos `TT_PARAMS`): curvas y cuentas de luz medidas de un vídeo. Los datos
  (`v2/techotree.bin`) los generan los guiones de `v2/tools/techotree/` en este orden: trk, fib, beads, strokes, export, synth, bin.
- **Flujo líquido y Mosh en 3D** (`v2/mosh.js`, `MOSH_PARAMS`: `lq*` y `mh*`): no son presets, son filtros para cualquiera. `Renderer.draw` los
  aplica a la imagen ya dibujada (`outT`) y deja el resultado en `viewT`, que es lo que usan capas y posprocesado; un motor nuevo los tiene gratis
  si dibuja en `outT`. Panel `p-mosh` (dos botones arriba de Efecto y «Fijo», que los mantiene al cambiar de preset: `moshSigue`). El flujo óptico
  es piramidal (4 escalas) y mejor que el de `sim.js`. La imagen nueva entra entera (frentes y pinceladas), nunca con transparencia: si no, barro.
- **Dope!** = el director automático; en la interfaz se llama siempre así, «Dope!» (`v2/director.js` + bloque «director» de `v2/app.js`): `Oido` reconoce tempo y parte de la canción (calma, subida,
  hueco, estallido, pleno); `Director` lo convierte en luz, cantidad (`DIR_DENS`), velocidad (reloj `dir.reloj`, por eso los efectos
  deben usar el `t` que reciben y no `performance.now()`), cámara y cambios de preset. Antes de tocar las reglas, pasa
  `node v2/tools/director/evalua.mjs <carpeta>` (canciones anotadas, las crea `gen.py`). `v2/energia.js` sale de medir los presets
  (`tools/director/energia.py`). Efectos que funcionan sin cámara: solo la lista `SOLOS` de `v2/render.js`.
- **Navegación de Visuales 2 (22-dic-2026):** arriba a la izquierda, `#pidx` abre siempre el índice (`renderDrop`): **una sola miniatura por familia** (`famUI`; la del último subtipo usado o la de `FAM_CARA`), más
  Favoritos y Recientes. El nombre del preset (`#pbtn`) abre los subtipos de su familia (`renderSub`, apartados en `SUBSEC`). Las dos ventanas ocupan toda la pantalla, sin título, solo con la ×; los subtipos, de seis en
  seis. Mantener = capa nueva encima. El mando a distancia tiene el mismo índice. `all()` es una lista compartida: no la modifiques, usa `clone()`. Familia nueva = su preset en `FAM_CARA`.
  El icono de capas abre `#lpanel` por la derecha (`renderLPanel`), que sustituye a la hoja. La hoja (`#sheet`) tiene, además de Gente, DMX y Mapping, tres pestañas: IN
  (`src`), Preset (`pre`, el panel de la familia y, al final, el audio por bandas y la cámara, `p-music`) y Ajustes (`aj`); su ☰ lleva Proyectos, Audio, Salida (proyector) y App.
  La pestaña IN ofrece todas las entradas (`srcOpts`); la ventana de las cámaras de amigos (`#rcwin`) solo sale al elegir esa entrada. **Sin textos de ayuda en los paneles (lo pidió el usuario):** escribe las
  explicaciones como `<p class="note">` sin id, junto a lo que explican; se esconden solas (clase `ay`) y el botón «?» de la hoja las junta (`ayuda()`). Los rótulos cortos y los avisos de estado (con id) sí se ven.
- **Código sin uso (24-dic-2026):** la lista de presets vive solo en el índice y los subtipos (`renderDrop`, `renderSub`); los paneles de la hoja ya no llevan fichas ni hay pantallas deslizantes. Panel de cada familia = `FXTAB` (`app.js`): familia nueva,
  su línea ahí. Los presets propios se guardan en ☰ → Proyectos → «Tus presets». Al quitar una función entera, pasa `v2/tools/limpia/` (lee su `LEEME.md`). El despliegue no publica `tools/`, `src/` ni `notas/`.
- **Capas anidadas:** una capa de efecto con entrada `layer` procesa otra capa (`input.src` = su id) o todo lo de debajo (`'below'`); la
  procesada va justo debajo (`blockOf`, `setLayerSrc`) y se dibuja aunque esté oculta; `Renderer.uploadTex` mete su imagen como si fuera la
  cámara. Filtros de cada capa en orden (`fxOrd`: `lq`, `mh`, `img`; `mosh.js` separa `prep` y `stage`).
- **Máscaras (una por capa):** `type` = `people` (`personas.js`, MediaPipe selfie_multiclass por partes; de reserva, la silueta del detector de
  cuerpos), `free` (trazos que se cierran al soltar; `follow` = se mueve con la capa) o `nodes`. Se editan sobre los visuales (`#mkedit`).
- Partículas 3D: las variantes de un atractor (`grupo`, `variante`, `oculto` en `presets.js`) salen como un preset con su fila «Variante».
- **Cabeza 3D** (`v2/cabeza.js` motor, `v2/cabeza-ui.js` cámara, archivos y «que me imite»; el dibujo sigue en `head3d.js`/`facefx.js`): modelo GNM Head de Google (Apache 2.0) empaquetado en
  `v2/lib/head/gnm.bin.gz` por `v2/tools/cabeza/construye.py`. `ajusta()` busca identidad, expresión y postura con los 468 puntos de MediaPipe de una o varias vistas; `retoca()` lo que falta (≤ 4 mm);
  `hornea()` pinta la textura 2048 en su propio contexto WebGL y quita la luz de la foto; `melena()` son hebras de verdad (guías + mechones, `PEINADOS`); `Vida` mueve parpadeo, mirada, boca, cejas,
  cuello y pelo. `CAB` es la única cabeza puesta en toda la app: cada `Head3D` la sube al cambiar `CAB.ver`. Atributo 6 = material, sombra propia y pesos de cabeza y cuello; el giro del cuello y el
  aire del pelo van en `PIEL_VS`, que también usa `facefx.js`. Es el único generador de cabezas: el de dos fotos (casco visual) y el de la nube (TRELLIS) se quitaron el 24-dic-2026 porque el usuario prefiere este; la carga de .glb en Cara 3D, también (Vector 3D conserva la suya, `v2/glb.js`). Las cabezas antiguas, sus .glb y las fotos de frente y de perfil de aquel generador se borran solas del teléfono al abrir (lo pidió el usuario). **La forma sale solo de la vista principal**; las de lado dan postura, gesto y textura: cada zona de la piel sale de la vista que mejor la ve, el centro de la cara de la principal y las de lado igualadas de color con ella (no la vuelvas a promediar: emborrona y deja costuras). **Con foto, la cara es la foto** (lo pidió el usuario): los ojos salen de ella y por defecto son planos, sin pestañas, parpadeo ni brillos («👁 Ojos 3D», `CAB.ojos3d`, los vuelve a mover); la cabeza guarda el gesto de la foto y la luz casi no se toca (`quita` 0,2); las antiguas se rehacen solas (`vp`). Ver `v2/notas/cabeza.md` (medido con `v2/tools/cabeza/orbita/`: con ellas dando forma, el error subía de 6 a 10 mm; ver `v2/notas/cabeza.md`). Sin foto sale una persona inventada (`Cabeza.inventa(semilla)`, dibujada en 2D por `retrato()` y horneada igual). La galería son
  «fichas» en IndexedDB (`hdLib`, `hdAct`): con fotos (`pack`) o inventadas (`inv`). En los proyectos van en `st.head`.
- **MediaPipe antiguo y nuevo chocan** por la variable global `Module`: crea siempre los detectores de tasks-vision dentro de `tarea()` (`v2/mptareas.js`).
- **Long Movie de Cara 3D** (botón arriba del panel de todos los presets de la cabeza, y en Fuente cuando la cabeza es la entrada de otro
  efecto): secuencia de planos con cortes secos, `HD_SHOTS` en `v2/head3d.js` (los 4 primeros medidos de un vídeo de referencia, 8 en total),
  `Head3D.plano()`; la usan `matrices()` y la cámara de `FaceFX`. Mandos `hdLM` (encendido), `hdLMN` (planos, 1-8) y `hdLMT` (duración total, s).
- **Rayos X** (`v2/rayosx.js`, vista `rx`, familia «Rayos X» que en la interfaz va dentro de Cara 3D, mandos `RX_PARAMS`): lente de escáner con
  cráneo de cristal que sigue la cara (pose por ejes de puntos rígidos de MediaPipe FaceLandmarker, mandíbula con `jawOpen`) y se estira con la
  pinza (HandLandmarker). El cráneo (`v2/craneo.js` + `v2/craneo.bin`) es la malla «skull» de Babylon.js Assets, CC BY 4.0
  (`third_party/babylon-skull-CC-BY-4.0.txt`), encajada en la cara canónica con `v2/tools/rayosx/convierte.py` (escala 0.315,0.358,0.34 y
  desplazamiento 0,2.0,-3.0). HUD (trazos y textos) dibujado en GL, sin subir lienzos grandes.
- **Dedos sobre la imagen (22-dic-2026, lo pidió el usuario; no lo cambies sin preguntar):** un toque abre el **menú de deslizar** (como Snapseed) en todos los presets y **flota donde está el dedo**: ↕ elige en la
  lista; al levantar, la lista se va y queda solo la línea del ajuste; ↔ lo cambia y, al levantar, desaparece todo. Solo se abre con un toque. Con el menú cerrado, un dedo ↕ = cantidad y ↔ = velocidad. Está en `v2/deslizar.js` (clase `Deslizar`) y lo usan igual la app y el mando del otro teléfono. Mantener 1-2 s y mover gira el elemento 3D (`CAMARA` y `PHYS_CAM` en `v2/gestures.js`);
  mantener 3 s abre el menú de la capa; dos toques esconden o traen los botones. Tienen que responder al momento: `Gestures` mide con la hora del toque (`timeStamp`), no con el reloj, y al poner el primer dedo olvida los que se
  quedaron sin soltar. Con 2 y 3 dedos sigue el reparto de `gestureSpec`: 2 dedos ↕ y ↔ = los dos mandos que más cambian el aspecto (`v2/impacto.js`, medido con `tools/gestos/impacto.py` y `genera.py`), 3 dedos ↕ = negro,
  girar 2 dedos = tono. Esos mismos y la cantidad (`COUNT`) y la velocidad (`SPEED`) son los primeros de la lista (`snapTop`). Familia nueva = sus entradas en `COUNT`, `SPEED`, `ASPECTO` y, si es 3D, `CAMARA`.
- **Panel (25-dic-2026, lo pidió el usuario):** las seis pestañas van en **una sola línea**, IN y DMX del ancho de su texto. **Plegar y cerrar son dos cosas:** la flecha del borde (`#asa`, en Mapping y DMX) aparta el panel y se sigue editando a pantalla completa; la × lo cierra todo y queda el modo visualización (`pliega`, `editaSec`). No quites la flecha: la mandó borrar creyendo que hacía lo mismo que la × y la recuperó el mismo día. **Al elegir un preset** (galería, subtipos, capa nueva o zona del Mapping) la hoja pasa sola a la pestaña Preset (`aPreset`); solo cambia de pestaña, nunca abre ni cierra el panel (`v2/tools/pestana.py`).
- **Memoria del móvil (lo pidió el usuario, 25-dic-2026):** en cada entrega con presets nuevos o cambiados se le dice cuáles llenan la memoria del móvil, y también de los antiguos: en plena fiesta frenan los visuales.
- **Rendimiento (25-dic-2026, el usuario notó unos 20 fotogramas menos):** nada de `readPixels` directo en el bucle de dibujo; motor nuevo que se baste solo = una línea en `SUELTOS` (`v2/memoria.js`, borra su memoria a los 40 s sin usarse); `self.__justo` = el aparato no llega. Antes de publicar algo que se dibuja en cada fotograma, compáralo con `v2/tools/rendimiento/` (lee su `LEEME.md`).
- **Ningún vídeo suena nunca (lo pidió el usuario):** `v2/mudo.js` va el primero en cada página y silencia todo `<video>`/`<audio>` y el altavoz de Web Audio. No añadas sonido de vídeos ni opciones para ponerlo; la música entra por el micrófono. Prueba: `v2/tools/mudo.py`.
- **DMX** (pestaña `dmx` de la hoja; lee `v2/notas/dmx.md`): los focos del usuario desde la app. `v2/dmx.js` (motor, sin pantalla), `dmx-lee.js` (recuadros sobre la imagen, leídos en la gráfica **en luz lineal**), `dmx-salida.js` (placa RF-Nano
  por Web Serial o WebUSB, tira por WLED, grabador), `dmx-placa.js` (generado por `v2/tools/dmx/hazlo.sh` desde `placa.c`), `dmx-ui.js` (`montaDMX`). `dmx.paso()` va al final de `frame()`, con la imagen acabada en el lienzo. El parpadeo rápido
  lo hace la placa. Los recuadros están vivos sobre los visuales mientras se está en la pestaña y desaparecen al salir; los focos van en casillas de tres por fila con «＋» y se quitan manteniendo pulsado (lo pidió así el usuario). **Sin límite de destellos: lo pidió el usuario, no lo pongas.** Se guarda en `vf2.dmx` y, en los proyectos, en `st.dmx`. El mando a distancia tiene Máster y Apagón.
- **Mapping** (pestaña `map`, la siguiente a DMX; lo pidió el usuario, 25-dic-2026; lee `v2/notas/mapping.md`): `mapa.js` (motor: `Mapa.pinta()` es **lo último que se dibuja**, reparte la imagen acabada en zonas), `mapa-ui.js` (`montaMapa`: pestaña y
  edición), `escaner.js` + `escaner-worker.js` (rayas, en directo o de un vídeo de otro móvil), `objetos.js` + `objetos-worker.js` (IA: MobileSAM), `contornos.js` (mancha → trazado), `registra.js` (el proyector se ha movido). Cuatro vías: Escanear, Foto con
  4 esquinas, Dibujar y Cuadro. **Tiene que funcionar igual en móvil y en portátil, y con foto o vídeo de otro teléfono (lo dijo el usuario).** **Gestos (los diseñó él, no los cambies sin preguntar):** tocar una zona la elige; mantenerla más de 1 s empieza a sumar otras (en rojo; tocar otra vez quita) y tocar el fondo las une en una sola máscara (piezas con el mismo `g`); mantener una esquina la deforma. No hay lista de zonas en el panel. Con una zona elegida, Preset y Ajustes son los suyos (`alPanel`, chapa `#mapzona`). El borde (`bor`, `luz`) es de cada zona, apagado de serie. Con mapping, el lienzo va a la
  resolución del proyector (`CW`×`CH`) y la escena puede ir más pequeña (`W`×`H`, abajo a la izquierda: usa `escena2D`, no `canvas.width`, para leerla antes de repartirla). El preset propio de una zona (hasta 8, como mucho tres dibujos por fotograma) es una capa `fx` escondida con `mcP: 'mapa'` y `zn`; su
  entrada `escena` = lo mismo que la capa principal (`mapaFrame`). Se guarda en `vf2.mapa` y `st.mapa`; la pared, en `kv` `mapPared`. En el mando, orden `mp`. La IA no va en git: la pone el despliegue en `v2/lib/mapa` (una sola copia para toda la web).
  En el ordenador, ⛶ con segunda pantalla abre `salida.html?ventana` en el proyector (`Projector.ventana`). Elegir un preset para otra cosa que no sea la capa: `dropPara`.
- **Pestaña «Gente»** (`v2/gente-tab.js`, `#gtab` dentro de `#p-md`; lo diseñó el usuario, 25-dic-2026: antes se llamaba Motion Detect): «Quién sale» (cámara, bailarines, Cuerpo 3D, Pálpito: estas dos ya **no** salen en Fuente, donde solo hay un
  «Gente bailando» que lleva aquí), «El efecto en la gente» (casillas «Solo en la gente», «Invertir», «Un color por persona»; «Lo demás» negro o la imagen), las opciones de la fuente elegida y cinco grupos de presets (`GRUPOS_G`). La máscara la calcula
  `Personas(true)` en el hilo de `marioneta-worker.js`. `lienzo.js` copia una textura a un lienzo pequeño para las redes. **Un color por persona** (`L.pp`, `tinteFrame` en `app.js`): `quien.js` reparte número y color (`Quien.asigna`: reparto global, velocidad
  y ropa) y `campo()` pinta de quién es cada zona; `FS_BLEND` conserva el brillo del efecto y cambia el color. Con los bailarines no se usa el detector: `Gente.cuerpos()` da su sitio exacto. En el mando a distancia, orden `gt`.
- **Motion Detect** (secciones «Mover con el cuerpo» y «Detector» de la pestaña Gente, `md`, y familia propia): `v2/motion.js` (clase `Motion`: cuerpo, manos, silueta, señales 0-1 `SENALES`, gestos `GESTOS`),
  `v2/motion-ui.js` (rutas señal → mando por preset, `mdRutas`; acciones de cada gesto), `v2/motion-worker.js` (motores en segundo plano) y `v2/motionfx.js` (presets
  Aura y Esfera, mandos `au*` y `es*`). Tres motores, todos de uso comercial libre: MediaPipe (de serie), RTMO (OpenMMLab, ONNX Runtime Web; sus pesos los baja el
  navegador de Hugging Face la primera vez y quedan en la caché `visuales2-modelos`) y MoveNet MultiPose (TensorFlow.js). El despliegue pone `v2/lib/pose/` desde npm
  (ignorado por git). No uses YOLO-Pose de Ultralytics: es AGPL. Si un motor falla, sigue MediaPipe.
  **El detector va en otro hilo** (`mp-hilo.js` + `marioneta-worker.js`, compartido con Cuerpo 3D, Esqueletos, Manos y Rayos X; a los 90 s sin usarse se suelta solo): no vuelvas a ejecutar redes en el hilo del dibujo, bloquean la app (lee `v2/notas/motion.md`). Un efecto que falla ya no congela la app:
  `Renderer.drawScene` lo recoge y avisa; dibuja siempre dentro de `escena()`. `SIN_HONDO` = presets que no necesitan la red de profundidad.
- **Foto 3D** (`v2/foto3d.js`, vista `foto`, mandos `FO_PARAMS`, prefijo `fo`): fotos o cámara en puntos con su profundidad. `prepara()` deja tres texturas por foto (color;
  profundidad afinada + huecos; fondo rellenado) y un solo programa dibuja los puntos (`gl.POINTS`), que al abrirse (`foLleno`) vuelven a ser la foto entera. Modos: muro,
  dentro, esfera, alrededor y viaje. Las fotos del usuario están en IndexedDB `visuales2-fotos` (nunca en el repositorio); sin fotos salen escenas dibujadas por código
  (`v2/fotodemo.js`, trazado de distancias con profundidad exacta). La profundidad la da `dioDepth` (Depth Anything V2 Small si se puede bajar; si no, la red rápida).
- **Apariciones** (`v2/apariciones.js`, vista `apar`, mandos `AP_PARAMS`, prefijo `ap`): nube de puntos de la persona con la luz mandada por el golpe. Lee antes
  `v2/notas/apariciones.md` (qué se midió en los cinco vídeos). Sujeto: silueta de Motion Detect (`P.motion.mask`) + profundidad de la cámara; sin cámara, una figura
  trazada por distancias (`FS_FIG`). Escena en RGBA16F (r = luz, g = luz × cercanía, b = cobertura normalizada) y el color, los cercos y el grano salen en `FS_FIN`.
- **LEA-FAR Vídeo** (carpeta `video/`, https://rafaelrr1981.github.io/visuales-fiesta/video/) es **otra app**, con su propio service worker (`leafar-video-vN` en `video/sw.js`:
  súbelo en cada cambio) y almacenamiento `lfv.*`. Todo se hace en el móvil con WebCodecs a través de Mediabunny (`video/lib/`, MPL-2.0). `medios.js` (abrir, codificar, guardar en
  OPFS), `bucle.js` (vídeo + copia al revés, 2N−2 fotogramas), `analiza.js` (mira cada clip: luz, nitidez, temblor, acción, sonido, personas), `director.js` (`CARACTERES` y `monta()`: qué
  planos, cuánto duran y cómo se pasa de uno a otro), `musica.js` (compone la música y saca el compás de la canción del usuario), `render.js` (dibuja, mezcla y codifica), `cerebro.js`
  (opcional: modelo de visión abierto por Hugging Face con la clave del usuario, solo fotogramas pequeños). `alarga.js` + `rife-worker.js` (botón «Alargar»): RIFE 4.25 (MIT,
  elegido por el usuario) en `video/lib/rife/rife425.onnx`, creado con `video/tools/rife/exporta.py`. RIFE solo calcula en pequeño (512 o 768 px) a dónde se mueve cada píxel; `Mueve` mueve los
  originales a tamaño completo. Usa ONNX Runtime Web de `../v2/lib/pose/`. **La gráfica de un móvil falla y no se puede evitar** (sin memoria, o Android la quita; la librería solo dice «reading 'destroy'»): `Rife` baja por la `ESCALA` (768 →) 512 → 384 con WebGPU → 384 con el procesador (0,25 s por fotograma), siempre con un Worker nuevo, porque tras un fallo la librería queda a medias; si también cae WebGL o el codificador, `alarga()` empieza el archivo de nuevo. Memoria: 1,5 KB por píxel de trabajo; más tamaño casi no mejora la imagen (medido). «Copiar informe» en el aviso de error lleva la causa de verdad (`traza`). Pruebas: `video/tools/pruebas/` (`averias.py`, `mata.py`, `calidad.py`, `pantalla.py`). Ojo: ONNX Runtime Web 1.31 con WebGPU calcula
  mal las convoluciones cuya entrada tiene más de 4 canales y no es múltiplo de 4 (por eso la primera lleva un canal vacío). Los cortes de plano se detectan por correlación y no se interpolan. Al subir un `VideoFrame` a WebGL, la última fila puede salir verde: `alarga.js` y `render.js` no la leen nunca.
- **LEA-FAR Vídeo para Android** (`android/video/`, paquete `com.leafar.video`, APK `LeaFar-Video.apk` en la publicación «android»): la web publicada dentro de una app, para que siga trabajando minimizada, con la pantalla apagada o quitada de recientes
  (una web no puede). `Casa` guarda la WebView fuera de la pantalla y, mientras trabaja, le dice a la página que está a la vista (si no, Android frena los relojes); `Servicio` es la notificación con el avance y «Cancelar». Puente `LeaFarVideo` = `APP` en `video/medios.js`:
  todo trabajo largo tiene que pasar por `despierta()`, que enciende y apaga el servicio, y ceder el turno con `espera(0)`, nunca con `requestAnimationFrame`. Al acabar minimizada se guarda sola en Películas/LEA-FAR. Los cambios de `video/` llegan solos; solo hace falta APK nuevo si cambia
  `android/video/`. Pruebas: `video/tools/pruebas/puente.py` (puente de mentira) y `video-prueba.yml` (Android virtual; lánzala a mano si cambias cómo trabaja `video/`, después de publicar).
- **LEA-FAR Materia tiene su propio chat** (lo pidió el usuario, 23-dic-2026): lee `materia/ESTADO.md` antes de trabajar en ella (qué quiere, qué está probado, qué falta) y ponlo al día en cada entrega. Pruebas: `materia/tools/pruebas/`.
- **LEA-FAR Materia** (carpeta `materia/`, https://rafaelrr1981.github.io/visuales-fiesta/materia/) es **otra app** (lo eligió el usuario: «aparte con puente»): escenas en 3D hechas de granos. Service worker propio
  (`leafar-materia-vN` en `materia/sw.js` y `VER` en `materia/datos.js`: súbelos a la vez en cada cambio; las escenas van en la caché `leafar-materia-esc-1`), almacenamiento `leafar-materia`. Se entra por el segundo botón de la portada de Visuales 2 (`#s-mat`), por
  ☰ → App y por la tarjeta de LEA-FAR Vídeo. `motor.js` (WebGL2, sin librerías): casa de cada grano en texturas, estado en dos (posición+suelta, velocidad+brillo), `FS_SIM` lo calcula; `VS_G` dibuja puntos opacos; los
  trazos se calculan tramo a tramo (`FS_CAM`, 15 pasadas en texturas de capas) y `FS_FIN` acaba. Una materia es una fila de números en `MATERIAS` (se mezclan al cambiar). `app.js`: escenas (`ESCENAS`), colores, música, Dope!
  (`dirige`), gestos y «Medir». `ritmo.js`: gobernador (`Ritmo`, `ESCALERA`: baja antes la resolución que los granos, cuenta los fotogramas que llegan tarde y recuerda el peldaño en `E.niv`) y la medición (`mideAparato`). Usa `audio.js`, `director.js` y `deslizar.js` de `../v2/`: si los cambias, prueba también Materia. Salida siempre en 1080p como mucho (no quiere 4K).
  Escenas `.mat` = `LFM1` + cabecera JSON + posición, color, normal y, si `tam`, tamaño de cada grano; las crean `materia/tools/` (esc.c dibuja y captura, empaca*.py funde). `?prueba` deja `window.MT` para probar sin gráfica.
  Estilo: Archivo con anchura variable; tonos Sal, Tinta, Hondo, Cota y Agua (ver `:root`). Las seis entregas del plan están hechas (23-dic-2026). `datos.js` (escenas, colores) y `ojo.js` (la cámara, `mira()`) los comparten la app y el puente.
  **Escenas del usuario** (foto, vídeo, cámara): `captura.js` pasa color y profundidad a casas de grano en la gráfica (`Levanta`: afina, busca saltos, rellena el fondo tapado, reparte), `Hondura` lleva la red buena
  (`../v2/detail.js`, se baja en el móvil) y la rápida de reserva (`../v2/depth.js`), `hondoVideo` prepara un vídeo entero (fotogramas con su instante real, de `cuadros.js`; guarda también cada imagen en gris) y `Baul` guarda en IndexedDB `leafar-materia`. `encaje.js` (`Encaje`) busca en la gráfica cuánto se ha movido cada trozo entre la imagen medida y la que se ve y lleva allí la profundidad: no mezcles nunca dos profundidades sin moverlas. `viva.js` (`Viva`) lleva la que está puesta: `tick()`
  renueva las casas en cada fotograma. En `motor.js`, una escena `vivo` usa el programa `simv` (color guardado en `K` al soltarse el grano). Las miniaturas de cada materia se capturan solas (`retrata`).
  **Paseo** (un vídeo grabado andando → el sitio en 3D, todo en el aparato): `paseo.js` saca los fotogramas y habla con `paseo-worker.js`. `nucleo/paseo.c` → `paseo.wasm` (`sh materia/nucleo/hazlo.sh`, clang) sigue puntos, encuentra
  la cámara y la focal, ajusta todo junto y cierra vueltas; `luz.js` (`Luz`) aclara y quita ruido antes de seguir la cámara y `aclara` hace lo mismo con el color; `nucleo/hondo.c` → `hondo.wasm` mide la profundidad de cada clave **en el procesador** (barrido NCC + SGM + PatchMatch corto; antes era la gráfica y en la Adreno del S23 salía vacía), `hondo.js` la reparte en hilos (`Cuadrilla`, `hondo-worker.js`) y `acuerdo` cuenta qué vecinas coinciden; `motores.js` es la lista de redes que se pueden elegir (una fila = un motor; Depth Anything 3 en `motores-worker.js`, siempre con ONNX Runtime Web 1.31 o más: con la 1.22 y WebGPU varias vistas salen mal); `relleno.js` pone la red a escala (con lo medido y con los puntos seguidos) para lo liso y para limpiar
  bordes; si lo medido no llega, `funde` la red pone lo que falta. Si la cámara se pierde se empieza otro tramo y gana el mejor; `funde.js` junta todo en un `.mat` de pie (`plomada`: giroscopio, ejes de las cámaras o su media; y `vertical`: ajuste con el suelo) con el recorrido de la cámara (`ruta`, que usa `anda` en `app.js`). **Grabar con guía** (`graba.js`): `Vuelta` es la cuenta (anillo, avisos; sin pantalla), `mirada` lee el giroscopio y `Graba` la cámara; el seguimiento en vivo es `paseo-worker.js` con `guia: true`. Un Paseo lleva `est` (`pend`, a medias; `mal`, falló) y su vídeo
  en `Baul` hasta que sale; si la página se cierra a mitad se nota al abrir (`LLP`) y se reintenta más ligero; `informe()` cuenta lo que pasó. Quien lea `Baul.fichas()` tiene que saltarse las que tengan `est`. Para probar el núcleo sin navegador: `gcc -DNATIVO`. `?claves=9` limita las claves en pruebas.
  **Directo** (familia «Materia» de Visuales 2, vista `mate`, mandos `MT_PARAMS`, prefijo `mt`): `v2/materia.js` carga `materia/puente.js` (`Puente`: el mismo motor dibujando en el contexto y el destino de Visuales 2; guarda y repone el
  estado de WebGL). **Los presets son aspectos y nunca llevan escena (lo pidió el usuario, 25-dic-2026: «esas iglesias no me sirven para nada»):** la escena es la suya y se queda al cambiar de preset. `mtEsc`: 5 = la que tenga puesta (`MateriaFX.ult`, `vf2.mtFu`), 4 = una suya (`mtId`, de la base de datos
  `leafar-materia`), 3 = lo de IN, 0-2 = ejemplos (solo salen si no ha puesto nada). `v2/materia-ui.js` es el panel (foto, vídeo, cámara, archivo 3D, fichas, borrar) y `Puente.crea()` hace las escenas nuevas. Lo de IN entra por `P.srcEl` o, si es una capa o sabe su distancia, por textura (`Viva.ponTex`, sin red). Lo que Materia
  haga en la gráfica fuera de `draw` va dentro de `Puente.grafica()`: repone el estado y lo apunta en `memoria.js`. Si tocas `motor.js`, `viva.js` o `captura.js`, prueba las dos apps.
  **Taller**: `taller.js` saca clips en MP4 fuera de tiempo real (`clip()`: con canción, un `OfflineAudioContext` que se para en cada fotograma y el mismo oído que en directo; con bucle, la cámara va por `ciclo` 0-1 y el final se funde con
  el principio), PNG con transparencia (`imagen()`, uniforme `alfa` de `FS_FIN`) y los granos en PLY. Mientras calcula manda `ofi` en `app.js` (tamaño, pulso y oído). `archivo-worker.js` abre PLY (puntos o splats), `.splat` y `.spz` (versiones 2
  y 3). `?mini` hace los clips a un cuarto de tamaño, para probar.
  **Sala** (`ra.js`, clase `Sala`; botón solo si hay realidad aumentada): WebXR con profundidad y, si Chrome la da, la imagen de la cámara. Cada mirada escribe unas filas de casas nuevas en `CF` (escena `sala`, programa `sims`, en metros);
  `vota()` averigua sola si la imagen de la cámara viene boca abajo; `solo` dibuja solo los granos sueltos y `alfa: 2` deja ver la sala real. «Guardar escena» la convierte en un paseo. Aquí se prueba con una sesión simulada; en un móvil real aún no se ha comprobado.
- **Cuerpo 3D** (`v2/cuerpo.js` motor sin WebGL, `v2/marioneta.js` cámara → giros, `v2/cuerpofx.js` dibujo; vista `cuer`, familia «Cuerpo 3D», mandos `CU_PARAMS`, prefijo `cu`; lee `v2/notas/cuerpo.md`): el GNM Body v4 de Google
  (Apache 2.0, versión preliminar) hace lo que hace la persona de la cámara; la música mueve la luz (frentes que salen de la cadera y recorren el esqueleto, `camino` por vértice). **El modelo no va en git**: el despliegue baja
  `gnm_body.npz` de Hugging Face, lo reduce con `v2/tools/cuerpo/construye.py` a `lib/body/cuerpo.bin.gz` y `compara.mjs` mide `cuerpo.js` contra el código de Google (`referencia.py`, repositorio google/gnm); el registro del
  despliegue enseña las juntas y los dedos. Para probar aquí: `sintetico.py` hace un cuerpo de prueba con el mismo esquema (tubos + nuestra cabeza) en `v2/lib/body/` (ignorado por git: no lo subas nunca). La cabeza del cuerpo es la
  malla de GNM Head: los 68 gestos OpenXR salen de `lib/head/gnm.bin.gz` y la cara se copia con `COPIA`/`COPIA1` de `cabeza.js`. Giros locales en ejes del mundo (como Google), cuaterniones con w ≥ 0; la torsión la reparte el
  aparejo de 88 juntas. Marioneta: cada hueso apunta como en la persona; la torsión de brazo y muslo hace que codo y rodilla doblen por su bisagra; el «nivel» quita la inclinación de la cámara; con `P.mirror` hace de espejo;
  sin nadie, `reposo()`. Detector: **en otro hilo** (`v2/marioneta-worker.js`, MediaPipe en un Worker de módulo; su cargador se ejecuta con `self.import` = eval global) y, si no arranca, `skel.js` en el hilo
  de la imagen; modelo «full» (lo pone el despliegue en `lib/mpt/`) o «lite». Grupo **Fluidez** (`cuHilo`, `cuManos`, `cuCara`, `cuModelo`, `cuRitmo`, `cuMalla` = vértices juntados por celda + junta + material, `cuRes`,
  `cuAA`); el panel dice cuánto tarda cada parte (`CuerpoFX.info`). **También es fuente** (`cuerpo` en `fuentes.js`, clase `DeCuerpo`: abre su propia cámara, da imagen y distancia; opciones en `cuerpo-ui.js`,
  `vf2.cuerpoFu`, en los proyectos `st.cuerpo`). El preset sigue igual.
- **Multicámara** (`v2/multicam.js`, `v2/multicam-ui.js`, vista `mc`, mandos `MC_PARAMS`, prefijo `mc`): hasta cuatro cámaras (amigos por QR, las del móvil o vídeos). `MC` (clase `MultiCam`) guarda
  los huecos y decide los cortes (`tick`: fija, al azar o Dope!, con el oído de `director.js` aunque Dope! esté apagado); `MultiCamFX` dibuja (una pasada; tres mientras dura el paso de una cámara a
  otra). El preset de cada cámara es una capa `fx` escondida con `mcP` (id de la escena), `mcS` (hueco) y entrada `mc`: al recorrer `layers`, cuéntala o sáltala a propósito. Solo se dibujan las
  cámaras que se ven. El preset de toda la escena es una capa anidada normal encima. Los huecos se guardan en `vf2.mc` y, en los proyectos, en `st.mc`. Decisiones del realizador sin navegador:
  importa `multicam.js` en node con un `document` de mentira y llama a `tick`. No metas todos los repartos y pasos en un solo sombreador: al compilarlo se comía la memoria.
- **Motor vectorial** (`v2/trazo.js`): `Trazo` dibuja miles de piezas por fórmula de distancia en una sola llamada (`pon(F.x, …)`, `caja`, `circ`, `arco`, `lin`, `poli`; tramas `TR`, revelado `d0`-`d1`),
  `Compas` da bandas, golpe y pasos de semicorchea (con pulso propio si no hay música), y `lienzo`/`pasa` son texturas y pasadas. Úsalo para presets de formas.
- **Trazos** (`v2/trazos.js`, vista `trazo`, mandos `TZ_PARAMS`, prefijo `tz`): del vídeo 1000531916. Piezas grandes = graves, trazados finos = medios, menudas = agudos. Cinco trazados (`G`, `FINO`, `MENU`,
  una lista por trazado). `BANDA_F` (`presets.js`) dice qué mando de fuerza sale en cada tarjeta de audio; un preset que responda por bandas de serie debe tener ahí sus tres claves.
- **Anémonas** (`v2/anemonas.js`, vista `anem`, mandos `AN_PARAMS`, prefijo `an`): fibras trazadas de nuevo en cada fotograma. `FS_CAMPO` pinta el mapa (A: dirección, racimo, poro; B: color, cuerpo,
  cercanía al foco, luz), `FS_PASO` avanza todas las fibras un tramo por pasada (RGBA32F: posición y dirección) y `copyTexSubImage3D` las guarda en una textura de capas; `VS_FIBRA` las dibuja como cintas
  con sombra a los lados. Lo que decide si una fibra existe (racimos) usa ruido **sin tiempo**, o las fibras saltarían. Al cambiar de semilla se mezclan dos campos (`mk`), nunca se cortan. No dejes NaN:
  el resplandor sale de los mipmaps y una sola celda mancha un cuadro entero.
- **IA** (`v2/ia.js` motor, `v2/ia-crea.js` encargo y servicios, `v2/ia-ui.js` panel; vista `iag`, mandos `IA_PARAMS`, prefijo `ia`): `iaTipo` = `cod` (GLSL escrito por un modelo: `iaCod` en el propio
  preset, o `iaId` de `IA_FAB`), `mente` (red de pesos al azar, 4 capas de 12 neuronas) o `viva` (autómata celular neuronal, pesos en `v2/tejidos.bin`). El código de la IA solo define
  `vec3 visual(vec2 uv, vec2 p)`; lo que tiene a mano está en `PRELUDIO` y se explica en `ENCARGO`: si cambias uno, cambia el otro. `vigila()` rechaza bucles sin tope antes de compilar y `prueba()` mira que no
  salga negro, liso o quieto. Modelos: OpenRouter por OAuth (`vf2.orKey`, solo en el móvil) o la clave de Hugging Face; vídeo, por los Spaces de `ESPACIOS` con sus mandos rellenados por nombre.
- **Esculturas** (`v2/esculturas.js` motor, `v2/figuras.js` mallas; vista `escu`, mandos `EU_PARAMS`, prefijo `eu`): figuras con cuerpo cubiertas de granos con peso. Cada grano tiene casa (un punto de la malla o de la
  foto), se suelta, lo lleva un fluido 3D (rejilla 48×48×36 en un atlas de 6×6) y vuelve. Pasadas: casa → aire → granos → luz (nube y mapa de sombras) → cuerpo, suelo, granos y urna → fin. Reglas: los granos son opacos y
  con luz (nunca aditivos); la suelta va por jerarquía de golpe (`jer`: el de cada 16 arrasa, el de cada 4 arranca una lámina, los demás rozan); el agujero del cuerpo se cierra con `max(U - 0.22, 0) + 0.03`. Una figura nueva
  = una función en `FIG` de `figuras.js` (malla centrada, unas 2 unidades de alto) su sitio en `FIG_ID` (`esculturas.js`) y su nombre en las opciones de `euFig` (`presets.js`). La cabeza es la de `CAB`, las fotos son las de Foto 3D y la cámara usa la silueta de Motion Detect. La idea nace de
  estudiar substance.be; el código, las figuras y los nombres son nuestros: no copies nada de allí.
- **Pálpito** (`v2/palpito.js` visor, `palpito-ui.js` panel, grabación y exportar; vista `palp`, mandos `PP_PARAMS`, prefijo `pp`; lee `v2/notas/palpito.md`): una ola de luz cruza la escena por su profundidad. Dos entradas (`ppSrc`):
  - **Vídeo procesado** (lo pidió así el usuario, 23-dic-2026: *el resultado es un MP4 que el visor reproduce, nunca se dibuja en directo*). La cocina (`palpito-cocina.js`) da cuatro vueltas: (1) la IA mira la escena entera, con memoria (`palpito-ia.js`:
    Video Depth Anything Small, Apache 2.0, WebGPU y de reserva el procesador); (2) RIFE mide el movimiento y de ahí sale el pulso de la cámara (`camara`, `pulso`), que se quita; (3) la misma IA, sin memoria (grafos `vda-cerca-*`), mira **de cerca** cada zona
    con gente (`ventanas`, `agenda`: más a menudo donde algo se mueve deprisa, hasta `presupuesto` segundos) y el motor lo funde (`funde()`); (4) la película: `campo()` promedia cada instante con sus vecinos siguiendo el movimiento y `luz()` pinta la ola.
    El motor es `nucleo-palpito.c` → `palpito.wasm` (`sh tools/palpito/hazlo.sh`), repartido entre varios `palpito-motor.js`. Sale a 1920 de largo, a cámara lenta, ida y vuelta frenando en los extremos, un número entero de olas y siempre en **magenta**; los demás
    colores los pone el visor (`FS_CINE` + `tinte()`), y `exporta()` los graba. `Cine` = dos `<video>` que se turnan. Va en IndexedDB `visuales2-palpito` (`Pelis`, fichas con `v: 3`), con su profundidad en pequeño (`id·hondo`: 256 px, un mapa por fotograma, gzip).
    `ppId` = qué vídeo (vacío = el último elegido; `fiesta` = `palpito.mp4` + `palpito-hondo.bin`, personas inventadas).
  - **En vivo** («el vectorial», lo quiere conservar): la cámara con la red rápida, dibujada al momento (`FS_VIVO`, `suave`, `FS_LUZ`). Casi todos los mandos son solo de este modo (`activos.js`).
  - **Aprobado por el usuario el 24-dic-2026, no lo cambies sin preguntar.** Lo que rechazó antes: relieve sacado del brillo de la imagen («parece el antiguo efecto emboss»: pelos, hojas) y bordes que tiemblan. Reglas: el volumen sale **solo de la profundidad**; el fondo va
    liso; hilo de neón en las siluetas; sombras con color; nadie se apaga entero. La red no ve caras en la escena entera (comprobado con cuatro redes), pero sí si mira de cerca. Donde la mirada y la escena no coinciden manda la escena; si no, salen cercos.
  - RIFE devuelve el movimiento **por píxel** (x0, y0, x1, y1 seguidos), no por planos. Usa los fotogramas reales del vídeo, no intervalos fijos: los móviles graban con saltos.
  - El modelo no va en git: lo prepara el despliegue con `v2/tools/palpito/vda/exporta.py` en `video/lib/vda/`. Pruebas sin navegador (mismo código en C) y con vídeo real: `v2/tools/palpito/LEEME.md`. En la app: `self.__ppPrueba = { ia }`.
  «Grabar con luz» deja el flash fijo, nunca intermitente, y solo da una imagen limpia. Mientras procesa, `self.__lento` baja los fotogramas de la app.
- **Fuentes con su propia profundidad** (`v2/fuentes.js`, clase `Fuentes`): escenas que entran en cualquier efecto como si fueran la cámara, con la distancia ya sabida (`depthOverride`), así que la red no hace falta. Están en `SRC_OPTS` y valen para la capa principal
  (`escSrc`) y para las de efecto (`esFuente(input.type)` en `drawFx`). `palpito` = la película puesta en Pálpito, en el color que se elija en la pestaña IN. Otra = una clase con `pinta()` y su línea en `CLASES`, su nombre en `SRC_OPTS`, `IN_LABEL` e `ICONS`.
- **Gente bailando** (`v2/gente.js` motor, `v2/gente-ui.js` panel de la pestaña Gente, `v2/gente.bin` datos; clase `Gente`, fuente `gente`): personas inventadas en 3D con bailes de verdad. **Es una fuente, no un preset** (lo pidió el usuario). Doce personas (MakeHuman, CC0,
  vestidas con mallas nuestras) y 45 bailes (AIST++, CC BY 4.0: cita obligatoria en `third_party/`): 37 bucles de 8 golpes y 8 coreografías de 64. Todo va en **golpes**, no en segundos: `Compas` da el pulso y `elige()` escoge el baile cuyo tempo queda más cerca (a la mitad o al doble si hace falta)
  y cuya energía pega con la canción. Encima se añaden brazos arriba, dedos y pelo con inercia (huesos 28 y 29). Un dibujo por persona y nivel de detalle (`drawElementsInstanced`, huesos en una textura), sombra, MSAA y la profundidad sacada del propio búfer. Opciones en `Gente.op` (`vf2.genteOp`; en los
  proyectos, `st.gente`). A los efectos que buscan el cuerpo (lista `DET`) les da un lienzo de 512 px (`copia()`), y MediaPipe los reconoce como personas. La piel va un pelo más atrás que la ropa (`VS`) para que no la atraviese. Cuerpos y bailes se crean con `v2/tools/gente/` (lee su `LEEME.md`).
- **Mando a distancia** (`v2/mando.js` en la app, `v2/mando.html` + `v2/mando-ui.js` en el otro teléfono o tableta): se empareja por QR (sala y llave en el `#`; ☰ → Mando a distancia) y va directo por WebRTC con dos
  canales: `orden` (seguro) y `dedos` (sin reenvíos: dedos y niveles). La app manda secciones de estado solo cuando cambian (`secciones()`); el mando pinta y envía órdenes (`orden()`), nunca decide. Los dedos se
  convierten en `PointerEvent` sobre el lienzo, así que los gestos son los mismos (`mandoToca` evita que un toque abra los menús). Las imágenes se comprimen en un Worker: `canvas.toBlob` no llega a ejecutarse con la
  página a tope. Para probarlo aquí: `npm i peer` y `?sig=127.0.0.1:9000/` en las dos páginas. Una función nueva de la app que valga en directo debe tener su orden en el mando. Se instala como app (`mando.webmanifest`, botón «Instalar») y se
  recarga sola cuando `sw.js` cambia de versión (`mira()`): por eso cada publicación tiene que subir `visuales2-app-vN`.
- **LEA-FAR Organizar** (`android/organiza/`, app Android nativa en Java, paquete `com.leafar.organiza`, APK `LeaFar-Organizar.apk` en la publicación «android»; se abre desde la tarjeta
  «Organizar» de LEA-FAR Vídeo): mueve los vídeos de `DCIM/videomaping/V_SnapTube Video` a la carpeta `V_…` que más se les parece. `Huella.java` saca 8 fotogramas y los pasa por OpenCLIP ViT-B/32
  (`huella.onnx`, lo crea `herramientas/modelo.sh` en el despliegue: no está en git); `Clasifica.java` aprende de lo que ya hay en cada carpeta (regresión con núcleo); `Base.java` guarda huellas y paquetes en
  SQLite (Deshacer); las correcciones del usuario pesan el triple. `Guia.java` suma lo que el usuario contó de cada carpeta (22-dic-2026; la guía entera está en `herramientas/guia.py`, que crea
  `assets/guia.json` y `guia.bin`: frases pasadas por la torre de texto del mismo modelo): reconoce la carpeta por su nombre y compara; `Rasgos.java` mide duración, velocidad, destellos, detalle, contraste y
  color con MediaCodec. Manda la estética (lo dijo el usuario): a «largos» solo van los de más de minuto y medio que no encajan mejor en otra. En las carpetas «crema» y «colmena» no entra nada (la crema de VHS sí enseña cómo es el VHS). El peso de la guía lo elige `conGuia()` con los
  vídeos del propio usuario. «Repasar» vuelve a mirar lo ya repartido con lo que sabe ahora. Tras cambiar `Guia` o `Clasifica`, pruébalas en Java normal: no usan nada de Android. Mueve todo sin preguntar, porque así lo pidió. `organiza-prueba.yml` lo prueba en un Android virtual con carpetas de ejemplo.
- **Pixel 2** (`v2/pixel2.js`, `v2/pixel2c.js`, vista `pix2`, mandos `P2_PARAMS`, prefijo `p2`; lee `v2/notas/pixel2.md`): cinco mundos (`p2Modo`). Arena = autómata en la CPU; Ficha y Taller = lámina de piezas
  (`PIEZAS`: una función por pieza, con su banda) con **ciclo de paleta**: el dibujo no se mueve, cada píxel guarda su fase y cada pieza su reloj; Cebra = fórmula de bandas. Pieza nueva = una línea en `PIEZAS`.
  **Mosaico** (`v2/mosaico.js`, `p2Modo` 4; datos medidos en `mosaico-datos.js`, creados con `v2/tools/mosaico/`, no se editan a mano) es de los que más usa el usuario: con los mandos de serie tiene que seguir siendo idéntico al vídeo y muy
  ligero (va sin límite de 60 y sin subir la cámara: `ligero()` en `app.js`). Un mando nuevo actúa en `pon()`.
- **Nuevos** (`v2/nuevos.js` común; `nuevos1.js` a pantalla completa, `nuevos2.js` con volumen, `nuevos3.js` líneas y memoria; vista `nuev`, mandos `NV_PARAMS`, prefijo `nv`; lee `v2/notas/nuevos.md`): veinte mundos de veinte
  vídeos; `nvFx` elige y no se enseña. Todos dibujan en RGBA16F y el color, el halo y la separación salen en `FIN`. Otro mundo = una clase con `draw(c, Z)`, su nombre en `NV` y su preset. Funciones `h1/h2/n2/fb` sin seno: no las cambies por `sin(...)*43758`.
- **Opciones con capturas (lo pidió el usuario):** nada de desplegables. `opBtns` crea los botones de siempre y `ddify` los convierte en una ficha con la captura de la opción puesta; las fichas van arriba del panel (`opArriba`) y al
  tocarlas se abre una ventana a pantalla completa (`openOpc`). **Los colores, no**: siguen siendo un desplegable pequeño con una línea de cuadraditos por paleta (`.dd.pal`; los colores salen de los botones o de `MUES` en `app.js`). Las capturas están en `v2/opts/<id>-<opción>.webp` (320×240) y la lista, en `v2/optfiles.js`. Opción nueva = captura nueva: `v2/tools/miniaturas/LEEME.md`.
- Giro con el dedo sin mando propio: `gYaw` y `gPit` (grados, no salen en el panel) valen en Crecer, Foto 3D, Apariciones, Lugares, Vectores (cubo y venas), Filamentos, Pixel 2 y Nuevos.
- **Icono** de Lea-Far Visuals (Android y web): la cara del logotipo en azul sobre negro (lo pidió el usuario). Lo crea `android/app/herramientas/icono.py` desde `v2/logo-leafar.png`. El icono y todo lo nativo van dentro del APK: al cambiar `android/app`, sube `APK_V` en `v2/app.js` al número de compilación de «App Android» para que la app instalada avise.
- Botón «Otra semilla»: cualquier `<button data-semilla="clave">`. Miniaturas de fábrica: 320×240 en `v2/thumbs/<nombre>.webp` (`tools/miniaturas/capturas.py pre`). Nunca con personas reales.
- **Urbex radar** ya no está aquí: desde el 24-dic-2026 vive en su propio repositorio, `rafaelrr1981/urbex-radar` (https://rafaelrr1981.github.io/urbex-radar/). No vuelvas a crear `urbex/` en este repositorio.
