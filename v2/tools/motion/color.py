import sys,io,base64; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
from PIL import Image
import numpy as np
O=[]
with sync_playwright() as p:
    b,g=abre2(p,vp=(1100,480),movil=False,preset=None); g.evaluate("n=>{const i=T.all().findIndex(p=>p.name.startsWith(n));T.selectPreset(i)}",'Nube · Color real'); g.evaluate("T.openPanelAt('src');T.showSec('md')"); g.wait_for_timeout(500)
    g.click('#gtab >> text=Bailarines'); g.wait_for_timeout(1500); g.click('#gtab >> text=Un color por persona'); g.click('#gtab >> text=Solo en la gente'); g.wait_for_timeout(2500)
    for esc in [0,5]:
        g.evaluate("e=>{T.fu().f.gente.constructor.op.esc=e}",esc); g.wait_for_timeout(3500)
        r=g.evaluate("""(()=>{const e=T.fu().f.gente.el,L=T.layers().find(l=>l.kind==='main'),c=document.createElement('canvas');c.width=e.width;c.height=e.height;c.getContext('2d').drawImage(e,0,0);return [c.toDataURL('image/png'),Array.from(L.ppB),T.fu().f.gente.cuerpos().map(b=>[b.id,+b.z.toFixed(1),+(Math.abs(b.k[34]-b.k[49])).toFixed(2)])]})()""")
        im=np.asarray(Image.open(io.BytesIO(base64.b64decode(r[0].split(',')[1]))).convert('RGB')).astype(float); n=len(r[1])//4; w,h=(96,54) if n==96*54 and 1 else (54,96); f=np.asarray(Image.fromarray(np.array(r[1],'uint8').reshape(h,w,4)[...,:3]).resize((im.shape[1],im.shape[0]),Image.BILINEAR)).astype(float); y=im.max(2,keepdims=True)/255
        O.append(np.vstack([im,np.clip(f*(.25+.75*np.sqrt(y)),0,255)])); print(esc,r[2])
    print([e for e in g.er if e.startswith('ERR')][:3]); b.close()
Image.fromarray(np.hstack([Image.fromarray(o.astype('uint8')).resize((512,560)) for o in O]).astype('uint8')).save('/tmp/color.png')
