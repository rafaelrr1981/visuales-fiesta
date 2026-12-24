# GNM Body v4 de Google (Apache 2.0) → v2/lib/body/cuerpo.bin.gz, lo que usa Cuerpo 3D (v2/cuerpo.js). Lo corre el despliegue: el modelo
# (gnm_body.npz, ~300 MB) no va en git. Uso: python3 construye.py <gnm_body.npz> <gnm.bin.gz de la cabeza> <salida.bin.gz> [informe.json]
# Qué guarda: la malla en reposo, triángulos y aristas de los cuadriláteros (para el estilo de líneas), material por vértice, los 4 pesos más
# fuertes de las 88 juntas de deformación, el esqueleto (64 juntas, padres, orientación de cada hueso), el aparejo de torsión, una identidad
# reducida (10 direcciones de proporciones del esqueleto, 16 de complexión y 10 de cara) y los 68 gestos OpenXR de nuestra cabeza, que tiene
# la misma malla que el grupo «head» del cuerpo. Formato: u32 largo de la cabecera + cabecera JSON + secciones alineadas a 4 bytes.
import sys, gzip, json, struct, numpy as np
src, cab, sal = sys.argv[1:4]; inf = sys.argv[4] if len(sys.argv) > 4 else None
Z = np.load(src, allow_pickle=False); A = lambda k: np.asarray(Z[k])
s2 = lambda a: [str(x) for x in a.tolist()]
V = A('template_vertex_positions').astype(np.float64); NV = len(V); T = A('triangles').astype(np.int64); Qd = A('quads').astype(np.int64)
NOM = s2(A('joint_names')); NJ = len(NOM); PI = A('joint_parent_indices').astype(int); JP = A('template_joint_positions').astype(np.float64)
B = A('bone_aligned_template_joint_orientations').astype(np.float32).reshape(NJ, 3, 3)
DN = s2(A('deformation_rig/joint_names')); ND = len(DN); SW = A('deformation_rig/skinning_weights').astype(np.float32)
CI = A('deformation_rig/control_joint_indices').astype(int); TD = A('deformation_rig/twist_driver_indices').astype(int); TF = A('deformation_rig/twist_fractions').astype(np.float32)
IN = s2(A('identity_names')); VB = Z['vertex_identity_basis']; JB = A('joint_identity_basis'); M = A('skeletal_pca_mapping').astype(np.float64)
GN = s2(A('vertex_group_names')); VG = A('vertex_groups'); grp = lambda n: VG[GN.index(n)] > .5 if n in GN else np.zeros(NV, bool)
rf = str(A('rotation_frame')) if 'rotation_frame' in Z.files else 'world_aligned'
assert NV < 65536, 'demasiados vértices para índices de 16 bits'; assert SW.shape == (ND, NV), SW.shape
rep = dict(vertices=NV, triangulos=len(T), cuadrilateros=len(Qd), juntas=NJ, deformacion=ND, identidad=len(IN), giros=rf, grupos=GN, juntasNombres=NOM)
buf = bytearray(); S = {}
def mete(k, a):
    a = np.ascontiguousarray(a)
    while len(buf) % 4: buf.append(0)
    S[k] = [len(buf), a.dtype.str, int(a.size)]; buf.extend(a.tobytes())
def cuant(d, bits):
    s = float(np.abs(d).max()) / (32767 if bits == 16 else 127) or 1.0
    return np.round(d / s).astype('<i2' if bits == 16 else 'i1'), s
