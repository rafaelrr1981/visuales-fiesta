#!/bin/sh
# Empaqueta Partículas 3D con PlayCanvas (src/p3dp.src.js + playcanvas) en un solo archivo, p3dp.js, que la app solo descarga
# cuando se elige el motor PlayCanvas. Uso (desde v2/): sh tools/build-p3dp.sh
set -e
B=/tmp/pcbuild; mkdir -p $B; cd $B
[ -d node_modules/playcanvas ] || npm install --silent playcanvas@2.24.4 esbuild@0.25 > /dev/null
cd - > /dev/null
NODE_PATH=$B/node_modules $B/node_modules/.bin/esbuild src/p3dp.src.js --bundle --format=esm --minify --target=es2022 \
  --legal-comments=eof --outfile=p3dp.js --log-level=warning
ls -la p3dp.js
