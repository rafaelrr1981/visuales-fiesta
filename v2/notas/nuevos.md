# Nuevos · veinte vídeos, veinte mundos (22-dic-2026)

Todo sale de fórmulas o de simulaciones pequeñas: no hay vídeos ni imágenes. `nvFx` = el orden de `NV` en `v2/nuevos.js`.

| nvFx | Preset | Vídeo | Qué es | Cómo está hecho |
|---|---|---|---|---|
| 0 | Pliegues | 1000534341 | láminas verdes que se cortan, hojas de canto, cuadraditos | 6 capas con borde de ruido, `nuevos1` |
| 1 | Rayas | 1000534339 | blanco y negro exactos, casi siempre poco | 9 figuras, una cada dos golpes |
| 2 | Estallido polar | 1000534337 | código de barras en un cuerpo de revolución que estalla | malla de 144×90 desde `gl_VertexID` |
| 3 | Coral gemelo | 1000534330 | crece con simetría, puntas rosas | colonización del espacio en la CPU, una vez por semilla |
| 4 | Telar | 1000534274 | se teje una figura; hilo rojo, lanzadera y signos | sarga por celdas |
| 5 | Planeta de polvo | 1000533052 | líneas de arena de luz sobre una esfera | puntos por anillos + polvo de oro |
| 6 | Maraña | 1000533803 | hilo rosa que no se cruza, cubos lila | nivel cero de ruido por octavas |
| 7 | Circuito de plasma | 1000533805 | pistas a 45° y bola con anillos | segmentos + metabolas |
| 8 | Máquina de hielo | 1000533760 | cristal cian reflejado en su eje | plegado del plano |
| 9 | Piedras | 1000534335 | red de Voronoi, rocas talladas, curvas de nivel | Voronoi por recorte en la CPU |
| 10 | Fragmentos | 1000533056 | recortes de cuatro dibujos vistos por una lente | rejilla de triángulos |
| 11 | Agujas | 1000531977 | campo de varillas con sombra | 104×104 varillas |
| 12 | Dibujo anotado | 1000531967 | tinta que se organiza sola, medida con números | Gray-Scott |
| 13 | Costillas de oro | 1000532490 | canales rojos y pan de oro a cuadros | 4 niveles de cuadros |
| 14, 15 | Polvo y bloques, Polvo cian | 1000532241, 1000532239 | el cuadro partido, cada trozo con otra vista de la nube | la misma nube con recorte (`scissor`) |
| 16 | Radiografía de árboles | 1000531554 | seis árboles transparentes, del costado a la copa | ramas recursivas, luz sumada |
| 17 | Escáner | 1000531551 | tela de puntos con etiquetas | 150 líneas × 1000 puntos |
| 18, 19 | Enjambre, Mosh azul | 1000531543, 1000531767 | la imagen se copia a sí misma a cuadros | realimentación con emisores |

Reparto común: graves = lo grande (abrir, crecer, saltar), medios = lo que fluye, agudos = chispas y detalle. Las bandas empujan **fases** (`F`), así nada vuelve atrás. `sub` es el golpe de cada compás, suavizado.
Los puntos se reducen en pantallas con menos píxeles (`lado()`). Para verlos sin abrir la app: `v2/tools/miniaturas/prueba-nuevos.html?w=360&h=640` y `va({ nvFx: 3 }, segundos)`.
