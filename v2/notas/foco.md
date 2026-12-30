# El foco de la cámara (30-dic-2026)

Lo pidió el usuario: el icono de la cámara abre una escala de distancia. En AF o en ∞, el preset recibe toda la escena. A 2 m, por ejemplo, solo lo que está a 2 m (un 15 % por delante y por detrás) y el resto en negro: «si hay dos personas bailando a 2 metros, aparecerán solo las personas sobre fondo negro». Dos botones encendidos de serie, **Frente** y **Fondo**: encendido = esa parte se quita; apagado = se ve.

| Archivo | Qué hace |
|---|---|
| `foco.js` | Gráfica: junta imagen, recorte y distancia, y lo pone en el motor (`Renderer.ponFoco`) como si fuera la cámara, con su distancia (`depthOverride`) |
| `foco-worker.js` | Hilo: Depth Anything V2 Metric Indoor Small (Apache 2.0) a 392 px, en metros; las dos reglas que la corrigen |
| `foco-corta.js` | La decisión, sin pantalla: qué se queda y qué se va. Se prueba con node |
| `foco-talla.js` | A cuántos metros está una persona por el tamaño de su cuerpo |
| `foco-escala.js` | La barra (metros ↔ sitio), común con el mando del otro teléfono |

En `app.js`: `focoPaso` (una vez por fotograma), `focoPon`, `focoP`, `focoFx` (distancia focal de cada objetivo) y `focoMando` (orden `fo`).

## Por qué hacen falta tres cosas
Se midió con vídeos grabados con un sensor de distancia (TUM RGB-D fr3, gente andando y sentada, 54 imágenes en tres encuadres): `gh workflow run mide-foco.yml`.

- **La red de siempre (FastDepth) no servía:** la distancia de una persona salía con un 18 % de error medio y un 100 % en una de cada diez.
- **La nueva, sola:** 12 %, y 28-30 % en una de cada diez. Su metro cambia de una imagen a otra y con el tamaño: a 280 px sale un 30 % más lejos que a 518. Menos de 336 px no sirve; más de 392 casi no mejora.
- **Las redes mejores** (Depth Pro 2 de Apple, MoGe 2 y 3 de Microsoft) tienen licencia solo para investigación.
- **La regla del cuerpo:** MediaPipe da los puntos del cuerpo en metros y en la imagen; solo una distancia encaja. El 84 % de las medidas cae a menos de un 15 % de la verdad, si se tiran los cuerpos a medias (hombros de menos de 25 cm o figura pequeña: ahí se inventa el resto y sale al doble).
- **Red corregida con la mediana de esas medidas:** el **87 % de las personas, a menos de un 15 %** de su distancia de verdad; el 90 %, a menos de un 20 %. Sin nadie de cuerpo entero delante, el 64 %.
- **`Serena`** (en `foco-corta.js`) deshace los estirones de una imagen a otra comparando lo que no es gente. Con estirones simulados del 12 %, el temblor baja de un 9,2 a un 2,3 % por imagen y las imágenes fuera del 15 %, de un 19 a un 3 % (`node v2/tools/foco/serena.mjs`). Vuelve poco a poco a lo que dice la red (`FUGA`): la primera versión no lo hacía y en un minuto las personas estaban a la mitad de distancia.

La distancia focal cuenta tanto como la red. `focoFx` lleva la del S23 Ultra (23 mm, 69 mm en 3×, 26 mm delante) y sigue al zoom. Con otra cámara, la regla del cuerpo la corrige en parte.

## Reglas del recorte
- **Las personas se deciden enteras**, por su distancia media. Punto a punto, un brazo estirado hacia la cámara a 2 m (60 cm) se saldría de la franja.
- Los trozos pequeños pegados a un cuerpo (manos, cabeza sobre un fondo lejano) van con él.
- **Las cosas**, por trozos: se quedan si acaban en un salto de distancia o si su superficie cae casi entera en la franja. El suelo, las mesas y las paredes que se alejan la cruzan y dejarían una tira: fuera.
- Cada decisión recuerda la anterior (margen de vuelta), para que quien está en el borde no parpadee.
- La imagen que se ve es la que se recortó, no la última: si no, el borde se despega de quien baila.
- Donde había una persona y se ha apartado, si el fondo se ve, se ve el fondo (a la distancia más lejana); si no, quedaba un hueco negro con su forma.
- Lo recortado llega a los motores negro, con alfa 0 y a 99 m. Un preset que pinte también lo lejano tiene que apagarlo cuando `R.rangoF` no es nulo (`corta` en `fx.js`, modo 4 en `FS_PRESENT`, `rec` en `materia/captura.js`).

## En la barra
Un punto por persona, a su distancia (rosa = se ve). La barra se pega a ellos: así, aunque el número tenga un error, la persona queda enfocada de lleno.

## Pruebas
- `python3 v2/tools/foco/app.py cámara.mjpeg salida.jpg 'Preset A|Preset B'`: la app con una cámara inventada y distancias de mentira (dos personas, a 2 y a 3,4 m).
- `mide-foco.yml` con `app` = `Nube · Hielo` y `secuencias` = `sitting_static`: la app con las redes de verdad y un vídeo de TUM (con `walking_static` la gente anda y, sin gráfica, las redes tardan 2 s: no sirve para mirar). Las imágenes salen en el registro: `v2/tools/automata/saca.py`. Desde aquí se lanza con `gh api -X POST …/workflows/mide-foco.yml/dispatches`.
- `python3 v2/tools/foco/mando.py cámara.mjpeg`: el foco desde el otro teléfono.
- `gh workflow run mide-foco.yml -f datos=datos` y `saca.mjs`: los datos en bruto, para afinar aquí `foco-corta.js` y `foco-talla.js`.
- En el móvil: ☰ → App → «Copiar informe» lleva la línea «foco» con lo que tarda cada red y la corrección puesta.
