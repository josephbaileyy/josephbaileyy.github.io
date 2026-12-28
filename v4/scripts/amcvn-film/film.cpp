// Draws the film the AM CVn card ends on (js/components/amcvn-finale.js). See README.md here.
//
//   g++ -Ofast -march=native -fopenmp film.cpp -o film
//   ./film film.rgb 1200 700 300 0 300
//
// Arguments: output (raw RGB frames), width, height, frames in the loop, first frame, the one
// after the last. Reads flow.f32, stars.f32 and level.f32, from gas.py. Lengths are in units of
// the distance between the two stars, and the white dwarf is at the origin.
//
// The gas is millions of specks. Each starts in a clump, is carried and sheared by the simulated
// flow for half a loop, fades in and out, and leaves a small round dab of light and shade in one
// of eleven thin layers of the picture. The companion has no surface: it is gas that thins out
// along its own pull, looked through until it hides what is behind it.
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <vector>
#include <algorithm>
#include <omp.h>
using namespace std; typedef float f; typedef unsigned u32;
struct V{f x,y,z;V(f a=0,f b=0,f c=0):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V operator*(V a,f s){return V(a.x*s,a.y*s,a.z*s);} static inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline f dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline f len(V a){return sqrtf(dot(a,a));} static inline V nrm(V a){return a*(1/len(a));}
static inline f mx(f a,f b,f t){return a+(b-a)*t;} static inline V mv(V a,V b,f t){return a+(b-a)*t;}
static inline f cl(f x,f a=0,f b=1){return x<a?a:x>b?b:x;} static inline f ss(f a,f b,f x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
const f PI=3.14159265f,TAU=2*PI;

static f P_CORE,P_SG,P_VC,P_J0,P_J1,P_WIDE,P_W0,P_W1,P_RHO,P_EDGE,P_HALO,P_SHUT,P_R,P_G,P_B,P_FUN,P_MIX,P_DW;
static void knobs(){P_CORE=5.f;P_SG=.88f;P_VC=4.5f;P_J0=.47f;P_J1=.41f;P_WIDE=.35f;P_W0=.046f;P_W1=.0095f;P_RHO=140;P_EDGE=.20f;P_HALO=2.f;P_SHUT=.8f;P_R=.055f;P_G=.20f;P_B=.92f;P_FUN=.30f;P_MIX=.45f;P_DW=6.5f;}

// ---- chance and noise
static inline u32 h3(int x,int y,int z,int s){u32 h=x*374761393u+y*668265263u+z*1274126177u+s*3266489917u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>13);}
struct Rn{unsigned long long s;Rn(u32 a,u32 b){s=((unsigned long long)a<<32|b)*0x9E3779B97F4A7C15ull+0x1234567;u();u();}u32 u(){s^=s>>12;s^=s<<25;s^=s>>27;return (s*0x2545F4914F6CDD1Dull)>>32;}f r(){return (u()>>8)/16777216.f;}f g(){f a=sqrtf(-2*logf(max(r(),1e-7f)));return a*cosf(TAU*r());}};
static const f GX[16]={1,-1,1,-1,1,-1,1,-1,0,0,0,0,1,0,-1,0},GY[16]={1,1,-1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1},GZ[16]={0,0,0,0,1,1,-1,-1,1,1,-1,-1,0,1,0,-1};
static inline f noise(f x,f y,f z,int per,int s){int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z);x-=X;y-=Y;z-=Z;int X1=X+1;if(per){X%=per;if(X<0)X+=per;X1%=per;if(X1<0)X1+=per;}
  f u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
  auto G=[&](int A,int b,int c,f dx){u32 h=h3(A,Y+b,Z+c,s)&15;return GX[h]*(x-dx)+GY[h]*(y-b)+GZ[h]*(z-c);};
  return mx(mx(mx(G(X,0,0,0),G(X1,0,0,1),u),mx(G(X,1,0,0),G(X1,1,0,1),u),v),mx(mx(G(X,0,1,0),G(X1,0,1,1),u),mx(G(X,1,1,0),G(X1,1,1,1),u),v),w);}
static inline f fbm(V p,int o,int s,f g=.5f){f a=1,t=0,n=0;for(int i=0;i<o;i++){t+=a*noise(p.x,p.y,p.z,0,s+i);n+=a;p=p*2.03f+V(3.1f,1.7f,9.2f);a*=g;}return t/n;}

// ---- the two stars. Lengths in units of their distance, white dwarf at the origin, companion at x=1
const f Q=.12f,MU=Q/(1+Q),M1=1/(1+Q);f TIP,LOBE;const f DW=.043f;
static inline f pot(V p){f r1=len(p),r2=len(p-V(1,0,0));return -M1/r1-MU/r2-.5f*((p.x-MU)*(p.x-MU)+p.y*p.y);}
static inline V grad(V p){f r1=len(p);V s=p-V(1,0,0);f r2=len(s);V g=p*(M1/(r1*r1*r1))+s*(MU/(r2*r2*r2));g.x-=p.x-MU;g.y-=p.y;return g;}
static inline V spun(V v,f a){f c=cosf(a),s=sinf(a);return V(c*v.x+s*v.y,c*v.y-s*v.x,v.z);} // fixed axes -> turning with the stars

// ---- the simulated flow: phases, angles from the companion, log radii; how much gas, extra heat, drift out, turn rate
const int SP=48,SA=256,SR=128;vector<f> flow;const f U0=logf(.05f),U1=logf(.70f);
struct Fl{f d,h,vr,w;};
static inline Fl flowAt(f a,f r,f ph){
  a=a/TAU;a-=floorf(a);a*=SA;int a0=(int)a;f fa=a-a0;a0%=SA;int a1=(a0+1)%SA;f x=cl((logf(r)-U0)/(U1-U0),0,.99999f)*(SR-1);int x0=(int)x;f fx=x-x0;
  ph-=floorf(ph);ph*=SP;int p0=(int)ph;f fp=ph-p0;p0%=SP;int p1=(p0+1)%SP;f o[4]={0,0,0,0};
  for(int i=0;i<8;i++){f w=((i&1)?fa:1-fa)*((i&2)?fx:1-fx)*((i&4)?fp:1-fp);const f*q=&flow[4*(((size_t)((i&4)?p1:p0)*SA+((i&1)?a1:a0))*SR+x0+((i&2)?1:0))];for(int k=0;k<4;k++)o[k]+=w*q[k];}
  return {o[0],o[1],o[2],o[3]};}

