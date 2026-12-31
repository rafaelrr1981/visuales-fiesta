# Memoria de cada motor (26-dic-2026)

Medido con `tools/rendimiento/memoria_motores.py`: cada motor solo, en una página recién abierta, a 1280×720. Aquí no hay gráfica ni WebGPU: **vale el orden, no la cifra exacta en el móvil**. Gráfica = texturas y búferes; proceso = JavaScript, hilos y redes de IA.
No incluye la red buena de profundidad (Depth Anything V2 Small), que en el móvil se suma en Materia y Foto 3D y aquí no se puede bajar, ni Cuerpo 3D (su modelo solo está en la web publicada; lleva el detector de cuerpo, manos y cara: contarlo entre los que más llenan).

| Motor | Total MB | Gráfica | Proceso |
|---|---|---|---|
| Motion Detect | 294 | 23 | 271 |
| Esqueletos y juegos (Cara) | 265 | 0 | 265 |
| Rayos X | 265 | 10 | 255 |
| Esculturas | 214 | 96 | 118 |
| Doble · Cubista | 222 | 80 | 142 |
| Doble · Porcelana, Velo, Látex, Tiempo y Láser | 187-209 | 51-66 | 131-158 |
| Doble (los demás; con contorno, unos 20 más a 1080p) | 197 | 49 | 148 |
| Doble · los quince de «Dentro» (29-dic-2026; Arcilla, ese mismo día y con la misma cuenta, 173) | 167-180 | 26 | 141-154 |
| Doble · Torno y Tríptico (30-dic-2026; Perfiles, en su tanda, 182) | 173-185 | 27 | 147-157 |
| Vector 3D | 193 | 37 | 156 |
| Manos | 192 | 4 | 188 |
| Cara 3D (30-dic-2026, con la cabeza de Doble; antes 186) | 146-162 | 17-30 | 127-132 |
| Cara 3D con «Dentro» puesto (30-dic-2026; con Contorno, 10 más) | 172-178 | 43-48 | 125-130 |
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

Ídolo (28-dic-2026), medido igual: 46 MB en total (25 de gráfica) con el cráneo de ejemplo. A 1080p y con una figura de 400 000 triángulos, calculado y no medido: unos 130 MB. Al pasarlo a vídeo se sueltan la malla y sus imágenes de trabajo y queda poco más que el vídeo. Al salir del preset lo suelta todo (comprobado con `suelta.py`: 74 → 19 MB).

Los demás, por debajo de 30 MB (Cordillera, 19; Recinto, 10).

**Qué se suelta solo (desde v118, lo pidió el usuario: «cuando saltes a otro que no lo use, quítalo de la memoria»):** todo, a los 6 s de dejar el preset (Partículas 3D, a los 12): motores, cabeza, cuerpo, personas de Gente, detectores con sus hilos y las dos redes de profundidad. Paseo por casi todas las familias (`tools/rendimiento/deja.py`): la gráfica se queda en 17-23 MB; antes se acumulaban hasta unos 190.
Medido con `suelta.py` (MB de gráfica: antes de abrirlo → usándolo → al soltarlo):

| Motor | Antes | Usándolo | Suelto | Al volver |
|---|---|---|---|---|
| Cara 3D (cabeza antigua) | 53 | 108 | 53 | al momento |
| Rostro 3D | 53 | 62 (antes 141: reservaba las 120 imágenes del bucle aunque no hubiera clip) | 53 | al momento |
| Flor | 53 | 82 | 53 | al momento |
| Vector 3D | 53 | 91, y 84 más de su Worker | 53 | al momento (se guarda la última figura) |
| Partículas 3D | 53 | 135 | 53 | vuelve a arrancar |

- La cabeza (malla, pelo y textura, 30-45 MB) también se va; al volver se rehace de la ficha guardada, que tarda alrededor de un segundo.
- No se suelta nunca: lo que se está usando (también en otra capa o como fuente) ni un clip grabado en Rostro 3D, que es del usuario.
- Mientras un motor arranca, la imagen anterior se va apagando (`Renderer.aguarda`) y Dope! espera a que esté listo.
- Vector 3D con la cabeza: llegó a pasar de 1 GB al meterle el pelo entero. Entra solo la piel, hasta el cuello.
**Una noche simulada** (`noche.py`): JavaScript de 56 a 72 MB y ahí se queda, sin errores. Gráfica: 260 MB como mucho y 126 al parar (en v114, 314 y 195).

**Doble con «Tu cara de verdad» (29-dic-2026, calculado, no medido):** unos 8 MB más por persona; en Porcelana, Velo, Látex, Tiempo, Cubista, Láser y Granos, hasta 49 MB más por el anillo de la cámara. Cubista y Granos con la casilla puesta son los que más llenan de Doble.

