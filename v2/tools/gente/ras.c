// dibujo rápido para mirar: triángulos con normales suaves, ortográfico. V: x,y en píxeles, z mayor = más cerca
#include <math.h>
#include <string.h>
void ras(int W,int H,float*z,float*rgb,int nt,const int*T,const float*V,const float*N,const float*C){
 for(int t=0;t<nt;t++){int a=T[3*t],b=T[3*t+1],c=T[3*t+2];float ax=V[3*a],ay=V[3*a+1],bx=V[3*b],by=V[3*b+1],cx=V[3*c],cy=V[3*c+1];float A=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(fabsf(A)<1e-9)continue;
  int x0=floorf(fminf(ax,fminf(bx,cx))),x1=ceilf(fmaxf(ax,fmaxf(bx,cx))),y0=floorf(fminf(ay,fminf(by,cy))),y1=ceilf(fmaxf(ay,fmaxf(by,cy)));if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;float u=((bx-px)*(cy-py)-(by-py)*(cx-px))/A,v=((cx-px)*(ay-py)-(cy-py)*(ax-px))/A,w=1-u-v;if(u<0||v<0||w<0)continue;float d=u*V[3*a+2]+v*V[3*b+2]+w*V[3*c+2];int i=y*W+x;if(d<=z[i])continue;z[i]=d;
   float n[3];for(int k=0;k<3;k++)n[k]=u*N[3*a+k]+v*N[3*b+k]+w*N[3*c+k];float l=1/sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]+1e-12f);if(n[2]<0)l=-l;float s=.18f+.75f*fmaxf(0,(n[0]*-.45f+n[1]*.55f+n[2]*.7f)*l)+.25f*powf(1-fminf(1,fabsf(n[2]*l)),3);
   for(int k=0;k<3;k++)rgb[3*i+k]=s*(u*C[3*a+k]+v*C[3*b+k]+w*C[3*c+k]);}}}
