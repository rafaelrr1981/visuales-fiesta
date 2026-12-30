# Rendimiento (27-dic-2026, v118)

El usuario: «la veo lenta otra vez, genera un sistema permanente para que tú compruebes internamente el rendimiento».

## Qué la frenaba
1. **La red de profundidad trabajaba en casi todos los presets**, la mirasen o no: 46 capas, unos 5 megapíxeles de cuentas de más por cada imagen de la cámara. Dependía de una lista (`SIN_HONDO`) y cada preset nuevo que no se apuntaba la encendía: Cordillera y Recinto, los dos últimos, la llevaban encendida. Ya no hay lista: se mira quién lee la distancia.
2. **Memoria que se acumulaba** al pasear por los presets: hasta unos 190 MB de gráfica. Con la memoria justa, Android frena o cierra la página.
3. **El gobernador no recordaba nada**: subía y bajaba la resolución cada 2 s, y cada cambio rehace las imágenes de todos los motores (un tirón).

Tiempo por fotograma con cámara, aquí, sin gráfica (vale la proporción, no la cifra): Trazos 626 → 17 ms, IA 622 → 17, Recinto 612 → 43, Mosaico 656 → 65, Circuito 735 → 66, Cordillera 662 → 70, Física 740 → 80. Los que sí usan la distancia (Nube, Humo, Kinect, Cuerpo, Rostro, Long…) siguen pagándola, repartida en dos fotogramas para que no dé tirones.

**Subir un vídeo a la gráfica: siempre `texImage2D`, nunca `texSubImage2D` (30-dic-2026).** Chrome solo pasa la imagen de gráfica a gráfica con la primera; con la otra la baja al procesador, la vuelve a subir y el dibujo espera. Medido aquí con 1280×720: 10,5 ms contra 0,8 con un `VideoFrame`, y 8,3 contra 0,3 con un `<video>`; en las máquinas de GitHub, 85 ms. Por eso la textura de un vídeo no puede crearse con `texStorage2D`. Estaba en «Huesos» y en la película de Ídolo. Se ve en la columna `js` de `revisa.py`: un motor que pase de 20 ahí y no en los demás, casi seguro es esto o un `readPixels`. Con un lienzo da igual.

**Lo que contó el S23 (informe del 30-dic-2026, 74 presets) y qué se hizo (v145).** Los presets con cámara gastaban 15-25 ms de **procesador** por fotograma, de 16,7 que hay, y aun así estaban casi todos en el último peldaño de nitidez (389×833) sin ganar nada. Tres causas, comunes a toda la app:
1. **Los mandos se copiaban enteros tres veces por fotograma** (1801 por preset, y crecen con cada familia). Ahora un fotograma *hereda* del preset (`mandos.js`: `mandosDe`, `hija`) y solo apunta lo que cambia. **Nunca `{ ...P }` en un motor**: `hija(P, { … })`. `tools/rendimiento/enumera.py` busca quien los recorra.
2. **La página se recolocaba 60 veces por segundo:** se movía la altura de las barritas de sonido y, justo después, se preguntaba `canvas.clientWidth`. El tamaño se apunta con un `ResizeObserver` (`anC`, `alC`) y las barritas van con `transform`, solo si cambian y si se ven. En el bucle, nada de `clientWidth`, `offsetParent` ni `getBoundingClientRect` después de tocar un estilo.
3. **El gobernador bajaba la nitidez aunque no sirviera.** Ahora compara: si dos bajadas no dan un 6 % más, vuelve a la última que sirvió y alivia al motor. También devuelve el alivio cuando sobra. `node tools/rendimiento/ritmo.mjs` lo prueba con ocho aparatos simulados.

Medido aquí con `tools/rendimiento/perfil.py` (ms de procesador por fotograma, antes → después): Mesa · Relieve iridiscente 2,7 → 1,3; Doble · Arcilla 3,7 → 2,6; Cuerpo 3D · Tu cara 6,5 → 2,9-4,1; Cuerpo 3D · Oni neón 5,9 → 3,5. En el S23 falta por medir. `perfil.py` es lo primero que hay que pasar cuando el informe da más de 12 ms de procesador.

## Cómo se vigila
- **Antes de publicar:** `tools/rendimiento/revisa.py --cambios`. Cuenta el trabajo, que no depende de la máquina: megapíxeles pintados, vértices, megapíxeles subidos, lecturas que paran el dibujo, imágenes y programas creados en marcha, y si la red trabaja sin que nadie la mire. Contra `rendimiento.json`.
- **Al publicar:** la acción «Rendimiento» repasa todos los presets en seis máquinas, y además el menú de deslizar y la red partida.
- **En el móvil:** `Registro` (`ritmo.js`) apunta de cada preset fotogramas, tirones, peor fotograma, procesador, espera de la gráfica y peldaño. ☰ → App → «Copiar informe».

## Lo que ya había inventado otra gente
- **Puesto: Snapdragon Game Super Resolution 1** (Qualcomm, BSD-3), pensado para la gráfica Adreno del S23 Ultra: una pasada que amplía siguiendo los bordes. Pasado a WebGL2 en `nitidez.js` (sin `textureGather`: doce `texelFetch`). Amplía hasta el doble. No se usa con proyector, mapping, grabando, en realidad aumentada ni en Pixel 2, que quiere los píxeles duros.
- **Puesto: `fenceSync`** para saber cuánto tarda la gráfica sin pararla.
- **Descartado: `EXT_disjoint_timer_query_webgl2`** (el contador de verdad): casi ningún Chrome de Android lo da. **Compute Pressure**: solo ordenador.
- **Pendiente, solo dentro del APK:** `PowerManager.getThermalHeadroom` (saber que se va a calentar antes de que frene) y `Window.setSustainedPerformanceMode`. Una web no llega a ellos.
- FSR 1 de AMD: dos pasadas y más caro en móvil para un resultado parecido. SGSR 2 y FSR 2 necesitan vectores de movimiento de cada efecto: no los tenemos.
