# la IA de profundidad fuera del navegador, para probar la cocina entera sin esperar una hora: python servidor.py <carpeta con vda-*.onnx y vda.bin> → http://localhost:8766/?f=apaisado&c=1 (recibe RGB en planos, float32)
import sys,numpy as np,onnxruntime as ort; from http.server import BaseHTTPRequestHandler,HTTPServer; from urllib.parse import urlparse,parse_qs
TAM=dict(apaisado=(518,294),depie=(294,518),cuadrado=(392,392)); S={}; mem={}; cuenta=[0]
def mira(x,f,c):
    w,h=TAM[f]; k=('cerca-' if c else '')+f
    if k not in S: S[k]=ort.InferenceSession(sys.argv[1]+'/vda-%s.onnx'%k,providers=['CPUExecutionProvider'])
    x=x.reshape(1,3,h,w)
    if c: return S[k].run(None,dict(image=x))[0]
    N=w*h//196; h2=-(-h//28)*-(-w//28); t=[N*192]*2+[h2*384]*2+[N*64]*2+[4*N*64]*2; pr=not mem
    if pr: mem.update({'c%d'%i:np.zeros((42,n),np.float32) for i,n in enumerate(t)})
    r=S[k].run(['depth']+['n%d'%i for i in range(8)],dict(image=x,is_first=np.array([1. if pr else 0.],np.float32),**mem)); mem.update({'c%d'%i:r[i+1] for i in range(8)}); return r[0]
class A(BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def cab(s,n=0): s.send_response(200); s.send_header('Access-Control-Allow-Origin','*'); s.send_header('Access-Control-Allow-Headers','*'); s.send_header('Content-Length',str(n)); s.end_headers()
    def do_OPTIONS(s): s.cab()
    def do_POST(s):
        q=parse_qs(urlparse(s.path).query); b=s.rfile.read(int(s.headers['Content-Length']))
        if 'olvida' in q: mem.clear(); s.cab(); return
        d=mira(np.frombuffer(b,np.float32),q['f'][0],'c' in q).astype(np.float32).tobytes(); cuenta[0]+=1; s.cab(len(d)); s.wfile.write(d)
HTTPServer(('127.0.0.1',8766),A).serve_forever()
