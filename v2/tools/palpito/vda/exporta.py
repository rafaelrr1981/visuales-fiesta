# Video Depth Anything Small (ByteDance, Apache 2.0) en ONNX para el navegador, a partir de la conversión de DisplayXR (Apache 2.0, github.com/DisplayXR/displayxr-models, vda-small-stream-518x294).
# Tres cambios, sin tocar los pesos: la memoria de fotogramas va en ocho piezas (entera pasa de 128 MB, el tope de la gráfica de un móvil), hay un grafo por forma de vídeo (apaisado, de pie y cuadrado)
# y todos comparten un solo archivo de pesos. Además, un grafo sin memoria por forma (vda-cerca-…), para mirar trozos sueltos de la imagen.   python exporta.py vda518.onnx da2.onnx <carpeta de salida>
import sys,os,copy,numpy as np,onnx; from onnx import numpy_helper as nh,helper as oh,TensorProto as TP
src,da2,sal=sys.argv[1:4]; os.makedirs(sal,exist_ok=True); FORMAS={'apaisado':(21,37),'depie':(37,21),'cuadrado':(28,28)}
def cubica(P,h,w): # DINOv2: bicúbica (a = -0.75) con el desplazamiento de 0,1 de su código
    n0=P.shape[0]
    def M(n):
        s=n0/(n+.1); K=np.zeros((n,n0))
        for i in range(n):
            x=(i+.5)*s-.5; f=int(np.floor(x)); t=x-f; a=-.75; W=[a*(t+1)**3-5*a*(t+1)**2+8*a*(t+1)-4*a,(a+2)*t**3-(a+3)*t**2+1,(a+2)*(1-t)**3-(a+3)*(1-t)**2+1,a*(2-t)**3-5*a*(2-t)**2+8*a*(2-t)-4*a]
            for k in range(4): K[i,min(n0-1,max(0,f-1+k))]+=W[k]
        return K
    return np.einsum('ij,jkc,lk->ilc',M(h),P,M(w))
