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
