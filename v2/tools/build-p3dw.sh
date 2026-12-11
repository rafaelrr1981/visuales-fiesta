#!/bin/sh
# Empaqueta Partículas 3D con WebGPU directo (src/p3dw.src.js + src/p3wgsl.js, sin librerías) en p3dw.js.
# Uso (desde v2/): sh tools/build-p3dw.sh
set -e
B=/tmp/bbuild; mkdir -p $B; cd $B
[ -x node_modules/.bin/esbuild ] || npm install --silent esbuild@0.25 > /dev/null
cd - > /dev/null
$B/node_modules/.bin/esbuild src/p3dw.src.js --bundle --format=esm --minify --target=es2022 --outfile=p3dw.js --log-level=warning
ls -la p3dw.js
