# Posturas de prueba calculadas con el código de Google (gnm/shape/gnm_common.py y gnm_deformation_rig.py), para que compara.mjs mida
# cuánto se aparta nuestro cuerpo.js. Uso: python3 referencia.py <gnm_body.npz> <carpeta del repositorio google/gnm> <informe.json> <salida.json>
# La identidad usa solo las direcciones que guarda construye.py (las del informe), así que la diferencia mide nuestras cuentas y el redondeo.
import sys, json, numpy as np
src, repo, inf, sal = sys.argv[1:5]; sys.path.insert(0, repo)
from gnm.shape import gnm_common, gnm_deformation_rig
Z = np.load(src, allow_pickle=False); A = lambda k: np.asarray(Z[k]); R = json.load(open(inf))
V = A('template_vertex_positions').astype(np.float64); JP = A('template_joint_positions').astype(np.float64); PI = [int(x) for x in A('joint_parent_indices')]
VB = Z['vertex_identity_basis']; JB = A('joint_identity_basis'); IN = [str(x) for x in A('identity_names')]; M = A('skeletal_pca_mapping').astype(np.float64)
B = A('bone_aligned_template_joint_orientations').astype(np.float64); NJ = len(JP)
rig = gnm_deformation_rig.DeformationRig.from_flat_dict({k: Z[k] for k in Z.files if k.startswith('deformation_rig/')})
bone = str(A('rotation_frame')) == 'bone_aligned' if 'rotation_frame' in Z.files else False
ix = lambda pre: [i for i, n in enumerate(IN) if n.startswith(pre)]
isk, ibo, ifa = ix('skel_'), ix('body_'), ix('face_'); G = R['identidadGuardada']; filas = G['filasSkel']
rng = np.random.default_rng(11); casos = []; paso = max(1, len(V) // 3000)
for c in range(6):
    zs = rng.normal(size=G['skel']) * (0 if c == 0 else 1); zb = rng.normal(size=G['body']) * (0 if c == 0 else 1); zf = rng.normal(size=G['face']) * (0 if c == 0 else 1)
    ide = np.zeros(len(IN)); ide[isk] = zs @ M[filas]; ide[[ibo[k] for k in range(G['body'])]] = zb; ide[[ifa[k] for k in range(G['face'])]] = zf
    rot = rng.normal(size=(NJ, 3)) * (0 if c == 0 else (.35 if c < 4 else .8)); tr = rng.normal(size=3) * .2
    vb = V + np.tensordot(ide, VB.astype(np.float64), 1); jb = JP + np.tensordot(ide, JB.astype(np.float64), 1)
    rw = np.einsum('jmn,jn->jm', B, rot) if bone else rot
    ct = gnm_common.joint_transforms_world(jb, rw, tr, PI)
    dt = gnm_deformation_rig.deformation_joint_transforms_world(ct, rw, B, rig)
    dj = jb[rig.control_joint_indices] if rig.has_helper_joints else jb
    out = gnm_common.apply_linear_blend_skinning_with_transforms(vb, dj, dt, np.asarray(rig.skinning_weights, np.float64))
    casos.append(dict(zs=zs.tolist(), zb=zb.tolist(), zf=zf.tolist(), rot=rot.tolist(), tr=tr.tolist(), paso=paso, v=np.round(out[::paso], 6).tolist(), j=np.round(ct[:, :3, 3], 6).tolist()))
json.dump(dict(giros='bone' if bone else 'world', casos=casos), open(sal, 'w'))
print('referencia:', len(casos), 'posturas,', len(casos[0]['v']), 'vértices cada una ->', sal)