f SLOW,WCAP; int FR;
static inline f spin(f r){return sqrtf(M1/(r*r*r));}
// one frame's step for a speck in the disc, in axes that turn with the stars
static inline void step(f&a,f&r,f ph,f n){f dt=TAU/FR*SLOW*n;
  auto rate=[&](f A,f R,f&da,f&dr){Fl q=flowAt(A,R,ph);da=min(q.w,WCAP);dr=q.vr;};
  f d1,e1,d2,e2;rate(a,r,d1,e1);rate(a+.5f*dt*d1,max(r+.5f*dt*e1,.03f),d2,e2);a+=dt*d2;r=cl(r+dt*e2,.036f,.75f);}

struct Cam{V eye,right,up,ahead;f foc,cx,cy;f comp;};
static inline bool proj(const Cam&c,V p,f&x,f&y,f&d){V q=p-c.eye;d=dot(q,c.ahead);x=c.cx+c.foc*dot(q,c.right)/d;y=c.cy-c.foc*dot(q,c.up)/d;return true;}
Cam camera(f t,int W,f ss){Cam C;f tilt=69*PI/180,roll=-9*PI/180,away=5.f;C.comp=-.35f+TAU*(t-.249f);
  C.ahead=V(0,sinf(tilt),-cosf(tilt));V rr(1,0,0),uu(0,cosf(tilt),sinf(tilt));C.right=rr*cosf(roll)+uu*sinf(roll);C.up=uu*cosf(roll)-rr*sinf(roll);
  f px=W/480.f*ss;C.foc=196*px*away;C.cx=240*px;C.cy=105*px;C.eye=C.ahead*(-away)+V(cosf(C.comp),sinf(C.comp),0)*MU;return C;}

// ---- colour of a glowing body, linear, brightest channel 1
static V black(f T){T/=100;f r,g,b;if(T<=66){r=255;g=99.47f*logf(T)-161.12f;}else{r=329.7f*powf(T-60,-.1332f);g=288.12f*powf(T-60,-.0755f);}
  b=T>=66?255:T<=19?0:138.52f*logf(T-10)-305.04f;auto l=[](f v){return powf(cl(v/255),2.2f);};return V(l(r),l(g),l(b));}

// ---- specks of the disc
struct Speck{f a,r,z,w,e,i,f0;}; // angle from the companion, radius, height over the thickness, weight at birth
struct Batch{int born;vector<Speck> s;};
int NB,LIFE;size_t PER;
static f winding(f r){return min(spin(r)-1,WCAP);}
static f clumps(f a,f r,f z,int sd){ // how much gas starts here: clumps and threads as large as they are far out, already sheared a little
  static const f pre=.12f*TAU*SLOW,wa=.55f,c1=.55f;
  a-=winding(r)*pre;f s=a/TAU;s-=floorf(s);f u=logf(r);
  f q1=noise(s*18,u*2.9f,z*.35f,18,sd+1),q2=noise(s*18,u*2.9f+7,z*.35f+3,18,sd+2);
  f x=s+wa*q1*.05f,y=u+wa*q2*.33f;x-=floorf(x);
  f t=0,n=0,am=1;static const int m0=(int)14;int m=m0;f k=m0/TAU;static const f g=.63f;static const int O=(int)6;
  for(int o=0;o<O;o++){f v=noise(x*m,y*k,z*(.3f+.12f*o)+5.3f*o,m,sd+10+o);if(o>0)v=mx(v,.42f-1.5f*fabsf(v),c1);t+=am*v;n+=am*am;am*=g;m*=2;k*=2.03f;}
  return t/sqrtf(n);}
static f massAt(f r){return ss(.62f,.40f,r)*ss(DW*.98f,DW*1.3f,r);}
void birth(Batch&b,int id){ // b.born: absolute frame
  b.s.resize(PER);const f a0=logf(DW*1.0f),a1=logf(.64f);const f pw=1.3f,con=9.5f,fl=.04f,VEIL=.30f,VH=3.5f,TOPW=3.6f;
  const f e0=expf(pw*a0),e1=expf(pw*a1);
  #pragma omp parallel for schedule(dynamic,20000)
  for(size_t i=0;i<PER;i++){Rn R(id*7919+13,(u32)i);f u=logf(e0+(e1-e0)*R.r())/pw;f r=expf(u),a=TAU*R.r(),z=R.g();
    f n=clumps(a,r,z,1000+id*50);f w=powf(r,2-pw)*(fl+expf(min(con*n*mx(.30f,1.f,ss(.06f,.15f,r)),TOPW))*.6f);
    // a thin veil of gas well above the rest
    bool veil=R.r()<VEIL;f s=a/TAU; // how far its orbit is from a level circle: gas that starts together strays together
    f e=noise(s*11,u*2.6f+3,z*.2f,11,id*50+1031)+.6f*noise(s*29,u*6.5f+1,z*.3f,29,id*50+1032),in=noise(s*10,u*2.2f+8,z*.15f,10,id*50+1033)+.5f*noise(s*27,u*5.5f+6,z*.2f,27,id*50+1034),ph=noise(s*4,u*1.4f,0,4,id*50+1035);
    static const f EM=.07f,EV=.32f,IM=.022f,IV=.17f;if(veil){z*=VH;w=powf(r,2-pw)*(fl+expf(P_VC*n)*.8f);}
    b.s[i]={a,r,z,w,e*(veil?EV:EM),in*(veil?IV:IM),ph*TAU};}}
void drift(Batch&b,f ph0,f dph,int n){ // n frames on
  #pragma omp parallel for schedule(static)
  for(size_t i=0;i<b.s.size();i++){Speck&q=b.s[i];for(int k=0;k<n;k++)step(q.a,q.r,ph0+dph*k,1);}}

