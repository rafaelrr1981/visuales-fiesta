# Mapping

Lo que quiere el usuario (25-dic-2026): subir una foto de la pared, que una IA (no filtros antiguos) saque los bordes de los objetos y que esos trazados sean máscaras; escanear la pared con rayas («lo quiero sí o sí»); otra vía sin
escanear, con 4 esquinas; y dibujar a mano como siempre. Mantener más de un segundo un objeto, sobre los visuales, para girarlo, escalarlo y moverlo; más de un segundo una esquina, para moverla por libre. Igual en portátil y en móvil: la foto puede venir de
otro teléfono.

## Cómo lo hace MadMapper y qué hacemos nosotros
- Su *Space Scanner* proyecta una serie, la captura con una cámara fija (Sony, Canon o cualquier entrada de vídeo) y devuelve **una foto vista desde el proyector**, que pone de fondo para dibujar encima. Consejos suyos: cámara con más resolución que el
  proyector, exposición y enfoque manuales, llenar el encuadre y no mover nada.
- Aquí, lo mismo y tres cosas más: la IA traza los objetos, el vídeo puede ser de otro móvil y, si el proyector se mueve, las zonas se recolocan solas.
- No hay librería web que lo haga. OpenCV tiene `structured_light`, pero no en su versión web; `escaner.js` es propio y **da lo mismo que OpenCV en 20.000 puntos de 20.000** (`compara_cv.py`).

## Zonas y gestos (v108, diseño del usuario)
- Una **zona** son las piezas con el mismo `g`; comparten todo (`COMUN`) menos la forma, y su marco `q` es el de todas juntas: por eso «Encajar» reparte una sola imagen entre todas. `g` es siempre el `id` de una de sus piezas.
- Elegir una zona que enseña la escena e ir a Preset le hace una copia propia; si al volver no se ha tocado nada, vuelve a la escena (`auto`).
- La luz del borde tiene un reloj por velocidad (`fs`): las zonas con la misma velocidad van a la vez y el barrido cruza la pared entero. Lo guardado antes de la versión 2 abre con los bordes apagados.
- «Mantener» espera al siguiente fotograma antes de actuar: así un aparato atascado no confunde arrastrar con mantener.

## Escáner (`escaner.js`)
- Código Gray con su inversa, franja mínima de 4 px a 1920: 9 + 9 bits × 2 = 36 imágenes. La casilla se afina con un plano ajustado a sus vecinas (la rejilla deja medio escalón que se va al promediar) y sin cruzar los saltos del relieve.
- Las rayas se dibujan **en el mismo lienzo que los visuales**: da igual el camino hasta el proyector (cable, ventana, escalado, WebRTC).
- La foto de la pared es la media de todas las franjas: luz pareja y sin ruido.
- En directo no hay tiempos fijos: se enseña una raya, se espera a que la cámara la vea y se quede quieta, y se pasa a la siguiente. La miniatura con la que mira toma puntos sueltos, no medias: promediando, una raya fina y su inversa son el mismo gris.
- En vídeo, `cuadra()` busca la serie por la luz (negro-blanco-negro) y la afina con los cambios.
- Medido en una sala simulada en 3D (`sala.py`: proyector y cámara en sitios distintos, relieve de −10 a +18 cm, sombras, ruido, enfoque):

| Caso | Cubre | Error en la cámara (mitad / 95 %) |
|---|---|---|
| Cerca del proyector | 99,5 % | 0,06 / 0,79 px |
| A un metro, girada (no ve la parte de abajo) | 82,8 % | 0,06 / 0,74 px |
| Vídeo con la sala medio iluminada y desenfoque | 99,5 % | 0,12 / 0,73 px |
| Vídeo malo: 24 por segundo, poca luz, muy comprimido | 81,8 % | 0,17 / 0,91 px |

- Dentro de la app, con una cámara simulada que mira lo que se proyecta (con retraso): 20 s y los 7 objetos en su sitio.

## IA (`objetos.js`, `contornos.js`)
- MobileSAM: 45 MB, una sola vez. Se eligió porque está en npm (así aquí se prueba lo mismo que se publica) y es Apache 2.0. EdgeTAM, algo mejor y más pequeño, solo está en Hugging Face: es el recambio natural si hace falta.
- La IA da el borde en una rejilla de 256 (a 1920, 7,5 px por casilla) y redondea las esquinas. `traza()` lo parte en rectas y curvas, busca cada recta en la foto con todos sus puntos a la vez y saca las esquinas del cruce de las rectas.
  Error: 1 a 1,5 px con el objeto visto de cerca (`acerca()`, que vuelve a mirar solo su zona).
- «Buscar todo»: toques en rejilla, saltando lo ya encontrado y la pared; después, el punto más hondo de cada mancha que queda. Se descartan las manchas partidas en trozos (a veces une dos objetos parecidos: así se perdía la flecha).
- La gráfica se usa solo si acierta con una pared de prueba (ONNX Runtime ya dio convoluciones malas con WebGPU). Si se atasca 30 s, se pasa al procesador y se recuerda (`mapSinGpu`).

## Recolocar (`registra.js`)
Se comparan la pared vieja y la nueva (perspectiva de 8 números, de grueso a fino) y a cada zona se le busca su sitio exacto, porque lo que tiene relieve se desplaza distinto. Con el proyector movido 220 px, quedan entre 0,3 y 6 px.

## Sin comprobar todavía
- Con un proyector y una pared de verdad: ni el escaneo ni el ajuste.
- La IA con la gráfica (WebGPU): aquí no hay, y por software no termina. En el S23, cuánto tarda.
- Qué hace la cámara del S23 al bloquear exposición y enfoque.
- La ventana del proyector con dos pantallas reales y su permiso de Chrome.

## Pruebas
`v2/tools/mapa/LEEME.md`.
