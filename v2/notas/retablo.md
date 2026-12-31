# Vela y Kintsugi (Foto 3D, `foMode` 5 y 6; `v2/retablo.js`)

**Lo que pidió el usuario (31-dic-2026):** con dos fotos de un cuadro antiguo (el ángel de Thayer, 1903) y la idea de subir cuadros antiguos y fotos de arquitectura, como mocárabes de la Alhambra, dos presets nuevos con lo que ya sabemos de sus gustos.

**La crítica de partida:** con una sola foto, girar la cámara enseña que detrás no hay nada (huecos, telas de araña). Lo profesional es mover poco la cámara y mucho la luz (la receta de Techotree). Por eso los dos son frontales: vaivén de un 3 % y un desplazamiento de un 1 %.

## Vela
- El cuadro es un relieve: la profundidad de la foto (la de Foto 3D, `G`) da la forma. **Nada de relieve sacado del brillo de la imagen en la luz difusa** (el usuario rechazó el «emboss» en Pálpito): el empaste (`foEmpaste`) solo mueve el brillo del barniz.
- En los saltos de profundidad el relieve se suaviza (`G.b`) y la pendiente tiene tope: sin eso, cada figura salía con un filo claro y otro oscuro.
- Donde no da la luz, la materia (`foMat`): el cuadro, yeso (grisalla), mármol, oro o bronce. El tono sale del cuadro para que se siga leyendo.
- Una vela recorre el cuadro muy despacio (fase empujada por los graves), titila con los agudos, y donde pasa aparecen los colores de verdad, que se quedan `foMem` segundos (textura `E` de 384², en el sitio del cuadro, RGBA16F: en 8 bits la caída por fotograma era menor que un escalón y no bajaba nunca).
- Cada frase (`foCada` golpes, 16 de serie) entra luz fría de ventana desde un lado, que también deja color.
- Cambia de cuadro cada `foCambio` segundos apagando la vela y volviéndola a encender.

## Kintsugi
- Teselas (`foFrac`): grietas (Voronoi con semillas entre 0,15 y 0,85 de cada celda), estrellas nazaríes (estrellas de ocho puntas en cada nudo y cruces en medio) o panal. Están en la pantalla, no en el cuadro: así el siguiente cuadro puede tener otra forma.
- El oro: la junta (con su brillo de cordón), las grietas del barniz (líneas oscuras finas del propio cuadro, `foBarniz`) y anillos de luz que salen del punto donde se vierte y que los graves aceleran (`foVierte`). Solo sobre el cuadro, nunca en el negro de alrededor.
- Cada frase o «Romper ahora» (`foTiro`): las teselas suben, giran un poco y se apartan (`foSepara`); se dan la vuelta en ola desde el punto del oro y por detrás traen el siguiente cuadro (`foGira`); luego bajan.
- Cada píxel busca qué tesela le cubre: mira la de su sitio y ocho alrededor, deshace su movimiento y comprueba que el punto cae dentro. En reposo, una sola consulta.

## Muestras sin fotos del usuario
`fotodemo.js` tiene dos nuevas solo para estos modos: **Bodegón** (8: jarra, peltre, limones, naranja, taza y paño contra un muro oscuro, luz de ventana alta) y **Yesería** (9: estrellas de ocho con lacería, ataurique, pigmento azul y almagra en los fondos y un marco). Los demás modos siguen con las ocho de siempre, y en su mismo programa de antes: las dos nuevas van en otro (`demoRT()`, el mismo texto con `#define RT`), para que preparar las de siempre no cueste más. (Que las de siempre tarden 6-18 s en prepararse con SwiftShader ya pasaba antes: en las pruebas sale como «medida a medias».) Se ven con `tools/retablo/demo.html?esc=8`.

## Trampas que salieron
- **`pow` con base negativa da NaN** también aquí (la ola del oro): y un NaN en `mix(a, b, 0)` sigue siendo NaN. Las teselas salían negras.
- **`?:` con funciones que tienen parámetros `out`:** en SwiftShader daba color negro. Mejor `if`/`else`.
- Ya existía `v2/lienzo.js` (otra cosa): mira antes de crear un archivo.

**Pruebas:** `tools/retablo/mira.py <carpeta> [foto]` (los dos presets en la app, con las muestras o con una foto que nunca se sube).
