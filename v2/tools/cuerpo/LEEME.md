# Cuerpo 3D: herramientas

- `construye.py <gnm_body.npz> <lib/head/gnm.bin.gz> <cuerpo.bin.gz> [informe.json]`: reduce el modelo de Google a lo que usa la app (lo corre el despliegue).
- `referencia.py <npz> <repositorio google/gnm> <informe.json> <ref.json>`: posturas de prueba con el código de Google (necesita `pip install etils jaxtyping`).
- `node compara.mjs <cuerpo.bin.gz> <ref.json>`: lo que se aparta `cuerpo.js` de Google. Falla si alguna junta se va más de 0,5 mm o la piel más de 3 mm de media.
- `sintetico.py <lib/head/gnm.bin.gz> <salida.npz>`: cuerpo de prueba con el mismo esquema, para probar aquí. Su `cuerpo.bin.gz` va en `v2/lib/body/` (ignorado por git): no lo subas.

Prueba completa aquí: `python3 sintetico.py && python3 construye.py /tmp/cuerpo/gnm_body_sint.npz ../../lib/head/gnm.bin.gz ../../lib/body/cuerpo.bin.gz /tmp/cuerpo/informe.json && python3 referencia.py /tmp/cuerpo/gnm_body_sint.npz <google/gnm> /tmp/cuerpo/informe.json /tmp/cuerpo/ref.json && node compara.mjs ../../lib/body/cuerpo.bin.gz /tmp/cuerpo/ref.json`
- `node marioneta-prueba.mjs`: la marioneta sin navegador. Saca los puntos de MediaPipe de una postura conocida del propio cuerpo (en `lib/body/`) y mide si la copia, también en espejo. Con el cuerpo de prueba: 3,5° como mucho (el «nivel»).
