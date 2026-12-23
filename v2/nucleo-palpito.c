// PÁLPITO · el motor de procesado de vídeo (sin gráfica: lo que se prueba aquí es exactamente lo que sale en el móvil).
// mapa():    de cinco fotogramas seguidos, su profundidad (de la IA) y el movimiento entre ellos → la profundidad del de en medio, quieta y pegada a los bordes de la imagen,
//            y su relieve: mechones, rasgos y pliegues a tres tamaños, sin pasar de una persona a otra.
// compone(): de dos fotogramas ya mapeados y un instante entre ellos → la imagen final, con la ola de luz.
// Compilar: sh v2/tools/palpito/hazlo.sh. Para probar sin navegador: gcc -O3 -march=native -ffast-math -DNATIVO -shared -fPIC.
#include <stdint.h>
#ifdef NATIVO
#include <stdlib.h>
#include <math.h>
#define SAL
static char *base_, *cima_; static void *pide(unsigned long n){ if(!base_){ base_=malloc(1ul<<30); cima_=base_; } void*p=cima_; cima_+=(n+127)&~63ul; return p; }
SAL void suelta(void){ cima_=base_; }
#else
#define SAL __attribute__((visibility("default")))
extern uint8_t __heap_base; static uintptr_t cima; static void *pide(unsigned long n){ if(!cima) cima=((uintptr_t)&__heap_base+63)&~63ul; uintptr_t p=cima; cima=(cima+n+127)&~63ul; uintptr_t hay=__builtin_wasm_memory_size(0)*65536ul; if(cima>hay && __builtin_wasm_memory_grow(0,(cima-hay+65535)/65536)==(unsigned long)-1) return 0; return (void*)p; }
SAL void suelta(void){ cima=0; }
static float sqrtf(float x){ return __builtin_sqrtf(x); } static float fabsf(float x){ return __builtin_fabsf(x); } static float floorf(float x){ return __builtin_floorf(x); }
static float expf(float x){ if(x<-20) return 0; float y=1+x/256; y*=y;y*=y;y*=y;y*=y;y*=y;y*=y;y*=y;y*=y; return y; }
#endif
typedef float f4 __attribute__((vector_size(16)));
#define R static inline
R float lim(float v,float a,float b){ return v<a?a:v>b?b:v; } R int li(int v,int a,int b){ return v<a?a:v>b?b:v; } R float suave(float a,float b,float x){ float t=lim((x-a)/(b-a),0,1); return t*t*(3-2*t); }

// ---- filtros sobre mapas de w×h ----
static float *T0,*col;   // ayudas de caja
static void caja(const float*restrict s,float*restrict o,int w,int h,int r){ if(r<1){ for(int i=0;i<w*h;i++) o[i]=s[i]; return; }
  for(int y=0;y<h;y++){ const float*a=s+y*w; float*b=T0+y*w; int m=r<w?r:w-1; float c=0; for(int x=0;x<=m;x++) c+=a[x]; int n=m+1; for(int x=0;x<w;x++){ b[x]=c/n; if(x+r+1<w){ c+=a[x+r+1]; n++; } if(x-r>=0){ c-=a[x-r]; n--; } } }
  for(int x=0;x<w;x++) col[x]=0; int m=r<h?r:h-1,n=m+1; for(int y=0;y<=m;y++){ const float*a=T0+y*w; for(int x=0;x<w;x++) col[x]+=a[x]; }
  for(int y=0;y<h;y++){ float k=1.f/n,*b=o+y*w; for(int x=0;x<w;x++) b[x]=col[x]*k; if(y+r+1<h){ const float*a=T0+(y+r+1)*w; for(int x=0;x<w;x++) col[x]+=a[x]; n++; } if(y-r>=0){ const float*a=T0+(y-r)*w; for(int x=0;x<w;x++) col[x]-=a[x]; n--; } } }
