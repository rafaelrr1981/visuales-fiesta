# Casos difíciles de soltar la memoria (memoria.js): la cabeza como fuente de otro efecto, un clip de Rostro 3D, la foto plana, partículas a medio cargar, capas y la gráfica perdida.
# Uso: python3 suelta_casos.py   (servidor en la raíz, puerto 8780). Tiene que acabar en «0 fallos».
import os,sys; os.environ['HD']='1'
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'todos.py')).read(); sys.argv=['x','0','1','/dev/null']; src=src[:src.index("LUZ=")].replace("hs:typeof hideStart","get RM(){return RM},get R(){return R},set src(v){setHeadSrc(v,true)},headR,gl,makeFxLayer,get layers(){return layers},activateLayer,removeLayer:typeof removeLayer==='undefined'?null:removeLayer,dirPrepara,dir,hs:typeof hideStart"); exec(src)
MAL=[]
def ok(c,t):
    print(('bien  ' if c else 'FALLO ')+t,flush=True)
    if not c: MAL.append(t)
LUZ="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:32,height:18}).getContext('2d');x.drawImage(c,0,0,32,18);const d=x.getImageData(0,0,32,18).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];r(s/1728)})))"
LIMPIA="(async()=>{const m=await import('./memoria.js');m.limpiaTodo(%d)})()"
with sync_playwright() as p:
    b,g=abre(p); ev=g.evaluate; w=g.wait_for_timeout
    pon=lambda n: ev("n=>{const i=T.all().findIndex(p=>p.name===n);if(i<0)throw Error('no hay '+n);T.selectPreset(i)}",n)
    suelta=lambda ms=1000:(ev(LIMPIA%ms),w(300)); err=lambda:[e for e in g.er if 'ERR' in e or 'Efecto' in e or 'INVALID' in e or 'Memoria' in e]
    # 1 · la cabeza como fuente: no se suelta mientras se usa; si se deja de usar, se suelta y vuelve
    ev("T.src=true;T.headR()"); pon('Neón escaneado'); w(4000); l=ev(LUZ); ok(l>1,f'la cabeza alimenta otro efecto (luz {l:.1f})'); suelta(3000); ok(ev("!!T.RM.head"),'en uso no se suelta')
    pon('Trazos · Circuito'); w(1500); ok(ev("!!T.RM.head"),'sigue viva: la fuente está puesta aunque el efecto no la mire'); ev("T.src=false"); w(1800); suelta(); ok(ev("!T.RM.head&&!!T.RM.dejo.head"),'al quitarla se suelta'); ok(ev("!T.RM.depthOverride"),'nadie se queda apuntando a su profundidad')
    ev("T.src=true"); pon('Neón escaneado'); w(5000); l=ev(LUZ); ok(ev("!!T.RM.head") and l>1,f'al volver a ponerla se monta sola (luz {l:.1f})'); ev("T.src=false")
    # 2 · foto plana de los efectos de la cara: se conserva
    pon('Cara · Líneas · Llama'); w(1500); ev("T.RM.head.fxPhotoRel={marca:1};T.RM.head.fxUsePhoto=false"); ev("T.RM.head.fxPhotoRel=null;T.RM.head.marca=0"); ev("T.RM.head.recuerda=()=>({fxUsePhoto:false,fxPhotoRel:null,ang:77})"); pon('Trazos · Circuito'); w(1500); suelta(); ev("T.headR()"); ok(ev("T.RM.head.ang===77"),'recuerda lo suyo al volver')
    # 3 · Rostro 3D: en directo una imagen; con un clip grabado no se suelta y el clip sigue
    pon('Rostro · Bloque violeta'); w(1500); ok(ev("T.RM.face.capas===1"),'en directo reserva una sola imagen'); ev("T.RM.face.capture([0,0,1,1],1,false)"); w(4000); ok(ev("T.RM.face.capas===20&&T.RM.face.frames===20"),'un clip de 1 s ocupa sus 20 imágenes'); l=ev(LUZ); pon('Trazos · Circuito'); w(1500); suelta(); ok(ev("T.RM.face?.frames===20"),'el clip no se pierde'); pon('Rostro · Bloque violeta'); w(1200); l2=ev(LUZ); ok(l2>1,f'y se sigue viendo (luz {l:.1f} y {l2:.1f})'); ev("T.RM.face.goLive()"); w(600); ok(ev("T.RM.face.capas===1"),'«En vivo» devuelve la memoria'); pon('Trazos · Circuito'); w(1500); suelta(); ok(ev("!T.RM.face"),'y entonces ya se suelta')
    # 4 · partículas a medio cargar
    pon('Partículas · Humo curl'); w(250); st=ev("typeof T.RM.p3d==='object'&&T.RM.p3d?'listo':T.RM.p3d"); pon('Trazos · Circuito'); w(200); ev(LIMPIA%50); w(6000); ok(ev("!T.RM.p3d"),f'soltadas mientras cargaban ({st}): no reaparecen solas'); pon('Partículas · Humo curl'); w(6500); l=ev(LUZ); ok(l>1,f'y cargan bien después (luz {l:.1f})')
    # 5 · Dope! espera a que el preparado esté listo de verdad
    pon('Trazos · Circuito'); w(1500); suelta(); r=ev("(()=>{const i=T.all().findIndex(p=>p.name==='Partículas · Humo curl'),p=T.all()[i];T.dir.sig={p,i,nombre:p.name,vista:'p3d',tipo:'frase',n:0,lista:false};T.dir.prep=0;T.dirPrepara();return T.dir.sig.lista})()"); ok(r is False,'no da por listo un preset que aún carga'); 
    for _ in range(12): w(600); ev("T.dirPrepara()")
    ok(ev("T.dir.sig?.lista===true"),'y sí cuando ya se ve'); ev("T.dir.sig=null")
    # 6 · una capa con partículas encima de la cabeza
    pon('Cara · Avatar'); w(2500); ev("(async()=>{const i=T.all().findIndex(p=>p.name==='Partículas · Humo curl');const L=await T.makeFxLayer('nada',null,i);L.mode=1;T.layers.unshift(L);window.LL=L})()"); w(6500); ok(ev("!!LL.ctx.R.p3d&&typeof LL.ctx.R.p3d==='object'&&!!T.RM.head"),'capa de partículas sobre la cabeza'); suelta(3000); ok(ev("!!LL.ctx.R.p3d&&!!T.RM.head"),'las dos en uso: no se toca ninguna'); l=ev(LUZ); ok(l>1,f'se ve (luz {l:.1f})')
    # 7 · Android quita la gráfica y la devuelve
    g.er.clear(); ev("window.X=T.gl.getExtension('WEBGL_lose_context');X.loseContext()"); w(1200); ev("X.restoreContext()"); w(5000); l=ev(LUZ); ok(l>1,f'vuelve tras perder la gráfica (luz {l:.1f})'); suelta(3000); w(500); ok(ev("!!LL.ctx.R.p3d&&typeof LL.ctx.R.p3d==='object'"),'las partículas siguen vivas (nadie las cierra por el motor viejo)'); w(1500); l=ev(LUZ); ok(l>1,f'y se ven (luz {l:.1f})')
    e=[x for x in err()]; ok(not e,'sin errores '+str(e[:4])); print(len(MAL),'fallos',MAL); b.close()
