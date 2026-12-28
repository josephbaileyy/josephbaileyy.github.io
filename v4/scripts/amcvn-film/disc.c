// A flat disc of gas round one star of a close pair, for the 3D view of AM CVn
// (README.md here). Smoothed particle hydrodynamics in two dimensions with one
// sound speed, as in Murray 1996 (MNRAS 279, 402). gas.py turns the result into maps.
//
//   gcc -O3 -march=native -ffast-math -fopenmp disc.c -o disc -lm
//   ./disc 0.12 0.043 0.0115 18000 80 66 3 1 run 1.1 0.0029
//
// Arguments: mass ratio, sound speed, smoothing length, parcels at the start, orbits to run,
// orbit to start recording at, steps between new parcels at the companion's tip, random seed,
// name of the output, artificial viscosity, time step. Units: the stars' distance, their total
// mass times G, and 2 pi for one orbit. The gas is hotter than the real disc's (a sound speed of
// 0.043 against about 0.015), as such simulations usually are, so its arms open wider. The disc
// starts out nearly round and turns oval by itself from about orbit 45; over the recorded orbits
// its eccentricity averages 0.25, against the 0.04 measured in AM CVn (Roelofs et al. 2006).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define MAXN 200000
static double x[MAXN],y[MAXN],vx[MAXN],vy[MAXN],ax[MAXN],ay[MAXN],rho[MAXN],heat[MAXN];
static int cellOf[MAXN],start[400*400+2],list[MAXN];
static double sx[MAXN],sy[MAXN],su[MAXN],sv[MAXN],sr[MAXN];
int N;double q,c,h,mu,M1,M2,alpha=1.0,mp;
#define G 200
static double lo=-0.8,cw;
static void sortc(){int nc=G*G;memset(start,0,sizeof(int)*(nc+2));
 for(int i=0;i<N;i++){int a=(int)((x[i]-lo)/cw),b=(int)((y[i]-lo)/cw);if(a<0)a=0;if(a>=G)a=G-1;if(b<0)b=0;if(b>=G)b=G-1;cellOf[i]=b*G+a;start[cellOf[i]+1]++;}
 for(int k=0;k<nc;k++)start[k+1]+=start[k];
 static int fill[400*400+2];memcpy(fill,start,sizeof(int)*(nc+1));
 for(int i=0;i<N;i++)list[fill[cellOf[i]]++]=i;
 #pragma omp parallel for
 for(int k=0;k<N;k++){int i=list[k];sx[k]=x[i];sy[k]=y[i];su[k]=vx[i];sv[k]=vy[i];}}
static void forces(double t){
 cw=1.6/G; sortc(); double sig=10/(7*M_PI*h*h),h2=4*h*h; int R=(int)ceil(2*h/cw);
 #pragma omp parallel for schedule(dynamic,256)
 for(int k=0;k<N;k++){int cc=cellOf[list[k]],a=cc%G,b=cc/G;double s=0;
  for(int bb=b-R;bb<=b+R;bb++)if(bb>=0&&bb<G){int l=a-R<0?0:a-R,r=a+R>=G?G-1:a+R;
   for(int j=start[bb*G+l];j<start[bb*G+r+1];j++){double dx=sx[k]-sx[j],dy=sy[k]-sy[j],d2=dx*dx+dy*dy;if(d2<h2){double u=sqrt(d2)/h;s+=u<1?1-1.5*u*u+.75*u*u*u:.25*(2-u)*(2-u)*(2-u);}}}
  sr[k]=mp*sig*s;}
 double p1x=-mu*cos(t),p1y=-mu*sin(t),p2x=(1-mu)*cos(t),p2y=(1-mu)*sin(t);
 #pragma omp parallel for schedule(dynamic,256)
 for(int k=0;k<N;k++){int i=list[k];int cc=cellOf[i],a=cc%G,b=cc/G;double fx=0,fy=0,ht=0;
  for(int bb=b-R;bb<=b+R;bb++)if(bb>=0&&bb<G){int l=a-R<0?0:a-R,r=a+R>=G?G-1:a+R;
   for(int j=start[bb*G+l];j<start[bb*G+r+1];j++)if(j!=k){double dx=sx[k]-sx[j],dy=sy[k]-sy[j],d2=dx*dx+dy*dy;if(d2<h2&&d2>1e-14){double d=sqrt(d2),u=d/h;
     double dw=sig/h*(u<1?-3*u+2.25*u*u:-.75*(2-u)*(2-u))/d;
     double du=su[k]-su[j],dv=sv[k]-sv[j],vr=du*dx+dv*dy,rb=.5*(sr[k]+sr[j]);
     double m=h*vr/(d2+.01*h*h), pi=-alpha*c*m/rb; if(vr<0)pi+=2*m*m/rb*0.5;
     double pr=c*c/sr[k]+c*c/sr[j];
     fx-=mp*(pr+pi)*dw*dx;fy-=mp*(pr+pi)*dw*dy;ht+=.5*mp*pi*dw*vr;}}}
  double d1x=sx[k]-p1x,d1y=sy[k]-p1y,d2x=sx[k]-p2x,d2y=sy[k]-p2y;
  double r1=d1x*d1x+d1y*d1y,r2=d2x*d2x+d2y*d2y+1e-4;r1=M1/(r1*sqrt(r1));r2=M2/(r2*sqrt(r2));
  ax[i]=fx-r1*d1x-r2*d2x;ay[i]=fy-r1*d1y-r2*d2y;heat[i]=ht;rho[i]=sr[k];}}
