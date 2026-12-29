# Circuito, Un solo hilo y Láminas (Cuerpo 3D, 29-dic-2026)

El usuario mandó el vídeo 1000538503 y pidió: el mismo preset en vectorial con nuestro cuerpo 3D y, después, otras dos versiones «similares pero completamente distintas», que sorprendan a alguien con veinte años de oficio.
Son los estilos 4, 5 y 6 de `cuEstilo`. `cuerpofx.js` pone el cuerpo, la marioneta, el destino con 4 muestras y el acabado (`propio()`); `automata.js` tiene Circuito y lo común; `hilo.js` y `laminas.js` se cargan al elegirlos.

## Qué se midió en el vídeo
- 720×1280, 30 fps, bucle de 17 s. Cámara quieta: ojo a 1,57 m, a 4,77 m, 32,4° de alto, mirando 6,9° hacia abajo.
- Tres aros planos de 0,945 m de radio a 0,03, 1,00 y 1,98 m. Las seis alturas en la imagen cuadran con esas medidas (razón delante/detrás de 1,49 en los tres).
- Dos tentáculos en aro del mismo radio, a 1,47 y 0,56 m, 10 cm de grueso; una vuelta cada 17 s, y ondulan.
- El cuerpo es laca negra: se ve por las costuras (se juntan de tres en tres), las bolas de las articulaciones con marcos cuadrados y los reflejos rotos: azul arriba, rojo en las piernas, blancos pequeños.
- Los laberintos son curvas a igual distancia de unas pocas figuras (marcos, flechas, hexágonos, barras). Con eso (`lab()`) salen solos los marcos unos dentro de otros y los empalmes a inglete.
- Racimos de 3 a 8 bolas del mismo color que salen de lo que se mueve deprisa.

## Un solo hilo
Una línea continua, unos 200 m en el cuerpo y 78 de reserva en la bobina. El largo no cambia nunca: lo que se suelta del cuerpo aparece en el aro. `camino()` mide el radio de la piel por tramo, altura y ángulo, y enrolla; cada punto lleva los pesos de su vértice más
cercano. La gráfica mueve los puntos una vez (transform feedback) y se dibujan en cinta. La luz es la de la seda: depende de hacia dónde va el hilo, no de la piel. El cuerpo negro que tapa lo de detrás se recorta por el metro de hilo que lo cubre.

## Láminas
Slit-scan de verdad, en 3D: se guardan 112 posturas (60 por segundo) y cada altura lee la suya. Color = cuánto tiempo hace. Las tapas no son malla: donde falta piel se sigue la mirada hasta el plano de corte (el miembro se toma como un cilindro) y se pinta ahí la sección. Las ondas del
suelo son curvas a igual distancia del cuerpo. Una mano muy rápida se estira: es el efecto, pero se frena con algo de la altura en reposo.

## El bailarín (`danza.js`)
Los bailes de Gente (AIST++, CC BY 4.0) salen como los 33 puntos de la cámara y los mueve la marioneta de siempre. Vale para todos los estilos y para la fuente «Cuerpo 3D»: mando «Quién lo mueve» (`cuQuien`). Sin cámara no se cargan los detectores.

## Memoria
Medido con `memoria_motores.py`: Circuito 73 MB, Un solo hilo 78, Láminas 70 (Arcilla, con sus detectores, 294).

## Probar
`python3 v2/tools/automata/maniqui.py` + `construye.py` hacen un cuerpo con anatomía para trabajar aquí (el de verdad solo está en el despliegue; no subas nunca `lib/body/cuerpo.bin.gz`). `mira.py` saca fotogramas sin abrir la app y `capturas.py`, las miniaturas.