**Circuito, Un solo hilo y Láminas (29-dic-2026, medido):** 73, 78 y 70 MB en total, sin detectores. Si los mueves tú con la cámara, suben a lo de Arcilla (294).

**Lo nuevo del 29 y 30-dic-2026 (medido con `memoria_motores.py`, total en MB):**

| Preset | Total | Gráfica | Proceso |
|---|---|---|---|
| Cuerpo 3D · Tu cara (y los demás con tu cara) | 415 | 30 | 385 |
| Cuerpo 3D · Tu cara, de cerca, sin detector de manos (v141) | 319 | 33 | 286 |
| Cuerpo 3D con un personaje | 406 | 15 | 391 |
| Cuerpo 3D · Arcilla, en la misma tanda | 353 | 14 | 339 |
| Cuerpo 3D · Huesos y Huesos en negro (Arcilla, en su tanda, 378) | 510 | 58 | 452 |
| Cuerpos (30-dic; medido aquí con el muñeco de pruebas, a los 14 s, comparado con Arcilla en la misma tanda: Arcilla 172, Vóxel 191, Androide 217, Prisma 230, Esqueleto 241, un personaje 233). Prisma, Androide y Neón llevan cabeza de personaje; el cráneo de Esqueleto suma unos 70 MB al abrir, buena parte cuentas que se sueltan después. Tarde del 30-dic, otra tanda (memoria del proceso a los 14 s, respecto a Arcilla): Espejos +18 MB, Poliedros +37, Esqueleto de cristal +39, Cristales +57 (la geometría son pocos MB; el resto, cuentas de la construcción que se sueltan después) | Arcilla + 20 a 70 | +1 a +4 | |
| Armilar y Forja (Espejo de oro y Brasa, 30-dic): unos 25 y 36 mil vértices, unos 3 MB de gráfica y menos de 1 MB de JavaScript cada uno; más ligeros que Vóxel. No llenan la memoria | | | |
| Ídolo con un avatar (lisa, con tu cara o personaje) | 197-220 | 25-49 | 148-194 |
| Doble · Vigía, Custodia y Abisal | 199-205 | 50 | 149-155 |
| Doble con un personaje | unos 170 | unos 15 | 158 |
| Cabina (los tres) | menos de 10 | — | — |
| Foto 3D · Vela y Kintsugi | unos 25 a 1080p (escena RGBA16F con mipmaps, la estela 384² y las tres texturas de cada foto, unos 6 MB por foto) | — | — |
| Cabina · horizonte retro (diez) | unos 30 a 1080p (escena RGBA16F con mipmaps y profundidad; las mallas, 0,5) | — | — |

**Las redes ocupan la mitad (30-dic-2026, v143).** La tabla de arriba es de antes de esto. Memoria propia del proceso, sin la gráfica, con alguien delante y antes y después en la misma tanda (`memoria_redes.py`; mediana / máximo en 45 s, MB):

| Preset | Antes | Ahora |
|---|---|---|
| Cuerpo 3D · Tu cara | 370 / 385 | 194 / 214 |
| Cuerpo 3D · Arcilla | 362 / 381 | 162 / 202 |
| Cuerpo 3D · Huesos, con todas sus redes (en GitHub) | 341 / 385 | 152 / 255 |
| Doble · Cromo | 145 / 149 | 121 / 143 |

- **Por qué:** cada red de MediaPipe es un motor aparte con su propia memoria, que crece y nunca encoge. Si el modelo entra como bloque (`modelAssetBuffer`), la librería lo copia varias veces ahí dentro; como archivo (`modelAssetPath`), no. Además se compilaba el motor, de 15 MB, una vez por red: ahora, una por hilo (`base()` en `mpbase.js`).
- **Medir:** entre tandas distintas la cuenta baila un 50 %. Solo vale antes y después seguidos.
- **La «fuga» de Doble no lo era:** cada vez que se pinta un vídeo en un lienzo o se copia con `createImageBitmap`, Chrome guarda unos 4 MB en su caché de imágenes, hasta unos 460 MB aquí, y ahí se para. Se reconoce por los trozos de memoria compartida de 4100 KB. No la suelta la recogida de basura; la suelta él. `memoria_redes.py` ya no la cuenta.

**Los que más llenan de toda la app son los de Cuerpo 3D con cara**: suman el detector de cuerpo, el de manos y el de cara. Para una fiesta larga, «Seguir las manos: No» quita uno. En Ídolo, «Pasar a vídeo» suelta el avatar entero.
