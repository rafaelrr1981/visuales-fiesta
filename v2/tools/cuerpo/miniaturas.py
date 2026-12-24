# Miniaturas de Cuerpo 3D (índice y fichas de opciones), dibujadas en el despliegue con el modelo de verdad: aquí no se puede bajar.
#   python3 miniaturas.py <gnm_body.npz> <repositorio google/gnm> <carpeta de la web (_site)>
# Postura de baile con las cuentas de Google, y un dibujo sencillo por triángulos en numpy (a doble tamaño y reducido) que imita los estilos de
# cuerpofx.js: arcilla, malla, rayos y puntos, con los colores de CU_PAL. No es el dibujo de la app: solo una muestra fiel para elegir.
import sys, os, numpy as np
from PIL import Image, ImageFilter
src, repo, web = sys.argv[1:4]; sys.path.insert(0, repo)
from gnm.shape import gnm_common, gnm_deformation_rig
Z = np.load(src, allow_pickle=False); A = lambda k: np.asarray(Z[k])
V = A('template_vertex_positions').astype(np.float64); JP = A('template_joint_positions').astype(np.float64); PI = [int(x) for x in A('joint_parent_indices')]
NOM = [str(x) for x in A('joint_names')]; IX = {n: i for i, n in enumerate(NOM)}; T = A('triangles').astype(np.int64); Q = A('quads').astype(np.int64)
B = A('bone_aligned_template_joint_orientations').astype(np.float64); GN = [str(x) for x in A('vertex_group_names')]; VG = A('vertex_groups')
rig = gnm_deformation_rig.DeformationRig.from_flat_dict({k: Z[k] for k in Z.files if k.startswith('deformation_rig/')})
cornea = VG[GN.index('eye_exteriors')] > .5 if 'eye_exteriors' in GN else np.zeros(len(V), bool)
nor = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
izq = nor(JP[IX['left_arm']] - JP[IX['right_arm']]); up = np.array([0, 1., 0]); fr = nor(np.cross(izq, up))
# ---- postura (giros locales en ejes del mundo, como cuerpo.js)
R = np.zeros((len(NOM), 3)); bone = lambda a, b: nor(JP[IX[b]] - JP[IX[a]])
def gira(n, eje, a):
    if n in IX: R[IX[n]] = nor(np.asarray(eje, float)) * a
gira('hips', up, 0.28); gira('spine_2', up, -0.12); gira('spine_3', fr, 0.05); gira('neck', izq, 0.08); gira('head', fr, 0.16)
gira('left_arm', fr, 1.45); gira('left_elbow', np.cross(bone('left_elbow', 'left_hand'), fr), 0.7)
gira('right_arm', fr, 0.35); gira('right_elbow', np.cross(bone('right_elbow', 'right_hand'), fr), 1.25)
gira('left_leg', fr, -0.1); gira('right_leg', izq, -0.15); gira('right_knee', np.cross(bone('right_knee', 'right_foot'), -fr), 0.35)
for s in ('left', 'right'):
    for f in ('index', 'middle', 'ring', 'pinky'):
        for k in (2, 3):
            n = f'{s}_hand_{f}_{k}'
            if n in IX: gira(n, np.cross(bone(f'{s}_hand_{f}_{k - 1}', n), -fr) if f'{s}_hand_{f}_{k - 1}' in IX else izq, 0.35)
ct = gnm_common.joint_transforms_world(JP, R, np.zeros(3), PI); dt = gnm_deformation_rig.deformation_joint_transforms_world(ct, R, B, rig)
P = gnm_common.apply_linear_blend_skinning_with_transforms(V, JP[rig.control_joint_indices], dt, np.asarray(rig.skinning_weights, np.float64))
P[:, 1] -= min(P[:, 1].min(), 0)
Nv = np.zeros_like(P); tn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
for k in range(3): np.add.at(Nv, T[:, k], tn)
Nv = nor(Nv); J = ct[:, :3, 3]
PAL = [dict(b=(.62, .62, .64), a=(1, .86, .62), r=(.55, .65, .85), f=(.012, .013, .016)), dict(b=(.10, .09, .14), a=(1, .18, .85), r=(.1, .9, 1), f=(.008, .004, .02)),
       dict(b=(.75, .52, .22), a=(1, .78, .35), r=(1, .55, .2), f=(.02, .012, .006)), dict(b=(.55, .66, .78), a=(.55, .85, 1), r=(.75, .9, 1), f=(.004, .01, .022)),
       dict(b=(.16, .08, .06), a=(1, .36, .08), r=(1, .15, .05), f=(.016, .004, .002))]
