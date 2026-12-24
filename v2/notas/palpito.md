# Pálpito: luz que viaja por la profundidad

Medido el 23-dic-2026 en seis vídeos del usuario (1000535276-279, magenta, 720×960; 284 y 285, rojo, 1280×720; 30 fps, 7-10 s, sin sonido). Los vídeos no van en el repositorio.

**Qué es:** cada punto recorre siempre la misma vuelta de color; lo único que cambia es *cuándo*, y ese cuándo es su profundidad. `color = vuelta(t / P - profundidad · k)`. El mapa de fases sacado píxel a píxel
es un mapa de profundidad perfecto. La ola va de lo cercano a lo lejano. La elegancia no está en la curva: está en la calidad y la continuidad de la profundidad.

| | Medida |
|---|---|
| Vuelta (P) | 2,4 a 4,0 s: 2,47 · 3,33 · 3,97 · 3,27 · 2,40 · 3,60 |
| Velocidad | constante, sin tirones (en 278, desvío de 0,013 vueltas); el latido sale de la forma de la onda, no de acelerar |
| Encenderse / con luz / apagarse | 0,23 / 0,38 / 0,18 de vuelta: **sube más despacio de lo que baja** (285: 0,22 / 0,50 / 0,21) |
| Profundidad total de la escena | 0,35 a 0,95 vueltas: nunca se ven dos olas enteras a la vez |
| Relieve dentro de una cabeza | 0,1 a 0,2 vueltas: el centro (más cerca) se apaga antes que el borde y queda un contorno de neón |
| Oscuro | magenta: nunca negro (máximo de canal 20-25 de 255, violeta al entrar y granate al salir); rojo: 3-10, casi negro |
| Imagen | sin grano ni textura de la foto; pelo, dedos y pliegues salen de la propia profundidad; las personas se mueven muy despacio |

Vuelta magenta (1000535279), 16 pasos desde el máximo, RGB: 250,34,228 236,20,186 165,13,112 84,8,54 41,5,28 24,3,17 22,3,17 24,4,22 28,5,29 36,6,39 51,8,53 84,11,81 143,17,125 200,19,166 235,21,199 248,31,226

Vuelta roja (1000535284), igual: 244,16,3 231,13,3 195,9,3 151,5,5 105,2,7 64,1,6 31,0,3 13,0,1 10,0,1 17,0,2 37,0,4 67,1,6 103,1,7 148,5,6 190,8,4 229,12,3

**Consecuencia para el motor:** la ola es barata y va en directo, con música y colores cambiables. Lo caro es la profundidad: se calcula una vez por vídeo, con los fotogramas vecinos para que no parpadee, y se guarda.
Idea del usuario: grabar con la luz del flash fija. Se probó a corregir la profundidad de la red con la caída de la luz y **empeora** (error 3,96 % → 4,82 % con la escena de prueba): entre una camiseta blanca y una negra hay más diferencia que entre uno y tres metros. Así que la luz solo sirve para lo que sí hace bien: imagen limpia, sin ruido ni gente movida, y perfiles claros contra un fondo oscuro. Siempre continua, nunca intermitente.

## El motor de vídeo (23-dic-2026, segunda versión)

El usuario probó la primera con un vídeo suyo (cuatro segundos, cámara en mano, gente y un velo transparente): 10 fotogramas por segundo, bordes que vibraban y aspecto «vectorial». Las causas, medidas con ese vídeo:

- **Aspecto vectorial:** la profundidad sola es así. Con Depth Anything V2 Small (518 y 924 px), Video Depth Anything Small y Depth Anything 3 Large (670 MB) las personas salen lisas: ni ojos, ni pelo, ni pliegues. En los vídeos de referencia el detalle es relieve que mueve la ola. Ahora sale de la imagen, a tres tamaños (3, 9 y 26 px a 1280), comparando cada punto con la media de lo que está **a su misma profundidad** (filtro guiado por la profundidad), así que no deja halos en las siluetas.
- **Bordes que vibraban:** (1) un fallo nuestro: el movimiento de RIFE se leía por planos y viene por píxel; (2) una red que mira cada fotograma por separado (temblor en los cuerpos, 2,64 %; con Video Depth Anything, 1,37 %); (3) al pasar de una profundidad a otra, el borde recorría todos los colores de en medio y dejaba una raya que parpadeaba.
- **10 fotogramas:** se dibujaba en directo. Ahora es un MP4.

| Red | Qué da | Licencia | Se usa |
|---|---|---|---|
| Video Depth Anything Small | quieta, bien colocada, lisa. 58 MB | Apache 2.0 | sí, en el móvil |
| Depth Anything 3 Mono Large | no se inventa huecos, bordes algo blandos. 670 MB, 40 s por fotograma en nuestro procesador | Apache 2.0 | no: no da más detalle y pesa mucho |
| Video Depth Anything Large | la misma familia, mayor | CC BY-NC 4.0 | se quitó: pedía servidor, cuenta y no valía para trabajos pagados |
| Depth Pro 2 (Apple, nov-2026) | la más nítida | solo investigación | no se puede |


## La tercera versión, la aprobada (24-dic-2026)

El usuario rechazó la segunda: «parece el antiguo efecto emboss relieve… solo quiero los detalles volumétricos de la profundidad, de caras, nariz y demás… los bordes siguen tintineando». Tenía razón: el relieve salía del brillo de la imagen.

- **Dónde estaba el volumen:** la red sí esculpe caras, manos y orejas si se le enseña un trozo de media altura de la imagen. En la escena entera, una cara ocupa cuatro fichas de la red y sale lisa. La misma red que ya se descarga sirve para las dos cosas (comparada con Depth Anything V2 en los mismos recortes: igual). MoGe-3 (757 MB, 49 s por mirada) da normales preciosas, pero no cabe en un móvil.
- **Fundir:** cada mirada se pone a escala de la escena con un ajuste robusto y aporta solo lo que va por debajo de 44 píxeles (las anchas) o 26 (las cercanas). Si la mirada no ve algo que la escena sí ve (un globo que entra por la esquina), su peso cae a cero; antes dejaba un cerco.
- **Bordes quietos:** (1) cada instante es la media de sus vecinos (±5 fotogramas) llevados por el movimiento; por separado la altura de cada zona, con pesos muy suaves, y la forma, solo donde la imagen coincide: juntas, las diferencias de altura entre claves dibujaban manchas; (2) fotogramas reales e inventados se calculan igual, así que no hay alternancia; (3) la luz se integra en cada píxel con una tabla sumada: una silueta de un píxel que cruza media ola no parpadea; (4) se quita el pulso de la cámara.
- **Volumen que se lee como volumen:** la ola va por la profundidad y, dentro de cada cuerpo, por su forma ampliada y con el contraste igualado (una cara lejana tiene tanto relieve como una cercana). Lo que mira de lado cae hacia el violeta. No hay luz direccional: eso era el emboss.

| Aceleración del borde siguiendo su movimiento, px a 1280 | mediana | percentil 90 |
|---|---|---|
| Rechazada | 1,30 | 3,80 |
| Aprobada | 0,83 | 2,45 |
| Referencias 276 / 278 / 284 | 0,82 / 0,52 / 0,31 | 3,03 / 1,40 / 0,68 |
