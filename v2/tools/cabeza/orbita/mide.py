# reconstruye la cabeza desde el vídeo de prueba con varias recetas y mide cuánto se aleja de la forma de verdad
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comun import *
sem=int(sys.argv[1]); d=f'{SALIDA}/s{sem}'; b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
P0=json.load(open(f'{d}/P0.json')); i0=29; il=44
RECETAS0=[('foto de frente',[('f',i0)],None),('frente + lateral',[('f',i0),('f',il)],None),('vídeo, 3 vistas',[('v',0)],[[0,16],[-40,21],[40,21]]),('vídeo, 5 vistas',[('v',0)],[[0,12],[-28,12],[28,12],[-52,13],[52,13]])]
JS="""async([fs,vistas,P0,opc])=>{const U=await import('./cabeza-ui.js');self.__cabPrueba={...opc};const mk=([k,b])=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new File([u],k==='v'?'orbita.mp4':'foto.jpg',{type:k==='v'?'video/mp4':'image/jpeg'})};
 const t=performance.now();const C=await U.deArchivos(fs.map(mk),vistas?{vistas}:{});const yawsC=C.map(c=>Math.round(U.gira(c.lm,c.cv.width,c.cv.height).yaw));const c=await U.crea(C);const P=c.P,n=P.length/3;
 const cen=A=>{let x=0,y=0,z=0;for(let i=0;i<n;i++){x+=A[i*3];y+=A[i*3+1];z+=A[i*3+2]}return [x/n,y/n,z/n]};const a=cen(P0),b=cen(P);let s0=0,s1=0;for(let i=0;i<n*3;i++){s0+=(P0[i]-a[i%3])**2;s1+=(P[i]-b[i%3])**2}const k=Math.sqrt(s0/s1);
 let ex=0,ey=0,ez=0,e1=0,e2=0,ef=0,nf=0,zmin=1e9,zmax=-1e9,ymin=1e9,ymax=-1e9;for(let i=0;i<n;i++){zmin=Math.min(zmin,P0[i*3+2]);zmax=Math.max(zmax,P0[i*3+2]);ymin=Math.min(ymin,P0[i*3+1]);ymax=Math.max(ymax,P0[i*3+1])}
 for(let i=0;i<n;i++){let q1=0,q2=0;for(let j=0;j<3;j++){const u=P0[i*3+j]-a[j],v=P[i*3+j]-b[j];q1+=(u-v)**2;q2+=(u-v*k)**2;if(j===0)ex+=(u-v*k)**2;if(j===1)ey+=(u-v*k)**2;if(j===2)ez+=(u-v*k)**2}e1+=q1;e2+=q2;if(P0[i*3+2]-a[2]>0){ef+=q2;nf++}}
 return {usadas:c.vistas,yaws:yawsC,rms:Math.sqrt(e1/n),rmsEsc:Math.sqrt(e2/n),rmsCara:Math.sqrt(ef/nf),escala:k,ejes:[ex,ey,ez].map(q=>Math.sqrt(q/n)*1000),alto:ymax-ymin,fondo:zmax-zmin,seg:(performance.now()-t)/1000,fotos:await (async()=>{const K=await import('./cabeza.js');K.CAB.pon(c);const h=__g.R().ensureHead();h.toma();const gl=h.gl,w=270,a=360,V=h.rt('orb2',w,a,'b'),O=[];for(const y of [0,40,75]){const P={hdMode:'foto',hdRelight:0.7,hdAmb:0.2,hdLMv:0,hdYaw:y,hdZoom:1.0,hdSpin:0,hdKick:0,hdSway:0,hdDet:1,hdLM:0,hdY:0.04,hdVida:0,hdGesto:0,hdAsiente:0,hdAire:0},an=h.ang;h.ang=0;h.pinta(V,P,h.matrices(P,w,a,0,0,[0,0,0,0]),0,1,[0.22,0.2,0.19,1]);h.ang=an;const px=new Uint8ClampedArray(w*a*4);gl.bindFramebuffer(gl.FRAMEBUFFER,V.fb);gl.readPixels(0,0,w,a,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const cv=document.createElement('canvas');cv.width=w;cv.height=a;cv.getContext('2d').putImageData(new ImageData(px,w,a),0,0);const o=document.createElement('canvas');o.width=w;o.height=a;const g=o.getContext('2d');g.translate(0,a);g.scale(1,-1);g.drawImage(cv,0,0);O.push(o.toDataURL('image/jpeg',0.9))}return O})()}}"""
R={}
with sync_playwright() as p:
    b,g=abre(p)
    RECETAS=[(n,f,v,o) for n,f,v in RECETAS0 for o in [{}]] if len(sys.argv)<3 else [(n+' '+json.dumps(o),f,v,o) for n,f,v in RECETAS0 if n.startswith(sys.argv[2]) for o in json.loads(sys.argv[3])]
    for nom,fs,vistas,opc in RECETAS:
        F=[('v',b64(f'{d}/orbita.mp4'))] if fs[0][0]=='v' else [('f',b64(f'{d}/f{i:03d}.jpg')) for _,i in fs]
        try: r=g.evaluate(JS,[F,vistas,P0,opc])
        except Exception as e: r={'error':str(e)[:300]}
        F2=r.pop('fotos',[]) if isinstance(r,dict) else []
        for j,q in enumerate(F2): open(f'{d}/r_{len(R)}_{j}.jpg','wb').write(base64.b64decode(q.split(',')[1]))
        R[nom]=r; print(sem,nom,json.dumps(r,ensure_ascii=False)[:700],flush=True)
    print('consola',g.er[:5]); b.close()
json.dump(R,open(f'{d}/medida.json','w'),ensure_ascii=False,indent=1)
