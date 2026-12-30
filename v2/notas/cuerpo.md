# Cuerpo 3D (24-dic-2026)

Origen: un vídeo de cacheflowe (Instagram) moviendo el GNM Body de Google con la cámara, a 60 fps en el navegador. Su código no está publicado; el
nuestro es propio. Google publicó GNM Body v4 el 21-dic-2026 (preliminar, Apache 2.0): 37.105 vértices (cuerpo, manos, ojos, dientes y lengua en
una malla), 64 juntas + 24 de torsión, identidad 352 (61 de huesos + 100 complexión + 100 cara + dientes, manos, ojos), 383 gestos (los mismos que
GNM Head) y sin correcciones por postura (en flexiones fuertes se aplasta un poco: lo dice Google).

## Lo que se ha medido
- `cuerpo.js` contra el código de Google (`gnm_common.joint_transforms_world`, `gnm_deformation_rig.deformation_joint_transforms_world`,
  `apply_linear_blend_skinning_with_transforms`) con el cuerpo de prueba (`sintetico.py`, mismo esquema): juntas 0,001 mm; piel 0,06 mm de media y
  0,7 mm como mucho, todo del redondeo de la identidad a enteros. Con el modelo de verdad lo mide el despliegue en cada publicación.
- La cabeza del cuerpo y GNM Head comparten malla (el despliegue lo comprueba: `cabezaMismaMalla`); por eso valen los 68 gestos OpenXR de la cabeza.

## Decisiones
- No se baja el modelo en el móvil (300 MB): el despliegue guarda solo lo necesario (~5 MB): 10 direcciones de proporciones (combinaciones de
  `skeletal_pca_mapping`), 16 de complexión, 10 de cara, los 4 pesos más fuertes por vértice y los gestos de la cabeza.
- Piel en la gráfica (88 juntas en una textura); identidad y gestos en el procesador, solo cuando cambian (los gestos tocan solo la cara).
- La cámara del móvil suele mirar inclinada: el «nivel» quita esa inclinación con la media lenta de la vertical de la persona (hasta 40°).
- Sin cara a la vista, la cabeza sale de orejas y nariz; sin piernas a la vista, se quedan de pie y el encuadre pasa a medio cuerpo.
- La lengua sale si abres mucho la boca un momento (el chiste del vídeo de cacheflowe).

## Sin comprobar
- Cómo se ve con el modelo de verdad (aquí solo se puede bajar en el despliegue) y la velocidad en el S23.
- Qué tramo de la mano es cada junta de los dedos (base en la muñeca o nudillo): `marioneta.js` lo decide por la distancia a la muñeca y el
  registro del despliegue imprime las distancias.

**La cabeza (29-dic-2026):** `cuCab` elige la tuya, con tu piel en directo, o uno de los diez personajes (`cuerpo-cara.js`; ver `caras.md`).

**Vista con el cuerpo de Google (30-dic-2026).** Acción «Mira Cuerpo 3D», entrada `caras` (presets separados por `|`): la app entera, con la cámara inventada `tools/cuerpo/cara-inventada.webm`. Aquí, con el de tubos: `tools/cuerpo/cara.py` (`FIJA=1`, sin bajar la resolución). Lo que salió:
- **La cola del detector se atrasaba.** Si la primera imagen tarda más de 3 s (la gráfica compila las redes) se manda otra, y cada respuesta volvía a dejar paso: iba siempre tres por detrás. El cuerpo respondía tarde y la piel de «Tu cara» no salía nunca. Ahora solo la última respuesta deja mandar otra (`marioneta.js`, `personas.js`).
- **Puntitos en la costura del cuello:** los puntos del cuerpo llevaban una coordenada de cabeza inventada (−9) y el suavizado de bordes la extrapolaba. Ahora, su sitio de verdad. Regla: nada de valores centinela en un atributo que se interpola.
- En primer plano no se cargan las manos y el cuerpo va con el detector ligero: no se ven.

