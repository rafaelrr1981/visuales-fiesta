# Cuerpo de PRUEBA con anatomía (torso, músculos, manos y pies), con el mismo esquema que gnm_body.npz: el de ../cuerpo/sintetico.py son tubos y no deja juzgar cómo quedan las líneas sobre la piel.
#   python3 maniqui.py <gnm.bin.gz de la cabeza> <salida.npz>   y después ../cuerpo/construye.py. El modelo de verdad solo lo baja el despliegue. No subir nunca la salida.
import sys, os, re, numpy as np
from skimage.measure import marching_cubes
cab, sal = sys.argv[1:3]; src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../cuerpo/sintetico.py')).read()
i0 = src.index("# ---- tubos por hueso"); i1 = src.index("# ---- aparejo"); i2 = src.index("for a, tt, base in huesoDe:"); i3 = src.index("SW /= SW.sum(0, keepdims=True)")
sys.argv = ['x', cab, sal]; G_ = globals(); exec(src[:i0], G_)
def cono(P, a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)
def eli(P, c, r): q = (P - np.array(c, float)) / np.array(r, float); k = np.linalg.norm(q, axis=-1); k2 = np.linalg.norm(q / np.array(r, float), axis=-1); return k * (k - 1) / np.maximum(k2, 1e-9)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
h = .0075; lo = np.array([-.80, -.02, -.20]); hi = np.array([.80, 1.56, .28]); ej = [np.arange(lo[k], hi[k], h) for k in range(3)]
D = None
def suma(f, k=.03, caja=None):
    global D
    D = f if D is None else une(D, f, k)
X = np.stack(np.meshgrid(*ej, indexing='ij'), -1).astype(np.float32)
suma(eli(X, (0, .955, -.005), (.165, .115, .112))); suma(eli(X, (0, 1.10, 0), (.128, .13, .092)), .05); suma(eli(X, (0, 1.275, -.01), (.158, .165, .112)), .05)
for s in (1, -1):
    suma(eli(X, (s * .072, 1.315, .062), (.078, .055, .048)), .03); suma(eli(X, (s * .075, .905, -.062), (.085, .088, .072)), .03)
    suma(cono(X, (0, 1.46, -.02), (s * .15, 1.41, -.025), .048, .045), .04); n = 'left' if s > 0 else 'right'; q = lambda k: J[f'{n}_{k}']
    A, E, W_, L, K, F, TO = q('arm'), q('elbow'), q('hand'), q('leg'), q('knee'), q('foot'), q('toe_base')
    suma(eli(X, A + [s * .008, 0, 0], (.062, .066, .058)), .03); m = A * .5 + E * .5
    suma(cono(X, A, E, .046, .036), .03); suma(eli(X, m + [0, 0, .012], (.043, .06, .04)), .025); f_ = E * .72 + W_ * .28; suma(cono(X, E, W_, .036, .024), .02); suma(eli(X, f_, (.042, .06, .040)), .025)
    suma(cono(X, L + [0, -.02, 0], K, .088, .052), .03); suma(eli(X, L * .6 + K * .4 + [0, 0, .02], (.075, .16, .075)), .03); suma(eli(X, K + [0, 0, .008], (.052, .055, .055)), .02)
    suma(cono(X, K, F, .047, .032), .025); suma(eli(X, K * .7 + F * .3 + [0, 0, -.026], (.047, .10, .046)), .025)
    suma(cono(X, F + [0, -.035, -.025], TO + [0, .012, 0], .034, .026), .02); suma(cono(X, TO + [0, .010, 0], TO + [0, .0, .055], .030, .020), .015); suma(eli(X, F + [0, -.03, -.035], (.032, .04, .036)), .015)
    kn = J[f'{n}_hand_middle_1']; suma(cono(X, W_, W_ * .1 + kn * .9 , .026, .026), .012)
    for i in range(4):
        d_ = ['index', 'middle', 'ring', 'pinky'][i]; b = J[f'{n}_hand_{d_}_1']; suma(cono(X, W_ * .35 + b * .65, b, .017, .016), .010)
    for d_ in DED:
        for i in range(1, 4): suma(cono(X, J[f'{n}_hand_{d_}_{i}'], J[f'{n}_hand_{d_}_{i + 1}'], .0125, .0105), .004)
suma(cono(X, J['spine_3'] + [0, .10, -.02], J['neck'] + [0, .05, 0], .062, .050), .04)
D[:, ej[1] > 1.505, :] = 1.0   # el cuello acaba dentro de la cabeza
BV, BT, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); BV = BV + lo; BT = BT[:, ::-1].copy()
a, b, c = BV[BT[:, 0]], BV[BT[:, 1]], BV[BT[:, 2]]; vol = np.einsum('ij,ij->i', a, np.cross(b, c)).sum()
if vol < 0: BT = BT[:, ::-1].copy()
V = np.concatenate([HV, BV]).astype(np.float32); NV = len(V); T = np.concatenate([HT, BT + NH]).astype(np.int32); Q = np.array([[t[0], t[1], t[2], t[2]] for t in T], np.int32); huesoDe = []
exec(src[i1:i2], G_)
# ---- pesos: la distancia a cada hueso en radios de ese hueso, con caída fuerte (y a lo largo del hueso, sus juntas de torsión)
SEG = [('hips', 'spine_1', .15), ('spine_1', 'spine_2', .14), ('spine_2', 'spine_3', .15), ('spine_3', 'neck', .15)]
for s in ('left', 'right'):
    SEG += [(f'{s}_shoulder', f'{s}_arm', .07), (f'{s}_arm', f'{s}_elbow', .05), (f'{s}_elbow', f'{s}_hand', .04), (f'{s}_leg', f'{s}_knee', .085), (f'{s}_knee', f'{s}_foot', .055), (f'{s}_foot', f'{s}_toe_base', .035), (f'{s}_hand', f'{s}_hand_middle_1', .03)] + [(f'{s}_hand_{d_}_{i}', f'{s}_hand_{d_}_{i + 1}', .011) for d_ in DED for i in (1, 2, 3)]
R = []; TT = []
for a, b, r in SEG:
    d_ = J[b] - J[a]; t = np.clip(((BV - J[a]) @ d_) / (d_ @ d_), 0, 1); R.append(np.linalg.norm(BV - J[a] - t[:, None] * d_, axis=1) / r); TT.append(t)
R = np.array(R); lado = np.array([1 if a.startswith('left') else -1 if a.startswith('right') else 0 for a, _, _ in SEG]); R = np.where((lado[:, None] * BV[:, 0] < -.004), 9, R)
w = np.exp(-(R - R.min(0)) * 7); w[w < .04] = 0; w /= w.sum(0)
for k, (a, b, r) in enumerate(SEG):
    idx = np.arange(NH, NV); seg = a.split('_', 1)[1] if '_' in a else a
    if seg in ('arm', 'elbow', 'leg', 'knee'):
        nod = [(0, a)] + [(f, f'{a}_twist_{i + 1}') for i, f in enumerate((.25, .5, .75))]
        for i, (f, nm) in enumerate(nod): q = np.clip(1 - np.abs(TT[k] - f) / .25, 0, 1); q = np.where(TT[k] > .75, 1, q) if i == 3 else q; SW[DIX[nm], idx] += w[k] * q
    else: SW[DIX[a], idx] += w[k]
exec(src[i3:], G_)
