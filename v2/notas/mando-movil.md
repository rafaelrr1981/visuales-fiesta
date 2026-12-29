# Mover el teléfono que hace de mando (29-dic-2026)
De su vídeo 1000538403 (11 s): un teléfono hace de volante de un teléfono 3D en pantalla. Al inclinarlo, gira y avanza; al lanzarlo al aire, el de la pantalla salta, da las mismas vueltas y cae cuando lo recoge. Pidió ese control para los visuales: saltos a los lados, girar, subir, bajar y
el gesto de tirarlo, eligiendo yo los parámetros; que funcione bloqueado y, si no se puede, pantalla casi apagada que se desbloquea pulsando 2 segundos, con los gestos de los dedos de siempre.

| Gesto | Qué hace en los visuales |
|---|---|
| Inclinar | Gira la escena en 3D (`gYaw`, `gPit`); en un preset plano, los dos mandos del gesto de dos dedos |
| Girarlo como una llave | El mando que más cambia ese preset (`snapTop()`) |
| Sacudida a un lado | Latigazo de giro: 90°, o 180° si es fuerte |
| Subirlo de golpe | La escena se acerca (el pellizco) y crecen medios y agudos |
| Bajarlo de golpe | Bombo |
| Lanzarlo, o el amago | En el aire los visuales dejan de oír la música, se alejan y dan sus mismas vueltas; al recogerlo, el drop. Con una vuelta, además, otra semilla |

- `movil.js` (teléfono): `devicemotion` → gestos, sin DOM. Según el navegador, `rotationRate.alpha` es el eje x o el z: se queda la lectura que mejor predice la gravedad. Girando a más de 11 rad/s en la mano no se puede: es que va por el aire (la fuerza centrífuga tapa la falta de peso).
- `vuelo.js` (visuales): **no escribe en el preset**, suma en la copia de cada fotograma (`paramsFor`) y pasa la música por `oido()`. Al parar, todo vuelve solo. Como el drop entra por la música, vale para todos los presets.
- `aCiegas()` en `mando-ui.js`: botón «Moverlo a oscuras». Todo negro (en AMOLED, píxeles apagados), sin dibujar nada, pantalla completa y en vertical fija. Un dedo quieto 2 s sale. **Bloqueado de verdad no puede ser:** sin pantalla, el navegador no da sensores.
- Pruebas: `node v2/tools/mando/movil.mjs` (sensores inventados, tres posturas, dos lecturas de ejes) y `v2/tools/mando/gestos.py` (el mando y la app de verdad, pasándose los mensajes). **Sin probar en un teléfono:** los umbrales (están en «Sensibilidad al mover», en Más) y el gasto de batería.