static void baja(const float*restrict s,float*restrict o,int w,int h,int k){ int a=w/k,b=h/k; float q=1.f/(k*k); for(int y=0;y<b;y++) for(int x=0;x<a;x++){ float c=0; for(int j=0;j<k;j++){ const float*p=s+(y*k+j)*w+x*k; for(int i=0;i<k;i++) c+=p[i]; } o[y*a+x]=c*q; } }
static int *Xi; static float *Xf;
static void sube(const float*restrict s,int a,int b,float*restrict o,int w,int h){ for(int x=0;x<w;x++){ float u=lim((x+.5f)*a/w-.5f,0,a-1.001f); Xi[x]=(int)u; Xf[x]=u-Xi[x]; } for(int y=0;y<h;y++){ float v=lim((y+.5f)*b/h-.5f,0,b-1.001f); int j=(int)v; float f=v-j; const float*p=s+j*a,*q=p+(b>1?a:0); float*d=o+y*w; for(int x=0;x<w;x++){ int i=Xi[x]; float g=Xf[x],c=p[i]+(p[i+1]-p[i])*g,e=q[i]+(q[i+1]-q[i])*g; d[x]=c+(e-c)*f; } } }
static float *G[24];     // mapas de trabajo
// desenfoque de radio s (desviación), haciéndolo en pequeño si es grande
static void borra(const float*s,float*o,int w,int h,float d){ int k=d>40?16:d>18?8:d>8?4:d>4?2:1; if(k==1){ int r=(int)(d+.3f); if(r<1) r=1; caja(s,o,w,h,r); caja(o,o==G[0]?G[1]:G[0],w,h,r); caja(o==G[0]?G[1]:G[0],o,w,h,r); return; }
  int a=w/k,b=h/k; float *p=G[0],*q=G[1]; baja(s,p,w,h,k); int r=(int)(d/k+.3f); if(r<1) r=1; caja(p,q,a,b,r); caja(q,p,a,b,r); caja(p,q,a,b,r); sube(q,a,b,o,w,h); }
// mínimo y máximo en un cuadrado de lado 2r+1 con las esquinas recortadas
static void extremo(const float*restrict s,float*restrict o,int w,int h,int r,int mx){ float*t=T0; for(int i=0;i<w*h;i++) o[i]=s[i];
  for(int k=0;k<r;k++){ int diag=k&1; for(int y=0;y<h;y++){ const float*a=o+y*w,*u=o+(y?y-1:0)*w,*d=o+(y<h-1?y+1:y)*w; float*b=t+y*w; for(int x=0;x<w;x++){ int l=x?x-1:0,g=x<w-1?x+1:x; float v=a[x],p=a[l],q=a[g],m=u[x],n=d[x]; if(mx){ v=v>p?v:p; v=v>q?v:q; v=v>m?v:m; v=v>n?v:n; if(diag){ p=u[l]; q=u[g]; m=d[l]; n=d[g]; v=v>p?v:p; v=v>q?v:q; v=v>m?v:m; v=v>n?v:n; } } else { v=v<p?v:p; v=v<q?v:q; v=v<m?v:m; v=v<n?v:n; if(diag){ p=u[l]; q=u[g]; m=d[l]; n=d[g]; v=v<p?v:p; v=v<q?v:q; v=v<m?v:m; v=v<n?v:n; } } b[x]=v; } } for(int i=0;i<w*h;i++) o[i]=t[i]; } }
// filtro guiado (He, 2010) con las cuentas en pequeño (k) y el resultado a tamaño completo
static void guia(const float*I,const float*p,float*o,int w,int h,int r,float e,int k){ int a=w/k,b=h/k,n=a*b; float *i=G[2],*q=G[3],*mi=G[4],*mq=G[5],*A=G[6],*B=G[7]; if(k>1){ baja(I,i,w,h,k); baja(p,q,w,h,k); } else { for(int x=0;x<n;x++){ i[x]=I[x]; q[x]=p[x]; } } r=r/k; if(r<1) r=1;
  caja(i,mi,a,b,r); caja(q,mq,a,b,r); for(int x=0;x<n;x++){ q[x]*=i[x]; i[x]*=i[x]; } caja(q,A,a,b,r); caja(i,B,a,b,r); for(int x=0;x<n;x++){ float c=(A[x]-mi[x]*mq[x])/(B[x]-mi[x]*mi[x]+e); q[x]=c; i[x]=mq[x]-c*mi[x]; } caja(q,A,a,b,r); caja(i,B,a,b,r);
  if(k>1){ sube(A,a,b,G[2],w,h); sube(B,a,b,G[3],w,h); for(int x=0;x<w*h;x++) o[x]=G[2][x]*I[x]+G[3][x]; } else for(int x=0;x<n;x++) o[x]=A[x]*I[x]+B[x]; }
