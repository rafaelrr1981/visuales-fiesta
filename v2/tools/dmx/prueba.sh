#!/bin/sh
# Compila el programa de la placa y lo prueba entero en el procesador simulado.
# Hace falta: apt install gcc-avr avr-libc libelf-dev; git clone https://github.com/buserror/simavr /tmp/simavr && make -C /tmp/simavr build-simavr
S=${SIMAVR:-/tmp/simavr}/simavr
cd "$(dirname "$0")" && avr-gcc -mmcu=atmega328p -Os -flto -Wall -Wextra -std=gnu11 -ffunction-sections -Wl,--gc-sections -o /tmp/placa.elf placa.c && gcc -O2 -I$S/sim -I$S/sim/avr banco.c $(ls $S/obj-*/libsimavr.a) -lelf -lm -o /tmp/banco || exit 1
F=0; for q in "10 9 1 emite" "7 8 1 emite" "9 10 0 chip" "3 4 1 nada" "10 9 1 hz20" "10 9 1 hz100" "10 9 1 hz150" "10 9 1 hz300" "9 10 1 oye"; do /tmp/banco /tmp/placa.elf $q > /tmp/banco.txt || F=1; grep -v Loaded /tmp/banco.txt; done; [ $F = 0 ] && echo TODO BIEN; exit $F
