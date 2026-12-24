// PÁLPITO · el motor de procesado de vídeo (sin gráfica: lo que se prueba aquí es exactamente lo que sale en el móvil). Solo trabaja con profundidad: del brillo de la imagen no sale ningún relieve.
// funde(): de la profundidad de la escena entera y de las miradas de cerca de un fotograma → una sola profundidad, con el volumen y los bordes de las miradas y la escala de la escena.
// campo(): para un instante cualquiera (también entre dos fotogramas), la media de las profundidades vecinas llevadas por el movimiento, ya sin el pulso de la cámara → la fase de la ola y el volumen de cada cuerpo.
// luz():   de la fase y un momento de la ola → la imagen. La ola se integra en cada píxel (tabla sumada), así que un borde muy fino no parpadea.
// Compilar: sh v2/tools/palpito/hazlo.sh. Para probar sin navegador: gcc -O3 -march=native -ffast-math -DNATIVO -shared -fPIC.
#include <stdint.h>
#ifdef NATIVO
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define SAL
static char *base_, *cima_; static void *pide(unsigned long n){ if(!base_){ base_=malloc(1ul<<30); cima_=base_; } void*p=cima_; cima_+=(n+127)&~63ul; return p; }
SAL void suelta(void){ cima_=base_; }
#else
#define SAL __attribute__((visibility("default")))
extern uint8_t __heap_base; static uintptr_t cima; static void *pide(unsigned long n){ if(!cima) cima=((uintptr_t)&__heap_base+63)&~63ul; uintptr_t p=cima; cima=(cima+n+127)&~63ul; uintptr_t hay=__builtin_wasm_memory_size(0)*65536ul; if(cima>hay && __builtin_wasm_memory_grow(0,(cima-hay+65535)/65536)==(unsigned long)-1){ cima=p; return 0; } return (void*)p; }
SAL void suelta(void){ cima=0; }
static float sqrtf(float x){ return __builtin_sqrtf(x); } static float fabsf(float x){ return __builtin_fabsf(x); } static float floorf(float x){ return __builtin_floorf(x); }
static float expf(float x){ if(x<-40) return 0; float n=floorf(x*1.4426950408889634f+.5f); x-=n*.6931471805599453f; float y=1+x*(1+x*(.5f+x*(.1666666667f+x*(.0416666667f+x*.0083333333f)))); union{ int32_t i; float f; } u; u.i=((int32_t)n+127)<<23; return y*u.f; }
void *memcpy(void*d,const void*s,unsigned long n){ return __builtin_memcpy(d,s,n); } void *memset(void*d,int c,unsigned long n){ return __builtin_memset(d,c,n); }
#endif
typedef float f4 __attribute__((vector_size(16))); typedef int16_t s4 __attribute__((vector_size(8),aligned(2)));
#define R static inline
R float lim(float v,float a,float b){ return v<a?a:v>b?b:v; } R int li(int v,int a,int b){ return v<a?a:v>b?b:v; }
R float th(float x){ x=lim(x,-3,3); float q=x*x; return x*(27+q)/(27+9*q); }   // tangente hiperbólica, aproximada

// ---- filtros sobre mapas de w×h ----
static float *T0,*col,*lin; static float *G[14]; static int *Xi; static float *Xf;
static void caja(const float*restrict s,float*restrict o,int w,int h,int r){ if(r<1){ for(int i=0;i<w*h;i++) o[i]=s[i]; return; }
  for(int y=0;y<h;y++){ const float*a=s+y*w; float*b=T0+y*w; int m=r<w?r:w-1; float c=0; for(int x=0;x<=m;x++) c+=a[x]; int n=m+1; for(int x=0;x<w;x++){ b[x]=c/n; if(x+r+1<w){ c+=a[x+r+1]; n++; } if(x-r>=0){ c-=a[x-r]; n--; } } }
  for(int x=0;x<w;x++) col[x]=0; int m=r<h?r:h-1,n=m+1; for(int y=0;y<=m;y++){ const float*a=T0+y*w; for(int x=0;x<w;x++) col[x]+=a[x]; }
  for(int y=0;y<h;y++){ float k=1.f/n,*b=o+y*w; for(int x=0;x<w;x++) b[x]=col[x]*k; if(y+r+1<h){ const float*a=T0+(y+r+1)*w; for(int x=0;x<w;x++) col[x]+=a[x]; n++; } if(y-r>=0){ const float*a=T0+(y-r)*w; for(int x=0;x<w;x++) col[x]-=a[x]; n--; } } }
