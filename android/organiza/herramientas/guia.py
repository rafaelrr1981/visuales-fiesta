# Lo que el usuario ha contado de cada carpeta (22-dic-2026) → src/main/assets/guia.json y guia.bin (huella de cada frase, enteros de 16 bits).
# Usa la otra mitad del mismo modelo (torre de texto de OpenCLIP ViT-B/32, MIT): la app solo compara vectores, no lleva el modelo de texto.
# python3 guia.py texto.pt tokenizer.py [huellas.npy]     texto.pt lo saca lee.py cambiando «visual.» por las claves del texto; tokenizer.py es el de open_clip
import json,sys,os,numpy as np,torch,torch.nn.functional as F,importlib.util as iu
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../src/main/assets/')
# id, claves del nombre (sin acentos ni espacios; se prueban en este orden; «a+b» = las dos), qué ve el usuario, solo él pone vídeos, frases
G=[
 ('crema','crema','Tus favoritos. Solo pones vídeos tú.',1,[]),
 ('colmena','colmena|hexa','Se queda como está. Solo pones vídeos tú.',1,[]),
 ('neogames','neogame|neojuego','Glitch sobre dibujos animados, manga y dibujos modernos.',0,['glitch art over an anime character','a manga girl with glitch effect','a video game screenshot with glitch and datamosh','a modern anime illustration with digital corruption','cyberpunk anime aesthetic with glitch']),
 ('glitchtex','glitch+text|vhs+text','Patrones de interferencia de glitch de alta calidad.',0,['an abstract glitch interference pattern','databending texture, corrupted digital image pattern','abstract analog video synthesizer pattern with interference stripes','a dense abstract glitch texture filling the whole frame','moire interference pattern']),
 ('vhs','vhs|glitch','Glitch con líneas de VHS.',0,['VHS glitch with horizontal scan lines','a distorted analog video signal, VHS tape tracking error','an old CRT television with static noise and scan lines','videotape glitch over real footage']),
 ('4k','4k','Muchísimo detalle, en HD o más: fractales y parecidos.',0,['an extremely detailed intricate 3D fractal, mandelbulb','highly detailed fractal zoom in high resolution','a hyper detailed kaleidoscopic fractal architecture','an insanely intricate ornate pattern in ultra high definition']),
 ('artistas','artist','De artistas, con trazo a mano y estética propia.',0,['hand drawn animation by an artist','a hand painted animated illustration with visible brush strokes','an experimental frame by frame animation drawn by hand with ink','a surreal illustration in a personal art style','a pencil sketch drawing animation']),
 ('cine','creepy|cine','Planos de cine de los años 30 a 70, reales o stop motion.',0,['a scene from an old black and white movie from the 1930s','a film still from a 1960s horror movie','a creepy vintage stop motion puppet','a frame of a 1970s film with actors','an old silent film with film scratches','a creepy doll in an old film']),
 ('circulos','circul|geometr','Todo dentro de una figura: círculos, cuadrados, cilindros, columnas.',0,['a glowing circle on a black background','concentric circles and rings, geometric motion graphics','a sphere made of particles centered on black','an abstract cylinder or column shape centered on black','a cube made of lines centered on black','a mandala of circles']),
 ('fotograficos','fotogr','Imagen fotográfica, sin partículas, glitch ni colores.',0,['a cinematic photograph of a real place','a real photo of a person','a movie still, realistic film footage','a photo of a city street','a photo of a landscape','realistic live action footage of nature']),
 ('funny','funny|kitsch|gracios','Graciosos: dibujos animados, gatitos, ratones bailando.',0,['a funny cartoon character dancing','a cute cat, funny meme','a dancing mouse cartoon','a kitsch colorful retro cartoon','a silly funny animal video','a vintage children cartoon']),
 ('largos','larg','Más de minuto y medio, si no encajan mejor en otra.',0,[]),
 ('lento','lent','Movimientos muy lentos.',0,[]),
 ('rapidos','rapid','Muy rápidos, para hacer estrobos.',0,[]),
 ('estrobo','estrob|strob','Destellos y parpadeos.',0,[]),
 ('colores','color','Cambios de color bonitos, en transición.',0,['a smooth colorful gradient','blurred soft colors blending into each other','an abstract liquid color transition','a vivid rainbow gradient background','defocused colorful lights']),
 ('particulas','particul|particle','Sistemas de partículas.',0,['a swarm of glowing particles on a black background','a particle system simulation','thousands of small dots forming a flowing shape','a point cloud made of dots','dust particles flying']),
 ('pixel','pixel','Píxeles de colores en movimiento, casi siempre sobre negro.',0,['colorful pixel blocks on a black background','pixel sorting, square pixels moving','a mosaic of colored square pixels','pixel art animation with black background','cellular automaton made of pixels']),
 ('vector','vector','Líneas y mallas simples y reconocibles sobre negro.',0,['thin white lines on a black background','a simple wireframe mesh on black','minimal line art geometry on a black background','a grid of vector lines','an oscilloscope vector drawing']),
 ('tenues','tenue|sutil','Vídeos muy sutiles.',0,['a very subtle dark minimal image with faint light','a faint soft smoke in the dark','an almost empty dark image with a dim glow']),
 ('texturas','textur','Mucha textura.',0,['an organic abstract texture','a rough material surface close up','a detailed abstract texture filling the frame','liquid paint texture, marbled','a macro photo of a texture']),
 ('touch','touch|designer','Los de más calidad: partículas y fluidos con muchísimos elementos.',0,['a TouchDesigner generative art visual','a high quality fluid particle simulation, generative art','an intricate 3D generative sculpture of flowing particles, digital art render','a volumetric flowing cloud of millions of particles','fluid simulation with fine filaments, computer generated']),
 ('vegetales','veget|planta','Todo lo que tenga plantas, flores o árboles, con partículas o sin ellas.',0,['flowers blooming','a plant with green leaves','a tree with branches','a forest','flowers made of particles','a botanical illustration','mushrooms, moss and roots','a close up of a leaf']),
]
def torre(pt,tok):
    s=iu.spec_from_file_location('tk',tok); m=iu.module_from_spec(s); s.loader.exec_module(m); tk=m.SimpleTokenizer(); v={k:x.float() if x.is_floating_point() else x for k,x in torch.load(pt,weights_only=True).items()}
    ln=lambda x,k:F.layer_norm(x,(512,),v[k+'.weight'],v[k+'.bias']); masc=torch.full((77,77),float('-inf')).triu(1)
    @torch.no_grad()
    def f(T):
        t=tk(T); x=v['token_embedding.weight'][t]+v['positional_embedding']; n=len(t)
        for i in range(12):
            p=f'transformer.resblocks.{i}.'; g=lambda k:v[p+k]; q,k,w=F.linear(ln(x,p+'ln_1'),g('attn.in_proj_weight'),g('attn.in_proj_bias')).chunk(3,-1); r=lambda z:z.reshape(n,77,8,64).transpose(1,2); a=torch.softmax(r(q)@r(k).transpose(2,3)*.125+masc,-1)
            x=x+F.linear((a@r(w)).transpose(1,2).reshape(n,77,512),g('attn.out_proj.weight'),g('attn.out_proj.bias')); x=x+F.linear(F.gelu(F.linear(ln(x,p+'ln_2'),g('mlp.c_fc.weight'),g('mlp.c_fc.bias'))),g('mlp.c_proj.weight'),g('mlp.c_proj.bias'))
        x=ln(x,'ln_final')[torch.arange(n),t.argmax(-1)]@v['text_projection']; return (x/x.norm(dim=-1,keepdim=True)).numpy()
    return f
if __name__=='__main__':
    f=torre(*sys.argv[1:3]); H=None
    if len(sys.argv)>3: R=np.load(sys.argv[3],allow_pickle=True).item(); H=np.stack([r['g'] for r in R.values()])
    viejo={g['id']:g.get('media',0) for g in json.load(open(A+'guia.json'))['carpetas']} if os.path.exists(A+'guia.json') else {}
    out=[]; V=[]
    for i,c,d,s,T in G:
        m=0
        if T:
            E=f(T); V.append(E)
            if H is not None: S=np.sort(H@E.T,1); m=float((.5*S[:,-1]+.5*S[:,-2:].mean(1)).mean())
            else: m=viejo.get(i,0)
        out.append(dict(id=i,claves=c,texto=d,solo=s,n=len(T),media=round(m,4)))
    json.dump(dict(carpetas=out),open(A+'guia.json','w'),ensure_ascii=False,indent=0); np.round(np.concatenate(V)*32767).astype('<i2').tofile(A+'guia.bin'); print(len(np.concatenate(V)),'frases',[(o['id'],o['media']) for o in out if o['n']])
