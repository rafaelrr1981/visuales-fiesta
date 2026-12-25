import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
with sync_playwright() as p:
    b,g=abre2(p,vp=(384,824),preset=None); nom=g.evaluate("T.all().filter(p=>['aura','esfera','apar','manos','rx','skel','cuer','escu','foto','v3d','part3','nuev','pix2','trazo','anem','iag','fil','techo','p3d','world','synth','spectro','mate','palp'].includes(p.view)).map(p=>[p.view,p.name])")
    vis={}; [vis.setdefault(v,n) for v,n in nom]
    for ent in ('nada','camara'):
        for v,n in vis.items():
            g.er.clear(); g.evaluate("localStorage.removeItem('vf2.fallo')")
            r=g.evaluate("""async([n,ent])=>{ for(const L of T.layers().filter(l=>l.kind==='fx')) window.__quita?.(L); const i=T.all().findIndex(p=>p.name===n); const id=await window.__g.addFx(i); await new Promise(r=>setTimeout(r,300)); return id }""",[n,ent]) if False else g.evaluate("""async([n,ent])=>{const i=T.all().findIndex(p=>p.name===n); await T.capa(i,ent); await new Promise(r=>setTimeout(r,2600)); return JSON.parse(localStorage.getItem('vf2.fallo')||'null')?.m?.slice(0,150)||''}""",[n,ent]); e=[x[:170] for x in g.er if 'Efecto' in x or x.startswith('ERR')]
            print(ent,v,'|',n,'|',r or 'bien',e[:1])
    b.close()
