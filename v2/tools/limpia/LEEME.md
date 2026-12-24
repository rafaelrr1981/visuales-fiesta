# Repaso de código que ya no se usa

Hecho el 24-dic-2026 (se fueron las pantallas deslizantes antiguas, las listas de fichas ocultas de cada panel y un centenar de funciones sueltas).

1. `python3 v2/tools/limpia/archivos.py`: archivos que ninguna página alcanza, y fallos en la lista de `sw.js`.
2. `python3 v2/tools/limpia/pantalla.py`: ids, clases CSS y exportaciones que nadie usa. Los ids `p-…` y `phk_…` y las clases `m-…` se montan en el código: salen en la lista y están vivos.
3. Funciones y variables sin uso: copiar `v2/*.js` (menos `p3d*.js`, que son paquetes generados) a una carpeta aparte con `eslint` y `globals`, y pasar `no-unused-vars` y `no-undef`.
   **Repetirlo después de cortar:** `no-undef` avisa de lo que se ha dejado colgando.
4. Antes de dar por bueno el corte: comparar todos los paneles con la versión anterior y pasar todos los presets mirando la consola.

Trampas: quitar una función por su nombre leyendo «hasta la llave de cierre» puede llevarse medio archivo (mirar siempre cuántas líneas salen); y un elemento de una pantalla muerta puede seguir vivo (el
selector de archivos `#nvfile` lo usa «cambiar la fuente de una capa»).
