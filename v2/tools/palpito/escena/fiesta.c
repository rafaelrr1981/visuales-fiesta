// Gente bailando muy juntos, con profundidad exacta. ./fiesta W H fotogramas salida modo(0 normal, 1 a oscuras con flash) [desde paso]
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef struct{float x,y,z;}V; static inline V v(float x,float y,float z){V r={x,y,z};return r;} static inline V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V su(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static inline V mu(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static inline float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float ln(V a){return sqrtf(dt(a,a));} static inline V nz(V a){return mu(a,1/(ln(a)+1e-9f));} static inline V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float a,float l,float h){return a<l?l:a>h?h:a;} static inline float mx(float a,float b){return a>b?a:b;} static inline float mn(float a,float b){return a<b?a:b;}
static inline float smin(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;}
static inline float cono(V p,V a,V b,float r1,float r2){V ba=su(b,a);float l2=dt(ba,ba),h=cl(dt(su(p,a),ba)/l2,0,1);return ln(su(su(p,a),mu(ba,h)))-(r1+(r2-r1)*h);}
static inline float elip(V p,V c,V r){V q=su(p,c);float k0=ln(v(q.x/r.x,q.y/r.y,q.z/r.z)),k1=ln(v(q.x/(r.x*r.x),q.y/(r.y*r.y),q.z/(r.z*r.z)));return k0*(k0-1)/(k1+1e-6f);}
typedef struct{int n,t,nk;float*p,*m;int*i;}Malla; Malla C[8];
typedef struct{V codo,mun,dir,pal;float abre;int on;}Brazo;   // dir: hacia dónde apunta la mano; pal: hacia dónde mira la palma
typedef struct{int c;V o;float yaw,ty,pit,rol;Brazo b[2];float ropa[3],piel[3],raya;float amp,fas;int man;}Pers; Pers P[24];int np=0;
#define TAU 6.2831853f
static void ejes(float ya,float pi,float ro,V*X,V*Y,V*Z){float a=cosf(ya),b=sinf(ya),c=cosf(pi),d=sinf(pi),e=cosf(ro),f=sinf(ro);*X=v(a*e+b*d*f,c*f,-b*e+a*d*f);*Y=v(-a*f+b*d*e,c*e,b*f+a*d*e);*Z=v(b*c,-d,a*c);}
// cuerpo en ejes del tronco, origen en la base del cuello
static float mano(V p,V w,V D,V N,float ab){V S=nz(cr(D,N));V c=ad(w,mu(D,.30f)),q=su(p,c);float a=dt(q,D),b=dt(q,S),n=dt(q,N);float d=elip(v(a,b,n),v(0,0,0),v(.30f,.22f,.10f));
  for(int k=0;k<4;k++){float s=(k-1.5f)*.105f,L=.44f-.05f*fabsf(k-1.3f);V a0=ad(c,ad(mu(D,.22f),mu(S,s))),d1=nz(ad(D,ad(mu(S,s*ab*1.3f),mu(N,.18f)))),a1=ad(a0,mu(d1,L*.52f)),d2=nz(ad(d1,mu(N,.42f-.3f*ab))),a2=ad(a1,mu(d2,L*.5f));d=smin(d,smin(cono(p,a0,a1,.062f,.055f),cono(p,a1,a2,.055f,.043f),.03f),.05f);}
  V t0=ad(c,ad(mu(D,-.12f),mu(S,-.16f))),t1=ad(t0,mu(nz(ad(D,mu(S,-.9f))),.30f)),t2=ad(t1,mu(nz(ad(D,mu(S,-.25f))),.20f));return smin(d,smin(cono(p,t0,t1,.085f,.065f),cono(p,t1,t2,.062f,.05f),.03f),.07f);}
static float cuerpo(V p,const Pers*q,int*mat){V h=p; float d=cono(p,v(-.92f,-1.62f,-.74f),v(.92f,-1.62f,-.74f),.34f,.34f);d=smin(d,elip(p,v(0,-2.5f,-.70f),v(1.12f,1.35f,.66f)),.35f);d=smin(d,elip(p,v(0,-4.3f,-.72f),v(.98f,1.5f,.62f)),.5f);d=smin(d,cono(p,v(0,-5.2f,-.74f),v(0,-10.f,-.74f),.86f,.8f),.6f);d=smin(d,cono(p,v(0,-.95f,-.80f),v(0,-1.7f,-.78f),.36f,.62f),.35f);
  if(q->man){d=smin(d,elip(p,v(.42f,-2.45f,-.22f),v(.42f,.46f,.36f)),.25f);d=smin(d,elip(p,v(-.42f,-2.45f,-.22f),v(.42f,.46f,.36f)),.25f);}
  float pl=.018f*sinf(p.y*7+p.x*4+2.2f*sinf(p.x*3.1f+q->fas))+.014f*sinf(p.x*9-p.y*5+1.7f*sinf(p.y*2.3f+q->fas*2));d+=pl; *mat=0;
  for(int k=0;k<2;k++)if(q->b[k].on){const Brazo*b=&q->b[k];V s=v(k?1.02f:-1.02f,-1.64f,-.74f);float m=cono(p,s,b->codo,.32f,.25f)+pl*.8f;if(m<d)*mat=0;d=smin(d,m,.16f);float f=cono(p,b->codo,b->mun,.255f,.165f);if(f<d)*mat=1;d=smin(d,f,.09f);float g=ln(su(p,b->mun))<1.4f?mano(p,b->mun,b->dir,b->pal,b->abre):9;if(g<d)*mat=1;d=smin(d,g,.08f);}
  return d;}
static uint32_t R=1;static float rn(void){R^=R<<13;R^=R>>17;R^=R<<5;return (R>>8)/16777216.f;}
static Pers*pon(int c,float x,float y,float z,float ya,float ty,float r,float g,float b){Pers*p=&P[np];memset(p,0,sizeof*p);p->c=c;p->o=v(x,y,z);p->yaw=ya;p->ty=ty;p->ropa[0]=r;p->ropa[1]=g;p->ropa[2]=b;float k=.45f+.5f*fmodf(np*.618f,1);p->piel[0]=k;p->piel[1]=k*.72f;p->piel[2]=k*.58f;p->fas=np*1.7f;p->amp=1;np++;return p;}
static void br(Pers*p,int k,V codo,V mun,V dir,V pal,float ab){Brazo b={codo,mun,nz(dir),nz(pal),ab,1};p->b[k]=b;}
int main(int n,char**a){int W=atoi(a[1]),H=atoi(a[2]),F=atoi(a[3]);const char*sal=a[4];int fl=n>5?atoi(a[5]):0,d0=n>6?atoi(a[6]):0,ps=n>7?atoi(a[7]):1;
  for(int k=0;k<8;k++){char f[64];sprintf(f,"/tmp/fi/c%d.bin",k);FILE*h=fopen(f,"rb");int q[3];fread(q,4,3,h);Malla m={q[0],q[1],q[2]};m.p=malloc(q[0]*12);m.m=malloc(q[0]*4);m.i=malloc(q[1]*12);fread(m.p,12,q[0],h);fread(m.m,4,q[0],h);fread(m.i,12,q[1],h);fclose(h);C[k]=m;}
  const float PI=3.14159f; Pers*p;
  // la pareja: frente con frente
  p=pon(1,-.36f,.12f,.05f,1.36f,1.12f,.09f,.09f,.10f);p->amp=.6f;p->fas=0;br(p,0,v(-1.0f,-2.55f,.75f),v(.25f,-2.05f,1.75f),v(.9f,.35f,-.35f),v(-.3f,-.1f,-1),.3f);br(p,1,v(1.25f,-2.45f,.30f),v(1.0f,-1.75f,1.35f),v(-.2f,.55f,.75f),v(-.5f,0,-1),.4f);
  p=pon(2,.27f,-.05f,-.05f,-1.40f,-1.16f,.75f,.72f,.70f);p->amp=.6f;p->fas=.35f;p->man=1;br(p,0,v(-1.45f,-1.75f,.55f),v(-1.0f,-1.05f,1.65f),v(.45f,.45f,.35f),v(.5f,0,-1),.5f);br(p,1,v(1.15f,-2.75f,.45f),v(.55f,-2.35f,1.55f),v(-.8f,.3f,.35f),v(0,0,-1),.3f);
  // delante, de espaldas
  p=pon(5,-2.25f,-1.95f,3.3f,PI-.35f,PI-.2f,.55f,.12f,.10f);p->amp=1.1f;br(p,1,v(1.55f,-1.0f,.1f),v(1.35f,.55f,.25f),v(-.1f,1,.1f),v(0,0,1),.8f);
  p=pon(3,2.2f,-2.05f,2.9f,PI+.45f,PI+.3f,.10f,.16f,.35f);p->amp=1.0f;
  p=pon(0,.25f,-3.0f,4.2f,PI+.1f,PI,.2f,.2f,.2f);p->amp=.9f;p->man=1;
  // detrás, en filas
  p=pon(4,-2.75f,.45f,-2.7f,.85f,.5f,.85f,.80f,.30f);p->man=1;br(p,1,v(1.6f,-.7f,.1f),v(1.25f,.95f,.35f),v(.1f,1,0),v(0,0,1),.9f);
  p=pon(3,2.75f,.55f,-2.5f,-.75f,-.5f,.12f,.30f,.16f);br(p,0,v(-1.75f,-.9f,.2f),v(-1.5f,.75f,.3f),v(-.1f,1,.1f),v(0,0,1),.7f);
  p=pon(6,-.25f,1.35f,-4.4f,.25f,.2f,.5f,.5f,.55f);
  p=pon(1,-4.6f,1.55f,-5.6f,.6f,.4f,.2f,.1f,.3f);br(p,0,v(-1.7f,-.6f,.1f),v(-1.3f,1.1f,.2f),v(.1f,1,0),v(0,0,1),.9f);
  p=pon(7,1.75f,1.95f,-6.2f,-.35f,-.2f,.8f,.3f,.2f);p->man=1;br(p,0,v(-1.5f,-.5f,.1f),v(-1.0f,1.2f,.2f),v(.2f,1,0),v(0,0,1),.8f);br(p,1,v(1.5f,-.5f,.1f),v(1.2f,1.25f,.2f),v(-.1f,1,0),v(0,0,1),.8f);
  p=pon(5,4.8f,1.7f,-5.9f,-.9f,-.6f,.3f,.3f,.3f);p->man=1;
  p=pon(3,-2.4f,2.75f,-8.6f,.3f,.2f,.6f,.6f,.2f);br(p,1,v(1.6f,-.6f,.1f),v(1.35f,1.1f,.2f),v(0,1,0),v(0,0,1),.8f);
  p=pon(0,4.1f,2.9f,-9.2f,-.5f,-.3f,.2f,.5f,.5f);p->man=1; p=pon(1,.4f,3.3f,-10.4f,.1f,0,.4f,.2f,.2f); p=pon(6,-5.6f,3.0f,-9.8f,.7f,.5f,.3f,.3f,.6f); p=pon(4,7.0f,3.2f,-10.8f,-.8f,-.5f,.6f,.2f,.5f);p->man=1;
  float*Z=malloc(W*H*4),*zb=malloc(W*H*4);uint8_t*im=malloc(W*H*3);int*id=malloc(W*H*4);float*nn=malloc(W*H*12);uint8_t*mt=malloc(W*H);
  const float CZ=10.2f,FO=2.75f,CY=-.55f; // cámara en (0,CY,CZ) mirando a -z; FO: focal en mitades de alto
  float S=mn(W,H)*.5f*FO; 
  for(int f=d0;f<F;f+=ps){float th=TAU*f/F;for(int i=0;i<W*H;i++){zb[i]=1e9;id[i]=-1;mt[i]=0;}
    for(int q=0;q<np;q++){Pers*p=&P[q];float A=p->amp,fa=p->fas;V o=ad(p->o,v(.22f*A*sinf(th+fa),.13f*A*sinf(2*th+fa*2),.14f*A*cosf(th+fa*1.3f)));if(q<2)o=ad(p->o,v(.26f*sinf(th),.10f*sinf(2*th+.4f),.16f*cosf(th)));
      float ro=(q<2?.05f:.075f*A)*sinf(th+fa+.5f),ya=p->yaw+(q<2?.05f:.12f*A)*sinf(th+fa*1.7f),pi=(q<2?.06f:.05f)+.05f*A*sinf(2*th+fa);V hx,hy,hz,bx,by,bz;ejes(ya,pi,ro,&hx,&hy,&hz);ejes(p->ty+.07f*A*sinf(th+fa),.03f,ro*.6f,&bx,&by,&bz);
      V piv=v(0,-.55f,-.80f); // cuello
      V cu=ad(o,ad(mu(bx,piv.x),ad(mu(by,piv.y),mu(bz,piv.z)))); // el cuello queda en su sitio al girar la cabeza
      // cabeza: triángulos
      Malla*m=&C[p->c];static float*sx=0,*sy,*sz;if(!sx){sx=malloc(4*300000);sy=malloc(4*300000);sz=malloc(4*300000);} for(int i=0;i<m->n;i++){V l=su(v(m->p[i*3],m->p[i*3+1],m->p[i*3+2]),piv);V w=ad(cu,ad(mu(hx,l.x),ad(mu(hy,l.y),mu(hz,l.z))));float z=CZ-w.z;sz[i]=z;sx[i]=W*.5f+w.x/z*S;sy[i]=H*.5f-(w.y-CY)/z*S;}
      for(int t=0;t<m->t;t++){int i0=m->i[t*3],i1=m->i[t*3+1],i2=m->i[t*3+2];if(i0<m->nk&&m->p[i0*3+1]<-1.25f)continue;float x0=sx[i0],y0=sy[i0],x1=sx[i1],y1=sy[i1],x2=sx[i2],y2=sy[i2];float ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabsf(ar)<1e-6f||sz[i0]<.5f)continue;int a0=(int)cl(floorf(mn(x0,mn(x1,x2))),0,W-1),a1=(int)cl(ceilf(mx(x0,mx(x1,x2))),0,W-1),b0=(int)cl(floorf(mn(y0,mn(y1,y2))),0,H-1),b1=(int)cl(ceilf(mx(y0,mx(y1,y2))),0,H-1);
        for(int y=b0;y<=b1;y++)for(int x=a0;x<=a1;x++){float X=x+.5f,Y=y+.5f,u=((x1-X)*(y2-Y)-(x2-X)*(y1-Y))/ar,w=((x2-X)*(y0-Y)-(x0-X)*(y2-Y))/ar,q3=1-u-w;if(u<-.02f||w<-.02f||q3<-.02f)continue;float z=u*sz[i0]+w*sz[i1]+q3*sz[i2];int k=y*W+x;if(z<zb[k]){zb[k]=z;id[k]=q;mt[k]=m->m[i0]>.6f&&m->m[i0]<.9f?2:m->m[i0]>.9f?1:3;}}}
      // cuerpo: se camina por el rayo dentro de su esfera
      V ce=ad(o,mu(by,-4.2f));float RR=6.4f,zc=CZ-ce.z;int X0=(int)cl(W*.5f+(ce.x-RR)/mx(1,zc-RR*.3f)*S,0,W-1),X1=(int)cl(W*.5f+(ce.x+RR)/mx(1,zc-RR*.3f)*S,0,W-1);if(X0>X1)continue;
      for(int y=0;y<H;y++)for(int x=X0;x<=X1;x++){V d=v((x+.5f-W*.5f)/S,(H*.5f-y-.5f)/S,-1);float dl=ln(d);V oc=su(v(0,CY,CZ),ce);float B=dt(oc,d)/dl,Cc=dt(oc,oc)-RR*RR,D=B*B-Cc;if(D<0)continue;D=sqrtf(D);float t0=mx(.3f,-B-D),t1=-B+D;int k=y*W+x;if(t0/dl>zb[k])continue;t1=mn(t1,zb[k]*dl);float t=t0;int ma=0;for(int s=0;s<70&&t<t1;s++){V w=su(ad(v(0,CY,CZ),mu(d,t/dl)),o),l=v(dt(w,bx),dt(w,by),dt(w,bz));float g=cuerpo(l,p,&ma);if(g<.004f){float z=t/dl;if(z<zb[k]){zb[k]=z;id[k]=q;mt[k]=ma?1:0;}break;}t+=g*.86f;}}}
    // pared del fondo, curva
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int k=y*W+x;if(id[k]<0){float u=(x+.5f-W*.5f)/S;zb[k]=26.f-1.2f*u*u*4;}}
    char nf[256];sprintf(nf,"%s%03d.f32",sal,f);for(int k=0;k<W*H;k++)Z[k]=1/zb[k];FILE*h=fopen(nf,"wb");fwrite(Z,4,W*H,h);fclose(h);
    R=7919*(f+1);for(int y=0;y<H;y++)for(int x=0;x<W;x++){int k=y*W+x;int xa=x?x-1:x,xb=x<W-1?x+1:x,ya=y?y-1:y,yb=y<H-1?y+1:y;float z=zb[k],zx=(zb[y*W+xb]-zb[y*W+xa]),zy=(zb[yb*W+x]-zb[ya*W+x]);if(fabsf(zx)>.25f)zx=0;if(fabsf(zy)>.25f)zy=0;float e=2*z/S;V N=nz(v(-zx/e*-1,zy/e*-1,1));float al[3]={.18f,.18f,.2f};int q=id[k];float X=(x+.5f-W*.5f)/S*z,Y=(H*.5f-y-.5f)/S*z+CY;if(q>=0){Pers*p=&P[q];float*b=mt[k]==1?p->piel:mt[k]==3?p->piel:p->ropa;for(int c=0;c<3;c++)al[c]=b[c];if(mt[k]==2){float g=.05f+.12f*fmodf(q*.37f,1);g*=.8f+.4f*sinf(X*60);al[0]=g*1.3f;al[1]=g;al[2]=g*.7f;}if(mt[k]==0&&q%3==1){float s=sinf((Y-P[q].o.y)*16)>0?1.f:.35f;for(int c=0;c<3;c++)al[c]*=s;}}
      float la=mx(0,dt(N,nz(v(-.6f,.7f,.5f)))),lb=mx(0,dt(N,nz(v(.8f,.2f,.3f)))),am=.16f;float I[3];if(fl){float q2=dt(N,nz(v(-X,-(Y-CY),z)));q2=mx(.05f,q2);float g=30.f/(z*z)*q2;for(int c=0;c<3;c++)I[c]=al[c]*(g+(c==0?.05f:c==2?.06f:.01f)*(la+.3f));}else for(int c=0;c<3;c++)I[c]=al[c]*(am+la*(c==0?1.1f:c==1?.75f:.6f)+lb*(c==0?.35f:c==1?.45f:1.0f));
      for(int c=0;c<3;c++){float w=I[c];w=w/(1+w*.35f);w=powf(cl(w,0,1),.4545f)+(rn()+rn()-1)*(getenv("LIMPIO")?0:fl?.03f:.018f);im[k*3+c]=(uint8_t)cl(w*255,0,255);}}
    sprintf(nf,"%s%03d.ppm",sal,f);h=fopen(nf,"wb");fprintf(h,"P6\n%d %d\n255\n",W,H);fwrite(im,3,W*H,h);fclose(h);}
  return 0;}
