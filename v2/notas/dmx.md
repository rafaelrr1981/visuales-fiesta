# Focos DMX inalámbricos · qué se sabe (22-dic-2026)

Mesa del usuario: U'King DMX 192 inalámbrica (AliExpress 1005011740648792) con 4 receptores plateados de batería que se enchufan a los focos. Quiere mandar DMX desde la app
sin pasar por la mesa y, además, que la mesa pueda mover los visuales.

- **Radio**: familia «Donner»: chip nRF24L01+ o compatible, 2,4 GHz, GFSK. Indicios en la mesa: 7 grupos de ID, 126 canales, −94 dBm. Falta confirmarlo con una cápsula (botón que cambia
  el color de su luz entre siete).
- **Protocolo** (descrito en github.com/carstenkoester/WirelessDMXReceiver, MPL-2.0; análisis original de juskihackery): 250 kbps, CRC de 16 bits, sin confirmación (EN_AA = 0), 32 bytes.
  Dirección de 5 bytes, del primero en salir por SPI al último: canal, ID, ~canal, ~ID, canal + ID. ID 1-7 = color. Carga: 0x80 (0xA0 al empezar cada cuadro en algunos emisores), número de trozo 0-18,
  canal DMX más alto (u16), 28 canales. El trozo 18 da la vuelta al canal 1. El emisor se queda en un canal; el receptor los recorre hasta encontrarlo.
- **Puente**: placa RF-Nano USB-C (ATmega328P + CH340 + nRF24L01+, versión con antena externa). Ni el móvil ni el portátil pueden emitir esto por sí solos. Programa propio, sin la librería RF24 (GPL).
- **Desde la app**: Web Serial en el ordenador; en el móvil, WebUSB (CH340) o el puerto USB desde la app Android. Ojo: el proyector ya ocupa el USB-C del móvil (hace falta un hub con HDMI y USB).
- **Plan B**: interfaz USB-DMX (FTDI) + transmisor U'King con el mismo color.

## Comprobación del 22-dic-2026 por la tarde

- **Lo que ve el usuario en las cápsulas:** al encender, la luz pasa deprisa por verde, azul y rojo y se queda en rojo fijo; el botón oculto recorre siete colores. Encaja con las instrucciones de la familia (U'King, Donner,
  Lixada…): fijo = sin señal, rojo = grupo 1, verde parpadeando = recibiendo. Orden publicado: rojo, verde, amarillo, azul, magenta, cian, blanco. Falta que el usuario confirme el orden y el parpadeo con la mesa encendida.
- **Dos programas independientes** usan el mismo formato (carstenkoester/WirelessDMXReceiver y willvincent/dmx-giant-christmas-bulb): misma dirección, 250 kbps, 0x80/0xA0, 28 canales por paquete.
- **Riesgo de la RF-Nano:** el protocolo necesita 250 kbps y hay RF-Nano vendidas como «nRF24L01+» que llevan el chip sin «+», que solo va a 1 y 2 Mbps (foro de MySensors, visto al microscopio). Lo primero del programa: poner
  250 kbps y volver a leer el registro (RF_SETUP bit 5); si no se queda, devolver la placa. Alternativa: Nano USB-C + módulo nRF24L01+ PA/LNA con adaptador de 3,3 V (se cambia solo el módulo).
- **Patillas de la radio** según versión de la RF-Nano: CE/CSN = 10/9, 9/10 o 7/8. El programa debe probarlas todas al arrancar.
- **Antes de emitir, escuchar:** con la mesa encendida, la placa recorre 126 canales × 7 grupos y confirma el protocolo con la mesa de verdad.
- **Orden confirmado por el usuario (20:21):** rojo, verde, verde pistacho (= rojo + verde), azul, morado, turquesa, blanco y otra vez rojo. Es el orden publicado, 7 de 7: el color es el número de grupo en binario (rojo 1, verde 2,
  azul 4), el mismo ID 1-7 que va en la dirección de radio. Queda por ver el verde intermitente con la mesa encendida y escuchar la radio con la placa.

## Pestaña DMX de Visuales 2 (25-dic-2026)

El usuario ha comprado la **RF-Nano**. Después comprará tiras LED (se le recomendó ESP32 con WLED y tira WS2815 o WS2812B, no «DMX512/UCS512»). Lo que pidió y manda sobre todo lo demás:

- **Sin límite de destellos** (entorno seguro, lo pidió expresamente: no vuelvas a poner el de 3 por segundo ni avisos). El parpadeo de 100-300 Hz con los medios es una base de sus espectáculos.
- Hasta 4 focos con «Añadir foco»; cada uno con **recuadro** (como MadMapper: se mueve, estira, gira y deforma sobre la imagen) o con **controles**. Un recuadro alargado = una tira LED, LED a LED.
- Dope!: tenue en calma, ola que acelera en la subida, casi negro en huecos y pausas, todo en el estallido. Es «la segunda parte más importante» de su proyecto.

