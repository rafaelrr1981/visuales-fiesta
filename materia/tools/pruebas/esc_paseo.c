// Variante de ../esc.c para vídeos de prueba: 4 rayos por píxel, ruido de cámara, suelo de madera y profundidad exacta por fotograma
// escenas inventadas y captura simulada: fotograma + profundidad por cámara, y nube fundida
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static V v(float x,float y,float z){V r={x,y,z};return r;} static V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V sb(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static V mu(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static float ln(V a){return sqrtf(dt(a,a));} static V nr(V a){return mu(a,1.f/(ln(a)+1e-9f));} static V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static float mx(float a,float b){return a>b?a:b;} static float mn(float a,float b){return a<b?a:b;} static float cl(float a){return a<0?0:a>1?1:a;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);} static float mi(float a,float b,float k){return a+(b-a)*k;} static V mv(V a,V b,float k){return ad(mu(a,1-k),mu(b,k));}
static float h1(int n){unsigned x=(unsigned)n*374761393u;x=(x^(x>>13))*1274126177u;return ((x^(x>>16))&0xffffff)/16777216.f;} static float h3(int x,int y,int z){return h1(x*73856093^y*19349663^z*83492791);}
static float ns(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 #define Q(i,j,k) h3(X+i,Y+j,Z+k)
 return mi(mi(mi(Q(0,0,0),Q(1,0,0),a),mi(Q(0,1,0),Q(1,1,0),a),b),mi(mi(Q(0,0,1),Q(1,0,1),a),mi(Q(0,1,1),Q(1,1,1),a),b),c);}
static float fb(V p){return ns(p)*.5f+ns(mu(p,2.03f))*.25f+ns(mu(p,4.1f))*.125f+ns(mu(p,8.3f))*.0625f;}
static float bx(V p,V b){V q=v(fabsf(p.x)-b.x,fabsf(p.y)-b.y,fabsf(p.z)-b.z);V m=v(mx(q.x,0),mx(q.y,0),mx(q.z,0));return ln(m)+mn(mx(q.x,mx(q.y,q.z)),0);}
static float arc(float x,float y,float w,float h){ // hueco con arco apuntado: semiancho w, alto recto h
 x=fabsf(x);if(y<h)return mx(x-w,-y);float R=w*1.6f,cx=-(R-w);return mx(hypotf(x-cx,y-h)-R,-y);}
static int ES=0; static int MAT;
#define U(d2,m) do{float _q=(d2);if(_q<d){d=_q;MAT=m;}}while(0)
// --- iglesia ---
static float iglesia(V p){float d=1e9;V q=p;q.x=fabsf(p.x);MAT=0;
 float su=p.y-.02f*ns(mu(p,3));U(su,1);
 if(p.y>42||q.x>24||fabsf(p.z+8)>30)return mn(d,mx(1.f,mx(p.y-41,mx(q.x-23,fabsf(p.z+8)-29))));
 // nave
 float na=bx(sb(p,v(0,7,-12)),v(6.6f,7,12));float te=mx(mx((q.x*.80f+(p.y-18.5f)*.6f),13.8f-p.y),fabsf(p.z+12)-12.2f);
 // hastial
 float ha=mx(mx(q.x*.78f+(p.y-19.6f)*.62f,fabsf(p.z+.1f)-.7f),-p.y);na=mn(na,ha);
 // portada: arquivoltas
 float po=1e9;for(int i=0;i<5;i++){float a=arc(p.x,p.y-.9f,1.35f+.42f*i,3.4f+.12f*i);po=mn(po,mx(a,fabsf(p.z-.6f)-(1.95f-.36f*i)));}
 float pc=mx(mx(q.x*.72f+(p.y-10.2f)*.69f,q.x-3.9f),fabsf(p.z-1.0f)-.62f);pc=mx(pc,-p.y);na=mn(na,pc);na=mx(na,-po);
 // rosetón
 {float r=hypotf(p.x,p.y-12.6f);float hu=mx(r-2.5f,fabsf(p.z-.6f)-.75f);na=mx(na,-hu);float ar=mx(fabsf(r-2.55f)-.17f,fabsf(p.z-.62f)-.2f);na=mn(na,ar);float a=atan2f(p.y-12.6f,p.x),s=6.2831853f/12;float g=a-s*roundf(a/s);float ra=mx(fabsf(r*sinf(g))-.075f,mx(r-2.5f,mx(.5f-r,fabsf(p.z-.3f)-.13f)));na=mn(na,ra);na=mn(na,mx(fabsf(r-.55f)-.1f,fabsf(p.z-.3f)-.16f));float g2=a-s*(floorf(a/s)+.5f);float cx=r*cosf(g2)-1.95f,cy=r*sinf(g2);na=mn(na,mx(fabsf(hypotf(cx,cy)-.42f)-.06f,fabsf(p.z-.3f)-.13f));U(mx(r-2.5f,fabsf(p.z+.12f)-.05f),4);}
 // contrafuertes laterales
 {float z=p.z+3.5f;z=z-4.6f*mx(-4,mn(0,roundf(z/4.6f)));na=mn(na,bx(v(q.x-7.2f,p.y-5,z),v(.9f,5,.55f)));float w=mx(arc(p.z+5.8f-4.6f*mx(-3,mn(0,roundf((p.z+5.8f)/4.6f))),p.y-5.5f,.7f,3.2f),fabsf(q.x-6.6f)-.5f);na=mx(na,-w);}
 na=mn(na,mx(bx(v(p.x,p.y-9.05f,p.z-.55f),v(6.7f,.13f,.42f)),-po));
 U(na,0);U(te,2);
 // torres
 {V t=v(q.x-9.1f,p.y,p.z+2.2f);float al=p.x>0?23.f:25.5f;float to=bx(v(t.x,t.y-al*.5f,t.z),v(2.7f,al*.5f,2.7f));V a=t;if(fabsf(t.x)>fabsf(t.z)){a.x=t.z;a.z=t.x;}a.z=fabsf(a.z);float X=fabsf(a.x);
  to=mn(to,bx(v(fabsf(t.x)-2.6f,t.y-al*.5f+.6f,fabsf(t.z)-2.6f),v(.48f,al*.5f,.48f)));
  float hu=1e9;hu=mn(hu,mx(arc(X-.95f,t.y-(al-6.2f),.62f,2.9f),fabsf(a.z-2.5f)-.9f));hu=mn(hu,mx(arc(a.x,t.y-(al-11.5f),.55f,2.1f),fabsf(a.z-2.6f)-.55f));hu=mn(hu,mx(arc(a.x,t.y-(al-17.f),.34f,1.7f),fabsf(a.z-2.6f)-.5f));to=mx(to,-hu);
  for(int i=0;i<4;i++){float y=al-(i==0?.15f:i==1?7.2f:i==2?12.6f:18.f);to=mn(to,bx(v(t.x,t.y-y,t.z),v(3.1f,.16f,3.1f)));}
  U(to,0);
  float r=mx(mx(fabsf(t.x),fabsf(t.z)),(fabsf(t.x)+fabsf(t.z))*.7071f),hh=11.f,k=(t.y-al-.3f)/hh;float ag=mx((r-2.55f*(1-k))*.97f,al-t.y);float ca=mx(fabsf(fmodf(t.y*1.6f,1.f)-.5f)-.1f,0);ag-=.05f*(ca<.01f);U(ag,2);
  for(int i=0;i<4;i++){V c=v(fabsf(t.x)-2.55f,t.y-al-1.2f,fabsf(t.z)-2.55f);float rr=mx(fabsf(c.x),fabsf(c.z));U(mx(rr-.42f*(1-cl((c.y)/2.2f)),fabsf(c.y-.4f)-1.8f),0);break;}
  U(bx(v(t.x,t.y-al-hh-.5f,t.z),v(.05f,.8f,.05f)),3);U(bx(v(t.x,t.y-al-hh-.75f,t.z),v(.4f,.05f,.05f)),3);}
 U(mx(arc(p.x,p.y-.9f,1.3f,3.35f),fabsf(p.z+.9f)-.12f),3);
 for(int i=0;i<4;i++)U(bx(v(p.x,p.y-.11f-.22f*i,p.z-3.2f+.55f*i),v(5.6f-.5f*i,.12f,2.6f-.02f*i)),5);
 // cipreses y banco
 {float T[5][3]={{-16.5f,3.5f,9.5f},{-19.f,-3,11.f},{16.8f,2.6f,8.6f},{19.3f,-4,10.5f},{-14.6f,-9,12}};for(int i=0;i<5;i++){V c=sb(p,v(T[i][0],0,T[i][1]));float k=cl(c.y/T[i][2]),R=1.25f*powf(sinf(3.1416f*powf(k*.96f+.04f,.62f)),.8f);float e=hypotf(c.x,c.z)-R;if(e<1.2f)e-=.5f*(fb(mu(p,2.4f))-.45f);U(mx(e*.6f,mx(.4f-c.y,c.y-T[i][2])),6);U(mx(hypotf(c.x,c.z)-.16f,c.y-1),3);}}
 return d;}
// --- bosque ---
static V tronco(int i,int j,float*r,float*h){float a=h3(i,j,1),b=h3(i,j,2);*r=.07f+.13f*powf(h3(i,j,3),1.6f);*h=11+9*h3(i,j,4);V c=v((i+.18f+.64f*a)*3.1f,0,(j+.18f+.64f*b)*3.1f);float s=2.3f*sinf(c.z*.16f);if(fabsf(c.x-s)<2.1f)c.x=s+(c.x>s?2.3f:-2.3f);return c;}
static float suelo(float x,float z){return .9f*ns(v(x*.14f,3,z*.14f))+.18f*ns(v(x*.9f,1,z*.9f));}
static float bosque(V p){float d=1e9;MAT=11;float g=suelo(p.x,p.z);U((p.y-g)*.8f-.05f*ns(mu(p,7)),11);int I=floorf(p.x/3.1f),J=floorf(p.z/3.1f);
 for(int i=I-1;i<=I+1;i++)for(int j=J-1;j<=J+1;j++){float r,h;V c=tronco(i,j,&r,&h);float k=cl(p.y/h);float bx1=.5f*(h3(i,j,7)-.5f)*k*k*3,bz=.5f*(h3(i,j,8)-.5f)*k*k*3;float X=p.x-c.x-bx1,Z=p.z-c.z-bz;float R=r*(1.25f-.95f*k)+.25f*r*expf(-(p.y-g)*2.2f);float e=hypotf(X,Z)-R;if(e<.5f){float a=atan2f(Z,X);e-=.05f*r*fabsf(sinf(a*9+ns(mu(p,2.6f))*6));}U(mx(e*.75f,p.y-h),10);
  // copas: nubes de hojas a distintas alturas
  for(int q=0;q<4;q++){float y=h*(.5f+.15f*q),an=6.28f*h3(i,j,20+q),l=.7f+1.3f*h3(i,j,30+q);V o=v(X-cosf(an)*l,p.y-y,Z-sinf(an)*l);float R2=.75f+.85f*h3(i,j,40+q);float s=(ln(v(o.x,o.y*1.35f,o.z))-R2);if(s<1.2f)s-=1.5f*(fb(mu(p,1.9f))-.42f)+.42f*(ns(mu(p,9))-.5f);U(s*.5f,12+(int)(h3(i,j,50)*3));}}
 // helechos
 {float a=ns(v(p.x*.35f,9,p.z*.35f));if(p.y<g+1.4f&&a>.45f){int x=floorf(p.x*1.4f),z=floorf(p.z*1.4f);V o=v(p.x*1.4f-x-.5f,(p.y-g)*1.4f-.18f,p.z*1.4f-z-.5f);float t=atan2f(o.z,o.x),r=hypotf(o.x,o.z);float s=h3(x,z,3);if(fabsf(p.x-2.3f*sinf(p.z*.16f))>1.2f){float f=mx(fabsf(o.y-(.62f*s*r*3-r*r*1.9f))-.045f,r-.5f)+.06f*fabsf(sinf(t*4+s*9));U(f*.4f,15);}}}
 return d;}
// --- ánfora ---
static float anfora(V p){float d=1e9;MAT=21;U(p.y-.0f,20);U(bx(sb(p,v(0,.45f,0)),v(.8f,.45f,.8f))-.02f,22);V q=sb(p,v(0,.94f,0));float y=q.y,r=hypotf(q.x,q.z);float P[12][2]={{0,.24f},{.05f,.26f},{.1f,.15f},{.22f,.2f},{.45f,.43f},{.72f,.6f},{.98f,.62f},{1.2f,.5f},{1.36f,.27f},{1.52f,.19f},{1.78f,.2f},{1.86f,.29f}};float R=.2f;for(int i=0;i<11;i++)if(y>=P[i][0]&&y<=P[i+1][0]){float k=(y-P[i][0])/(P[i+1][0]-P[i][0]);k=k*k*(3-2*k);R=mi(P[i][1],P[i+1][1],k);}
 float c=mx(fabsf(r-R+.035f)-.035f,mx(-y,y-1.9f));if(y<.2f&&y>0)c=mx(r-R,-y);U(c*.7f,21);
 V a=v(fabsf(q.x),q.y,q.z);{float X=a.x-.36f,Y=(a.y-1.45f);float e=hypotf(hypotf(X*1.25f,Y)-.3f,a.z*.7f)-.045f;if(a.x>.2f)U(mx(e,-(a.x-.2f))*.8f,21);}
 return d;}
static float mapa(V p){return ES==0?iglesia(p):ES==1?bosque(p):anfora(p);}
static V nor(V p,float e){float d=mapa(p);return nr(v(mapa(ad(p,v(e,0,0)))-d,mapa(ad(p,v(0,e,0)))-d,mapa(ad(p,v(0,0,e)))-d));}
static V albedo(V p,V n,int m){float f=fb(mu(p,1.3f)),g=ns(mu(p,14));
 if(m==0){float u=fabsf(n.x)>fabsf(n.z)?p.z:p.x;int fi=floorf(p.y/.42f);float U_=u/.86f+.5f*(fi&1);int co=floorf(U_);float b=h3(co,fi,5);float jx=fabsf(U_-roundf(U_))*.86f,jy=fabsf(p.y/.42f-roundf(p.y/.42f))*.42f;float ju=ss(.012f,.035f,mn(jx,jy));V c=mv(v(.60f,.47f,.32f),v(.82f,.70f,.51f),b*.6f+f*.6f);c=mu(c,.72f+.28f*ju);c=mu(c,.86f+.24f*g);float ve=ss(.62f,.85f,fb(v(p.x*1.1f,p.y*.22f,p.z*1.1f))*1.5f);return mu(c,1-.35f*ve);}
 if(m==1){int x=floorf(p.x/.55f),z=floorf(p.z/.55f);float b=h3(x,z,9);return mu(v(.40f,.37f,.33f),.7f+.4f*b+.25f*(g-.5f));}
 if(m==2)return mu(mv(v(.32f,.17f,.11f),v(.47f,.27f,.18f),f*1.4f),.75f+.4f*(fabsf(fmodf(p.y*3,1)-.5f)));
 if(m==3)return v(.13f,.08f,.05f); if(m==4)return mv(v(.05f,.08f,.2f),v(.5f,.12f,.1f),ss(.4f,.6f,ns(mu(p,2.2f)))); if(m==5)return mu(v(.62f,.56f,.46f),.8f+.4f*g); if(m==6)return mu(mv(v(.05f,.12f,.06f),v(.16f,.24f,.09f),f*1.3f),.7f+.6f*g);
 if(m==10)return mu(mv(v(.24f,.19f,.15f),v(.62f,.56f,.48f),ss(.3f,.62f,f)*(1-.8f*ss(.6f,.75f,ns(v(p.x*3,p.y*9,p.z*3))))),.6f+.7f*g); if(m==11){V c=mv(v(.30f,.15f,.05f),v(.13f,.15f,.05f),ss(.4f,.62f,fb(mu(p,.8f))));return mu(c,.6f+.9f*ns(mu(p,22)));} if(m==12)return mu(mv(v(.78f,.30f,.05f),v(.92f,.58f,.10f),ns(mu(p,5))),.55f+.7f*g); if(m==13)return mu(mv(v(.62f,.14f,.05f),v(.85f,.38f,.07f),ns(mu(p,5))),.55f+.7f*g); if(m==14)return mu(mv(v(.28f,.36f,.08f),v(.68f,.62f,.13f),ns(mu(p,5))),.55f+.7f*g); if(m==15)return mu(v(.22f,.34f,.08f),.6f+.8f*g);
 if(m==20){float u=p.x*.8f+p.z*.6f,w=p.z*.8f-p.x*.6f;int a=floorf(u/.34f),b=floorf(w/1.1f+h3(a,1,3)*3);V c=mv(v(.20f,.11f,.06f),v(.42f,.26f,.15f),h3(a,b,5));float ve=ns(v(u*26,w*2.2f,h3(a,b,9)*9));return mu(c,(.55f+.8f*ve)*(fabsf(u/.34f-roundf(u/.34f))<.02f?.3f:1.f));} if(m==22)return mu(mv(v(.62f,.61f,.58f),v(.3f,.3f,.33f),ss(.52f,.6f,fb(mu(p,4.f)))),.85f+.2f*f);
 {float y=p.y-.94f,a=atan2f(p.z,p.x);V cl_=mv(v(.62f,.27f,.12f),v(.78f,.38f,.18f),f*1.2f),ne=v(.055f,.045f,.045f);float k=0;if(y<.3f||y>1.3f)k=1;if(y>.36f&&y<.44f)k=1;if(y>.5f&&y<.68f){float t=fmodf(a*11/6.2832f*2+40,1.f),w=(y-.5f)/.18f;k=fabsf(t-.5f)*2<w?1:0;}if(y>.72f&&y<.76f)k=1;if(y>.8f&&y<1.06f){float t=a*8/6.2832f*2+40;t=(t-floorf(t))*4;float w=(y-.8f)/.26f*4;int X=t,Y=w;static const int M[4]={15,9,11,8};k=(M[Y&3]>>(X&3))&1;}if(y>1.1f&&y<1.14f)k=1;if(y>1.18f&&y<1.28f){k=sinf(a*24)*.5f+.5f>(y-1.18f)/.1f;}return mu(mv(cl_,ne,k),.8f+.35f*g);}}
static V luzD;
static float sombra(V o){float r=1,t=.06f;for(int i=0;i<60&&t<40;i++){float d=mapa(ad(o,mu(luzD,t)));if(d<.002f)return 0;r=mn(r,14*d/t);t+=mx(d,.03f);}return cl(r);}
static V cielo(V d){float y=cl(d.y);if(ES==0)return mv(v(1.0f,.72f,.48f),v(.23f,.37f,.62f),powf(y,.55f));if(ES==1)return mv(v(1.f,.86f,.62f),v(.62f,.74f,.85f),y);return v(.045f,.05f,.06f);}
static int traza(V o,V d,float*T,V*C,V*N){float t=.02f;float far=ES==0?90:ES==1?46:20;int hit=0,m=0;float ep=ES==2?.0006f:.0025f;for(int i=0;i<260&&t<far;i++){V p=ad(o,mu(d,t));float q=mapa(p);if(q<ep*(1+t*.08f)){hit=1;m=MAT;break;}t+=q*(ES==1?.8f:.9f);}
 if(!hit){*T=0;*C=cielo(d);return 0;}V p=ad(o,mu(d,t));mapa(p);m=MAT;V n=nor(p,ES==2?.001f:.004f);if(dt(n,d)>0)n=mu(n,-1);V a=albedo(p,n,m);float nl=mx(dt(n,luzD),0);if(m>=12&&m<=14)nl=.35f+.65f*nl;float s=nl>0?sombra(ad(p,mu(n,ES==2?.006f:.03f))):0;if(ES==1)s=.22f+.78f*s;float ao=0,w=1,es=ES==2?.05f:.35f;for(int i=1;i<5;i++){float h=es*i;ao+=w*(h-mapa(ad(p,mu(n,h))));w*=.6f;}ao=cl(1-ao/(es*1.8f));
 V so=ES==0?v(2.1f,1.35f,.72f):ES==1?v(5.2f,3.9f,2.4f):v(2.6f,2.3f,2.0f),am=ES==0?v(.26f,.35f,.58f):ES==1?v(2.0f,2.1f,1.7f):v(.28f,.32f,.42f);V l=ad(mu(so,nl*s),mu(am,ao*(.6f+.4f*n.y)));l=ad(l,mu(v(.5f,.36f,.24f),ao*.35f*mx(-n.y*.5f+.5f,0)));V c=v(a.x*l.x,a.y*l.y,a.z*l.z);if(m==21){V hv=nr(sb(luzD,d));float sp=powf(mx(dt(n,hv),0),70)*s;c=ad(c,mu(v(1,.95f,.85f),sp*.5f));}
 *T=t;*C=c;*N=n;return m+1;}
static unsigned char ton(float x){x=x*1.05f;x=(x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f);return (unsigned char)(255*powf(cl(x),1/2.2f)+.5f);}
int main(int c,char**A){ES=atoi(A[1]);int W=atoi(A[2]),H=atoi(A[3]);const char*sal=A[4];int nc=0;static float cam[600][7];while(scanf("%f %f %f %f %f %f %f",cam[nc],cam[nc]+1,cam[nc]+2,cam[nc]+3,cam[nc]+4,cam[nc]+5,cam[nc]+6)==7)nc++;luzD=nr(ES==0?v(-.86f,.36f,.42f):ES==1?v(.5f,.72f,-.5f):v(-.6f,.75f,.55f));
 for(int k=0;k<nc;k++){int solo=c>5?atoi(A[5]):0,de=c>6?atoi(A[6]):1;if(k%de!=solo)continue;V o=v(cam[k][0],cam[k][1],cam[k][2]),t=v(cam[k][3],cam[k][4],cam[k][5]);if(ES==1)o.y+=suelo(o.x,o.z);V f=nr(sb(t,o)),r=nr(cr(f,v(0,1,0))),u=cr(r,f);float fo=1/tanf(cam[k][6]*.5f*.0174533f);
  unsigned char*I=malloc(W*H*3);float*P=malloc(W*H*7*4);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float su[3]={0,0,0},Z=0;for(int z=0;z<4;z++){float X=((x+.25f+.5f*(z&1))*2-W)/H,Y=(H-(y+.25f+.5f*(z>>1))*2)/H;V d=nr(ad(mu(f,fo),ad(mu(r,X),mu(u,Y))));float T;V C,N=v(0,0,0);int m=traza(o,d,&T,&C,&N);su[0]+=ton(C.x);su[1]+=ton(C.y);su[2]+=ton(C.z);if(z==0)Z=m?T*dt(d,f):0;}int i=y*W+x;for(int c=0;c<3;c++){float q=su[c]*.25f+(rand()/(float)RAND_MAX+rand()/(float)RAND_MAX-1)*4.f;I[i*3+c]=q<0?0:q>255?255:q;}((float*)P)[i]=Z;}
  char n[200];sprintf(n,"%s%02d.ppm",sal,k);FILE*g=fopen(n,"wb");fprintf(g,"P6\n%d %d\n255\n",W,H);fwrite(I,1,W*H*3,g);fclose(g);sprintf(n,"%s%02d.f32",sal,k);g=fopen(n,"wb");fwrite(P,4,W*H,g);fclose(g);free(I);free(P);}return 0;}