// ---- the stream: paths of gas from the companion's tip, for each moment it may leave
const int TP=24,TY=33;int TA;struct Pt{f x,y,h,z;};vector<Pt> path,over; // h: how hard it is braked; over: the same with no disc in the way
f landing[TP]; // frames from the tip to the disc's edge
f NECK,AFUN; // width at the tip, frames spent in the funnel
void paths(){
  TA=(int)(FR*.95f)+2;path.resize((size_t)TP*TY*TA);NECK=.004f;AFUN=FR*.01f;
  over.resize((size_t)TP*TA);
  for(int p=0;p<TP;p++){f x=TIP-.001f,y=0,vx=-.10f,vy=0;const int SU=48;f dt=TAU/FR*SLOW/SU;for(int a=0;a<TA;a++){if(a>=AFUN)for(int s=0;s<SU;s++){V g=grad(V(x,y,0));f ax=-g.x+2*vy,ay=-g.y-2*vx;vx+=ax*dt;vy+=ay*dt;x+=vx*dt;y+=vy*dt;}over[(size_t)p*TA+a]={x,y,0,0};}}
  #pragma omp parallel for
  for(int p=0;p<TP;p++)for(int k=0;k<TY;k++){f y0=(k/(TY-1.f)*2-1);f x=TIP-.001f,y=y0*NECK,vx=-.10f,vy=0,zs=1;const int SU=24;f dt=TAU/FR*SLOW/SU;f t0=p/(f)TP;
    f mix_=0;
    for(int a=0;a<TA;a++){f hh=0;if(a>=AFUN)for(int s=0;s<SU;s++){V g=grad(V(x,y,0));f r=sqrtf(x*x+y*y),A=atan2f(y,x);f ph=t0+(a+s/(f)SU)/FR;Fl q=flowAt(A,r,ph);
          f ur=q.vr,ut=min(q.w,WCAP*3)*r;f ux=(x*ur-y*ut)/r,uy=(y*ur+x*ut)/r;f k_=26.f*(powf(max(q.d,0.f),1.3f)*ss(.60f,.50f,r)+.5f*ss(P_J0,P_J1,r));mix_=max(mix_,ss(.0f,1.f,k_*.08f));
          f ax=-g.x+2*vy-k_*(vx-ux),ay=-g.y-2*vx-k_*(vy-uy);hh+=k_*((vx-ux)*(vx-ux)+(vy-uy)*(vy-uy))/SU;
          vx+=ax*dt;vy+=ay*dt;x+=vx*dt;y+=vy*dt;r=sqrtf(x*x+y*y);if(r<.05f){x*=.05f/r;y*=.05f/r;}}
      path[((size_t)p*TY+k)*TA+a]={x,y,hh,mix_};}}
  f raw[TP];for(int p=0;p<TP;p++){f s0=0,s1=0;for(int a=0;a<min(TA,140);a++){const Pt&o=path[((size_t)p*TY+TY/2)*TA+a];Fl q=flowAt(atan2f(o.y,o.x),hypotf(o.x,o.y),p/(f)TP+a/(f)FR);f h=o.h*cl(q.d*1.5f);h*=h;s0+=h;s1+=h*a;}raw[p]=s1/max(s0,1e-6f);}
  for(int p=0;p<TP;p++)landing[p]=.25f*raw[(p+TP-1)%TP]+.5f*raw[p]+.25f*raw[(p+1)%TP];}

static inline f landAt(f launch){launch-=floorf(launch);launch*=TP;int p=(int)launch;f u=launch-p;return mx(landing[p%TP],landing[(p+1)%TP],u);}
static inline f launched(f when){f l=when-.30f;for(int i=0;i<4;i++)l=when-landAt(l)/FR;return l;} // when gas landing now left the tip
static inline Pt overAt(f launch,f age){launch-=floorf(launch);launch*=TP;int p0=(int)launch;f fp=launch-p0;p0%=TP;int p1=(p0+1)%TP;age=cl(age,0,TA-1.001f);int a0=(int)age;f fa=age-a0;Pt o={0,0,0,0};
  for(int i=0;i<4;i++){f w=((i&1)?fp:1-fp)*((i&2)?fa:1-fa);const Pt&q=over[(size_t)((i&1)?p1:p0)*TA+a0+((i&2)?1:0)];o.x+=w*q.x;o.y+=w*q.y;}return o;}
static inline Pt pathAt(f launch,f y0,f age){launch-=floorf(launch);launch*=TP;int p0=(int)launch;f fp=launch-p0;p0%=TP;int p1=(p0+1)%TP;f k=(cl(y0,-1,1)*.5f+.5f)*(TY-1.001f);int k0=(int)k;f fk=k-k0;age=cl(age,0,TA-1.001f);int a0=(int)age;f fa=age-a0;Pt o={0,0,0,0};
  for(int i=0;i<8;i++){f w=((i&1)?fp:1-fp)*((i&2)?fk:1-fk)*((i&4)?fa:1-fa);const Pt&q=path[((size_t)((i&1)?p1:p0)*TY+k0+((i&2)?1:0))*TA+a0+((i&4)?1:0)];o.x+=w*q.x;o.y+=w*q.y;o.h+=w*q.h;o.z+=w*q.z;}return o;}
vector<f> neckR; // radius of the companion's surface about its axis, from the tip inwards
const f FUNX=.17f;
void nozzle(){neckR.resize(65);for(int i=0;i<=64;i++){f x=TIP+FUNX*i/64;f lo=0,hi=.3f;for(int k=0;k<30;k++){f m=(lo+hi)/2;if(pot(V(x,0,m))<LOBE)lo=m;else hi=m;}neckR[i]=lo;}}
static inline f neckAt(f x){f u=cl((x-TIP)/FUNX,0,.9999f)*64;int i=(int)u;return mx(neckR[i],neckR[i+1],u-i);}

// ---- the companion: a star with no hard edge, its gas thinning out along its own pull
static f SHINE=1; // how brightly the disc lights the companion just now
struct Star{vector<V> c;vector<f> a,d;int x0,y0,x1,y1;};
static void surface(V p,f t,V&col,f&puff){ // brightness and colour of its gas at p
  V s=(p-V(1,0,0))*5.f;f tip=len(p-V(TIP,0,0));
  static const f MOT=.52f,GR=.27f,TB=2750,TD=2500,STR=.35f;
  f v[2];for(int k=0;k<2;k++){f th=TAU*t+k*PI;V m(.22f*cosf(th),.22f*sinf(th),0); // two slow drifts, taking turns
    int sd=400+k*60;V w(fbm(s*1.3f+m,3,sd+1),fbm(s*1.3f+V(5,2,1)-m,3,sd+4),fbm(s*1.3f+V(1,7,3)+m,3,sd+7));
    f big=fbm(s*1.5f+w*1.6f,5,sd+10,.6f);f fine=fbm(s*9.f+w*2.2f+m*2.f,4,sd+20,.68f);v[k]=MOT*big*2.2f+GR*fine*2.4f;}
  f wt=.5f+.5f*cosf(TAU*t*1.f);f nv=(v[0]*wt+v[1]*(1-wt))/sqrtf(wt*wt+(1-wt)*(1-wt));
  // near the tip the gas is combed towards it
  f ph=atan2f(p.z,p.y)/TAU;ph-=floorf(ph);f near_=ss(.19f,.03f,tip);
  f fib=noise(ph*30,tip*7+2*sinf(TAU*t)*.1f,0,30,501)+.7f*noise(ph*62,tip*12,3,62,502)+.5f*noise(ph*130,tip*17,5,130,503);
  nv=mx(nv,nv*.5f+STR*fib,near_);
  V n=nrm(grad(p));f r2=dot(p,p);f mu_=-dot(n,p)/sqrtf(r2);f lit=ss(-.25f,.95f,mu_)*(.30f/r2);
  f T4=powf(TB,4)+powf(TD,4)*6.f*lit*SHINE;f T=powf(T4,.25f)*expf(.34f*nv);
  col=black(cl(T,1500,14000))*powf(T/TB,2.6f);puff=nv;}
