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
- **La textura de las vistas de lado tampoco ayuda todavía:** costuras en la mejilla, cejas desvaídas y, con pelo largo, mechones pintados en la sien. Esto ya pasaba antes del cambio. Lo que haría útil el vídeo es una mezcla
  de vistas que elija la mejor por zona y no mezcle colores que no casan.
- El detector deja de ver la cara hacia los 65° (lo que estima como 50-56°): de un vídeo de perfil a perfil solo valen los dos tercios del centro.
- Ojo con la prueba: las personas inventadas salen del mismo modelo, así que una sola foto de frente las acierta mejor que a una persona real. Con caras reales, las vistas de lado podrían aportar más si se arregla lo de arriba.