static void baja(const float*restrict s,float*restrict o,int w,int h,int k){ int a=w/k,b=h/k; float q=1.f/(k*k); for(int y=0;y<b;y++){ float*d=o+y*a; for(int x=0;x<a;x++) d[x]=0; for(int j=0;j<k;j++){ const float*p=s+(y*k+j)*w; for(int i=0;i<k;i++) for(int x=0;x<a;x++) d[x]+=p[x*k+i]; } for(int x=0;x<a;x++) d[x]*=q; } }
static void ejes(int a,int w){ for(int x=0;x<w;x++){ float u=lim((x+.5f)*a/w-.5f,0,a-1.001f); Xi[x]=(int)u; Xf[x]=u-Xi[x]; } }
static void sube(const float*restrict s,int a,int b,float*restrict o,int w,int h){ ejes(a,w); for(int y=0;y<h;y++){ float v=lim((y+.5f)*b/h-.5f,0,b-1.001f); int j=(int)v; float f=v-j; const float*p=s+j*a; float*l=lin; for(int x=0;x<a;x++) l[x]=p[x]+(p[x+a]-p[x])*f; float*d=o+y*w; for(int x=0;x<w;x++){ int i=Xi[x]; d[x]=l[i]+(l[i+1]-l[i])*Xf[x]; } } }
// bicúbica (a = -0,75), en dos pasos
R void pesos(float t,float*k){ const float a=-.75f; float u=1-t; k[0]=((a*(t+1)-5*a)*(t+1)+8*a)*(t+1)-4*a; k[1]=((a+2)*t-(a+3))*t*t+1; k[2]=((a+2)*u-(a+3))*u*u+1; k[3]=1-k[0]-k[1]-k[2]; }
typedef struct { const float*s; int a,b,w,h; float*fila[4]; int cual[4]; int*xi; float*xk; } Cub; static Cub Q1;
static void cubo(Cub*c,const float*s,int a,int b,int w,int h){ c->s=s; c->a=a; c->b=b; c->w=w; c->h=h; for(int i=0;i<4;i++) c->cual[i]=-9; for(int x=0;x<w;x++){ float u=(x+.5f)*a/w-.5f; int i=(int)floorf(u); pesos(u-i,c->xk+x*4); c->xi[x]=i; } }
static const float *fcubo(Cub*c,int y){ y=li(y,0,c->b-1); int k=y&3; if(c->cual[k]!=y){ c->cual[k]=y; const float*s=c->s+y*c->a; float*o=c->fila[k]; int m=c->a-1; for(int x=0;x<c->w;x++){ int i=c->xi[x]; const float*p=c->xk+x*4; if(i>=1&&i+2<=m) o[x]=s[i-1]*p[0]+s[i]*p[1]+s[i+1]*p[2]+s[i+2]*p[3]; else o[x]=s[li(i-1,0,m)]*p[0]+s[li(i,0,m)]*p[1]+s[li(i+1,0,m)]*p[2]+s[li(i+2,0,m)]*p[3]; } } return c->fila[k]; }
static void lcubo(Cub*c,int y,float*restrict o){ float v=(y+.5f)*c->b/c->h-.5f; int j=(int)floorf(v); float k[4]; pesos(v-j,k); const float *a=fcubo(c,j-1),*b=fcubo(c,j),*d=fcubo(c,j+1),*e=fcubo(c,j+2); for(int x=0;x<c->w;x++) o[x]=a[x]*k[0]+b[x]*k[1]+d[x]*k[2]+e[x]*k[3]; }
// desenfoque de desviación sd: el núcleo de verdad si es corto; si es largo, en pequeño
static void gauss1(const float*s,float*o,int w,int h,float sd){ int r=(int)(sd*2.8f+.99f); if(r<1) r=1; if(r>9) r=9; float k[10],t=0; for(int i=0;i<=r;i++){ k[i]=expf(-.5f*i*i/(sd*sd)); t+=i?2*k[i]:k[i]; } for(int i=0;i<=r;i++) k[i]/=t;
  float*z=T0; for(int y=0;y<h;y++){ float*l=lin+16; const float*a=s+y*w; for(int x=0;x<w;x++) l[x]=a[x]; for(int i=1;i<=r;i++){ l[-i]=a[li(i-1,0,w-1)]; l[w-1+i]=a[li(w-i,0,w-1)]; } float*b=z+y*w; for(int x=0;x<w;x++) b[x]=l[x]*k[0]; for(int i=1;i<=r;i++){ float q=k[i]; for(int x=0;x<w;x++) b[x]+=(l[x-i]+l[x+i])*q; } }
  for(int y=0;y<h;y++){ float*b=o+y*w; const float*a=z+y*w; for(int x=0;x<w;x++) b[x]=a[x]*k[0]; for(int i=1;i<=r;i++){ int u=y-i<0?i-y-1:y-i,v=y+i>=h?2*h-1-y-i:y+i; const float*p=z+li(u,0,h-1)*w,*q=z+li(v,0,h-1)*w; float c=k[i]; for(int x=0;x<w;x++) b[x]+=(p[x]+q[x])*c; } } }
static void gauss(const float*s,float*o,int w,int h,float sd){ int k=1; while(sd/k>3&&k<16) k*=2; if(k==1){ gauss1(s,o,w,h,sd); return; } int a=w/k,b=h/k; baja(s,G[0],w,h,k); gauss1(G[0],G[0],a,b,sd/k); sube(G[0],a,b,o,w,h); }
// filtro guiado por sí mismo: alisa sin cruzar los saltos. En pequeño (k) y con el resultado a tamaño completo
static void guia(const float*p,float*o,int w,int h,int r,float e,int k){ int a=w/k,b=h/k,n=a*b; r=(r+k/2)/k; if(r<1) r=1; float *q=G[1],*m=G[2],*v=G[3]; baja(p,q,w,h,k); caja(q,m,a,b,r); for(int i=0;i<n;i++) q[i]*=q[i]; caja(q,v,a,b,r); for(int i=0;i<n;i++){ float c=v[i]-m[i]*m[i]; c=c>0?c/(c+e):0; v[i]=c; q[i]=m[i]*(1-c); } caja(v,m,a,b,r); caja(q,v,a,b,r); ejes(a,w);
  for(int y=0;y<h;y++){ float t=lim((y+.5f)*b/h-.5f,0,b-1.001f); int j=(int)t; t-=j; const float*A=m+j*a,*B=v+j*a; float*l=lin,*u=lin+w+8; for(int x=0;x<a;x++){ l[x]=A[x]+(A[x+a]-A[x])*t; u[x]=B[x]+(B[x+a]-B[x])*t; } const float*s=p+y*w; float*d=o+y*w; for(int x=0;x<w;x++){ int i=Xi[x]; float f=Xf[x]; d[x]=(l[i]+(l[i+1]-l[i])*f)*s[x]+u[i]+(u[i+1]-u[i])*f; } } }
