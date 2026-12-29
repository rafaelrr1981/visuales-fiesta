# Multi (pestaña, 29-dic-2026)

Lo diseñó el usuario. Las cámaras de los amigos (capas de efecto con entrada `remote`) se turnan solas: **siempre se cambia una por otra distinta**.

- `multi.js` decide (sin pantalla: se prueba en node). `multi-pasos.js` son las transiciones; las comparte la Pila. `multi-worker.js` son los ojos del director. `multi-ui.js` es la pestaña y lo que se dibuja.
- **Qué se dibuja:** la cámara que está en el aire, la que va a entrar (se prepara 1,6 s antes, tres fotogramas, para que nunca entre en negro) y las capas fijas. La que se va se queda en su último instante. Nada más: con ocho amigos cuesta como con dos.
- **Capas fijas:** botón «Todas las capas»; cada una «No sale», «Detrás» o «Delante» (`L.muF` = `det` o `del`). Una cámara fuera del turno: `L.muNo`.
- **Un amigo que entra** estando en la pestaña o con Multi puesto recibe su capa sola, escondida (`visible: false`: Multi la dibuja igual) y con un preset de favoritos que trate la cámara, o uno de `MU_PRE`.
- **Orden:** si entra o se va alguien, el patrón se rehace para que todos salgan, salvo que el usuario haya tocado las casillas (`mio`).
- **Director:** a cada cámara, dos miradas a la imagen limpia. La primera cuenta a la gente; la segunda, 0,2 s después, mide el movimiento. Medido con siete bailarines: MediaPipe ve de una a tres personas en la imagen entera y seis mirando por mitades, así que por mitades mira cuando hay más de uno o están lejos. Una multitud muy apretada no la cuenta: ahí manda cuánta imagen se mueve (`man`). Como mucho mira un tercio del tiempo.
- **Caída de una cámara:** tres segundos sin imágenes, contados con el reloj de la app (`M.t` avanza como mucho 0,1 s por fotograma). Con el reloj de verdad, cada carga de un preset pesado daba a todas por caídas.
- En el móvil del amigo, el aviso «EN DIRECTO» sale solo en el que está en el aire (`rcFrame`).
- **Pruebas:** `tools/multi/prueba.py` (amigos pintados), `amigos.py` (conexión de verdad, tres móviles y el mando) y `director.py` (bailarines). Las transiciones solas, `tools/pasos.html`; sus capturas, `tools/miniaturas/pasos.py`.