D=onnx.load(da2); pe=next(nh.to_array(t) for t in D.graph.initializer if list(t.dims)==[1,384,37,37])   # las posiciones originales de DINOv2, 37×37
base=onnx.load(src); ref=nh.to_array([t for t in base.graph.initializer if t.name=='baked_pe__f16'][0]).astype(np.float64)[0]
P=pe[0].astype(np.float64).transpose(1,2,0); v=cubica(P,21,37).reshape(-1,384); print('posición: error medio con la horneada',np.abs(v-ref[1:]).mean(),'de',np.abs(ref[1:]).mean(),'| traspuesta',np.abs(cubica(P.transpose(1,0,2),21,37).reshape(-1,384)-ref[1:]).mean())
def haz(nombre,h,w):
    m=copy.deepcopy(base); g=m.graph; N=h*w; h2,w2=(h+1)//2,(w+1)//2; T={777:N,778:N+1,209:h2*w2,3108:4*N}; E2={(21,37):(h,w),(11,19):(h2,w2),(42,74):(2*h,2*w),(84,148):(4*h,4*w),(294,518):(14*h,14*w)}
    ini={t.name:i for i,t in enumerate(g.initializer)}; con={n.output[0]:n for n in g.node if n.op_type=='Constant'}; val=lambda x: nh.to_array(g.initializer[ini[x]]) if x in ini else nh.to_array(con[x].attribute[0].t) if x in con else None; nuevas={}
    def cambia(n,k,a):
        nom='forma_'+'_'.join(map(str,np.atleast_1d(a).tolist())); 
        if nom not in nuevas: nuevas[nom]=1; g.initializer.append(nh.from_array(np.asarray(a,np.int64),nom))
        n.input[k]=nom
    for n in g.node:
        if n.op_type in('Reshape','Resize'):
            k=len(n.input)-1; a=val(n.input[k])
            if a is None or a.dtype!=np.int64: continue
            b=a.copy()
            for i in range(len(b)): b[i]=T.get(int(b[i]),b[i])
            for i in range(len(b)-1): p=(int(a[i]),int(a[i+1])); b[i:i+2]=E2.get(p,b[i:i+2]) if p in E2 else b[i:i+2]
            if (a!=b).any(): cambia(n,k,b)
    # memoria: ocho piezas en lugar de una. Tamaño de cada una = fichas × canales
    cor=[('Slice',s) for s in [(0,149184),(149184,298368),(298368,378624),(378624,458880),(458880,508608),(508608,558336),(558336,757248),(757248,956160)]]; tam=[N*192]*2+[h2*w2*384]*2+[N*64]*2+[4*N*64]*2; quien={}
    for n in g.node:
        if n.op_type=='Slice' and n.input[0]=='/Gather_output_0': a=(int(np.atleast_1d(val(n.input[1]))[0]),int(np.atleast_1d(val(n.input[2]))[0])); quien[[c[1] for c in cor].index(a)]=n
    assert sorted(quien)==list(range(8)),quien.keys(); prod={o:n for n in g.node for o in n.output}; un=prod['/Expand_1_output_0'].input[0]; con_=prod[prod[un].input[0]]; print(nombre,'la memoria nueva sale de',prod[un].op_type,con_.op_type,len(con_.input)); fila=list(con_.input) if con_.op_type=='Concat' else None; assert fila and len(fila)==8,(con_.op_type,list(con_.input))
    g.initializer.append(nh.from_array(np.array([42,1],np.int64),'e42')); g.initializer.append(nh.from_array(np.array([0],np.int64),'ej0')); L=[]; mayor=prod['/Greater_output_0']; idx=next(n for n in g.node if n.op_type=='Gather' and n.input[0]=='cache_in'); quita={id(idx)}|{id(n) for n in quien.values()}
    cab=[]; fin=[]; s0,s1=[next(n for n in g.node if n.op_type=='Slice' and n.input[0]=='cache_in' and n.name==q) for q in('/Slice_13','/Slice_14')]
    for k in range(8):
        cab.append(oh.make_node('Gather',[f'c{k}','gather_idx'],[quien[k].output[0]],axis=0,name=f'mem_g{k}')); fin+=[oh.make_node('Reshape',[fila[k],f'uno{k}'],[f'mu{k}'],name=f'mem_u{k}'),oh.make_node('Slice',[f'c{k}']+list(s0.input[1:]),[f'ma{k}'],name=f'mem_a{k}'),oh.make_node('Slice',[f'c{k}']+list(s1.input[1:]),[f'mb{k}'],name=f'mem_b{k}'),oh.make_node('Expand',[f'mu{k}','e42'],[f'me{k}'],name=f'mem_e{k}'),oh.make_node('Concat',[f'ma{k}',f'mb{k}',f'mu{k}'],[f'mc{k}'],axis=0,name=f'mem_c{k}'),oh.make_node('Where',['/Greater_output_0',f'me{k}',f'mc{k}'],[f'n{k}'],name=f'mem_w{k}')]; g.initializer.append(nh.from_array(np.array([1,tam[k]],np.int64),f'uno{k}'))
    muertos={'cache_out','/Concat_31_output_0','/Expand_1_output_0',un,con_.output[0],'/Slice_13_output_0','/Slice_14_output_0'}; N2=[n for n in g.node if id(n) not in quita and not(set(n.output)&muertos)]; del g.node[:]; g.node.extend([mayor]+cab+[n for n in N2 if n.name!=mayor.name]+fin)
    # el orden: los gather van delante, pero sus índices y constantes tienen que existir antes
    orden=[n for n in g.node if n.op_type=='Constant']; resto=[n for n in g.node if n.op_type!='Constant']; del g.node[:]; g.node.extend(orden+resto)
    if (h,w)!=(21,37): t=g.initializer[ini['baked_pe__f16']]; t.CopyFrom(nh.from_array(np.concatenate([ref[:1],cubica(P,h,w).reshape(-1,384)])[None].astype(np.float16),'baked_pe__f16'))
    del g.input[:]; g.input.extend([oh.make_tensor_value_info('image',TP.FLOAT,[1,3,14*h,14*w])]+[oh.make_tensor_value_info(f'c{k}',TP.FLOAT,[42,tam[k]]) for k in range(8)]+[oh.make_tensor_value_info('is_first',TP.FLOAT,[1])]); del g.output[:]; g.output.extend([oh.make_tensor_value_info('depth',TP.FLOAT,[1,14*h,14*w])]+[oh.make_tensor_value_info(f'n{k}',TP.FLOAT,[42,tam[k]]) for k in range(8)]); del g.value_info[:]
    usados={x for n in g.node for x in n.input}; vivos=[t for t in g.initializer if t.name in usados]; del g.initializer[:]; g.initializer.extend(vivos); return m
