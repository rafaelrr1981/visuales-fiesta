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
