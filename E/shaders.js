// GLSL for concept E. All shaders output display-referred colour directly.
const N = /* glsl */`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float sdB(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdCap(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdE(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
`;
const OFF = 'gl_Position=vec4(2.,2.,2.,1.);return;';

export const VS_FLOOR = `varying vec2 vW;uniform float uFog,uFogN,uFogF;varying float vFog;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;vFog=uFog*smoothstep(uFogN,uFogF,distance(w.xyz,cameraPosition));gl_Position=projectionMatrix*viewMatrix*w;}`;

export const FS_FLOOR = `varying float vFog;uniform vec3 uFogC;uniform vec4 uRoom;uniform float uRoomA,uDraw,uPx,uExpo;varying vec2 vW;${N}
void main(){
 vec3 inC=vec3(.062,.070,.068),outC=vec3(.030,.034,.034);
 vec2 c=(uRoom.xy+uRoom.zw)*.5,hs=(uRoom.zw-uRoom.xy)*.5;
 vec2 d2=abs(vW-c)-hs;float sd=length(max(d2,0.))+min(max(d2.x,d2.y),0.);
 float inside=1.-smoothstep(-20.,40.,sd);
 vec3 col=mix(inC,mix(outC,inC,inside),uRoomA);
 float pxw=1./uPx;
 col*=1.+(vnoise(vW/90.)-.5)*.04+(vnoise(vW/7.)-.5)*.025*smoothstep(.08,.5,uPx);
 vec2 g=abs(fract(vW/120.)-.5)*120.;float seam=min(g.x,g.y);
 col*=1.-.035*(1.-smoothstep(0.,max(.2,pxw*.8),seam))*smoothstep(.03,.2,uPx);
 // outside: architectural dot grid
 vec2 gd=abs(fract(vW/240.)-.5)*240.;float dots=1.-smoothstep(max(2.,pxw*1.2),max(2.,pxw*1.2)+pxw,length(gd));
 col=mix(col,col+.05,dots*(1.-inside)*uRoomA);
 // outline drawn along the perimeter
 float w=max(1.25*pxw,.8);
 float Wd=hs.x*2.,Hd=hs.y*2.,per=2.*(Wd+Hd);
 vec2 lp=vW-uRoom.xy;float t;
 float dt=abs(lp.y),dr=abs(lp.x-Wd),db=abs(lp.y-Hd),dl=abs(lp.x);float m=min(min(dt,dr),min(db,dl));
 if(m==dt)t=lp.x;else if(m==dr)t=Wd+lp.y;else if(m==db)t=Wd+Hd+(Wd-lp.x);else t=2.*Wd+Hd+(Hd-lp.y);
 float line=(1.-smoothstep(w-pxw,w+pxw,abs(sd)))*step(t,uDraw*per);
 float ext=90.;
 float tx=min(abs(vW.x-uRoom.x),abs(vW.x-uRoom.z)),tz=min(abs(vW.y-uRoom.y),abs(vW.y-uRoom.w));
 float inX=step(uRoom.x-ext,vW.x)*step(vW.x,uRoom.z+ext),inZ=step(uRoom.y-ext,vW.y)*step(vW.y,uRoom.w+ext);
 float tk=max((1.-smoothstep(w*.5,w*.5+pxw,tx))*inZ,(1.-smoothstep(w*.5,w*.5+pxw,tz))*inX)*step(.999,uDraw)*.6;
 col=mix(col,vec3(.84,.17,.19),max(line,tk)*uRoomA);
 col=mix(col,uFogC,vFog);col=1.-(1.-col)/uExpo;
 gl_FragColor=vec4(col,1.);
}`;

