# lee el .pth antiguo de OpenCLIP sin ejecutar nada: solo se admiten tensores y diccionarios; guarda la parte de imagen en visual.pt
import pickle,struct,numpy as np,collections,torch
TIPOS={'FloatStorage':np.float32,'LongStorage':np.int64,'HalfStorage':np.float16}
class Tipo:
    def __init__(s,n): s.n=n
def reb(st,off,size,stride,*a): return ('T',st,off,size,stride)
class U(pickle.Unpickler):
    def find_class(s,m,n):
        if (m,n)==('collections','OrderedDict'): return collections.OrderedDict
        if m=='torch._utils' and n in('_rebuild_tensor','_rebuild_tensor_v2'): return reb
        if m=='torch' and n in TIPOS: return Tipo(n)
        raise pickle.UnpicklingError(f'no permitido: {m}.{n}')
    def persistent_load(s,p): assert p[0]=='storage'; s.st[p[2]]=(TIPOS[p[1].n],p[4]); return p[2]
f=open('vitb32.pth','rb')
def car():
    u=U(f); u.st=G; return u.load()
G={}; mag=car(); assert mag==0x1950a86a20f9469cfc6c; car(); car(); obj=car(); claves=car(); D={}
for k in claves:
    n=struct.unpack('<q',f.read(8))[0]; t,_=G[k]; D[k]=np.frombuffer(f.read(n*t().itemsize),t).copy()

obj=obj.get('state_dict',obj) if isinstance(obj,dict) else obj
out={}
for k,e in obj.items():
    if not isinstance(e,tuple) or not k.replace('module.','').startswith('visual.'): continue
    _,st,off,size,stride=e; a=D[st]; out[k.replace('module.','')]=torch.from_numpy(np.lib.stride_tricks.as_strided(a[off:],size,[x*a.itemsize for x in stride]).copy())
torch.save(out,'visual.pt'); print(len(out))
