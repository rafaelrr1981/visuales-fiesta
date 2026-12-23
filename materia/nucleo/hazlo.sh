#!/bin/sh
# compila los núcleos de Paseo: sh materia/nucleo/hazlo.sh → materia/paseo.wasm (la cámara) y materia/hondo.wasm (la profundidad). Hace falta clang con destino wasm32
cd "$(dirname "$0")" || exit 1
# hondo.c va con los vectores escritos a mano: el vectorizador de clang 18 se cae con él
hz() { clang --target=wasm32 -O3 -msimd128 -ffast-math -mbulk-memory -nostdlib -fvisibility=hidden -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=1048576 "$@"; }
hz -fno-builtin-memcpy -fno-builtin-memset -o ../paseo.wasm paseo.c && hz -ffreestanding -fno-vectorize -fno-slp-vectorize -o ../hondo.wasm hondo.c && ls -l ../paseo.wasm ../hondo.wasm
