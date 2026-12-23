#include "../../nucleo/paseo.c"
#include <stdlib.h>
#include <time.h>
static double ya(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
int main(int c,char**A){ // carpeta/prefijo n f0 [paso] salida
  habla=c>6;int n=atoi(A[2]);double f0=atof(A[3]);int s=atoi(A[4]);int w=0,h=0;double t0=ya();
  for(int i=0;i<n;i+=s){char q[300];sprintf(q,"%s%02d.ppm",A[1],i);FILE*g=fopen(q,"rb");if(!g)break;int a,b;if(fscanf(g,"P6 %d %d 255",&a,&b)!=2)return 1;fgetc(g);if(!w){w=a;h=b;nuevo(w,h,f0*(w>h?w:h));}if(fread(col,1,w*h*3,g)<1)return 1;fclose(g);for(int k=0;k<w*h;k++)ent[k]=(col[k*3]*77+col[k*3+1]*150+col[k*3+2]*29)>>8;int r=fotograma();if((r&1)&&habla)fprintf(stderr,"cuadro %d clave %d ok %d pistas %d puntos %d f %.1f k %.3f perd %d %.2fs\n",i,nk-1,cam[nk-1].ok,nt,np_,F,K1,perd,ya()-t0);}
  double t1=ya();for(int p=0;acaba(p);p++);camaras();fprintf(stderr,"fin: f %.2f (%.3f) k1 %.4f error %.3f px puntos %d cierres %d · seguir %.1fs acabar %.1fs\n",F,F/(w>h?w:h),K1,sal[2],(int)sal[3],(int)sal[5],t1-t0,ya()-t1);
  FILE*g=fopen(A[5],"w");for(int k=0;k<nk;k++)if(cam[k].ok){double o[3];centro(&cam[k],o);fprintf(g,"%d %d %.6f %.6f %.6f",k,cam[k].cuadro*s,o[0],o[1],o[2]);for(int i=0;i<9;i++)fprintf(g," %.6f",cam[k].R[i]);fprintf(g,"\n");}fclose(g);
  char q[300];sprintf(q,"%s.pts",A[5]);g=fopen(q,"w");int m=nube();for(int i=0;i<m;i++){float*v=nub+i*6;fprintf(g,"%f %f %f %f %f %f\n",v[0],v[1],v[2],v[3],v[4],v[5]);}fclose(g);return 0;}
