# lo que descifra escaner.js frente a cv2.structured_light, en 20.000 puntos al azar (antes: genera.py cerca y node t_cv.mjs)
import cv2,numpy as np
g=cv2.structured_light.GrayCodePattern.create(480,270); g.setWhiteThreshold(5); L=[cv2.imread(f'/tmp/mapa/esc_cerca/{k:02d}.png',0) for k in range(36)]
X=np.fromfile('/tmp/mapa/cx.u16',np.uint16).reshape(1080,1920); Y=np.fromfile('/tmp/mapa/cy.u16',np.uint16).reshape(1080,1920); A=np.fromfile('/tmp/mapa/am.f32',np.float32).reshape(1080,1920); r=np.random.default_rng(2); n=igual=0
while n<20000:
    x,y=int(r.integers(1920)),int(r.integers(1080))
    if A[y,x]<20: continue
    e,p=g.getProjPixel(L,x,y)
    if not e: n+=1; igual+=p[0]==int(X[y,x]) and p[1]==int(Y[y,x])
print('iguales a OpenCV:',igual,'de',n)
