# lee los .pkl sin ejecutar nada: solo se admiten las piezas de numpy que hacen falta para una matriz
import pickle,zipfile,io,numpy as np,re,collections
OK={('numpy.core.multiarray','_reconstruct'),('numpy.core.multiarray','scalar'),('numpy','ndarray'),('numpy','dtype'),('numpy._core.multiarray','_reconstruct'),('_codecs','encode')}
class U(pickle.Unpickler):
    def find_class(self,m,n):
        if (m,n) not in OK: raise pickle.UnpicklingError(f'no permitido: {m}.{n}')
        return super().find_class(m,n)
Z=zipfile.ZipFile('/tmp/aist/zip/motions.zip'); N=sorted(n for n in Z.namelist() if n.startswith('motions/') and n.endswith('.pkl'))
def lee(n): return U(io.BytesIO(Z.read(n))).load()
if __name__=='__main__':
    print(len(N)); c=collections.Counter(re.match(r'motions/g(\w+)_s(\w+)_c',n).groups() for n in N); print(c)
    d=lee(N[0]); print(N[0],{k:(v.shape,v.dtype) if hasattr(v,'shape') else v for k,v in d.items()}); print(N[-1])
