#!/bin/sh
# Empaqueta Partículas 3D con Babylon.js (src/p3db.src.js + @babylonjs/core) en un solo archivo, p3db.js, que la app
# solo descarga cuando se elige el motor Babylon. Uso (desde v2/): sh tools/build-p3db.sh
set -e
B=/tmp/bbuild; mkdir -p $B; cd $B
[ -d node_modules/@babylonjs/core ] || npm install --silent @babylonjs/core@9.39.0 esbuild@0.25 > /dev/null
cd - > /dev/null
NODE_PATH=$B/node_modules $B/node_modules/.bin/esbuild src/p3db.src.js --bundle --format=esm --minify --target=es2022 \
  --legal-comments=eof --outfile=p3db.js --log-level=warning
ls -la p3db.js
