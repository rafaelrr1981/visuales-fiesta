# dibujos.py · fichas dibujadas para las opciones que no se pueden capturar sin una persona delante: accesorios, auras, efectos y fondos de Esqueletos,
# quién decide en Multicámara y el orden de Long Movie. Todo es dibujo propio.
import math,random,re,unicodedata,sys
from PIL import Image,ImageDraw,ImageFilter,ImageChops
O=sys.argv[1]; W,H,K=320,240,3; C=(0,240,255); M=(255,45,149); Y=(255,207,58); V=(57,255,20); B=(240,250,255)
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
class L:
    def __init__(s,f=(4,6,12)): s.b=Image.new('RGB',(W*K,H*K),f); s.i=Image.new('RGB',(W*K,H*K)); s.d=ImageDraw.Draw(s.i)
    def lin(s,P,c,g=5): P=[(x*K,y*K) for x,y in P]; s.d.line(P,fill=c,width=g*K,joint='curve'); [s.d.ellipse((x-g*K/2,y-g*K/2,x+g*K/2,y+g*K/2),fill=c) for x,y in P]
    def cir(s,x,y,r,c,g=5): s.d.ellipse(((x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K),outline=c,width=g*K)
    def bola(s,x,y,r,c): s.d.ellipse(((x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K),fill=c)
    def pol(s,P,c): s.d.polygon([(x*K,y*K) for x,y in P],fill=c)
    def pon(s,k,o,brillo=1.6):
        i=s.i.resize((W,H),Image.LANCZOS); b=s.b.resize((W,H),Image.LANCZOS)
        for r in (4,11,24): b=ImageChops.add(b,i.filter(ImageFilter.GaussianBlur(r)).point(lambda v:int(v*brillo*.42)))
        ImageChops.lighter(b,i).save(f'{O}/{k}-{slug(o)}.webp',quality=82,method=6)
def esq(l,c=C,x=160,y=0,e=1.0,al=0):
    p=lambda a,b:(x+a*e,y+b*e); l.cir(*p(0,70),27*e,c); l.lin([p(0,97),p(0,170)],c); l.lin([p(-38,112),p(38,112)],c); s=1 if al else 0
    l.lin([p(-38,112),p(-62,85 if s else 145),p(-48,52 if s else 178)],c); l.lin([p(38,112),p(62,145),p(76,112)],c); l.lin([p(-22,172),p(22,172)],c); l.lin([p(-22,172),p(-34,205),p(-30,240)],c); l.lin([p(22,172),p(30,205),p(40,238)],c)
    for a,b in [(-38,112),(38,112),(62,145),(76,112),(-22,172),(22,172),(0,97)]: l.bola(*p(a,b),5*e,B)
def acc(o):
    l=L(); esq(l)
    if o=='Corona' or o=='Uno distinto a cada uno': l.pol([(128,50),(124,14),(143,32),(160,6),(177,32),(196,14),(192,50)],Y)
    if o=='Aureola': l.d.ellipse((118*K,14*K,202*K,38*K),outline=Y,width=6*K)
    if o=='Gorro de fiesta': l.pol([(134,48),(172,0),(188,48)],M); l.lin([(146,34),(182,34)],Y,4); l.bola(172,4,7,Y)
    if o=='Gafas pixel': l.pol([(126,60),(194,60),(194,68),(188,68),(188,80),(166,80),(166,68),(154,68),(154,80),(132,80),(132,68),(126,68)],B)
    if o=='Orejas de gato': l.pol([(130,56),(128,16),(154,42)],M); l.pol([(190,56),(192,16),(166,42)],M)
    if o=='Cuernos': l.lin([(138,48),(120,34),(118,10)],(255,60,30),9); l.lin([(182,48),(200,34),(202,10)],(255,60,30),9)
    if o=='Alas':
        for s in (-1,1):
            for k in range(6): l.lin([(160+s*18,118),(160+s*(66+k*8),58+k*20),(160+s*(100-k*9),88+k*20)],(180,220,255),4)
    if o=='Uno distinto a cada uno': l=L(); esq(l,C,70,40,.72); esq(l,M,160,40,.72); esq(l,V,250,40,.72); l.pol([(48,74),(46,50),(60,62),(70,44),(80,62),(94,50),(92,74)],Y); l.d.ellipse((132*K,48*K,188*K,66*K),outline=Y,width=5*K); l.pol([(230,80),(228,50),(247,70)],M); l.pol([(270,80),(272,50),(253,70)],M)
    l.pon('skaccs',o)
for o in ['Sin accesorios','Corona','Aureola','Gorro de fiesta','Gafas pixel','Orejas de gato','Cuernos','Alas','Uno distinto a cada uno']: acc(o)
def aura(l,c,n=70,s=1,al=0):
    r=random.Random(s)
    for i in range(n): a=r.random()*6.283; q=62+r.random()*46; x=160+math.cos(a)*q*.95; y=130+math.sin(a)*q; l.lin([(x,y),(x+(r.random()-.5)*8,y-10-r.random()*26)],c,3)
l=L(); esq(l); l.pon('skauras','Sin auras'); l=L(); aura(l,Y); esq(l,C,al=1); l.lin([(30,24),(30,60),(66,60)],M,6); l.pon('skauras','Auras en el juego'); l=L(); aura(l,Y,130,2); aura(l,M,60,3); esq(l,B); l.pon('skauras','Auras siempre',2)
def rayo(l,x,y,X,Y2,c,s,g=4):
    r=random.Random(s); P=[(x,y)]
    for i in range(1,9): P.append((x+(X-x)*i/9+(r.random()-.5)*26,y+(Y2-y)*i/9+(r.random()-.5)*26))
    l.lin(P+[(X,Y2)],c,g)
l=L(); r=random.Random(5)
for i in range(150): a=r.random(); x=110+r.random()*100; y=235-a*a*200; l.bola(x+math.sin(y*.05)*8,y,2+9*(1-a),(255,int(60+150*(1-a)),10))
esq(l,(255,160,60),al=1); l.pon('skcools','Fuego',1.2)
l=L(); r=random.Random(6)
for i in range(16): l.cir(60+r.random()*200,30+r.random()*190,6+r.random()*20,(0,140,255),3)
l.lin([(20+i*7,190+12*math.sin(i*.55)) for i in range(41)],(0,170,255),7); l.lin([(20+i*7,212+10*math.sin(i*.6+1)) for i in range(41)],(0,90,255),6); esq(l,(90,210,255),al=1); l.pon('skcools','Líquido')
l=L(); [rayo(l,112,52,20+i*40,12+i*22,(170,150,255),i,3) for i in range(5)]; [rayo(l,236,112,310,30+i*50,(130,220,255),i+9,3) for i in range(4)]; esq(l,B,al=1); l.pon('skcools','Electricidad',2)
l=L(); [l.cir(160,130,60+i*15,[M,(190,60,255),C,V][i],6) for i in range(4)]; esq(l,B); l.pon('skcools','Aura de color'); l=L(); [l.pol([(x,y),(x+34,y),(x+34,y+34),(x,y+34)],c) for x,y,c in [(40,40,M),(246,40,Y),(40,160,V),(246,160,(190,60,255))]]; esq(l); l.pon('skcools','Al azar')
def sala(k):
    l=L((int(46*k),int(34*k),int(60*k))); d=ImageDraw.Draw(l.b); d.rectangle((0,170*K,W*K,H*K),fill=(int(70*k),int(44*k),int(40*k))); [d.rectangle((x*K,28*K,(x+52)*K,96*K),fill=(int(c[0]*k),int(c[1]*k),int(c[2]*k))) for x,c in [(22,(220,120,70)),(246,(80,120,210))]]; [d.ellipse(((x-10)*K,8*K,(x+10)*K,28*K),fill=(int(255*k),int(230*k),int(160*k))) for x in (100,160,220)]; return l
l=sala(1); esq(l); l.pon('skbgs','Cámara'); l=sala(.35); esq(l); l.pon('skbgs','Cámara oscura'); l=L((0,0,0)); esq(l); l.pon('skbgs','Negro'); l=L((255,240,200)); d=ImageDraw.Draw(l.b); [d.ellipse(((x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K),fill=(255,170,60)) for x in range(0,330,12) for y in range(0,250,12) for r in [max(0,5.5-math.hypot(x-160,y-120)*.022)]]; d.polygon([(v[0]*K,v[1]*K) for v in [(20,20),(150,6),(300,24),(306,226),(170,236),(14,220)]],outline=(20,20,20),width=5*K); esq(l,(20,20,30)); l.i=ImageChops.invert(l.i); 
b=l.b.resize((W,H),Image.LANCZOS); i=Image.new('RGB',(W*K,H*K)); l2=L(); esq(l2,(255,255,255)); m=l2.i.resize((W,H),Image.LANCZOS).convert('L'); b.paste((25,20,40),(0,0),m.filter(ImageFilter.MaxFilter(5))); b.paste((255,45,110),(0,0),m); b.save(f'{O}/skbgs-comic.webp',quality=82)
# Multicámara: quién decide. Tres pantallas y lo que manda sobre ellas
def pant(l,on,cc=(C,M,Y)):
    for i in range(3): x=22+i*98; c=cc[i]; l.d.rectangle((x*K,120*K,(x+80)*K,180*K),outline=c if i==on else (40,60,70),width=(6 if i==on else 3)*K); i==on and l.pol([(x+10,130),(x+70,130),(x+70,170),(x+10,170)],tuple(v//3 for v in c))
l=L(); pant(l,1); l.lin([(160,100),(160,52)],B,14); l.cir(160,104,18,B,4); l.pon('mcdirs','Yo pincho'); l=L(); pant(l,0); l.cir(160,62,36,B,5); l.lin([(160,62),(160,38)],B,5); l.lin([(160,62),(178,70)],B,5); l.pon('mcdirs','Duración fija')
l=L(); pant(l,2); l.d.rounded_rectangle((128*K,30*K,192*K,94*K),10*K,outline=B,width=5*K); [l.bola(x,y,6,B) for x,y in [(144,46),(176,78),(160,62),(176,46),(144,78)]]; l.pon('mcdirs','Al azar'); l=L(); pant(l,1); [l.lin([(40+i*12,62-h),(40+i*12,62+h)],[C,M,Y][i%3],6) for i in range(21) for h in [6+30*abs(math.sin(i*1.3))*math.exp(-((i-10)/8)**2)]]; l.pon('mcdirs','Dope!')
l=L(); pant(l,0); [l.lin([(62+i*98,100),(62+i*98,60),(140+i*98,60),(150+i*98,72)],[C,M][i],5) for i in range(2)]; l.pon('mcquiens','Por turnos'); l=L(); pant(l,2); [l.lin([(60,40),(130,96),(200,44),(260,98)],B,5)]; l.pon('mcquiens','Al azar'); l=L(); pant(l,1); [l.lin([(118+k*10,90-k*14),(160,60-k*14),(202-k*10,90-k*14)],M,6) for k in range(3)]; l.pon('mcquiens','La que más se mueve')
# Long Movie: en qué orden van los planos
def bar(H0,o,c):
    l=L(); [l.pol([(20+i*24,210),(20+i*24,210-h),(38+i*24,210-h),(38+i*24,210)],c[i%len(c)]) for i,h in enumerate(H0)]; l.pon('lmorder',o,1)
bar([40,60,52,90,80,120,110,160,60,178,186,190],'Impacto',[M,Y]); bar([30+i*13 for i in range(12)],'Cronológico',[C]); r=random.Random(8); bar([30+r.random()*150 for _ in range(12)],'Aleatorio',[C,M,Y,V])
# miniaturas de Esqueletos y sus juegos (sin fotos de nadie): dibujos.py <opts> <thumbs>
if len(sys.argv)>2:
    T=sys.argv[2]
    def guarda(l,n,br=1.4,b=None):
        l.pon('zz','zz',br); im=Image.open(f'{O}/zz-zz.webp'); im.save(f'{T}/cara-{slug(n)}.webp',quality=82,method=6)
    def dos(l,c1=C,c2=M,a=0,b=1,e=.86): esq(l,c1,92,30,e,a); esq(l,c2,232,30,e,b)
    def pose(l,c,x,y,e,A,esp=5,hu=False):
        # A: brazos y piernas en puntos sueltos respecto al cuello
        p=lambda a,b:(x+a*e,y+b*e); l.cir(*p(0,-26),24*e,c,esp); [l.lin([p(*q) for q in s],c,esp) for s in A]
    l=L(); dos(l); guarda(l,'Esqueletos')
    l=L((0,0,0)); dos(l,M,C); guarda(l,'Esqueletos neón',2.4)
    l=L((10,8,14)); 
    for x,al in ((92,0),(232,1)):
        esq(l,(235,228,210),x,30,.86,al); [l.lin([(x-24+i,150-i*0-52+i*9),(x+24-i,150-52+i*9)],(235,228,210),4) for i in range(5)]; l.bola(x,90,21,(235,228,210)); [l.bola(x+s*8,88,6,(10,8,14)) for s in (-1,1)]; l.lin([(x-7,102),(x+7,102)],(10,8,14),3)
    guarda(l,'Esqueletos de huesos',.5)
    l=L((4,6,12)); 
    for x,al in ((92,0),(232,1)):
        for a,b in [(0,43),(0,70),(0,97),(-38,112),(38,112),(-62,85 if al else 145),(-48,52 if al else 178),(62,145),(76,112),(0,140),(-22,172),(22,172),(-34,205),(30,205)]: l.bola(x+a*.86,30+b*.86,6,B)
    guarda(l,'Esqueletos marcadores',2)
    im=Image.new('RGB',(W*K,H*K),(245,245,240)); d=ImageDraw.Draw(im)
    for i in range(48): a=i/48*6.283; d.polygon([(160*K+math.cos(a-.02)*600*K,110*K+math.sin(a-.02)*600*K),(160*K+math.cos(a+.02)*600*K,110*K+math.sin(a+.02)*600*K),(160*K+math.cos(a)*115*K,110*K+math.sin(a)*115*K)],fill=(30,30,34))
    l=L(); dos(l,(255,255,255),(255,255,255)); m=l.i.convert('L').point(lambda v:255 if v>90 else 0); im.paste((250,250,246),(0,0),m.filter(ImageFilter.MaxFilter(23))); im.paste((16,16,20),(0,0),m); im.resize((W,H),Image.LANCZOS).save(f'{T}/cara-esqueletos-manga.webp',quality=84)
    l=L((8,12,18))
    for x,al in ((92,0),(232,1)):
        esq(l,(150,170,190),x,30,.86,al); l.pol([(x-22,72),(x+22,72),(x+22,108),(x-22,108)],(150,170,190)); l.pol([(x-15,82),(x+15,82),(x+15,92),(x-15,92)],(255,40,60)); l.pol([(x-28,124),(x+28,124),(x+20,176),(x-20,176)],(90,110,130)); l.bola(x,146,8,C)
    guarda(l,'Esqueletos robot',.8)
    l=L(); dos(l,C,M); [l.pol([(x-22,66),(x+6,14),(x+22,60)],c) for x,c in ((92,Y),(232,V))]; r=random.Random(3); [l.pol([(x,y),(x+7,y+2),(x+5,y+9)],r.choice([C,M,Y,V])) for x,y in [(r.random()*320,r.random()*200) for _ in range(46)]]; guarda(l,'Esqueletos de fiesta')
    # juegos: dos esqueletos y lo que hay que hacer
    l=L(); dos(l,C,M,1,1); [l.lin([(130+i*20,220-h),(130+i*20,220)],Y,9) for i,h in enumerate((30,54,38,62))]; guarda(l,'Batalla de baile')
    l=L(); esq(l,C,92,30,.86); l.cir(232,92,46,M,6); l.lin([(206,80),(218,70),(226,82)],M,6); l.lin([(240,74),(252,86),(262,74)],M,6); l.lin([(206,106),(222,124),(246,122),(260,104)],M,6); l.pol([(224,118),(246,118),(240,144),(230,144)],(255,80,80)); guarda(l,'Caras locas')
    l=L((4,14,34)); dos(l,(170,225,255),(170,225,255),1,0); [[l.lin([(x-13*math.cos(a),y-13*math.sin(a)),(x+13*math.cos(a),y+13*math.sin(a))],B,2) for a in (0,1.05,2.1)] for x,y in ((34,40),(162,50),(288,38),(30,196),(164,190),(296,180))]; guarda(l,'Congelados')
    l=L(); esq(l,C,62,34,.84); esq(l,M,262,34,.84); l.lin([(126,126),(196,126)],B,16); l.bola(160,126,26,B); l.lin([(126,112),(160,126)],C,5); l.lin([(200,112),(160,126)],M,5); guarda(l,'Duelo de Kamehameha',2.4)
    l=L(); esq(l,C,150,34,.86); [l.bola(x,y,13,c) for x,y,c in ((40,50,M),(270,70,Y),(52,170,Y),(286,180,M))]; [l.lin([(x,y),(x+a,y+b)],c,3) for x,y,a,b,c in ((40,50,-28,-14,M),(270,70,30,-10,Y),(52,170,-34,8,Y),(286,180,30,14,M))]; guarda(l,'Esquiva')
    l=L(); dos(l,V,Y,1,1); l.cir(160,46,30,B,4); [l.lin([(160-26+i*13,24),(160-26+i*13,68)],B,2) for i in range(5)]; [l.lin([(160+30*math.cos(a),46+30*math.sin(a)),(160+190*math.cos(a),46+190*math.sin(a))],c,3) for a,c in ((.5,M),(1.1,C),(2.0,Y),(2.6,V))]; guarda(l,'Fiesta automática')
    l=L(); [esq(l,c,x,58,.66,a) for x,c,a in ((70,C,1),(160,M,0),(250,Y,1))]; l.lin([(18,46),(18,18),(54,18)],B,5); l.lin([(302,46),(302,18),(266,18)],B,5); l.lin([(18,196),(18,224),(54,224)],B,5); l.lin([(302,196),(302,224),(266,224)],B,5); guarda(l,'Foto de grupo')
    l=L(); esq(l,C,160,34,.86,1); [l.cir(x,y,q,c,5) for x,y,q,c in ((118,78,18,M),(118,78,30,M),(248,110,18,Y),(248,110,32,Y),(56,170,16,V))]; guarda(l,'Golpes al ritmo')
    l=L(); esq(l,(70,86,110),92,30,.86,1); esq(l,C,232,30,.86,1); l.lin([(146,120),(176,120)],Y,6); l.lin([(166,108),(178,120),(166,132)],Y,6); guarda(l,'Imita la pose')
    l=L(); l.lin([(24,84),(296,84)],Y,8); p=[[(-10,0),(30,40)],[(-10,0),(-50,10),(-40,46)],[(-10,0),(20,-26),(60,-20)],[(30,40),(66,56),(60,100)],[(30,40),(34,78),(70,96)]]; pose(l,C,120,130,1.0,p); guarda(l,'Limbo')
    l=L(); d=l.d; d.rectangle((60*K,20*K,260*K,222*K),fill=(60,24,110)); s=L(); esq(s,(255,255,255),160,18,.92,1); m=s.i.convert('L').point(lambda v:255 if v>60 else 0).filter(ImageFilter.MaxFilter(43)); l.i.paste((0,0,0),(0,0),m); l.d=ImageDraw.Draw(l.i); d=l.d; d.rectangle((60*K,20*K,260*K,222*K),outline=M,width=6*K); esq(l,C,160,18,.92,1); guarda(l,'Muro imposible',.9)
    l=L(); esq(l,C,86,34,.84,1); [(l.bola(x,y,18,c),l.bola(x-6,y-6,5,B),l.lin([(x,y-18),(x+7,y-28)],V,4)) for x,y,c in ((200,70,(255,60,60)),(270,130,(255,150,30)),(210,180,(160,60,255)))]; l.lin([(150,120),(236,50),(306,34)],B,6); guarda(l,'Ninja de frutas')
    l=L((0,0,0)); esq(l,(60,80,100),160,40,.84,1); [l.lin([(20+i*6,cy+a*math.sin(i*.14+f)) for i in range(47)],c,6) for cy,a,f,c in ((70,34,0,M),(110,46,1.4,C),(160,30,2.6,Y))]; guarda(l,'Pintores de luz',2.4)
    l=L(); esq(l,Y,160,44,.84); l.pol([(130,84),(124,40),(146,60),(160,30),(174,60),(196,40),(190,84)],Y); [l.lin([(x,226),(x,226-h)],c,26) for x,h,c in ((60,40,C),(262,26,M))]; l.lin([(110,226),(212,226)],Y,10); guarda(l,'Rey de la pista')
    l=L(); esq(l,C,96,34,.84,1); [l.d.rounded_rectangle((x*K,y*K,(x+56)*K,(y+56)*K),12*K,fill=c if on else tuple(v//4 for v in c)) for x,y,c,on in ((186,50,M,0),(250,50,C,1),(186,114,Y,0),(250,114,V,0))]; guarda(l,'Simón dice')
    l=L(); esq(l,C,64,36,.84); esq(l,M,258,36,.84); l.lin([(100,136),(222,136)],Y,9); l.pol([(150,126),(172,126),(172,146),(150,146)],B); l.lin([(161,160),(161,214)],B,3); guarda(l,'Tira y afloja')
    import os; os.remove(f'{O}/zz-zz.webp')
for n in (32,16,8,4,2):
    l=L(); w=290/(64/n); k=0; x=15
    while x<304: l.pol([(x,40),(min(305,x+w)-3,40),(min(305,x+w)-3,200),(x,200)],[C,(18,40,52)][k%2]); x+=w; k+=1
    l.pon('p2cortes',str(n),.7)
# Mosaico: cuántas veces cambian los recuadros en una frase
for o,n in (('Nunca',1),('Frase',2),('Compás',4),('2 golpes',8),('Golpe',16),('Medio golpe',32)):
    l=L((0,20,0)); r=random.Random(5); w=292/n; G=(79,242,82)
    for k in range(n):
        h=1 if n<16 else 0
        for j in range(3 if n<16 else 2):
            y0=24+j*(66 if n<16 else 100); y1=y0+(60 if n<16 else 92); x0=14+k*w; x1=x0+w-3
            if n>1 and r.random()<.5: l.pol([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],G)
            else: l.lin([(x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0)],G,2)
    l.pon('p2azares',o,.35)