// lo mismo, guiado por el color: distingue bordes que en gris no se ven
static void guiaC(float*const C[3],const float*p,float*o,int w,int h,int r,float e,int k){ int a=w/k,b=h/k,n=a*b; r=r/k; if(r<1) r=1; float *I[3]={G[2],G[3],G[4]},*q=G[5],*m[3]={G[6],G[7],G[8]},*mq=G[9],*c[3]={G[10],G[11],G[12]},*S[6]={G[13],G[14],G[15],G[16],G[17],G[18]},*t=G[19]; for(int j=0;j<3;j++){ baja(C[j],I[j],w,h,k); caja(I[j],m[j],a,b,r); } baja(p,q,w,h,k); caja(q,mq,a,b,r);
  for(int j=0;j<3;j++){ for(int x=0;x<n;x++) t[x]=I[j][x]*q[x]; caja(t,c[j],a,b,r); } int z=0; for(int j=0;j<3;j++) for(int l=j;l<3;l++,z++){ for(int x=0;x<n;x++) t[x]=I[j][x]*I[l][x]; caja(t,S[z],a,b,r); }
  for(int x=0;x<n;x++){ float M0=m[0][x],M1=m[1][x],M2=m[2][x],Q=mq[x],A=S[0][x]-M0*M0+e,B=S[1][x]-M0*M1,D=S[2][x]-M0*M2,E=S[3][x]-M1*M1+e,F=S[4][x]-M1*M2,H=S[5][x]-M2*M2+e,u=c[0][x]-M0*Q,v=c[1][x]-M1*Q,y=c[2][x]-M2*Q,k0=E*H-F*F,k1=D*F-B*H,k2=B*F-D*E,de=1/(A*k0+B*k1+D*k2),a0=(k0*u+k1*v+k2*y)*de,a1=(k1*u+(A*H-D*D)*v+(B*D-A*F)*y)*de,a2=(k2*u+(B*D-A*F)*v+(A*E-B*B)*y)*de; I[0][x]=a0; I[1][x]=a1; I[2][x]=a2; q[x]=Q-a0*M0-a1*M1-a2*M2; }
  for(int j=0;j<3;j++) caja(I[j],c[j],a,b,r); caja(q,mq,a,b,r); for(int j=0;j<3;j++) sube(c[j],a,b,G[2+j],w,h); sube(mq,a,b,G[5],w,h); for(int x=0;x<w*h;x++) o[x]=G[2][x]*C[0][x]+G[3][x]*C[1][x]+G[4][x]*C[2][x]+G[5][x]; }

// ---- movimiento: RIFE da, en el instante de en medio, dónde está cada punto en el fotograma de antes (0,1) y en el de después (2,3), en píxeles de fw×fh ----
typedef struct { float *x,*y; } Campo; static int W,H,N,dw,dh,fw,fh,cw,ch;
R void lee4(const float*f,float u,float v,float*o){ u=lim(u,0,fw-1.001f); v=lim(v,0,fh-1.001f); int i=(int)u,j=(int)v; float a=u-i,b=v-j; const float*p=f+(j*fw+i)*4,*q=p+fw*4; for(int c=0;c<4;c++) o[c]=(p[c]*(1-a)+p[c+4]*a)*(1-b)+(q[c]*(1-a)+q[c+4]*a)*b; }
// a dónde va cada punto del primero en el segundo (o al revés), en fracción de imagen, en una rejilla de cw×ch
static void campo(const float*f,Campo c,int atras){ int d=atras?2:0,e=atras?0:2; for(int y=0,i=0;y<ch;y++) for(int x=0;x<cw;x++,i++){ float u=(x+.5f)*fw/cw-.5f,v=(y+.5f)*fh/ch-.5f,mu=u,mv=v,o[4]; for(int k=0;k<4;k++){ lee4(f,mu,mv,o); mu=u-o[d]; mv=v-o[d+1]; } lee4(f,mu,mv,o); c.x[i]=(mu+o[e]-u)/fw; c.y[i]=(mv+o[e+1]-v)/fh; } }
R void leec(Campo c,float u,float v,float*x,float*y){ u=lim(u*cw-.5f,0,cw-1.001f); v=lim(v*ch-.5f,0,ch-1.001f); int i=(int)u,j=(int)v; float a=u-i,b=v-j; int q=j*cw+i; float w0=(1-a)*(1-b),w1=a*(1-b),w2=(1-a)*b,w3=a*b; *x=c.x[q]*w0+c.x[q+1]*w1+c.x[q+cw]*w2+c.x[q+cw+1]*w3; *y=c.y[q]*w0+c.y[q+1]*w1+c.y[q+cw]*w2+c.y[q+cw+1]*w3; }

