# Contorno: que el borde de una cabeza no parezca un recorte

Lo pidió el usuario el 29-dic-2026: «la veo muy nítida y muy recortado con el fondo. Me da aspecto como de 3D temporal… en un desplegable que ponga contorno, haz que se desenfoque de alguna manera interesante. Partículas, líneas, CRT».

**Por qué se veía mal:** un borde que pasa de figura a fondo en un píxel no existe en una cámara ni en una señal de vídeo. Desenfocarlo sin más tampoco vale: queda blando y se nota el truco. Lo que funciona es que el borde se deshaga por una **causa** (óptica, aire, señal, compresión) y que el centro de la cara siga nítido: el gesto no se toca.

## Cómo funciona (`v2/contorno.js`)

1. El motor deja la figura en el **alfa** de su imagen (1 figura, 0 fondo). `mate()` lo copia si el motor lo tiene en una textura suya; `CuerpoFX.silueta()` dibuja el cuerpo solo en el alfa.
2. A un cuarto de tamaño, salto de inundación (JFA): el punto del borde más cercano de cada píxel. `FS_DIS` lo pasa a distancia con signo, alisada, con la dirección hacia fuera.
3. Un programa por manera (`M[n]`), con lo común en `COM`: `deB()` = color de la figura en el borde más cercano (lo que se estira hacia fuera), `deF()` = color del fondo (lo que aparece donde la figura se come). Con la cámara detrás también vale: donde se come la cabeza sale tu fondo, no negro.
4. `talla()`: mide lo gordas que son las figuras. En una multitud de cabezas pequeñas o en un brazo, el borde también es pequeño.
5. Memoria propia (`EST`) solo en Datamosh (bloques que pierden la imagen clave) y Humo (aire). Partículas: 48 000 con transform feedback, nacen en el borde con el color de la piel.

De dónde sale cada una: Fósforo, de la máscara de tubo de la Mesa; Cinta, de los errores de NTSC/VHS de Mesa 2 (eco de la luz, color tarde y corrido, temblor por renglón, caídas); Datamosh, del Mosh en 3D; Interferencias, del moiré de Cara 3D; Líneas, del barrido Rutt-Etra.

## Reglas

- Vista nueva con figura: su nombre en `CON_MATE` y dejar el alfa. Si en algún modo la figura llena la imagen, `R.sinMate = true` (así lo hacen Látex y Cubista).
- Todo lo de dentro va multiplicado por `w` (0 en el centro de la figura): nunca tocar la cara.
- Lo que queda pegado al borde por fuera sale de `deF()`, no de la imagen: si no, se ve un hilo del borde original.
- Los tres mandos (`cnD` dentro, `cnF` fuera, `cnM` música) son los mismos en las cuatro familias. Capturas compartidas: `opts/cns-*.webp`, con `python3 v2/tools/contorno/mira.py opts`.
- Probado aquí: los 42 presets de Cara 3D, los 18 de Doble (con y sin cámara), Cuerpo 3D con el cuerpo de prueba y el panel de las cuatro familias. Sin probar: fotogramas en el S23.
