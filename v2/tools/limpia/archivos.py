# qué archivos de v2/ alcanza la app desde sus páginas (import, import(), new URL, fetch, Worker, src=, href=, sw.js) y cuáles no los nombra nadie
import re,os,sys,subprocess
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))+'/'; V=R+'v2/'
F=subprocess.run(['git','ls-files','v2'],cwd=R,capture_output=True,text=True).stdout.split('\n'); F=[f[3:] for f in F if f]
ap=[f for f in F if not f.startswith(('tools/','src/','notas/','thumbs/','opts/'))]
txt={f:open(V+f,errors='ignore').read() for f in F if f.endswith(('.js','.html','.webmanifest','.mjs')) and not f.startswith(('tools/','src/'))}
ot={}
for d in ('video','materia','android'):
    for r,_,fs in os.walk(R+d):
        for f in fs:
            if f.endswith(('.js','.html','.java','.mjs')): ot[r[len(R):]+'/'+f]=open(r+'/'+f,errors='ignore').read()
def limpia(s): return re.sub(r'(^|[^:\'"`])//[^\n]*',r'\1',re.sub(r'/\*.*?\*/','',s,flags=re.S))
raices=['index.html','cam.html','mando.html','salida.html','sw.js']
# aristas: nombre exacto entre comillas o tras ./ (fuera de sw.js, que es solo una lista)
vis=set(); cola=[r for r in raices if r in txt]
base={f:f for f in ap}
while cola:
    f=cola.pop()
    if f in vis: continue
    vis.add(f)
    if f not in txt or f=='sw.js': continue
    s=txt[f]
    for g in ap:
        if g not in vis and re.search(r"['\"`/(=]"+re.escape(g)+r"['\"`)?# >]",s): cola.append(g)
no=[f for f in ap if f not in vis and not f.startswith('lib/pixelfx/') and not re.search(r'LICEN[SC]',f)]   # Pixel FX se carga por nombre (pfxworker.js)
print('sin alcanzar desde las páginas de v2:'); 
for f in no:
    q=[k for k,s in ot.items() if re.search(r'v2/'+re.escape(f),s)]; w=[k for k,s in txt.items() if os.path.basename(f) in s]
    print('  ',f,os.path.getsize(V+f),'· otras apps:',q[:3],'· nombrado en:',w[:4])
sw=txt['sw.js']; L=re.findall(r"['\"]\./([^'\"]+)['\"]",sw)
print('en sw.js y no existen:',[x for x in L if not os.path.exists(V+x)]); print('repetidos:',{x for x in L if L.count(x)>1}); print('js de la app que no están en sw.js:',[f for f in vis if f.endswith('.js') and f not in L and f!='sw.js'])