static void extremo(const float*s,float*o,int w,int h,int r,int mx){ float*t=T0; float g=mx?1:-1; for(int y=0;y<h;y++){ float*l=lin+16; const float*a=s+y*w; for(int x=0;x<w;x++) l[x]=a[x]*g; for(int i=1;i<=r;i++){ l[-i]=l[0]; l[w-1+i]=l[w-1]; } float*b=t+y*w; for(int x=0;x<w;x++) b[x]=l[x]; for(int i=1;i<=r;i++) for(int x=0;x<w;x++){ float u=l[x-i]>l[x+i]?l[x-i]:l[x+i]; b[x]=b[x]>u?b[x]:u; } }
  for(int y=0;y<h;y++){ float*b=o+y*w; const float*a=t+y*w; for(int x=0;x<w;x++) b[x]=a[x]; for(int i=1;i<=r;i++){ const float*p=t+li(y-i,0,h-1)*w,*q=t+li(y+i,0,h-1)*w; for(int x=0;x<w;x++){ float u=p[x]>q[x]?p[x]:q[x]; b[x]=b[x]>u?b[x]:u; } } for(int x=0;x<w;x++) b[x]*=g; } }

// ---- lo que hay cargado: hasta 16 fotogramas vecinos. tb dice en qué hueco está cada uno (relativo al primero de la ventana), o -1 ----
#define NS 16
static int W,H,N,dw,dh,fw,fh,FN,OW,OH; static float esc;   // esc: tamaño del mapa de movimiento respecto al de las pruebas (448)
static int16_t *Fl[NS]; static uint8_t *Im[NS],*Va[NS]; static uint16_t *Ba[NS],*Fu[NS]; static int32_t tb[5*32]; static float *Px[NS+2],*Py[NS+2],*Pe[NS+2]; static float qt[4];
static float *D,*A1,*A2,*A3,*A4,*A5,*fi,*Vo,*Pl,*Ce,*L1,*L2,*L3,*I0,*Mi; static int32_t md[8*16]; static float *curva,*lut,*suma; static uint16_t *Sd; static uint8_t *Sv,*Sa; static f4 *Lq,*fq; static float *fu; static f4 gam[260]; static float res[258];
enum { FLUJO, IMAGEN, BASE, FUNDIDA, VALIDA };
SAL int abre(int w,int h,int a,int b,int c,int e,int ow,int oh){ suelta(); W=w; H=h; N=w*h; dw=a; dh=b; fw=c; fh=e; FN=c*e; OW=ow; OH=oh; esc=(c>e?c:e)/448.f; int mx=ow>w?ow:w; T0=pide(N*4+4096); col=pide((mx+16)*4); lin=pide((mx+64)*8); Xi=pide((mx+8)*4); Xf=pide((mx+8)*4); for(int i=0;i<4;i++) G[i]=pide(N*4+4096);
  for(int i=0;i<NS;i++){ Fl[i]=pide(FN*8+64); Im[i]=pide(FN*4); Va[i]=pide(FN+64); Ba[i]=pide(a*b*2+64); Fu[i]=pide(N*2+64); } for(int i=0;i<NS+2;i++){ Px[i]=pide(FN*4+64); Py[i]=pide(FN*4+64); Pe[i]=pide(FN*4+64); }
  D=pide(N*4+64); A1=pide(N*4+64); A2=pide(N*4+64); A3=pide(N*4+64); A4=pide(N*4+64); A5=pide(N*4+64); fi=pide(N*4+64); Vo=pide(N*4+64); Pl=pide(N*4+64); Ce=pide(N*4+64); L1=pide(FN*4+64); L2=pide(FN*4+64); L3=pide(FN*4+64); I0=pide(FN*12+64); Mi=pide(17ul*518*294*4+64); curva=pide(514*4); lut=pide(1025*16); suma=pide(1026*16); Sd=pide(N*2); Sv=pide(FN); Sa=pide((unsigned long)ow*oh*4);
  int q=(ow/4+2)*(oh/4+2); Lq=pide(q*16); fq=pide(q*16); fu=pide((unsigned long)mx*8*4+256); for(int i=0;i<4;i++) Q1.fila[i]=pide((mx+8)*4); Q1.xi=pide((mx+8)*4); Q1.xk=pide((mx+8)*16); if(!Q1.xk) return 0;
  // la caída de luz de lo que mira de lado: el rojo cae antes que el azul (se va hacia el violeta)
  for(int i=0;i<260;i++){ float x=.12f+i*(1.03f/256),y=x,r=x,b=x,l=0,z=(x-1)/(x+1),t=z; for(int k=1;k<40;k+=2){ l+=2*t/k; t*=z*z; } r=expf(1.25f*l); b=expf(.72f*l); gam[i]=(f4){r,y,b,1}; }
  for(int i=0;i<258;i++){ float x=i/256.f-.5f,q=x*x*39.4784176f,z=1-q*(.5f-q*(1/24.f-q*(1/720.f-q*(1/40320.f-q*(1/3628800.f-q/479001600.f))))); res[i]=.5f+.5f*z; } return 1; }
