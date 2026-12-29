// Draws the open-air missions. Same rule as the caves: only round dots are visible, solids go to the depth buffer alone.
// The low sun is the light. Its shadows come from two places: dunes are marched in the vertex shader,
// and people, tents, trucks and rocks are drawn into a shadow map.
const DLAYERS = [[15000, 44], [15000, 130], [14000, 400], [13000, 1300], [9000, 3600]], DFREE = 15000, MAXP = 150;
const DCOMMON = `#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
uniform mat4 uVP, uSM; uniform vec3 uCam, uSun, uFl, uRed; uniform float uPx, uI, uRI, uDay, uFar, uTime, uFlR; uniform vec4 uBlast; uniform sampler2D uShade;
out float vLum; out float vA; out float vRed;
float crest(float a){ float s=1.-abs(sin(a)); return s*s; }
uniform vec4 uLand; uniform vec4 uHole[20]; uniform float uHoleT[20]; uniform int uHN;
float H(vec2 p){ if(uLand.x==0.) return 0.; float m=uLand.x*(.05+.95*smoothstep(uLand.y,uLand.z,uLand.w<0.?length(vec2(p.x,p.y*.9)):abs(p.x-uLand.w*sin(p.y*.0042))));
  return m*(25.*crest(p.y*.0105+p.x*.004+.8*sin(p.x*.006+1.))+8.*crest(p.y*.022-p.x*.027+sin(p.y*.011))+1.5*sin(p.x*.07+p.y*.04+sin(p.x*.03))); }
// Craters: how deep the sand is dug out here, and how scorched.
vec2 crater(vec2 p, float h){ float y=0., b=0.; for(int i=0;i<uHN;i++){ vec4 q=uHole[i]; if(abs(q.y-h)>q.w) continue; float d=length(p-q.xz)/q.w; y+=q.w*(-.42*(1.-smoothstep(0.,1.1,d))+.13*exp(-pow((d-1.2)/.22,2.))); b=max(b,1.-smoothstep(.55,1.9,d)); } return vec2(y,b); }
float HC(vec2 p){ float h=H(p); return h+(uHN>0?crater(p,h).x:0.); }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
// Where a dot torn loose at C lies after t seconds: thrown, falling, then rubble.
vec3 debris(vec3 P, vec3 C, float t, float q, float force, float wave){
  t-=length(P-C)*wave+q*.12*force/9.; if(t<=0.) return P; vec3 d=normalize(P-C+vec3(.01,.02,.01)), v=d*force*(.4+h1(q*7.))+vec3(h1(q*3.)-.5,.25+h1(q*5.)*.6,h1(q*11.)-.5)*force*.8;
  vec3 X=vec3(P.x+v.x*(1.-exp(-1.1*t))/1.1,P.y+v.y*t-9.*t*t,P.z+v.z*(1.-exp(-1.1*t))/1.1); float g=HC(X.xz)+.08+q*q*1.1; X.y=max(X.y,g); return X; }
float sunlit(vec3 P){
  float k=1., t=1.6; for(int i=0;i<8;i++){ t*=1.85; k=min(k,.5+(P.y+uSun.y*t-H(P.xz+uSun.xz*t))/(t*.07+.3)); }
  k=clamp(k,0.,1.); vec4 q=uSM*vec4(P,1.); vec3 u=q.xyz*.5+.5; if(u.x>.01&&u.x<.99&&u.y>.01&&u.y<.99&&u.z<1.){ float s=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*.0013; s+=step(u.z-.0022,textureLod(uShade,u.xy+o,0.).r); } k*=.04+.96*s*.25; }
  return k;
}
vec2 lit(vec3 P, vec3 N, float alb, float rim){ // returns brightness and how red it is
  float d0=length(P-uCam); vec3 E=(uCam-P)/d0;
  float l=uDay*(1.25*max(dot(N,uSun),0.)+rim*pow(1.-abs(dot(N,E)),2.)*max(0.,.5+.5*dot(N,uSun)))*sunlit(P+N*.12)*exp(-d0/uFar)+uDay*rim*.17*(.65+.35*dot(N,uSun))*exp(-d0/uFar);
  vec3 d=uFl-P; float r=length(d); l+=uI*(.15+.85*max(dot(N,d)/r,0.))/(1.+pow(r/uFlR,2.));
  d=uRed-P; r=length(d); float q=uRI*(.25+.75*max(dot(N,d)/r,0.))/(1.+r*r/16.); l=(l+.012)*alb; float sky=.06*(.35+.65*max(N.y,0.))*alb*exp(-d0/260.)*smoothstep(.3,.02,l); return vec2(l+q+sky,q/(l+q+.02)-(q>.02?0.:sky/(l+sky+.01)));
}
void emit(vec3 P, vec2 L, float size, float keep, float near){
  gl_Position=uVP*vec4(P,1.); float w=max(gl_Position.w,.1); vec4 q=uVP*vec4(P+normalize(uCam-P)*near,1.); gl_Position.z=q.z/q.w*gl_Position.w;
  float on=smoothstep(keep*.2,keep*.2+.05,L.x)*smoothstep(1.2,3.5,w); vLum=L.x; vRed=L.y; vA=on*smoothstep(.015,.16,L.x);
  float s=size*(.7+1.9*pow(min(L.x,1.3),.65))*on*clamp(pow(10./w,.42),.5,1.6); float blur=smoothstep(7.,2.5,w); s*=1.+1.5*blur; vA*=1.-.6*blur; gl_PointSize=s*uPx+1.; { float z=gl_PointSize, m=max(z,2.8); vA*=z*z/(m*m); gl_PointSize=m; } if(s<.12) gl_Position=vec4(2.,2.,2.,1.);
}
`;
const DFRAG = `#version 300 es
precision highp float; in float vLum; in float vA; in float vRed; uniform vec3 uC[4]; uniform float uFade, uGold; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2., a=smoothstep(1.,.62,r)*vA; vec3 c=mix(uC[0],uC[1],smoothstep(.0,.16,vLum)); c=mix(c,uC[2],smoothstep(.12,.5,vLum)); c=mix(c,uC[3],smoothstep(.5,1.05,vLum));
  vec3 e=mix(vec3(.45,.0,.015),vec3(1.,.07,.06),smoothstep(.05,.55,vLum)); e=mix(e,vec3(1.,.55,.48),smoothstep(1.,1.6,vLum)); vec3 au=mix(vec3(.36,.17,.0),vec3(1.,.66,.08),smoothstep(.05,.55,vLum)); au=mix(au,vec3(1.,.93,.62),smoothstep(1.,1.6,vLum)); e=mix(e,au,max(uGold,step(1.5,vRed))); c=mix(c,e,smoothstep(.25,.6,vRed)); c=mix(c,uC[2].r>uC[2].b?vec3(.2,.27,.5):vec3(.1,.34,.42),max(0.,-vRed)*.85); c*=1.+.7*smoothstep(1.,2.,vLum); a*=uFade; o=vec4(c*a,a); }`;
const DV_GROUND = DCOMMON + `
layout(location=0) in vec4 a; layout(location=1) in float P; uniform vec2 uAt[5];
void main(){ int k=int(a.w); vec2 c=uAt[k], g=a.xy*P; g+=P*floor((c-g)/P+.5); vec2 o=abs(g-c)/P; float e=smoothstep(.5,.4,max(o.x,o.y));
  float h=HC(g), t=.6+P*.0008; vec3 N=normalize(vec3(h-HC(g+vec2(t,0.)),t,h-HC(g+vec2(0.,t)))); float burnt=uHN>0?crater(g,H(g)).y:0.; vec3 X=vec3(g.x,h,g.y);
  float w=length(X-uCam); N=normalize(N+vec3(.16,0.,.07)*sin(g.x*2.6+g.y*1.1+2.*sin(g.y*.23)+sin(g.x*.31))*smoothstep(120.,20.,w)); // wind ripples
  float glow=0.; if(uBlast.w>=0.){ float d=distance(g,uBlast.xz), f=uBlast.w*88., q=exp(-pow((d-f)/(3.5+f*.09),2.))*exp(-uBlast.w*.8); X.y+=q*5.5*(.2+a.z*a.z*1.3); X.xz+=normalize(g-uBlast.xz+.001)*q*2.5; glow=q*.75;  }
  vec2 L=lit(X,N,(uLand.x==0.?.5:.72+.5*h1(floor(g.x*.16)+floor(g.y*.16)*57.))*(1.-.8*burnt),0.); L.x=1.25*L.x/(1.+.55*L.x)+glow; emit(X,L,e*mix(.72,1.,smoothstep(4.,16.,w)),a.z,.35+w*.022); }`;