## Cuerpos (30-dic-2026; mando «Cuerpo», `cuForma`; `v2/cuerpos.js`)
El usuario: «los cuerpos son una masa amorfa sin mucha gracia»; pidió un selector con miniaturas de cuerpos (robot, esqueleto, polígonos, videojuego, vaporwave, cyberpunk, darkwave) para la escena techno. Diagnóstico: el GNM es una persona desnuda y neutra de un solo gris, sin juntas ni cortes ni un material que coja la luz, y las cabezas de personaje iban sobre un cuerpo de otro mundo. De lejos, en una pista, se lee la silueta y la luz. Referencia: Universal Everything (el mismo baile capturado, otro «traje»), la porcelana de Chris Cunningham y el cromo de Sorayama (juntas a la vista, piezas separadas).
- **Ocho cuerpos:** Humano (el de siempre), Prisma (caras planas del mundo de Polígono 86), Androide (carcasas de porcelana, juntas de grafito, costuras de luz), Esqueleto (anatómico, con el cráneo de Rayos X y la mandíbula con `jaw_drop`), Estatua (mármol con vetas que se llenan de oro con el golpe), Neón (traje negro con rejilla de luz y armadura), Látex (negro de espejo, cajas de luz y contraluz) y Vóxel (cubos que crecen con la ola y saltan con el drop).
- **Cuatro maneras de hacerlo** (`TIPO`): piezas rígidas atadas a las juntas de control (Androide, Esqueleto, la armadura de Neón; textura propia `tJ` con el giro entero de cada junta, sin el reparto de la torsión); la malla de Google con otro material (Estatua, Neón, Látex); caras planas (Prisma: colapso de medias aristas con error cuadrático sobre la malla de Google, sin mover vértices; la costura con la cabeza queda fija y las manos cuestan 40 veces más de quitar); cubos en una rejilla del cuerpo en reposo (Vóxel).
- **Las proporciones salen del propio cuerpo** (`mide()`): radios alrededor de cada hueso por tramos y anchura y fondo del tronco por alturas. Cambian con «Otra persona».
- **La cabeza:** con «La del cuerpo» cada cuerpo trae la suya (`CAB_DE`): Prisma → Polígono 86, Androide → Visera, Estatua → Apolo pastel, Neón → Ocaso; Esqueleto, el cráneo; Látex y Vóxel, la de Google con su material. Con tu cara o un personaje, la cabeza la dibuja `cuerpo-cara.js` y el cuerpo puesto va desde el cuello.
- **Qué triángulos del cuerpo de Google se dibujan:** `ponTri()` en `cuerpofx.js`, con dos filtros: `filC` (la cabeza, `cuerpo-cara.js`) y `filF` (el cuerpo puesto). Ojos, dientes y lengua van siempre con la cabeza.
- **Sin parar la imagen:** lo que se construye va por pasos de 9 ms (`pon()`); mientras tanto se ve el Humano. El cráneo (75.000 triángulos → 7.000) se reduce una vez por sesión; mientras, el esqueleto lleva la cabeza de Google de hueso.
- **Memoria:** las piezas pesan muy poco (unas decenas de miles de vértices). Prisma, Androide, Estatua y Neón llevan cabeza de personaje: cuentan como «Cuerpo 3D con un personaje».
- **Probar aquí:** `python3 tools/automata/mira.py <salida.jpg> '{"cuForma":2,"cuQuien":1}' 5` (el muñeco de tubos de `sintetico.py`: las proporciones de verdad solo se ven con el cuerpo de Google, `mira-cuerpo.yml`). Sin gráfica: `cuerpos.js` exporta `_prueba` (medidas, piezas y el poligonado).
- Regla: después de dibujar un cuerpo, `cuerpofx.js` vuelve a poner su programa (`gl.useProgram(p.p)`): un uniforme suelto con otro programa puesto da INVALID_OPERATION (pasó con el suelo de espejo).
- **Con el cuerpo de Google de verdad (mira-cuerpo.yml):** los ocho salen bien. Lo que cambió al verlo: los radios de cada hueso se miden con el 80 % de los puntos de la piel (con el máximo, las nalgas y la ingle inflaban el muslo y el Androide parecía un muñeco de neumáticos); el peto de Neón va en dos láminas estrechas (una sola placa se leía como un cartel).
- **El esqueleto con tu cara o un personaje** lleva la cabeza sin cuello ni hombros (`sinCuello()`): flota sobre las cervicales. Con el cuello de Google parecía un busto puesto encima.
- **Miniaturas:** `tools/cuerpo/minis_cuerpos.py` (lee la cabecera) con las imágenes de `mira-cuerpo.yml`; luego `tools/miniaturas/lista.py`.
- **Segunda vuelta (30-dic-2026, tarde).** El usuario: «Humano, Estatua: fuera»; «Vóxel es el que más me gusta porque cambias el volumen a figuras geométricas interesantes: crea otros tres así»; «el esqueleto, que no sea realista: de cristal».
  - **Estatua**, quitada (material, preset y miniaturas). **Humano** ya no sale en el selector ni en la fuente, pero sigue siendo el cuerpo (valor 0) de los presets que ya había; se le preguntó si los pasa a otro cuerpo. Los índices de `cuForma` se reordenaron (Neón 4, Látex 5, Vóxel 6).
  - **Espejos** (7): teselas cuadradas de espejo sobre la piel, en filas horizontales (bola de discoteca), sobre la piel de Google oscura (la junta). El reflejo es de catorce focos de color que giran (`entorno`, forma 7): cada tesela destella cuando uno cae en su ángulo, y algunas al azar con los agudos y el golpe.
  - **Cristales** (8): prismas hexagonales con punta que brotan de la piel en racimos (geoda, no erizo: gruesos y cortos), sobre obsidiana. La luz sube de la base a la punta con la ola.
  - **Poliedros** (9): octaedros, tetraedros e icosaedros en la rejilla del Vóxel, girados al azar; cada cara de un color de la paleta y algunos de espejo. Giran con la ola y salen dando vueltas con el drop.
  - Los tres reparten puntos con `reparte()` (uno por celda, el vértice más cercano al centro; más finos en cabeza y manos) y cada figura lleva los pesos de su vértice. Código de cada figura en `aX.w`: 1 cara plana, 3 cubo, 4 poliedro, 5 mandíbula, 6 tesela, 7 cristal (el arreglo: antes la mandíbula del cráneo entraba en la rama del cubo).
  - **Esqueleto de cristal:** se suma a lo de detrás (mezcla aditiva, sin escribir profundidad), con el borde abierto en colores como un prisma, brillos, cáustica en el centro de los huesos redondos (no en los planos: escápulas y pelvis solo enseñan canto y brillo) y orbes de luz en las juntas grandes.

