# Pila (menú ☰, 29-dic-2026)

La pidió el usuario: ir guardando con el disquete lo que le gusta y que la app lo pase sola.

- **Disquete:** toque = «Guardar proyecto» o «Añadir a pila»; mantener = guardar como. Se añade sin preguntar nada: el nombre es el del preset (se cambia dentro).
- `pila-ui.js` (`montaPila`). Decide `Orden`, que es el `Multi` de `multi.js` con otros tiempos (`R`); las transiciones son las de `multi-pasos.js`. Cada escena se guarda en el almacén de proyectos con `pila` = su orden: así sus vídeos y fotos no se borran, y `renderProjects` las salta.
- **El cambio, sin parones:** 4 s antes se hacen las capas de la siguiente (`capasDe`) y se dibuja fuera de la vista, una pieza cada 90 ms (`templaEscena`), hasta que da imagen. En el corte, la que se va queda en su última imagen (`Pasos.guarda`, que se acerca muy despacio si hay que esperar) y se pone la nueva (`ponEscena`). Con dos fotogramas buenos (`escenaDaImagen`) o a los 4 s, empieza la transición. La transición va al final del todo, antes del Mapping y de la nitidez.
- **Lo que no se toca:** las zonas del Mapping y los focos se quedan como estén, son del sitio y no de la escena. Una cámara, un vídeo o una cabeza que ya están puestos no se vuelven a abrir (`sigue` en `fuenteDe`).
- Con la Pila en marcha, Dope! no cambia de preset (sigue moviendo luz y energía) y no hay ningún proyecto abierto: si lo hubiera, «Guardar proyecto» lo machacaría con otra escena.
- **Director:** busca la escena cuya energía (`ENERGIA` del preset más sus capas) pega con la de la canción; en la subida prepara ya la del estallido (`fut`).
- **Memoria:** solo la escena que se ve y la siguiente. Medido con cinco escenas de cámara, vídeo, bailarines, cabeza y dos capas, tres vueltas: no crece.
- **Pruebas:** `tools/pila/prueba.py` y `tools/pila/casos.py`.
