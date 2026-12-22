# RIFE 4.25 (Practical-RIFE, hzwer, MIT) → ONNX para el navegador.
#   python3 exporta.py flownet_v4.25.pkl ../../lib/rife/rife425.onnx
# Pesos: https://github.com/HolyWu/vs-rife/releases/download/model/flownet_v4.25.pkl (los oficiales, MIT). La red es la de IFNet_HDv3_v4_25
# (Practical-RIFE / vs-rife, MIT) escrita aquí de nuevo con dos cambios que no tocan el resultado:
#   · no devuelve la imagen mezclada, sino el movimiento de cada píxel (4 canales, en píxeles de la imagen de trabajo) y la máscara: la mezcla
#     final la hace alarga.js con los fotogramas originales a resolución completa.
#   · la primera convolución recibe 16 canales en vez de 15 (uno vacío): ONNX Runtime Web 1.31 con WebGPU calcula mal cuando entran más de 4
#     canales y no son múltiplo de 4.
#   · los pesos van en coma flotante de 16 bits (la mitad de descarga) y se pasan a 32 al cargar.
import sys, torch, torch.nn as nn, torch.nn.functional as F, numpy as np
import onnx
from onnx import numpy_helper, helper, TensorProto

def conv(i, o, s=1): return nn.Sequential(nn.Conv2d(i, o, 3, s, 1), nn.LeakyReLU(0.2))
class Head(nn.Module):
    def __init__(s):
        super().__init__(); s.cnn0 = nn.Conv2d(3, 16, 3, 2, 1); s.cnn1 = nn.Conv2d(16, 16, 3, 1, 1); s.cnn2 = nn.Conv2d(16, 16, 3, 1, 1); s.cnn3 = nn.ConvTranspose2d(16, 4, 4, 2, 1)
    def forward(s, x):
        for c in (s.cnn0, s.cnn1, s.cnn2): x = F.leaky_relu(c(x), 0.2)
        return s.cnn3(x)
class ResConv(nn.Module):
    def __init__(s, c): super().__init__(); s.conv = nn.Conv2d(c, c, 3, 1, 1); s.beta = nn.Parameter(torch.ones(1, c, 1, 1))
    def forward(s, x): return F.leaky_relu(s.conv(x) * s.beta + x, 0.2)
class IFBlock(nn.Module):
    def __init__(s, i, c):
        super().__init__(); s.conv0 = nn.Sequential(conv(i, c // 2, 2), conv(c // 2, c, 2)); s.convblock = nn.Sequential(*[ResConv(c) for _ in range(8)]); s.lastconv = nn.Sequential(nn.ConvTranspose2d(c, 52, 4, 2, 1), nn.PixelShuffle(2))
    def forward(s, x, flow, k):
        r = lambda v, q: v if q == 1 else F.interpolate(v, scale_factor=q, mode='bilinear')
        x = r(x, 1 / k)
        if flow is not None: x = torch.cat((x, r(flow, 1 / k) / k), 1)
        y = r(s.lastconv(s.convblock(s.conv0(x))), k); return y[:, :4] * k, y[:, 4:5], y[:, 5:]
class Red(nn.Module):
    def __init__(s, entera=False):
        super().__init__(); [setattr(s, f'block{i}', IFBlock(16 if not i else 28, c)) for i, c in enumerate((192, 128, 96, 64, 32))]; s.encode = Head(); s.entera = entera;
    def warp(s, x, f, g, d): return F.grid_sample(x, (g + f * d).permute(0, 2, 3, 1), mode='bilinear', padding_mode='border', align_corners=True)
    # gx, gy: de -1 a 1 a lo ancho y a lo alto; d = 2/(ancho-1), 2/(alto-1). Van de entrada para que el modelo valga para cualquier tamaño
    def forward(s, a, b, t, gx, gy, d):
        X, Y = gx + gy * 0, gy + gx * 0; T = t + X * 0; g = torch.cat((X, Y), 1); w = lambda x, f: s.warp(x, f, g, d); fa, fb = s.encode(a), s.encode(b); flow, m, feat = s.block0(torch.cat((a, b, fa, fb, T, X * 0), 1), None, 16)
        for bl, k in ((s.block1, 8), (s.block2, 4), (s.block3, 2), (s.block4, 1)):
            f0, f1 = flow[:, :2], flow[:, 2:4]; q, m, feat = bl(torch.cat((w(a, f0), w(b, f1), w(fa, f0), w(fb, f1), T, m, feat), 1), flow, k); flow = flow + q
        m = torch.sigmoid(m)
        if s.entera: return w(a, flow[:, :2]) * m + w(b, flow[:, 2:4]) * (1 - m)
        return flow.permute(0, 2, 3, 1), m.permute(0, 2, 3, 1)   # canales al final: así se suben a la GPU tal cual
def carga(pkl, entera=False):
    sd = torch.load(pkl, map_location='cpu', weights_only=True); sd = {k.replace('module.', ''): v.float() for k, v in sd.items()}; n = Red(entera); k0 = 'block0.conv0.0.0.weight'; sd[k0] = F.pad(sd[k0], (0, 0, 0, 0, 0, 1)); mia = set(n.state_dict()); falta = mia - set(sd); assert not falta, falta; n.load_state_dict({k: v for k, v in sd.items() if k in mia}); return n.eval()
def ejes(H, W): return torch.linspace(-1, 1, W).view(1, 1, 1, W), torch.linspace(-1, 1, H).view(1, 1, H, 1), torch.tensor([2 / (W - 1), 2 / (H - 1)]).view(1, 2, 1, 1)
def a16(m):   # pesos en 16 bits + un Cast a 32, que el motor resuelve al cargar
    G = m.graph; casts = []
    for t in list(G.initializer):
        if t.data_type != TensorProto.FLOAT or np.prod(t.dims) < 64: continue
        v = numpy_helper.to_array(t); G.initializer.remove(t); G.initializer.append(numpy_helper.from_array(v.astype(np.float16), t.name + '_16')); casts.append(helper.make_node('Cast', [t.name + '_16'], [t.name], to=TensorProto.FLOAT))
    for c in reversed(casts): G.node.insert(0, c)
    return m

if __name__ == '__main__':
    n = carga(sys.argv[1]); H, W = 128, 192; E = (torch.rand(1, 3, H, W), torch.rand(1, 3, H, W), torch.tensor(0.5).view(1, 1, 1, 1), *ejes(H, W)); din = {'a': {2: 'H', 3: 'W'}, 'b': {2: 'H', 3: 'W'}, 'gx': {3: 'W'}, 'gy': {2: 'H'}, 'flujo': {1: 'H', 2: 'W'}, 'mascara': {1: 'H', 2: 'W'}}
    torch.onnx.export(n, E, '/tmp/rife/f32.onnx', input_names=['a', 'b', 't', 'gx', 'gy', 'd'], output_names=['flujo', 'mascara'], dynamic_axes=din, opset_version=17, dynamo=False, do_constant_folding=True)
    m = a16(onnx.load('/tmp/rife/f32.onnx')); onnx.checker.check_model(m); onnx.save(m, sys.argv[2]); from collections import Counter; print(Counter(x.op_type for x in m.graph.node if x.op_type not in ('Constant', 'Cast')))
