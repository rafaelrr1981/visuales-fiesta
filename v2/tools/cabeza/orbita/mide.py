# reconstruye la cabeza desde el vídeo de prueba con varias recetas y mide cuánto se aleja de la forma de verdad
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from comun import *
sem=int(sys.argv[1]); d=f'{SALIDA}/s{sem}'; b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
P0=json.load(open(f'{d}/P0.json')); i0=29; il=44
RECETAS0=[('foto de frente',[('f',i0)],None),('frente + lateral',[('f',i0),('f',il)],None),('vídeo, 3 vistas',[('v',0)],None),('vídeo, 5 vistas',[('v',0)],[[-12,12,0],[-40,-16,-28],[16,40,28],[-66,-40,-52],[40,66,52]])]
JS="""async([fs,vistas,P0,opc,sem])=>{const U=await import('./cabeza-ui.js');self.__cabPrueba={...opc};const mk=([k,b])=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new File([u],k==='v'?'orbita.mp4':'foto.jpg',{type:k==='v'?'video/mp4':'image/jpeg'})};
 const t=performance.now();const C=await U.deArchivos(fs.map(mk),vistas?{vistas}:{});const yawsC=C.map(c=>Math.round(U.gira(c.lm,c.cv.width,c.cv.height).yaw));const c=await U.crea(C);const P=c.P,n=P.length/3;
 const cen=A=>{let x=0,y=0,z=0;for(let i=0;i<n;i++){x+=A[i*3];y+=A[i*3+1];z+=A[i*3+2]}return [x/n,y/n,z/n]};const a=cen(P0),b=cen(P);let s0=0,s1=0;for(let i=0;i<n*3;i++){s0+=(P0[i]-a[i%3])**2;s1+=(P[i]-b[i%3])**2}const k=Math.sqrt(s0/s1);
 let ex=0,ey=0,ez=0,e1=0,e2=0,ef=0,nf=0,zmin=1e9,zmax=-1e9,ymin=1e9,ymax=-1e9;for(let i=0;i<n;i++){zmin=Math.min(zmin,P0[i*3+2]);zmax=Math.max(zmax,P0[i*3+2]);ymin=Math.min(ymin,P0[i*3+1]);ymax=Math.max(ymax,P0[i*3+1])}
 for(let i=0;i<n;i++){let q1=0,q2=0;for(let j=0;j<3;j++){const u=P0[i*3+j]-a[j],v=P[i*3+j]-b[j];q1+=(u-v)**2;q2+=(u-v*k)**2;if(j===0)ex+=(u-v*k)**2;if(j===1)ey+=(u-v*k)**2;if(j===2)ez+=(u-v*k)**2}e1+=q1;e2+=q2;if(P0[i*3+2]-a[2]>0){ef+=q2;nf++}}
 return {usadas:c.vistas,yaws:yawsC,rms:Math.sqrt(e1/n),rmsEsc:Math.sqrt(e2/n),rmsCara:Math.sqrt(ef/nf),escala:k,ejes:[ex,ey,ez].map(q=>Math.sqrt(q/n)*1000),alto:ymax-ymin,fondo:zmax-zmin,seg:(performance.now()-t)/1000,piel:await (async()=>{const K=await import('./cabeza.js');const c0=await ("""+MARCA_JS+""")(await K.Cabeza.inventa(sem)),M=c0.M,N=K.normales(M,c0.P),T0=c0.tex,T1=c.tex,uk=new Int32Array(M.nv).fill(-1);for(let k=0;k<M.orig.length;k++){const v=M.orig[k];if(uk[v]<0)uk[v]=k}
 const px=(T,u,v)=>{const S=T.width,x=Math.min(S-1,Math.max(0,Math.round(u*S))),y=Math.min(S-1,Math.max(0,Math.round(v*S))),o=(y*S+x)*4;return [T.data[o],T.data[o+1],T.data[o+2]]},yb=M.pt((v,q)=>c0.P[v*3+q])[152*3+1],zona=new Int8Array(M.nv);let A=[],B=[];
 for(let v=0;v<M.nv;v++){if(M.parte[v]||M.pelo[v]>10||uk[v]<0||c0.P[v*3+1]<yb)continue;const nz=N[v*3+2],nx=N[v*3];zona[v]=nz>0.8?1:nz<0.55&&nz>-0.3&&Math.abs(nx)>0.6?2:0;if(zona[v]){A[v]=px(T0,M.uv[uk[v]*2],M.uv[uk[v]*2+1]);B[v]=px(T1,M.uv[uk[v]*2],M.uv[uk[v]*2+1])}}
 // color de fondo: las dos pieles suavizadas por la malla (las pecas se van; quedan costuras, rayas y cambios de tono)
 const suaviza=C=>{for(let it=0;it<8;it++){const D=[];for(let v=0;v<M.nv;v++){if(!C[v])continue;const a=M.vec[v].filter(j=>C[j]);D[v]=[0,1,2].map(k=>(C[v][k]+a.reduce((s,j)=>s+C[j][k],0))/(1+a.length))}C=D}return C};A=suaviza(A);B=suaviza(B);
 const g=[0,1,2].map(k=>{let a=0,b=0;for(let v=0;v<M.nv;v++)if(zona[v]===1&&A[v]&&B[v]){a+=A[v][k]*B[v][k];b+=B[v][k]**2}return a/Math.max(1,b)}),err=z=>{let e=0,n=0;for(let v=0;v<M.nv;v++)if(zona[v]===z&&A[v]&&B[v]){for(let k=0;k<3;k++)e+=Math.abs(A[v][k]-B[v][k]*g[k]);n++}return e/Math.max(1,n*3)};
 // nitidez: cuánto detalle fino hay (lo que se aparta de la media de 7 x 7 texeles), comparado con la original, en el centro de cada triángulo de la zona
 const L=(T,u,v)=>{const q=px(T,u,v);return 0.3*q[0]+0.6*q[1]+0.1*q[2]},hp=(T,u,v)=>{const S=T.width;let s=0;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)s+=L(T,u+a/S,v+b/S);return L(T,u,v)-s/49},ener=z=>{let a=0,b=0;const I=M.idx,O=M.orig;for(let t=0;t<I.length;t+=3){if(zona[O[I[t]]]!==z||zona[O[I[t+1]]]!==z||zona[O[I[t+2]]]!==z)continue;const u=(M.uv[I[t]*2]+M.uv[I[t+1]*2]+M.uv[I[t+2]*2])/3,v=(M.uv[I[t]*2+1]+M.uv[I[t+1]*2+1]+M.uv[I[t+2]*2+1])/3;a+=hp(T0,u,v)**2;b+=hp(T1,u,v)**2}return Math.sqrt(b/Math.max(1e-9,a))};
 return {frente:err(1),lados:err(2),detalleFrente:ener(1),detalleLados:ener(2)}})(),fotos:await (async()=>{const K=await import('./cabeza.js');K.CAB.pon(c);const h=__g.R().ensureHead();h.toma();const gl=h.gl,w=270,a=360,V=h.rt('orb2',w,a,'b'),O=[];for(const y of [0,40,75]){const P={hdMode:'foto',hdRelight:0.7,hdAmb:0.2,hdLMv:0,hdYaw:y,hdZoom:1.0,hdSpin:0,hdKick:0,hdSway:0,hdDet:1,hdLM:0,hdY:0.04,hdVida:0,hdGesto:0,hdAsiente:0,hdAire:0},an=h.ang;h.ang=0;h.pinta(V,P,h.matrices(P,w,a,0,0,[0,0,0,0]),0,1,[0.22,0.2,0.19,1]);h.ang=an;const px=new Uint8ClampedArray(w*a*4);gl.bindFramebuffer(gl.FRAMEBUFFER,V.fb);gl.readPixels(0,0,w,a,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const cv=document.createElement('canvas');cv.width=w;cv.height=a;cv.getContext('2d').putImageData(new ImageData(px,w,a),0,0);const o=document.createElement('canvas');o.width=w;o.height=a;const g=o.getContext('2d');g.translate(0,a);g.scale(1,-1);g.drawImage(cv,0,0);O.push(o.toDataURL('image/jpeg',0.9))}return O})()}}"""
R={}
with sync_playwright() as p:
    b,g=abre(p)
    RECETAS=[(n,f,v,o) for n,f,v in RECETAS0 for o in [{}]] if len(sys.argv)<3 else [(n+' '+json.dumps(o),f,v,o) for n,f,v in RECETAS0 if n.startswith(sys.argv[2]) for o in json.loads(sys.argv[3])]
    for nom,fs,vistas,opc in RECETAS:
        F=[('v',b64(f'{d}/orbita.mp4'))] if fs[0][0]=='v' else [('f',b64(f'{d}/f{i:03d}.jpg')) for _,i in fs]
        try: r=g.evaluate(JS,[F,vistas,P0,opc,sem])
        except Exception as e: r={'error':str(e)[:300]}
        F2=r.pop('fotos',[]) if isinstance(r,dict) else []
        for j,q in enumerate(F2): open(f'{d}/r_{len(R)}_{j}.jpg','wb').write(base64.b64decode(q.split(',')[1]))
        R[nom]=r; print(sem,nom,json.dumps(r,ensure_ascii=False)[:700],flush=True)
    print('consola',g.er[:5]); b.close()
json.dump(R,open(f'{d}/medida.json','w'),ensure_ascii=False,indent=1)
