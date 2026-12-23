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

## Otras redes de profundidad (buscado el 23-dic-2026)

| Red | Qué da | Licencia | Dónde |
|---|---|---|---|
| Depth Anything V2 Small | buena por imagen, tiembla | Apache 2.0 | en el móvil (es la que usamos) |
| Video Depth Anything Small | estable, blanda | Apache 2.0 | hay un ONNX para navegador, pero a 154×266: poco |
| Video Depth Anything Large | muy estable y bien colocada, blanda en pelo y dedos | CC BY-NC 4.0 | Space oficial con ZeroGPU: es «Profundidad en servidor» (`palpito-nube.js`), solo la base; el detalle lo pone el móvil |
| Depth Pro 2 (Apple, nov-2026) | la más nítida y estable a la vez | **solo investigación** | hay Spaces de terceros. No se usa: unas visuales no son investigación |
| fal.ai (Video Depth Anything) | lo mismo que Large | permite uso comercial | 0,04 $ por segundo: unos 0,50 $ por clip de 12 s. Pendiente si hace trabajos pagados |

El Space pide 240 s de GPU por encargo y una cuenta gratis tiene 300 al día: sin clave no entra nunca y con clave salen uno o dos vídeos diarios. Probado aquí contra una copia local con Gradio 6 (mismas entradas y salidas, orden de los fotogramas exacto, cuota agotada); **contra el servidor de verdad, no**.

## Lo nuestro al lado de los vídeos (23-dic-2026)

Medido en el vídeo entero (canal más alto de cada píxel): oscuro, medio y lleno = 0,27 / 0,43 / 0,30 el nuestro; 0,27-0,33 / 0,42-0,48 / 0,20-0,28 los cuatro magenta. Cambio por segundo: 159 el nuestro, 108-196 ellos. El humo dejaba un cerco oscuro
alrededor de las manos y cabezas del fondo que en los vídeos no está: se recortó lo que puede salirse de la figura (`clamp(b - d, -.22, .03)`). `tools/palpito/escena/variantes.py` compara cambios del sombreador en los mismos momentos.
