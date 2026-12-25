# Memoria de cada motor (26-dic-2026)

Medido con `tools/rendimiento/memoria_motores.py`: cada motor solo, en una página recién abierta, a 1280×720. Aquí no hay gráfica ni WebGPU: **vale el orden, no la cifra exacta en el móvil**. Gráfica = texturas y búferes; proceso = JavaScript, hilos y redes de IA.
No incluye la red buena de profundidad (Depth Anything V2 Small), que en el móvil se suma en Materia y Foto 3D y aquí no se puede bajar, ni Cuerpo 3D (su modelo solo está en la web publicada; lleva el detector de cuerpo, manos y cara: contarlo entre los que más llenan).

| Motor | Total MB | Gráfica | Proceso |
|---|---|---|---|
| Motion Detect | 294 | 23 | 271 |
| Esqueletos y juegos (Cara) | 265 | 0 | 265 |
| Rayos X | 265 | 10 | 255 |
| Esculturas | 214 | 96 | 118 |
| Vector 3D | 193 | 37 | 156 |
| Manos | 192 | 4 | 188 |
| Cara 3D | 186 | 55 | 131 |
| Pálpito | 159 | 8 | 151 |
| Apariciones | 148 | 12 | 136 |
| Partículas | 112 | 82 | 30 |
| Materia | 101 | 92 | 9 |
| Rostro | 88 | 88 | 0 |
| Partículas3 | 78 | 78 | 0 |
| Lugares | 50 | 4 | 46 |
| Foto 3D | 49 | 49 | 0 |
| Anémonas | 48 | 48 | 0 |
| Mesa | 33 | 33 | 0 |

Los demás, por debajo de 30 MB.

**Qué se suelta solo:** los motores de `SUELTOS` (`memoria.js`), a los 40 s sin usarse; los detectores de personas (`mp-hilo.js`), a los 90 s. Cara 3D, Rostro 3D, Flor, Vector 3D y Partículas 3D **no** se sueltan.
**Una noche simulada** (`noche.py`, 149 cambios de preset al azar en 7 minutos): JavaScript de 56 a 75 MB y ahí se queda, gráfica como mucho 314 MB y 195 al parar, de 3 a 6 hilos, sin errores.
