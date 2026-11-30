# Convierte FastDepth (ONNX, MIT) en la lista de capas (model.json) y los pesos float16 en base64 (weights.js).
# Lo ejecuta GitHub Actions al publicar; descarga el modelo del paquete npm com.bonjour-lab.monoculardepth.
import onnx, numpy as np, json, sys, base64
from onnx import numpy_helper
m = onnx.load(sys.argv[1]); g = m.graph
init = {t.name: numpy_helper.to_array(t) for t in g.initializer}
cons = {}
for n in g.node:
    for i in n.input: cons.setdefault(i, []).append(n)
def attr(n, k, d=None):
    for a in n.attribute:
        if a.name == k: return onnx.helper.get_attribute_value(a)
    return d
layers, blob, off, alias, done = [], [], [0], {}, set()
def push(a):
    a = np.ascontiguousarray(a, dtype=np.float32).ravel(); o = off[0]; blob.append(a); off[0] += a.size; return o
def A(x):
    while x in alias: x = alias[x]
    return x
for n in g.node:
    if id(n) in done: continue
    t = n.op_type
    if t == 'Conv':
        W = init[n.input[1]].astype(np.float64); b = init[n.input[2]].astype(np.float64) if len(n.input) > 2 else np.zeros(W.shape[0])
        out = n.output[0]; act = 'none'; nx = cons.get(out, [])
        if len(nx) == 1 and nx[0].op_type == 'BatchNormalization':
            bn = nx[0]; sc, bi, mu, va = [init[x].astype(np.float64) for x in bn.input[1:5]]
            s = sc / np.sqrt(va + attr(bn, 'epsilon', 1e-5)); W = W * s[:, None, None, None]; b = (b - mu) * s + bi
            done.add(id(bn)); alias[bn.output[0]] = out; nx = cons.get(bn.output[0], [])
        if len(nx) == 1 and nx[0].op_type in ('Relu', 'Clip'):
            act = 'relu' if nx[0].op_type == 'Relu' else 'relu6'; done.add(id(nx[0])); alias[nx[0].output[0]] = out
        group = attr(n, 'group', 1); k = attr(n, 'kernel_shape')[0]; st = attr(n, 'strides', [1, 1])[0]; pd = attr(n, 'pads', [0, 0, 0, 0])[0]
        cout, cin = W.shape[0], W.shape[1] * group; dw = group == cin == cout and group > 1; so = (cout + 3) // 4
        if dw:
            Wp = np.zeros((so, k * k, 4))
            for c in range(cout): Wp[c // 4, :, c % 4] = W[c, 0].ravel()
        else:
            Wp = np.zeros((so, cin, k * k, 4))
            for c in range(cout): Wp[c // 4, :, :, c % 4] = W[c].reshape(cin, -1)
        bp = np.zeros((so, 4)); bp.ravel()[:cout] = b
        layers.append(dict(op='conv', x=A(n.input[0]), y=out, cin=cin, cout=cout, k=k, s=st, p=pd, dw=dw, act=act, w=push(Wp) // 4, b=push(bp) // 4))
    elif t == 'Upsample': layers.append(dict(op='up', x=A(n.input[0]), y=n.output[0], f=int(attr(n, 'scales')[2])))
    elif t == 'Add': layers.append(dict(op='add', x=A(n.input[0]), x2=A(n.input[1]), y=n.output[0]))
    else: raise Exception('op ' + t)
inp = g.input[0].name
for L in layers:
    for k in ('x', 'x2'):
        if L.get(k) == inp: L[k] = 'input'
data = np.concatenate(blob).astype(np.float16)
json.dump(dict(layers=layers, out=A(g.output[0].name), n=int(data.size // 4)), open('model.json', 'w'), separators=(',', ':'))
open('weights.js', 'w').write('// Pesos FastDepth (MIT) en float16, base64\nexport default "' + base64.b64encode(data.tobytes()).decode() + '";\n')
print(len(layers), 'capas')
