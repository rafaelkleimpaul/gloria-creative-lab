// Glória Liquid · cycle 2 — one full-screen liquid sheet over a real photo and a giant word.
// WebGL2 / GLSL ES 3.00. All geometry in CSS px, y down. Beer–Lambert absorption, no RGB dispersion.
export const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

export const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uView; uniform float uDpr, uTime;
uniform vec4 uB[6];        // 0..2 lens pools, 3 anchor, 4 handle drop, 5 neck
uniform float uK, uW, uFilm, uAmp, uRefr, uHW, uPull;
uniform vec4 uFront;       // cx,cy,R,state inside front
uniform float uBase;       // settled state: 0 almoço (água) / 1 celebrar (vinho)
uniform vec4 uRip[12];
uniform vec4 uLF[3];
uniform float uLensMix, uDive, uDiveIdx, uTextA, uIntro, uMob;
uniform vec2 uPar;
uniform sampler2D tDay, tNight, tText, tEnv, tS0, tS1, tS2;
uniform vec2 uDaySz, uNightSz, uS0Sz, uS1Sz, uS2Sz;

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 fieldH(vec2 p){ // x: all liquid bodies, y: handle trio only
  float dl=1e5, dh=1e5;
  for(int i=0;i<3;i++){vec4 b=uB[i]; if(b.z<.5) continue; dl=smin(dl,length(p-b.xy)-b.z,uK);}
  for(int i=3;i<6;i++){vec4 b=uB[i]; if(b.z<.5) continue; dh=smin(dh,length(p-b.xy)-b.z,38.);}
  return vec2(dl,dh); // x: pools/lenses, y: handle meniscus
}
float dome(float d,float w){ return smoothstep(0.,1.,clamp(-d/w,0.,1.)); } // flat-topped puddle: slope only at the lip
float frontD(vec2 p){
  vec2 q=p-uFront.xy; float a=atan(q.y,q.x); float R=uFront.z;
  float wob=(sin(a*5.+uTime*1.3)*.5+sin(a*9.-uTime*2.1)*.3+sin(a*3.+uTime*.7))*min(R*.04,30.);
  return length(q)-R-wob;
}
float waves(vec2 p){
  float t=uTime;
  vec2 q=p+vec2(sin(p.y*.0042+t*.21),cos(p.x*.0037-t*.17))*46.;
  float w=sin(dot(q,vec2(.0118,.0046))+t*.55)*.5
         +sin(dot(q,vec2(-.0052,.0131))-t*.43)*.32
         +sin(dot(q,vec2(.021,-.017))+t*.9)*.12
         +sin(dot(q,vec2(.006,.002))-t*.25)*.4;
  return w;
}
// returns height (px)
float height(vec2 p){
  vec2 Fd=fieldH(p);
  float h=max(uW*.55*dome(Fd.x,uW), 5.*dome(Fd.y,uHW)); // pools: low flat pools; handle: a 5px bulge of the same sheet
  h+=uFilm*uAmp*waves(p);
  if(uFront.z>1.){ float dF=frontD(p); h+=14.*(1.-smoothstep(-50.,50.,dF))+16.*exp(-pow((dF+22.)/30.,2.)); }
  for(int i=0;i<12;i++){
    vec4 r=uRip[i]; if(r.w<=0.) continue;
    float age=uTime-r.z; if(age<0.||age>4.5) continue;
    float rr=length(p-r.xy);
    h+=r.w*exp(-age*1.)*sin(rr*.05-age*6.)*exp(-pow((rr-age*220.)/90.,2.));
  }
  return h;
}
vec2 cover(vec2 p, vec2 view, vec2 img){ float s=max(view.x/img.x,view.y/img.y); return ((p-view*.5)/s+img*.5)/img; }
vec3 sat(vec3 c,float s){float l=dot(c,vec3(.2126,.7152,.0722));return mix(vec3(l),c,s);}
float stateAt(vec2 p){ float inF=uFront.z>1.?1.-smoothstep(-1.5,1.5,frontD(p)):0.; return mix(uBase,uFront.w,inF); }

vec3 salao(int id, vec2 p, vec4 L){
  vec4 F=uLF[id]; vec2 sz=id==0?uS0Sz:(id==1?uS1Sz:uS2Sz);
  vec2 q=(p-L.xy)/(2.*L.z*F.z); float a=sz.x/sz.y;
  vec2 uvA=(a>1.?vec2(.5+q.x/a,.5+q.y):vec2(.5+q.x,.5+q.y*a))+F.xy;
  vec2 uvB=cover(p,uView,sz)+F.xy*.5;
  vec2 uv=mix(uvA,uvB,(abs(float(id)-uDiveIdx)<.5)?uDive:0.);
  // bias = prefilter: event photos are <=1280px, avoid striped aliasing
  vec3 c=id==0?texture(tS0,uv,.8).rgb:(id==1?texture(tS1,uv,.8).rgb:texture(tS2,uv,.8).rgb);
  return sat(c,1.05);
}

