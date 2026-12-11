#!/bin/sh
# Empaqueta Partículas 3D con OGL (src/p3do.src.js + ogl, WebGL2) en p3do.js, que la app solo descarga al elegir OGL.
# Uso (desde v2/): sh tools/build-p3do.sh
set -e
B=/tmp/bbuild; mkdir -p $B; cd $B
[ -d node_modules/ogl ] || npm install --silent ogl@1.0.11 esbuild@0.25 > /dev/null
cd - > /dev/null
NODE_PATH=$B/node_modules $B/node_modules/.bin/esbuild src/p3do.src.js --bundle --format=esm --minify --target=es2022 --legal-comments=eof --outfile=p3do.js --log-level=warning
ls -la p3do.js