# ---- malla
mete('v', V.astype('<f4')); mete('tri', T.astype('<u2'))
E = np.concatenate([Qd[:, [0, 1]], Qd[:, [1, 2]], Qd[:, [2, 3]], Qd[:, [3, 0]]]); E = E[E[:, 0] != E[:, 1]]; E = np.unique(np.sort(E, 1), axis=0); mete('ari', E.astype('<u2'))
mat = np.zeros(NV, np.uint8); mat[grp('eye_interiors')] = 1; mat[grp('eye_exteriors')] = 2; mat[grp('upper_teeth_and_gums') | grp('lower_teeth_and_gums')] = 3; mat[grp('tongue')] = 4
mete('mat', mat); rep['material'] = np.bincount(mat, minlength=5).tolist()
# ---- pesos: los 4 más fuertes de las 88 juntas de deformación, en u8 que suman 255
o = np.argsort(-SW, 0)[:4].T; w = np.take_along_axis(SW.T, o, 1); w = np.clip(w, 0, None); w /= w.sum(1, keepdims=True)
wq = np.floor(w * 255).astype(int); r = 255 - wq.sum(1); wq[np.arange(NV), 0] += r
rep['pesoPerdido'] = dict(medio=float(1 - np.sort(SW, 0)[-4:].sum(0).mean()), max=float(1 - np.sort(SW, 0)[-4:].sum(0).min()))
mete('wi', o.astype(np.uint8)); mete('ww', wq.astype(np.uint8))
# ---- esqueleto y aparejo
mete('jp', JP.astype('<f4')); mete('par', PI.astype('<i2')); mete('ori', B.astype('<f4')); mete('ci', CI.astype('<i2')); mete('td', TD.astype('<i2')); mete('tf', TF.astype('<f4'))
# ---- identidad reducida
ix = lambda pre: [i for i, n in enumerate(IN) if n.startswith(pre)]
isk, ibo, ifa = ix('skel_'), ix('body_'), ix('face_')
KS, KB, KF = min(10, len(isk)), min(16, len(ibo)), min(10, len(ifa))
orden = np.argsort(-np.linalg.norm(M, axis=1))[:KS]   # filas de la correlación de huesos con más peso (z ~ N(0, 1))
ids = []; idS = []; idJ = []
for k in range(KS):
    c = M[orden[k]]; dv = np.tensordot(c, VB[isk].astype(np.float64), 1); dj = np.tensordot(c, JB[isk].astype(np.float64), 1)
    q, s = cuant(dv, 16); mete(f'id{len(ids)}', q); idS.append(s); idJ.append(dj.astype(np.float32)); ids.append(f'skel{k}')
for pre, lst, K in (('body', ibo, KB), ('face', ifa, KF)):
    for k in range(K):
        dv = np.asarray(VB[lst[k]], np.float64); q, s = cuant(dv, 8); mete(f'id{len(ids)}', q); idS.append(s); idJ.append(np.asarray(JB[lst[k]], np.float32)); ids.append(f'{pre}{k}')
