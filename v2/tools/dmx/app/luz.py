import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
with sync_playwright() as p:
    b,g=abre2(p,vp=(412,860),preset=None)
    g.evaluate("T.dmx.pon({focos:[{q:[[.3,.3],[.7,.3],[.7,.7],[.3,.7]],sua:0,dope:false,sat:1,gan:1},{q:[[0,0],[1,0],[1,1],[0,1]],sua:0,dope:false,sat:1,gan:1}]})")
    for n in ('Trazos','Filamentos','Mundo','Materia','Anémonas','Esculturas'):
        g.evaluate("async n=>{const i=T.all().findIndex(p=>p.name.startsWith(n)); T.selectPreset(i); await new Promise(r=>setTimeout(r,3500));}",n)
        r=g.evaluate("""async()=>{const D=T.dmx,L=D.lector,gl=L.gl,w=L.paso.bind(L),V=[],A=[]; const lin=[];for(let i=0;i<256;i++)lin.push(Math.pow(i/255,2.2));
          L.paso=(...a)=>{ gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null); const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,x0=W*.3|0,y0=H*.3|0,w0=W*.4|0,h0=H*.4|0,B=new Uint8Array(w0*h0*4); gl.readPixels(x0,y0,w0,h0,gl.RGBA,gl.UNSIGNED_BYTE,B); let s=[0,0,0],k=0; for(let i=0;i<B.length;i+=28){for(let c=0;c<3;c++)s[c]+=lin[B[i+c]];k++;} V.push(s.map(v=>v/k)); w(...a); const m=D.luces.M.get(D.cfg().focos[0].id); A.push([...m.e.slice(0,3)]); };
          await new Promise(r=>setTimeout(r,2500)); L.paso=w; const md=q=>[0,1,2].map(c=>+(q.reduce((s,v)=>s+v[c],0)/q.length).toFixed(4)); return {n:V.length,lienzo:md(V),app:md(A),W:gl.drawingBufferWidth,H:gl.drawingBufferHeight};}""")
        print(n,r)
    b.close()
