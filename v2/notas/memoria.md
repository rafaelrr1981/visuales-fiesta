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

Los demás, por debajo de 30 MB (Cordillera, 19; Recinto, 10).

**Qué se suelta solo (desde v115):** los motores de `SUELTOS` (`memoria.js`), a los 40 s sin usarse, y Partículas 3D a los 90 (arranca más despacio); los detectores de personas (`mp-hilo.js`), a los 90 s. Medido con `suelta.py` (MB de gráfica: antes de abrirlo → usándolo → al soltarlo):

| Motor | Antes | Usándolo | Suelto | Al volver |
|---|---|---|---|---|
| Cara 3D | 53 | 108 | 53 | al momento |
| Rostro 3D | 53 | 62 (antes 141: reservaba las 120 imágenes del bucle aunque no hubiera clip) | 53 | al momento |
| Flor | 53 | 82 | 53 | al momento |
| Vector 3D | 53 | 91, y 84 más de su Worker | 53 | al momento (se guarda la última figura) |
| Partículas 3D | 53 | 135 | 53 | vuelve a arrancar |

- La cabeza en sí (malla, pelo y textura, 30-45 MB de JavaScript) se queda: la comparten Cara 3D, Esculturas y Vector 3D y rehacerla tarda.
- No se suelta nunca: lo que se está usando (también en otra capa o como fuente) ni un clip grabado en Rostro 3D, que es del usuario.
- Mientras un motor arranca, la imagen anterior se va apagando (`Renderer.aguarda`) y Dope! espera a que esté listo.
- Vector 3D con la cabeza: llegó a pasar de 1 GB al meterle el pelo entero. Entra solo la piel, hasta el cuello.
**Una noche simulada** (`noche.py`): JavaScript de 56 a 72 MB y ahí se queda, sin errores. Gráfica: 260 MB como mucho y 126 al parar (en v114, 314 y 195).
