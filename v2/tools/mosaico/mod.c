#include <math.h>
#include <string.h>
#include <stdlib.h>
#define W 480
#define H 270
static inline int rd(float v){return (int)floorf(v+.5f);}
// dibuja la estructura en o (1 = encendido); m = 0 fuera, 1 pared, 2 fondo
void caja(unsigned char*o,unsigned char*m,int x0,int y0,int x1,int y1,float vx,float vy,float s,float f1,float f2,float f3,int bord){
 int X0=x0<0?0:x0,Y0=y0<0?0:y0,X1=x1>W-1?W-1:x1,Y1=y1>H-1?H-1:y1;
#define P(X,Y) do{int _x=(X),_y=(Y);if(_x>=X0&&_x<=X1&&_y>=Y0&&_y<=Y1)o[_y*W+_x]=1;}while(0)
 for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){o[y*W+x]=0;m[y*W+x]=1;}
 int b0=rd(vx+(x0-vx)*s),b1=rd(vy+(y0-vy)*s),b2=rd(vx+(x1-vx)*s),b3=rd(vy+(y1-vy)*s);
 float z=1/s-1,F[4]={f1,f1+.25f,f1+.5f,f1+.75f};
 for(int k=0;k<4;k++){if(F[k]<.012f)continue;float q=1/(1+z*F[k]);int a0=rd(vx+(x0-vx)*q),a1=rd(vy+(y0-vy)*q),a2=rd(vx+(x1-vx)*q),a3=rd(vy+(y1-vy)*q);
  for(int x=a0;x<=a2;x+=2){P(x,a1);P(x,a3);} for(int y=a1;y<=a3;y+=2){P(a0,y);P(a2,y);}}
 for(int c=0;c<4;c++){float x=(c&1)?x1:x0,y=(c&2)?y1:y0,bx=(c&1)?b2:b0,by=(c&2)?b3:b1;float dx=bx-x,dy=by-y,n=fmaxf(fabsf(dx),fabsf(dy));if(n<1)continue;
  for(int t=0;t<=n;t++)P(rd(x+dx*t/n),rd(y+dy*t/n));}
 for(int y=b1;y<=b3;y++)for(int x=b0;x<=b2;x++)if(x>=X0&&x<=X1&&y>=Y0&&y<=Y1){int e=x==b0||x==b2||y==b1||y==b3;o[y*W+x]=e;m[y*W+x]=e?1:2;}
 if(bord){for(int x=x0;x<=x1;x++){P(x,y0);P(x,y1);}for(int y=y0;y<=y1;y++){P(x0,y);P(x1,y);}}
}
// mejor s: compara paredes; devuelve puntuación F1
float ajusta(unsigned char*f,unsigned char*vis,int*r,float vx,float vy,float*sb,float f1,float f2,float f3){
 static unsigned char o[W*H],m[W*H];float best=-1;
 for(int k=10;k<=197;k++){float s=k/200.f;caja(o,m,r[0],r[1],r[2],r[3],vx,vy,s,f1,f2,f3,0);int tp=0,fp=0,fn=0;
  for(int y=r[1]+1;y<r[3];y++)for(int x=r[0]+1;x<r[2];x++){int i=y*W+x;if(x<0||y<0||x>=W||y>=H||!vis[i]||m[i]!=1)continue;
   if(o[i]){if(f[i])tp++;else fp++;}else if(f[i])fn++;}
  float F=2.f*tp/(2*tp+fp+fn+4)+.0001f*tp; if(F>best){best=F;*sb=s;}}
 return best;}
void curva(unsigned char*f,int*r,float vx,float vy,float f1,float f2,float f3,float*out){
 static unsigned char o[W*H],m[W*H];
 for(int k=0;k<96;k++){float s=.05f+k*.01f;caja(o,m,r[0],r[1],r[2],r[3],vx,vy,s,f1,f2,f3,0);int tp=0,fp=0,fn=0,tot=0;
  for(int y=r[1]+1;y<r[3];y++)for(int x=r[0]+1;x<r[2];x++){int i=y*W+x;if(x<0||y<0||x>=W||y>=H||m[i]!=1)continue;
   if(o[i]){if(f[i])tp++;else fp++;}else if(f[i])fn++;}
  out[k]=2.f*tp/(2*tp+fp+fn+4)+.0001f*tp;}}
