# Los actos: seis escenas de Doble para impresionar a un profesional

Lo pidió el usuario el 29-dic-2026, al ver las cabezas multiplicadas: «me parecen demasiado evidentes. Hay mucha cantidad de cabezas y un poco sin sentido artístico… deja los que has hecho y crea otros 6 mucho más complejos. Tu objetivo sería impresionar a un profesional que se dedique a hacer este tipo de secuencias».

**Lo que cambia respecto a la multitud:** casi siempre una sola cabeza. No se suman copias: a la cabeza le pasa algo, con una causa física, y la música decide cuándo.

| dlEsc | Acto | Qué pasa | Cómo |
|---|---|---|---|
| 8 | Porcelana | El bombo la agrieta y la luz sale por las grietas; al enfriarse se sueldan con oro. En el drop revienta a cámara lenta y dentro hay otra persona, al rojo, que se esmalta y pasa a ser la estatua | 60 celdas de Voronoi en 3D sobre la forma en reposo; el corte es exacto en cada píxel (`borde()`), con ruido que comparten los dos vecinos. Cada trozo, un dibujo con su giro |
| 9 | Velo | Una seda cae, se posa y deja ver los gestos. La música es el aire; el drop se la lleva | Tela de 128×128 en la gráfica (posiciones con memoria; muelles a 16, 8, 4, 2 y 1 nudos: así no se estira). Choca con un cubo de distancias de la cabeza viva |
| 10 | Látex | Caras que empujan una goma negra desde detrás | Superficie elástica con obstáculo (onda con freno); el obstáculo son las alturas de hasta 7 caras. Tensada se hace fina y deja pasar la luz |
| 11 | Tiempo | Cada altura vive en otro instante: al girar, se retuerce como mármol líquido. La luz del golpe también viaja con retraso | 64 instantes de la malla en una textura de capas; la normal se corrige con la fórmula de la torsión |
| 12 | Cubista | Cristales que te ven cada uno desde otra cámara; en el drop encajan en el retrato | 8 vistas en una textura de capas (512, 4 muestras); los cristales se cortan al azar y se dan la vuelta para cambiar de vista |
| 13 | Láser | Láminas de láser en humo que te cortan, con tu sombra tallada en el aire | Cada lámina es un plano: un solo corte por píxel, sin recorrer el humo. Sombra desde cada uno de los tres focos. A media resolución, y se amplía mirando la distancia |

| 14 | Granos | La cabeza hecha con los granos de Materia: se la lleva el aire, echa una melena de luz, cae como arena… y vuelve a formarse con tu gesto | `v2/granos.js`: el motor de `materia/motor.js` de verdad. 240 000 granos; la casa de cada uno es un punto de un triángulo de la piel y se vuelve a pintar en cada fotograma (`FS_C`). Programa propio `simc`: el grano atado va pegado a la piel y el suelto conserva su color |

**Planos** (`Planos` en `cine.js`): nueve encuadres con su movimiento. Con música cortan cada 8 golpes; sin música, cada 5-7 s. `dlPla` deja uno fijo. La idea sale del Long Movie de Cara 3D, que le gustó.

**Medido aquí** (sin gráfica): entre 51 y 80 MB de texturas a 1280×720; Cubista es el que más. Al cambiar de acto se devuelven las vistas de Cubista y la memoria de Tiempo (`libera`). Probado con cámara, sin ella, en vertical y en horizontal, y con cada contorno. **Sin probar: fotogramas en el S23 y en el portátil.** Los más pesados deberían ser Porcelana (corte por píxel) y Láser (humo).

Fallo que costó encontrar: en Cubista cada vista salía con el fondo de la siguiente. Al copiar de un búfer con muestras y volver a borrarlo en seguida, la copia se hacía después del borrado. Se arregla con `invalidateFramebuffer` justo tras la copia.

Miniaturas y capturas: `python3 v2/tools/doble/actos.py`.
