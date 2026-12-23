# corre.py vda|da2 [largo] [n]: profundidad con el modelo real, cada fotograma a .npy
import sys,time,glob,cv2,numpy as np,onnxruntime as ort
modo=sys.argv[1]; F=sorted(glob.glob('/tmp/us/'+__import__('os').environ.get('CAR','f')+'/*.png')); n=int(sys.argv[3]) if len(sys.argv)>3 else len(F); L=int(sys.argv[2]) if len(sys.argv)>2 else 518
so=ort.SessionOptions(); so.intra_op_num_threads=2; O=[]; t=time.time()
if modo=='vda':
    s=ort.InferenceSession('/tmp/mod/vda518.onnx',so,providers=['CPUExecutionProvider']); c=np.zeros((42,956160),np.float32); first=np.ones(1,np.float32)
    for f in F[:n]:
        x=cv2.resize(cv2.imread(f)[:,:,::-1],(518,294),interpolation=cv2.INTER_AREA).astype(np.float32).transpose(2,0,1)[None]/255
        d,c=s.run(None,{'image':x,'cache_in':c,'is_first':first}); first=np.zeros(1,np.float32); O.append(d[0])
        if len(O)==3: print('por fotograma',round((time.time()-t)/3,2),'s',flush=True)
else:
    s=ort.InferenceSession('/tmp/mod/da2.onnx',so,providers=['CPUExecutionProvider']); m=np.array([.485,.456,.406],np.float32); d_=np.array([.229,.224,.225],np.float32); w=L//14*14; h=round(L*720/1280/14)*14
    for f in F[:n]:
        x=(cv2.resize(cv2.imread(f)[:,:,::-1],(w,h),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255-m)/d_; O.append(s.run(None,{'pixel_values':x.transpose(2,0,1)[None].astype(np.float32)})[0][0])
O=np.stack(O); np.save(f'/tmp/us/{modo}{L if modo!="vda" else ""}.npy',O.astype(np.float32)); print(modo,O.shape,O.min(),O.max(),round(time.time()-t),'s')