mete('idj', np.stack(idJ).astype('<f4'))
rep['identidadGuardada'] = dict(skel=KS, body=KB, face=KF, filasSkel=orden.tolist())
# ---- gestos de la cabeza (OpenXR) en los vértices del grupo «head»
b = gzip.decompress(open(cab, 'rb').read()); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); d = b[4 + n:]; HS = h['S']
g = lambda k: np.frombuffer(d, dtype=np.dtype(HS[k][1]), count=HS[k][2], offset=HS[k][0])
HV = g('v').reshape(-1, 3).astype(np.float64); NH = h['nv']; orig = g('orig').astype(int); HT = orig[g('idx').reshape(-1, 3).astype(int)]
hd = np.where(grp('head'))[0]; mapa = None
# qué vértice del cuerpo es cada vértice de nuestra cabeza. Misma malla, pero no tiene por qué ir en el mismo orden: se prueba (1) el orden tal cual,
# (2) pieza a pieza (piel, ojos, dientes, lengua… cada pieza conectada, en su orden) y (3) el más cercano tras encajar posición, giro y tamaño.
def piezas(n, tris):
    par = np.arange(n)
    def raiz(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for a, b, c in tris:
        ra, rb, rc = raiz(a), raiz(b), raiz(c); par[rb] = ra; par[raiz(rc)] = ra
    r = np.array([raiz(x) for x in range(n)]); return [np.where(r == u)[0] for u in np.unique(r)]
ht = set(map(tuple, np.sort(HT, 1).tolist()))
def acierto(m):   # qué parte de los triángulos de la cabeza existen en el cuerpo con este reparto
    inv = -np.ones(NV, int); inv[m] = np.arange(NH); bt = T[np.all(inv[T] >= 0, 1)]; bt = set(map(tuple, np.sort(inv[bt], 1).tolist())); return len(ht & bt) / max(1, len(ht))
rep['cabezaGrupo'] = dict(n=int(len(hd)), nCabeza=NH, desde=int(hd.min()) if len(hd) else -1, hasta=int(hd.max()) if len(hd) else -1)
HVb = V[hd] if len(hd) else np.zeros((0, 3)); rep['cabezaCaja'] = dict(nuestra=[np.round(HV.min(0), 3).tolist(), np.round(HV.max(0), 3).tolist()], cuerpo=[np.round(HVb.min(0), 3).tolist(), np.round(HVb.max(0), 3).tolist()] if len(hd) else [])
if len(hd) == NH:
    a = acierto(hd); rep['cabezaMismaMalla'] = round(a, 4)
    if a > .95: mapa = hd; rep['cabezaReparto'] = 'orden'
    else:   # pieza a pieza
        inv = -np.ones(NV, int); inv[hd] = np.arange(NH); bt = inv[T[np.all(inv[T] >= 0, 1)]]
        PH, PB = piezas(NH, HT), piezas(NH, bt); rep['cabezaPiezas'] = dict(nuestra=sorted([len(x) for x in PH], reverse=True)[:12], cuerpo=sorted([len(x) for x in PB], reverse=True)[:12])
        m = -np.ones(NH, int); libres = list(range(len(PB))); cH = HV.mean(0); cB = HVb.mean(0); pz = []
        for ph in sorted(PH, key=len, reverse=True):
            if len(ph) < 8: continue
            cand = [k for k in libres if len(PB[k]) == len(ph)]
            if not cand: continue
            k = min(cand, key=lambda k: np.linalg.norm((HVb[PB[k]].mean(0) - cB) - (HV[ph].mean(0) - cH))); libres.remove(k); m[ph] = PB[k]; pz.append(len(ph))
        rep['cabezaPiezasIguales'] = pz
        # lo que no tiene pieza gemela (córneas sin triángulos en nuestra cabeza): el más cercano entre lo que sobra, tras encajar con lo ya emparejado
        if (m >= 0).sum() > 100:
            from scipy.spatial import cKDTree
            ok_ = m >= 0; X0, Y0 = HV[ok_], HVb[m[ok_]]; mx, my = X0.mean(0), Y0.mean(0); U, Sg, Vt = np.linalg.svd((Y0 - my).T @ (X0 - mx)); D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U @ Vt)); Rr = U @ D @ Vt; sc = (Sg * np.diag(D)).sum() / ((X0 - mx) ** 2).sum()
            XA = ((HV - mx) @ Rr.T) * sc + my; rep['cabezaEncajePiezas'] = round(float(np.linalg.norm(XA[ok_] - Y0, axis=1).mean()), 5)
            usados = np.zeros(NH, bool); usados[m[ok_]] = True; resto = np.where(~usados)[0]
            if (~ok_).any() and len(resto): kd = cKDTree(HVb[resto]); dd, kk = kd.query(XA[~ok_]); m[~ok_] = resto[kk]; rep['cabezaRestoCercano'] = dict(n=int((~ok_).sum()), media=round(float(dd.mean()), 5))
            elif (~ok_).any(): kd = cKDTree(HVb); dd, kk = kd.query(XA[~ok_]); m[~ok_] = kk
            a2 = acierto(hd[m]); rep['cabezaPorPiezas'] = round(a2, 4)
            if a2 > .9: mapa = hd[m]; rep['cabezaReparto'] = 'piezas'
