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
