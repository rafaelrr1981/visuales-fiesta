# Huella visual de Organizar: torre de imagen de OpenCLIP ViT-B/32 entrenada con LAION-2B (licencia MIT, https://github.com/mlfoundations/open_clip),
# de «visual.pt» (lo deja lee.py) a img8.onnx (enteros de 8 bits, 96 MB). Lo encadena todo modelo.sh
import torch,torch.nn as nn,torch.nn.functional as F,numpy as np,os
v={k[7:]:x.float() for k,x in torch.load('visual.pt',weights_only=True).items()}
class B(nn.Module):
    def __init__(s,p):
        super().__init__(); g=lambda k:v[f'transformer.resblocks.{p}.{k}']; L=lambda w,b:(lambda m:(m.weight.data.copy_(w),m.bias.data.copy_(b),m)[2])(nn.Linear(w.shape[1],w.shape[0])); N=lambda k:(lambda m:(m.weight.data.copy_(g(k+'.weight')),m.bias.data.copy_(g(k+'.bias')),m)[2])(nn.LayerNorm(768))
        s.n1,s.n2=N('ln_1'),N('ln_2'); s.qkv=L(g('attn.in_proj_weight'),g('attn.in_proj_bias')); s.o=L(g('attn.out_proj.weight'),g('attn.out_proj.bias')); s.f=L(g('mlp.c_fc.weight'),g('mlp.c_fc.bias')); s.c=L(g('mlp.c_proj.weight'),g('mlp.c_proj.bias'))
    def forward(s,x):
        q,k,w=s.qkv(s.n1(x)).chunk(3,-1); r=lambda t:t.reshape(-1,50,12,64).transpose(1,2); q,k,w=r(q),r(k),r(w); a=torch.softmax(q@k.transpose(2,3)*0.125,-1); x=x+s.o((a@w).transpose(1,2).reshape(-1,50,768)); return x+s.c(F.gelu(s.f(s.n2(x))))
class V(nn.Module):
    def __init__(s):
        super().__init__(); s.cv=nn.Conv2d(3,768,32,32,bias=False); s.cv.weight.data.copy_(v['conv1.weight']); s.ce=nn.Parameter(v['class_embedding'].view(1,1,768)); s.pe=nn.Parameter(v['positional_embedding'][None]); s.pr=nn.Parameter(v['proj']); s.a,s.b=nn.LayerNorm(768),nn.LayerNorm(768)
        for m,k in((s.a,'ln_pre'),(s.b,'ln_post')): m.weight.data.copy_(v[k+'.weight']); m.bias.data.copy_(v[k+'.bias'])
        s.t=nn.Sequential(*[B(i) for i in range(12)]); s.register_buffer('m',torch.tensor([0.48145466,0.4578275,0.40821073]).view(1,3,1,1)); s.register_buffer('d',torch.tensor([0.26862954,0.26130258,0.27577711]).view(1,3,1,1))
    def forward(s,x):   # x: RGB 0-1, n×3×224×224
        x=s.cv((x-s.m)/s.d).flatten(2).transpose(1,2); x=torch.cat([s.ce.expand(x.shape[0],-1,-1),x],1)+s.pe; y=s.b(s.t(s.a(x))[:,0])@s.pr; return y/y.norm(dim=-1,keepdim=True)
if __name__=='__main__':
    w=V().eval(); x=torch.rand(2,3,224,224)
    with torch.no_grad(): y=w(x)
    torch.onnx.export(w,(x,),'img.onnx',input_names=['x'],output_names=['y'],dynamic_axes={'x':{0:'n'},'y':{0:'n'}},opset_version=17,dynamo=False)
    import onnxruntime as ort; s=ort.InferenceSession('img.onnx'); print('dif',np.abs(s.run(None,{'x':x.numpy()})[0]-y.numpy()).max())
    from onnxruntime.quantization import quantize_dynamic,QuantType
    quantize_dynamic('img.onnx','img8.onnx',weight_type=QuantType.QInt8,op_types_to_quantize=['MatMul','Gemm'],per_channel=True); print(os.path.getsize('img.onnx')/1e6,os.path.getsize('img8.onnx')/1e6)
    s8=ort.InferenceSession('img8.onnx'); print('cos8',(s8.run(None,{'x':x.numpy()})[0]*y.numpy()).sum(1))
