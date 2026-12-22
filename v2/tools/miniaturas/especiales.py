# opciones que no se pueden capturar tal cual: se toman de las miniaturas de los presets o se componen con dos de ellas
import json,cv2,numpy as np,os,re,unicodedata
from PIL import Image
R='/home/claude/visuales-fiesta/v2/'; O=R+'opts/'; os.makedirs(O,exist_ok=True)
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
def lee(n):
    p='/tmp/nv/cap/pre/'+slug(n)+'.png'; p=p if os.path.exists(p) else R+'thumbs/'+slug(n)+'.webp'; return np.array(Image.open(p).convert('RGB').resize((320,240),Image.LANCZOS))
def pon(k,o,im): Image.fromarray(im.astype('uint8')).save(O+k+'-'+slug(o)+'.webp',quality=78,method=6)
D=json.load(open('/tmp/nv/dd.json')); F=json.load(open('/tmp/nv/fams.json')); T={x for v in F.values() for x in v}
for o in D['skmodes']['ops']:
    c=[x for x in T if x in ('Cara · '+o,)] or {'Batalla libre':['Cara · Batalla de baile'],'Golpes':['Cara · Golpes al ritmo']}.get(o) or [x for x in T if x.startswith('Cara · ') and x[7:].startswith(o[:8])]
    if c: pon('skmodes',o,lee(c[0]))
    else: print('skmodes?',o)
for o,n in {'Mocap':'Esqueletos','Neón':'Esqueletos neón','Huesos':'Esqueletos de huesos','Marcadores':'Esqueletos marcadores','Manga':'Esqueletos manga','Robot':'Esqueletos robot'}.items(): pon('skstyles',o,lee('Cara · '+n))
for o in D['lmpals']['ops']: pon('lmpals',o,lee('Long · '+o))
for o in D['lmfxs']['ops']: pon('lmfxs',o,lee('Long · '+('Limpio' if o=='Guion clásico' else o)))
for o,n in {'Una':'Directo','Partida':'Partida','Mosaico':'Mosaico','Ventanas':'Sala de control','Franjas':'Franjas','Doble':'Doble exposición'}.items(): pon('mcviss',o,lee('Multicámara · '+n))
pon('fosrcs','Mis fotos',lee('Foto 3D · Muro de recuerdos')); pon('fosrcs','Cámara o vídeo',lee('Foto 3D · Cámara viva'))
A=lee('Mundo · Templo synthwave').astype('float32'); B=lee('Sinte · Barras de neón').astype('float32'); y,x=np.mgrid[0:240,0:320].astype('float32'); L=A.mean(2)
def m(k): return A*(1-k[...,None])+B*k[...,None]
z=cv2.warpAffine(A,cv2.getRotationMatrix2D((160,120),0,1.9),(320,240)); g=A.copy(); r=np.random.default_rng(4)
for i in range(0,240,8):
    if r.random()<.55: s=int(r.integers(-60,60)); g[i:i+8]=np.roll((A if r.random()<.5 else B)[i:i+8],s,1); 
g[...,0]=np.roll(g[...,0],7,1); g[...,2]=np.roll(g[...,2],-7,1)
P={'Corte':m((x>160).astype('float32')),'Fundido':m(np.full((240,320),.5,'float32')),'Destello':np.clip(m((x>160).astype('float32'))*.45+255*np.exp(-((x-160)/70)**2)[...,None],0,255),'Barrido':m(np.clip((x+y*.6-230)/26,0,1)),'Zoom':z*.55+B*.45,'Fallo':g,'Por la luz':m((L<120).astype('float32')),'Persianas':m(((y%30)>15).astype('float32')),'Mezcla':np.maximum(A,B)}
for o in D['mcpasos']['ops']: pon('mcpasos',o,P[o]) if o in P else print('mcpasos?',o)
print(len(os.listdir(O)))
