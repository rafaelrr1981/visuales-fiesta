#!/bin/sh
# prepara src/main/assets/huella.onnx desde los pesos oficiales de OpenCLIP (lo llama el flujo de GitHub; el resultado se guarda en su caché)
set -e
A="$(cd "$(dirname "$0")" && pwd)"; S="$A/../src/main/assets/huella.onnx"
[ -s "$S" ] && { echo "Ya está"; exit 0; }
T="$(mktemp -d)"; cd "$T"
curl -fsSL --retry 3 -o vitb32.pth https://github.com/mlfoundations/open_clip/releases/download/v0.2-weights/vit_b_32-laion2b_e16-af8dbd0c.pth
echo "af8dbd0c4bf1654db018a2a70fd839c3a6e79d2fdac33303f06d0d8aae16a65c  vitb32.pth" | sha256sum -c
python3 -m pip install -q torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
python3 -m pip install -q numpy onnx==1.17.0 onnxruntime==1.20.1
cp "$A/lee.py" "$A/exporta.py" .
python3 -I lee.py && python3 exporta.py && mv img8.onnx "$S" && ls -la "$S"
