# De las medidas (impacto.py) saca, para cada preset y cada familia, los mandos que más cambian el aspecto, y escribe v2/impacto.js.
# Fuera: exposición y tono (tienen su gesto), cámara (pellizco), respuesta al audio, semillas y los que solo apagan o encienden la imagen.
#   python3 genera.py medidas.json ../../impacto.js
import json, re, sys
J = json.load(open(sys.argv[1]))
FUERA = re.compile(r'^(black|contrast|vignette|hue|saturation|temp|bloom|barre|lq|mh|bright|gamma|kaleido|mirror|zoom|rotate|tilt|orbitSpeed|skDim|snow|tracking|roll)$|(Zoom|Yaw|Tilt|Pitch|Dist|DistC|Fov|Fov2|Pan[XY]|Elev|Roll|Eye|Truck|Dolly|Cx|Cy|Ax|Ay|Az|El|Bright|Bri|Gamma|Exp|Contrast|Level|Hue|Sat|Seed|Bass|Gain|Idle|Resp|React|Sync|Qual|Res|Sharp|Inv|Key|Lo|Cam|Haze|Thr|SQ|Fog|Soft|Light|Amb|RotX|RotY|RotZ|Tiles|Var)$|Speed|Sp$|^hd[XY]$|^(bSil|bCut|realMix|cut|fov|exposure|barreV|life|sExpo|sCamH|w1del|bBg|hdSpin|hdSwing|hdSway|hdLMv|fxKick|skDim|bgNoise|dropout|chroma|curve|orbitAmp|p3Bloom|p3BloomR)$|LuzV$|Music$|^faOrbit$')
def orden(o): return [k for k, v in sorted(o.items(), key=lambda q: -q[1]) if v > 0]
pre, fam = {}, {}
for n, d in J.items():
    o = {}
    for k, v in d['out'].items():
        if FUERA.search(k): continue
        p = v[0] + 0.4 * v[2] - 0.5 * max(0, v[1] - 0.12)   # cambio de forma; resta si lo que hace sobre todo es aclarar u oscurecer
        if p > max(0.05, d['ruido'] * 1.3): o[k] = round(p, 3)
        fam.setdefault(d['fam'], {}).setdefault(k, []).append(p)
    pre[n] = orden(o)[:5]
fam = {f: orden({k: sum(v) / len(v) for k, v in q.items() if sum(v) / len(v) > 0.05})[:8] for f, q in fam.items()}
if len(sys.argv) > 2:
    open(sys.argv[2], 'w').write('// Generado por tools/gestos/genera.py a partir de imágenes: los mandos que más cambian el aspecto de cada preset (y de cada familia), de más a menos.\nexport const IMPACTO = ' + json.dumps({k: v for k, v in pre.items() if v}, ensure_ascii=False, separators=(',', ':')) + ';\nexport const IMPACTO_FAM = ' + json.dumps(fam, ensure_ascii=False, separators=(',', ':')) + ';\n')
for f, v in fam.items(): print(f, v)
print(); [print(n, v) for n, v in pre.items()]
