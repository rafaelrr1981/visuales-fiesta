# El menú de deslizar, medido del original (29-dic-2026)

Vídeo 1000530106 del usuario (Snapseed, herramienta de puntos; 848×480, 30 s, unos 20 fotogramas por segundo). El usuario: «sigue apareciendo a veces en la parte alta centrado cuando debería aparecer donde tocaste»; «una vez que has movido a izquierda y derecha, si han pasado pocos segundos y mueves arriba y abajo, debería reactivarse el menú»; «me gusta que solo aparece resaltada la primera letra; solo se lee el parámetro en el que estás».

| Qué | Original (medido) | Aquí |
|---|---|---|
| Lo que queda en pantalla en reposo | un círculo azul con la inicial del ajuste | igual, 6 s; luego se va |
| Dedo ↕ | sale de golpe (un fotograma, sin fundido) una tira oscura y estrecha de círculos grises con la inicial de cada ajuste | igual |
| Qué se lee | solo el nombre del elegido, a su lado | igual, y su valor |
| Movimiento | el elegido no se mueve del sitio; la tira corre por detrás y sigue al dedo **uno a uno**, sin saltos | igual; con un empujón rápido corre algo más, porque aquí hay hasta 50 ajustes y allí 4 |
| Separación | 31 px de vídeo ≈ 30 px de móvil; círculos de 20 y 24 | 22,5, 15 y 22,5: un 25 % menos, lo pidió el usuario (30-dic-2026) |
| Al levantar | la tira se va en uno o dos fotogramas; queda el círculo | igual |
| Dedo ↔ | no sale la tira; el valor llena un anillo alrededor del círculo: magenta hacia menos, claro hacia más | igual |
| Sensibilidad ↔ | recorrido entero en un 92 % del ancho de la pantalla | 91 % (ya estaba así) |
| Volver a elegir | cualquier dedo ↕, en cualquier sitio, en cualquier momento | mientras se vea el círculo |

**Dónde sale (cambiado por el usuario el 29-dic-2026, después de probarlo junto al dedo):** un toque en cualquier sitio lo abre en el **centro de la pantalla**, con la **primera opción** marcada, y ahí se queda mientras se elige y se cambia. Los gestos sin menú salen **arriba y en el centro**, siempre en el mismo sitio (ver el último apartado).

**Hacia dónde se baja:** la tira sigue al dedo, como en el original: subir el dedo baja por la lista. Recién abierta, en la primera opción, bajar el dedo no llevaría a ninguna parte, así que también baja por la lista; el sentido con el que se empieza vale hasta el toque siguiente (`sen`).

**Lo que se hace distinto, a propósito:** el valor va junto al círculo, no arriba.

**Por qué salía arriba:** era otro recuadro (`#ghud`), el de los gestos sin menú. Al acabar un ajuste el menú se cerraba y solo el dedo ↔ lo volvía a coger; un dedo ↕ cambiaba «cantidad» y salía ese recuadro. Aquello se arregló (29-dic-2026); lo de ahora, en el último apartado.

Mientras el menú está a la espera (`sigue()`), un pellizco con dos dedos funciona: solo se descarta el dedo que lleva medio segundo quieto o está en el borde (la mano que sujeta el móvil).

Prueba con dedos de verdad, en vertical y horizontal: `python3 v2/tools/gestos/menu.py`.

## Lo que no sale en el menú (30-dic-2026)
El usuario quitó temperatura, tono, saturación y contraste, en todos los presets: los de la imagen salen de `SNAP_IMG` y los de cada familia con esos nombres los quita `SNAP_FUERA` (`app.js`). Los que solo se parecen («Tono de estela», «Contraste de profundidad») se quedan. En el panel siguen todos.

## Sensibilidad (30-dic-2026, pedida dos veces el mismo día)
Por la tarde, el doble «o un poquito más»; a las 19:18, otra vez el doble. Ahora son **6,8 px de dedo por opción** (`PASO` en `deslizar.js`; el original va a unos 30). Con tan poco recorrido, el dedo que resbala al levantar cambiaría de opción: `firme()` vuelve a la que llevaba puesta un instante, y lo mismo al empezar a moverse de lado. Vale para la app, el mando y Materia.

## Los gestos sin el menú (30-dic-2026, los diseñó el usuario)
| Dedos | Qué |
|---|---|
| 1, ↔ | girar el objeto si el preset es 3D; si no, la cantidad |
| 1, ↕ | velocidad |
| 2, ↔ | de dónde viene la luz; si el preset no tiene luz con sitio, cuánta luz (tabla `LUZ` de `gestures.js`) |
| 2, ↕ | lo que más cambia el aspecto de ese preset (medido, `impacto.js`) |
| pellizco | zoom |
| girar dos | tono |
| 3, ↕ | negro |

Dijo «con 2 dedos en horizontal» para la luz y otra vez para lo que más cambia el aspecto; se leyó lo segundo como vertical y se le contó. La cantidad ya no tiene gesto en los 3D: es la primera opción del menú.

Mientras dura el gesto, nombre, número y barra (`avisa()`, clase `.dzh`) salen **arriba, en el centro de lo que se ve** (si el panel está abierto, de lo que deja libre: `dzZona`), nunca junto al dedo ni en el centro de la pantalla: ahí solo sale el menú. La barra crece desde el valor de reposo: magenta hacia menos, azul hacia más.
