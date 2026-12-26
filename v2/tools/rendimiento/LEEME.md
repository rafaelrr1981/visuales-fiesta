# Rendimiento: comparar dos versiones de la app
1. `git worktree add --detach /tmp/ver/<commit> <commit>` y `ln -s <repo> /tmp/ver/hoy`; en cada una, los enlaces de `v2/` (`model.json`, `weights.js`, `third_party`). Servidor: `cd /tmp/ver && python3 -m http.server 8790`.
2. `python3 mide.py <commit>,hoy '["Vec","Filamentos","Circuito"]'`: ms de procesador, dibujos, pantallas pintadas, subidas y **lecturas** por fotograma. Aquí no hay gráfica: los fotogramas por segundo solo sirven para comparar entre versiones.
3. `python3 memoria.py`: memoria de la gráfica al pasear por las familias, la que queda después y si todo vuelve bien.

4. `todos.py`: todos los presets uno a uno (errores, negros, paradas). `memoria_motores.py`: cuánto ocupa cada motor. `noche.py [minutos]`: cambia de preset sin parar y mira si algo crece y no baja.

**Lo aprendido (25-dic-2026).** Un `readPixels` directo en el bucle para la app entera: pídelo con un `PIXEL_PACK_BUFFER` y recógelo en otro fotograma (`mapa.js`, `lienzo.js`, `circuit.js`). Un motor nuevo va en `SUELTOS` (`memoria.js`) o no soltará nunca su memoria.
`self.__justo` (0, 1 o 2) dice si el aparato no llega: los motores caros aligeran con él.
- `suelta.py [regex]`: cuánto ocupa cada motor al usarlo, al dejarlo y al volver, cuánto tarda en volver a verse y si la imagen sale parecida. `suelta_casos.py`: los casos difíciles (la cabeza como fuente, un clip de Rostro 3D, partículas a medio cargar, capas, la gráfica perdida); tiene que acabar en 0 fallos.
