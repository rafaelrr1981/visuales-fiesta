# Cabina · fondos lentos para detrás de un DJ (30-dic-2026)

Código: `cabina.js`. Vista `cabi`, mandos `CB_PARAMS`, prefijo `cb`. `cbModo`: 0 Horizonte, 1 Basalto, 2 Faro (no se enseña: cada uno es su preset).

**Lo que pidió el usuario (29-dic-2026):** reinterpretar su vídeo 1000538505 y dos más, uno de hexágonos · tecno ambiental, unos 140 BPM **con un selector para ir más lento** · movimientos lentos · como mucho **dos colores, elegibles uno a uno**, además del
desplegable · muchos fundidos · un **horizonte** en vez de la simetría evidente, y si hay espejo, de eje horizontal · menos elementos, nada en el centro · mandos para las figuras, las transiciones y las duraciones.

**Lo medido en el vídeo:** una celda con espejo en la que pocas rectas giran y, al cruzarse con su reflejo, hacen rombos, aspas y puntas; ciclo de 12 s; unos 105 BPM; casi todo negro, un rojo macizo y líneas finas cian; filas de trazos menudos.

**Qué se cambió y por qué**
- El espejo es el suelo: el reflejo es de hace un rato (`cbRetra`, en compases), se ondula, se estira y se desenfoca. La figura solo se completa a ratos; por eso no se ve «la simetría».
- Las figuras son voces: entran, se quedan, salen y descansan, todo en compases. `sitio()` nunca las pone en el centro.
- Cuatro maneras de aparecer (`cbTrans`): fundido, se dibuja, se afina y se enfoca. Nunca hay cortes.
- El tempo: el de la música (`cbSigue`) o el elegido; `cbLento` lo divide sin perder el compás.

**Medido con `tools/cabina/calma.py`** (cambio medio entre fotogramas a 10 por segundo, a tempo): el vídeo, 5,6 %; Horizonte 0,33, Basalto 0,45 y Faro 0,29.

**Reglas**
- Dos colores como mucho. `cbA` y `cbB` (texto `#rrggbb`) mandan sobre la paleta; elegir una paleta los borra.
- El resplandor y el desenfoque van por el tamaño de la imagen (`log2(lado / 420)`): se ven igual en el móvil, a baja resolución y en el proyector. Un nivel de mipmap fijo dejaba los negros grises en vertical.
- Un mundo nuevo = una lista en `GUION`.

**Pruebas:** `tools/cabina/mira.py` (capturas del motor solo), `calma.py` (despacio y sin saltos) y `prueba.py` (dentro de la app).

## Horizonte retro (cbModo 3, `v2/cabina-retro.js`; lo pidió el usuario el 31-dic-2026)

**Lo que pidió:** a partir de ocho imágenes de synthwave y seis miniaturas, poder cambiar en el mismo preset la forma del horizonte, el tipo de línea, su color, las líneas múltiples, el ángulo, la altura del horizonte, el cielo, los degradados, varios soles que se arrastran con el dedo, la niebla del fondo y su color, filtros encima (CRT…), todos los colores sueltos; el suelo animado con mandos finos; los hexágonos de Basalto integrados de seis maneras con miniaturas; seis presets de las imágenes y cuatro para una fiesta dark wave / dark techno de gente con mucho gusto.

**Cómo está hecho**
- Cámara de verdad (altura, inclinación, zoom, balanceo) y la línea del horizonte siempre en `cbHor`: `shift = h − tan(inclinación)·foco`.
- Dos mallas regulares (cerca: 80 × 40 m cada 0,5; lejos: 400 × 200 m cada 2,5) y un plano que llega al horizonte. El suelo avanza por filas enteras y el relieve se lee en el mismo sitio del mundo: no tiembla al avanzar.
- Ocho formas (`cbForma`): llano, ondas, bloques (escalones de 2 m), cordillera (triángulos lisos de la rejilla simplex: las aristas salen de las coordenadas baricéntricas), colinas, pasillo, sala y mar. «Cambia de forma cada» las recorre con fundido.
- Ocho tipos de línea (`cbTipo`). Las líneas se apagan antes de juntarse (sin moiré) y el halo nunca pasa del 9 % de la casilla: si no, las casillas lejanas se llenan de velo.
- El cielo se degrada a la vista (en raíz, no en luz lineal); si no, casi todo el cielo sale del color del horizonte.
- Siete soles (`cbSol`). `Retro.sol` dice dónde está y `solEn()` si un dedo lo toca: `app.js` lo arrastra (`solDrag`) y el resto de gestos esperan. Dos dedos de lado también lo mueven (`LUZ`).
- Hexágonos (`cbHex`): Basalto (las voces de siempre, con su propio estado: `Cabina.basaltoEn`), panal en el cielo (un techo trazado en perspectiva), sol hexagonal, enjambre, suelo de panal y muralla (las celdas dejan ver el sol apagado; las aristas tapan).
- Seis filtros (`cbFiltro`) en la última pasada: CRT, VHS, fósforo, LED, cine y señal.
- Colores: once paletas (`cbRPal`) de diez colores y cada color suelto (`cbcRejA`… texto `#rrggbb`, vacío = el de la paleta). Elegir paleta los vacía.
- Los mandos del modo antiguo no salen aquí ni los del retro allí (`cbRetro` en `activos.js`).

**Presets:** de las imágenes, Neón doble, Valle, Cañón, Sol de píxeles, Cordillera violeta y Atardecer; para la fiesta, Eclipse (muralla de panal delante de un sol negro, CRT suave), Ceniza (luna, cine), Búnker (pasillo bajo un panal, CRT) y Marea negra (mar de líneas, anillo y enjambre). La imagen 7 (colinas azules y cielo rojo) es la paleta «Rojo y añil» con la forma «Colinas».