int main(int n,char**v){
 q=atof(v[1]);c=atof(v[2]);h=atof(v[3]);int N0=atoi(v[4]);double orb=atof(v[5]),rec=atof(v[6]);int inj=atoi(v[7]);srand48(atoi(v[8]));FILE*lc;char nm[200];sprintf(nm,"%s.lc",v[9]);lc=fopen(nm,"w");sprintf(nm,"%s.bin",v[9]);FILE*bin=fopen(nm,"wb");
 if(n>10)alpha=atof(v[10]);
 mu=q/(1+q);M1=1/(1+q);M2=q/(1+q);mp=1.0/N0;N=0;double rin=.075,rout=.47,e0=.06;
 while(N<N0){double r=sqrt(rin*rin+drand48()*(rout*rout-rin*rin)),f=2*M_PI*drand48();if(drand48()>pow(rin/r,.35))continue; double w=sqrt(M1/r);
  x[N]=r*cos(f)-mu;y[N]=r*sin(f);vx[N]=-w*sin(f)*(1-0.0);vy[N]=w*cos(f)-mu; /* seed eccentricity*/ vx[N]+=-e0*w*sin(f)*0;vy[N]+=e0*w*.5*(r/rout);N++;}
 double L=0.3,H=.95;for(int i=0;i<60;i++){double m=(L+H)/2;if(-1/(m*m)+q/((1-m)*(1-m))+(1+q)*(m-mu)>0)H=m;else L=m;}double tip=L-mu;
 double dt=n>11?atof(v[11]):.0034,t=0,T=orb*2*M_PI;long s=0;long lost=0;double snap=2*M_PI/48;double nexts=rec*2*M_PI;
 forces(0);
 while(t<T){
  #pragma omp parallel for
  for(int i=0;i<N;i++){vx[i]+=.5*dt*ax[i];vy[i]+=.5*dt*ay[i];x[i]+=dt*vx[i];y[i]+=dt*vy[i];}
  t+=dt;s++;
  double p1x=-mu*cos(t),p1y=-mu*sin(t),p2x=(1-mu)*cos(t),p2y=(1-mu)*sin(t);
  for(int i=0;i<N;){double a=x[i]-p1x,b=y[i]-p1y,d=x[i]-p2x,e=y[i]-p2y;double r2=a*a+b*b;if(r2<.06*.06||r2>.70*.70+.02||d*d+e*e<.12*.12){N--;x[i]=x[N];y[i]=y[N];vx[i]=vx[N];vy[i]=vy[N];ax[i]=ax[N];ay[i]=ay[N];lost++;}else i++;}
  if(inj&&s%inj==0&&N<MAXN){double X=tip-.01,Y=(drand48()-.5)*.012,C=cos(t),S=sin(t);double u=-.06,w=0; x[N]=X*C-Y*S;y[N]=X*S+Y*C;vx[N]=u*C-w*S-y[N];vy[N]=u*S+w*C+x[N];ax[N]=ay[N]=0;N++;}
  forces(t);
  #pragma omp parallel for
  for(int i=0;i<N;i++){vx[i]+=.5*dt*ax[i];vy[i]+=.5*dt*ay[i];}
  if(s%19==0){double Hh=0,Ho=0,ex=0,ey=0,mm=0;
   for(int i=0;i<N;i++){double X=x[i]+mu*cos(t),Y=y[i]+mu*sin(t),r=sqrt(X*X+Y*Y);Hh+=heat[i];if(r>.2)Ho+=heat[i];if(r>.2&&r<.5){double U=vx[i]-mu*sin(t),V=vy[i]+mu*cos(t);double l=X*V-Y*U;ex+=V*l/M1-X/r;ey+=-U*l/M1-Y/r;mm++;}}
   fprintf(lc,"%.5f %d %.6e %.6e %.5f %.5f\n",t/(2*M_PI),N,Hh/N0,Ho/N0,ex/mm,ey/mm);}
  if(t>=nexts){nexts+=snap;double ex=0,ey=0,mm=0;int k=N;fwrite(&t,8,1,bin);fwrite(&k,4,1,bin);
   for(int i=0;i<N;i++){float o[5]={x[i],y[i],vx[i],vy[i],heat[i]};fwrite(o,4,5,bin);}}
  if(s%50000==0){fprintf(stderr,"%.1f orbits N=%d lost=%ld\n",t/6.2832,N,lost);fflush(lc);}
 }}
