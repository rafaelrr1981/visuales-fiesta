#include <math.h>
#include <string.h>
#define W 720
#define H 1280
// n puntos: x,y,s  a: rgb  out HxWx3
void splat(int n,const float*p,const float*a,float*o){ for(int i=0;i<n;i++){float x=p[3*i],y=p[3*i+1],s=p[3*i+2],k=-.5f/(s*s);int r=(int)(3*s+1);int x0=x-r,x1=x+r+1,y0=y-r,y1=y+r+1;if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;float ex[512];for(int X=x0;X<=x1;X++)ex[X-x0]=expf(k*(X-x)*(X-x));
 for(int Y=y0;Y<=y1;Y++){float ey=expf(k*(Y-y)*(Y-y));float*q=o+3*(Y*W+x0);float r0=a[3*i]*ey,g0=a[3*i+1]*ey,b0=a[3*i+2]*ey;for(int X=0;X<=x1-x0;X++){q[3*X]+=r0*ex[X];q[3*X+1]+=g0*ex[X];q[3*X+2]+=b0*ex[X];}}}}
void gather(int n,const float*p,const float*im,float*a){ for(int i=0;i<n;i++){float x=p[3*i],y=p[3*i+1],s=p[3*i+2],k=-.5f/(s*s);int r=(int)(3*s+1);int x0=x-r,x1=x+r+1,y0=y-r,y1=y+r+1;if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;float ex[512];for(int X=x0;X<=x1;X++)ex[X-x0]=expf(k*(X-x)*(X-x));float S=0,A=0,B=0,C=0;
 for(int Y=y0;Y<=y1;Y++){float ey=expf(k*(Y-y)*(Y-y));const float*q=im+3*(Y*W+x0);for(int X=0;X<=x1-x0;X++){float w=ey*ex[X];S+=w;A+=w*q[3*X];B+=w*q[3*X+1];C+=w*q[3*X+2];}}a[3*i]=A/S;a[3*i+1]=B/S;a[3*i+2]=C/S;}}
