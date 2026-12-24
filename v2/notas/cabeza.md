# Cabeza 3D: qué aportan las vistas de lado (medido el 24-dic-2026)

Prueba: `tools/cabeza/orbita/` con dos personas inventadas (77 y 123). Error de la forma (mm, sin escala).

| Receta | 77 antes | 77 ahora | 123 antes | 123 ahora |
|---|---|---|---|---|
| Foto de frente | 6,2 | 6,2 | 5,8 | 5,8 |
| Frente + lateral (45°) | 8,2 | igual que de frente | — | 5,8 |
| Vídeo, 3 vistas (lo de la app) | 9,3 | 6,1 | — | — |
| Vídeo, 5 vistas | 10,7 | — | 10,0 | 5,6 |

- **Las vistas de lado empeoraban la forma**, también la profundidad (z de 4,2 a 6,2 mm), y la hacían un 4 % más grande. Quitar los puntos que no se ven (el detector se los inventa) solo arreglaba una parte (10,7 → 10,5; sin el contorno, 9,0; con la mitad de peso, 8,7).
  Ahora la forma sale solo de la vista principal y las de lado buscan su postura y su gesto, para la textura (`ajusta()`).
- **Textura (24-dic-2026, v95):** antes cada punto de la piel era la media de todas las vistas que lo veían: pecas dobles, cejas desvaídas y costuras. Ahora (`hornea()`):
  cada zona sale casi entera de la vista que mejor la ve (peso ∝ (visibilidad · nz²)⁴, repartido entre vistas pero sin pasar de la confianza de la mejor, para que lo que nadie ve bien siga yendo al color de base);
  en el centro de la cara manda la principal; las de lado se igualan antes de color con ella (ganancia suave repartida por la malla, `iguala`) y en ellas la prueba de piel es más dura fuera del centro (`est`), para no pintar pelo.
  Medido con caras de prueba con pecas por todas partes y pelo corto (color = error del tono de fondo, 0-255; nitidez = detalle fino comparado con el original, 1 = igual):

| 77 / 123 | color frente | color lados | nitidez frente | nitidez lados |
|---|---|---|---|---|
| Solo foto de frente | 8,6 / 9,0 | 9,8 / 9,4 | 1,22 / 0,99 | 0,79 / 0,64 |
| Vídeo, mezcla anterior | 8,9 / 10,6 | 9,4 / 11,3 | 0,88 / 0,86 | 1,00 / 0,99 |
| Vídeo, mezcla nueva | 8,3 / 8,1 | 8,0 / 9,0 | 1,11 / 0,89 | 0,98 / 0,86 |

  Con pelo largo y sin el recorte de pelo (el peor caso: aquí no se puede bajar el modelo de partes), color de los lados 13,7 / 14,0 → 12,6 / 11,8. Con 5 vistas del vídeo sale algo peor que con 3 (lados 8,2 / 9,9): se quedan 3.
  Lo que queda: con pelo largo aún se cuela algún mechón en la sien si el móvil no tiene el recorte por partes; una sombra dura bajo la mandíbula puede dejar una raya.
- El detector deja de ver la cara hacia los 65° (lo que estima como 50-56°): de un vídeo de perfil a perfil solo valen los dos tercios del centro.
- Ojo con la prueba: las personas inventadas salen del mismo modelo, así que una sola foto de frente las acierta mejor que a una persona real. Con caras reales, las vistas de lado podrían aportar más si se arregla lo de arriba.

## Parecido con la persona (24-dic-2026, v96)

El usuario comparó la cabeza con la foto: «no se parece en nada». Causas y arreglos, mirando su foto (no se guarda en ningún sitio):
- **Ojos inventados** (iris claro calculado) → con foto, los ojos salen de ella tal cual (`hornea(..., { ojos: true })`: sin prueba de piel ni corrección de luz; `ojoB = -1` lo marca en el sombreador). Por defecto son **planos**:
  sin pestañas inventadas, sin parpadeo ni mirada y sin luces añadidas (`ojo3` en `head3d.js`). «👁 Ojos 3D» (`CAB.ojos3d`, `vf2.hdOjos3d`) vuelve a los que se mueven. Las inventadas siempre llevan ojos 3D.
- **Gesto neutro** cuando la foto sonríe: la forma calculada para la cara sonriente queda ancha y caída. Ahora la cabeza guarda el gesto de la foto (`suma(M, P, fit.V[0].ps)` en `deVistas`).
- **Luz quitada y vuelta a poner** (manchas naranjas y pálidas): `quita` 0,88 → 0,2 con foto, y «Cara · Avatar» con `hdRelight` 0,5 (antes 0,8). Además había un párpado cerrado un 7 % fijo (fuera con ojos planos).
- **Mechones sobre la cara**: una línea fina y oscura (mucho más que la piel y que lo que la rodea) no se pinta, salvo cerca de cejas, ojos, labios y nariz (`ras`); una barba, pareja, se queda. Con rizos gruesos aún se cuela algo: mejor la foto con el pelo apartado.
- Las cabezas hechas antes con foto se rehacen solas al ponerlas (`vp` < 2 en la ficha); la anterior queda en `pack1`.
- Lo que falta: la forma con fotos muy cercanas (gran angular). `ajusta()` usa una cámara sin perspectiva y un selfi a 30 cm deforma nariz y mejillas.