void star(const Cam&C,f t,int W,int H,Star&S){
  S.c.assign((size_t)W*H,V());S.a.assign((size_t)W*H,0);S.d.assign((size_t)W*H,1e9f);
  f ca=C.comp;f X,Y,D;V mid=V(.98f*cosf(ca),.98f*sinf(ca),0);proj(C,mid,X,Y,D);f R=.47f*C.foc/D;
  S.x0=max(0,(int)(X-R));S.x1=min(W,(int)(X+R)+1);S.y0=max(0,(int)(Y-R));S.y1=min(H,(int)(Y+R)+1);
  const f HH=.0075f,expo=1.35f,corona=.011f;const V warm(1.f,.42f,.17f);
  #pragma omp parallel for schedule(dynamic,2)
  for(int y=S.y0;y<S.y1;y++)for(int x=S.x0;x<S.x1;x++){
    V d=nrm(C.ahead*C.foc+C.right*(x+.5f-C.cx)+C.up*(C.cy-(y+.5f)));V o=spun(C.eye,ca),e=spun(d,ca);V m(1,0,0);
    f b=dot(m-o,e);V cp=o+e*b-m;f r2=dot(cp,cp),RR=.44f*.44f;if(r2>RR)continue;f hw=sqrtf(RR-r2),tt=b-hw,end=b+hw;
    f tau=0;V col;f dd=0;V pos;f dep=0;f halo=0;
    for(int i=0;i<600&&tt<end&&tau<7;i++){V p=o+e*tt;
      f sideH=ss(TIP-.10f,TIP+.16f,p.x);V g=grad(p);f gl=max(len(g),.6f);
      // how far outside the star: from its own surface, or from the neck of gas leaving its tip
      f d1=(pot(p)-LOBE)/gl;if(p.x<TIP+.02f)d1=max(d1,0.f)+1.4f*(TIP+.02f-p.x)*(TIP+.02f-p.x)/.03f+(p.x<TIP?1.5f*(TIP-p.x):0.f);
      f nw=P_W0*mx(1.f,.45f,ss(TIP+.03f,TIP-.10f,p.x)),d2=sqrtf(p.y*p.y+p.z*p.z)*1.f-nw*.62f;d2=max(d2,-.004f)+max(p.x-TIP-.05f,0.f)*.8f;
      const f K_=.022f;f hh_=cl(.5f+.5f*(d1-d2)/K_);f ph=mx(d1,d2,hh_)-K_*hh_*(1-hh_);f side=p.x>TIP+.02f?1.f:expf(-powf((TIP+.02f-p.x)/.0085f,1.f))*ss(TIP-.16f,TIP-.08f,p.x);
      V s=nrm(p-m);f hair=1+.45f*noise(s.x*17,s.y*17,s.z*17,0,77)+.35f*noise(s.x*41,s.y*41,s.z*41,0,78);
      f h=HH/2.7f*max(hair,.3f)*(1+1.2f*ss(TIP+.10f,TIP,p.x));f step=cl(max(.28f*h,.45f*(ph-4*h)),.0008f,.03f);
      f rho=(ph<0?expf(min(-ph/h,5.f)):expf(-ph/h))*side*P_RHO;
      halo+=step*sideH*(expf(-max(ph,0.f)/corona)+P_WIDE*expf(-max(ph,0.f)/(corona*4)));
      if(rho>1e-3f){f dt=rho*step;f k=expf(-tau)*(1-expf(-dt));dd+=k*tt;pos=pos+p*k;dep+=k*ss(3.5f*h,-1.5f*h,ph);tau+=dt;}
      tt+=step;}
    f A=1-expf(-tau);size_t i=(size_t)y*W+x;halo*=ss(RR,RR*.12f,r2);
    if(A>.004f){V sc;f pf;surface(pos*(1/A),t,sc,pf);f u=dep/A;f lim=mx(P_EDGE,1.f,u);col=sc*V(powf(lim,.45f),powf(lim,1.25f)*P_SG,powf(lim,2.0f))*(A*expo);}
    S.c[i]=col+warm*(halo*P_HALO)*(1-A);S.a[i]=A;if(A>.02f)S.d[i]=dd/A;}
}

// ---- where the light of the middle gets to
const int LA=512,LR=160,LS=28;const f LU0=logf(.03f),LU1=logf(.72f),SMAX=.17f;vector<f> shade;
static inline f shadeAt(f a,f r,f z){f x=a/TAU;x-=floorf(x);x*=LA;int x0=(int)x;f fx=x-x0;x0%=LA;int x1=(x0+1)%LA;f u=cl((logf(r)-LU0)/(LU1-LU0),0,.9999f)*(LR-1);int u0=(int)u;f fu=u-u0;f s=cl((z/r/SMAX)*.5f+.5f,0,.9999f)*(LS-1);int s0=(int)s;f fs=s-s0;f o=0;
  for(int i=0;i<8;i++)o+=((i&1)?fx:1-fx)*((i&2)?fu:1-fu)*((i&4)?fs:1-fs)*shade[((size_t)((i&1)?x1:x0)*LR+u0+((i&2)?1:0))*LS+s0+((i&4)?1:0)];return o;}
static f thick(f r){static const f h=.005f;return h*powf(r/.4f,1.15f)+.0008f;}
static const f ZE[]={.024f,.0155f,.0105f,.0068f,.0025f,-.0025f,-.0068f,-.0105f,-.0155f,-.024f};const int NL=11;
static inline int layerOf(f z){int l=0;while(l<NL-1&&z<ZE[l])l++;return l;}
struct Dot{f x,y;f r,g,b,k;int l;}; // place, light, how much it hides, layer

// a soft round dab, three pixels wide
static inline void splat(const Dot&d,f*L,int w){int x=(int)(d.x+.5f),y=(int)(d.y+.5f);f u=d.x-x,v=d.y-y;f a[3]={.5f*(.5f-u)*(.5f-u),.75f-u*u,.5f*(.5f+u)*(.5f+u)},b[3]={.5f*(.5f-v)*(.5f-v),.75f-v*v,.5f*(.5f+v)*(.5f+v)};
  for(int j=0;j<3;j++){f*o=L+((size_t)(y+j-1)*w+x-1)*4;for(int i=0;i<3;i++){f k=a[i]*b[j];o[i*4]+=k*d.r;o[i*4+1]+=k*d.g;o[i*4+2]+=k*d.b;o[i*4+3]+=k*d.k;}}}

vector<Batch> B;
void ready(int fr){ // brings every batch to frame fr
  for(int b=0;b<NB;b++){int born=b*FR/NB;int age=((fr-born)%FR+FR)%FR;Batch&q=B[b];
    if(age>=LIFE){q.s.clear();q.born=-1;continue;}
    auto ph=[&](int F_){return (F_+.5f)/FR-.249f+.28f;};
    if(q.born<0||q.born>age||q.s.empty()){birth(q,b);q.born=0;}
    if(q.born<age){drift(q,ph(born+q.born),1.f/FR,age-q.born);q.born=age;}}}

