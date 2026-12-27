# De una imagen de cuadros a piezas (v2/recinto.bin)
En una carpeta con `g1.png` … `g8.png` (1080×1440) y estos archivos (Python con numba, scipy y Pillow):
1. `saca.py` quita la trama de puntos, agrupa los colores y cubre cada mancha con los rectángulos que más tapan, de atrás hacia delante; quita los que no se echan de menos y repasa lo que falta (`piezas.json`, `piezas.png` = comparación). Las composiciones con la simetría entera se calcan por octavos.
2. `hornea.py ../../recinto.bin` empareja las piezas de unas composiciones con las de otras y las guarda.
`capturas.py` hace las miniaturas y las capturas de las opciones con `tools/miniaturas/prueba-motor.html` (servidor en la raíz del repositorio, puerto 8765). Las imágenes son del usuario y no van en el repositorio.
