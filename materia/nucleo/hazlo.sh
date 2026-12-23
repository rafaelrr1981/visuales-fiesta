#!/bin/sh
# compila el núcleo de Paseo: sh materia/nucleo/hazlo.sh → materia/paseo.wasm (hace falta clang con destino wasm32)
cd "$(dirname "$0")" && clang --target=wasm32 -O3 -msimd128 -ffast-math -mbulk-memory -nostdlib -fvisibility=hidden -fno-builtin-memcpy -fno-builtin-memset -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=1048576 -o ../paseo.wasm paseo.c && ls -l ../paseo.wasm
