# Rendimiento
**Antes de cada publicación:** `python3 revisa.py --cambios`. Sale con error si algo empeora (✗ no se publica, · se mira). `--todo` = todos los presets (unos 35 min aquí, en dos procesos); `--vistas` = uno por motor; `--solo 'regex'`; `--base` = juzgar contra `rendimiento.json`; `--guarda` = lo medido pasa a ser la referencia (tras un cambio a propósito o presets nuevos); `--junta a.json b.json` = juzga trozos (lo usa la acción de GitHub).
Lo que sale mal se mide otra vez, con más calma, antes de darlo por malo; los ms se corrigen con lo rápida que es cada máquina (varían el doble). La referencia guarda el tope de las pasadas (`--recoge`; con `--nueva` empieza de cero, tras aligerar algo).
Qué cuenta: `mp` = megapíxeles pintados (con la pantalla a 300×534: vale para comparar, no es lo del móvil), `vert` = miles de vértices, `subMp` = megapíxeles subidos, `lee` = lecturas que paran el dibujo, `crea`/`comp` = imágenes y programas creados en marcha, `red` = veces que trabaja la red de profundidad, `mira` = si alguien la usa, `luz` = brillo (0 = negro). `ms` solo compara en la misma máquina.
`deja.py [vista]`: memoria antes y después de pasar por cada familia, y qué módulos compartidos siguen vivos.
`mitades.py`: la red de profundidad partida en dos da lo mismo que entera.

## Comparar dos versiones de la app
1. `git worktree add --detach /tmp/ver/<commit> <commit>` y `ln -s <repo> /tmp/ver/hoy`; en cada una, los enlaces de `v2/` (`model.json`, `weights.js`, `third_party`). Servidor: `cd /tmp/ver && python3 -m http.server 8790`.
2. `python3 mide.py <commit>,hoy '["Vec","Filamentos","Circuito"]'`: ms de procesador, dibujos, pantallas pintadas, subidas y **lecturas** por fotograma. Aquí no hay gráfica: los fotogramas por segundo solo sirven para comparar entre versiones.
3. `python3 memoria.py`: memoria de la gráfica al pasear por las familias, la que queda después y si todo vuelve bien.

4. `todos.py`: todos los presets uno a uno (errores, negros, paradas). `memoria_motores.py`: cuánto ocupa cada motor. `noche.py [minutos]`: cambia de preset sin parar y mira si algo crece y no baja.

**Lo aprendido (25-dic-2026).** Un `readPixels` directo en el bucle para la app entera: pídelo con un `PIXEL_PACK_BUFFER` y recógelo en otro fotograma (`mapa.js`, `lienzo.js`, `circuit.js`). Un motor nuevo va en `SUELTOS` (`memoria.js`) o no soltará nunca su memoria.
`self.__justo` (0, 1 o 2) dice si el aparato no llega: los motores caros aligeran con él.
- `suelta.py [regex]`: cuánto ocupa cada motor al usarlo, al dejarlo y al volver, cuánto tarda en volver a verse y si la imagen sale parecida. `suelta_casos.py`: los casos difíciles (la cabeza como fuente, un clip de Rostro 3D, partículas a medio cargar, capas, la gráfica perdida); tiene que acabar en 0 fallos.

- `perfil.py 'Preset A|Preset B' [cámara.mjpeg] [segundos]`: en qué función se va el procesador en cada fotograma.
- `ritmo.mjs [otro ritmo.js]`: el gobernador con aparatos simulados.
- `enumera.py [regex]`: motores que copian o recorren los mandos enteros (los perderían).
