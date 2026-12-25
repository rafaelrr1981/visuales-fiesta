# Motion Detect · qué se sabe (25-dic-2026)

**El bloqueo con Aura** (lo mandó el usuario con una captura del S23 Ultra: el nombre ya decía «Aura», el panel «procesador, 322 ms» y detrás seguía la imagen del preset anterior).
Había tres cosas a la vez:

1. *El detector se ejecutaba en el hilo del dibujo.* Con el procesador, 322 ms por fotograma de cámara en su móvil: la app no atendía ni los dedos. Ahora va en otro hilo: `mp-hilo.js` (`DetectorHilo`, con la misma forma que
   `Detector` de `skel.js`) y `marioneta-worker.js`, que comparte con Cuerpo 3D. Prueba primero la tarjeta gráfica y, si no arranca, tarda más de 30 s o se lleva los gráficos de la app, usa el procesador y lo recuerda 7 días
   (`vf2.mpHilo`). Si tampoco, vuelve al de antes.
2. *Un efecto que falla congelaba la app.* El error cortaba el fotograma entero y se repetía en cada uno. Rompiendo Aura a propósito sale su captura, igual. Ahora `Renderer.drawScene` lo recoge: a la tercera se queda en negro, avisa
   con el motivo (`Renderer.fallo`, `vf2.fallo` guarda el texto y la gráfica) y lo vuelve a probar a los 20 s o al cambiar de preset.
3. *La red de profundidad trabajaba para nada* en Aura, Esfera, Manos y Rayos X. `SIN_HONDO` (`render.js`): ya no se calcula ahí, salvo con franja de enfoque o con Mosh. Medido aquí, sin gráfica: Aura pasa de 1,7 a 8,8 fotogramas por segundo.

**Falta saber por qué no se dibuja Aura en su Adreno**: aquí va bien, sola, en una capa y con cámara. El aviso nuevo lo dirá. Es la única familia, con Partículas3, que simula con transform feedback; si el fallo es ese programa
(`VS_SIM`), la salida es pasar la simulación a texturas.

Los detectores que siguen en el hilo del dibujo (Esqueletos, Manos y Rayos X) ya no pueden ocuparlo todo: tras una mirada de más de 45 ms descansan el doble (`Detector.puede()`). Lo siguiente es que usen también `DetectorHilo`.

**Idea del usuario, hablada y pendiente de su visto bueno:** meter en Motion Detect todo lo que usa el cuerpo, en cinco fichas (cuerpo entero, silueta, esqueletos, manos, cara), y «Efecto en: todo · solo las personas · solo el
fondo» para cualquier preset, con la máscara de personas que ya existe. Antes, un detector común.

Pruebas: `v2/tools/motion/` (`aura.py`, `aura.py --roto`, `hilo.py`, `capas.py`).
