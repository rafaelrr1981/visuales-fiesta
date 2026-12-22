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
