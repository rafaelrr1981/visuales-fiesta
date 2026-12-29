import cv2,numpy as np,mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
F=[];c=cv2.VideoCapture('/tmp/gnm/Pdaa_gnm-face-tracker/samples/man_faces.mp4')
while True:
    ok,b=c.read()
    if not ok: break
    F.append(cv2.cvtColor(b,cv2.COLOR_BGR2RGB))
def corre(G,modo,fps):
    f=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='/home/claude/visuales-fiesta/v2/lib/mpt/face_landmarker.task'),running_mode=modo)); O=[]
    for i,im in enumerate(G):
        m=mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(im)); r=f.detect_for_video(m,int(i*1000/fps)) if modo==vision.RunningMode.VIDEO else f.detect(m); h,w=im.shape[:2]; O.append([[p.x*w,p.y*h] for p in r.face_landmarks[0]] if r.face_landmarks else np.full((478,2),np.nan))
    return np.array(O)
for fps in (25,):
  for hz,amp in ((0.5,190),(1.3,190),(2.2,120)):
    t=np.arange(len(F))/fps; off=np.round(280+amp*np.sin(2*np.pi*t*hz)).astype(int); G=[f[:,o:o+720] for f,o in zip(F,off)]
    a=corre(G,vision.RunningMode.VIDEO,fps); b=corre(G,vision.RunningMode.IMAGE,fps); d=(a-b)[:,:468,0].mean(1); v=np.gradient(-off.astype(float)); ok=np.isfinite(d); ok[:5]=False
    print('hz',hz,'retraso (fotogramas)',round(-(d[ok]*v[ok]).sum()/(v[ok]**2).sum(),3),'temblor vídeo',round(np.nanmedian(abs(a[2:]-2*a[1:-1]+a[:-2]))/2,2),'imagen suelta',round(np.nanmedian(abs(b[2:]-2*b[1:-1]+b[:-2]))/2,2))
