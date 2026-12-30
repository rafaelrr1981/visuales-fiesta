# Huesos (Cuerpo 3D, estilo 7; 30-dic-2026)

Del vídeo 1000538509: una persona con la cabeza de verdad y, en vez de cuerpo, un esqueleto de programa 3D (articulaciones de Maya). El usuario preguntó si se podía hacer «ese esqueleto tan chulo que no tiembla, tan reactivo» y pidió añadirlo a Cuerpo.
El vídeo parece posproducción: el cuerpo está borrado y el sofá, rehecho. Aquí se hace en directo.

## Por qué no tiembla (`esqueleto.js`, sin DOM; medido con `tools/huesos/temblor.mjs`)
- Se enseña la imagen de hace unos 200 ms y los huesos de ese instante, calculados con lo de antes **y lo de después** (recta por mínimos cuadrados con peso de campana). Milésimas de la altura de la imagen, con un baile de verdad y ruido de detector:

| | temblor | se separa del cuerpo |
|---|---|---|
| sin filtro | 2,97 | 0,99 |
| One Euro (solo el pasado), ajustado | 0,92 | 15,25 |
| el nuestro (±70 ms, viendo 100 ms más) | 0,84 | 4,29 |

- Cada hueso tiene su largo, medido en metros durante segundos. Lo que le falta en la imagen es que apunta hacia la cámara o al revés. El grosor sale de ese largo y de la escala, que va muy despacio.
- La imagen que se guarda y la que se manda a la red son **la misma** (`VideoFrame`): cogiendo cada una la suya, con la app cargada los huesos iban corridos.

## Borrar el cuerpo (`FS_E` y `aprende` en `huesos.js`)
- El fondo se aprende donde no hay nadie (color × confianza). Donde se conoce, se borra **todo lo que rodea a los huesos**, no solo el recorte: lo que se pinta es el mismo fondo, así que borrar de más no se nota, y no quedan restos de ropa aunque el recorte llegue tarde.
- Donde no se ha visto nunca no se inventa: el cuerpo queda a oscuras. Si el móvil se mueve (lo que se ve deja de parecerse a lo aprendido), se tira y se vuelve a empezar.
- El recorte se mueve con los huesos desde el instante en que se hizo. Con una sola persona, la gente que no lleva huesos se queda como está.
- Hasta cuatro personas (`cuNum`): cada una con su cabeza, su cuello y su desfase (`cara[4]`, `cue[4]`, `zCab[4]`). Al principio solo se calculaba la primera y a la segunda le desaparecía la cabeza. Hay sitio para 64 tramos (`NCAP`); más no cabe en los uniformes que garantiza WebGL2.
- Sin nadie delante, «Huesos en negro» no se queda en negro: a los tres segundos baila un esqueleto (`cuQuien` 2) hasta que alguien se ponga.
- Pelo y cara salen de selfie_multiclass; si no llega, de un óvalo con el cuello.

## Música
El golpe sale de la cadera y recorre los huesos (engordan y se encienden) y los círculos; los medios giran el mando del hombro; «¡Drop!» los separa y vuelven. «Ecos» = papel cebolla.

## Probar
`tools/huesos/bailarina.py` hace un vídeo con una persona inventada y fondo quieto; `mira.py` lo pone de cámara en la app. Aquí la red va unas seis veces más lenta que en un móvil: `LENTO=6` frena el reloj, con el vídeo a 5 imágenes por segundo repetidas (`ffmpeg -r 5 … fps=30`).
La red que distingue pelo y ropa no se puede bajar aquí: `.github/workflows/mira-huesos.yml` lo prueba con ella. **Sin probar:** el S23, y una persona real andando con el móvil quieto.