def cerca(m): # el mismo grafo sin memoria, para las miradas de cerca. En el primer fotograma la red tapa la memoria con una máscara, así que cada ficha solo se atiende a sí misma: se quita todo lo demás y sale lo mismo
    m=copy.deepcopy(m); g=m.graph; prod={o:n for n in g.node for o in n.output}; cam={}; ini={t.name:t for t in g.initializer}
    for n in g.node:
        if n.op_type=='Where' and n.input[0]=='/Greater_output_0' and not n.name.startswith('mem_'): cam[n.output[0]]=n.input[1]
    mask=next(n.output[0] for n in g.node if n.name=='/Where_2'); quitados=0
    def viene(x,p=5): n=prod.get(x); return n is not None and (n.name.startswith('mem_g') or (p>0 and n.op_type in('Reshape','Transpose','Add') and viene(n.input[0],p-1)))
    for n in g.node:
        if n.op_type=='Concat' and len(n.input)==2 and viene(n.input[0]): cam[n.output[0]]=n.input[1]; quitados+=1
        if n.op_type=='Add' and mask in n.input: cam[n.output[0]]=[x for x in n.input if x!=mask][0]
    assert quitados==8,quitados
    def fin(x):
        while x in cam: x=cam[x]
        return x
    for n in g.node:
        for i,x in enumerate(n.input): n.input[i]=fin(x)
        if n.op_type=='Reshape' and n.input[1] in ini:
            a=nh.to_array(ini[n.input[1]])
            if len(a)==4 and a[1]==32: b=a.copy(); b[1]=1; nom='cerca_'+'_'.join(map(str,b.tolist())); 
            else: continue
            if nom not in ini: t=nh.from_array(b,nom); g.initializer.append(t); ini[nom]=t
            n.input[1]=nom
    del g.output[1:]; nec={g.output[0].name}; vivos=[]
    for n in reversed(g.node):
        if any(o in nec for o in n.output): vivos.append(n); nec.update(n.input)
    vivos=vivos[::-1]; del g.node[:]; g.node.extend(vivos); del g.input[1:]; assert not [x for x in nec if x=='is_first' or (x[:1]=='c' and x[1:].isdigit())]
    q=[t for t in g.initializer if t.name in nec]; del g.initializer[:]; g.initializer.extend(q); return m
# un solo archivo de pesos para los tres
bin_=bytearray(); donde={}
for nombre,(h,w) in FORMAS.items():
  base_m=haz(nombre,h,w)
  for m,que in ((base_m,'vda-'),(cerca(base_m),'vda-cerca-')):
    for t in m.graph.initializer:
        r=nh.to_array(t); b=r.tobytes()
        if len(b)<2048 or t.name=='baked_pe__f16': continue
        if t.name not in donde: 
            while len(bin_)%64: bin_.append(0)
            donde[t.name]=(len(bin_),len(b)); bin_+=b
        o,l=donde[t.name]; t.ClearField('raw_data'); t.ClearField('float_data'); t.ClearField('int32_data'); t.data_location=TP.EXTERNAL; del t.external_data[:]
        for k,x in (('location','vda.bin'),('offset',str(o)),('length',str(l))): e=t.external_data.add(); e.key=k; e.value=x
    onnx.save(m,f'{sal}/{que}{nombre}.onnx'); print(que+nombre,len(m.graph.node),os.path.getsize(f'{sal}/{que}{nombre}.onnx'))
open(f'{sal}/vda.bin','wb').write(bin_); print('pesos',len(bin_))