int main(int n,char**v){
  int W=atoi(v[2]),H=atoi(v[3]);FR=atoi(v[4]);int f0=atoi(v[5]),f1=atoi(v[6]);
  knobs();SLOW=.5f;WCAP=spin(.11f)-1;NB=(int)8;LIFE=(int)(FR*.5f);PER=(size_t)(6*1e6);
  {f lo=.3,hi=.95;for(int i=0;i<60;i++){f x=(lo+hi)/2;V g=grad(V(x,0,0));if(g.x>0)lo=x;else hi=x;}TIP=lo;LOBE=pot(V(TIP,0,0));}
  flow.resize((size_t)SP*SA*SR*4);FILE*q=fopen("flow.f32","rb");if(!q||fread(flow.data(),4,flow.size(),q)!=flow.size()){fprintf(stderr,"flow\n");return 1;}fclose(q);
  vector<f> levels,st;q=fopen("level.f32","rb");f b5[5];if(q){while(fread(b5,4,1,q)==1)levels.push_back(b5[0]);fclose(q);}q=fopen("stars.f32","rb");if(q){while(fread(b5,4,5,q)==5)st.insert(st.end(),b5,b5+5);fclose(q);}
  nozzle();paths();fprintf(stderr,"tip %.3f\n",TIP);
  const f SS=2;const int w2=(int)(W*SS),h2=(int)(H*SS);const size_t A2=(size_t)w2*h2;FILE*out=fopen(v[1],"wb");B.resize(NB);for(auto&b:B)b.born=-1;
  const int NT=omp_get_max_threads();vector<f> lay((size_t)NL*2*A2*4);shade.resize((size_t)LA*LR*LS);
  const size_t NS=(size_t)(4*1e6);vector<vector<Dot>> dots(NT*NT);const int BANDS=NT*8;vector<vector<Dot>> bd((size_t)NT*BANDS);
  vector<V> sky((size_t)W*H);
  { const f px=W/480.f;
    #pragma omp parallel for
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){V p(x/(f)W*3.2f,y/(f)W*3.2f,.5f);V w(fbm(p*.8f+V(2,3,1),4,61),fbm(p*.8f+V(7,1,4),4,65),0);f a=fbm(p*.9f+w*1.6f+V(4,1,0),6,71,.55f),b=fbm(p*.8f+w*1.3f+V(1,8,3),6,81,.55f);
      f ha=ss(-.10f,.55f,a),hb=ss(-.05f,.55f,b);sky[(size_t)y*W+x]=V(.0010f,.0012f,.0022f)+(V(.0060f,.0095f,.0230f)*(ha*ha)+V(.0170f,.0068f,.0060f)*(hb*hb))*1.2f;}
    auto spot=[&](f X,f Y,V c,f s){int R=(int)ceilf(4*s)+1;for(int y=max(0,(int)Y-R);y<min(H,(int)Y+R+1);y++)for(int x=max(0,(int)X-R);x<min(W,(int)X+R+1);x++){f d=((x+.5f-X)*(x+.5f-X)+(y+.5f-Y)*(y+.5f-Y))/(2*s*s);sky[(size_t)y*W+x]=sky[(size_t)y*W+x]+c*expf(-d);}};
    Rn R(5,9);for(int i=0;i<(int)9000;i++){f X=R.r()*W,Y=R.r()*H,m=min(.022f*powf(max(R.r(),.0006f),-.60f),1.1f),k=R.r();V c=k<.5f?mv(V(1,.62f,.38f),V(1,.93f,.85f),k*2):mv(V(1,.95f,.92f),V(.58f,.75f,1),k*2-1);spot(X,Y,c*m,(.30f+.10f*sqrtf(m))*px/2.5f*1.35f);}
    for(size_t i=0;i+4<st.size();i+=5){f X=(st[i]*.86f+.07f)*W,Y=st[i+1]*H,fl=(st[i+2]+st[i+3]+st[i+4])/3;if(hypotf(X/W-.21f*.86f-.07f,(Y/H-.256f)*.58f)<.02f)continue;V c(st[i+2],st[i+3],st[i+4]);c=c*(1/fl);c=V(powf(c.x,2.2f),powf(c.y,2.2f),powf(c.z,2.2f));spot(X,Y,c*(.7f*powf(fl/26.f,2.2f)),.62f*px/2.5f+.16f*powf(fl/20,.5f));}
  }
  for(int fr=f0;fr<f1;fr++){double T0=omp_get_wtime();ready(fr);double T1=omp_get_wtime();
    const f t=(fr+.5f)/FR,ph=t-.249f+.28f;Cam C=camera(t,W,SS);auto level=[&](f x){x-=floorf(x);return levels.empty()?0.f:levels[min((size_t)(x*levels.size()),levels.size()-1)];};
    const f lev=powf(level(t),1.25f),toSpot=ss(.44f,.55f,t)*(1-ss(.95f,.99f,t)),byDisc=lev*(1-toSpot),bySpot=lev*toSpot; // first peak: the squeezed disc. second: the stream landing deep
    const f lv=.27f+1.0f*(byDisc+.74f*bySpot),sp=.22f+2.9f*bySpot;double lit_=0,litS=0;
    const f la0=launched(t);const Pt spot=pathAt(la0,0,landAt(la0));
    SHINE=.72f+.5f*(levels.empty()?.5f:levels[min((size_t)(t*levels.size()),levels.size()-1)]);Star S;star(C,t,w2,h2,S);double T2=omp_get_wtime();
    // how much gas the middle's light has passed on its way out
    {vector<vector<f>> g(NT,vector<f>());
      #pragma omp parallel
      {int me=omp_get_thread_num();auto&G=g[me];G.assign(shade.size(),0);
        for(int b=0;b<NB;b++)if(B[b].born>=0){f win=sinf(PI*(B[b].born+.5f)/LIFE);win*=win;const auto&s=B[b].s;
          #pragma omp for schedule(static)
          for(size_t i=0;i<s.size();i+=3){const Speck&p=s[i];if(p.r<.035f)continue;f z=p.z*thick(p.r);f m=p.w*win*massAt(p.r);int a=(int)((p.a/TAU-floorf(p.a/TAU))*LA)%LA;int u=(int)(cl((logf(p.r)-LU0)/(LU1-LU0),0,.9999f)*(LR-1)+.5f);f s_=(z/p.r/SMAX)*.5f+.5f;if(s_<0||s_>=1)continue;int k=(int)(s_*(LS-1)+.5f);G[((size_t)a*LR+u)*LS+k]+=m;}}}
      const f dA=TAU/LA,dU=(LU1-LU0)/(LR-1),dS=2*SMAX/(LS-1);const f per=3.f*TAU/PER*.9f;
      #pragma omp parallel for
      for(int a=0;a<LA;a++)for(int k=0;k<LS;k++){f tau=0;for(int u=0;u<LR;u++){size_t i=((size_t)a*LR+u)*LS+k;f m=0;for(auto&G:g)m+=G[i];f r=expf(LU0+u*dU);f here=m*per/(dA*dS*r*r);tau+=.5f*here;shade[i]=expf(-tau);tau+=.5f*here;}}}
    double T3=omp_get_wtime();
    // light and place of every speck, sorted into bands of the picture
    for(auto&d:bd)d.clear();
    const f AREA=(C.foc/5.f);const f A_=AREA*AREA; // pixels to one unit squared
    const f KAP=.01f*TAU*A_/PER,ownK=5.5f,fall=1.05f,sct=.085f,gd=1.f,kh=1.5f+4.f*byDisc,cast=.012f*sp;
    #pragma omp parallel reduction(+:lit_,litS)
    {int me=omp_get_thread_num();auto put=[&](V p,V c,f k){f x,y,d;proj(C,p,x,y,d);if(!(x>3&&y>3&&x<w2-4&&y<h2-4))return;size_t i=(size_t)(int)y*w2+(int)x;int back=d>S.d[i]?1:0;if(S.d[i]>1e8f)back=(d>len(C.eye-V(cosf(C.comp),sinf(C.comp),0)))?1:0;
        int l=layerOf(p.z)+back*NL;bd[(size_t)me*BANDS+min(BANDS-1,(int)(y*BANDS/h2))].push_back({x-.5f,y-.5f,c.x,c.y,c.z,k,l});};
      for(int b=0;b<NB;b++)if(B[b].born>=0){f win=sinf(PI*(B[b].born+.5f)/LIFE);win*=win;win*=2.f/(NB*(LIFE/(f)FR));const auto&s=B[b].s;
        #pragma omp for schedule(static)
        for(size_t i=0;i<s.size();i++){const Speck&p=s[i];f r=p.r;f m=massAt(r);if(m<1e-3f)continue;Fl fl=flowAt(p.a,r,ph);f g=powf(cl(fl.d,0,2.2f),gd);f inn=ss(.17f,.09f,r);g=mx(g,.9f,inn);
          f w=p.w*win*m*g;if(w<1e-5f)continue;f jit=(h3((int)i,b,fr,3)&65535)/65536.f-.5f;f sh=jit*TAU/FR*P_SHUT;
          f a=p.a+min(fl.w,WCAP)*SLOW*sh,A=a+C.comp+sh;f hz=thick(r);f z=p.z*hz;f turn=min(fl.w,WCAP)*SLOW+SLOW,th=p.f0+turn*TAU*((B[b].born+.5f)/FR+jit*P_SHUT/FR),out_=ss(.12f,.34f,r);
          {f sn=sinf(th),cs=cosf(th);z+=r*p.i*out_*cosf(th+1.f);r*=1+p.e*out_*sn;A+=2*p.e*out_*cs;}
          f li=shadeAt(p.a,r,z);f hot=cl(fl.h*ss(.12f,.2f,r),0,1.5f);
          f heat=powf(r/.06f,-.62f)*(1+.25f*hot);
          V tint=mv(V(P_R,P_G,P_B),V(.80f,.89f,1.f),ss(.12f,.75f,heat));
          f e=lv*(ownK*powf(r/.2f,-fall)*(1+P_CORE*expf(-r*r/.0095f))*(1+kh*hot)*(.45f+.55f*li)+sct/(r*r+.0009f)*li*.35f);
          f dx=r*cosf(p.a)-spot.x,dy=r*sinf(p.a)-spot.y,near_=cast/(dx*dx+dy*dy+.0016f); // the spot lights the gas round it
          f k=KAP*w;V c=tint*e+V(.62f,.80f,1.f)*near_;lit_+=c.y*k;put(V(r*cosf(A),r*sinf(A),z),c*k,k*.9f);}}
      // the stream
      const f KS=2.f*A_*.012f/NS;const f sl=1.0f,hk=.8f;
      #pragma omp for schedule(static)
      for(size_t i=0;i<NS;i++){Rn R(77,(u32)i);f la=R.r();f age=t-la;age-=floorf(age);f jit=(h3((int)i,5,fr,3)&65535)/65536.f-.5f;f ag=age*FR+jit*P_SHUT;if(ag>=TA-1||ag<0)continue;
        f y0=R.g()*.5f,z0=R.g()*.5f;f fa=ag/(TA-1);
        f rr=sqrtf(y0*y0+z0*z0),an=atan2f(z0,y0)/TAU;an-=floorf(an);
        f n_=noise(an*7,rr*2.5f,la*9,7,601)+.7f*noise(an*17,rr*4,la*20,17,602)+.5f*noise(an*41,rr*7,la*38,41,603);f w=expf(2.2f*n_)*.7f;
        V p;V c;f wt=1;
        Pt q=pathAt(la,0,ag);
        const V tipC=mv(V(1.f,.66f,.36f),V(1.f,.52f,.22f),.5f);
        if(ag<AFUN){f s_=1-ag/AFUN;f x=TIP+FUNX*powf(s_,1.35f);f R0=max(neckAt(x)*(1.f+.06f*rr),P_W0*rr);p=V(x,R0*cosf(an*TAU),R0*sinf(an*TAU));wt=ss(1.f,.45f,s_)*mx(1.f,P_FUN,ss(0.f,.5f,s_));c=tipC;}
        else{f since=(ag-AFUN)/FR;f nar=mx(P_W0,P_W1,powf(ss(-.12f,.20f,since)*1.f,.8f)),nar0=mx(P_W0,P_W1,powf(ss(-.12f,.20f,0),.8f));nar*=P_W0/nar0;nar*=1+2.2f*q.z;
          f fr_=ss(.02f,.22f,since);f nx=noise(la*22,since*6,an*3,0,611)+.6f*noise(la*47,since*13,an*4,0,613),nz=noise(la*22+4,since*6,an*3+3,0,612);
          f o1=nar*rr*cosf(an*TAU)+P_W1*1.6f*fr_*nx,o2=nar*rr*sinf(an*TAU)+P_W1*1.3f*fr_*nz;Pt q2=pathAt(la,0,ag+1);f dx=q2.x-q.x,dy=q2.y-q.y,dl=max(hypotf(dx,dy),1e-5f);if(ag+1>=TA-1)dl=1e9f;
          p=V(q.x-dy/dl*o1,q.y+dx/dl*o1,o2);if(q.z>0)p.z=mx(p.z,z0*2.f*thick(sqrtf(q.x*q.x+q.y*q.y)),q.z);
          {f u=max(ss(.02f,.34f,since),q.z);c=u<.5f?mv(tipC,V(1.f,.80f,.72f),u*2):mv(V(1.f,.80f,.72f),V(.34f,.57f,1.f),u*2-1);}wt=mx(1.f,P_MIX,q.z)*ss(.80f,.30f,fa);}
        f k=KS*w*wt;f e=sl*(1+hk*q.h);f A=C.comp+jit*TAU/FR*P_SHUT;f cs=cosf(A),sn=sinf(A);put(V(p.x*cs-p.y*sn,p.x*sn+p.y*cs,p.z),c*(e*k),k*.35f);}
      // where the stream crashes into the disc: a hot spot, gas splashing on from it, and some skimming over the edge
      const size_t NC=(size_t)(3.f*1e6);const f KC=1.f*A_*.00030f/NC;
      #pragma omp for schedule(static)
      for(size_t i=0;i<NC;i++){int kind=i%10<4?0:i%10<8?1:2;const int turns=kind==0?50:kind==1?10:12;const f life=1.f/turns;
        Rn R0(91,(u32)i);f jit=(h3((int)i,6,fr,3)&65535)/65536.f-.5f;f ph0=R0.r();f x_=(t+jit*P_SHUT/FR)*turns+ph0;int lap=((int)floorf(x_)%turns+turns)%turns;f u=x_-floorf(x_),age=u*life,born=t-age;
        Rn R((u32)i,(u32)lap+7);f g1=R.g(),g2=R.g(),g3=R.g(),q1=R.r();f la=launched(born),A0=landAt(la);V p;V c;f w=1;
        if(kind==0){f on=q1<.6f?.7f*g1:-3.2f*logf(max(R.r(),1e-3f));Pt q=pathAt(la,0,A0+on);f wide=R.r()<.55f?.0032f:.0085f;p=V(q.x+R.g()*wide,q.y+g2*wide,g3*wide*.9f);c=V(.86f,.93f,1.f);w=3.2f*(on>1?expf(-on*.10f):1.f);}
        else if(kind==1){f sp_=.45f+.75f*q1;Pt q=pathAt(la,0,A0+age*FR*sp_);f r=max(hypotf(q.x,q.y),.05f),o=g1*(.004f+.022f*u);f hi=(.003f+.026f*ss(0.f,.6f,u))*(.35f+.65f*fabsf(g2))*(g3>0?1:-1);
          f n_=noise(born*46,o*70,hi*60,0,701)+.7f*noise(born*95+3,o*150,hi*120,0,702);p=V(q.x*(1+o/r),q.y*(1+o/r),hi);w=1.7f*expf(2.6f*n_)*powf(1-u,1.6f)*ss(0.f,.05f,u);c=mv(V(.82f,.91f,1.f),V(.30f,.52f,1.f),ss(0.f,.7f,u));}
        else{Pt q=overAt(la,A0-2+age*FR),b=pathAt(la,0,A0-2+age*FR);f in=ss(0.f,.12f,u);q.x=mx(b.x,q.x,in);q.y=mx(b.y,q.y,in);f r=max(hypotf(q.x,q.y),.05f);f off=g1*.006f;f n_=noise(born*60,off*260,g3,0,711)+.6f*noise(born*130,off*420,g3,0,712);
          p=V(q.x*(1+off/r),q.y*(1+off/r),(g3>0?1:-1)*(2.6f+.5f*fabsf(g2))*thick(r)*ss(0.f,.10f,u));w=1.0f*expf(2.2f*n_)*ss(0.f,.08f,u)*powf(1-u,1.3f)*ss(.10f,.18f,r);c=mv(V(.74f,.86f,1.f),V(.42f,.63f,1.f),u);}
        f A=C.comp+jit*TAU/FR*P_SHUT,cs=cosf(A),sn=sinf(A);f e=sp*(kind==2?.6f:1.f)*30.f;litS+=c.y*w*KC*e;put(V(p.x*cs-p.y*sn,p.x*sn+p.y*cs,p.z),c*(w*KC*e),w*KC*.35f);}
    }
    double T4=omp_get_wtime();
    memset(lay.data(),0,lay.size()*4);
    #pragma omp parallel for schedule(dynamic,1)
    for(int half=0;half<BANDS;half+=2)for(int m=0;m<NT;m++)for(const Dot&d:bd[(size_t)m*BANDS+half]){splat(d,&lay[(size_t)d.l*A2*4],w2);}
    #pragma omp parallel for schedule(dynamic,1)
    for(int half=1;half<BANDS;half+=2)for(int m=0;m<NT;m++)for(const Dot&d:bd[(size_t)m*BANDS+half]){splat(d,&lay[(size_t)d.l*A2*4],w2);}
    // gas high above the rest is thin and far apart: smooth it
    for(int half=0;half<2;half++)for(int l=0;l<NL;l++){int e=min(l,NL-1-l);int rad=e==0?5:e==1?3:e==2?2:e==3?1:0;if(!rad)continue;f*L=&lay[(size_t)(half*NL+l)*A2*4];
      for(int pass=0;pass<2;pass++){
        #pragma omp parallel
        {vector<f> b(4*max(w2,h2));
          #pragma omp for schedule(static)
          for(int y=0;y<h2;y++){f*o=L+(size_t)y*w2*4;f s[4]={0,0,0,0};bool any=false;for(int x=0;x<w2*4;x+=4)if(o[x+3]>0){any=true;break;}if(!any)continue;for(int x=-rad;x<w2;x++){for(int k=0;k<4;k++){if(x+rad<w2)s[k]+=o[(x+rad)*4+k];if(x-rad-1>=0)s[k]-=o[(x-rad-1)*4+k];if(x>=0)b[x*4+k]=max(s[k],0.f)/(2*rad+1);}}memcpy(o,b.data(),w2*16);}
          #pragma omp for schedule(static)
          for(int x0=0;x0<w2;x0+=16){vector<f> c((size_t)h2*64);f s[64]={0};int n4=min(16,w2-x0)*4;for(int y=-rad;y<h2;y++){const f*in=y+rad<h2?L+((size_t)(y+rad)*w2+x0)*4:0,*ou=y-rad-1>=0?L+((size_t)(y-rad-1)*w2+x0)*4:0;for(int k=0;k<n4;k++){if(in)s[k]+=in[k];if(ou)s[k]-=ou[k];}if(y>=0)for(int k=0;k<n4;k++)c[(size_t)y*64+k]=max(s[k],0.f)/(2*rad+1);}
            for(int y=0;y<h2;y++)memcpy(L+((size_t)y*w2+x0)*4,&c[(size_t)y*64],n4*4);}}}}
    // put the layers together, front to back
    vector<V> img((size_t)W*H);const f thr=1/(SS*SS);f wx,wy,wd;proj(C,V(),wx,wy,wd);const f wr=DW*C.foc/wd;
    #pragma omp parallel for schedule(dynamic,4)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){V sum;
      for(int yy=0;yy<SS;yy++)for(int xx=0;xx<SS;xx++){int X=(int)(x*SS)+xx,Y=(int)(y*SS)+yy;size_t i=(size_t)Y*w2+X;f tr=1;V c;
        auto lays=[&](int from){for(int l=0;l<NL;l++){if(l==NL/2&&from){f q=hypotf(X+.5f-wx,Y+.5f-wy);if(q<wr+1.5f*SS){f in=ss(wr+1.5f*SS,wr-3.f*SS,q);f u=min(q/wr,1.f);c=c+V(.80f,.90f,1.f)*(P_DW*in*tr*(.30f+.70f*sqrtf(1-u*u)));tr*=1-in;}}
            const f*o=&lay[((size_t)(from+l)*A2+i)*4];f k=o[3];if(k<1e-7f&&o[0]<=0)continue;f a=1-expf(-k);f s=k>1e-4f?a/k:1;c=c+V(o[0],o[1],o[2])*(tr*s);tr*=1-a;}};
        lays(0);c=c+S.c[i]*tr;tr*=1-S.a[i];lays(NL);
        c=c+sky[(size_t)y*W+x]*powf(tr,30.f);f m=max(c.x,max(c.y,c.z));sum=sum+c*(1/(1+m*.25f));}
      sum=sum*thr;f m=max(sum.x,max(sum.y,sum.z));img[(size_t)y*W+x]=sum*(1/max(1-m*.25f,.02f));}
    double T5=omp_get_wtime();
    { int hw=W/2,hh=H/2;const f px=W/480.f;vector<V> sm((size_t)hw*hh);
      #pragma omp parallel for
      for(int y=0;y<hh;y++)for(int x=0;x<hw;x++)sm[(size_t)y*hw+x]=(img[(size_t)2*y*W+2*x]+img[(size_t)2*y*W+2*x+1]+img[(size_t)(2*y+1)*W+2*x]+img[(size_t)(2*y+1)*W+2*x+1])*.25f;
      vector<V> glow(sm.size()),cur=sm;f sg[5]={1.3f,4,12,36,100},wt[5]={.10f,.07f,.055f,.06f,.05f};f have=0;
      for(int l=0;l<5;l++){f s=sg[l]*px/2.5f;f add=sqrtf(max(s*s-have*have,.01f));have=s;int rad=max(1,(int)roundf((sqrtf(12*add*add/3+1)-1)/2));
        for(int pass=0;pass<3;pass++){vector<V> t2(cur.size());f iv=1.f/(2*rad+1);
          #pragma omp parallel for
          for(int y=0;y<hh;y++){V s_;auto g=[&](int x){return (x<0||x>=hw)?V():cur[(size_t)y*hw+x];};for(int x=-rad;x<=rad;x++)s_=s_+g(x);for(int x=0;x<hw;x++){t2[(size_t)y*hw+x]=s_*iv;s_=s_+g(x+rad+1)-g(x-rad);}}
          #pragma omp parallel for
          for(int x=0;x<hw;x++){V s_;auto g=[&](int y){return (y<0||y>=hh)?V():t2[(size_t)y*hw+x];};for(int y=-rad;y<=rad;y++)s_=s_+g(y);for(int y=0;y<hh;y++){cur[(size_t)y*hw+x]=s_*iv;s_=s_+g(y+rad+1)-g(y-rad);}}}
        for(size_t i=0;i<glow.size();i++){V c=cur[i];if(l>1){f m=max(c.x,max(c.y,c.z))+1e-6f,e=.9f+.35f*(l-2);c=V(m*powf(c.x/m,1+e),m*powf(c.y/m,1+e),m*powf(c.z/m,1+e*.6f));}glow[i]=glow[i]+c*wt[l];}} // the wider the glow, the purer its colour
      vector<unsigned char> o8((size_t)W*H*3);const f EXPO=1.f,VIG=.7f,SAT=1.22f,GL=.10f;
      auto look=[&](f x,f y){x=cl(x*.5f-.25f,0,hw-1.001f);y=cl(y*.5f-.25f,0,hh-1.001f);int X=(int)x,Y=(int)y;x-=X;y-=Y;return mv(mv(glow[(size_t)Y*hw+X],glow[(size_t)Y*hw+X+1],x),mv(glow[(size_t)(Y+1)*hw+X],glow[(size_t)(Y+1)*hw+X+1],x),y);};
      const f gx=wx/SS,gy=wy/SS;
      #pragma omp parallel for
      for(int y=0;y<H;y++)for(int x=0;x<W;x++){V c=(img[(size_t)y*W+x]*(1-.10f)+look(x,y))*EXPO;
        // the lens draws the brightest point out into faint rays
        {f ax=(x+.5f-gx)/px,ay=(y+.5f-gy)/px;f g_=0;for(int k=0;k<2;k++){f th=.42f+k*PI/2;f u=ax*cosf(th)+ay*sinf(th),v_=-ax*sinf(th)+ay*cosf(th);g_+=expf(-fabsf(u)/11.f)*expf(-v_*v_/(.22f+.0f*u));}c=c+V(.62f,.80f,1.f)*(g_*GL*lv);}
        f vx=(x+.5f)/W-.5f,vy=((y+.5f)/H-.42f)*.58f;c=c*(1-VIG*(vx*vx+vy*vy));
        const f X_=.05f;V m(c.x*(1-2*X_)+(c.y+c.z)*X_,c.y*(1-2*X_)+(c.x+c.z)*X_,c.z*(1-2*X_)+(c.x+c.y)*X_);
        auto cv=[&](f z){z=max(z,0.f)*.8f;return cl((z*(2.51f*z+.03f))/(z*(2.43f*z+.59f)+.14f));};
        m=V(cv(m.x),cv(m.y),cv(m.z));f l=.2126f*m.x+.7152f*m.y+.0722f*m.z;m=V(l+(m.x-l)*SAT,l+(m.y-l)*SAT,l+(m.z-l)*SAT);
        u32 h2_=h3(x,y,7,10);f a[3]={m.x,m.y,m.z};for(int k=0;k<3;k++){f z=powf(max(a[k],0.f)+.0004f,1/2.2f);o8[((size_t)y*W+x)*3+k]=(unsigned char)cl(z*255+((h2_>>(8*k))&255)/256.f,0,255);}}
      fwrite(o8.data(),1,o8.size(),out);fflush(out);}
    fprintf(stderr,"%d level %.2f disc %.0f spot %.0f move %.1f star %.1f shade %.1f light %.1f draw %.1f lens %.1f\n",fr,lev,lit_/A_*1000,litS/A_*1000,T1-T0,T2-T1,T3-T2,T4-T3,T5-T4,omp_get_wtime()-T5);}
}
