# vídeo de una cabeza inventada (forma conocida) girando de un perfil al otro, como el que grabaría el usuario
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comun import *
sem=int(sys.argv[1]); out=f'{SALIDA}/s{sem}'; os.makedirs(out,exist_ok=True)
JS="""async([sem,yaws])=>{const C=await import('./cabeza.js');const c0=await ("""+MARCA_JS+""")(await C.Cabeza.inventa(sem));C.CAB.pon(c0);window.__c0=c0;const h=__g.R().ensureHead();const t0=performance.now();while(!(h.m&&h.m.gnm)&&performance.now()-t0<90000)await new Promise(r=>setTimeout(r,300));h.toma();
 const gl=h.gl,w=540,a=720,V=h.rt('orb',w,a,'b'),O=[];for(const y of yaws){const P={hdMode:'foto',hdRelight:0.7,hdAmb:0.2,hdLMv:0,hdYaw:y,hdZoom:1.0,hdSpin:0,hdKick:0,hdSway:0,hdDet:1,hdLM:0,hdY:0.04,hdVida:0,hdGesto:0,hdAsiente:0,hdAire:0},an=h.ang;h.ang=0;h.pinta(V,P,h.matrices(P,w,a,0,0,[0,0,0,0]),0,1,[0.22,0.2,0.19,1]);h.ang=an;
 const px=new Uint8ClampedArray(w*a*4);gl.bindFramebuffer(gl.FRAMEBUFFER,V.fb);gl.readPixels(0,0,w,a,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const c=document.createElement('canvas');c.width=w;c.height=a;c.getContext('2d').putImageData(new ImageData(px,w,a),0,0);const o=document.createElement('canvas');o.width=w;o.height=a;const g=o.getContext('2d');g.translate(0,a);g.scale(1,-1);g.drawImage(c,0,0);O.push(o.toDataURL('image/jpeg',0.93))}return O}"""
with sync_playwright() as p:
    b,g=abre(p); g.evaluate("__g.sel(__g.names().indexOf('Cara · Avatar'))"); time.sleep(2); g.evaluate("window.requestAnimationFrame=()=>0"); time.sleep(.5)
    yaws=[-88+3*i for i in range(59)]; F=g.evaluate(JS,[sem,yaws])
    for i,d in enumerate(F): open(f'{out}/f{i:03d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    P0=g.evaluate("Array.from(window.__c0.P)"); import json; json.dump(P0,open(f'{out}/P0.json','w')); print('fotogramas',len(F),g.er[:3]); b.close()
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','12','-i',f'{out}/f%03d.jpg','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p',f'{out}/orbita.mp4'],check=True); print(os.path.getsize(f'{out}/orbita.mp4'))
