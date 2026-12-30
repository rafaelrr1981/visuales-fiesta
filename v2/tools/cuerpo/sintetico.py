# Cuerpo de PRUEBA con el mismo esquema que gnm_body.npz de Google (GNM Body v4), para probar aquí toda la cadena
# (construye.py → cuerpo.bin → cuerpo.js) sin el modelo de verdad, que solo baja el despliegue.
#   python3 sintetico.py <gnm.bin.gz de la cabeza> <salida.npz>
# Esqueleto de 64 juntas con los nombres de Google en postura A, tubos por hueso y, de cabeza, nuestra GNM Head (misma malla
# que el grupo «head» del cuerpo real). Pesos, aparejo de torsión (88 juntas) e identidad de hueso (skel_*) como los describe
# README_BODY.md; el resto de bases son campos suaves al azar. No se parece a una persona: solo sirve para comprobar las cuentas.
import sys, gzip, json, struct, numpy as np
cab, sal = (sys.argv + [None, None])[1:3]
cab = cab or '/home/claude/visuales-fiesta/v2/lib/head/gnm.bin.gz'; sal = sal or '/tmp/cuerpo/gnm_body_sint.npz'
rng = np.random.default_rng(7)
# ---- esqueleto (metros; y arriba; x = izquierda del personaje; z = adelante)
J = {}; PAR = {}
def j(n, p, x, y, z): J[n] = np.array([x, y, z], float); PAR[n] = p
j('hips', None, 0, .95, 0); j('spine_1', 'hips', 0, 1.05, -.01); j('spine_2', 'spine_1', 0, 1.17, -.015); j('spine_3', 'spine_2', 0, 1.30, -.01)
j('neck', 'spine_3', 0, 1.45, -.005); j('head', 'neck', 0, 1.55, .005); j('left_eye', 'head', .031, 1.604, .112); j('right_eye', 'head', -.031, 1.604, .112)
DED = ['thumb', 'index', 'middle', 'ring', 'pinky']
for s, sg in (('left', 1), ('right', -1)):
    j(f'{s}_shoulder', 'spine_3', sg * .03, 1.40, -.01); j(f'{s}_arm', f'{s}_shoulder', sg * .18, 1.40, -.02)
    j(f'{s}_elbow', f'{s}_arm', sg * .38, 1.20, -.03); j(f'{s}_hand', f'{s}_elbow', sg * .55, 1.02, -.01)
    for k, d in enumerate(DED):
        o = J[f'{s}_hand'] + np.array([sg * (.03 if d != 'thumb' else .01), -.02 - (.0 if d != 'thumb' else .0), .03 - k * .015 if d != 'thumb' else .035])
        dirr = np.array([sg * .55, -.55, 0]) if d != 'thumb' else np.array([sg * .3, -.4, .45]); dirr /= np.linalg.norm(dirr)
        L = [.045, .035, .025] if d != 'thumb' else [.04, .032, .028]
        p = f'{s}_hand'; q = o
        for i in range(4):
            j(f'{s}_hand_{d}_{i + 1}', p, *q); p = f'{s}_hand_{d}_{i + 1}'
            if i < 3: q = q + dirr * L[i]
    j(f'{s}_leg', 'hips', sg * .09, .92, 0); j(f'{s}_knee', f'{s}_leg', sg * .10, .50, .01); j(f'{s}_foot', f'{s}_knee', sg * .11, .08, -.02); j(f'{s}_toe_base', f'{s}_foot', sg * .12, .02, .12)
NOM = list(J); NJ = len(NOM); assert NJ == 64, NJ
IX = {n: i for i, n in enumerate(NOM)}; PI = np.array([IX[PAR[n]] if PAR[n] else 0 for n in NOM], np.int32)
JP = np.array([J[n] for n in NOM], np.float32)
HIJO = {}
for n in NOM:
    if PAR[n]: HIJO.setdefault(PAR[n], []).append(n)
def eje(n):
    hs = [h for h in HIJO.get(n, []) if not h.endswith('_eye')]
    if n == 'spine_3': hs = ['neck']
    if n == 'hips': hs = ['spine_1']
    if hs: d = J[hs[0]] - J[n]
    else: d = J[n] - J[PAR[n]] if PAR[n] else np.array([0, 1, 0.])
    if n.endswith('_eye'): d = np.array([0, 0, 1.])
    return d / np.linalg.norm(d)
def orient(n):
    z = eje(n); a = np.array([0, 0, 1.]) if abs(z[2]) < .9 else np.array([1, 0, 0.]); x = np.cross(a, z); x /= np.linalg.norm(x); y = np.cross(z, x)
    return np.stack([x, y, z], 1)