// ---- mapa de un fotograma ----
static uint8_t *Fo[5]; static float *Dp[5],*Fl[4]; static float *C[3],*A3[3],*d,*L,*Y,*M1,*M2,*M3,*M4,*pes; static Campo Ca[4]; static uint16_t *Sd; static int8_t *Sl; static float *curva; static float *lut; static uint8_t *Sa; static uint16_t *Da,*Db; static int8_t *La,*Lb; static float *Fc,*Mc,*d2,*L2;
SAL int abre(int w,int h,int a,int b,int c,int e){ suelta(); W=w; H=h; N=w*h; dw=a; dh=b; fw=c; fh=e; cw=(w+4)/8; ch=(h+4)/8; T0=pide(N*4); col=pide((w+8)*4); Xi=pide(w*4); Xf=pide(w*4); for(int i=0;i<24;i++) G[i]=pide((unsigned long)(i<8?N:N/(i<20?4:1))*4+4096); for(int i=0;i<5;i++){ Fo[i]=pide(N*4); Dp[i]=pide(a*b*4); } for(int i=0;i<4;i++){ Fl[i]=pide(c*e*16); Ca[i].x=pide(cw*ch*4); Ca[i].y=pide(cw*ch*4); }
  for(int i=0;i<3;i++){ C[i]=pide(N*4); A3[i]=pide(N*4); } d=pide(N*4); L=pide(N*4); Y=pide(N*4); M1=pide(N*4); M2=pide(N*4); M3=pide(N*4); M4=pide(N*4); pes=pide(N*4); Sd=pide(N*2); Sl=pide(N); curva=pide(1025*4); lut=pide(1025*16); Sa=pide(N*4); Da=pide(N*2); Db=pide(N*2); La=pide(N); Lb=pide(N); Fc=pide(c*e*16); Mc=pide(c*e*4); d2=pide(N*4); L2=pide(N*4+64); return L2!=0; }
