#!/bin/sh
# compila el motor de Pálpito: sh v2/tools/palpito/hazlo.sh → v2/palpito.wasm. Hace falta clang con destino wasm32
cd "$(dirname "$0")/../.." || exit 1
clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-math-errno -mbulk-memory -nostdlib -ffreestanding -fvisibility=hidden -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=1048576 -o palpito.wasm nucleo-palpito.c && ls -l palpito.wasm