B = np.array([orient(n) for n in NOM], np.float32)
# ---- cabeza: la nuestra (17.821 vértices), puesta encima del cuello
b = gzip.decompress(open(cab, 'rb').read()); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); d = b[4 + n:]; S = h['S']
g = lambda k: np.frombuffer(d, dtype=np.dtype(S[k][1]), count=S[k][2], offset=S[k][0])
HV = g('v').reshape(-1, 3).astype(float) + np.array([0, 1.301, -.01]); HP = g('parte'); orig = g('orig').astype(int); HT = orig[g('idx').reshape(-1, 3).astype(int)]
HT = HT[(HT[:, 0] != HT[:, 1]) & (HT[:, 1] != HT[:, 2]) & (HT[:, 0] != HT[:, 2])]
_, u = np.unique(np.sort(HT, 1), axis=0, return_index=True); HT = HT[np.sort(u)]
NH = len(HV)
# ---- tubos por hueso
V = [HV]; Q = []; T = [HT]; W = []; huesoDe = []
def tubo(a, bn, r0, r1, nr=10, na=12):
    pa, pb = J[a], J[bn]; z = pb - pa; L = np.linalg.norm(z); z /= L; t0 = np.array([0, 0, 1.]) if abs(z[2]) < .9 else np.array([1, 0, 0.]); x = np.cross(t0, z); x /= np.linalg.norm(x); y = np.cross(z, x)
    base = sum(len(v) for v in V); P = []; tt = []
    for i in range(nr):
        t = i / (nr - 1); r = r0 + (r1 - r0) * t
        for k in range(na):
            an = 2 * np.pi * k / na; P.append(pa + z * L * t + (x * np.cos(an) + y * np.sin(an)) * r); tt.append(t)
    V.append(np.array(P)); huesoDe.append((a, np.array(tt), base))
    for i in range(nr - 1):
        for k in range(na):
            q = [base + i * na + k, base + i * na + (k + 1) % na, base + (i + 1) * na + (k + 1) % na, base + (i + 1) * na + k]; Q.append(q); T.append(np.array([[q[0], q[1], q[2]], [q[0], q[2], q[3]]]))
tubo('hips', 'spine_1', .15, .14); tubo('spine_1', 'spine_2', .14, .15); tubo('spine_2', 'spine_3', .15, .17); tubo('spine_3', 'neck', .17, .07)
for s in ('left', 'right'):
    tubo(f'{s}_shoulder', f'{s}_arm', .05, .055); tubo(f'{s}_arm', f'{s}_elbow', .05, .04); tubo(f'{s}_elbow', f'{s}_hand', .04, .03)
    tubo(f'{s}_hand', f'{s}_hand_middle_1', .03, .03, 5, 8)
    for dd in DED:
        for i in range(1, 4): tubo(f'{s}_hand_{dd}_{i}', f'{s}_hand_{dd}_{i + 1}', .009, .008, 4, 6)
    tubo(f'{s}_leg', f'{s}_knee', .08, .055); tubo(f'{s}_knee', f'{s}_foot', .05, .035); tubo(f'{s}_foot', f'{s}_toe_base', .035, .03, 5, 8)
V = np.concatenate(V).astype(np.float32); NV = len(V); T = np.concatenate(T).astype(np.int32)
for t in HT: Q.append([t[0], t[1], t[2], t[2]])
Q = np.array(Q, np.int32)
# ---- aparejo: 64 de control + 24 de torsión
TW = []
for s in ('left', 'right'):
    for c, drv in (('arm', 'arm'), ('elbow', 'hand'), ('leg', 'leg'), ('knee', 'foot')):
        for k, f in enumerate((.25, .5, .75)): TW.append((f'{s}_{c}_twist_{k + 1}', f'{s}_{c}', f'{s}_{drv}', f))
DN = NOM + [t[0] for t in TW]; ND = len(DN); CI = np.array(list(range(NJ)) + [IX[t[1]] for t in TW], np.int32)
TD = np.full(ND, -1, np.int32); TF = np.zeros(ND, np.float32)
for s in ('left', 'right'):
    for c in ('arm', 'leg'): TD[IX[f'{s}_{c}']] = IX[f'{s}_{c}']; TF[IX[f'{s}_{c}']] = 0.
for i, t in enumerate(TW): TD[NJ + i] = IX[t[2]]; TF[NJ + i] = t[3]
DIX = {n: i for i, n in enumerate(DN)}
SW = np.zeros((ND, NV), np.float32)
neckY = J['neck'][1]
for i in range(NH):
    p = HP[i]
    if p in (2, 3, 4): SW[DIX['left_eye' if HV[i, 0] > 0 else 'right_eye'], i] = 1
    else: a = np.clip((HV[i, 1] - (neckY - .02)) / .10, 0, 1); SW[DIX['head'], i] = a; SW[DIX['neck'], i] += 1 - a
for a, tt, base in huesoDe:
    idx = np.arange(base, base + len(tt)); par = PAR[a]
    seg = a.split('_', 1)[1] if '_' in a else a
    if seg in ('arm', 'elbow', 'leg', 'knee'):
        s = a.split('_')[0]; nod = [(0, a)] + [(f, f'{a}_twist_{k + 1}') for k, f in enumerate((.25, .5, .75))]
        for k, (f, nm) in enumerate(nod):
            w = np.clip(1 - np.abs(tt - f) / .25, 0, 1)
            if k == 0: w = np.where(tt < 0, 1, w)
            if k == 3: w = np.where(tt > .75, 1, w)
            SW[DIX[nm], idx] += w
    else: SW[DIX[a], idx] += 1
    if par: m = np.clip(1 - tt / .2, 0, 1) * .5; SW[:, idx] *= (1 - m); SW[DIX[par], idx] += m