SAL uint8_t *foto(int i){ return Fo[i]; } SAL float *hondo(int i){ return Dp[i]; } SAL float *flujo(int i){ return Fl[i]; } SAL float *lacurva(void){ return curva; } SAL float *lalut(void){ return lut; } SAL uint16_t *sald(void){ return Sd; } SAL int8_t *sall(void){ return Sl; } SAL uint8_t *sala(void){ return Sa; }
SAL uint16_t *da(void){ return Da; } SAL uint16_t *db(void){ return Db; } SAL int8_t *la(void){ return La; } SAL int8_t *lb(void){ return Lb; } SAL float *fc(void){ return Fc; } SAL float *mc(void){ return Mc; }
// el borde de una figura es una curva limpia: se alisa el contorno sin ablandar el salto
static void contorno(float*x,float s,int vueltas){ for(int v=0;v<vueltas;v++){ borra(x,M1,W,H,s); extremo(x,M2,W,H,4,0); extremo(x,M3,W,H,4,1); for(int i=0;i<N;i++){ float r=M3[i]-M2[i]; if(r<.03f) continue; float t=(M1[i]-M2[i])/r,o=M2[i]+r*lim((t-.5f)*2.4f+.5f,0,1); x[i]+=(o-x[i])*lim((r-.03f)/.06f,0,1); } } }
// hay: qué vecinos valen (bit por fotograma: 1 = dos antes, 2 = uno antes, 8 = uno después, 16 = dos después)
SAL void mapa(int hay){ static const float U=1/255.f; const uint8_t*f=Fo[2]; for(int i=0;i<N;i++) for(int c=0;c<3;c++) C[c][i]=f[i*4+c]*U; sube(Dp[2],dw,dh,d,W,H); for(int i=0;i<N;i++){ pes[i]=1; M4[i]=1; Y[i]=d[i]; for(int c=0;c<3;c++) A3[c][i]=C[c][i]; }
  // la imagen y la profundidad se promedian con las de alrededor siguiendo a cada punto: se va el ruido y se va el temblor
  if(hay&2) campo(Fl[1],Ca[1],1); if(hay&8) campo(Fl[2],Ca[2],0); if((hay&3)==3) campo(Fl[0],Ca[0],1); if((hay&24)==24) campo(Fl[3],Ca[3],0);
  static const int ORD[4]={1,3,0,4}; for(int z=0;z<4;z++){ int j=ORD[z]; if(!(hay>>j&1)||(j==0&&!(hay&2))||(j==4&&!(hay&8))) continue; Campo a=j<2?Ca[1]:Ca[2],b=j==0?Ca[0]:Ca[3]; const uint8_t*g=Fo[j]; float *P[3]={G[20],G[21],G[22]}; float*e=G[23];
    for(int y=0,i=0;y<H;y++) for(int x=0;x<W;x++,i++){ float u=(x+.5f)/W,v=(y+.5f)/H,p,q; leec(a,u,v,&p,&q); if(j==0||j==4){ float p2,q2; leec(b,u+p,v+q,&p2,&q2); p+=p2; q+=q2; } u=lim((u+p)*W-.5f,0,W-1.001f); v=lim((v+q)*H-.5f,0,H-1.001f); int k=(int)u,l=(int)v; float s=u-k,t=v-l,w0=(1-s)*(1-t),w1=s*(1-t),w2=(1-s)*t,w3=s*t; const uint8_t*c0=g+(l*W+k)*4,*c1=c0+W*4; float dif=0; for(int c=0;c<3;c++){ float r=(c0[c]*w0+c0[c+4]*w1+c1[c]*w2+c1[c+4]*w3)*U; P[c][i]=r; dif+=fabsf(r-C[c][i]); } M1[i]=dif/3;
        float du=lim((u+.5f)*dw/W-.5f,0,dw-1.001f),dv=lim((v+.5f)*dh/H-.5f,0,dh-1.001f); int m=(int)du,n=(int)dv; float o=du-m,r=dv-n; const float*D=Dp[j]+n*dw+m; e[i]=(D[0]*(1-o)+D[1]*o)*(1-r)+(D[dw]*(1-o)+D[dw+1]*o)*r; }
    caja(M1,M2,W,H,1); caja(M2,M1,W,H,1); for(int i=0;i<N;i++){ float q=M1[i]/.045f; q=1/(1+q*q+.5f*q*q*q*q); for(int c=0;c<3;c++) A3[c][i]+=P[c][i]*q; pes[i]+=q; float r=(e[i]-d[i])/.05f; r*=r; q/=1+r*r; Y[i]+=e[i]*q; M4[i]+=q; } }
  for(int i=0;i<N;i++){ float k=1/pes[i]; for(int c=0;c<3;c++) A3[c][i]*=k; d[i]=Y[i]/M4[i]; }
  // la profundidad, pegada a los bordes de la imagen
  guiaC(A3,d,M1,W,H,10,3e-3f,2); guiaC(A3,M1,M2,W,H,4,1e-3f,2); for(int i=0;i<N;i++){ float v=d[i]+lim(M2[i]-d[i],-.09f,.09f),z=lim(v,0,1)*1023.99f; int k=(int)z; d[i]=(curva[k]+(curva[k+1]-curva[k])*(z-k))+(v>1?v-1:0); } contorno(d,3.6f,2);
  // el relieve
  float *ac=pes,*pre=Y,*lej=M4; for(int i=0;i<N;i++){ pre[i]=sqrtf(lim(A3[0][i]*.30f+A3[1][i]*.59f+A3[2][i]*.11f,0,1)); L[i]=0; } borra(d,lej,W,H,12); for(int i=0;i<N;i++) lej[i]=1-lim((lej[i]-.18f)/.3f,0,1);
  static const int RA[3]={3,9,26},KA[3]={1,2,4}; static const float PE[3]={1,.9f,.7f},LE[3]={.8f,.55f,.3f}; for(int z=0;z<3;z++){ int r=RA[z],k=KA[z]; guia(d,Y+0,M1,W,H,r,1e-4f,k); guia(z==0?Y:A3[1],M1,M2,W,H,r,2e-3f,k); /* A3[1] guarda la luz original */ if(z==0) for(int i=0;i<N;i++) A3[1][i]=Y[i];
    for(int i=0;i<N;i++){ M1[i]=.5f*M1[i]+.5f*M2[i]; M2[i]=pre[i]-M1[i]; M3[i]=M2[i]*M2[i]; } int q=r*4,kk=q>40?4:2; baja(M3,G[8],W,H,kk); caja(G[8],G[9],W/kk,H/kk,q/kk); sube(G[9],W/kk,H/kk,M3,W,H); for(int i=0;i<N;i++){ L[i]+=PE[z]*(1-lej[i]*LE[z])*M2[i]/(sqrtf(M3[i]>0?M3[i]:0)*1.6f+.020f); A3[2][i]=M1[i]; } pre=A3[2]; }
  (void)ac; for(int i=0;i<N;i++){ float v=L[i]; v/=1+fabsf(v)*.35f; Sl[i]=(int8_t)lim(v*44,-127,127); Sd[i]=(uint16_t)lim(d[i]*52000,0,65535); } }

