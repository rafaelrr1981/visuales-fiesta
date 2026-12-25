#!/bin/sh
# Compila placa.c y lo deja dentro de v2/dmx-placa.js, que es lo que graba la app. Antes, pasa prueba.sh.
cd "$(dirname "$0")" && avr-gcc -mmcu=atmega328p -Os -flto -Wall -Wextra -std=gnu11 -ffunction-sections -Wl,--gc-sections -o /tmp/placa.elf placa.c && avr-objcopy -O binary /tmp/placa.elf /tmp/placa.bin || exit 1
V=$(sed -n 's/^#define VERSION //p' placa.c)
{ echo "// Programa de la placa RF-Nano, ya compilado. No se edita: sale de tools/dmx/placa.c con tools/dmx/hazlo.sh"; echo "export const VERSION = $V;"; printf "const B = '"; base64 -w0 /tmp/placa.bin; echo "';"; echo "export const programa = () => Uint8Array.from(atob(B), c => c.charCodeAt(0));"; } > ../../dmx-placa.js
wc -c /tmp/placa.bin ../../dmx-placa.js
