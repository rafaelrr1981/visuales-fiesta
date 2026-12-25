import sys,json; from sala import *
cam=sys.argv[1]; d=f'/tmp/mapa/esc_{cam}'; os.makedirs(d,exist_ok=True); kw=json.loads(sys.argv[2]) if len(sys.argv)>2 else {}; pr=kw.pop('proy',None); nom=kw.pop('nom',cam); d=f'/tmp/mapa/esc_{nom}'; os.makedirs(d,exist_ok=True); E=escena(cam,pr); S=json.load(open('/tmp/mapa/serie.json')); r=np.random.default_rng(5)
x,y=np.meshgrid(np.arange(W),np.arange(H)); gx=(x//S['celda']); gy=(y//S['celda']); g=lambda n:n^(n>>1)
for k,q in enumerate(S['L']):
    p=((g(gx if q['t']=='x' else gy)>>q['bit'])&1)^int(q['inv']); cv2.imwrite(f'{d}/{k:02d}.png',ve(E,p,r,**kw))
np.save(d+'/uc.npy',E['uc']); np.save(d+'/vc.npy',E['vc']); np.save(d+'/ve.npy',E['ve']); json.dump(E['obj'],open(d+'/obj.json','w')); E['uc'].tofile(d+'/uc.f32'); E['vc'].tofile(d+'/vc.f32'); cv2.imwrite(d+'/blanco.png',ve(E,np.ones((H,W)),r))
print(cam,'visible para la cámara',round(float(E['ve'].mean()),3))