// ---- la imagen final ----
R f4 ola(float f){ f-=floorf(f); f*=1024; int i=(int)f; f4 a=*(f4*)(lut+i*4),b=*(f4*)(lut+i*4+4); return a+(b-a)*(f-i); }
static float zM,relM; R float eleva(float q,float z){ float e=q-z; return z+e*(1+relM*1.6f/(1+fabsf(e)*5)); }
// u: instante entre A (0) y B (1); T: momento de la ola. par: onda, relieve en la ola, relieve en la luz, neón, relieve del cuerpo, humo, halo, sombra, luz
SAL float par[16]; SAL float *losmandos(void){ return par; }
SAL void compone(float u,float T,int dos){ const float K=1/52000.f; float onda=par[0],kr=par[1],ks=par[2],neon=par[3],humo=par[5],halo=par[6],som=par[7],gan=par[8]; relM=par[4]; if(!dos||u<.004f){ for(int i=0;i<N;i++){ d[i]=Da[i]*K; L[i]=La[i]/44.f; } }
  else { for(int y=0,i=0;y<H;y++) for(int x=0;x<W;x++,i++){ float o[4],mx,p=(x+.5f)*fw/W-.5f,q=(y+.5f)*fh/H-.5f; lee4(Fc,p,q,o); { float a=lim(p,0,fw-1.001f),b=lim(q,0,fh-1.001f); int k=(int)a,l=(int)b; a-=k; b-=l; const float*m=Mc+l*fw+k; mx=(m[0]*(1-a)+m[1]*a)*(1-b)+(m[fw]*(1-a)+m[fw+1]*a)*b; }
        float ka=2*u*W/fw,kb=2*(1-u)*W/fw,ha=2*u*H/fh,hb=2*(1-u)*H/fh,xa=lim(x+o[0]*ka,0,W-1.001f),ya=lim(y+o[1]*ha,0,H-1.001f),xb=lim(x+o[2]*kb,0,W-1.001f),yb=lim(y+o[3]*hb,0,H-1.001f); int i0=(int)xa,j0=(int)ya,i1=(int)xb,j1=(int)yb; float s=xa-i0,t=ya-j0; int a=j0*W+i0; float w0=(1-s)*(1-t),w1=s*(1-t),w2=(1-s)*t,w3=s*t; float d0=(Da[a]*w0+Da[a+1]*w1+Da[a+W]*w2+Da[a+W+1]*w3)*K,l0=(La[a]*w0+La[a+1]*w1+La[a+W]*w2+La[a+W+1]*w3); s=xb-i1; t=yb-j1; a=j1*W+i1; w0=(1-s)*(1-t); w1=s*(1-t); w2=(1-s)*t; w3=s*t; float d1=(Db[a]*w0+Db[a+1]*w1+Db[a+W]*w2+Db[a+W+1]*w3)*K,l1=(Lb[a]*w0+Lb[a+1]*w1+Lb[a+W]*w2+Lb[a+W+1]*w3);
        // donde no coinciden (algo se tapa o se descubre) manda uno de los dos: mezclarlos deja un fantasma
        float pa=(1-u)*(mx+.02f),pb=u*(1.02f-mx),e=fabsf(d0-d1); pa/=pa+pb; float c=pa>.5f?1:0,g=lim((e-.03f)/.05f,0,1); pa+=(c-pa)*g; d[i]=d0*pa+d1*(1-pa); L[i]=(l0*pa+l1*(1-pa))/44.f; } contorno(d,2.f,1); }
  float *a=d2,*b=L2,*z=Y,*mn=M4,*mx=pes,*dd=C[0],*h=C[1],*bo=C[2]; borra(d,a,W,H,3.5f*W/1280>1?3.5f*W/1280:1); borra(d,b,W,H,14.f*W/1280); borra(d,z,W,H,70.f*W/1280);
  for(int i=0;i<N;i++){ float ce=suave(.34f,.72f,b[i]),sal=lim(ce*.75f+suave(.02f,.16f,b[i]-z[i])*.55f,0,1); h[i]=(1-sal)*.92f*humo; float bb=d[i]+lim(b[i]-d[i],-.22f,.03f); dd[i]=d[i]+(bb-d[i])*h[i]*.8f; bo[i]=suave(.010f,.085f,d[i]-a[i])*sal*suave(0,.05f,d[i]-z[i]+.03f); }
  extremo(dd,mn,W,H,3,0); extremo(dd,mx,W,H,3,1);
  for(int i=0;i<N;i++){ float Z=z[i],re=-bo[i]*neon*.17f+L[i]*kr*(1-h[i]*.45f),r=mx[i]-mn[i],w=lim((r-.035f)/.05f,0,1); f4 k; if(w<1) k=ola(T+(eleva(dd[i],Z)+re)*onda); if(w>0){ /* en el borde no se pasa por los colores de en medio (saldría una raya que parpadea): se mezclan los dos lados */ float t=(dd[i]-mn[i])/r; f4 q=ola(T+(eleva(mn[i],Z)+re)*onda)*(1-t)+ola(T+(eleva(mx[i],Z)+re)*onda)*t; k=w<1?k+(q-k)*w:q; }
    float bh=d[i]+lim(b[i]-d[i],-.22f,.05f); f4 n=ola(T+eleva(bh,Z)*onda); float lk=k[0]>k[2]?k[0]:k[2],ln=n[0]>n[2]?n[0]:n[2]; if(k[1]>lk) lk=k[1]; if(n[1]>ln) ln=n[1]; if(ln>lk) k+=n*(halo*.34f*(ln-lk)); float g=(1+ks*L[i]*(1-h[i]*.35f)*suave(.04f,.4f,lk))*(1+bo[i]*neon*.22f*lk)*gan; if(som<1) g*=1-(1-som)*(1-suave(.02f,.24f,lk)); k*=g;
    // una pizca de grano para que los degradados oscuros no salgan a escalones al comprimir
    uint32_t s=(uint32_t)i*2654435761u; s^=s>>15; s*=2246822519u; s^=s>>13; float ru=((s&1023)/1023.f-.5f)*1.6f; uint8_t*o=Sa+i*4; for(int c=0;c<3;c++) o[c]=(uint8_t)lim(k[c]*255+ru+.5f,0,255); o[3]=255; } }
