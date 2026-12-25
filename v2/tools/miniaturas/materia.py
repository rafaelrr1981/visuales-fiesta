# Miniaturas de los presets de Materia y capturas de sus siete materias, con la gente bailando (personas inventadas) hecha granos.
# Uso: python3 tools/miniaturas/materia.py [carpeta de salida]   (servidor en la raíz del repositorio, puerto 8780). Mira las imágenes antes de copiarlas.
import sys,os,re,unicodedata; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../mapa')); from base import *; from PIL import Image
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
SAL=sys.argv[1] if len(sys.argv)>1 else '/tmp/ver/mini'; os.makedirs(SAL,exist_ok=True); INI="try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','1')}catch{}"
with sync_playwright() as p:
    b,g=abre2(p,vp=(640,480),movil=False,ini=INI,preset='Materia · Polvo'); g.set_default_timeout(120000); g.evaluate("T.showSec('src');[...document.querySelectorAll('#p-src2 .srcg button')].find(b=>b.textContent==='Gente bailando').click()"); g.wait_for_timeout(2500)
    g.evaluate("(()=>{document.getElementById('close').click();const s=document.createElement('style');s.textContent='.ui,.dz,#toast,#ghud,.camhud,.hud,#lundo,#projbadge{visibility:hidden!important;opacity:0!important}#gl{width:100vw!important}';document.head.append(s)})()")
    def foto(n,ms=7000): g.wait_for_timeout(ms); g.screenshot(path='/tmp/ver/_.png'); Image.open('/tmp/ver/_.png').convert('RGB').resize((320,240),Image.LANCZOS).save(f'{SAL}/{n}.webp',quality=78,method=6); print(n,flush=True)
    for n in g.evaluate("T.all().filter(p=>p.view==='mate'&&p.factory).map(p=>p.name)"): g.evaluate("n=>{T.selectPreset(T.all().findIndex(p=>p.name===n));T.cur.mtN=260}",n); foto(slug(n))
    g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Materia · Polvo'));T.cur.mtN=260"); O=g.evaluate("[...document.querySelectorAll('#mtmats button')].map(b=>b.textContent.trim())")
    for i,o in enumerate(O): g.evaluate("i=>{T.cur.mtMat=i}",i); foto('mtmats-'+slug(o))
    print([e[:200] for e in g.er if e.startswith('ERR')]); b.close()