if mapa is None and len(hd):   # el más cercano tras encajar (posición, giro y tamaño; unas vueltas)
    from scipy.spatial import cKDTree
    kd = cKDTree(HVb); X = HV.copy(); X = (X - X.mean(0)) * (HVb.std() / HV.std()) + HVb.mean(0)
    for it in range(30):
        dist, k = kd.query(X); Y = HVb[k]; mx, my = X.mean(0), Y.mean(0); A0, B0 = X - mx, Y - my; U, Sg, Vt = np.linalg.svd(B0.T @ A0); D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U @ Vt)); Rr = U @ D @ Vt; sc = (Sg * np.diag(D)).sum() / (A0 ** 2).sum(); X = (A0 @ Rr.T) * sc + my
    dist, k = kd.query(X); rep['cabezaCercana'] = dict(media=round(float(dist.mean()), 5), p95=round(float(np.percentile(dist, 95)), 5), max=round(float(dist.max()), 5), repetidos=int(NH - len(np.unique(k))))
    if dist.mean() < .003: mapa = hd[k]; rep['cabezaReparto'] = 'cercano'; rep['cabezaPorCercania'] = round(acierto(hd[k]) if len(np.unique(k)) == NH else 0, 4)
gestos = mapa is not None
if not gestos: mapa = np.zeros(NH, int); rep['cabezaReparto'] = 'sin gestos'
mete('cab', mapa.astype('<u2'))
exS = []; EXN = h['ex'] if gestos else []
for k in range(len(EXN)):
    xi = g(f'xi{k}').astype(int); xd = g(f'xd{k}').astype(np.float64) * h['exS'][k]
    mete(f'xi{k}', mapa[xi].astype('<u2')); q, s = cuant(xd.reshape(-1, 3), 8 if np.abs(xd).max() < .004 else 16); mete(f'xd{k}', q); exS.append(s)
cabj = dict(nv=NV, nt=len(T), na=len(E), nj=NJ, nd=ND, ids=ids, idS=idS, ex=EXN, exS=exS, juntas=NOM, def_=DN, giros=rf, S=S, v=1)
cj = json.dumps(cabj).encode()
while len(cj) % 4: cj += b' '
todo = struct.pack('<I', len(cj)) + cj + bytes(buf); open(sal, 'wb').write(gzip.compress(todo, 9) if sal.endswith('.gz') else todo)
import os; rep['tamMB'] = round(os.path.getsize(sal) / 1e6, 2); print(json.dumps({k: v for k, v in rep.items() if k not in ('juntasNombres', 'grupos')}, ensure_ascii=False))
# para revisar a mano en el registro del despliegue: dónde está cada junta y cómo son los dedos (marioneta.js decide con esto qué tramo es cada hueso)
print('grupos:', ' '.join(GN)); print('ejes: izquierda', np.round(JP[NOM.index('left_arm')] - JP[NOM.index('right_arm')], 3).tolist(), 'altura', round(float(V[:, 1].max() - V[:, 1].min()), 3))
for i, nm in enumerate(NOM): print(f'  {i:2d} {nm:28s} padre {NOM[PI[i]] if i else "-":28s}', np.round(JP[i], 3).tolist(), 'eje', np.round(B[i][:, 2].astype(float), 2).tolist())
for sd in ('left', 'right')[:1]:
    for f in ('thumb', 'index', 'middle', 'ring', 'pinky'):
        c = [NOM.index(f'{sd}_hand_{f}_{k}') for k in range(1, 5) if f'{sd}_hand_{f}_{k}' in NOM]; h0 = JP[NOM.index(f'{sd}_hand')]
        print('  dedo', f, 'distancia a la muñeca', [round(float(np.linalg.norm(JP[j] - h0)), 3) for j in c], 'tramos', [round(float(np.linalg.norm(JP[c[k + 1]] - JP[c[k]])), 3) for k in range(len(c) - 1)], 'pesos en el último', round(float(SW[DN.index(NOM[c[-1]])].sum()), 1))
print('aparejo:', [(DN[d], NOM[CI[d]], NOM[TD[d]] if TD[d] >= 0 else '-', round(float(TF[d]), 2)) for d in range(ND) if TD[d] >= 0 or d >= NJ])
if inf: json.dump(rep, open(inf, 'w'), indent=1)
