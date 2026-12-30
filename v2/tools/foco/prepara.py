# prepara.py <carpeta de salida> <secuencia TUM…>: pasa las redes por vídeos grabados con un sensor de distancia (TUM RGB-D, CC BY 4.0) y deja al lado la distancia de verdad.
# Sirve para saber cuánto se equivoca el foco de la cámara y con qué número hay que corregir cada tamaño de imagen y cada objetivo. Solo se ejecuta en GitHub (mide-foco.yml).
import sys, os, json, glob, numpy as np, onnxruntime as ort
from PIL import Image
OUT = sys.argv[1]; SEQ = sys.argv[2:]; os.makedirs(OUT, exist_ok=True); F0 = 535.4   # focal de la cámara de fr3 (px, a 640 de ancho)
SM, SS = np.array([0.485, 0.456, 0.406], np.float32), np.array([0.229, 0.224, 0.225], np.float32); op = ort.SessionOptions(); op.intra_op_num_threads = 4
red = {'metros': ort.InferenceSession('/tmp/foco/m/model.onnx', op), 'metros8': ort.InferenceSession('/tmp/foco/m/model_quantized.onnx', op), 'rapida': ort.InferenceSession('/tmp/m/package/ONNX/fastdepth_7.onnx', op)}
import mediapipe as mp; from mediapipe.tasks import python as T; from mediapipe.tasks.python import vision as V
seg = V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=T.BaseOptions(model_asset_path='/tmp/foco/seg.tflite'), output_category_mask=True))
pose = V.PoseLandmarker.create_from_options(V.PoseLandmarkerOptions(base_options=T.BaseOptions(model_asset_path='/tmp/foco/pose.task'), num_poses=4, min_pose_detection_confidence=0.45, min_pose_presence_confidence=0.45))
def lee(d, n): return [(float(a), b) for a, b in (l.split()[:2] for l in open(f'{d}/{n}.txt') if l[0] != '#')]
def mira(nom, im, w, h):
    s = red[nom]; a = np.asarray(im.resize((w, h), Image.BILINEAR), np.float32) / 255
    if nom != 'rapida': a = (a - SM) / SS
    return np.asarray(s.run(None, {s.get_inputs()[0].name: a.transpose(2, 0, 1)[None].astype(np.float32)})[0], np.float32).reshape(h, w)
def hondo(D, w, h):   # la distancia de verdad al tamaño de la red: cinco muestras por casilla y la mediana de las que valen (el sensor deja huecos)
    H, W = D.shape; q = np.stack([D[np.clip(((np.arange(h) + v) * H / h).astype(int), 0, H - 1)][:, np.clip(((np.arange(w) + u) * W / w).astype(int), 0, W - 1)] for u, v in ((.5, .5), (.2, .3), (.8, .3), (.2, .75), (.8, .75))]); q = np.where(q > 0, q, np.nan)
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore'); return np.nan_to_num(np.nanmedian(q, 0)).astype(np.float32)
# forma: (recorte del ancho, proporción). El recorte imita un objetivo más largo; la vertical, el móvil de pie
FORMAS = {'ancha': (1, 16 / 9), 'cerca': (0.6, 16 / 9), 'pie': (0.42, 9 / 16)}; TAM = [('metros', 280), ('metros', 336), ('metros', 392), ('metros', 448), ('metros8', 336), ('rapida', 224)]
IDX = []
for q in SEQ:
    R, D = lee(q, 'rgb'), lee(q, 'depth'); td = np.array([a for a, _ in D]); paso = max(1, len(R) // 18)
    for i in range(5, len(R), paso):
        j = int(np.argmin(abs(td - R[i][0])))
        if abs(td[j] - R[i][0]) > 0.02: continue
        im0 = Image.open(f'{q}/{R[i][1]}').convert('RGB'); d0 = np.asarray(Image.open(f'{q}/{D[j][1]}'), np.float32) / 5000
        for fo, (cw, as_) in FORMAS.items():
            W = 640 * cw; H = min(480, W / as_); W = H * as_; x0, y0 = (640 - W) / 2, (480 - H) / 2; c = tuple(round(v) for v in (x0, y0, x0 + W, y0 + H)); im = im0.crop(c); d = d0[c[1]:c[3], c[0]:c[2]]; largo = max(W, H)
            k = 256 / largo; sw, sh = max(8, round(im.width * k / 4) * 4), max(8, round(im.height * k / 4) * 4); m = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im.resize((sw, sh), Image.BILINEAR)).copy())).category_mask.numpy_view().astype(np.uint8).reshape(sh, sw)
            n = f'{len(IDX):04d}'; m.tofile(f'{OUT}/{n}.seg'); im.resize((round(im.width * 480 / largo), round(im.height * 480 / largo)), Image.LANCZOS).save(f'{OUT}/{n}.jpg', quality=85)
            e = {'n': n, 'seq': os.path.basename(q), 'forma': fo, 'fx': F0 / largo, 'sw': sw, 'sh': sh, 'W': im.width, 'H': im.height, 'redes': []}; r = pose.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im).copy())); e['P'] = [{'il': [{'x': q.x, 'y': q.y, 'visibility': q.visibility} for q in a], 'wl': [{'x': q.x, 'y': q.y, 'z': q.z} for q in b]} for a, b in zip(r.pose_landmarks, r.pose_world_landmarks)]
            for nom, L in TAM:
                if nom == 'rapida': w = h = 224
                else: w, h = (L, max(14, round(L * H / W / 14) * 14)) if W >= H else (max(14, round(L * W / H / 14) * 14), L)
                mira(nom, im, w, h).tofile(f'{OUT}/{n}.{nom}{L}'); g = f'{OUT}/{n}.v{w}x{h}'
                if not os.path.exists(g): hondo(d, w, h).tofile(g)
                e['redes'].append({'k': f'{nom}{L}', 'w': w, 'h': h})
            IDX.append(e)
    print(q, len(IDX), flush=True)
json.dump(IDX, open(f'{OUT}/indice.json', 'w'))
