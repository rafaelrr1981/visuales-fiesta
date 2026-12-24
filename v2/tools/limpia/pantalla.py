# piezas de pantalla que nadie usa: ids de index.html sin código ni estilo, ids que el código pide y no existen, clases CSS sin uso, claves de presets sin motor, miniaturas huérfanas y exportaciones sin cliente
import re,os,subprocess,json,glob
V=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))+'/'
F=[f[3:] for f in subprocess.run(['git','ls-files','v2'],cwd=V+'..',capture_output=True,text=True).stdout.split('\n') if f]
js={f:open(V+f).read() for f in F if f.endswith('.js') and '/' not in f and not f.startswith('p3d')}
src={f:open(V+f).read() for f in F if f.startswith('src/')}
html={f:open(V+f).read() for f in F if f.endswith('.html') and '/' not in f}
todo='\n'.join(js.values())
H=html['index.html']; css='\n'.join(re.findall(r'<style>(.*?)</style>',H,re.S)); cuerpo=re.sub(r'<style>.*?</style>','',H,flags=re.S)
ids=set(re.findall(r'\bid="([\w-]+)"',cuerpo)); 
pal=set(re.findall(r'[\w-]+',todo))
print('ids del HTML que ni el código ni el estilo nombran:',sorted(i for i in ids if i not in pal and not re.search('#'+re.escape(i)+r'\b',css) and not re.search(r'(for|aria-\w+|href)="#?'+re.escape(i)+'"',cuerpo)))
dyn=set(re.findall(r"\.id = ['\"]([\w-]+)['\"]",todo))|set(re.findall(r'id="([\w-]+)"',todo))|set(re.findall(r"id='([\w-]+)'",todo))
pide=set(re.findall(r"\$\('([\w-]+)'\)",js['app.js']))|set(re.findall(r"getElementById\('([\w-]+)'\)",todo))
print('ids que el código pide y no existen:',sorted(pide-ids-dyn))
cl=set(re.findall(r'\.([a-zA-Z][\w-]*)',re.sub(r'\{[^}]*\}','{}',css))); idc=set(re.findall(r'#([a-zA-Z][\w-]*)',re.sub(r'\{[^}]*\}','{}',css)))
usa=pal|set(re.findall(r'[\w-]+',cuerpo))
print('clases CSS sin uso:',sorted(c for c in cl if c not in usa)); print('ids CSS sin uso:',sorted(c for c in idc if c not in usa))
# exportaciones
EX={}
for f,s in js.items():
    for m in re.finditer(r'export (?:async )?(?:const|let|function\*?|class) (\w+)',s): EX.setdefault(f,[]).append(m[1])
    for m in re.finditer(r'export \{([^}]*)\}',s): EX.setdefault(f,[]).extend(x.split(' as ')[-1].strip() for x in m[1].split(',') if x.strip())
otras=''
for d in ('video','materia'):
    for r,_,fs in os.walk(V+'../'+d):
        for f in fs:
            if f.endswith(('.js','.html','.mjs')): otras+=open(r+'/'+f,errors='ignore').read()
resto='\n'.join(src.values())+otras+'\n'.join(html.values())
print('--- exportadas y sin nadie que las use fuera; (n) = veces dentro del propio archivo')
for f,L in sorted(EX.items()):
    o=[]
    for n in L:
        fuera=any(re.search(r'\b'+re.escape(n)+r'\b',s) for g,s in js.items() if g!=f) or re.search(r'\b'+re.escape(n)+r'\b',resto)
        if not fuera: o.append(f'{n}({len(re.findall(chr(92)+"b"+re.escape(n)+chr(92)+"b",js[f]))-1})')
    if o: print('  ',f,' '.join(o))
