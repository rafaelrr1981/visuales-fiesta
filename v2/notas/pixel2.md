# Pixel 2 · qué se midió en los cuatro vídeos (22-dic-2026)

**1000531727 → Arena.** Rejilla de 180×320 celdas de 4 px con 1 px de hueco. Unas 12 cabezas blancas de 3×3 celdas corren en ángulo recto (~90 celdas/s) y
dejan una línea de una celda; miran dos celdas por delante, así que se enrollan en espiral sin tocarse. Cada 12 celdas, un punto blanco. Al morir, la línea gotea copias de sí misma cada 4 filas (lluvia de
guiones) y la arena se amontona a 45° sobre las repisas. A ratos todo baja. Rojo, verde, amarillo, azul y magenta sobre negro.
En la app: autómata en la CPU sobre un anillo de filas (bajar la escena = mover el origen) y una textura entera con color, tipo y brillo.

**1000523844 → Ficha.** 320×384 píxeles, seis bloques de 160×128. **Ciclo de paleta**: 8 fotogramas a 17 fps. El dibujo no se mueve: cada píxel móvil guarda su fase y pinta rosa, verde azulado, añil o nada según le
toca. Unas 34 clases de piezas (peines, cables, chips, ovillo, andamio, cadenas, turbina, cinta, tablero, raíles, escáner, flores, aro, pistones, columnas, red, textura, Venn, caracol, regla,
engranajes, muelle, ventana de cuatro, tubos, pastillas, batería, compuertas, pozo, laberinto, tela, discos, sol).
En la app: `PIEZAS` las dibuja con semilla; la textura guarda tinta, fase e identidad, y una segunda textura de 1024×1 lleva el reloj, el golpe y la visibilidad de cada pieza. Por eso cada una sigue a su banda.

**1000533772 → Taller.** La misma técnica girada unos 35°, piezas mayores y rojo, verde y azul separados.

**1000526320 → Cebra.** Bandas verticales. A la derecha, una viva de óvalos concéntricos; en cada corte se congela, se estrecha y empuja a las demás. Al comprimirse se lee con una cuadrícula más gorda que las líneas: de ahí
los dibujos de interferencia (raya larga, punto, punto; espigas; ondas). Zonas de color de borde suave rotas en columnas. Cada 16 s, unos 4 s con simetría. Empieza en gris y se llena.
En la app: fórmula pura (`pixel2c.js`); en las bandas viejas hay una línea cada dos o tres celdas más la curva encima, y una segunda reja casi horizontal las corta. Los medios mueven esa segunda reja.

**1000533782 → Mosaico.** Dibujo de 480×270 píxeles a dos colores (fondo 0,20,0 y luz 79,242,82), 17 imágenes por segundo, **bucle exacto de 8 s**. Desmontado del todo: 33 recuadros en cuatro franjas (bordes en y = 108
y 174-208…) que se deslizan, se estrechan y se cruzan. Cada uno tiene una trama de puntos (2×2, 4×4, 4×6, 8×4, 4×2, 6×4, 6×2, 8×2, 6×6, 8×6 o ruido). Muchos se abren como habitaciones con **un solo punto de fuga para toda la
imagen**, que hace tres viajes: (264,14) → (240,134) → (236,62) → vuelta. El fondo es el rectángulo encogido `s = 1/(1+z)`, con z = 0,88 o 1,76; en las paredes corren cuatro líneas de puntos, una vuelta por segundo. Al
encogerse, la trama cambia de paso a la mitad en s = 0,707 y a la cuarta parte en 0,354 (como un mipmap): por eso la de 2×2 acaba siendo un **macizo**. Encima, con el dibujo ya hecho: tiras de filas que se van de lado, luego
tiras de columnas que suben o bajan, siempre dando la vuelta por el borde, y dos bloques de píxel gordo.
En la app: `mosaico-datos.js` tiene las posiciones medidas (lo crean los guiones de `tools/mosaico/`) y `mosaico.js` las dibuja: un cuadrado por recuadro, todo por fórmula en un lienzo de 480×270; las tiras son dos tablas
(columnas y filas). «Sin fin» inventa mallas con las mismas reglas. Los mandos actúan en `pon()`, que ve cada recuadro ya colocado y lo parte, vacía, rellena, abre o rompe; cada recuadro cambia de suerte en su propio momento.
