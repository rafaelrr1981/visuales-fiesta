# Ningún vídeo suena nunca: abre uno con sonido por cada camino de la app y comprueba que todos los <video>/<audio> están en silencio y que nada llega al altavoz. Uso: python3 mudo.py video-con-sonido.webm
import sys,os,base64; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'mapa')); from base import *
V=sys.argv[1]; INI='''(()=>{window.VV=new Set();window.ALT=0;const M=HTMLMediaElement.prototype,p=M.play;M.play=function(){VV.add(this);return p.apply(this,arguments)};const c=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d){if(d instanceof AudioDestinationNode)ALT++;return c.apply(this,arguments)}})();'''
E='''(()=>{const L=[...VV,...document.querySelectorAll('video,audio')];return JSON.stringify({n:new Set(L).size,suenan:L.filter(v=>!v.muted&&v.volume>0).length,altavoz:ALT,audio:T.audio.label})})()'''
with sync_playwright() as p:
    b,g=abre2(p,vp=(860,412),ini=INI,preset='Trazos',musica=False); b64=base64.b64encode(open(V,'rb').read()).decode()
    g.evaluate("b=>{const a=Uint8Array.from(atob(b),c=>c.charCodeAt(0));window.F=()=>new File([a],'v.webm',{type:'video/webm'})}",b64)
    g.evaluate("(async()=>{const v=document.createElement('video');v.muted=false;v.volume=1;v.src=URL.createObjectURL(F());await v.play();v.muted=false;v.volume=.8;window.X=v})()"); g.wait_for_timeout(400); print('a la fuerza   ',g.evaluate("[X.muted,X.volume,X.paused]"))
    print('control       ',g.evaluate("(async()=>{const c=new AudioContext(),o=c.createOscillator(),a=c.createAnalyser();const d=o.connect(c.destination);return [d===c.destination,ALT]})()"))
    g.evaluate("window.__g.addLayer(F())"); g.wait_for_timeout(1500); print('capa de vídeo ',g.evaluate(E))
    for n,s in (('IN · archivo  ','#file'),('Mesa 2        ','#m2file'),('DMX           ','#dmxvid'),('Coche         ','#rdfile'),('Pálpito       ','#ppfile'),('Long Movie    ','#lmf')):
        if g.query_selector(s) is None: print(n,'sin selector'); continue
        g.set_input_files(s,V); g.wait_for_timeout(12000 if 'Long' in n else 2500); print(n,g.evaluate(E))
    print('Long Movie en marcha',g.evaluate("[T.cur.name,document.getElementById('lmst')?.textContent||'']"))
    print([e for e in g.er if e.startswith('ERR')][:4]); b.close()
