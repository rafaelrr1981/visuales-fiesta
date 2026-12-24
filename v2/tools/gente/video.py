from pr import *
import subprocess,numpy as np,sys,os
def bombo(s,bpm,f):
    sr=44100; n=int(s*sr); t=np.arange(n)/sr; y=np.zeros(n); per=60/bpm
    for k in range(int(s/per)+1):
        i=int(k*per*sr); m=min(n-i,int(.35*sr)); u=np.arange(m)/sr; y[i:i+m]+=np.sin(2*np.pi*(48*u+9*(1-np.exp(-u*28))))*np.exp(-u*9)*.9
        i=int((k+.5)*per*sr); m=max(0,min(n-i,int(.06*sr))); y[i:i+m]+=np.random.randn(m)*np.exp(-np.arange(m)/sr*70)*.18
        if k%2: i=int(k*per*sr); m=min(n-i,int(.16*sr)); y[i:i+m]+=np.random.randn(m)*np.exp(-np.arange(m)/sr*26)*.22
    b=[55,55,65.4,49]; ph=(t%(per))/per; no=np.array([b[int(x)%4] for x in t//(per*4)]); y+=.25*np.sign(np.sin(2*np.pi*no*t))*np.minimum(1,ph*3)*.6
    y=np.tanh(y*1.1)*.7; import wave; w=wave.open(f,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y*32000).astype('<i2').tobytes()); w.close()
def haz(planos,sal,W=1280,H=720,bpm=122,hondo=False):
    tot=sum(p[1] for p in planos); bombo(tot,bpm,'/tmp/gente/b.wav'); q=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-i','/tmp/gente/b.wav','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',sal],stdin=subprocess.PIPE)
    with Pag() as p:
        t0=time.time()
        for op,s in planos:
            n=round(s*30)
            for i in range(0,n,15):
                d=p.g.evaluate('([a,b,c,d,e])=>va(a,b,c,d,e)',[op,min(15,n-i)/30,W,H,dict(bpm=bpm,cada=1,hondo=hondo)])
                for x in d: q.stdin.write(base64.b64decode(x.split(',')[1]))
            print(op,round(time.time()-t0),flush=True)
    q.stdin.close(); q.wait()
if __name__=='__main__': haz([(dict(esc=0,fondo=0,luz=0,cam=1,manos=1,ropa=1),7),(dict(esc=1,fondo=1,ropa=5),5),(dict(esc=4,fondo=2,luz=1,ropa=9),5),(dict(esc=2,fondo=1,luz=6,ropa=4),3.5),(dict(esc=5,fondo=0,luz=3,manos=2,ropa=2),4)],'/tmp/gente/Gente bailando.mp4',bpm=124)
