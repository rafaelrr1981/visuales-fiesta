// punto de fuga común: rayos desde las esquinas de cada habitación
#include <math.h>
void vp(unsigned char*f,int nr,int*r,float*out){ // out[ (vy) *240 + vx ] pasos de 2
 for(int j=-20;j<155;j++)for(int i=0;i<240;i++){float vx=i*2,vy=j*2,s=0;
  for(int k=0;k<nr;k++){int*q=r+4*k;for(int c=0;c<4;c++){float x=(c&1)?q[2]:q[0],y=(c&2)?q[3]:q[1];
    float dx=vx-x,dy=vy-y; int sx=(c&1)?-1:1,sy=(c&2)?-1:1; if(dx*sx<=2||dy*sy<=2)continue;
    float m=fmaxf(fabsf(dx),fabsf(dy));dx/=m;dy/=m;int hit=0,n=0,mis=0;
    for(int t=3;t<m*.7f&&t<90;t++){int X=(int)floorf(x+dx*t+.5f),Y=(int)floorf(y+dy*t+.5f);if(X<=q[0]||X>=q[2]||Y<=q[1]||Y>=q[3])break;
      if(f[Y*480+X]){hit++;mis=0;}else{mis++;if(mis>3)break;} n++;}
    if(hit>5&&hit>.75f*n)s+=sqrtf(hit)*(float)hit/n;}}
  out[(j+20)*240+i]=s;}}
