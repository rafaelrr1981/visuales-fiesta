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