- **Esqueleto de cristal, 270 ms de procesador por fotograma (30-dic-2026).** Lo vio la acción «Rendimiento» de GitHub (los demás cuerpos, 1 ms). Dos causas: (1) el cristal guardaba la mezcla con `getParameter` en cada dibujo, y eso obliga a la gráfica a acabar todo lo pendiente antes de seguir (v160: ahora repone el estado que pone `cuerpofx`); (2) la preparación de `poligona()` para el cráneo (75 mil triángulos) iba de un tirón: ahora cede cada 600 triángulos y cada 120 aristas, y el trozo mayor pasa de 195 a 8 ms (v159; vale también para Prisma). Regla: un generador que monta mallas cede también en los bucles de preparación.
- **Armilar y Forja (30-dic-2026, noche).** El usuario quitó Arcilla, Malla neón, Cristal, Polvo de oro y Ecos de cristal y pidió conservar Brasa y Espejo de oro «pero no con la silueta del antiguo humano, que es muy aburrida»: dos esqueletos tipo androide, distintos y con partes huecas.
  - **Armilar** (10, Espejo de oro): jaula de varillas de oro en rombos por cada tramo (se juntan de dos en dos en los aros), un giroscopio de tres aros con su cuenta en cada junta, el tronco como un farol de doce varillas ceñido en la cintura, la columna de cuentas ensartadas en un hilo de luz, suela de aro y una esfera armilar por cabeza con un núcleo encendido. Una cuenta de luz corre por cada varilla y cada aro; el entorno cálido (`forma == 10`) hace que el oro se lea como oro.
  - **Forja** (11, Brasa): el cuerpo en láminas de hierro huecas cada 5 cm en los brazos y las piernas (una de cada dos más gruesa) y cada 3,6 en el tronco ensartadas en huesos hexagonales con radios en espiral; el tronco y la cabeza siguen el **contorno de verdad** (`contorno()`), el vientre se abre por delante y deja ver la columna, y dos brasas por ojos. Arden por los cantos, más por dentro (las caras planas llevan 4 junto al hueco y 5 en el borde, en `aX.z`).
  - Medidos aquí: unos 25 y 36 mil vértices (Vóxel, 55 mil), unos 3 MB de gráfica cada uno. Pruebas: `mira.py` con `cuForma` 10 y 11.