SAL void *hueco(int que,int i){ return que==FLUJO?(void*)Fl[i]:que==IMAGEN?(void*)Im[i]:que==BASE?(void*)Ba[i]:que==FUNDIDA?(void*)Fu[i]:(void*)Va[i]; }
SAL int32_t *tabla(void){ return tb; } SAL float *quieto(void){ return qt; } SAL int32_t *miradas(void){ return md; } SAL float *lamiradas(void){ return Mi; } SAL float *lacurva(void){ return curva; } SAL float *lalut(void){ return lut; } SAL uint16_t *sald(void){ return Sd; } SAL uint8_t *salv(void){ return Sv; } SAL uint8_t *sala(void){ return Sa; } SAL float *elcampo(int i){ return i==0?fi:i==1?Vo:i==2?Pl:i==3?Ce:D; }
SAL void listo(void){ for(int c=0;c<4;c++) suma[c]=0; for(int i=0;i<1024;i++) for(int c=0;c<4;c++) suma[(i+1)*4+c]=suma[i*4+c]+(lut[i*4+c]+lut[(i+1)*4+c])*.5f/1024; }

// ---- movimiento: RIFE da, a mitad de camino entre dos fotogramas, dónde está cada punto en el de antes (0,1) y en el de después (2,3). Aquí va en 1/64 de píxel ----
R f4 leeF(const int16_t*f,float u,float v){ u=lim(u,0,fw-1.001f); v=lim(v,0,fh-1.001f); int i=(int)u,j=(int)v; float a=u-i,b=v-j; const int16_t*p=f+(j*fw+i)*4,*q=p+fw*4; f4 A=__builtin_convertvector(*(const s4*)p,f4),B=__builtin_convertvector(*(const s4*)(p+4),f4),C=__builtin_convertvector(*(const s4*)q,f4),E=__builtin_convertvector(*(const s4*)(q+4),f4); return ((A+(B-A)*a)*(1-b)+(C+(E-C)*a)*b)*(1/64.f); }
// de la posición en el instante u del par (0 = fotograma de antes, 1 = de después) a la posición en los dos
static void paso(int par_,float u,const float*x,const float*y,float*ax,float*ay,float*bx,float*by){ int z=tb[FLUJO*32+par_]; if(z<0){ /* sin movimiento conocido: se queda donde estaba */ for(int i=0;i<FN;i++){ float px=x[i],py=y[i]; if(ax){ ax[i]=px; ay[i]=py; } if(bx){ bx[i]=px; by[i]=py; } } return; } const int16_t*f=Fl[z]; float k=u-.5f; for(int i=0;i<FN;i++){ float px=x[i],py=y[i],mx=px,my=py; f4 o; for(int c=0;c<3;c++){ o=leeF(f,mx,my); mx=px-k*(o[2]-o[0]); my=py-k*(o[3]-o[1]); } o=leeF(f,mx,my); if(ax){ ax[i]=mx+o[0]; ay[i]=my+o[1]; } if(bx){ bx[i]=mx+o[2]; by[i]=my+o[3]; } } }
static int v0,v1;   // la ventana que se puede usar (no se cruza un cambio de plano)
// dónde estaba en cada fotograma a..b lo que se ve en el instante t. Los relativos se guardan en Px[k-a]
static void cadena(float t,int a,int b){ int i=li((int)floorf(t),v0,v1>v0?v1-1:v0); float u=t-i; if(v1<=v0){ for(int k=a;k<=b;k++) for(int q=0;q<FN;q++){ Px[k-a][q]=L1[q]; Py[k-a][q]=L2[q]; } return; }
  paso(i,u,L1,L2,Px[i-a],Py[i-a],Px[i+1-a],Py[i+1-a]); for(int j=i+1;j<b;j++) paso(j,0,Px[j-a],Py[j-a],0,0,Px[j+1-a],Py[j+1-a]); for(int j=i;j>a;j--) paso(j-1,1,Px[j-a],Py[j-a],Px[j-1-a],Py[j-1-a],0,0); }