**Archivos.** `dmx.js` (motor sin pantalla: focos, perfiles, modos, Dope!, parpadeo), `dmx-lee.js` (lee los recuadros en la gráfica), `dmx-salida.js` (Web Serial, WebUSB para CH340, WLED por Adalight, grabador STK500),
`dmx-placa.js` (el programa compilado; lo crea `tools/dmx/hazlo.sh`, no se edita), `dmx-ui.js` (pestaña y editor), `tools/dmx/placa.c` (el programa de la placa, C sin librerías).

**Decisiones medidas**
- *Lectura en luz lineal.* La imagen se pasa a luz de verdad (RGBA16F) antes de encogerla. Promediando los valores tal cual, una línea fina y brillante sobre negro perdía hasta la mitad de la luz (Trazos 0,17 → 0,11;
  Filamentos 0,10 → 0,05). Ahora queda alrededor del 5 % de lo que se ve, salvo canales sueltos (hasta un 10 %).
- *El tamaño de imagen que lee cada LED no pasa de medio LED*, o un recuadro grueso mezcla unos con otros.
- *Cuadrícula (la pidió así el usuario, 25-dic-2026)*: **tres casillas por fila**; en cada una, el haz (o el tubo de la tira), «Foco n» y, debajo, lo que emite. El «＋» va detrás del último foco; con los tres puestos baja a una fila
  nueva, y al quitar el cuarto esa fila desaparece (el «＋» vuelve al entrar otra vez en la pestaña). Mantener más de 1 s quita el foco (con «Deshacer»). El número del foco (`id` 1-4) no cambia al quitar otro. El «＋» solo vale si el
  dedo bajó en él: si no, al soltar tras borrar se creaba otro. Quitó «Fuego» y «Líneas» de «Qué lee»: quedan los visuales y un vídeo propio.
- *Recuadros en directo*: `#dmxedit` está encima de los visuales solo con la pestaña DMX abierta (`capa()`, una vez por fotograma). Un dedo coge el más pequeño que haya debajo; dos dedos, en cualquier sitio, mueven, agrandan y giran el
  elegido. En una tira fina los tiradores se separan para que el centro sirva para moverla. En vertical el panel tapa los visuales: la flecha del borde o un toque fuera de los recuadros lo pliegan; la × lo cierra todo y lo traen (`body.dmxap`).
  Un recuadro con fuente propia enseña dentro el trozo que lee.
- *El parpadeo lo hace la placa*, no la app: a 60 fotogramas no se puede pasar de 30 Hz. La app manda frecuencia, ciclo y canales (orden P). En el simulador salen 20, 100, 150 y 300 Hz exactos por la radio.
- *Radio*: 540 paquetes por segundo (como la mesa) o 660 en «Rápido». La placa apaga los focos a los 2,5 s sin datos y calla a los 3 s, para que la mesa pueda recuperar el mando.
- *Coste*: 4 tiras de 300 LED, en torno a 1,3 ms de procesador por fotograma (medido sin gráfica de verdad).
- El Android de la app (WebView) no tiene Web Serial ni WebUSB: por ahora la placa se conecta desde Chrome, en el portátil o en el móvil.

**Probado solo con simuladores** (la placa no había llegado): el programa en un ATmega328P simulado (simavr) con radio y mesa de mentira, el grabador contra los dos arranques reales (Optiboot y el antiguo), la cadena
app → placa → radio → cápsula, y la conexión dentro del navegador con un puerto serie falso.

**Sin probar todavía, por orden:** 1) que su RF-Nano lleve el chip con «+» (la pestaña lo dice al conectar); 2) «Escuchar la mesa», que confirma el protocolo con la suya; 3) que las cápsulas obedezcan; 4) hasta qué frecuencia siguen
las cápsulas y los focos (muchos suavizan o van a 25-40 Hz: si no llegan, la salida es el estrobo propio del foco, `par.con = 'foco'`, o cable); 5) los canales de cada foco (falta foto de la etiqueta); 6) WebUSB en su móvil; 7) WLED.
Para las tiras a 100-300 Hz hará falta un programa propio en el ESP32: WLED por USB no llega.

**Pruebas** (desde `v2/tools/dmx/`): `SIMAVR=<carpeta> sh prueba.sh` (placa; simavr hay que compilarlo de GitHub, el de Ubuntu falla), `node motor.mjs`, `node cadena.mjs /tmp/banco /tmp/placa.elf` (los crea `prueba.sh`), `graba.mjs` (sus argumentos, en la cabecera). En la app, con `python3 -m http.server 8780
--bind 127.0.0.1` en la raíz: `app/precision.py`, `app/luz.py` (lienzo contra recuadro), `app/recuadros.py` (dedos), `app/conexion.py` y `app/mando.py` (este, con `npx peerjs --port 9000 --host 127.0.0.1`).