W, H = 640, 480
def camara(medio=False, yaw=0.32):
    d = nor(fr * np.cos(yaw) + izq * np.sin(yaw)); top = P[:, 1].max()
    cy, al = ((J[IX['hips'], 1] + top) / 2 + .05, top - J[IX['hips'], 1] + .55) if medio else ((top + 0) / 2, top + .25)
    cen = np.array([J[0, 0], cy, J[0, 2]]); dist = al * .5 / np.tan(.31); eye = cen + d * dist + up * dist * .06
    z = nor(eye - cen); x = nor(np.cross(up, z)); y = np.cross(z, x); return eye, x, y, z, 1 / np.tan(.31)
def proyecta(X, cam):
    eye, x, y, z, f = cam; q = X - eye; cz = -(q @ z); return np.stack([W / 2 + (q @ x) / cz * f * H / 2, H / 2 - (q @ y) / cz * f * H / 2, cz], 1)
def raster(S, tris):
    zb = np.full((H, W), np.inf); ib = np.full((H, W), -1, np.int64)
    a, b, c = S[tris[:, 0]], S[tris[:, 1]], S[tris[:, 2]]
    x0 = np.clip(np.floor(np.minimum(np.minimum(a[:, 0], b[:, 0]), c[:, 0])).astype(int), 0, W - 1); x1 = np.clip(np.ceil(np.maximum(np.maximum(a[:, 0], b[:, 0]), c[:, 0])).astype(int), 0, W - 1)
    y0 = np.clip(np.floor(np.minimum(np.minimum(a[:, 1], b[:, 1]), c[:, 1])).astype(int), 0, H - 1); y1 = np.clip(np.ceil(np.maximum(np.maximum(a[:, 1], b[:, 1]), c[:, 1])).astype(int), 0, H - 1)
    for t in range(len(tris)):
        if x1[t] < x0[t] or y1[t] < y0[t]: continue
        xs, ys = np.meshgrid(np.arange(x0[t], x1[t] + 1) + .5, np.arange(y0[t], y1[t] + 1) + .5)
        A_, B_, C_ = a[t], b[t], c[t]; d = (B_[1] - C_[1]) * (A_[0] - C_[0]) + (C_[0] - B_[0]) * (A_[1] - C_[1])
        if abs(d) < 1e-9: continue
        l1 = ((B_[1] - C_[1]) * (xs - C_[0]) + (C_[0] - B_[0]) * (ys - C_[1])) / d; l2 = ((C_[1] - A_[1]) * (xs - C_[0]) + (A_[0] - C_[0]) * (ys - C_[1])) / d; l3 = 1 - l1 - l2
        m = (l1 >= -1e-4) & (l2 >= -1e-4) & (l3 >= -1e-4)
        if not m.any(): continue
        zz = l1 * A_[2] + l2 * B_[2] + l3 * C_[2]; sy, sx = ys[m].astype(int), xs[m].astype(int); zm = zz[m]; ok = zm < zb[sy, sx]
        zb[sy[ok], sx[ok]] = zm[ok]; ib[sy[ok], sx[ok]] = t
    return zb, ib
def fondo(pal, suelo, cam, S):
    img = np.ones((H, W, 3)) * np.array(pal['f']) * 1.6
    if suelo:
        yy, xx = np.mgrid[0:H, 0:W]; fp = proyecta(np.array([[J[0, 0], 0, J[0, 2]]]), cam)[0]; r = ((xx - fp[0]) / (W * .5)) ** 2 + ((yy - fp[1]) / (H * .1)) ** 2
        img += (np.array(pal['b']) * .06 + np.array(pal['a']) * .04)[None, None] * np.exp(-r * 2)[..., None] * (yy > fp[1] - H * .12)[..., None]
    return img
