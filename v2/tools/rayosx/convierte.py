# Convierte el cráneo de Babylon.js (Assets/meshes/skull.babylon, CC BY 4.0) en v2/craneo.bin:
# posiciones en int16 ya en el espacio de la cara canónica de MediaPipe (cm), normales en int8, parte (0 cráneo, 1 mandíbula) e índices uint16.
# Uso: python3 convierte.py ruta/skull.babylon salida.bin  (los parámetros de encaje, S, R y T, se ajustaron mirando la cara canónica encima)
import json, sys, struct, numpy as np
d = json.load(open(sys.argv[1]))['meshes'][0]
P = np.array(d['positions'], np.float64).reshape(-1, 3); N = np.array(d['normals'], np.float64).reshape(-1, 3); I = np.array(d['indices'], np.int64).reshape(-1, 3)
# piezas conexas: la mayor es el cráneo, la segunda la mandíbula; las migas sueltas fuera
n = len(P); par = np.arange(n)
def f(x):
    r = x
    while par[r] != r: r = par[r]
    while par[x] != r: par[x], x = r, par[x]
    return r
for a, b, c in I:
    for u, v in ((a, b), (b, c)):
        ru, rv = f(u), f(v)
        if ru != rv: par[ru] = rv
root = np.array([f(i) for i in range(n)]); u, cnt = np.unique(root, return_counts=True); o = np.argsort(-cnt)
part = np.full(n, 255, np.uint8); part[root == u[o[0]]] = 0; part[root == u[o[1]]] = 1
keepT = part[I[:, 0]] != 255; I = I[keepT]
used = np.unique(I); remap = np.full(n, -1); remap[used] = np.arange(len(used)); P, N, part, I = P[used], N[used], part[used], remap[I]
# encaje en la cara canónica: escala a cm, girar 180° en y (la cara mira a +z) y llevar las órbitas a los ojos
S = np.array([float(x) for x in sys.argv[3].split(',')]) if len(sys.argv) > 3 else np.full(3, 1 / 3.0)
T = np.array([float(x) for x in sys.argv[4].split(',')]) if len(sys.argv) > 4 else np.zeros(3)
P = P * S; N = N / S; P[:, 0] *= -1; P[:, 2] *= -1; N[:, 0] *= -1; N[:, 2] *= -1; P += T
m1 = P[part == 1]; top = m1[m1[:, 1] > m1[:, 1].max() - 0.6]; print('mandíbula', m1.min(0).round(2), m1.max(0).round(2), 'cóndilos (y,z medios)', top[:, 1].mean().round(2), top[:, 2].mean().round(2), 'x', np.abs(top[:, 0]).mean().round(2))
print('verts', len(P), 'tris', len(I), 'bbox', P.min(0).round(2), P.max(0).round(2))
mn, mx = P.min(0), P.max(0); q = np.round((P - mn) / (mx - mn) * 65535 - 32768).astype(np.int16)
nn = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); qn = np.round(nn * 127).astype(np.int8)
with open(sys.argv[2], 'wb') as fo:
    fo.write(struct.pack('<4sII6f', b'CRN1', len(P), len(I), *mn, *mx))
    fo.write(q.tobytes()); fo.write(qn.tobytes()); fo.write(part.tobytes())
    if len(P) % 2: fo.write(b'\0')   # alinear a 2 bytes... (7 bytes por vértice: se rellena para que los índices empiecen alineados)
    pad = (-(fo.tell())) % 4; fo.write(b'\0' * pad)
    fo.write(I.astype(np.uint16).tobytes())
