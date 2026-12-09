#!/bin/sh
# Empaqueta Partículas 3D (src/p3d.src.js + three.js con WebGPU) en un solo archivo, p3d.js, que la app carga solo al usarlo.
# Uso (desde v2/): sh tools/build-p3d.sh
set -e
B=/tmp/p3dbuild; mkdir -p $B; cd $B
[ -d node_modules/three ] || npm install --silent three@0.187.0 esbuild@0.25 > /dev/null
cd - > /dev/null
NODE_PATH=$B/node_modules $B/node_modules/.bin/esbuild src/p3d.src.js --bundle --format=esm --minify --target=es2022 \
  --legal-comments=eof --outfile=p3d.js --log-level=warning
ls -la p3d.js