def dibuja(nombre, est=0, pal=0, suelo=1, medio=False):
    p = PAL[pal]; cam = camara(medio); S = proyecta(P, cam); vis = ~cornea[T].any(1); tris = T[vis]
    eye = cam[0]; vdir = nor(eye - P); Lk = nor(-cam[3] * -1 + izq * .8 + up * 1.2); Lk = nor(cam[3] + izq * .7 + up * 1.1); Lr = nor(-cam[3] + up * .4)
    img = fondo(p, suelo, cam, S); zb, ib = raster(S, tris); m = ib >= 0
    if suelo == 1:   # sombra: el cuerpo aplastado contra el suelo
        Ps = P - Lk[None] * (P[:, 1:2] / Lk[1]); Ps[:, 1] = 0; zs, isb = raster(proyecta(Ps, cam), tris); img[isb >= 0] *= .45
    if suelo == 2:   # espejo
        Pm = P.copy(); Pm[:, 1] *= -1; zm, imb = raster(proyecta(Pm, cam), tris); mm = (imb >= 0) & ~m; tt = tris[imb[mm]]; n = Nv[tt].mean(1); n[:, 1] *= -1
        img[mm] += np.array(p['b'])[None] * (0.15 + 0.5 * np.clip(n @ Lk, 0, 1))[:, None] * .3
    if est == 0:
        tt = tris[ib[m]]; n = nor(Nv[tt].mean(1)); v = nor(eye - P[tt].mean(1)); di = np.clip(n @ Lk, 0, 1); hem = .5 + .5 * n[:, 1]; h = nor(Lk[None] + v); sp = np.clip((n * h).sum(1), 0, 1) ** 70 * .6
        fresn = (1 - np.clip((n * v).sum(1), 0, 1)) ** 3; base = np.array(p['b'])
        c = base[None] * (.18 + .22 * hem[:, None] + .85 * (di ** 2)[:, None] + .25 * np.clip(di * .6 + .4, 0, 1)[:, None]) + sp[:, None] + np.array(p['r'])[None] * (fresn * (.35 + .5 * np.clip(n @ Lr, 0, 1)))[:, None]
        img[m] = c
    elif est == 1:
        tt = tris[ib[m]]; img[m] = np.array(p['b']) * .05 + np.array(p['f'])
        E = np.concatenate([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]]); E = np.unique(np.sort(E[E[:, 0] != E[:, 1]], 1), axis=0)
        L = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); acc = np.zeros((H, W))
        for k in np.linspace(0, 1, 6):
            X = P[E[:, 0]] * (1 - k) + P[E[:, 1]] * k; s = proyecta(X, cam); xi, yi = s[:, 0].astype(int), s[:, 1].astype(int); ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
            xi, yi, zz, ll = xi[ok], yi[ok], s[ok, 2], L[ok]; front = zz <= zb[yi, xi] + 0.01; np.add.at(acc, (yi[front], xi[front]), np.clip(ll[front] / .018, .12, 1) * .5)
        img += np.array(p['a'])[None, None] * np.clip(acc, 0, 1.5)[..., None]
    elif est in (2, 3):
        acc = np.zeros((H, W, 3)); s = S; xi, yi = s[:, 0].astype(int), s[:, 1].astype(int); ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H) & ~cornea
        n = Nv; v = vdir; fres = (1 - np.abs((n * v).sum(1))) ** 2.2
        if est == 2: w = (.035 + 1.25 * fres)[ok] * .5; col = np.array(p['a'])
        else: front = s[:, 2] <= zb[np.clip(yi, 0, H - 1), np.clip(xi, 0, W - 1)] + .02; ok &= front; w = (.25 + .75 * np.clip(n @ Lk, 0, 1))[ok] * 1.4; col = np.array(p['a'])
        np.add.at(acc, (yi[ok], xi[ok]), w[:, None] * col[None]); img += acc
        if est == 2:
            for j in range(1, len(NOM)):
                if 'eye' in NOM[j]: continue
                for k in np.linspace(0, 1, 40):
                    q = proyecta((J[j] * (1 - k) + J[PI[j]] * k)[None], cam)[0]; x, y = int(q[0]), int(q[1])
                    if 0 <= x < W and 0 <= y < H: img[y, x] += np.array(p['a']) * .8
    im = Image.fromarray((np.clip(img, 0, 1) ** (1 / 1.25) * 255).astype(np.uint8)); glow = im.filter(ImageFilter.GaussianBlur(10))
    im = Image.blend(im, Image.fromarray(np.clip(np.asarray(im, float) + np.asarray(glow, float) * (.35 if est else .15), 0, 255).astype(np.uint8)), 1)
    im = im.resize((320, 240), Image.LANCZOS); os.makedirs(os.path.dirname(nombre), exist_ok=True); im.save(nombre, 'WEBP', quality=82); print('miniatura', nombre)
TH = os.path.join(web, 'thumbs'); OP = os.path.join(web, 'opts')
for n, o in [('arcilla', {}), ('malla-neon', dict(est=1, pal=1, suelo=2)), ('cristal', dict(est=2, pal=3, suelo=0)), ('polvo-de-oro', dict(est=3, pal=2, suelo=2)),
             ('ecos-de-cristal', dict(est=2, pal=1, suelo=0)), ('espejo-de-oro', dict(pal=2, suelo=2)), ('brasa', dict(pal=4))]: dibuja(f'{TH}/cuerpo-3d-{n}.webp', **o)
for k, e in enumerate(('arcilla', 'malla', 'rayos', 'puntos')): dibuja(f'{OP}/cuests-{e}.webp', est=k, pal=[0, 1, 3, 2][k], suelo=1)
for k, e in enumerate(('sin-suelo', 'sombra', 'espejo')): dibuja(f'{OP}/cusuelos-{e}.webp', suelo=k)
for k, e in enumerate(('automatico', 'cuerpo-entero', 'medio-cuerpo')): dibuja(f'{OP}/cuencs-{e}.webp', medio=(k == 2))
