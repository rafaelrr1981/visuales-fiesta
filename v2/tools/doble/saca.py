import numpy as np,json,cv2,sys,os
from ai_edge_litert.interpreter import Interpreter
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
P='/tmp/gnm/Pdaa_gnm-face-tracker/'
it=Interpreter(P+'models/landmarks_edge_xxs.tflite',num_threads=2); it.allocate_tensors(); I=it.get_input_details()[0]['index']; O=[o['index'] for o in it.get_output_details()]
def glr(im,roi):
    x,y,s=roi; k=448/s; M=np.float32([[k,0,-x*k],[0,k,-y*k]])
    c=cv2.warpAffine(im,M,(448,448),flags=cv2.INTER_AREA if k<1 else cv2.INTER_LINEAR); it.set_tensor(I,c[None]); it.invoke()
    p=it.get_tensor(O[0])[0]/k+[x,y]; v=np.sqrt(np.maximum(it.get_tensor(O[1])[0,:,0],0))/448; return p,v
def sq(p,e=.2):
    a=p.min(0);b=p.max(0);c=(a+b)/2;s=(b-a).max()*(1+e); return (c[0]-s/2,c[1]-s/2,s)
for n in ['man_faces','woman_faces','sample']:
    f=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='/home/claude/visuales-fiesta/v2/lib/mpt/face_landmarker.task'),running_mode=vision.RunningMode.VIDEO,output_face_blendshapes=True))
    c=cv2.VideoCapture(P+f'samples/{n}.mp4'); fps=c.get(5); i=0; roi=None; out=[]
    os.makedirs(n,exist_ok=True)
    while True:
        ok,b=c.read()
        if not ok: break
        im=cv2.cvtColor(b,cv2.COLOR_BGR2RGB); h,w=im.shape[:2]
        r=f.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB,data=im),int(i*1000/fps)); L=None;bs=None
        if r.face_landmarks: L=[[q.x*w,q.y*h,q.z*w] for q in r.face_landmarks[0]]; bs={q.category_name:round(q.score,4) for q in r.face_blendshapes[0]}
        if roi is None: roi=sq(np.array(L)[:,:2]) if L else (0,0,max(w,h))
        p,v=glr(im,roi); med=float(np.median(v))
        if med<.05: roi=sq(p)
        else: roi=None
        out.append(dict(mp=np.round(L,2).tolist() if L else None,bs=bs,glr=np.round(p,2).tolist(),sig=np.round(v,5).tolist(),med=med)); i+=1
    json.dump(dict(w=w,h=h,fps=fps,F=out),open(n+'.json','w')); print(n,len(out),w,h,fps, np.mean([o['med'] for o in out]), sum(o['mp'] is None for o in out))
