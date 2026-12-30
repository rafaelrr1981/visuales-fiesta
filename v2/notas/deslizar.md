# El menú de deslizar, medido del original (29-dic-2026)

Vídeo 1000530106 del usuario (Snapseed, herramienta de puntos; 848×480, 30 s, unos 20 fotogramas por segundo). El usuario: «sigue apareciendo a veces en la parte alta centrado cuando debería aparecer donde tocaste»; «una vez que has movido a izquierda y derecha, si han pasado pocos segundos y mueves arriba y abajo, debería reactivarse el menú»; «me gusta que solo aparece resaltada la primera letra; solo se lee el parámetro en el que estás».

| Qué | Original (medido) | Aquí |
|---|---|---|
| Lo que queda en pantalla en reposo | un círculo azul con la inicial del ajuste | igual, 6 s; luego se va |
| Dedo ↕ | sale de golpe (un fotograma, sin fundido) una tira oscura y estrecha de círculos grises con la inicial de cada ajuste | igual |
| Qué se lee | solo el nombre del elegido, a su lado | igual, y su valor |
| Movimiento | el elegido no se mueve del sitio; la tira corre por detrás y sigue al dedo **uno a uno**, sin saltos | igual; con un empujón rápido corre algo más, porque aquí hay hasta 50 ajustes y allí 4 |
| Separación | 31 px de vídeo ≈ 30 px de móvil; círculos de 20 y 24 | 30, 20 y 30 |
| Al levantar | la tira se va en uno o dos fotogramas; queda el círculo | igual |
| Dedo ↔ | no sale la tira; el valor llena un anillo alrededor del círculo: magenta hacia menos, claro hacia más | igual |
| Sensibilidad ↔ | recorrido entero en un 92 % del ancho de la pantalla | 91 % (ya estaba así) |
| Volver a elegir | cualquier dedo ↕, en cualquier sitio, en cualquier momento | mientras se vea el círculo |

**Dónde sale (cambiado por el usuario el 29-dic-2026, después de probarlo junto al dedo):** un toque en cualquier sitio lo abre en el **centro de la pantalla**, con la **primera opción** marcada, y ahí se queda mientras se elige y se cambia. Los gestos sin menú sí salen junto a los dedos.

**Hacia dónde se baja:** la tira sigue al dedo, como en el original: subir el dedo baja por la lista. Recién abierta, en la primera opción, bajar el dedo no llevaría a ninguna parte, así que también baja por la lista; el sentido con el que se empieza vale hasta el toque siguiente (`sen`).

**Lo que se hace distinto, a propósito:** el valor va junto al círculo, no arriba.

**Por qué salía arriba:** era otro recuadro (`#ghud`), el de los gestos sin menú. Al acabar un ajuste el menú se cerraba y solo el dedo ↔ lo volvía a coger; un dedo ↕ cambiaba «cantidad» y salía ese recuadro. Ya no existe: velocidad, cantidad, pellizcos y giros usan el mismo círculo junto a los dedos (`avisa()`).

Mientras el menú está a la espera (`sigue()`), un pellizco con dos dedos funciona: solo se descarta el dedo que lleva medio segundo quieto o está en el borde (la mano que sujeta el móvil).

Prueba con dedos de verdad, en vertical y horizontal: `python3 v2/tools/gestos/menu.py`.

## Sensibilidad y lo que no sale (30-dic-2026)
El usuario pidió el doble «o un poquito más» al subir y bajar el dedo: la tira corre 2,2 veces lo que el dedo (`SENS` en `deslizar.js`; vale para la app, el mando y Materia). También quitó del menú temperatura, tono, saturación y contraste, en todos los presets: los de la imagen salen de `SNAP_IMG` y los de cada familia con esos nombres los quita `SNAP_FUERA` (`app.js`). Los que solo se parecen («Tono de estela», «Contraste de profundidad») se quedan. En el panel siguen todos.