export const VS_TABLE = `attribute vec4 aT;uniform float uFog,uFogN,uFogF;varying float vFog;varying vec3 vP;varying vec3 vN;varying float vA;
void main(){float a=aT.z;if(a<.002){${OFF}}float e=a*a*(3.-2.*a);
 vec3 p=position;p.y*=e;p.xz*=mix(.9,1.,e);vP=p;vN=normal;vA=e;
 vec3 wp=p+vec3(aT.x,0.,aT.y);vFog=uFog*smoothstep(uFogN,uFogF,distance(wp,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;

export const FS_TABLE = `varying float vFog;uniform vec3 uFogC;uniform vec2 uL;uniform float uPx,uTR,uTH,uExpo;varying vec3 vP;varying vec3 vN;varying float vA;${N}
float crease(float d,float w,float l){float h=exp(-d*d/(w*w));float s=-2.*d/(w*w)*h*w;return s*l*.7+h*.3;}
void main(){
 vec3 base=vec3(.098,.112,.110);vec3 col;vec2 Ld=normalize(uL);
 if(vN.y>.5){
  vec2 p=vP.xz;float r=length(p);float px=uPx;float det=smoothstep(.4,2.,px);float sh=0.;
  float n1=vnoise(p*vec2(1.6,.12)),n2=vnoise(p*vec2(.12,1.6)+17.);
  sh+=(n1+n2-1.)*.05*det;
  float fine=smoothstep(2.5,8.,px);
  sh+=(vnoise(p*vec2(8.,.6))-.5)*.05*fine+(vnoise(p*vec2(.6,8.)+3.)-.5)*.05*fine;
  vec2 wv=sin(p*38.);sh+=wv.x*wv.y*.05*smoothstep(9.,20.,px);
  float cw=1.4;
  sh+=.16*crease(p.x,cw,-Ld.x)+.16*crease(p.y,cw,-Ld.y);
  float h=uTR*.5;
  sh+=.025*(crease(p.x-h,cw*1.4,-Ld.x)+crease(p.x+h,cw*1.4,-Ld.x)+crease(p.y-h,cw*1.4,-Ld.y)+crease(p.y+h,cw*1.4,-Ld.y));
  sh+=(vnoise(p/26.+3.)-.5)*.03;
  float e=smoothstep(uTR-6.,uTR,r);sh-=e*e*.08;
  float rr=(r-(uTR-3.))/1.1;sh+=exp(-rr*rr)*.035*dot(normalize(p+.001),-Ld);
  float kl=dot(normalize(p+.001),-Ld)*smoothstep(0.,uTR,r);float pool=exp(-r*r/(uTR*uTR*.42));col=base*(1.+sh)*(1.+.12*kl);col*=mix(vec3(.60,.64,.65),vec3(2.55,2.12,1.62),pool);
 }else{
  float ang=atan(vP.z,vP.x);float y=vP.y/uTH;vec2 nr=normalize(vP.xz);
  float fold=sin(ang*38.+vnoise(vec2(ang*6.,0.))*4.)*(1.-y)*.6+sin(ang*17.+1.3)*.4;
  vec3 n=normalize(vec3(nr.x,0.,nr.y)+vec3(-nr.y,0.,nr.x)*fold*.35);
  vec3 Lw=normalize(vec3(-uL.x,1.1,-uL.y));
  float lam=.62+.36*max(dot(n,Lw),0.);
  lam*=mix(.7,1.,smoothstep(0.,.3,y));lam*=mix(1.,.9,smoothstep(.85,1.,y));
  col=base*lam*vec3(.80,.82,.82);
 }
 col=mix(col,uFogC,vFog);col=1.-(1.-col)/uExpo;gl_FragColor=vec4(col,1.);
}`;

export const VS_CHAIR = `uniform float uPx,uFog,uFogN,uFogF;varying float vFog;attribute vec4 aS;attribute vec4 aS2;attribute float c;varying vec3 vN;varying float vC;varying float vY;
void main(){float a=aS2.x*smoothstep(1.3,2.4,uPx);if(a<.002||aS2.z<.01){${OFF}}float e=a*a*(3.-2.*a);
 vec2 o=aS.zw,rt=vec2(o.y,-o.x);vec3 p=position*mix(.0,1.,e);p.y*=aS2.z*aS2.z*(3.-2.*aS2.z);
 vec2 base=aS.xy+o*(42.+(1.-e)*16.);vec2 xz=base+rt*p.x+o*p.z;
 vN=vec3(rt.x*normal.x+o.x*normal.z,normal.y,rt.y*normal.x+o.y*normal.z);vC=c;vY=p.y;
 vFog=uFog*smoothstep(uFogN,uFogF,distance(vec3(xz.x,p.y,xz.y),cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,p.y,xz.y,1.);}`;

export const FS_CHAIR = `varying float vFog;uniform vec3 uFogC;uniform vec2 uL;uniform float uExpo;varying vec3 vN;varying float vC;varying float vY;
void main(){vec3 Lw=normalize(vec3(-uL.x,1.1,-uL.y));vec3 n=normalize(vN);
 float lam=.5+.5*max(dot(n,Lw),0.);lam*=mix(.55,1.,smoothstep(0.,45.,vY));
 vec3 col=(vC>.6?vec3(.105,.112,.115):vec3(.05,.054,.056))*(.35+.9*lam);col=mix(col,uFogC,vFog);col=1.-(1.-col)/uExpo;gl_FragColor=vec4(col,1.);}`;

// floor shadows (KIND 0 = tables, 1 = chairs)
export const VS_SH = `#define KIND 0
#if KIND==0
attribute vec4 aT;
#else
attribute vec4 aS;attribute vec4 aS2;
#endif
uniform vec2 uL;uniform float uTH,uPx;varying vec2 vQ;varying float vA;varying vec2 vLl;
void main(){
#if KIND==0
 float a=aT.z;if(a<.002){${OFF}}
 vec2 c=uL*uTH*.45;vQ=c+position.xz*400.;vA=a;vLl=uL;
 gl_Position=projectionMatrix*viewMatrix*vec4(aT.x+vQ.x,.4,aT.y+vQ.y,1.);
#else
 float a=aS2.x*aS2.z*smoothstep(1.3,2.4,uPx);if(a<.002){${OFF}}
 vec2 o=aS.zw,rt=vec2(o.y,-o.x);vec2 lL=vec2(dot(uL,rt),dot(uL,o));
 vQ=lL*50.+vec2(0.,8.)+position.xz*130.;vA=a;vLl=lL;
 vec2 xz=aS.xy+o*42.+rt*vQ.x+o*vQ.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,.4,xz.y,1.);
#endif
}`;
const SHOUT = 'T=clamp(T,0.,1.);gl_FragColor=vec4(vec3((1.-T)*(1.-1./uExpo)),T);';
export const FS_TSH = `uniform float uTH,uTR,uExpo;varying vec2 vQ;varying float vA;varying vec2 vLl;${N}
void main(){float d=sdCap(vQ,vec2(0.),vLl*uTH*.9,uTR+4.);
 float soft=1.-smoothstep(-16.,34.,d);float ao=1.-smoothstep(0.,16.,length(vQ)-uTR-6.);
 float T=1.-(soft*.34+ao*.42)*vA;${SHOUT}}`;
export const FS_CSH = `uniform float uExpo;varying vec2 vQ;varying float vA;varying vec2 vLl;${N}
void main(){vec2 l=vLl;
 float d=length(vQ-l*45.-vec2(0.,2.))-21.;
 vec2 b=vQ-l*70.-vec2(0.,2.);d=min(d,abs(length(b)-20.)-2.5+max(-b.y+8.,0.));
 float T=1.-(1.-smoothstep(-6.,11.,d))*.30*vA;${SHOUT}}`;

export const VS_SET = `uniform float uFog,uFogN,uFogF;varying float vFog;attribute vec4 aS;attribute vec4 aS2;uniform vec2 uL;uniform float uTH;
varying vec2 vQ;varying vec2 vLl;varying float vA;varying float vHero;
void main(){float a=aS2.x;if(a<.002||aS2.z<.01){${OFF}}float e=a*a*(3.-2.*a);
 vec2 o=aS.zw,rt=vec2(o.y,-o.x),inw=-o;vec2 q=vec2(position.x,-position.z);
 float s=mix(.8,1.,e);vQ=q;vec2 xz=aS.xy+(rt*q.x+inw*q.y)*s;
 vLl=vec2(dot(uL,rt),dot(uL,inw));vA=smoothstep(0.,.6,a);vHero=aS2.y;
 float tz=aS2.z*aS2.z*(3.-2.*aS2.z);vec3 wp=vec3(xz.x,uTH*tz+.25,xz.y);vFog=uFog*smoothstep(uFogN,uFogF,distance(wp,cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;

export const FS_SET = `varying float vFog;uniform sampler2D uPlate;uniform float uPx,uIntro,uExpo,uLod;varying vec2 vQ;varying vec2 vLl;varying float vA;varying float vHero;${N}
vec3 C;float T;
void lay(vec3 c,float a){C=C*(1.-a)+c*a;T*=1.-a;}
void dark(float s){C*=1.-s;T*=1.-s;}
float sdUC(vec2 p,float r1,float r2,float h){p.x=abs(p.x);float b=(r1-r2)/h;float a=sqrt(1.-b*b);float k=dot(p,vec2(-b,a));
 if(k<0.)return length(p)-r1;if(k>a*h)return length(p-vec2(0.,h))-r2;return dot(p,vec2(a,b))-r1;}
float fork(vec2 p){float d=sdUC(p-vec2(0.,-11.),.48,.17,12.4);d=min(d,sdUC(p-vec2(0.,1.3),.17,.84,3.3));
 d=min(d,sdB(p-vec2(0.,4.95),vec2(.84,.3)));
 for(int i=0;i<4;i++){float x=-.66+float(i)*.44;d=min(d,sdCap(p,vec2(x,5.),vec2(x,9.),.1));}return d;}
float knife(vec2 p){float d=sdUC(p-vec2(0.,-11.5),.48,.34,9.4);return min(d,sdCap(p,vec2(.08,-1.6),vec2(.08,9.4),.56));}
float spoon(vec2 p){vec2 r=vec2(p.y,p.x);float d=sdUC(vec2(p.y,-p.x)-vec2(0.,-10.5),.72,.28,9.2);return min(d,sdE(p-vec2(-4.,0.),vec2(2.6,1.85)));}
float bar(float u){return .26+.72*exp(-(u+.30)*(u+.30)/.018)+.10*(1.-u*u)-.08*smoothstep(.55,1.,u);}
vec3 stain(float v,float d,float aa){v*=.62+.38*smoothstep(0.,.10+aa,-d);v=pow(clamp(v,0.,1.2),1.35)*1.08;return vec3(v*.97,v*.99,v*1.0);}
vec3 forkC(vec2 p,float d,float aa){float r=p.y<1.3?mix(.48,.17,clamp((p.y+11.)/12.4,0.,1.)):mix(.17,.84,clamp((p.y-1.3)/3.3,0.,1.));
 float v=p.y<4.4?bar(p.x/r):.74+.1*smoothstep(9.,5.,p.y);return stain(v,d,aa);}
vec3 knifeC(vec2 p,float d,float aa){float v;if(p.y<-1.8){float r=mix(.48,.34,clamp((p.y+11.5)/9.4,0.,1.));v=bar(p.x/r);}
 else{v=.34+.05*sin(p.y*.35)-.12*smoothstep(.2,.55,p.x-.08)+.55*exp(-(p.x+.3)*(p.x+.3)/.008);}return stain(v,d,aa);}
vec3 spoonC(vec2 p,float d,float aa){float v;if(p.x>-1.4){float r=mix(.72,.28,clamp((10.5-p.x)/9.2,0.,1.));v=bar(-p.y/r);}
 else{vec2 b=(p-vec2(-4.,0.))/vec2(2.6,1.85);float rr=length(b);v=.5+.38*exp(-dot(b-vec2(-.25,.25),b-vec2(-.25,.25))/.08)+.2*smoothstep(.75,.98,rr);}return stain(v,d,aa);}
void main(){
 C=vec3(0.);T=1.;vec2 q=vQ;float aa=max(fwidth(q.x),fwidth(q.y))*.8;
 bool hero=vHero>.5;
 float fx=hero?-22.:-20.,kx=hero?22.:20.,sy=hero?14.6:19.8;vec2 g=hero?vec2(19.5,17.8):vec2(16.,23.5);
 float eF=1.,eK=1.,eS=1.,eG=1.;
 if(hero){eF=smoothstep(.10,.40,uIntro);eK=smoothstep(.18,.48,uIntro);eS=0.;eG=smoothstep(.32,.66,uIntro);}
 vec2 qf=q-vec2(fx-(1.-eF)*12.,0.),qk=q-vec2(kx+(1.-eK)*12.,0.),qs=q-vec2(0.,sy+(1.-eS)*9.),qg=(q-g)/mix(1.35,1.,eG);
 vec2 l=vLl;float lod=step(mix(1.1,2.2,uLod),uPx);
 // shadows + caustics on the cloth
 float sh=0.;
 if(!hero){float dch=length(q-l*1.6)-16.;sh=max(sh,(1.-smoothstep(-1.2,2.,dch))*.5);}
 float dfs=lod>.5?fork(qf-l*1.2):sdCap(qf-l*.9,vec2(0.,-11.),vec2(0.,9.),.6);
 float dks=lod>.5?knife(qk-l*1.2):sdCap(qk-l*.9,vec2(0.,-11.5),vec2(0.,9.6),.7);
 float dfc=lod>.5?fork(qf-l*.25):dfs,dkc=lod>.5?knife(qk-l*.25):dks;
 sh=max(sh,max((1.-smoothstep(-.1,.25,dfc))*.5,(1.-smoothstep(-.6,1.4,dfs))*.26)*eF);
 sh=max(sh,max((1.-smoothstep(-.1,.25,dkc))*.5,(1.-smoothstep(-.6,1.4,dks))*.26)*eK);
 sh=max(sh,max((1.-smoothstep(-.1,.25,spoon(qs-l*.25)))*.45,(1.-smoothstep(-.6,1.4,spoon(qs-l*1.1)))*.24)*eS);
 vec2 gs=qg-l*15.;float rr=length(gs);
 float ring=1.-smoothstep(.05,.8,abs(rr-3.9));
 sh=max(sh,ring*.13*eG);
 sh=max(sh,(1.-smoothstep(-.3,.5,length(qg-l*.5)-3.3))*.16*eG);
 vec2 cp=gs+normalize(l)*1.;float caus=(exp(-dot(cp,cp)/.35)+exp(-(rr-3.)*(rr-3.)/.05)*.45*smoothstep(-.2,.6,dot(normalize(gs+.001),normalize(l))))*eG;
 T*=1.-sh*.62;C+=vec3(1.,.82,.58)*caus*.22;
 if(hero){ // lunch: red napkin under the fork
  vec2 np=q-vec2(fx-.2,-1.)-vec2(-(1.-eF)*12.,0.);
  dark((1.-smoothstep(-.6,1.4,sdB(np-l*.5,vec2(3.0,10.6))-.6))*.26*eF);
  float dn=sdB(np,vec2(3.0,10.6))-.6;
  vec3 nc=vec3(.50,.07,.09)*(1.03-.06*smoothstep(-4.,4.,np.x))*(1.+(vnoise(np*vec2(.35,1.2))-.5)*.05+(vnoise(np*6.)-.5)*.03);
  nc*=1.-.08*smoothstep(-1.2,0.,abs(np.x)-3.6);nc*=1.-.10*(1.-smoothstep(0.,.5,abs(np.x+1.3)));nc*=1.+.05*step(np.x,-1.3);
  float hem=abs(sdB(np,vec2(3.0,10.6))+.5);nc*=1.-.07*(1.-smoothstep(.0,.07+aa,hem));
  nc*=1.+(vnoise(np*vec2(.6,.25)+4.)-.5)*.12;
  lay(nc,(1.-smoothstep(-aa,aa,dn))*eF);
 }else{ // event: graphite charger, porcelain, red napkin
  float r=length(q);float dc=r-16.;float ac=1.-smoothstep(-aa,aa,dc);
  vec2 nq=normalize(q+.001),nl=normalize(l);float lit=dot(nq,-nl);
  vec3 cc=vec3(.235,.25,.265)+.12*smoothstep(-1.3,0.,dc)*max(lit,0.)+.03*(vnoise(q*2.)-.5);
  lay(cc,ac);
  dark((1.-smoothstep(-.5,1.1,length(q-l*1.)-13.6))*.35*ac);
  float ap=1.-smoothstep(-aa,aa,r-13.6);float rim=smoothstep(9.,10.2,r);
  vec3 pc=vec3(.962,.968,.974)*(1.+rim*.06*lit);
  pc*=1.-.07*exp(-(r-9.8)*(r-9.8)/.4)*max(lit,0.);pc+=.03*exp(-(r-13.2)*(r-13.2)/.08);
  lay(pc,ap);
  vec2 puv=vec2(q.x/29.+.5,q.y/29.+.5);vec4 pt=texture2D(uPlate,puv);
  float pin=step(0.,puv.x)*step(puv.x,1.)*step(0.,puv.y)*step(puv.y,1.);
  lay(pt.rgb*vec3(1.02,1.,.96),pt.a*pin);
 }
 float df=lod>.5?fork(qf):sdCap(qf,vec2(0.,-11.),vec2(0.,9.),.6);
 float dk=lod>.5?knife(qk):sdCap(qk,vec2(0.,-11.5),vec2(0.,9.6),.7);
 float ds=spoon(qs);
 lay(forkC(qf,df,aa),(1.-smoothstep(-aa,aa,df))*eF);
 lay(knifeC(qk,dk,aa),(1.-smoothstep(-aa,aa,dk))*eK);
 lay(spoonC(qs,ds,aa),(1.-smoothstep(-aa,aa,ds))*eS);
 // glass from above: refraction lip, base ring, rim, glint
 float gr=length(qg);float inG=1.-smoothstep(3.9-aa,3.9+aa,gr);
 dark(inG*.025*eG);
 lay(vec3(.5,.53,.56),(1.-smoothstep(0.,.03+aa,abs(gr-2.95)))*.07*eG);
 lay(vec3(.55,.58,.62),(1.-smoothstep(0.,.03+aa,abs(gr-3.6)))*.10*eG);
 float hl=pow(max(dot(normalize(qg+.0001),-normalize(l)),0.),2.);
 lay(mix(vec3(.30,.32,.34),vec3(1.,.93,.82),hl),(1.-smoothstep(.01,.04+aa,abs(gr-3.88)))*(.25+.6*hl)*eG);
 vec2 gp=qg+normalize(l)*3.85;C+=vec3(exp(-dot(gp,gp)/.025)*.7*eG);
 C*=vA*(1.-vFog);T=mix(1.,T,vA*(1.-vFog));
 C=1.-T-(1.-C-T)/uExpo;
 gl_FragColor=vec4(clamp(C,0.,1.),clamp(T,0.,1.));
}`;

export const VS_PLATE = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`;
export const FS_PLATE = `uniform sampler2D uMap;uniform float uIntro,uExpo;uniform vec2 uMouse;varying vec2 vUv;
void main(){float e=smoothstep(0.,.32,uIntro);vec2 uv=(vUv-.5)/mix(1.04,1.,e)+.5;vec4 t=texture2D(uMap,uv);
 vec3 c=t.rgb*vec3(.985,1.,1.012);float lum=dot(c,vec3(.299,.587,.114));
 vec2 hp=vec2(.36+(uMouse.x-.5)*.35,.66-(uMouse.y-.5)*.3);vec2 dd=(uv-hp)*vec2(1.,.6);
 c+=vec3(exp(-dot(dd,dd)/.03)*smoothstep(.45,.9,lum)*.10);
 c*=1.-.06*smoothstep(.2,.75,length((uv-vec2(.35,.7))*vec2(1.,1.6)));
 c=1.-(1.-c)/uExpo;gl_FragColor=vec4(clamp(c,0.,1.),t.a*e);}`;
export const FS_PSH = `uniform sampler2D uSh;uniform vec2 uL;uniform float uIntro,uExpo;varying vec2 vUv;
void main(){float e=smoothstep(0.,.4,uIntro);vec2 off=uL*mix(10.,2.6,e)/vec2(36.8,27.)*vec2(1.,-1.);
 float s=texture2D(uSh,vUv-off).r;float s2=texture2D(uSh,vUv-off*.3).r;
 float T=1.-(s*.40+s2*s2*s2*.28)*e;${SHOUT}}`;