static void retrato(const uint8_t*g,const float*x,const float*y,float*o,float k,int suma_){ for(int i=0;i<FN;i++){ float u=lim(x[i],0,fw-1.001f),v=lim(y[i],0,fh-1.001f); int a=(int)u,b=(int)v; u-=a; v-=b; const uint8_t*p=g+(b*fw+a)*3,*q=p+fw*3; for(int c=0;c<3;c++){ float r=((p[c]*(1-u)+p[c+3]*u)*(1-v)+(q[c]*(1-u)+q[c+3]*u)*v)*k; o[i*3+c]=suma_?o[i*3+c]+r:r; } } }
// una fila de posiciones y pesos a tamaño de salida
R void filaP(const float*m,int y,int w,int h,float*o,float k,float s){ float v=lim((y+.5f)*fh/h-.5f,0,fh-1.001f); int j=(int)v; float f=v-j; const float*p=m+j*fw; float*l=lin; for(int x=0;x<fw;x++) l[x]=(p[x]+(p[x+fw]-p[x])*f)*k+s; for(int x=0;x<w;x++){ int i=Xi[x]; o[x]=l[i]+(l[i+1]-l[i])*Xf[x]; } }
#define KD (1/50000.f)
R float leeD(const uint16_t*g,int w,int h,float u,float v){ u=lim(u,0,w-1.001f); v=lim(v,0,h-1.001f); int a=(int)u,b=(int)v; u-=a; v-=b; const uint16_t*p=g+b*w+a; return ((p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v)*KD-.1f; }
// la media de las profundidades (que: BASE o FUNDIDA) a lo largo del movimiento. Por un lado la altura de cada zona, con pesos muy suaves; por otro su forma y su borde, solo donde la imagen coincide.
// L1, L2: de qué punto del fotograma sale cada punto de la salida (ya sin el pulso de la cámara)
static void lleva(int que,float t,float sig,int alc,float cen,float*o,int w,int h){ int ks[NS],n=0,i=li((int)floorf(t),v0,v1),a=i,b=i+1>v1?v1:i+1; for(int k=v0;k<=v1&&n<NS;k++) if(tb[que*32+k]>=0&&fabsf(k-t)<=alc+.5f){ ks[n++]=k; if(k<a) a=k; if(k>b) b=k; } cadena(t,a,b); int M=w*h;
  if(tb[IMAGEN*32+i]>=0){ int j=i+1>v1?i:i+1; float u=t-i; retrato(Im[tb[IMAGEN*32+i]],Px[i-a],Py[i-a],I0,1-u,0); retrato(Im[tb[IMAGEN*32+j]],Px[j-a],Py[j-a],I0,u,1); }
  float *Qs=L3; for(int x=0;x<FN;x++) Qs[x]=0; float ex=(w>h?w:h)/448.f; // tamaño de salida respecto al mapa de movimiento de las pruebas
  for(int z=0;z<n;z++){ int k=ks[z]; float*x=Px[k-a],*y=Py[k-a],*e=Pe[z],g=expf(-.5f*(k-t)*(k-t)/(sig*sig)); /* donde nada coincide (algo que gira muy deprisa) mandan los dos fotogramas más cercanos; repartirlo entre diez lo dejaría borroso */ float su=.003f*expf(-(k-t)*(k-t)*1.6f)+1e-9f; retrato(Im[tb[IMAGEN*32+k]],x,y,A5,1,0); for(int q=0;q<FN;q++){ e[q]=(fabsf(A5[q*3]-I0[q*3])+fabsf(A5[q*3+1]-I0[q*3+1])+fabsf(A5[q*3+2]-I0[q*3+2]))/3; float dx=x[q]-L1[q],dy=y[q]-L2[q]; A4[q]=(dx*dx+dy*dy)/(esc*esc); } gauss(e,e,fw,fh,3*esc); gauss(A4,A4,fw,fh,5*esc);
    const uint8_t*va=que==FUNDIDA&&tb[VALIDA*32+k]>=0?Va[tb[VALIDA*32+k]]:0; for(int q=0;q<FN;q++){ float r=g*expf(-A4[q]/128)*expf(-e[q]*e[q]/49)+su; if(va){ float u=lim(x[q],0,fw-1.001f),v=lim(y[q],0,fh-1.001f); int c=(int)u,d=(int)v; u-=c; v-=d; const uint8_t*p=va+d*fw+c; float m=((p[0]*(1-u)+p[1]*u)*(1-v)+(p[fw]*(1-u)+p[fw+1]*u)*v)/255; r*=m*m+1e-4f; } e[q]=r; Qs[q]+=r; } }
  // primero, solo con los más cercanos: c. Después cada uno suma lo que se aparta de c
  float*C=A1,*S=A2,sx=(float)w/fw,sy=(float)h/fh,*u=fu,*v=fu+w+8,*r=fu+2*w+16,*s=fu+3*w+24; for(int x=0;x<M;x++) C[x]=S[x]=0;
  for(int z=0;z<n;z++){ int k=ks[z]; float g=expf(-.5f*(k-t)*(k-t)/(cen*cen)); if(g<2e-3f&&n>1&&fabsf(k-t)>1) continue; g+=1e-7f; const uint16_t*f=(que==BASE?Ba:Fu)[tb[que*32+k]]; ejes(fw,w); for(int y=0;y<h;y++){ filaP(Px[k-a],y,w,h,u,sx,.5f*sx-.5f); filaP(Py[k-a],y,w,h,v,sy,.5f*sy-.5f); filaP(Pe[z],y,w,h,r,g,1e-14f); float*c=C+y*w,*d=S+y*w; for(int x=0;x<w;x++){ c[x]+=leeD(f,w,h,u[x],v[x])*r[x]; d[x]+=r[x]; } } }
  for(int x=0;x<M;x++){ C[x]/=S[x]; o[x]=C[x]; }
  // los pesos suaves se hacen en pequeño: son mapas de más de 14 píxeles de desenfoque
  float *Sq=A4; gauss(Qs,Sq,fw,fh,14*fw/(float)w*ex*448/1280);
  for(int z=0;z<n;z++){ int k=ks[z]; const uint16_t*f=(que==BASE?Ba:Fu)[tb[que*32+k]]; float*Z=A3,*Ps=A5; gauss(Pe[z],Ps,fw,fh,14*fw/(float)w*ex*448/1280); ejes(fw,w); for(int y=0;y<h;y++){ filaP(Px[k-a],y,w,h,u,sx,.5f*sx-.5f); filaP(Py[k-a],y,w,h,v,sy,.5f*sy-.5f); const float*c=C+y*w; float*d=Z+y*w; for(int x=0;x<w;x++) d[x]=.12f*th((leeD(f,w,h,u[x],v[x])-c[x])*(1/.12f)); }
    float*l=S; gauss(Z,l,w,h,20*ex*448/1280); ejes(fw,w); for(int y=0;y<h;y++){ filaP(Pe[z],y,w,h,u,1,0); filaP(Qs,y,w,h,v,1,1e-20f); filaP(Ps,y,w,h,r,1,0); filaP(Sq,y,w,h,s,1,1e-20f); float*d=o+y*w; const float*p=Z+y*w,*q=l+y*w; for(int x=0;x<w;x++) d[x]+=u[x]/v[x]*(p[x]-q[x])+r[x]/s[x]*q[x]; } } }
static void rejilla(int quieta){ if(!quieta){ for(int y=0,i=0;y<fh;y++) for(int x=0;x<fw;x++,i++){ L1[i]=x; L2[i]=y; } return; } float cx=fw*.5f,cy=fh*.5f; for(int y=0,i=0;y<fh;y++) for(int x=0;x<fw;x++,i++){ float a=x-cx,b=y-cy; L1[i]=qt[2]*a-qt[3]*b+cx+qt[0]; L2[i]=qt[3]*a+qt[2]*b+cy+qt[1]; } }

// ---- una clave: la escena manda en lo grande; cada mirada de cerca, en su forma y sus bordes ----
R float borde(int i,int n,float m,int libre0,int libre1){ float a=libre0?1:lim((i+.5f)/(n*m),0,1),b=libre1?1:lim((n-i-.5f)/(n*m),0,1); a=a<b?a:b; return a*a*(3-2*a); }
// k: qué fotograma (relativo). miradas(): por cada una, nivel (0 ancha, 1 cercana), x, y, ancho, alto en la imagen, medidas del mapa y dónde empieza en lamiradas(). va, vb: la ventana
SAL void funde(int k,int n,int va,int vb){ v0=va; v1=vb; rejilla(0); lleva(BASE,k,1.6f,3,.5f,Ce,dw,dh); cubo(&Q1,Ce,dw,dh,W,H); for(int y=0;y<H;y++) lcubo(&Q1,y,D+y*W); for(int i=0;i<FN;i++) Sv[i]=0; float *Nu=fi,*De=Vo; static const float SG[2]={44,26},MG[2]={.25f,.3f};
  for(int nv=0;nv<2;nv++){ int hay=0; for(int i=0;i<N;i++){ Nu[i]=1e-3f*D[i]; De[i]=1e-3f; }
    for(int q=0;q<n;q++){ int32_t*m=md+q*8; if(m[0]!=nv) continue; hay=1; int x0=m[1],y0=m[2],w=m[3],h=m[4],M=w*h; float*d=A1,*c=A2,*r=A3,*l=A4; cubo(&Q1,Mi+m[7],m[5],m[6],w,h); for(int y=0;y<h;y++) lcubo(&Q1,y,d+y*w);
      // la escala de esta mirada se busca contra la escena, sin hacer caso de lo que no encaje
      float pa=1,pc=0,me=1e9f; for(int it=0;it<10;it++){ double s=0,sx=0,sy=0,sxx=0,sxy=0; for(int y=0;y<h;y+=6){ float vy=borde(y,h,MG[nv],y0<=0,y0+h>=H); for(int x=0;x<w;x+=6){ float v=vy*borde(x,w,MG[nv],x0<=0,x0+w>=W),a=d[y*w+x],b=D[(y0+y)*W+x0+x]; if(it){ float e=fabsf(pa*a+pc-b)/me; e*=e; v/=1+e*e; } s+=v; sx+=v*a; sy+=v*b; sxx+=(double)v*a*a; sxy+=(double)v*a*b; } } double mx=sx/s,my=sy/s; pa=(float)((sxy/s-mx*my)/(sxx/s-mx*mx+1e-9)); pc=(float)(my-pa*mx); double se=0,sw=0; for(int y=0;y<h;y+=6){ float vy=borde(y,h,MG[nv],y0<=0,y0+h>=H); for(int x=0;x<w;x+=6){ float v=vy*borde(x,w,MG[nv],x0<=0,x0+w>=W); se+=v*fabsf(pa*d[y*w+x]+pc-D[(y0+y)*W+x0+x]); sw+=v; } } me=(float)(se/sw)*1.5f+1e-6f; }
      if(!(pa>0)) continue; for(int y=0;y<h;y++) for(int x=0,i=y*w;x<w;x++,i++){ d[i]=pa*d[i]+pc; r[i]=d[i]-D[(y0+y)*W+x0+x]; c[i]=fabsf(r[i]); }
      // donde la mirada y la escena no ven lo mismo, manda la escena
      gauss(c,c,w,h,2); for(int i=0;i<M;i++) c[i]=1-lim((c[i]-.05f)/.09f,0,1); extremo(c,c,w,h,3,0); gauss(c,c,w,h,3); for(int i=0;i<M;i++) r[i]*=c[i]; gauss(r,r,w,h,SG[nv]); gauss(c,l,w,h,SG[nv]);
      for(int y=0;y<h;y++){ float vy=borde(y,h,MG[nv],y0<=0,y0+h>=H); float*a=Nu+(y0+y)*W+x0,*b=De+(y0+y)*W+x0; for(int x=0,i=y*w;x<w;x++,i++){ float v=vy*borde(x,w,MG[nv],x0<=0,x0+w>=W)*c[i]; a[x]+=v*(d[i]-r[i]/(l[i]+.03f)); b[x]+=v; } } }
    if(!hay) continue; for(int i=0;i<N;i++) A1[i]=lim((De[i]-1e-3f)*1.02f,0,1); gauss(A1,A1,W,H,12); for(int i=0;i<N;i++) D[i]+=(Nu[i]/De[i]-D[i])*A1[i]; if(!nv) for(int y=0;y<fh;y++) for(int x=0;x<fw;x++) Sv[y*fw+x]=(uint8_t)(A1[(y*H/fh)*W+x*W/fw]*255+.5f); }
  for(int i=0;i<N;i++) Sd[i]=(uint16_t)lim((D[i]+.1f)*50000+.5f,0,65535); }

// ---- un instante: la fase de la ola y el volumen ----
SAL float par[16]; SAL float *losmandos(void){ return par; }   // 0 onda, 1 volumen, 2 tope, 3 suelo del volumen, 4 hueco, 5 cara, 6 lado, 7 halo, 8 sombra, 9 filo
SAL void fase(void){ const float EP=.0022f; float *q=A1,*c=Ce; for(int i=0;i<N;i++){ float v=lim(D[i],0,1)*511.99f; int j=(int)v; q[i]=curva[j]+(curva[j+1]-curva[j])*(v-j); } gauss1(q,fi,W,H,1.1f); gauss(D,A2,W,H,24); gauss1(D,A3,W,H,1); for(int i=0;i<N;i++){ float v=A3[i]+.02f; v=lim(((v<A2[i]?v:A2[i])-.17f)/.16f,0,1); c[i]=v*v*(3-2*v); Vo[i]=0; }
  static const int RA[2]={48,16}; static const float KA[2]={1,.8f}; for(int z=0;z<2;z++){ int r=RA[z],k=z?2:4; guia(D,A1,W,H,r,EP,k); guia(A1,A2,W,H,r/2,EP,k); for(int i=0;i<N;i++) A1[i]=D[i]-A2[i]; gauss1(A1,A1,W,H,1.1f); for(int i=0;i<N;i++){ float m=fabsf(A1[i]); m=m<.03f?m:.03f; A2[i]=m*m; } gauss(A2,A2,W,H,r*.9f); float s=par[3]*par[3],g=KA[z]*par[1]*2.2f; if(!z) for(int i=0;i<N;i++) A5[i]=1/sqrtf(A2[i]+s); for(int i=0;i<N;i++) Vo[i]+=g*th(A1[i]/(sqrtf(A2[i]+s)*2.2f)); }
  // cuánto se va de lado cada punto; en los saltos entre una persona y otra no cuenta
  gauss1(D,A1,W,H,1.5f); for(int y=0;y<H;y++){ const float*a=A1+li(y-1,0,H-1)*W,*b=A1+y*W,*e=A1+li(y+1,0,H-1)*W; float*o=A2+y*W; for(int x=0;x<W;x++){ int l=x?x-1:0,m=x<W-1?x+1:x; float gx=(a[m]+2*b[m]+e[m]-a[l]-2*b[l]-e[l])*.125f,gy=(e[l]+2*e[x]+e[m]-a[l]-2*a[x]-a[m])*.125f; o[x]=sqrtf(gx*gx+gy*gy); } } extremo(A2,A3,W,H,4,1); gauss(A3,A3,W,H,4);
  float to=par[2],on=par[0]; for(int i=0;i<N;i++){ float g=A2[i]<.01f?A2[i]:.01f,m=par[5]*g*A5[i]; A4[i]=(1-1/sqrtf(1+m*m))*(1-lim((A3[i]-.007f)/.008f,0,1))*c[i]; fi[i]=fi[i]*on+to*th(Vo[i]/to)*c[i]; Vo[i]*=c[i]; } gauss1(A4,Pl,W,H,1); }
// t: instante, en fotogramas relativos; va, vb: hasta dónde llega el plano. quieto(): desplazamiento, coseno y seno (con la escala) que quitan el pulso de la cámara
SAL void campo(float t,int va,int vb){ v0=va; v1=vb; rejilla(1); lleva(FUNDIDA,t,2.4f,5,.8f,D,W,H); fase(); }

// la profundidad de este instante en pequeño (w×h, 0-255): la usan los demás efectos cuando el vídeo es su fuente
SAL uint8_t *chico(int w,int h){ uint8_t*o=Sa; for(int y=0;y<h;y++) for(int x=0;x<w;x++){ int x0=x*W/w,x1=(x+1)*W/w,y0=y*H/h,y1=(y+1)*H/h; float s=0; for(int j=y0;j<y1;j++) for(int i=x0;i<x1;i++) s+=D[j*W+i]; o[y*w+x]=(uint8_t)(lim(s/((x1-x0)*(y1-y0)),0,1)*255+.5f); } return o; }

// ---- la imagen ----
R f4 hasta(float f){ float n=floorf(f); f=(f-n)*1024; int i=(int)f; i=i>1023?1023:i; f4 a=*(f4*)(suma+i*4),b=*(f4*)(suma+i*4+4),t=*(f4*)(suma+1024*4); return a+(b-a)*(f-i)+t*n; }
R float maxi(f4 v){ float m=v[0]>v[1]?v[0]:v[1]; return m>v[2]?m:v[2]; }
R f4 pixel(float T,float f,float h,float vo,float pl){ float a=T-f; a-=floorf(a)-1; f4 l=(hasta(a+h)-hasta(a-h))*(.5f/h); float g=(1-par[6]*pl)*(1+par[4]*lim(th(vo*(1/.12f)),-1,.25f)); g=(lim(g,.12f,1.149f)-.12f)*(256/1.03f); int i=(int)g; return l*(gam[i]+(gam[i+1]-gam[i])*(g-i)); }
SAL void luz(float T){ int k=OW/(W/4),qw=W/4,qh=H/4; float fil=par[9]*.5f*(OW>W?1.176f:1); // un cuarto de tamaño, para el halo
  for(int y=0;y<qh;y++) for(int x=0;x<qw;x++){ f4 s={0,0,0,0}; for(int j=0;j<2;j++) for(int i=0;i<2;i++){ int a=(y*4+j*2)*W+x*4+i*2,b=a+1,c=a+W; float gx=fi[b]-fi[a],gy=fi[c]-fi[a]; s+=pixel(T,fi[a],sqrtf(gx*gx+gy*gy)*fil+.006f,Vo[a],Pl[a]); } Lq[y*qw+x]=s*.25f; } (void)k;
  for(int c=0;c<3;c++){ float*p=A1,*q=A2,*r=A3; for(int i=0;i<qw*qh;i++) p[i]=Lq[i][c]; gauss(p,q,qw,qh,5); gauss(p,r,qw,qh,18); for(int i=0;i<qw*qh;i++) fq[i][c]=.6f*q[i]+.4f*r[i]; }
  float *f0=fu,*f1=fu+OW+8,*f2=fu+2*(OW+8),*vo=fu+3*(OW+8),*pl=fu+4*(OW+8); cubo(&Q1,fi,W,H,OW,OH); lcubo(&Q1,0,f1); lcubo(&Q1,1,f2); for(int x=0;x<OW;x++) f0[x]=f1[x]; float ha=par[7],so=par[8];
  for(int y=0;y<OH;y++){ ejes(W,OW); float v=lim((y+.5f)*H/OH-.5f,0,H-1.001f); int j=(int)v; v-=j; const float*V0=Vo+j*W,*P0=Pl+j*W; for(int x=0;x<OW;x++){ int i=Xi[x]; float a=Xf[x]; vo[x]=(V0[i]*(1-a)+V0[i+1]*a)*(1-v)+(V0[i+W]*(1-a)+V0[i+W+1]*a)*v; pl[x]=(P0[i]*(1-a)+P0[i+1]*a)*(1-v)+(P0[i+W]*(1-a)+P0[i+W+1]*a)*v; }
    float qv=lim((y+.5f)*qh/OH-.5f,0,qh-1.001f); int qj=(int)qv; qv-=qj; const f4*h0=fq+qj*qw; const float*c0=Ce+(int)((y+.5f)*H/OH)*W; uint8_t*o=Sa+(unsigned long)y*OW*4; float kx=(float)qw/OW,cx=(float)W/OW;
    for(int x=0;x<OW;x++){ int l=x?x-1:0,m=x<OW-1?x+1:x; float gx=(f0[m]+2*f1[m]+f2[m]-f0[l]-2*f1[l]-f2[l])*.125f,gy=(f2[l]+2*f2[x]+f2[m]-f0[l]-2*f0[x]-f0[m])*.125f; f4 L=pixel(T,f1[x],sqrtf(gx*gx+gy*gy)*fil+.006f,vo[x],pl[x]); float mm=maxi(L),qx=lim((x+.5f)*kx-.5f,0,qw-1.001f); int i=(int)qx; qx-=i; const f4*p=h0+i; f4 b=(p[0]*(1-qx)+p[1]*qx)*(1-qv)+(p[qw]*(1-qx)+p[qw+1]*qx)*qv;
      // la sombra nunca es negra: un violeta que respira al revés que la luz
      float a=T-f1[x]; a=(a-floorf(a))*256; int ia=(int)a; float som=res[ia]+(res[ia+1]-res[ia])*(a-ia),z=1-mm; z=z>0?z*z:0; som=som*(.25f+.75f*c0[(int)((x+.5f)*cx)])*so*z; L+=b*(ha*(1-.6f*mm))+(f4){.075f,.018f,.17f,0}*som;
      uint32_t s=((uint32_t)(y*OW+x))*2654435761u; s^=s>>15; s*=2246822519u; s^=s>>13; float ru=((s&1023)+(s>>10&1023))*(1.3f/1023)-1.3f; for(int c=0;c<3;c++){ float w=L[c]; if(w>.8f) w=.8f+.2f*th((w-.8f)*5); o[x*4+c]=(uint8_t)lim(w*255+ru+.5f,0,255); } o[x*4+3]=255; }
    float*t=f0; f0=f1; f1=f2; f2=t; if(y+2<OH) lcubo(&Q1,y+2,f2); else for(int x=0;x<OW;x++) f2[x]=f1[x]; } }
