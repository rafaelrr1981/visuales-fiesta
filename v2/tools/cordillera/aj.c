#include <math.h>
#include <string.h>
#include <stdlib.h>
#define H 1920
static void gauss(float*e,float*t,float s){ if(s<.4)return; int r=(int)(3*s+1); float k[200],z=0; for(int i=-r;i<=r;i++)z+=k[i+r]=expf(-.5f*i*i/(s*s)); for(int i=0;i<=2*r;i++)k[i]/=z; for(int y=0;y<H;y++){ float a=0; for(int i=-r;i<=r;i++){int q=y+i; if(q<0)q=-q; if(q>=H)q=2*H-2-q; a+=k[i+r]*e[q];} t[y]=a;} memcpy(e,t,H*4); }
/* Y[n][C], S[n][3], I[C][H][3] ; devuelve error y gradientes; R opcional [C][H][3] */
double paso(int n,int C,const float*Y,const float*S,const float*I,float fw,float sg,float*gY,float*gS,float*Rs){ double tot=0; memset(gY,0,n*C*4); memset(gS,0,n*3*4); float nor=1/(fw*1.2533f);
#pragma omp parallel for reduction(+:tot) schedule(static)
 for(int c=0;c<C;c++){ static __thread float R[H][3],E[3][H],t[H]; memset(R,0,sizeof R);
  for(int i=0;i<n;i++){ float y=Y[i*C+c]; int a=(int)floorf(y)-5; for(int q=a;q<a+12;q++) if(q>=0&&q<H){ float d=(q-y)/fw,g=expf(-2*d*d)*nor; for(int k=0;k<3;k++)R[q][k]+=g*S[i*3+k]; } }
  if(Rs) memcpy(Rs+c*H*3,R,sizeof R);
  for(int k=0;k<3;k++){ for(int y=0;y<H;y++)E[k][y]=1-expf(-R[y][k])-I[(c*H+y)*3+k]; gauss(E[k],t,sg); for(int y=0;y<H;y++)tot+=E[k][y]*E[k][y]; gauss(E[k],t,sg); for(int y=0;y<H;y++)E[k][y]*=expf(-R[y][k]); }
  for(int i=0;i<n;i++){ float y=Y[i*C+c],dy=0,ds[3]={0,0,0}; int a=(int)floorf(y)-5; for(int q=a;q<a+12;q++) if(q>=0&&q<H){ float d=(q-y)/fw,g=expf(-2*d*d)*nor; for(int k=0;k<3;k++){ dy+=E[k][q]*S[i*3+k]*g*4*d/fw; ds[k]+=E[k][q]*g; } } gY[i*C+c]=dy;
   for(int k=0;k<3;k++)
#pragma omp atomic
    gS[i*3+k]+=ds[k]; } }
 return tot/(C*H*3.0); }
