from bailes import *
from multiprocessing import Pool
import pickle
M={r['n']:r for r in json.load(open('mide.json'))}
def uno(n):
    B=uno.B if hasattr(uno,'B') else setattr(uno,'B',Base(gen=.5)) or uno.B; r=M[n]
    try: G,x=limpia(B,n)
    except Exception as e: return n,None
    o={}
    for L in (8,16) if r['sit']=='BM' else (32,):
        try: o[L]=bucle(G,x,r['bpm'],L)
        except Exception as e: o[L]=None
    return n,o
if __name__=='__main__':
    N=[r['n'] for r in M.values() if r['caida']>.45]; print(len(N))
    with Pool(2) as p: D=dict(p.imap_unordered(uno,N,4))
    pickle.dump(D,open('bucles.pkl','wb')); print({k:v[8][2].round(2) for k,v in list(D.items())[:5] if v and v.get(8)})
