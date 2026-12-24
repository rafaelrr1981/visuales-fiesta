// Un árbol inventado para probar Paseo: tronco, ramas y ~90 mil hojas sueltas, con viento, cielo entre las hojas, hierba y un fondo lejano.
// esc_arbol salida desde paso fotogramas ancho alto viento   [cámaras.txt]  → salidaNNN.ppm (color) y salidaNNN.f32 (distancia exacta a la mitad de tamaño; 0 = cielo)
// Las cámaras (una vuelta con el móvil en la mano) se calculan aquí y se escriben en salida_cam.txt: R por filas y t
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static V v(float x,float y,float z){V r={x,y,z};return r;} static V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V sb(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static V mu(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V nr(V a){return mu(a,1.f/(sqrtf(dt(a,a))+1e-12f));} static V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static float cl(float a){return a<0?0:a>1?1:a;} static unsigned sem=12345; static float rn(void){sem^=sem<<13;sem^=sem>>17;sem^=sem<<5;return (sem>>8)/16777216.f;}
static float h1(int n){unsigned x=(unsigned)n*374761393u;x=(x^(x>>13))*1274126177u;return ((x^(x>>16))&0xffffff)/16777216.f;}
static float n2(float x,float y){int X=floorf(x),Y=floorf(y);float a=x-X,b=y-Y;a=a*a*(3-2*a);b=b*b*(3-2*b);
#define Q(i,j) h1((X+i)*7919+(Y+j)*104729)
 float p=Q(0,0)+(Q(1,0)-Q(0,0))*a,q=Q(0,1)+(Q(1,1)-Q(0,1))*a;return p+(q-p)*b;}
static float fb(float x,float y){return n2(x,y)*.5f+n2(x*2.1f,y*2.1f)*.27f+n2(x*4.3f,y*4.3f)*.15f+n2(x*9,y*9)*.08f;}
typedef struct{V a,b;float ra,rb;V u,w;V c;int t;float fa;}P; static P *pr; static int np=0,cap=0; static P*nuevo(void){if(np>=cap){cap=cap?cap*2:4096;pr=realloc(pr,cap*sizeof(P));}return &pr[np++];}
static void hoja(V c,V dir,float tam){P*p=nuevo();p->t=1;p->a=c;V n=nr(v(rn()-.5f,.35f+rn()*.6f,rn()-.5f));V u=nr(sb(dir,mu(n,dt(dir,n))));p->u=mu(u,tam);p->w=mu(cr(n,u),tam*.52f);p->fa=rn()*6.28f;float k=.7f+.6f*rn();p->c=mu(rn()<.12f?v(.42f,.40f,.08f):v(.16f+.07f*rn(),.33f,.07f),k);}
static void rama(V a,V d,float l,float r,int n){V b=ad(a,mu(d,l));P*p=nuevo();p->t=0;p->a=a;p->b=b;p->ra=r;p->rb=r*.72f;p->c=mu(v(.30f,.22f,.15f),.8f+.3f*rn());
 if(n<=2){int m=n==0?15:n==1?9:3;for(int i=0;i<m;i++){V q=ad(a,mu(d,l*(.1f+.95f*rn())));float R=.13f;V o=nr(v(rn()-.5f,rn()-.5f,rn()-.5f));hoja(ad(q,mu(o,R*sqrtf(rn()))),nr(ad(o,mu(d,.7f))),.035f+.03f*rn());}}
 if(n==0)return;int h=n>=5?4:3;for(int i=0;i<h;i++){V o=nr(v(rn()-.5f,rn()-.5f,rn()-.5f));o=nr(sb(o,mu(d,dt(o,d))));float ab=n>=5?.75f:.62f;V e=nr(ad(mu(d,.8f),ad(mu(o,ab+.35f*rn()),v(0,.17f,0))));rama(ad(a,mu(d,l*(i==0?1.f:.55f+.45f*rn()))),e,l*(.63f+.13f*rn()),r*.62f,n-1);}}
typedef struct{V lo,hi;int l,r,n;}N; static N*nd;static int nn=0;static int*id;static V *ce;
static void caja(int i,V*lo,V*hi){P*p=&pr[i];V a,b;if(p->t){V e=v(fabsf(p->u.x)+fabsf(p->w.x),fabsf(p->u.y)+fabsf(p->w.y),fabsf(p->u.z)+fabsf(p->w.z));a=sb(p->a,e);b=ad(p->a,e);}else{a=v(fminf(p->a.x-p->ra,p->b.x-p->rb),fminf(p->a.y-p->ra,p->b.y-p->rb),fminf(p->a.z-p->ra,p->b.z-p->rb));b=v(fmaxf(p->a.x+p->ra,p->b.x+p->rb),fmaxf(p->a.y+p->ra,p->b.y+p->rb),fmaxf(p->a.z+p->ra,p->b.z+p->rb));}
 *lo=v(fminf(lo->x,a.x),fminf(lo->y,a.y),fminf(lo->z,a.z));*hi=v(fmaxf(hi->x,b.x),fmaxf(hi->y,b.y),fmaxf(hi->z,b.z));}
static int EJ;static int cmp(const void*a,const void*b){float p=(&ce[*(int*)a].x)[EJ],q=(&ce[*(int*)b].x)[EJ];return p<q?-1:p>q;}
static int arma(int a,int b){int k=nn++;V lo=v(1e9,1e9,1e9),hi=v(-1e9,-1e9,-1e9);for(int i=a;i<b;i++)caja(id[i],&lo,&hi);nd[k].lo=lo;nd[k].hi=hi;if(b-a<=4){nd[k].l=a;nd[k].n=b-a;return k;}V d=sb(hi,lo);EJ=d.x>d.y&&d.x>d.z?0:d.y>d.z?1:2;qsort(id+a,b-a,sizeof(int),cmp);int m=(a+b)/2;nd[k].n=0;int l=arma(a,m);int r=arma(m,b);nd[k].l=l;nd[k].r=r;return k;}
static void reajusta(void){for(int k=nn-1;k>=0;k--){V lo=v(1e9,1e9,1e9),hi=v(-1e9,-1e9,-1e9);if(nd[k].n)for(int i=0;i<nd[k].n;i++)caja(id[nd[k].l+i],&lo,&hi);else{N*a=&nd[nd[k].l],*b=&nd[nd[k].r];lo=v(fminf(a->lo.x,b->lo.x),fminf(a->lo.y,b->lo.y),fminf(a->lo.z,b->lo.z));hi=v(fmaxf(a->hi.x,b->hi.x),fmaxf(a->hi.y,b->hi.y),fmaxf(a->hi.z,b->hi.z));}nd[k].lo=lo;nd[k].hi=hi;}}
static inline int enc(const N*n,V o,V i,float t){float a=(n->lo.x-o.x)*i.x,b=(n->hi.x-o.x)*i.x,c=(n->lo.y-o.y)*i.y,d=(n->hi.y-o.y)*i.y,e=(n->lo.z-o.z)*i.z,f=(n->hi.z-o.z)*i.z;float lo=fmaxf(fmaxf(fminf(a,b),fminf(c,d)),fminf(e,f)),hi=fminf(fminf(fmaxf(a,b),fmaxf(c,d)),fmaxf(e,f));return hi>=fmaxf(lo,0)&&lo<t;}
static int toca(V o,V d,float*T,V*nor,int somb){V iv=v(1/(d.x+1e-9f),1/(d.y+1e-9f),1/(d.z+1e-9f));int st[64],s=0,h=-1;st[s++]=0;float t=*T;while(s){N*n=&nd[st[--s]];if(!enc(n,o,iv,t))continue;if(!n->n){st[s++]=n->l;st[s++]=n->r;continue;}for(int i=0;i<n->n;i++){int q=id[n->l+i];P*p=&pr[q];if(p->t){V N_=cr(p->u,p->w);float dn=dt(d,N_);if(fabsf(dn)<1e-12f)continue;float k=dt(sb(p->a,o),N_)/dn;if(k<1e-3f||k>=t)continue;V x=sb(ad(o,mu(d,k)),p->a);float a=dt(x,p->u)/dt(p->u,p->u),b=dt(x,p->w)/dt(p->w,p->w);if(a<-1||a*a+b*b*(1+.8f*a)>1)continue;t=k;h=q;if(somb)return q;*nor=nr(dn>0?mu(N_,-1):N_);}
  else{V ba=sb(p->b,p->a),oa=sb(o,p->a);float bb=dt(ba,ba),bd=dt(ba,d),bo=dt(ba,oa);float ram=(p->ra+p->rb)*.5f;float A=bb-bd*bd,B=bb*dt(oa,d)-bo*bd,C=bb*dt(oa,oa)-bo*bo-ram*ram*bb,D=B*B-A*C;if(D<0||A<1e-9f)continue;float k=(-B-sqrtf(D))/A,y=bo+k*bd;if(k<1e-3f||k>=t||y<0||y>bb)continue;t=k;h=q;if(somb)return q;*nor=nr(sb(ad(oa,mu(d,k)),mu(ba,y/bb)));}}}*T=t;return h;}
int main(int c,char**a){const char*sal=a[1];int i0=atoi(a[2]),pa=atoi(a[3]),NF=atoi(a[4]),W=atoi(a[5]),H=atoi(a[6]);float vi=atof(a[7]);FILE*cf=c>8?fopen(a[8],"r"):0;
 rama(v(0,0,0),nr(v(.04f,1,.02f)),2.0f,.16f,7);int hojas=0;for(int i=0;i<np;i++)hojas+=pr[i].t;if(!i0)fprintf(stderr,"piezas %d hojas %d\n",np,hojas);
 id=malloc(np*4);ce=malloc(np*sizeof(V));nd=malloc(np*2*sizeof(N));V*ba=malloc(np*sizeof(V));for(int i=0;i<np;i++){id[i]=i;ba[i]=pr[i].a;ce[i]=pr[i].t?pr[i].a:mu(ad(pr[i].a,pr[i].b),.5f);}arma(0,np);if(!i0)fprintf(stderr,"copa %.2f..%.2f  %.2f..%.2f  alto %.2f\n",nd[0].lo.x,nd[0].hi.x,nd[0].lo.z,nd[0].hi.z,nd[0].hi.y);
 const V sol=nr(v(.5f,.8f,.33f));unsigned char*im=malloc(W*H*3);float*de=malloc(W*H*4);FILE*fc=0;char n[300];if(!i0){sprintf(n,"%s_cam.txt",sal);fc=fopen(n,"w");}
 for(int f=0;f<NF;f++){float T=f/8.f,an=6.2831853f*1.03f*f/NF,ra=5.6f+.35f*sinf(an*2+.4f);V o=v(sinf(an)*ra+.02f*sinf(T*11),1.55f+.10f*sinf(an*3)+.035f*sinf(T*11.5f),cosf(an)*ra);V mi=v(.12f*sinf(T*1.3f),2.75f+.10f*sinf(T*.9f),.12f*cosf(T*1.1f));V Z=nr(sb(mi,o)),X=nr(cr(Z,v(.02f*sinf(T*1.7f),1,0)));V Y=cr(Z,X);/* x derecha, y abajo, z delante */
  if(cf){float m[12];for(int k=0;k<12;k++)if(fscanf(cf,"%f",m+k)!=1)return 0;X=v(m[0],m[1],m[2]);Y=v(m[3],m[4],m[5]);Z=v(m[6],m[7],m[8]);o=v(-(X.x*m[9]+Y.x*m[10]+Z.x*m[11]),-(X.y*m[9]+Y.y*m[10]+Z.y*m[11]),-(X.z*m[9]+Y.z*m[10]+Z.z*m[11]));}
  if(fc)fprintf(fc,"%f %f %f %f %f %f %f %f %f %f %f %f\n",X.x,X.y,X.z,Y.x,Y.y,Y.z,Z.x,Z.y,Z.z,-dt(X,o),-dt(Y,o),-dt(Z,o));
  if((f%pa)!=i0)continue;for(int i=0;i<np;i++)if(pr[i].t){V q=ba[i];float s=sinf(T*2.1f+q.x*1.7f+q.y)*.6f+sinf(T*3.7f+q.z*2.3f)*.4f,m=cl((q.y-1)/4);pr[i].a=ad(q,mu(v(s*m*2.2f+.8f*sinf(T*7+pr[i].fa),.7f*sinf(T*6+pr[i].fa*2),s*m*1.4f+.7f*cosf(T*8+pr[i].fa)),vi*.01f));}reajusta();
  const float F=.825f*H;sem=f*977+5;for(int y=0;y<H;y++)for(int x=0;x<W;x++){float R=0,G=0,B=0,zmin=0;for(int m=0;m<3;m++){float px=(x+(m+rn())/3.f-W*.5f)/F,py=(y+(((m*2)%3)+rn())/3.f-H*.5f)/F;V r=v(X.x*px+Y.x*py+Z.x,X.y*px+Y.y*py+Z.y,X.z*px+Y.z*py+Z.z);float lr=sqrtf(dt(r,r));V d=mu(r,1/lr);float t=60;V nn_;int h=toca(o,d,&t,&nn_,0);V k;float z=0;
    if(d.y<-1e-4f){float s=-o.y/d.y;if(s<t&&s<60){t=s;h=-2;}}
    if(h==-1){V q=ad(o,mu(d,30));float hh=atan2f(d.x,d.z),al=.055f+.10f*fb(hh*9+3,1.f)+.02f*n2(hh*90,2);if(d.y<al){float e=fb(hh*70,d.y*70);k=mu(v(.10f,.17f,.07f),.35f+1.5f*e);z=30/lr;(void)q;}else{float nu=cl(fb(d.x/(d.y+.25f)*2,d.z/(d.y+.25f)*2)*2.2f-.75f);k=v(.42f+.5f*nu,.62f+.32f*nu,.95f);k=mu(k,1.05f);}}
    else{V q=ad(o,mu(d,t));z=t/lr;V co;if(h==-2){float g=fb(q.x*3,q.z*3),g2=n2(q.x*60,q.z*60)*.6f+n2(q.x*23,q.z*23)*.4f;co=mu(v(.17f,.24f,.07f),.45f+.5f*g+.8f*g2);if(g>.6f)co=mu(v(.33f,.26f,.16f),.5f+.7f*g2);nn_=v(0,1,0);}else{co=pr[h].c;if(!pr[h].t){float e=n2(q.y*7+atan2f(q.x,q.z)*3,atan2f(q.x,q.z)*40)*.6f+n2(q.y*60,atan2f(q.x,q.z)*18)*.4f;co=mu(co,.45f+1.1f*e);}}
     float l=dt(nn_,sol),tr=h>=0&&pr[h].t;l=tr?(l>0?l:-l*.55f):fmaxf(l,0);if(l>0){float ts=20;V nx;if(toca(ad(q,mu(nn_,.004f)),sol,&ts,&nx,1)>=0)l*=.12f;}float am=.30f+.25f*nn_.y;k=v(co.x*(1.75f*l+am*.8f),co.y*(1.65f*l+am*.95f),co.z*(1.35f*l+am*1.3f));}
    R+=k.x;G+=k.y;B+=k.z;if(m==1)zmin=z;}
   unsigned char*p=im+(y*W+x)*3;float K[3]={R/3,G/3,B/3};for(int e=0;e<3;e++){float q=K[e];q=powf(cl(q/(1+.12f*q)*1.12f),1/2.2f)*255+(rn()+rn()-1)*3.5f;p[e]=q<0?0:q>255?255:q;}de[y*W+x]=zmin;}
  sprintf(n,"%s%03d.ppm",sal,f);FILE*g=fopen(n,"wb");fprintf(g,"P6\n%d %d\n255\n",W,H);fwrite(im,3,W*H,g);fclose(g);sprintf(n,"%s%03d.f32",sal,f);g=fopen(n,"wb");for(int y=0;y<H/2;y++){static float l[4096];for(int x=0;x<W/2;x++)l[x]=de[y*2*W+x*2];fwrite(l,4,W/2,g);}fclose(g);}
 return 0;}
