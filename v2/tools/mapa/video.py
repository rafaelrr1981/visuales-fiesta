import sys,json,subprocess; from sala import *
cam,sal,ini,fps,rit=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]); kw=json.loads(sys.argv[6]) if len(sys.argv)>6 else {}
E=escena(cam); S=json.load(open('serie.json')); Q=json.load(open('guion.json')); r=np.random.default_rng(9); g=lambda n:n^(n>>1); x,y=np.meshgrid(np.arange(W),np.arange(H)); gx,gy=x//4,y//4; luz=kw.pop('luz',.9); amb=kw.pop('amb',.03); des=kw.pop('desen',1.1); crf=kw.pop('crf',23)
def lin(q):
    p=np.ones((H,W)) if q['t']=='b' else np.zeros((H,W)) if q['t']=='n' else ((g(gx if q['t']=='x' else gy)>>q['bit'])&1)^int(q['inv']); p=cv2.GaussianBlur(p.astype(np.float32),(0,0),des); L=cv2.remap(p,E['up']-.5,E['vp']-.5,cv2.INTER_LINEAR,borderValue=0)*E['ve']; return cv2.GaussianBlur((E['A']*(L[...,None]*luz+amb+.004)).astype(np.float32),(0,0),.9)
neg=lin({'t':'n'}); C={}; f=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1920x1080 -r {fps} -i - -c:v libx264 -preset veryfast -crf {crf} -pix_fmt yuv420p {sal}'.split(),stdin=subprocess.PIPE); T=Q['dura']/1000*rit+ini+1.5; n=int(T*fps); exp=1/40; ga=1.0
def en(t):
    ms=(t-ini)*1000/rit
    if ms<0 or ms>=Q['dura']: return neg
    k=max(i for i,q in enumerate(Q['G']) if q['t']<=ms)
    if k not in C: 
        if len(C)>3: C.pop(min(C))
        C[k]=lin(Q['G'][k]['q'])
    return C[k]
for i in range(n):
    t=i/fps; a,b=en(t),en(t+exp); I=a if a is b else (a+b)/2
    # exposición automática: persigue poco a poco un brillo medio
    m=float(I.mean())*ga; ga*=1+.04*np.clip(.16/max(m,1e-3)-1,-.5,.5); ga=min(ga,3.0); s=np.clip(I*ga,0,1)**(1/2.2)*255; s=np.clip(s+r.normal(0,2.5,s.shape[:2])[...,None],0,255).astype(np.uint8); f.stdin.write(s.tobytes())
f.stdin.close(); f.wait(); print(sal,n,'fotogramas')
