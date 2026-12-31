# Miniaturas y capturas de opciones

Los guiones trabajan en `/tmp/nv/` con un servidor en la raíz del repositorio (`python3 -m http.server 8765`) y Chromium por Playwright.

1. `lista_op.py` recorre todos los presets y apunta en `dd.json` cada grupo de opciones (id, textos y un preset donde se ve). `ctx.json` = con qué preset se captura cada grupo.
2. `capturas.py op [grupo…]` y `capturas.py pre [parte del nombre…]`: 320×240 con música inventada. Entorno: `TEST` (imagen de entrada; nunca personas reales), `JS` (código que se ejecuta al poner cada preset, p. ej. para dejar un motor en un estado), `W0`/`N0`/`W1` (espera), `SAL` (carpeta), `EUN` (granos de Esculturas).
3. `aweb.py` las pasa a `v2/opts/<id>-<opción>.webp`; `especiales.py` y `dibujos.py <opts> <thumbs>` hacen las que no se pueden capturar (juegos de Esqueletos, accesorios, quién decide…).
4. `lista.py` rehace `v2/optfiles.js`. **Opción nueva = captura nueva + `lista.py`.** Si cambias una captura que ya existía, sube el número de `visuales2-opts-N` en `v2/sw.js`.

`prueba-nuevos.html` dibuja un mundo de «Nuevos» avanzando el reloj a mano: `va({ nvFx: 2 }, segundos)`.