SW /= SW.sum(0, keepdims=True)
SWc = np.zeros((NJ, NV), np.float32)
for dI in range(ND): SWc[CI[dI]] += SW[dI]
# ---- identidad: 61 skel + 100 body + 100 face + 80 teeth + 8 hand + 3 eyes = 352
SK = [n for n in NOM if n not in ('hips', 'left_eye', 'right_eye')]; assert len(SK) == 61, len(SK)
def sub(n): r = [n]; [r.extend(sub(h)) for h in HIJO.get(n, [])]; return r
IN = ['skel_' + n for n in SK] + [f'body_{k:03d}' for k in range(100)] + [f'face_{k:03d}' for k in range(100)] + [f'teeth_{k:03d}' for k in range(80)] + [f'hand_{k:03d}' for k in range(8)] + [f'eyes_{k:03d}' for k in range(3)]
NI = len(IN); VB = np.zeros((NI, NV, 3), np.float32); JB = np.zeros((NI, NJ, 3), np.float32)
for k, n in enumerate(SK):
    dlt = J[n] - J[PAR[n]]; s = sub(n); JB[k, [IX[x] for x in s]] = dlt; w = SWc[[IX[x] for x in s]].sum(0); VB[k] = w[:, None] * dlt
cen = V.mean(0)
def campo(k, mask, amp):
    f = rng.normal(size=3) * (2 + k % 7); ph = rng.uniform(0, 6.3, 3); dirv = rng.normal(size=3); dirv /= np.linalg.norm(dirv)
    s = np.sin(V @ f + ph[0]) * np.cos(V[:, 1] * (3 + k % 5) + ph[1]); return (mask * s)[:, None] * dirv * amp
isH = np.zeros(NV); isH[:NH] = 1
for k in range(100): VB[61 + k] = campo(k, 1 - isH, .02 / (1 + k * .1))
for k in range(100): VB[161 + k] = campo(k + 300, isH, .006 / (1 + k * .1))
M = rng.normal(size=(61, 61)) * (np.linspace(.08, .005, 61)[:, None]); M = M.astype(np.float32)
# ---- grupos y resto
G = {'skin': (HP == 0) | (HP == 1) | (HP == 5)}
G = {k: np.concatenate([v, np.zeros(NV - NH, bool)]) for k, v in G.items()}; G['skin'][NH:] = True
def hg(cond): return np.concatenate([cond, np.zeros(NV - NH, bool)])
G['head'] = hg(np.ones(NH, bool)); G['left_eye'] = hg(np.isin(HP, [2, 3, 4]) & (HV[:, 0] > 0)); G['right_eye'] = hg(np.isin(HP, [2, 3, 4]) & (HV[:, 0] < 0))
G['eye_interiors'] = hg(np.isin(HP, [2, 3, 4])); G['eye_exteriors'] = hg(HP == 5); G['upper_teeth_and_gums'] = hg(np.isin(HP, [6, 7]) & (HV[:, 1] > 1.301 + .2)); G['lower_teeth_and_gums'] = hg(np.isin(HP, [6, 7]) & (HV[:, 1] <= 1.301 + .2)); G['tongue'] = hg(HP == 8)
G['left_hand'] = np.zeros(NV, bool); G['right_hand'] = np.zeros(NV, bool)
for s in ('left', 'right'): G[f'{s}_hand'] = SWc[[IX[x] for x in sub(f'{s}_hand')]].sum(0) > .5
GN = list(G); VG = np.array([G[k] for k in GN], np.float32)
out = dict(version=np.array('4.0'), variant=np.array('body'), template_vertex_positions=V, template_joint_positions=JP, vertex_identity_basis=VB, joint_identity_basis=JB,
           expression_basis=np.zeros((383, NV, 3), np.float32), identity_names=np.array(IN), joint_names=np.array(NOM), expression_names=np.array([f'e{k}' for k in range(383)]),
           joint_parent_indices=PI, skinning_weights=SWc, quads=Q, triangles=T, quad_uvs=np.zeros((len(Q), 4, 2), np.float32), triangle_uvs=np.zeros((len(T), 3, 2), np.float32),
           mesh_component_names=np.array(['body']), mirror_indices=np.arange(NV, dtype=np.int32), bone_aligned_template_joint_orientations=B, rotation_frame=np.array('bone_aligned'),
           vertex_groups=VG, vertex_group_names=np.array(GN), skeletal_pca_mapping=M)
out['deformation_rig/joint_names'] = np.array(DN); out['deformation_rig/skinning_weights'] = SW; out['deformation_rig/control_joint_indices'] = CI
out['deformation_rig/twist_driver_indices'] = TD; out['deformation_rig/twist_fractions'] = TF
import os; os.makedirs(os.path.dirname(sal), exist_ok=True); np.savez_compressed(sal, **out)
print('cuerpo de prueba', NV, 'vértices', len(T), 'triángulos', NJ, 'juntas', ND, 'de deformación ->', sal)