const DV_OBJ = DCOMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float r; uniform mat4 uM; uniform float uAlb, uSize, uNear, uKeep; uniform vec4 uBreak;
void main(){ vec3 P=(uM*vec4(p,1.)).xyz; float nl=length(n), own=max(0.,nl-2.); vec3 N=normalize(mat3(uM)*n); float loose=0., hot=0.;
  if(uBreak.w>=0.){ vec3 Q=debris(P,uBreak.xyz,uBreak.w,r,7.,.022); loose=step(.01,length(Q-P)); P=Q; hot=.5*exp(-uBreak.w*1.6); }
  else for(int i=0;i<uHN;i++){ vec4 q=uHole[i]; float e=q.w*(.82+.36*h1(floor(P.x*.7)+floor(P.y*.7)*13.+floor(P.z*.7)*31.)), d=length(P-q.xyz); if(d<e){ vec3 Q=debris(P,q.xyz,uHoleT[i],r,13.,.004); loose=1.; P=Q; hot=1.1*exp(-uHoleT[i]*1.5); break; } else if(d<e*1.35) hot=max(hot,.55*exp(-uHoleT[i]*.35)); }
  if(uBlast.w>=0.&&loose<.5){ vec3 v=P-uBlast.xyz; float d=length(v), f=uBlast.w*88., q=exp(-pow((d-f)/(4.+f*.08),2.))*exp(-uBlast.w*.9); P+=v/(d+.1)*q*(.4+r*1.7); hot+=q*.35; }
  if(loose>.5){ own=0.; N=normalize(vec3(h1(r*9.)-.5,.9,h1(r*17.)-.5)); }
  float f=max(loose,smoothstep(-.1,.15,dot(N,normalize(uCam-P)))); vec2 L=own>0.?vec2(own*exp(-length(P-uCam)/1500.),0.):lit(P,N,uAlb,.7); L.x+=hot; emit(P,L,uSize*f*step(r,uKeep),r,uNear); }`;
// People and camels: one body, posed per person. q = pivot height, pivot z, joint height, limb code.
const POSE = `
layout(location=3) in vec4 q; layout(location=4) in vec4 I; layout(location=5) in vec4 J; layout(location=6) in vec4 K; layout(location=7) in vec4 F4; // F4: head turn, shiver, hands on head, stoop. I: position, heading. J: stride, run, arms up, kind. K: fallen, sitting, aim, size
void rx(inout vec3 v, float a){ float c=cos(a), s=sin(a); v=vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z); }
void pose(inout vec3 p, inout vec3 n){
  float kind=J.w, run=J.y, st=J.x, code=q.w, aim=K.z, sit=K.y;
  bool guard=kind>.5&&kind<1.5; if((code==6.&&!guard)||(code==7.&&guard)){ p=vec3(0.,-9.,0.); return; }
  if(code==8.){ float c=cos(F4.x), s=sin(F4.x); p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z); n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z); }
  else if(code>0.){ float a=0., b=0.;
    if(code<3.){ float s=st+(code==2.?3.1416:0.); a=sin(s)*(.32+.55*run)*smoothstep(0.,.2,run); b=-max(0.,sin(s+1.9))*(.3+1.25*run)*smoothstep(0.,.2,run); a=mix(a,1.5,sit); b=mix(b,-1.6,sit); }
    else if(code<5.||code==6.){ float s=st+(code==3.?3.1416:0.); a=sin(s)*(.3+.6*run)*smoothstep(0.,.2,run); b=.2+1.3*run; float w=sin(uTime*11.+(code==3.?0.:1.4)+I.x)*.4;
      a=mix(a,2.75+w,clamp(J.z,0.,1.)); b=mix(b,.35,clamp(J.z,0.,1.)); a=mix(a,2.35,F4.z); b=mix(b,2.1,F4.z); a=mix(a,1.5+(K.z>.01?uAimUp:0.),min(1.,aim)); b=mix(b,.12,min(1.,aim)); if(code==6.) b=0.; }
    else if(code>9.){ a=sin(st+(code==10.||code==13.?0.:3.1416)+(code>11.?.5:0.))*(.25+.35*run)*smoothstep(0.,.15,run); b=-max(0.,sin(st+1.9+(code==10.||code==13.?0.:3.1416)))*(.2+.9*run); }
    if(code!=7.){ if(p.y<q.z){ p-=vec3(0.,q.z,q.y); rx(p,-b); rx(n,-b); p+=vec3(0.,q.z,q.y); } p-=vec3(0.,q.x,q.y); rx(p,-a); rx(n,-a); p+=vec3(0.,q.x,q.y); }
    else { p.z+=sin(st)*.05*run*(.6-p.y)*4.; p.x*=1.+.15*run; } }
  if(kind<2.5){ float lean=-(.05+.3*run)*smoothstep(.1,.5,run)-F4.w*.55; if(p.y>.45){ p.y-=.48; rx(p,-F4.w*.45); rx(n,-F4.w*.45); p.y+=.48; } lean+=F4.w*.45; p.x+=sin(uTime*51.+I.x*9.)*.012*F4.y; p.z+=cos(uTime*43.+I.z*7.)*.012*F4.y; rx(p,lean); rx(n,lean); p.y+=abs(sin(st))*.05*run-sit*.36; }
  else if(kind>2.5&&code<9.) p.y+=abs(sin(st))*.05*run;
  float F=K.x*1.5; rx(p,-F); rx(n,-F); p.y+=K.x*.08;
  p*=K.w*${TALL.toFixed(2)}; float c=cos(I.w), s=sin(I.w); p=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)+I.xyz; n=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
}`;
const DV_MAN = DCOMMON.replace('uniform mat4 uVP', 'uniform float uAimUp; uniform mat4 uVP') + `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float r;` + POSE + `
void main(){ vec3 P=p,N=n; pose(P,N); N=normalize(N); float w=length(uCam-P), f=dot(N,normalize(uCam-P)); vec2 L=lit(P,N,J.w>2.5?.85:.95,1.8); float s=.5;
  if(J.w>1.5&&J.w<2.5){ L=vec2(.75+.5*max(dot(N,uSun),0.)+.25*sin(uTime*5.),1.); s=.8; if(K.z<0.){ float t=-K.z; P+=(N*3.+vec3(sin(r*91.),abs(cos(r*57.))*2.,sin(r*33.)))*(1.-exp(-t*2.))*1.6; L.x*=exp(-t*1.3); f=1.; } }
  emit(P,L,s*smoothstep(-.1,.15,f)*step(r,clamp(60./w,.3,1.)),r,.08+w*.004); }`;
const DV_BODY = DCOMMON + `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float r;` + SKIN + `
void main(){ if(!worn()){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; } vec3 P=p,N=n; skin(P,N); N=normalize(N); float w=length(uCam-P), f=dot(N,normalize(uCam-P)), tone=q.w<.5?.95:q.w<1.5?.7+.3*h1(J.x):.6+.6*h1(J.x*1.7); vec2 L=lit(P,N,tone,1.8); float s=.5;
  if(I.z==2.){ L=vec2(.75+.5*max(dot(N,uSun),0.)+.25*sin(uTime*5.),1.); s=.8; if(I.y>0.){ float t=I.y; P+=(N*3.+vec3(sin(r*91.),abs(cos(r*57.))*2.,sin(r*33.)))*(1.-exp(-t*2.))*1.6; L.x*=exp(-t*1.3); f=1.; } }
  emit(P,L,s*smoothstep(-.1,.15,f)*step(r,clamp(60./w,.3,1.)),r,.08+w*.004); }`;
const DV_BODYSOLID = `#version 300 es
precision highp float; uniform mat4 uVP; layout(location=0) in vec3 p;` + SKIN + `void main(){ vec3 P=p*vec3(.97,1.,.97),N=vec3(0.,1.,0.); if(!worn()||I.y>0.){ gl_Position=vec4(2.,2.,2.,1.); return; } skin(P,N); gl_Position=uVP*vec4(P,1.); }`;
const DV_FREE = DCOMMON + `layout(location=0) in vec4 a; layout(location=1) in vec2 b;
void main(){ vec2 L=a.w<0.?lit(a.xyz,normalize(uSun+vec3(0.,.8,0.)),-a.w,0.):vec2(a.w,b.y); emit(a.xyz,L,b.x,0.,.2); }`;
// Billows: many round clouds of dots, each with a lit side and a dark one. Thick ones also hide what is behind them.
const BILLOW = `layout(location=4) in vec4 a; layout(location=5) in vec4 b; // a: place, size. b: born, life (below zero when thin), seed, heat
float swell(float t, float life){ return 1.+2.1*(1.-exp(-t*1.5))+.35*t/life; }
vec3 drift(float t){ float s=b.z*6.283; return a.xyz+vec3(sin(s)*.5+.8,.55,cos(s*3.)*.5)*(1.-exp(-t*.5))*1.7; }`;
const DV_BILLOW = DCOMMON + BILLOW + `layout(location=0) in vec4 p; void main(){ float t=uTime-b.x, life=abs(b.y), q=t/life; if(t<0.||q>=1.||a.w==0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
  float u=p.x*2.-1., an=p.y*6.283+t*(b.z-.5)*.8, s=sqrt(1.-u*u); vec3 N=vec3(cos(an)*s,u,sin(an)*s); float lump=1.+.22*sin(N.x*5.+b.z*40.)*sin(N.y*4.+b.z*17.)+.16*sin(N.z*9.+b.z*70.); vec3 C=drift(t), P=C+N*a.w*swell(t,life)*lump*(1.+max(0.,q-.6)*1.4);
  if(uBlast.w>=0.){ vec3 v=P-uBlast.xyz; float d=length(v), f=uBlast.w*88.; P+=v/(d+.1)*min(9.,60./(d+2.))*smoothstep(0.,1.,(f-d)/12.)*exp(-uBlast.w*.35); }
  P.y=max(P.y,H(P.xz)+.1); vec3 E=uCam-P; float w=length(E), face=dot(N,E/w); vec2 L=lit(P,normalize(N+.35*vec3(sin(p.z*40.),cos(p.w*31.),sin(p.w*57.))),1.15,1.5); L.x+=.07*(.4+.6*max(0.,N.y))*exp(-w/500.); float gone=1.-smoothstep(.45,1.,q); L.x*=gone*(b.y<0.?.6:1.); L.y*=.6;
  L.x+=b.w*2.4*exp(-t*4.5)*(.4+.6*p.z); emit(P,L,1.15*smoothstep(-.05,.2,face)*step(p.z,gone*1.2)*step(p.w,clamp(240./w,.3,1.)),0.,.15+w*.004); vA*=smoothstep(4.,11.,w)*(b.y<0.?.75:1.); }`;
const DV_BILLOWSOLID = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uTime; uniform vec3 uCam; layout(location=0) in vec3 p;` + BILLOW + `void main(){ float t=uTime-b.x, q=t/abs(b.y); if(t<.12||q>=.72||b.y<0.||distance(drift(t),uCam)<16.+a.w*swell(t,abs(b.y))){ gl_Position=vec4(2.,2.,2.,1.); return; } gl_Position=uVP*vec4(drift(t)+p*a.w*swell(t,b.y)*.8*(1.-smoothstep(.4,.72,q)),1.); }`;
// Dust in the air, lit through the shadow map: whatever stands before the sun cuts a dark shaft through it.
const DV_MOTE = DCOMMON + `layout(location=0) in vec4 a; uniform vec3 uFwd; void main(){ vec3 B=vec3(90.,30.,90.), c=uCam+uFwd*vec3(44.,10.,44.), P=c+(fract(a.xyz*vec3(1.,1.,1.)+vec3(0.,fract(a.x*71.3+a.y*37.7),0.)-c/B+vec3(uTime*.02,sin(uTime*.2+a.z*6.)*.02,uTime*.006))-.5)*B; float hot=0.;
  if(uBlast.w>=0.){ vec3 v=P-uBlast.xyz; float d=length(v), f=uBlast.w*88., q=exp(-pow((d-f)/(3.+f*.08),2.))*exp(-uBlast.w*1.2); P+=v/(d+.1)*q*4.; hot=q*.9; }
  vec3 E=P-uCam; float w=length(E); E/=w; float k=.05+1.1*pow(max(dot(E,uSun),0.),5.), r=length(P-uFl), l=uDay*k*sunlit(P)*.42+uI*.5/(1.+pow(r/uFlR,2.)*.7); r=length(P-uRed); float q=uRI*.5/(1.+r*r/14.); l*=(.3+.7*fract(a.z*17.))*smoothstep(88.,45.,w);
  emit(P,vec2(l+q+hot,q/(l+q+hot+.02)),.42,0.,0.); vA*=.8; }`;
const DV_SKY = DCOMMON + `layout(location=0) in vec4 a; layout(location=1) in float z; void main(){ emit(uCam+a.xyz*2900.,vec2(a.w*(a.w<.5?.75+.25*sin(uTime*2.+z*80.):1.)*uFar/700.*mix(.16,1.,clamp((uDay-.4)/.75,0.,1.)),0.),z*1.9,0.,0.); }`;
const DV_SOLID = `#version 300 es
precision highp float; layout(location=0) in vec3 p; uniform mat4 uVP,uM; out vec3 vW; void main(){ vec4 w=uM*vec4(p,1.); vW=w.xyz; gl_Position=uVP*w; }`;
const DF_SOLID = `#version 300 es
precision highp float; in vec3 vW; uniform vec4 uHole[20]; uniform int uHN; out vec4 o; void main(){ for(int i=0;i<uHN;i++) if(distance(vW,uHole[i].xyz)<uHole[i].w*.95) discard; o=vec4(0.); }`;
const DV_MANSOLID = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uTime, uAimUp; layout(location=0) in vec3 p;` + POSE + `void main(){ vec3 P=p,N=vec3(0.,1.,0.); pose(P,N); gl_Position=uVP*vec4(P,1.); }`;
const DV_LAND = DCOMMON + `layout(location=0) in vec2 a; uniform float uHead; void main(){ float r=1.5*pow(2000.,a.y), t=uHead+a.x; vec2 g=uCam.xz+vec2(sin(t),-cos(t))*r; vec3 P=vec3(g.x,HC(g)-.05-r*.011,g.y); gl_Position=uVP*vec4(P,1.); vLum=vA=vRed=0.; }`;

function limbs(parts, n, rnd) { // parts: [shape, weight, pivot] -> dots with pivots, solids with pivots
  const dots = [], solid = [], sum = parts.reduce((a, p) => a + p[1], 0), all = [];
  for (const [m, w, q] of parts) { const k = Math.round(n * w / sum), d = scatter(m, k, rnd, true); for (let i = 0; i < k; i++) all.push([...d.subarray(i * 7, i * 7 + 7), ...q]); const f = flat(m); for (let i = 0; i < f.length; i += 3) solid.push(f[i], f[i + 1], f[i + 2], ...q); }
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } all.forEach(a => dots.push(...a)); return [new Float32Array(dots), new Float32Array(solid)];
}
const rod = (a, b, r0, r1, rows = 6, sides = 8) => { const m = shape(); lathe(m, a, b, rows, sides, k => [k, k === 0 || k === 1 ? .004 : r0 + (r1 - r0) * k], () => 1); return fixWinding(m, axisPoint(a, b)); };
const turned = (y0, y1, r) => { const m = shape(); lathe(m, [0, y1, 0], [0, y0, 0], r.length - 1, 10, k => [k, r[r.length - 1 - Math.round(k * (r.length - 1))]], () => 1); return fixWinding(m, axisPoint([0, y1, 0], [0, y0, 0])); };
function camelShape(rnd) {
  const leg = (x, z, c) => [rod([x, .52, z], [x, 0, z], .05, .032), .7, [.5, z, .26, c]];
  return limbs([[rod([0, .6, .42], [0, .62, -.4], .15, .15, 8, 9), 2.6, [0, 0, 0, 0]], [rod([0, .62, .16], [0, .92, .02], .15, .05, 5), 1, [0, 0, 0, 0]], [rod([0, .6, -.36], [0, .72, -.66], .075, .06), .6, [0, 0, 0, 0]], [rod([0, .7, -.62], [0, 1.02, -.7], .06, .05), .6, [0, 0, 0, 0]], [rod([0, 1.03, -.66], [0, .98, -.9], .055, .035), .5, [0, 0, 0, 0]],
    leg(-.09, -.32, 10), leg(.09, -.32, 11), leg(-.09, .34, 12), leg(.09, .34, 13)], 1800, rnd);
}

class WorldRenderer {
  constructor(R) {
    const gl = this.gl = R.gl; this.R = R; this.q = 1; // q: share of dots drawn, lowered on slow devices
    const f = FS_DEPTH;
    this.p = { ground: R.prog(DV_GROUND, DFRAG), obj: R.prog(DV_OBJ, DFRAG), man: R.prog(DV_MAN, DFRAG), free: R.prog(DV_FREE, DFRAG), sky: R.prog(DV_SKY, DFRAG), mote: R.prog(DV_MOTE, DFRAG), billow: R.prog(DV_BILLOW, DFRAG), billowsolid: R.prog(DV_BILLOWSOLID, f), solid: R.prog(DV_SOLID, DF_SOLID), mansolid: R.prog(DV_MANSOLID, f), body: R.prog(DV_BODY, DFRAG), bodysolid: R.prog(DV_BODYSOLID, f), land: R.prog(DV_LAND, f) };
    const rnd = rngFrom(77), g = new Float32Array(DLAYERS.reduce((a, l) => a + l[0], 0) * 5); let i = 0; DLAYERS.forEach(([n, P], k) => { for (let j = 0; j < n; j++) g.set([rnd(), rnd(), rnd(), k, P], 5 * i++); }); this.ground = R.vao(g, [4, 1]);
    const land = [], A = 80, B = 110, at = (a, b) => [(a / A - .5) * 3.4, b / B]; for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) land.push(...at(a, b), ...at(a + 1, b), ...at(a, b + 1), ...at(a + 1, b + 1), ...at(a, b + 1), ...at(a + 1, b)); this.land = R.vao(new Float32Array(land), [2]);
    // Sky: a great setting sun, haze along the horizon, a few stars.
    const sky = [], dir = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], az = -.2, el = .1;
    for (let k = 0; k < 2300; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .125, y = el + Math.sin(a) * r; sky.push(...dir(az + Math.cos(a) * r, y), .62 + .6 * smooth(-.1, .12, y - el) + rnd() * .15, .75); }
    for (let k = 0; k < 1500; k++) { const u = (rnd() + rnd() + rnd() - 1.5) * 1.5, y = rnd() * rnd() * .3; sky.push(...dir(az + u, y), .3 * Math.exp(-Math.abs(u) * 1.6 - y * 6) + .04, .5); }
    for (let k = 0; k < 900; k++) sky.push(...dir(rnd() * 6.283, .06 + rnd() * 1.4), .1 + rnd() * rnd() * .4, .3 + rnd() * .35);
    this.sky = R.vao(new Float32Array(sky), [4, 1]);
    this.inst = new Float32Array(MAXP * 16); this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.inst.byteLength, gl.DYNAMIC_DRAW);
    const wrap = (d, sizes, map) => { const v = gl.createVertexArray(), b = gl.createBuffer(), st = sizes.reduce((x, y) => x + y) * 4; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); sizes.reduce((o, n, k) => (gl.enableVertexAttribArray(map[k]), gl.vertexAttribPointer(map[k], n, gl.FLOAT, false, st, o), o + n * 4), 0); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribDivisor(4 + k, 1); } return { v, n: d.length * 4 / st }; };
    const pair = ([d, s]) => ({ dots: wrap(d, [3, 3, 1, 4], [0, 1, 2, 3]), solid: wrap(s, [3, 4], [0, 3]) }); this.man = pair(bodyShape(rnd)); this.bones = new Float32Array(MAXP * NB * 12); this.boneTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.boneTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NB * 3, MAXP, 0, gl.RGBA, gl.FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.activeTexture(gl.TEXTURE0); this.camel = pair(camelShape(rnd));
    const model = (k, n, more) => this.make(m => Object.assign(m, modelMesh(k)), n, rnd, null, more);
    this.models = { truck: model('truck', 2200), car: model('car', 1800), tank: model('tank', 3200), heli: model('heli', 2200), plane: model('plane', 5200), base: model('base', 700), flak: model('flak', 1100), sam: model('sam', 1300), light: model('light', 700), laser: model('laser', 1700),
      train: model('train', 3600, d => { for (let i = 0; i < 1000; i++) { const k = Math.floor(rnd() * 8), s = rnd() < .5 ? 1 : -1; d.push(s * 1.62, 2.35 + rnd() * .95, -8 + k * 2.2 + rnd() * 1.3, s * 2.75, 0, 0, rnd()); } }),
      door: this.make(m => { for (let i = 0; i < 9; i++) box(m, 0, (i + .5) / 9, 0, 1, .05, .02); }, 3800, rnd, null, d => { for (let i = 0; i < 420; i++) { const k = i % 3, u = rnd(); d.push(k ? (k === 1 ? -1.02 : 1.02) : u * 2 - 1, k ? Math.floor(u * 9 + .5) / 9 : 1.03, .05, 0, 0, 2.95, rnd()); } }), cube: this.make(m => box(m, 0, 0, 0, .7, .6, .7), 500, rnd) };
    { const n = 84, d = new Float32Array(n * 4); for (let i = 0; i < n; i++) d.set([(i + .5) / n, i * .6180339 % 1, rnd(), rnd()], i * 4); const m = shape(); lathe(m, [0, -1, 0], [0, 1, 0], 4, 6, k => [k, Math.max(.02, Math.sin(k * Math.PI))], () => 1); const s = flat(m), ib = this.smokeB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, SMOKE * 32, gl.DYNAMIC_DRAW);
      const mk = (data, k) => { const v = this.R.vao(data, [k]); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let j = 0; j < 2; j++) { gl.enableVertexAttribArray(4 + j); gl.vertexAttribPointer(4 + j, 4, gl.FLOAT, false, 32, j * 16); gl.vertexAttribDivisor(4 + j, 1); } return v; }; this.billow = { dots: mk(d, 4), solid: mk(s, 3) }; }
    this.free = new Float32Array(DFREE * 6); this.freeV = R.vao(this.free, [4, 2], gl.DYNAMIC_DRAW); this.nf = 0; this.rub = new Float32Array((7000 + 230 * CHUNK_DOTS) * 6); this.rubV = R.vao(this.rub, [4, 2], gl.DYNAMIC_DRAW); this.nr = 0;
    const t = this.shade = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1024, 1024, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  make(fn, n, rnd, keep, more) { const m = shape(); fn(m); let d = scatter(m, n, rnd); if (more) { const e = []; more(e); const q = []; for (let i = 0; i < d.length; i += 7) q.push([...d.subarray(i, i + 7)]); for (let i = 0; i < e.length; i += 7) q.push(e.slice(i, i + 7)); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } d = new Float32Array(q.flat()); } return { dots: this.R.vao(d, [3, 3, 1]), solid: this.R.vao(flat(m), [3]) }; }
  setLevel(D) {
    const rnd = rngFrom(9), gl = this.gl; (this.objs || []).forEach(o => o.own.forEach(v => { gl.deleteBuffer(v.b); gl.deleteVertexArray(v.v); }));
    const put = (o, x, y, z, yaw, r, h, alb) => ({ ...o, own: [o.dots, o.solid], x, y, z, r, h, alb, yaw, M: new Float32Array([Math.cos(yaw), 0, Math.sin(yaw), 0, 0, 1, 0, 0, -Math.sin(yaw), 0, Math.cos(yaw), 0, x, y, z, 1]) });
    const DOTS = { mesa: 5200, tunnel: 9000, spire: 2400, tent: 1700, tower: 2300, mast: 4200, pillar: 1500, fuel: 1100, crate: 420 }, BRIGHT = { tent: 1.25, pillar: 1.1, fuel: 1.4, mast: 1.3, tower: 1.1 };
    this.objs = D.things.map(o => { const m = thingMesh(o), made = put({ dots: this.R.vao(scatter(m, DOTS[o.kind], rnd), [3, 3, 1]), solid: this.R.vao(flat(m), [3]) }, o.x, o.y, o.z, o.kind === 'mesa' ? 0 : o.yaw, o.r, o.h, BRIGHT[o.kind] || 1); made.src = o; return made; });
    for (const b of D.boxes) this.objs.push(this.building(b, put, rnd));
    if (!D.arch) return; const a = D.arch, am = archMesh(a);
    this.objs.push(put({ dots: this.R.vao(scatter(am, 3400, rnd), [3, 3, 1]), solid: this.R.vao(flat(am), [3]) }, 0, 0, 628, 0, 40, 60, 1)); Object.assign(this.objs[this.objs.length - 1], { y: 40, src: a });
  }
  building(b, put, rnd) { // walls lit by the moon, and windows that carry their own light
    const q = [], r = rnd, face = (n, area, fn) => { for (let i = 0; i < n; i++) q.push(fn()); }, big = b.style === 'glass' || b.style === 'lift', sides = [[1, 0, b.d, b.w], [-1, 0, b.d, b.w], [0, 1, b.w, b.d], [0, -1, b.w, b.d]];
    const per = b.style === 'rail' ? .3 : big ? 13 : b.style === 'palace' || b.style === 'wall' ? 2 : .5, cap = big ? 700 : 1500;
    for (const [nx, nz, half, off] of sides) {
      const pt = (u, y, len) => [nx ? nx * off : u, y, nz ? nz * off : u, nx * len, 0, nz * len, r()], area = half * 2 * b.h; for (let i = 0, n = Math.min(cap, area / per + 8); i < n; i++) q.push(pt((r() * 2 - 1) * half, r() * b.h, 1));
      if (big || b.style === 'office' || b.style === 'palace' || b.style === 'bridge') { const cw = b.style === 'palace' ? 5 : 3.3, ch = b.style === 'palace' ? 7 : 3.7, cols = Math.floor(half * 2 / cw), rows = Math.floor(b.h / ch); for (let y = 0; y < rows; y++) { const dark = r() < .3; for (let x = 0; x < cols; x++) if (r() < (dark ? .05 : b.style === 'palace' ? .75 : .42)) { const l = 2.3 + r() * r() * .75, k = big ? 5 : 12; for (let i = 0; i < k; i++) q.push(pt(-half + (x + .22 + r() * .56) * cw, (y + .25 + r() * .5) * ch, l)); } } }
      if (b.style === 'hangar' && nx > 0) for (let i = 0; i < 260; i++) q.push(pt((r() * 2 - 1) * half * .7, r() * b.h * .7, 2.45));
    }
    for (let i = 0, n = Math.min(cap, b.w * b.d * 4 / (b.style === 'rail' ? .3 : per)); i < n; i++) q.push([(r() * 2 - 1) * b.w, r() < .8 || b.y < 2 ? b.h : 0, (r() * 2 - 1) * b.d, 0, 1, 0, r()]); for (const p of q) if (p[4] && !p[1]) p[4] = -1;
    if (b.y > 20 && b.style === 'glass') for (let i = 0; i < 500; i++) q.push([(Math.floor(r() * 5) - 2) * 3.4 + r() * 1.4, 0, (r() * 1.4 - .5) * b.d, 0, -2.9, 0, r()]); // ceiling lamps over the open floor
    for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } const m = shape(); box(m, 0, b.h / 2, 0, b.w - .05, b.h / 2 - .03, b.d - .05);
    const o = put({ dots: this.R.vao(new Float32Array(q.flat()), [3, 3, 1]), solid: this.R.vao(flat(m), [3]) }, b.x, b.y, b.z, 0, b.r, b.h, b.style === 'glass' ? .8 : 1); o.src = b; o.big = big; return o;
  }

  put(x, y, z, l, s, red = 0) { if (this.nf < DFREE) this.free.set([x, y, z, l, s, red], 6 * this.nf++); }
  men(D, cam) { // fill the per-person data, camels last
    // Near people get every dot, far people a few hundred.
    const tier = p => { const d = Math.hypot(p.x - cam[0], p.y - cam[1], p.z - cam[2]); return d < 9 + 13 * this.q ? 0 : d < 22 + 34 * this.q ? 1 : 2; }, g = [[], [], [], [], []]; for (const p of D.people) if (p.state !== 'ride' && !(p.fade > 4)) g[p.kind === 3 ? 3 + (tier(p) > 1 ? 1 : 0) : tier(p)].push(p);
    const list = g.flat(), LOD = [1e9, 1300, 400, 1e9, 340]; let at = 0; this.groups = g.map((a, i) => { const q = [i < 3 ? this.man : this.camel, at, a.length, LOD[i]]; at += a.length; return q; });
    let rows = 0; list.forEach((p, i) => { if (p.kind === 3) { this.inst.set([p.x, p.y, p.z, p.yaw, p.ph, p.run, 0, 3, p.fall, p.sit, 0, p.size, 0, p.shiver, 0, 0], i * 16); return; }
      const g = p.rig; this.inst.set([i, p.fade || 0, p.mark && !p.lost ? 2 : p.kind === 1 ? 1 : 0, p.kind === 2 ? 1 : p.id % 3, p.id % 97, 0, 0, 0], i * 16); rows = i + 1; if (!g) { this.bones.fill(0, i * NB * 12, (i + 1) * NB * 12); return; } this.bones.set(g.mat, i * NB * 12); const x = p.x - g.ox, y = p.y - g.oy, z = p.z - g.oz; if (g.rag <= 0 && (x || y || z)) for (let b = 0; b < NB; b++) { const o = (i * NB + b) * 12; this.bones[o + 3] += x; this.bones[o + 7] += y; this.bones[o + 11] += z; } });
    const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.boneTex); if (rows) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NB * 3, rows, gl.RGBA, gl.FLOAT, this.bones, 0); gl.activeTexture(gl.TEXTURE0); this.up = D.m.y > 40 ? .3 : .12;
  }
  draw(D, S) {
    const gl = this.gl, R = this.R, W = R.canvas.width, Hh = R.canvas.height; let count = 0; this.men(D, S.cam); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.inst);
    const people = (p, k, prim, near, which) => { for (const [o, from, n, lod] of this.groups) { if (!n || (o === this.man) !== which || (near && lod < 500)) continue; const q = o[k]; gl.bindVertexArray(q.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); for (let j = 0; j < 4; j++) gl.vertexAttribPointer(4 + j, 4, gl.FLOAT, false, 64, from * 64 + j * 16); const nv = prim === gl.POINTS ? Math.min(q.n, lod) : q.n; gl.drawArraysInstanced(prim, 0, nv, n); if (prim === gl.POINTS) count += nv * n; } };
    const pose = (x, y, z, yaw, pit, roll, k = 1, ky = k, kz = k) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pit), d = Math.sin(pit), e = Math.cos(roll), f = Math.sin(roll), F = [b * c, d, -a * c], X0 = [a, 0, b], Y0 = V.cross(X0, F), X = X0.map((v, i) => v * e + Y0[i] * f), Y = Y0.map((v, i) => v * e - X0[i] * f); return new Float32Array([...X.map(v => v * k), 0, ...Y.map(v => v * ky), 0, ...F.map(v => -v * kz), 0, x, y, z, 1]); };
    const M = this.models, parts = []; // [model, matrix, breaking since, brightness]
    for (const c of D.trucks) { const f = c.fling, y = c.y + (f ? f.h : 0) + c.v * .004 * Math.sin(D.clock * 21 + c.i); parts.push([M[c.tank ? 'tank' : c.model], pose(c.x, y + (f ? .6 * Math.abs(Math.sin(f.roll)) : 0), c.z, c.yaw, c.pitch, f ? f.roll : 0), null, c.wreck ? .35 : 1.25]); }
    if (D.scene) parts.push(...D.scene.models(M, pose));
    for (const g of D.guns) { parts.push([M.base, pose(g.x, g.y, g.z, 0, 0, 0, 1.5), null, 1]); const k = (g.kick || 0) * 1.7; parts.push([M[g.kind], pose(g.x - Math.sin(g.yaw) * k, g.y, g.z + Math.cos(g.yaw) * k, g.yaw, g.pitch, 0, g.kind === 'light' ? 1.2 : 1.65), null, g.dead ? .35 : 1.2]); }
    for (const k of D.rockets) parts.push([{ dots: R.body, solid: R.bodySolid }, pose(k.x, k.y, k.z, yawOf(k.v[0], k.v[2]), Math.asin(k.v[1]), 0, k.kind === 'rocket' ? .6 : 2.15), null, 1.6]);
    const dr = D.door; if (dr) { const hold = Math.max(.02, dr.k); if (dr.k > .02 || dr.broken) parts.push([M.door, pose(dr.x, dr.y + dr.h * (1 - hold), dr.z, 0, 0, 0, dr.w, dr.h * hold, 12), dr.broken, 1.3]); }
    for (const a of D.aims) if (a.errand) { const [x, y, z] = a.fell ? [a.fell.x, a.fell.y, a.fell.z] : a.carry ? [D.m.x - D.m.sx * 1.1, D.m.y - 2.6, D.m.z + 1.4] : a.item; parts.push([M.cube, pose(x, y, z, D.clock * (a.carry || a.fell ? .3 : 1.4), 0, a.carry ? D.m.sx * .5 : 0, a.carry ? .9 : 1.5), null, 1.7]); }
    for (const o of this.objs) { const p = o.src?.tip; if (p && !o.src.broken) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), [hx, hz] = heading(p.yaw), ca = Math.cos(p.a), sa = Math.sin(p.a), rot = v => { const along = v[0] * hx + v[2] * hz, sx = v[0] - along * hx, sz = v[2] - along * hz, f2 = along * ca + v[1] * sa, u = v[1] * ca - along * sa; return [sx + hx * f2, u, sz + hz * f2]; }; const X = rot([c, 0, s]), Y = rot([0, 1, 0]), Z = rot([-s, 0, c]); o.M = new Float32Array([...X, 0, ...Y, 0, ...Z, 0, o.x, o.y, o.z, 1]); } }
    const seen = o => { const dx = o.x - S.cam[0], dz = o.z - S.cam[2], d = Math.hypot(dx, dz); return d < o.r + 30 || (dx * S.fwd[0] + dz * S.fwd[2]) / d > .45; };
    const holes = new Float32Array(80), ages = new Float32Array(20); D.holes.forEach((h, i) => { holes.set([h.x, h.y, h.z, h.r], i * 4); ages[i] = h.t; });
    // Shadow map around the place that matters.
    const c = S.focus, e = S.span, F = SUN.map(v => -v), rt = V.norm(V.cross(F, [0, 1, 0])), up = V.cross(rt, F), eye = c.map((v, i) => v + SUN[i] * 300), k = 1 / e, zz = -2 / 700;
    const sm = new Float32Array([rt[0] * k, up[0] * k * 2.2, -F[0] * zz, 0, rt[1] * k, up[1] * k * 2.2, -F[1] * zz, 0, rt[2] * k, up[2] * k * 2.2, -F[2] * zz, 0, -V.dot(rt, eye) * k, -V.dot(up, eye) * k * 2.2, V.dot(F, eye) * zz * 1, 1]);
    // z: distance along F from eye d -> ndc = d*2/700-1
    for (let i = 0; i < 3; i++) sm[2 + i * 4] = F[i] * 2 / 700; sm[14] = -V.dot(F, eye) * 2 / 700 - 1; for (const i of [12, 13]) sm[i] = Math.round(sm[i] * 512) / 512; // moves in whole steps, so shadow edges hold still
    const solids = (vp, all) => { let u = this.p.solid; gl.useProgram(u.p); gl.uniformMatrix4fv(u.u.uVP, false, vp); const one = (o, m) => { gl.uniformMatrix4fv(u.u.uM, false, m); gl.bindVertexArray(o.v); gl.drawArrays(gl.TRIANGLES, 0, o.n); };
      gl.uniform1i(u.u.uHN, D.holes.length); if (D.holes.length) gl.uniform4fv(u.u.uHole, holes); for (const o of this.objs) if (!o.src?.broken && !(o.src?.style === 'rail') && (all ? Math.hypot(o.x - c[0], o.z - c[2]) < e * 1.8 + o.r + o.h * 3 : seen(o))) one(o.solid, o.M); for (const [q, m, b] of parts) if (!b) one(q.solid, m); if (S.body) one(R.bodySolid, S.body);
      u = this.p.mansolid; gl.useProgram(u.p); gl.uniformMatrix4fv(u.u.uVP, false, vp); gl.uniform1f(u.u.uTime, D.clock); gl.uniform1f(u.u.uAimUp, this.up); people(u, 'solid', gl.TRIANGLES, !all, false); u = this.p.bodysolid; gl.useProgram(u.p); gl.uniformMatrix4fv(u.u.uVP, false, vp); gl.uniform1i(u.u.uBones, 1); people(u, 'solid', gl.TRIANGLES, !all, true); };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); solids(sm, true); R.post.begin();
    gl.viewport(0, 0, W, Hh); gl.colorMask(true, true, true, true); gl.clearColor(...S.pal.slice(0, 3), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false);
    const use = n => { const { p, u } = this.p[n]; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, S.vp); gl.uniformMatrix4fv(u.uSM, false, sm); gl.uniform3fv(u.uCam, S.cam); gl.uniform3fv(u.uSun, SUN); gl.uniform3fv(u.uFl, S.fl); gl.uniform1f(u.uI, S.i); gl.uniform1f(u.uFlR, S.flr); gl.uniform3fv(u.uRed, S.red); gl.uniform1f(u.uRI, S.ri); gl.uniform1f(u.uGold, n !== 'free' && S.gold ? 1 : 0); gl.uniform1f(u.uDay, 1.15 * (1 - (D.dark || 0) * (.66 + .1 * Math.sin(D.clock * 3.1) * Math.sin(D.clock * 1.7)))); gl.uniform1f(u.uFar, 1000); gl.uniform1f(u.uPx, S.px); gl.uniform1f(u.uTime, D.clock); gl.uniform4f(u.uBlast, ...(D.blast && !D.blast.quiet && D.blast.t < 9 ? [D.blast.x, D.blast.y, D.blast.z, D.blast.t] : [0, 0, 0, -1])); gl.uniform3fv(u.uC, S.pal); gl.uniform1f(u.uFade, S.fade); gl.uniform1i(u.uShade, 0); gl.uniform4fv(u.uLand, LAND); gl.uniform1i(u.uHN, D.holes.length); if (D.holes.length) { gl.uniform4fv(u.uHole, holes); gl.uniform1fv(u.uHoleT, ages); } return u; };
    let u = use('land'); gl.uniform1f(u.uHead, yawOf(S.fwd[0], S.fwd[2])); gl.bindVertexArray(this.land.v); gl.drawArrays(gl.TRIANGLES, 0, this.land.n); solids(S.vp, false);
    if (D.smokeN) { gl.bindBuffer(gl.ARRAY_BUFFER, this.smokeB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.smoke, 0, D.smokeN * 8); const { p, u } = this.p.billowsolid; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, S.vp); gl.uniform1f(u.uTime, D.clock); gl.uniform3fv(u.uCam, S.cam); gl.bindVertexArray(this.billow.solid.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.billow.solid.n, D.smokeN); }
    gl.colorMask(true, true, true, true); gl.depthMask(false); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shade);
    u = use('sky'); gl.bindVertexArray(this.sky.v); gl.drawArrays(gl.POINTS, 0, this.sky.n); count += this.sky.n;
    u = use('ground'); const hl = Math.hypot(S.fwd[0], S.fwd[2]) || 1; gl.uniform2fv(u.uAt, DLAYERS.flatMap(([, P]) => [S.cam[0] + S.fwd[0] / hl * P * .44, S.cam[2] + S.fwd[2] / hl * P * .44])); gl.bindVertexArray(this.ground.v); let first = 0; for (const [n] of DLAYERS) { const k = Math.floor(n * this.q); gl.drawArrays(gl.POINTS, first, k); first += n; count += k; }
    if (D.smokeN) { use('billow'); gl.bindVertexArray(this.billow.dots.v); const k = Math.floor(84 * Math.max(.5, this.q)); gl.drawArraysInstanced(gl.POINTS, 0, k, D.smokeN); count += k * D.smokeN; }
    if (R.post.level) { u = use('mote'); gl.uniform3fv(u.uFwd, S.fwd); const k = Math.floor((R.post.level > 1 ? 3200 : 1600) * this.q); gl.drawArrays(gl.POINTS, 0, k); count += k; }
    u = use('obj'); const dots = (o, m, alb, size, near, keep, n, br) => { gl.uniform4f(u.uBreak, ...(br ? [br.x, br.y, br.z, br.t] : [0, 0, 0, -1])); gl.uniformMatrix4fv(u.uM, false, m); gl.uniform1f(u.uAlb, alb); gl.uniform1f(u.uSize, size); gl.uniform1f(u.uNear, near); gl.uniform1f(u.uKeep, keep); gl.bindVertexArray(o.v); gl.drawArrays(gl.POINTS, 0, n || o.n); count += n || o.n; };
    for (const o of this.objs) if (seen(o)) { const d = Math.max(1, Math.hypot(o.x - S.cam[0], o.z - S.cam[2]) - o.r); dots(o.dots, o.M, o.alb, 1, .1 + d * .004, 1, Math.ceil(o.dots.n * Math.max(o.big ? .3 : .12, Math.min(1, (o.r + o.h) * (o.big ? 1.6 : 3.2) / d))), o.src?.broken); }
    for (const [q, m, b, alb] of parts) { const d = Math.hypot(m[12] - S.cam[0], m[13] - S.cam[1], m[14] - S.cam[2]); dots(q.dots, m, alb, .8, .06 + d * .003, 1, Math.ceil(q.dots.n * Math.max(.1, Math.min(1, 34 / d))), b); }
    if (S.body) dots(R.body, S.body, (1.5 + D.flash * 2.5) * wink(D.safe), .62, .05, 1);
    u = use('man'); gl.uniform1f(u.uAimUp, this.up); people(u, 'dots', gl.POINTS, false, false); u = use('body'); gl.uniform1i(u.uBones, 1); people(u, 'dots', gl.POINTS, false, true);
    use('free'); gl.bindVertexArray(this.freeV.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.freeV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.free, 0, this.nf * 6); gl.drawArrays(gl.POINTS, 0, this.nf); count += this.nf; if (D.debris.dirty) { D.debris.dirty = false; this.nr = D.debris.write(this.rub); gl.bindBuffer(gl.ARRAY_BUFFER, this.rubV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.rub, 0, this.nr * 6); } if (this.nr) { gl.bindVertexArray(this.rubV.v); gl.drawArrays(gl.POINTS, 0, this.nr); count += this.nr; } R.count = count; R.post.end(S.post);
  }
}

// Cameras, flame, beacon and drifting sand for the desert.
class WorldView {
  constructor(R) { this.r = new WorldRenderer(R); this.trail = []; this.flame = Array.from({ length: 520 }, () => ({ life: 0, wait: Math.random() * .3 })); this.sand = Array.from({ length: 420 }, () => [0, 0, 0, 0].map(Math.random)); }
  setLevel(D) { this.D = D; this.r.setLevel(D); this.trail = []; this.cam = null; this.flame.forEach(p => p.life = 0); }
  draw(dt, wdt, W, H, dpr, mode, pal, calm) { // dt: real time, wdt: world time
    const D = this.D, m = D.m, r = this.r, asp = W / H, c = D.clock, R = Math.random, over = D.off && !!D.blast && D.intro <= 0, title = mode === 'title', cut = title || D.intro > 0; if (D.launched) { D.launched = false; this.cam = null; this.trail = []; } r.nf = 0;
    const cp = Math.cos(m.pitch), [hx, hz] = heading(m.yaw), fw = [hx * cp, Math.sin(m.pitch), hz * cp], rt0 = [Math.cos(m.yaw), 0, Math.sin(m.yaw)], up0 = V.cross(rt0, fw), cr = Math.cos(m.roll), sr = Math.sin(m.roll), rt = rt0.map((v, i) => v * cr + up0[i] * sr), up = up0.map((v, i) => v * cr - rt0[i] * sr), sc = .95;
    const at = [m.x, m.y, m.z], body = new Float32Array([...rt.map(x => x * sc), 0, ...up.map(x => x * sc), 0, ...fw.map(x => -x * sc), 0, ...at, 1]), tail = at.map((v, i) => v - fw[i] * 1.25);
    // Camera: a slow opening shot of the camp, the chase, then a rising circle round the impact.
    let eye, look, fov = asp < 1 ? 78 : 60, tilt = 0; const T = cut ? D.spot(D.aims[0]) : D.goal(), C = D.cut;
    if (cut) { const k = title ? 0 : 1 - D.intro / 4, a = title ? C.a0 + Math.sin(c * .05) * .4 : C.a0 + (C.a1 - C.a0) * k, d = title ? C.d0 * 1.2 : C.d0 + (C.d1 - C.d0) * k; eye = [T[0] + Math.sin(a) * d, 0, T[2] + Math.cos(a) * d]; eye[1] = Math.max(ground(eye[0], eye[2]) + 1.3, T[1] + C.h + (title ? 1 : k * .4)); look = [T[0], T[1] + .4, T[2]]; fov = asp < 1 ? 58 : 40; this.cam = null; }
    else if (over) { const b = D.blast, t = Math.max(0, D.end ? b.t : Math.min(b.t, AFTER - D.between)); this.o ??= Math.atan2(this.cam ? this.cam.e[0] - b.x : 0, this.cam ? this.cam.e[2] - b.z : 1); const city = !LAND[0], a = city ? .35 - t * .05 : this.o + t * .1, d = 17 + 30 * (1 - Math.exp(-t * .55)); eye = [b.x + Math.sin(a) * d, 0, b.z + Math.cos(a) * d]; eye[1] = Math.max(ground(eye[0], eye[2]) + 3, b.y + (city ? 3 : 5 + 17 * (1 - Math.exp(-t * .5)))); look = [b.x, b.y + 1, b.z]; if (this.cam) { const k = Math.min(1, t * 1.4); eye = eye.map((v, i) => this.cam.e[i] * (1 - k) + v * k); look = look.map((v, i) => this.cam.l[i] * (1 - k) + v * k); }
      if (D.scene) { const s = D.scene.camera(asp), k = s.cut || !this.cam ? 1 : smooth(0, .8, D.scene.real); eye = s.eye; look = s.look; if (k < 1) { eye = eye.map((v, i) => this.cam.e[i] * (1 - k) + v * k); look = look.map((v, i) => this.cam.l[i] * (1 - k) + v * k); } if (asp < 1) fov = D.scene.part === 2 ? 60 : 70; } }
    else {
      this.o = undefined; const e = [m.x - hx * (7.2 + 2.2 * (m.b || 0)), m.y - fw[1] * 5 + 2.5, m.z - hz * (7.2 + 2.2 * (m.b || 0))], l = [m.x + fw[0] * 26, m.y + fw[1] * 26 + .4, m.z + fw[2] * 26]; const g = ground(e[0], e[2]) + 1; e[1] = Math.max(e[1], g); for (let i = 0; i < 6 && D.inBox(...e, .5); i++) { e[0] += (m.x - e[0]) * .22; e[1] += (m.y + .8 - e[1]) * .22; e[2] += (m.z - e[2]) * .22; }
      for (const o of D.things) if (o.kind === 'tunnel') { const [ax, , az] = axes(o.yaw), dx = e[0] - o.x, dz = e[2] - o.z, along = dx * -az + dz * ax, s = dx * ax + dz * az, u = e[1] - o.y, d = Math.hypot(s, u), R0 = o.r * .72; if (Math.abs(along) < o.h / 2 + 2 && d > R0 && Math.hypot(m.x - o.x, m.z - o.z) < o.h / 2 + 8 && d < o.r + 4) { const k = R0 / d - 1; e[0] += ax * s * k; e[2] += az * s * k; e[1] += u * k; } } // inside a hollow rock the camera stays inside too
      if (!this.cam) this.cam = { e, l }; const q = 1 - Math.exp(-wdt * 14), mv = wdt * m.v; this.cam.e = this.cam.e.map((v, i) => { const s = v + fw[i] * mv; return s + (e[i] - s) * q; }); this.cam.l = this.cam.l.map((v, i) => { const s = v + fw[i] * mv; return s + (l[i] - s) * q; }); eye = [...this.cam.e]; look = this.cam.l; tilt = m.roll * .32; fov += Math.max(0, m.v - 50) * .5 - D.flare * 24;
    }
    const j = calm ? 0 : Math.min(1.6, D.shake * .34); { const w = performance.now() / 1000, n = i => Math.sin(w * (23 + i * 7) + i) * .6 + Math.sin(w * (41 + i * 5) + i * 2) * .4; eye = eye.map((v, i) => v + n(i) * j); look = look.map((v, i) => v + n(i + 3) * j * 1.5); } this.fov = (this.fov || fov) + (fov - (this.fov || fov)) * Math.min(1, dt * 9); if (cut) this.fov = fov;
    const t = 1 / Math.tan(this.fov * Math.PI / 360), zn = .5, zf = 3300, lift = title ? .22 : 0, P = new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, title && asp > 1 ? -.35 : 0, -lift, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]);
    const F = V.norm(V.sub(look, eye)), S = V.norm(V.cross(F, [Math.sin(-tilt) * -F[2], Math.cos(tilt), Math.sin(-tilt) * F[0]])), U = V.cross(S, F), vp = mul(P, new Float32Array([S[0], U[0], -F[0], 0, S[1], U[1], -F[1], 0, S[2], U[2], -F[2], 0, -V.dot(S, eye), -V.dot(U, eye), V.dot(F, eye), 1]));

    this.eye = eye; this.axes = [S, U, F, eye, vp];
    // Flame and the long smoke trail.
    const flying = !cut && !over;
    if (flying) {
      for (const p of this.flame) { if (p.life <= 0) { p.wait -= wdt; if (p.wait > 0) continue; const a = R() * 6.28, q = Math.sqrt(R()) * .14; p.o = rt.map((v, i) => v * Math.cos(a) * q + up[i] * Math.sin(a) * q); p.v = 6 + R() * 9; p.max = p.life = (.1 + R() * R() * .35) * (1 + .9 * (m.b || 0)); p.wait = R() * .04; } p.life -= wdt; const k = 1 - p.life / p.max, d = k * p.max * p.v; r.put(...tail.map((v, i) => v - fw[i] * d + p.o[i] * (1 - k * .4)), (1.35 - k) * wink(D.safe), .8); }
      for (let i = 0, n = wdt * 330; i < n; i++) { if (R() > n - i) break; const b = R() * wdt * m.v + 1.2, w = .5; this.trail.push({ x: tail[0] - fw[0] * b + (R() - .5) * w, y: tail[1] - fw[1] * b + (R() - .5) * w - .2, z: tail[2] - fw[2] * b + (R() - .5) * w, vx: (R() - .5) * 1.4, vy: -.6 + R() * .5, vz: (R() - .5) * 1.4, life: 2.4 }); }
    }
    for (const p of this.trail) { p.life -= wdt; p.x += p.vx * wdt; p.y += p.vy * wdt; p.z += p.vz * wdt; r.put(p.x, p.y, p.z, -.5 * Math.min(1, p.life), .7); } this.trail = this.trail.filter(p => p.life > 0);
    for (const p of D.puffs) { const k = p.life / p.max; r.put(p.x, p.y, p.z, p.kind ? p.lum * k : -p.lum * Math.min(1, k * 2) * 1.3, p.size * (p.kind ? .6 + k * .5 : 1.3 - k * .4)); }
    for (const b of D.fireballs) if (b.t < 2.6) { // white heart, rolling fire, then a black cap of smoke that climbs
      const k = b.R / 9, grow = 1 - Math.exp(-b.t * 7), up2 = b.t * b.t * 1.6 + b.t * 1.5, n = b.t < 1.3 ? 900 : 460; for (let i = 0; i < n; i++) { const a = i * 2.399, u = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - u * u), lump = 1 + .3 * Math.sin(a * 3 + u * 9 + b.t * 5) + .22 * Math.sin(i * 17.3), w = (1.2 + 8.2 * grow + b.t * 1.7) * k * lump, l = 2.1 * Math.exp(-b.t * (2.3 + (i % 5) * .5)) * (1.1 - .5 * u); if (l < .05 && b.t < 1) continue; r.put(b.x + Math.cos(a) * q * w, Math.max(b.y - 1, b.y + u * w * .85 + up2), b.z + Math.sin(a) * q * w, l > .16 ? l : -.5 * Math.max(0, 1 - b.t / 2.6), 1.1 + .7 * Math.exp(-b.t * 3)); }
      if (b.t < .5) for (let i = 0; i < 190; i++) { const a = i * 2.399, u = 1 - 2 * (i + .5) / 190, q = Math.sqrt(1 - u * u), w = (b.t * 95 + 2 + (i % 7)) * k; r.put(b.x + Math.cos(a) * q * w, b.y + u * w, b.z + Math.sin(a) * q * w, 1.7 * (1 - b.t * 2), .9); } }
    for (const k of D.rockets) { const sam = k.kind !== 'rocket', lift = sam ? Math.max(0, 1 - k.age / 2.2) : 0, hold = k.rail > 0 ? smooth(.55, .1, k.rail) : 1, big = (sam ? 1.45 + 1.15 * lift : .42) * (.35 + .65 * hold), u = V.norm(V.cross(k.v, [.1, 1, .2])), w = V.cross(k.v, u); for (let i = 0, n = sam ? 150 + 200 * lift : 90; i < n; i++) { const q = (i * .6180339 + c * 7) % 1, a = i * 2.399, e = (.1 + .42 * Math.sin(Math.min(1, q * 1.7) * 2.6) * (sam ? .8 + .35 * Math.cos(q * 19) : 1)) * big, s = big * (sam ? .9 / (.35 + .65 * hold) + q * (6.5 + 5 * lift) : 1.6 + q * 6.5); r.put(k.x - k.v[0] * s + (u[0] * Math.cos(a) + w[0] * Math.sin(a)) * e, k.y - k.v[1] * s + (u[1] * Math.cos(a) + w[1] * Math.sin(a)) * e, k.z - k.v[2] * s + (u[2] * Math.cos(a) + w[2] * Math.sin(a)) * e, (2.1 - q * 1.7) * hold, sam ? 1.35 : 1.1); }
      if (sam) { const d = Math.hypot(k.x - eye[0], k.y - eye[1], k.z - eye[2]), w0 = (1.1 + d * .008) * (.4 + .6 * hold), n = 40 + 50 * lift; for (let i = 0; i < n; i++) { const a = i * 2.399, u = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - u * u) * w0, s = big * 1.5; r.put(k.x - k.v[0] * s + Math.cos(a) * q, k.y - k.v[1] * s + u * w0, k.z - k.v[2] * s + Math.sin(a) * q, 2 * hold, 1.5); } } // seen from far off, the engine is a small sun
      if (sam && k.age < 1.9 && !(k.rail > 0)) { const [x, y, z] = k.pad, t = k.age - .55, R2 = 3 + t * 46, l = 1.5 * Math.max(0, 1 - t / .9); if (l > .05) for (let i = 0; i < 150; i++) { const a = i / 150 * 6.283, X = x + Math.cos(a) * R2, Z = z + Math.sin(a) * R2; r.put(X, Math.max(y, ground(X, Z)) + .5 + (i % 4) * .5, Z, l, 1.2); } } } // the shock runs out across the ground
    for (const b of D.bursts) if (b.from) { const k = 1 - b.t / b.T, L = 230 * b.T; for (let i = 0; i < 12; i++) { const q = k - i * .8 / L; if (q > .02) r.put(b.from[0] + (b.x - b.from[0]) * q, b.from[1] + (b.y - b.from[1]) * q, b.from[2] + (b.z - b.from[2]) * q, 2 - i * .14, 1.5 - i * .09); } } // the shells themselves, white hot
    for (const b of D.bullets) for (let i = 0; i < 7; i++) r.put(b.x - b.v[0] * i * .55, b.y - b.v[1] * i * .55, b.z - b.v[2] * i * .55, 1.3 - i * .15, .95 - i * .07);
    for (const b of D.birds) { const w = b.up ? Math.sin(b.ph + b.i) * .5 : -.12, q = b.up ? .55 : .2; r.put(b.x, b.y, b.z, -1.6, .9); for (const s of [-1, 1]) { r.put(b.x + s * q, b.y + w * .6, b.z, -1.4, .75); r.put(b.x + s * q * 1.9, b.y + w * 1.4, b.z + .1, -1.2, .6); } }
    // Campfire.
    if (D.fire) { const [fx, fz] = D.fire, fy = ground(fx, fz); for (let i = 0; i < 150; i++) { const q = (c * (.7 + (i % 7) * .09) + i * .137) % 1, a = i * 2.4, w = (1 - q) * .55; r.put(fx + Math.cos(a) * w + Math.sin(c * 5 + i) * .1 * q, fy + .1 + q * (1.2 + (i % 5) * .35), fz + Math.sin(a) * w, 1.3 * (1 - q) + .1, .8); }
    for (let i = 0; i < 90; i++) { const q = (c * .16 + i * .0817) % 1; r.put(fx + q * 7 + Math.sin(i * 3 + c) * q * 1.5, fy + 2 + q * 16, fz + Math.cos(i * 5) * q * 1.6, -.5 * (1 - q), .7); } }
    this.scenery(D, eye, c); if (over && D.scene) D.scene.draw({ put: (...a) => r.put(...a) }, eye, c);
    // The target's red light: a glow about the body and a thin column that can be found from far away.
    const pulse = .8 + .2 * Math.sin(c * 5); let live = 0, goldNear = false, redAt = T, rd = 1e9;
    for (const [x, y, z, k, a] of D.glows()) { const gd = Math.hypot(x - eye[0], y - eye[1], z - eye[2]), item = a?.errand, gem = a?.jewel, hh = Math.max(2.5, Math.min(75, gd * .085)), n = cut ? 26 : 260, big = a?.who?.state === 'ride' || a?.car || !a || a?.at; if (gem) continue; if (gd < rd && !item) { rd = gd; redAt = [x, y, z]; live = k; goldNear = D.gold && a?.role === 'primary'; } const hue = item ? 0 : D.gold && a?.role === 'primary' ? 2 : 1;
      for (let i = 0; i < n; i++) { const q = (i * .6180339 + c * .22) % 1, b = Math.sin(i * 91.7) * 50 + c * .8, w = (.15 + (i % 7) * .05 + gd * .0012) * (1 + q * .7); r.put(x + Math.cos(b) * w, y - .4 + q * hh, z + Math.sin(b) * w, (1.15 * Math.pow(1 - q, 1.4) + .04) * k * pulse, .7 + Math.min(.6, gd / 500), hue); }
      for (let i = 0; i < 80; i++) { const b = i * 2.399, u = 1 - i / 40, q = Math.sqrt(Math.max(0, 1 - u * u)), w = (1.5 + ((c * .7 + i * .31) % 1) * 1.3) * (big ? 1.9 : 1); r.put(x + Math.cos(b) * q * w, y + u * w, z + Math.sin(b) * q * w, .42 * k, .55, hue); }
      if (item) { const w = a.carry ? 9 : 5; for (let i = 0; i < 90; i++) { const b = i / 90 * 6.283 + c * .4; r.put(x + Math.cos(b) * w, y + Math.sin(b) * w, z, .9, .8); } } }
    for (const a of D.aims) if (a.jewel && !a.done && !title) { // the jewel, turning in its hiding place
      const [x, y, z] = a.at, d = Math.hypot(x - eye[0], y - eye[1], z - eye[2]); if (d > 620 || (cut && d > 60)) continue; const far = Math.min(1, d / 260); drawJewel((...q) => r.put(...q), x, y + Math.sin(c * 1.3) * .25, z, 1.35 + far * 1.5, c, eye, d < 70 ? 1 : d < 180 ? .4 : .15, 1 + far * .5);
      if (a.rope) for (let i = 0; i < 40; i++) r.put(x + Math.sin(c * 2 + i * .1) * .05, y + 1.2 + i * .115, z, .6, .55);
      if (a.found) for (let i = 0; i < 70; i++) { const b = i / 70 * 6.283 + c * .4; r.put(x + Math.cos(b) * 3.4, y + Math.sin(b) * 3.4, z, .8, .7); } }
    // Blown sand gives the air its speed.
    const B = 46; for (const s of this.sand) { const w = v => ((v % B) + B) % B - B / 2, x = eye[0] + F[0] * 18 + w(s[0] * B + c * 7 - eye[0] - F[0] * 18), z = eye[2] + F[2] * 18 + w(s[1] * B + c * 2 - eye[2] - F[2] * 18), y = ground(x, z) + s[2] * s[2] * 14 + .3; r.put(x, y, z, -.35 - s[3] * .4, .5); }

    const bt = over ? D.blast.t : 0, near = Math.hypot(T[0] - m.x, T[2] - m.z), fx = D.fire?.[0] ?? T[0] - 4, fz = D.fire?.[1] ?? T[2] + 4, fy = D.fire ? ground(fx, fz) : T[1] - 1, camp = cut || over || near < 230, quiet = D.blast?.quiet, fc = over ? [D.blast.x, D.blast.y, D.blast.z] : camp ? [T[0], T[1], T[2]] : [m.x + hx * 62, ground(m.x + hx * 62, m.z + hz * 62), m.z + hz * 62];
    const b0 = D.blast && !D.blast.quiet && D.intro <= 0 && !title ? D.blast : null, bs = b0 ? onScreen(vp, [b0.x, b0.y, b0.z]) : null, foc = t / 2, ms = onScreen(vp, at), ts = onScreen(vp, tail.map((v, i) => v - fw[i] * 1.5)), sd = [Math.sin(-.2) * Math.cos(.1), Math.sin(.1), -Math.cos(-.2) * Math.cos(.1)];
    const post = { pal, cold: pal[11] > .95, near: zn, far: zf, t: performance.now() / 1000, dpr, sun: sunAt(vp, eye.map((v, i) => v + sd[i] * 2900), .75 * (1 - (D.dark || 0))), mid: flying && ms[2] > 0 ? ms : [.5, .5], focus: flying ? D.flare : 0, smear: calm || !flying ? 0 : Math.min(1, .75 * (m.b || 0) + Math.max(0, m.v - 58) * .008) * (1 - D.flare),
      ring: !calm && bs && bs[2] > 1 && b0.t < 1.1 ? [bs[0], bs[1], Math.min(3, (2 + b0.t * 70) * foc / bs[2]), .05 * Math.exp(-b0.t * 3.2)] : null, heat: flying && !calm && ts[2] > 1 ? [ts[0], ts[1], 2 * foc / ts[2], 1 + (m.b || 0)] : null, exp: b0 ? 1 + .55 * Math.exp(-b0.t * 9) - .3 * Math.exp(-b0.t * 1.3) * (1 - Math.exp(-b0.t * 7)) : title ? 1.35 : 1 };
    let pad = null, blaze = 0; if (flying) for (const k of D.rockets) if (k.pad && k.age < 1.5) { const d = Math.hypot(k.pad[0] - eye[0], k.pad[2] - eye[2]), l = smooth(0, .3, k.age) * smooth(1.5, .8, k.age) * (k.rail > 0 ? .6 : 1) * Math.max(0, 1 - d / 700); if (l > blaze) { blaze = l; pad = [k.pad[0], k.pad[1] + 3 + Math.max(0, k.age - .55) * 9, k.pad[2]]; } } if (blaze) post.exp += .18 * blaze; // while a launcher fires, its fire is the light in the scene
    const scald = flying && !calm ? D.sear || 0 : 0; if (flying) for (const g of D.guns) if (g.kind === 'laser' && g.fire > 0 && !pad) { const e = g.hits && Math.hypot(g.last?.[0] - eye[0], g.last?.[2] - eye[2]) < 160 ? g.last : g.from, l = Math.max(0, 1 - Math.hypot(e[0] - eye[0], e[2] - eye[2]) / 260); if (l > .1) { blaze = l * .8; pad = [e[0], e[1] + 1.5, e[2]]; } } // the beam lights what it burns
    if (scald > .02) { post.exp += scald * (.32 + .22 * Math.sin(c * 47)); post.smear = Math.max(post.smear, scald * .9); if (ms[2] > 0) { post.heat = [ms[0], ms[1] + .1, .75, 1 + scald * 3]; post.ring ||= [ms[0], ms[1], .05 + (c * 2.1 % 1) * .8, .016 * scald * (1 - c * 2.1 % 1)]; } } // air boiling round the rocket
    post.glow = .62 + scald * .5; r.draw(D, { post, vp, cam: eye, fwd: F, focus: fc, span: cut ? 46 : over ? D.scene ? 105 : 75 : camp ? 85 : 100, body: flying ? body : null, fl: pad && !over ? pad : over ? D.scene?.high && D.scene.part ? D.scene.lamp() : [D.blast.x, D.blast.y + 2.5 + bt * 5, D.blast.z] : cut ? [fx, fy + 1.4, fz] : tail.map((v, i) => v - fw[i] * .5 + (i === 1 ? .15 : 0)), i: over ? (quiet ? 0 : 7 * Math.exp(-bt * 5) + 2.6 * Math.exp(-bt * 1.5) + .3 * Math.exp(-bt * .25) + (D.scene ? (D.scene.high ? 1.9 : .75) * smooth(.1, .8, bt) * (.8 + .2 * Math.sin(c * 19) * Math.sin(c * 7.3)) + 1.3 * D.scene.heat : 0)) : cut ? .75 + .1 * Math.sin(c * 13) : pad ? 1.1 + 5 * blaze * (.85 + .15 * Math.sin(c * 43)) : 1.1, flr: pad && !over ? 34 : over ? 16 + (D.scene ? 8 : 0) + 26 * Math.exp(-bt * 6) : cut ? 5 : 4.2, red: redAt, gold: goldNear, ri: .8 * live * pulse, px: Math.min(W, H * .62) / 430 * dpr, pal, fade: cut && !title ? Math.min(1, (4 - D.intro) * 2, D.intro * 3 + .02) : 1 });
  }
  // The sky after the codes: rockets climbing from every horizon, bending over the mountain, one trail across another. Scenery only; the ones that hunt are in D.rockets.
  barrage(D, eye) {
    const r = this.r, s = D.storm, N = 170, P = 11, L = 38;
    for (let i = 0; i < N; i++) {
      const w = s.t - (i / N) * P * .98 - .4; if (w < 0) continue; const n = Math.floor(w / P), born = s.t - (w - n * P); if (s.over !== undefined && born > s.t - s.over) continue; const age = w - n * P, h = k => { const v = Math.sin((i + n * 7.3 + k) * 127.1) * 43758.5; return v - Math.floor(v); };
      const a = i * 2.399963 + n, R = 260 + 1050 * h(1), x0 = Math.cos(a) * R, z0 = Math.sin(a) * R, y0 = ground(x0, z0), b = a + 3.14 + (h(2) - .5) * 1.5, sp = 40 + 40 * h(3), up = 62 + 46 * h(4);
      for (let j = 0; j < L; j++) { const t = age - j * j * .0036 - j * .018; if (t < 0) break; const g = Math.pow(t, 1.7) * sp * .32, f = j / L, wob = Math.sin(t * 4 + i) * (1 + f * 5), y = y0 + up * t * (1 - .028 * t), fade = Math.min(1, (P - age) / 1.5), x = x0 + Math.cos(b) * g + Math.sin(b) * wob, z = z0 + Math.sin(b) * g - Math.cos(b) * wob, d = Math.hypot(x - eye[0], y - eye[1], z - eye[2]), o = j < 3 ? 0 : (1 + f * 9) * (h(j) - .5), u = j < 3 ? 0 : (1 + f * 9) * (h(j + 50) - .5); r.put(x + o, y + u, z - o, fade * (j < 2 ? 2.4 : j < 7 ? 1.3 : .8 * (1 - f)), Math.min(6, (j < 2 ? 1.5 : 1 + f * 1.1) * Math.max(1, d / 210))); }
    }
  }
  // Lasers: the aiming thread while one charges, then the beam, the line it has burnt, and the metal still glowing on the rocket.
  beams(D, eye, c) {
    const r = this.r, R = Math.random;
    for (const g of D.guns) if (g.kind === 'laser' && !g.dead && g.from && (g.heat || g.fire > 0)) {
      const o = g.from, v = g.dir, L = g.len, u = V.norm(V.cross(v, [0, 1, 0])), w = V.cross(u, v), mid = Math.max(0, Math.min(L, V.dot(V.sub(eye, o), v)));
      const at = (s, a, e, l, z) => { const x = o[0] + v[0] * s + (u[0] * Math.cos(a) + w[0] * Math.sin(a)) * e, y = o[1] + v[1] * s + (u[1] * Math.cos(a) + w[1] * Math.sin(a)) * e, q = o[2] + v[2] * s + (u[2] * Math.cos(a) + w[2] * Math.sin(a)) * e; r.put(x, y, q, l, z * Math.max(1, Math.hypot(x - eye[0], y - eye[1], q - eye[2]) / 130)); };
      if (g.heat) { const k = g.heat, b = (.25 + .9 * k) * (k > .8 ? (c * 22 % 1 < .5 ? 1.6 : .3) : 1); for (let i = 0; i < 220; i++) at(((i + c * 3 % 1) / 220) * L, 0, .03, b * .7, .7); for (let i = 0; i < 90; i++) { const q = (i * .618 + c * 1.6) % 1, a = i * 2.4 + q * 5; at((1 - q) * 5 * k, a, (1 - q) * 5.5 * (.4 + k), q * 1.9 * k, .9); } for (let i = 0; i < 40; i++) at(R() * .4, R() * 6.3, R() * .9 * k, 2 * k, 1.1); continue; }
      const age = LASER.burn - g.fire, on = Math.min(1, age * 14) * Math.min(1, g.fire * 7), f = on * (.85 + .3 * R()), W = 1 + 1.6 * Math.exp(-age * 7);
      const pick = i => i % 2 ? Math.max(0, Math.min(L, mid + (R() - .5) * 150 * (.15 + R()))) : (i / 1500 + R() * .001) * L;
      for (let i = 0; i < 2000; i++) at(pick(i), R() * 6.283, .5 * W * Math.sqrt(R()), 3.4 * f, 1.9);
      for (let i = 0; i < 700; i++) { const s = pick(i); at(s, s * .55 - c * 30 + (i % 4 > 1 ? 3.14 : 0), (1.35 + .25 * Math.sin(s * .2 + c * 9)) * W, 1.5 * f, 1.2); }
      for (let i = 0; i < 700; i++) { const s = pick(i); at(s, R() * 6.283, 1.2 + 6 * R() * R(), .75 * f, .9); }
      for (let i = 0; i < 90; i++) { const a = R() * 6.283, q = R(); at(q * 3, a, 2.6 * W * q * R(), 2.4 * f, 1.3); if (g.hits) at(L - R() * 2, a, 3.4 * R() * R(), 2.6 * f, 1.5); }
    }
    for (let i = 0; i < D.scars.length; i++) { const [x, y, z, t] = D.scars[i], a = D.clock - t, l = 2.2 * Math.exp(-a / 1.3) + .5 * Math.exp(-a / 4) * (.6 + .4 * Math.sin(i * 7 + c * 6)), d = Math.max(1, Math.hypot(x - eye[0], z - eye[2]) / 150); for (let j = 0; j < 4; j++) r.put(x + Math.sin(i * 12.9 + j * 4) * .5, y + .12 + .1 * j, z + Math.cos(i * 7.7 + j * 5) * .5, l * (1 - j * .15), 1.1 * d); }
    if (D.scorch > .02 && !D.off) { const m = D.m, [hx, hz] = heading(m.yaw), cp = Math.cos(m.pitch), k = D.scorch; for (let i = 0; i < 260; i++) { const s = -2 + (i * .618 % 1) * 3.2, a = i * 2.399, e = .56, n = Math.sin(i * 3.7) * .5 + .5; if (n > k + .15) continue; r.put(m.x + hx * cp * s - hz * Math.cos(a) * e, m.y + Math.sin(m.pitch) * s + Math.sin(a) * e, m.z + hz * cp * s + hx * Math.cos(a) * e, (1.1 + .9 * Math.sin(c * 11 + i)) * k * 1.2, .6); } }
  }
  scenery(D, eye, c) { // searchlights, rotors, traffic, parachutes: things that are only light and motion
    const r = this.r;
    for (const g of D.guns) if (g.kind === 'light' && !g.dead && g.dir) { const d = g.dir, u = V.norm(V.cross(d, [0, 1, 0])), w = V.cross(d, u), k = g.hot ? 2.2 : 1; if (Math.hypot(g.x - eye[0], g.z - eye[2]) < 900) for (let i = 0; i < 190; i++) { const q = (i * .6180339) % 1, s = 3 + q * 270, a = i * 2.399 + c * .6, e = s * .062 * Math.sqrt((i * .7548) % 1); r.put(g.x + d[0] * s + (u[0] * Math.cos(a) + w[0] * Math.sin(a)) * e, g.y + d[1] * s + (u[1] * Math.cos(a) + w[1] * Math.sin(a)) * e, g.z + d[2] * s + (u[2] * Math.cos(a) + w[2] * Math.sin(a)) * e, (.42 * (1 - q) + .06) * k, .75); } }
    for (const p of D.people) if (p.bang !== undefined && p.state !== 'still') { // the instant a guard understands
      const t = p.bang, d = Math.hypot(p.x - eye[0], p.y - eye[1], p.z - eye[2]), pop = t < .1 ? t / .1 * 1.35 : 1 + .35 * Math.exp(-(t - .1) * 14) * Math.cos((t - .1) * 30), k = Math.max(1, Math.min(9, d * .03)) * pop, l = 1.5 * Math.min(1, (1.5 - t) * 4), b = p.y + 3.3 * p.size + Math.max(0, k - 1) * .3, rx = -(p.z - eye[2]) / d, rz = (p.x - eye[0]) / d;
      for (let i = 0; i < 130; i++) { let x, y; if (i < 34) { const a = i * 2.399, w = .15 * Math.sqrt(i / 34); x = Math.cos(a) * w; y = .15 + Math.sin(a) * w; } else { const u = (i * .6180339) % 1; y = .45 + u * 1.15; x = (((i * .7548) % 1) - .5) * (.13 + .2 * u); } r.put(p.x + rx * x * k, b + y * k, p.z + rz * x * k, l, 1.05); } }
    if (D.intro <= 0) for (const q of D.boosts) { const d = q.z - eye[2]; if (q.got || d > 6 || d < -620) continue; const far = Math.min(1, -d / 300), n = far > .6 ? 40 : 84; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + c * .9, w = 4 + (i % 2) * .35; r.put(q.x + Math.cos(a) * w, q.y + Math.sin(a) * w, q.z, 1.05 + .3 * Math.sin(a * 3 - c * 8), .95); } if (far < .8) for (let i = 0; i < 48; i++) { const u = (i % 12) / 12, k = Math.floor(i / 12), s = k % 2 ? 1 : -1; r.put(q.x + s * (1 - u) * 1.7, q.y - 1.5 + u * 1.5 + (k >> 1) * 1.5, q.z, .7 + .5 * Math.sin(c * 8 - (k >> 1) * 1.6), .85); } }
    if (D.m.b > .05 && !D.off) for (let i = 0; i < 70; i++) { const a = i * 2.399, w = 3 + (i % 9) * 1.1, s = 34 - ((c * 95 + i * 17.3) % 52), m = D.m, [hx, hz] = heading(m.yaw); r.put(m.x + hx * s - hz * Math.cos(a) * w, m.y + Math.sin(a) * w + Math.sin(m.pitch) * s, m.z + hz * s + hx * Math.cos(a) * w, .7 * m.b, .55); } // the air streams past
    if (D.terminal && !D.terminal.dead) { const q = D.terminal, on = !!D.storm; for (let i = 0; i < 150; i++) { const x = (i % 25) / 12 - 1, y = Math.floor(i / 25) / 5, b = on ? ((c * 3) % 1 < .5 ? 1.5 : .3) : .35 + .8 * (Math.sin(i * 12.9 + Math.floor(c * 5 + i * .37)) > .2); r.put(q.x + x * 1.5, q.y + .25 + y * 1.05, q.z - .1, b, .5); } for (let i = 0; i < 60; i++) r.put(q.x + Math.cos(i * .105) * 3.6, q.y - 1.1, q.z + .6 + Math.sin(i * .105) * 3.6, .5 + .4 * Math.sin(c * 6 - i * .42), .6); }
    if (D.storm) this.barrage(D, eye); this.beams(D, eye, c);
    for (const h of D.trucks) if (h.model === 'plane' && !h.wreck) { const [hx, hz] = heading(h.yaw), cp = Math.cos(h.pitch), sp = Math.sin(h.pitch); // four propellers and the lamps on the wing tips
      for (const x of [-7.6, -4.2, 4.2, 7.6]) for (let i = 0; i < 30; i++) { const a = (i % 3) * 2.094 + (h.spin || 0) * 1.7 + x, q = .3 + (i / 30) * 1.7, X = x + Math.cos(a) * q, Y = 3.55 + Math.sin(a) * q, F = 3.75; r.put(h.x - hz * X + hx * (F * cp - Y * sp), h.y + Y * cp + F * sp, h.z + hx * X + hz * (F * cp - Y * sp), .75, .6); }
      if ((D.clock * 1.4) % 1 < .5) for (const x of [-12.5, 12.5]) for (let i = 0; i < 14; i++) r.put(h.x - hz * x + hx * .8 + Math.sin(i * 7) * .35, h.y + 4.2 + Math.cos(i * 5) * .35, h.z + hx * x + hz * .8 + Math.sin(i * 3) * .35, 1.5, .8); }
    for (const h of D.trucks) if (h.model === 'heli' && !h.wreck) { const [hx, hz] = heading(h.yaw); for (let i = 0; i < 84; i++) { const a = (i % 4) * 1.5708 + (h.spin || 0) + (i % 3) * .05, q = .5 + (i / 84) * 5; r.put(h.x + Math.cos(a) * q, h.y + 2.9, h.z + Math.sin(a) * q, .8, .65); } if (!h.leaves) for (let i = 0; i < 40; i++) { const q = i / 40; r.put(h.x + hx * (3 + q * 26) + Math.sin(i * 9) * q * 4, h.y - q * 15, h.z + hz * (3 + q * 26) + Math.cos(i * 7) * q * 4, .5 * (1 - q), .7); } }
    for (const [x, dir] of D.traffic) for (let i = 0; i < 46; i++) { const z = ((i * 31.7 + c * 15 * dir + 20000) % 1450) - 250; for (const s of [-.6, .6]) { r.put(x + s, .8, z + (i % 5) * 2, .95, .9); r.put(x + s, .9, z + (i % 5) * 2 - dir * 4, .3, .7); } }
    if (D.traffic.length) for (let i = 0; i < 60; i++) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) r.put(s * 26 + (k % 2) * .4, 7.5 + (k >> 1) * .4, i * 24 - 180, 1.1, .95); // street lamps
    for (const a of D.aims) { if (a.fell) { const f = a.fell, k = Math.min(1, f.t * 1.5), down = f.y < ground(f.x, f.z) + .8 ? Math.max(0, 1 - (f.land = (f.land || 0) + .01)) : 1; for (let i = 0; i < 220; i++) { const u = Math.sqrt(i / 220), b = i * 2.399, w = 4.6 * u * k; r.put(f.x + Math.cos(b) * w, f.y + (4 + 2.6 * (1 - u * u)) * down, f.z + Math.sin(b) * w, -1.5, .85); } for (let i = 0; i < 40; i++) { const b = (i % 4) * 1.57, q = (i >> 2) / 10; r.put(f.x + Math.cos(b) * 4.4 * q, f.y + (.6 + 3.4 * q) * down, f.z + Math.sin(b) * 4.4 * q, -1, .5); } }
      if (a.carry) for (let i = 0; i < 16; i++) { const q = i / 16, m = D.m; r.put(m.x - m.sx * 1.1 * q, m.y - 2.3 * q, m.z + 1.4 * q, .7, .5); }
      if (a.errand && !a.done) { const [x, y, z] = a.to; for (let i = 0; i < 70; i++) { const b = i / 70 * 6.283; r.put(x + Math.cos(b) * 7, ground(x + Math.cos(b) * 7, z + Math.sin(b) * 7) + .3, z + Math.sin(b) * 7, a.carry ? 1.1 : .5, .8); } } }
  }
}
