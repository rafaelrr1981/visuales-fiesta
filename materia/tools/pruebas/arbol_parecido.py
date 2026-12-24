"""Cuánto se parece lo dibujado a la imagen exacta, por trozos de 24 px y dejando que cada trozo se mueva 5 px (1 = igual, 0 = nada que ver)."""
import cv2, numpy as np, sys
R = []; E = []
for i in range(int(sys.argv[2])):
    a = cv2.cvtColor(cv2.imread(f'{sys.argv[1]}_{i}.ppm'), cv2.COLOR_BGR2GRAY); w = a.shape[1] // 2; g, r = a[:, :w], a[:, w:]
    for y in range(8, 420, 24):
        for x in range(8, w - 32, 24):
            t = g[y:y + 24, x:x + 24]
            if t.std() < 9: continue
            b = r[y - 5:y + 29, x - 5:x + 29]; E.append(min(2, b.std() / t.std())); R.append(0 if b.std() < 1 else float(cv2.matchTemplate(b, t, cv2.TM_CCOEFF_NORMED).max()))
print(np.mean(R))