// what lies under the liquid, in a given state (0 day / 1 night)
vec3 scene(vec2 p, float st){
  vec2 pp=p+uPar; vec2 uvT=p/uView;
  float tD=texture(tText,uvT).r*uTextA, tN=texture(tText,uvT).g*uTextA;
  vec2 halo=textureLod(tText,uvT+vec2(0.,.006),4.5).rg*uTextA;
  float yb=p.y/uView.y;
  float bottom=smoothstep(mix(.55,.5,uMob),1.,yb), top=smoothstep(.16,0.,yb);
  vec3 c=vec3(0.);
  if(st<.999){
    vec3 d=textureLod(tDay,cover(pp,uView,uDaySz),.6).rgb;
    d=sat(d,1.08)*vec3(.98,1.,1.02);
    d=mix(d,vec3(.925,.95,.965),.18+.5*bottom+.35*top);
    d=mix(d,vec3(.94,.96,.975),min(halo.r*1.6,1.)*.55);
    d=mix(d,vec3(.047,.086,.114),tD*.94);
    c+=d*(1.-st);
  }
  if(st>.001){
    vec3 n=textureLod(tNight,cover(pp,uView,uNightSz),1.).rgb;
    float nl=dot(n,vec3(.3,.55,.15));
    n=sat(n,1.)*(.8+.75*smoothstep(.55,.95,nl)); // candles carry more energy than the ink can eat
    n=n*1.25/(1.+.35*n); // soft shoulder: flames stay round, no clipped plates
    n=mix(n,vec3(.018,.015,.02),.62*bottom+.35*top);
    n*=1.-min(halo.g*1.5,1.)*.6;
    n=mix(n,vec3(1.,.96,.9),tN);
    c+=n*st;
  }
  return c;
}

void main(){
  vec2 p=vec2(gl_FragCoord.x,uView.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 F=fieldH(p);
  float insP=smoothstep(.5,-1.5,F.x);      // inside a pool
  float insH=smoothstep(.5,-1.5,F.y);      // inside the handle meniscus
  float insL=max(insP,insH);
  float coreH=smoothstep(-2.,-uHW*2.2,F.y); // the other water shows only in the core of the bulge, more as it is pulled
  coreH*=mix(smoothstep(uB[3].x-uB[3].z*1.6,uB[3].x+uB[3].z*.3,p.x),1.,uPull); // ...seeping in from beyond the screen edge
  float e=1.5;
  float h0=height(p), hx=height(p+vec2(e,0.)), hy=height(p+vec2(0.,e));
  float hx2=height(p-vec2(e,0.)), hy2=height(p-vec2(0.,e));
  vec2 g=vec2(hx-hx2,hy-hy2)/(2.*e);
  float lap=(hx+hx2+hy+hy2-4.*h0)/(e*e);
  float gl=length(g); if(gl>3.) g*=3./gl; gl=min(gl,3.);

  // pick lens for section 2
  int li=0; float m=1e9;
  for(int i=0;i<3;i++){float dl=length(p-uB[i].xy)-uB[i].z; if(dl<m){m=dl;li=i;}}

  vec2 q=p-g*uRefr;
  float st=stateAt(p);
  float stD=mix(st,1.-uBase,coreH*mix(.6,1.,uPull)*(uFront.z>1.?0.:1.)); // handle = the sheet thins and the other water shows through
  vec3 col=scene(q,stD);
  if(uLensMix>0.){
    vec4 L=uB[li];
    vec3 s=salao(li,q,L);
    col=mix(col*(1.-.72*uLensMix),s,uLensMix*insP*(1.-insH));
  }
  // Beer–Lambert: clear water by day, wine by night
  float dm=max(dome(F.x,uW)*(1.-uLensMix*.95),dome(F.y,uHW)*.35); // pools are thin: the hall photos keep their real colour
  float tx=texture(tText,q/uView).r*(1.-stD)+texture(tText,q/uView).g*stD;
  float thick=uFilm*(.6+.12*waves(p))*(1.-.78*tx*uTextA)+dm; // letters are raised plates: less liquid above them
  vec3 sig=mix(vec3(.30,.10,.07),vec3(.85,1.25,1.3),stD); // night: wine-black ink, gold passes
  col*=exp(-sig*thick);
  // caustics on the floor (focusing of the surface)
  float ca=clamp(-lap*mix(9.,6.,stD),-.4,1.);
  col+=mix(vec3(.75,.95,1.),vec3(1.,.84,.56),stD)*ca*mix(.22,.16,stD)*(uFilm+dm);
  // surface lighting: specular, fresnel env, meniscus
  vec3 N=normalize(vec3(-g*1.4,1.));
  vec3 Ld=normalize(vec3(-.5,-.75,.45)); vec3 Hh=normalize(Ld+vec3(0.,0.,1.));
  float nh=max(dot(N,Hh),0.);
  float spec=(pow(nh,220.)*1.6+pow(nh,40.)*.08)*(1.-.9*uLensMix)*(1.-.5*insH);
  float fres=.02+.98*pow(1.-N.z,5.);
  vec2 R=N.xy*2.*N.z;
  vec3 envN=texture(tEnv,.5+R*.6+vec2(uTime*.003,0.)).rgb*vec3(1.05,.9,.68);
  vec3 envD=mix(vec3(.85,.92,.97),vec3(1.),smoothstep(-.2,.3,-R.y));
  col+=mix(envD,envN,stD)*fres*mix(.9,.1,uLensMix)*(1.-.6*insH);
  col+=vec3(1.,.97,.93)*spec*(.35+.65*clamp(uFilm+insL,0.,1.));
  float rim=smoothstep(.35,1.6,gl)*insL;
  col*=1.-.08*rim;
  // contact shadow of drops/pools on the floor
  vec2 vq=p/uView-.5; col*=1.-.25*dot(vq,vq)*(.3+stD);
  col+=(hash(p+fract(uTime)*91.)-.5)*.026;
  o=vec4(col,1.);
}`;
