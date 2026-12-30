# Cuerpo 3D (24-dic-2026)

Origen: un vídeo de cacheflowe (Instagram) moviendo el GNM Body de Google con la cámara, a 60 fps en el navegador. Su código no está publicado; el
nuestro es propio. Google publicó GNM Body v4 el 21-dic-2026 (preliminar, Apache 2.0): 37.105 vértices (cuerpo, manos, ojos, dientes y lengua en
una malla), 64 juntas + 24 de torsión, identidad 352 (61 de huesos + 100 complexión + 100 cara + dientes, manos, ojos), 383 gestos (los mismos que
GNM Head) y sin correcciones por postura (en flexiones fuertes se aplasta un poco: lo dice Google).

## Lo que se ha medido
- `cuerpo.js` contra el código de Google (`gnm_common.joint_transforms_world`, `gnm_deformation_rig.deformation_joint_transforms_world`,
  `apply_linear_blend_skinning_with_transforms`) con el cuerpo de prueba (`sintetico.py`, mismo esquema): juntas 0,001 mm; piel 0,06 mm de media y
  0,7 mm como mucho, todo del redondeo de la identidad a enteros. Con el modelo de verdad lo mide el despliegue en cada publicación.
- La cabeza del cuerpo y GNM Head comparten malla (el despliegue lo comprueba: `cabezaMismaMalla`); por eso valen los 68 gestos OpenXR de la cabeza.

## Decisiones
- No se baja el modelo en el móvil (300 MB): el despliegue guarda solo lo necesario (~5 MB): 10 direcciones de proporciones (combinaciones de
  `skeletal_pca_mapping`), 16 de complexión, 10 de cara, los 4 pesos más fuertes por vértice y los gestos de la cabeza.
- Piel en la gráfica (88 juntas en una textura); identidad y gestos en el procesador, solo cuando cambian (los gestos tocan solo la cara).
- La cámara del móvil suele mirar inclinada: el «nivel» quita esa inclinación con la media lenta de la vertical de la persona (hasta 40°).
- Sin cara a la vista, la cabeza sale de orejas y nariz; sin piernas a la vista, se quedan de pie y el encuadre pasa a medio cuerpo.
- La lengua sale si abres mucho la boca un momento (el chiste del vídeo de cacheflowe).

## Sin comprobar
- Cómo se ve con el modelo de verdad (aquí solo se puede bajar en el despliegue) y la velocidad en el S23.
- Qué tramo de la mano es cada junta de los dedos (base en la muñeca o nudillo): `marioneta.js` lo decide por la distancia a la muñeca y el
  registro del despliegue imprime las distancias.

**La cabeza (29-dic-2026):** `cuCab` elige la tuya, con tu piel en directo, o uno de los diez personajes (`cuerpo-cara.js`; ver `caras.md`).

**Vista con el cuerpo de Google (30-dic-2026).** Acción «Mira Cuerpo 3D», entrada `caras` (presets separados por `|`): la app entera, con la cámara inventada `tools/cuerpo/cara-inventada.webm`. Aquí, con el de tubos: `tools/cuerpo/cara.py` (`FIJA=1`, sin bajar la resolución). Lo que salió:
- **La cola del detector se atrasaba.** Si la primera imagen tarda más de 3 s (la gráfica compila las redes) se manda otra, y cada respuesta volvía a dejar paso: iba siempre tres por detrás. El cuerpo respondía tarde y la piel de «Tu cara» no salía nunca. Ahora solo la última respuesta deja mandar otra (`marioneta.js`, `personas.js`).
- **Puntitos en la costura del cuello:** los puntos del cuerpo llevaban una coordenada de cabeza inventada (−9) y el suavizado de bordes la extrapolaba. Ahora, su sitio de verdad. Regla: nada de valores centinela en un atributo que se interpola.
- En primer plano no se cargan las manos y el cuerpo va con el detector ligero: no se ven.
