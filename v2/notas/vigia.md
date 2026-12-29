# Los Vigías (Doble, `dlEsc` 15-17) · 29-dic-2026

Código: `vigia.js`. Salen del vídeo 1000538507 del usuario. Lo pidió «de la mejor manera posible» y con atención especial a lo que rodea la cabeza.

**Lo que fijó el usuario:** la duración de la escena y lo despacio que gira la cabeza, como en el vídeo · **ojos blancos, sin mapear** · cabeza en 3D con tu cara encima **si se quiere** y con la transparencia que se elija
(`dlFoto` + `dlFotoA`) · cabeza muy modificada, con sus protuberancias · otros dos de la misma familia, muy distintos a la vista.

**Las tres especies** (una fila de `ESPECIES` cada una): Vigía (la del vídeo), Custodia (de día, halo de ojos) y Abisal (bajo el agua). Lo que las hace familia: ojos blancos, piel de parches que cambian de color uno a uno,
tentáculos vivos, ojos ajenos que miran y un campo de alfileres. Una especie nueva = otra fila.

**Reglas**
- Una sola toma: la cámara da una vuelta cerrada en `dlVuel` segundos (70 de serie) y acaba donde empezó. Nada de cortes.
- La cabeza sigue poco a la persona (`dlSig` 0,35); el gesto, entero.
- Los ojos no llevan nunca la foto, ni con la transparencia al máximo.
- Todo es por fórmula en el vértice: ni mallas ni imágenes. Los tubos son curvas de 32 puntos que mueve JavaScript.
- `dlVueU` (0-1, no sale en el panel) fija la fase de la vuelta: solo para pruebas y capturas.

**Probado:** las tres en varias fases, en vertical y en horizontal, con la foto al 100, 60, 30 y 0 %, sin errores de WebGL (gráfica simulada). **Sin probar:** su soltura en el S23 y en el portátil.
