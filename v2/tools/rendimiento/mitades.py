# mitades.py: la red repartida en dos fotogramas da exactamente lo mismo que entera, y la imagen y su distancia cambian a la vez
import sys; sys.argv = sys.argv[:1]; import revisa as V
from playwright.sync_api import sync_playwright
JS = """async()=>{const R=T.R,gl=R.gl,c=document.createElement('canvas');c.width=320;c.height=240;const x=c.getContext('2d');const pinta=k=>{const g=x.createLinearGradient(0,0,320,240);g.addColorStop(0,'#123');g.addColorStop(1,'#eca');x.fillStyle=g;x.fillRect(0,0,320,240);x.fillStyle='#f'+k+'2';x.beginPath();x.arc(80+k*20,120,60,0,7);x.fill()};
const P={...T.cur,name:'prueba',view:'cloud',smooth:0,lv:[0,0,0,0]};await R.net.lista2();const G=()=>{const g=R._g,o=new Float32Array(g.w*g.h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,g.fb);gl.readPixels(0,0,g.w,g.h,gl.RGBA,gl.FLOAT,o);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return o};
const uno=(k,parte)=>{pinta(k);R.entera=parte?0:1e12;R.range=[.8,4];R.fence&&gl.deleteSync(R.fence);R.fence=null;R.toca(P);R.tHon=performance.now();R.hon=true;R.vid=true;R.uploadVideo(c,320,240);R.updateDepth(P);const antes=!!R.medio;const v0=R._vr;if(parte){R.draw(P,300,534,1,null);var medio=!!R.medio,igual=R._vr===v0;R.tHon=performance.now();R.draw(P,300,534,1.02,null)}return[G(),antes,medio,igual,!!R.medio,R._vr!==v0]};
const a=uno(3,0)[0];uno(7,0);const b=uno(3,1);let d=0;for(let i=0;i<a.length;i++)d=Math.max(d,Math.abs(a[i]-b[0][i]));return{dif:d,aMedias:b[1]&&b[2],mientrasLaVieja:b[3],acabada:!b[4]&&b[5],corte:R.net.n.corte+' de '+R.net.n.model.layers.length}}"""
with sync_playwright() as p:
    b, g = V.abre(p, V.sirve(V.RAIZ), V.RAIZ); g.evaluate("window.requestAnimationFrame=()=>0"); g.wait_for_function('T.R.net.pide()', timeout=90000, polling=200); r = g.evaluate(JS); b.close()
ok = r['dif'] < 1e-3 and r['aMedias'] and r['mientrasLaVieja'] and r['acabada']; print('BIEN' if ok else 'MAL', r); raise SystemExit(0 if ok else 1)
