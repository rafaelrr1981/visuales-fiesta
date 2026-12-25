#!/bin/sh
# deja en /tmp/mapa lo que hace falta para las pruebas: los guiones, el modelo (de npm) y las paredes de mentira. Uso: sh v2/tools/mapa/prepara.sh
set -e; D=$(cd "$(dirname "$0")" && pwd); V=$(cd "$D/../.." && pwd); mkdir -p /tmp/mapa/m "$V/lib/mapa" "$V/lib/pose"; cp "$D"/*.py "$D"/*.mjs /tmp/mapa/; cd /tmp/mapa
npm init -y >/dev/null; npm i onnxruntime-node@1.31.1 pngjs jpeg-js --silent; npm pack @geti-ui/smart-tools@1.7.1 onnxruntime-web@1.31.1 --silent; tar xzf geti-ui-smart-tools-1.7.1.tgz; cp package/dist/esm/mobile_sam.encoder.onnx package/dist/esm/sam_vit_h_4b8939.decoder.onnx m/; cp m/*.onnx "$V/lib/mapa/"
rm -rf package; tar xzf onnxruntime-web-1.31.1.tgz; cp package/dist/ort.webgpu.min.mjs package/dist/ort-wasm-simd-threaded.asyncify.* "$V/lib/pose/"; rm -rf package
curl -fsS -o brick.png https://raw.githubusercontent.com/scikit-image/scikit-image/v0.19.3/skimage/data/brick.png
python3 -c "from pared import *; import json
for k in (0,1):
    I,P=pared(ladrillo=k==0); cv2.imwrite(f'pared{k}.png',I); json.dump([[n,q.tolist()] for n,q in P],open(f'pared{k}.json','w'))"
node -e "import('$V/escaner.js').then(m=>{const S=m.serie(1920,1080),f=require('fs');f.writeFileSync('serie.json',JSON.stringify(S));f.writeFileSync('guion.json',JSON.stringify(m.guion(S)))})"
for c in cerca lejos; do python3 genera.py $c; done; python3 cam.py cerca; ln -sfn /tmp/mapa "$V/../test_mapa"   # la app la pide como /test_mapa/ (test_* no va en git: bórralo al acabar)
