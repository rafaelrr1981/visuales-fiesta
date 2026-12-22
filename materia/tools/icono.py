# icono: un arco de granos que se suelta por la derecha
import math,random,cairosvg
random.seed(7); S=512; g=13.5; P=[]
def dentro(x,y):  # portada con arco: cuerpo, tejado a dos aguas y puerta de medio punto vacía
    X=x-256; tej=96+abs(X)*.92
    if abs(X)>150 or y>418 or y<tej: return False
    if abs(X)<46 and y>300 or (X*X+(y-300)**2<46*46): return False
    if X*X+(y-212)**2<27*27: return False
    return True
y=70
f=0
while y<430:
    x=80+(g/2 if f%2 else 0)
    while x<440:
        if dentro(x,y):
            d=max(0,(x-268+(230-y)*.55)/150); d=min(1.3,d)
            k=d*d; a=random.random(); dx=k*(24+70*a); dy=-k*(18+70*random.random()); r=g*.47*(1-.55*min(1,k)*random.random()-.12*k)
            if random.random()>k*.22: P.append((x+dx-14,y+dy+8,r,k,a))
        x+=g
    y+=g*.866; f+=1
def svg(esc=1,redondo=True):
    c=''.join(f'<circle cx="{256+(x-256)*esc:.1f}" cy="{256+(y-256)*esc:.1f}" r="{max(1.4,r)*esc:.1f}" fill="{"#e0a03c" if k*.9+a*.35>.62 else "#edf1ec"}"/>' for x,y,r,k,a in P)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="{96 if redondo else 0}" fill="#0a1d25"/>{c}</svg>'
o='/home/claude/visuales-fiesta/materia/'
open(o+'icon.svg','w').write(svg(1.06)); 
for n,s,e,r in (('icon-512.png',512,1.06,True),('icon-192.png',192,1.06,True),('icon-mask.png',512,.84,False)): cairosvg.svg2png(bytestring=svg(e,r).encode(),write_to=o+n,output_width=s,output_height=s)
print(len(P))
