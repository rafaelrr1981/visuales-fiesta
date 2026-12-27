# Recinto (27-dic-2026)
Ocho imágenes del usuario (1000537240 a 254): plantas de arquitectura cuadradas en negro, oliva, lima, amarillo y crema sobre una trama de puntos. Pidió, **todo en vectorial y sin usar las imágenes**: pasar de unas a otras transformándose en orden
aleatorio, zoom de 3 a 5 veces que «se vaya generando hacia ese sitio», que al alejarse salga una vista más general, piezas «fluidas y animadas, no bloques estáticos: se autogeneran», y un botón que quite el morphing para que cada escena se forme sola de
manera creativa, «no siempre desde el último fotograma de la anterior».

**Medido.** Trama: puntos cada 6 px de 540 (8 en la primera). Simetría: 2, 5, 6 y 8, la del cuadrado entero; 1, dos espejos; 3 y 4, media vuelta; 7, espejo arriba-abajo. La imagen 4 parece un acercamiento de unas 4 veces a la 3: de ahí la escala entre recintos.
Píxeles que se apartan del calco: 0,1-0,2 % en 1, 2, 3, 4 y 8; 1,2 % en 6; 3,8 % en 5 y 7 (rayas de menos de 2 px y colas que se apagan poco a poco).

**Cómo funciona.**
- *Piezas* (`recinto.bin`, 36 KB): 384 plazas por cuadrante. Las de composiciones distintas están emparejadas por sitio, tamaño, color y capa (asignación óptima). Plaza vacía = el borde de la pieza más cercana: de ahí brota.
- *Todo se calcula en el vértice, sin estado*: una llamada por recinto con las piezas en su orden de pintado (`orden()` guarda uno por pareja y momento). Morphing: el borde que va delante corre más que el de atrás (se estira); primero un eje y luego el otro. El color pasa por el
  lima: de negro a crema sin pasar por el gris.
- *Aparecer* (`modo` 1-7): centro, bordes, semillas, línea de luz, trama, giro y capas. `pausa` decide cuánto queda de la vieja: a veces se cruzan, a veces hay negro.
- *Regenerarse*: cada pieza tiene su reloj en golpes; se recoge por su carril y vuelve con otra medida.
- *Zoom*: z entre 0,5 y 2,4 en el recinto actual; por encima se entra en la casilla que se mira y por debajo se sale al mayor. Todo depende del tamaño en pantalla, así que el cambio no se nota. `vecino()` cruza de un mayor a otro: tampoco hay fin a los lados. Lo que lleva 40 golpes sin verse se olvida.
- *Música*: historia del sonido de 256 pasos leída por anillos (`eco`): graves en los bloques, medios en las piezas largas, agudos en las menudas. Drop: sin graves se aleja y se apaga; al volver, estalla y se reconstruye.
- *Fluido*: el de Cordillera, con poca fuerza (0,22): más, y la arquitectura parece de goma.

**Coste** (aquí, sin gráfica): como Cordillera. Memoria: 10 MB. Probado: 73 niveles seguidos hacia dentro y 61 hacia fuera, paseos al azar, dedos de verdad en un navegador (pellizco, mantener y arrastrar), vertical y horizontal. **Sin probar en un móvil.**
