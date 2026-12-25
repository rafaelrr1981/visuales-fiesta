import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
JS='''async()=>{ const D=T.dmx, L=D.lector, gl=L.gl, lz=D.luces, out=[]; const W=gl.canvas.width,H=gl.canvas.height; const M=await import('./dmx.js');
 // patrón: cuadrantes (arriba-izq rojo, arriba-der verde, abajo-izq azul, abajo-der blanco)
 const pat=()=>{ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.enable(gl.SCISSOR_TEST); const r=(x,y,w,h,c)=>{gl.scissor(Math.round(x*W),Math.round((1-y-h)*H),Math.round(w*W),Math.round(h*H)); gl.clearColor(...c,1); gl.clear(gl.COLOR_BUFFER_BIT);}; r(0,0,.5,.5,[1,0,0]); r(.5,0,.5,.5,[0,1,0]); r(0,.5,.5,.5,[0,0,1]); r(.5,.5,.5,.5,[1,1,1]); gl.disable(gl.SCISSOR_TEST); };
 const rot=(c,w,h,a)=>{const A=W/H,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>{const x=s*w/2*A,y=t*h/2;return [c[0]+(x*Math.cos(a)-y*Math.sin(a))/A,c[1]+x*Math.sin(a)+y*Math.cos(a)];});return q;};
 const lee=async F=>{ const cfg=M.repasa({focos:F}); cfg.focos.forEach(f=>lz.M.delete(f.id)); cfg.focos.forEach(f=>lz.mem(f)); for(const b of L.pb) if(b.s){gl.deleteSync(b.s);b.s=null;} pat(); L.paso(cfg,lz,W,H,.016,performance.now(),{low:0,mid:0,high:0,kick:0},[],120); for(let i=0;i<60&&L.pb.some(b=>b.s);i++){ await new Promise(r=>setTimeout(r,5)); L.recoge(lz);} return cfg.focos.map(f=>[...lz.M.get(f.id).e.slice(0,(f.sal==='tira'?f.leds:1)*3)].map(v=>+v.toFixed(2))); };
 self.__quieto=true; await new Promise(r=>setTimeout(r,120));
 const a=await lee([{q:M.cuadro(.25,.25,.2,.2)},{q:M.cuadro(.75,.25,.2,.2)},{q:M.cuadro(.25,.75,.2,.2)},{q:M.cuadro(.75,.75,.2,.2)}]); out.push(['cuadrantes R,G,B,W',JSON.stringify(a)==='[[1,0,0],[0,1,0],[0,0,1],[1,1,1]]',a]);
 const b=await lee([{q:M.cuadro(.5,.25,.8,.04),sal:'tira',leds:10},{q:M.cuadro(.5,.5,.6,.6)},{q:rot([.5,.25],.8,.04,Math.PI),sal:'tira',leds:10},{q:rot([.25,.5],.3,.02,Math.PI/2),sal:'tira',leds:8}]);
 const bl=(v,n)=>Array.from({length:n},(_,i)=>v.slice(i*3,i*3+3).map(q=>q>.9?1:q<.1?0:q).join('')).join(' ');
 out.push(['tira de izquierda a derecha',bl(b[0],10)==='100 100 100 100 100 010 010 010 010 010',bl(b[0],10)]); out.push(['media de los cuatro en luz lineal (.5 .5 .5)',b[1].every(v=>Math.abs(v-.5)<.06),b[1]]); out.push(['girada 180: al revés',bl(b[2],10)==='010 010 010 010 010 100 100 100 100 100',bl(b[2],10)]); out.push(['vertical: de arriba abajo',bl(b[3],8)==='100 100 100 100 001 001 001 001',bl(b[3],8)]);
 const c=await lee([{q:M.cuadro(0,.25,.4,.2)},{q:M.cuadro(.5,.5,1,1),sal:'tira',leds:300},{q:[[.1,.1],[.4,.1],[.4,.4],[.1,.4]]},{q:M.cuadro(1.3,.5,.1,.1)}]); out.push(['medio fuera: la mitad de luz',Math.abs(c[0][0]-.5)<.07&&c[0][1]===0,c[0]]); out.push(['300 LED: rojo+azul y verde+blanco',Math.abs(c[1][0]-.5)<.07&&Math.abs(c[1][2]-.5)<.07&&Math.abs(c[1][299*3+1]-1)<.07&&Math.abs(c[1][299*3]-.5)<.07,[c[1].slice(0,3),c[1].slice(897)]]); out.push(['fuera del todo: negro',c[3].every(v=>v===0),c[3]]);
 // fuentes propias: contra una lectura directa del lienzo de la fuente
 for (const k of ['fuego','lineas']) { const d=await lee([{fu:k,q:M.cuadro(.5,.6,.9,.02),sal:'tira',leds:48}]); const Q=L.F[k], D=Q.c.getContext('2d').getImageData(0,0,Q.w,Q.h).data; let e=0; for(let i=0;i<48;i++){ let s=[0,0,0],n=0; for(let x=0;x<8;x++)for(let y=0;y<4;y++){const X=(.05+.9*(i+(x+.5)/8)/48)*Q.w-.5,Y=(.59+.02*(y+.5)/4)*Q.h-.5,x0=Math.floor(X),y0=Math.floor(Y);for(let c=0;c<3;c++){let v=0;for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]){const w=(dx?X-x0:1-X+x0)*(dy?Y-y0:1-Y+y0);v+=w*D[((y0+dy)*Q.w+x0+dx)*4+c];}s[c]+=Math.pow(v/255,2.2);}n++;} for(let c=0;c<3;c++)e=Math.max(e,Math.abs(s[c]/n-d[0][i*3+c])); } out.push([k+': igual que leído a mano (error máximo)',e<.09,+e.toFixed(3)]); }
 self.__quieto=false; return out; }'''
with sync_playwright() as p:
    for vp,m in (((412,860),True),((1280,720),False)):
        b,g=abre2(p,vp=vp,movil=m,preset='Trazos')
        for n,ok,v in g.evaluate(JS): print('  bien ' if ok else '  MAL  ',n,'' if ok else v)
        # aviso de lectura: ¿sale también sin focos?
        g.er.clear(); g.wait_for_timeout(2500); print('avisos sin focos:',len(g.er),[e[:80] for e in g.er[:2]]); b.close()
