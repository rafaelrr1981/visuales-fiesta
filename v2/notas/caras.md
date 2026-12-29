# Diez caras y «tu cara de verdad» fuera de Doble · 29-dic-2026

**Diez personajes** (`caras.js` pintura, `caras-forma.js` forma y piezas): Maniquí 84, Apolo pastel, Ocaso, Polígono 86, Cables, Visera, Oni neón, Fibra, Chorlito y Tocho. Están esculpidos sobre GNM Head, así que
gesticulan con la persona. Valen en Doble, en Cuerpo 3D y en Ídolo. Chorlito y Tocho son dibujos animados **nuestros**: el usuario pidió «algún dibujo animado famoso» y se le dijo que serían originales.
Cara nueva = su fila en `CARAS`, su función en `FORMAS` y su `pintaCara`.

**Dos pieles vivas, a propósito:** `piel.js` es la de Doble (la hizo otra sesión, casilla `dlFoto`); `piel-viva.js`, la de Cuerpo 3D e Ídolo: un mapa de 1024 px que da la vuelta a la cabeza y se va llenando al girarte.
Pendiente de unir en una sola.

**Cuerpo 3D** (`cuerpo-cara.js`): la cabeza del cuerpo es la misma malla que GNM Head, así que cara, piezas y piel pasan tal cual. Aquí se prueba con el cuerpo de tubos (`tools/cuerpo/sintetico.py`), no con el de Google.

**Ídolo** (`avatar.js`): el tercer botón de importar abre la rejilla: archivo 3D, Avatar 3D, Avatar con tu cara y los diez personajes. La estatua está viva: con cámara gesticula contigo. La copia de tu cara se guarda solo en el teléfono
(IndexedDB, clave `avaTu`). Prueba: `tools/idolo/avatar.py`.
