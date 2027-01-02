// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// Draws everything as round dots. Solid shapes are also drawn invisibly into the depth buffer,
// so that near rock hides what is behind it without ever showing a surface.
const LAYERS = [[8000, 9], [8500, 19], [8000, 42], [4500, 90]]; // cave dots: how many, and how many metres ahead they cover
const N_CAVE = LAYERS.reduce((a, l) => a + l[0], 0), N_ROCK = 2000, N_BODY = 3000, N_FREE = 13000, VIEW = 92;

const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uCam, uL1, uL2; uniform float uI1, uI2, uReach, uPx, uFocal, uTime;
uniform int uRods, uSelf; uniform vec4 uA[6], uB[6]; uniform vec4 uGate; uniform float uGateR;
uniform vec3 uFin; uniform float uNear;
out float vLum; out float vA; out float vRed;
float shadow(vec3 P){
  float k = 1.;
  vec3 d = P - uL1;
  for(int i=0;i<uRods;i++){ if(i==uSelf) continue;
    vec3 a=uA[i].xyz, e=uB[i].xyz-a, r=uL1-a;
    float A=dot(d,d), E=dot(e,e), f=dot(e,r), c=dot(d,r), b=dot(d,e), D=A*E-b*b;
    float t=D>1e-4?clamp((b*f-c*E)/D,0.,1.):0.; float u=clamp((b*t+f)/E,0.,1.); t=clamp((b*u-c)/A,0.,1.);
    float gap=length(uL1+d*t-a-e*u)-mix(uA[i].w,uB[i].w,u);
    if(t>.02&&t<.98){ float w=.12+.5*t; k*=mix(.06,1.,smoothstep(-w,w*.6,gap)); }
  }
  if(uGateR>0. && uSelf!=99 && P.z<uGate.z-.4 && uL1.z>uGate.z){
    vec3 q=uL1+d*((uGate.z-uL1.z)/d.z); k*=mix(.06,1.,smoothstep(.35,-.35,length(q.xy-uGate.xy)-uGateR)); }
  // The missile's own fins throw four soft shadows forward along the walls.
  vec3 n=normalize(d); float side=length(n.xy-uFin.xy*-n.z), ang=atan(n.y-uFin.y,n.x-uFin.x);
  float fin=smoothstep(.62,.95,abs(cos(ang*2.+.785*2.)));
  k*=1.-.6*fin*smoothstep(0.,.25,-n.z)*smoothstep(1.2,.4,side)*uFin.z;
  return k;
}
float light(vec3 P, vec3 N, float alb){
  vec3 d=uL1-P; float r=length(d), q=r/(uReach*.62);
  float l=uI1*(.05+2.6*pow(max(dot(N,d)/r,0.),1.5))*shadow(P)/(1.+pow(q,1.7));
  d=uL2-P; r=length(d); q=r/7.5; l+=uI2*(.12+.9*max(dot(N,d)/r,0.))/(1.+q*q);
  return l*alb;
}
void dot_(vec3 P, float lum, float size, float keep){
  gl_Position=uVP*vec4(P,1.); float w=max(gl_Position.w,.1);
  vec4 q=uVP*vec4(P+normalize(uCam-P)*uNear,1.); gl_Position.z=q.z/q.w*gl_Position.w; // so a dot is never cut by its own surface
  float on=smoothstep(keep*.2,keep*.2+.05,lum);
  vRed=0.; vLum=lum; vA=on*smoothstep(.02,.2,lum);
  float s=size*(.75+2.1*pow(min(lum,1.3),.65))*on*clamp(pow(9./w,.45),.55,1.7);
  gl_PointSize=max(s,.0)*uPx+1.; { float z=gl_PointSize, m=max(z,2.8); vA*=z*z/(m*m); gl_PointSize=m; } if(s<.15) gl_Position=vec4(2.,2.,2.,1.);
}`;
const FRAG = `#version 300 es
precision highp float; in float vLum; in float vA; in float vRed; uniform vec3 uC[4]; uniform float uFade; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.62,r)*vA;
  vec3 c=mix(uC[0],uC[1],smoothstep(.0,.16,vLum)); c=mix(c,uC[2],smoothstep(.12,.5,vLum)); c=mix(c,uC[3],smoothstep(.5,1.05,vLum));
  vec3 e=mix(vec3(.45,.0,.015),vec3(1.,.07,.06),smoothstep(.05,.55,vLum)); e=mix(e,vec3(1.,.55,.48),smoothstep(1.,1.6,vLum)); vec3 au=mix(vec3(.36,.17,.0),vec3(1.,.66,.08),smoothstep(.05,.55,vLum)); au=mix(au,vec3(1.,.93,.62),smoothstep(1.,1.6,vLum)); vec3 pk=mix(vec3(.24,.0,.36),vec3(1.,.1,.72),smoothstep(.05,.5,vLum)); pk=mix(pk,vec3(1.,.74,.96),smoothstep(.95,1.6,vLum)); vec3 fi=mix(vec3(.3,.02,.0),vec3(1.,.13,.02),smoothstep(.08,.55,vLum)); fi=mix(fi,vec3(1.,.5,.08),smoothstep(.7,1.1,vLum)); fi=mix(fi,vec3(1.,.93,.6),smoothstep(1.25,1.75,vLum)); vec3 ho=mix(vec3(.02,.13,.26),vec3(.32,.85,1.),smoothstep(.05,.55,vLum)); ho=mix(ho,vec3(.93,1.,1.),smoothstep(.9,1.6,vLum)); e=vRed>4.5?ho:vRed>3.5?fi:vRed>2.5?pk:vRed>1.5?au:e; c=mix(c,e,min(vRed,1.)); c*=1.+.7*smoothstep(1.,2.,vLum); a*=uFade; o=vec4(c*a,a); }`;
const VS_CAVE = COMMON + `
layout(location=0) in vec4 a; layout(location=1) in vec2 b; // s,theta,rand,rand2 ; period,layer
uniform sampler2D uGrid; uniform float uS, uRun, uEnd, uDuct, uTwin, uBack; uniform vec4 uScar[6]; const float SEG=${SEG}.;
float h(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 g(ivec2 p){p.x=p.x%${SEG}; return texelFetch(uGrid,p,0).xyz;}
void main(){
  float k=floor(uS/b.x-a.x)+1.-uBack; float s=(a.x+k)*b.x, th=fract(a.y+h(k*3.7+a.z*91.));
  float grow=0., bl=0., up=0.; vec3 lean=vec3(0.); th=fract(th+uTwin*.37); s+=uTwin*.31;
  if(uDuct>1.5&&uDuct<2.5&&a.z<.78){ // ferns and broad leaves: each dot belongs to a blade of some plant rooted in the wall
    float row=floor(s/1.9), n=floor(th*24.), id=row*57.+n; s=(row+h(id))*1.9; th=(n+h(id+3.))/24.; bl=fract(a.w*7.31+uTwin*.5); float k=floor(fract(a.z*37.7+uTwin*.3)*7.)*.898+h(id+9.)*6.28; float path=smoothstep(-.42,-.2,sin(th*6.283)); grow=(.7+2.1*h(id+5.)*h(id+6.))*path; lean=vec3(cos(k),sin(k),h(id+k)); }
  if(uDuct>.5&&uDuct<1.5){ if(a.z<.26) s=floor(s/2.4)*2.4+.06; else if(a.z<.36) th=(floor(th*4.)+.5)/4.; } // seams and corners of the sheet metal
  if(uDuct>4.5&&uDuct<5.5){ if(a.z<.42) s=floor(s/3.)*3.; else if(a.z<.8) th=floor(th*20.)/20.; }
  if(uDuct>5.5&&uDuct<6.5&&a.z<.5) s=floor(s/7.)*7.;
  if(s>uEnd||s<-10.-uRun){gl_Position=vec4(2.);gl_PointSize=0.;return;}
  vec2 u=vec2(th*SEG,(s+${BACK}.+uRun)/${RING}); ivec2 c=ivec2(floor(u)); vec2 f=fract(u);
  vec3 A,B,C,P; if(f.x+f.y<1.){A=g(c);B=g(c+ivec2(1,0));C=g(c+ivec2(0,1));P=A+(B-A)*f.x+(C-A)*f.y;}
  else{A=g(c+ivec2(1,1));B=g(c+ivec2(0,1));C=g(c+ivec2(1,0));P=A+(B-A)*(1.-f.x)+(C-A)*(1.-f.y);}
  vec3 N=normalize(cross(B-A,C-A)); // inward
  float alb=.45+1.*h(dot(vec2(c),vec2(7.,31.))+(f.x+f.y<1.?0.:3.3)); float sky=0.;
  if(uDuct>1.5&&uDuct<2.5){ alb=.7+.5*h(dot(vec2(c),vec2(7.,31.))); vec3 T=normalize(vec3(-N.y,N.x,0.)+1e-4), Q=vec3(0.,0.,1.);
    if(grow>0.){ vec3 d=T*lean.x+Q*lean.y; P+=(d*bl+N*(1.15*bl-.75*bl*bl))*grow+vec3(0.,-.5*bl*bl*grow,0.)+cross(d,N)*(a.x-.5)*.16*sin(bl*3.1)*(1.+lean.z); P.x+=sin(uTime*1.3+P.z*.4)*.05*bl; N=normalize(N*.6+d*(.9*bl-.2)+vec3(0.,.5,0.)); alb*=.6+.7*bl; }
    vec2 m=P.xz*.23; float gap=sin(m.x*2.1+sin(m.y*1.7))+sin(m.y*2.9+m.x*.7)+sin(m.y*1.1-m.x*3.1); sky=(.42*smoothstep(.5,1.7,gap)+.05)*max(0.,N.y+.25); // moonlight through holes in the leaves
  }
  if(uDuct>.5&&uDuct<1.5) alb=.55+.5*h(floor(th*4.+.5)+floor(s/2.4)*7.)+(a.z<.36?.7:0.);
  float glow=0.;
  if(uDuct>2.5){ float z=-P.z, near=smoothstep(95.,20.,s-uS);
    if(uDuct<3.5){ float v=abs(sin(P.x*1.1+1.6*sin(z*.33))+sin(P.y*1.25+z*.41+sin(P.x*.7))); glow=1.15*exp(-v*7.)*(.75+.35*sin(uTime*1.7+z*.3));
      if(N.y>.6&&th>.5){ float f=sin(P.x*1.7+sin(z*.6-uTime*.8)*1.6)+sin(z*.75+uTime*1.1+P.x*.4); glow=.3+.62*smoothstep(-.6,1.7,f)+.3*step(.93,fract(a.w*7.+uTime*.3)); P.y+=.1*sin(P.x*2.+z+uTime*2.4); alb=.3; } }
    else if(uDuct<4.5) glow=.62*smoothstep(-.1,.35,sin(th*6.2832*3.+z*.42+uTime*1.6))+.04;
    else if(uDuct<5.5){ float r=smoothstep(.93,1.,sin(z*.09-uTime*1.9)); glow=.24+.95*r; if(a.z>.8) glow*=.2; }
    else if(uDuct<6.5) glow=a.z<.5?.42+.2*sin(uTime*2.+z):step(.86,a.w)*1.05*(.6+.4*sin(uTime*3.+a.w*90.));
    else if(uDuct<7.5){ vec2 q=vec2(fract(th*6.)-.5,(fract(z/4.6)-.5)*1.05), k=vec2(floor(th*6.),floor(z/4.6)); float blink=smoothstep(.0,.12,abs(sin(uTime*.7+h(k.x*7.+k.y)*20.))), y=q.x/max(.05,blink), lid=abs(q.y)-.44+y*y*1.7, rr=length(vec2(q.x,q.y+.1*sin(uTime+k.y))); glow=.95*smoothstep(.07,.0,abs(lid))+(lid<0.?.9*smoothstep(.05,.0,abs(rr-.17))+.12:.02); if(rr<.1) glow=0.; }
    else if(uDuct<8.5) glow=1.05*pow(.5+.5*sin(z*.55+uTime*5.+2.*sin(th*6.2832*2.)),5.)+.07;
    else { float c2=mod(floor(th*12.)+floor(z/2.6),2.); glow=c2*(.6+.2*sin(uTime*2.+z*.2)); alb*=.25+c2; }
    if(uDuct>3.5) glow=min(glow*.62,.5); glow*=near; }
  float ds=abs(s-uS), edge=smoothstep(b.x,b.x*.72,ds); if(b.y>2.5)edge=smoothstep(b.x,b.x*.5,ds);
  float l=light(P,N,alb), w=(uVP*vec4(P,1.)).w; l=1.2*l/(1.+l)*smoothstep(1.5,10.,w)+sky*smoothstep(1.5,9.,w)*smoothstep(95.,30.,w)+glow*smoothstep(1.5,8.,w); 
  for(int i=0;i<6;i++){ vec4 q=uScar[i]; if(q.w<.01) continue; float r=h(q.x*3.+float(c.x)*.7+float(c.y)*1.3)*.5+.75, d=length(P-q.xyz)/(2.3*r); if(d<1.9){ l*=mix(.06,1.,smoothstep(.45,1.5,d)); l+=1.2*exp(-q.w*.7)*exp(-pow((d-.95)/.3,2.))*step(.3,a.w); } }
  dot_(P,l,edge*mix(.8,1.,smoothstep(3.,12.,w)),a.w);
}`;
// Motes hanging in the air. Rock standing before the flame cuts dark shafts through them.
const VS_MOTE = COMMON + `
layout(location=0) in vec4 a; void main(){ vec3 B=vec3(13.,13.,30.), c=uCam+vec3(0.,0.,-15.5), P=c+(fract(a.xyz-c/B+vec3(sin(uTime*.1+a.w*6.)*.02,uTime*.006,0.))-.5)*B; vec3 d=P-uL1; float r=length(d), w=(uVP*vec4(P,1.)).w;
  float l=uI1*(.05+.55*pow(max(0.,dot(normalize(P-uCam),-normalize(P-uL1))*.5+.5),3.)+.5/(1.+r*r*.08))*shadow(P)/(1.+pow(r/uReach*1.4,2.)); d=uL2-P; r=length(d); l+=uI2*.35*exp(-r/9.); l*=smoothstep(30.,22.,w)*smoothstep(1.,3.,w)*(.35+.65*a.w);
  dot_(P,l*.4,.4,0.); float blur=smoothstep(4.5,1.5,w); gl_PointSize*=1.+2.4*blur; vA*=(1.-.72*blur)*.85; }`;
const VS_OBJ = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float r;
uniform mat4 uM; uniform float uBoom, uAlb, uSize, uLift;
void main(){ vec3 P=(uM*vec4(p,1.)).xyz, N=normalize(mat3(uM)*n);
  float facing=dot(N,normalize(uCam-P)); float l=light(P,N,uAlb)+uLift*(.35+.65*max(0.,N.y*.6-N.x*.5+.3));
  if(uBoom>0.){ vec3 q=vec3(sin(r*91.),cos(r*57.),sin(r*33.+1.)); P+=(N*2.+q*3.)*(1.-exp(-uBoom*2.6))*(.3+r)+vec3(0.,-.9*uBoom*uBoom,0.); l=(l*.5+1.1*exp(-uBoom*3.))*exp(-uBoom*.9); facing=1.; }
  dot_(P,l,uSize*smoothstep(-.12,.12,facing),r); }`;
// The jaguar: a coat that swallows light and only shows along its moonlit edges, with rosettes that glow like coals.
const VS_CAT = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 r; uniform float uBoom, uAlb, uLift, uSize;
void main(){ vec3 P=p, N=normalize(n), E=normalize(uCam-P); float facing=dot(N,E), rim=pow(1.-clamp(facing,0.,1.),2.2), sky=max(0.,N.y*.8-N.x*.35+.12), l=light(P,N,uAlb)+uLift*(.05+.5*sky*sky+rim*(.2+.85*max(0.,N.y+.25)));
  float red=r.y*(.75+.25*sin(uTime*7.+p.z*1.5))*uSize; if(uBoom>0.){ vec3 q=vec3(sin(r.x*91.),cos(r.x*57.),sin(r.x*33.+1.)); P+=(N*2.+q*3.)*(1.-exp(-uBoom*2.6))*(.3+r.x)+vec3(0.,-.9*uBoom*uBoom,0.); l=(l*.5+1.1*exp(-uBoom*3.))*exp(-uBoom*.9); red*=exp(-uBoom*.8); facing=1.; }
  float on=smoothstep(-.1,.14,facing); if(r.y>0.&&r.x<uSize*uSize+.06){ dot_(P,.12+.62*red,.55*on,0.); vRed=2.; } else dot_(P,l,.6*on,r.x*.5); }`;
const VS_FREE = COMMON + `
layout(location=0) in vec4 a; layout(location=1) in float z; // position, light (negative: lit by the scene), size
void main(){ if(a.w>9.){ float h=floor((a.w+1.)/10.); dot_(a.xyz,a.w-10.*h,z,0.); vRed=h; return; } dot_(a.xyz,a.w<0.?light(a.xyz,normalize(uL1-a.xyz),-a.w):a.w,z,0.); }`;
const VS_DEPTH = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uVP,uM; void main(){gl_Position=uVP*uM*vec4(p,1.);}`;
const FS_DEPTH = `#version 300 es
precision lowp float; out vec4 o; void main(){o=vec4(0.);}`;

function scatter(m, n, rnd, smooth) { const g = scattering(m, n, rnd, smooth); let q; do q = g.next(); while (!q.done); return q.value; }
function* scattering(m, n, rnd, smooth) {
  const acc = []; let sum = 0; const N = m.t.map(([a, b, c]) => V.cross(V.sub(m.v[b], m.v[a]), V.sub(m.v[c], m.v[a])));
  N.forEach(q => acc.push(sum += Math.hypot(...q)));
  let vn; if (smooth) { vn = m.v.map(() => [0, 0, 0]); m.t.forEach((t, i) => t.forEach(k => N[i].forEach((q, d) => vn[k][d] += q))); }
  const out = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) { if (i % 400 === 399) yield;
    const x = rnd() * sum; let lo = 0, hi = acc.length - 1; while (lo < hi) { const h = (lo + hi) >> 1; acc[h] < x ? lo = h + 1 : hi = h; }
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const t = m.t[lo], w = [1 - u - v, u, v];
    const mix = l => [0, 1, 2].map(d => t.reduce((s, k, e) => s + l[k][d] * w[e], 0));
    out.set([...mix(m.v), ...V.norm(smooth ? mix(vn) : N[lo]), rnd()], i * 7);
  }
  return out;
}

function missileShape() { // nose towards -z, tail at z = 1.3
  const m = shape(), prof = z => z < .36 ? .27 * Math.pow(Math.sin(z / .36 * Math.PI / 2), .9) : z > .92 ? .27 - (z - .92) * 1.1 : .27;
  lathe(m, [0, 0, -2.1], [0, 0, 1.3], 44, 28, k => [k, Math.max(.004, prof(k))], () => 1);
  m.t = m.t.map(([a, b, c]) => [a, b, c]);
  const fins = shape();
  for (let i = 0; i < 4; i++) {
    const t = Math.PI / 4 + i * Math.PI / 2, c = Math.cos(t), s = Math.sin(t), P = (r, z, o) => [c * r - s * o, s * r + c * o, z];
    for (const o of [.018, -.018]) { const b = fins.v.length; fins.v.push(P(.25, .1, o), P(.72, .95, o), P(.72, 1.5, o), P(.25, 1.15, o)); fins.t.push(o > 0 ? [b, b + 2, b + 1] : [b, b + 1, b + 2], o > 0 ? [b, b + 3, b + 2] : [b, b + 2, b + 3]); }
  }
  return [m, fins];
}
function rockShape(o, R, rnd) {
  const m = shape(), bump = () => .86 + rnd() * .3;
  if (o.kind === 'roller') { // a stone wheel with a hole through its middle, carved on both faces so that you can see it turn
    const h = EYE, P = [[-.9, h], [-1, h + .06], [-1, h + .3], [-.86, h + .36], [-.86, 2.05], [-.98, 2.12], [-.98, 2.6], [-.8, 2.9], [-.34, 2.9], [-.28, 2.76], [.28, 2.76], [.34, 2.9], [.8, 2.9], [.98, 2.6], [.98, 2.12], [.86, 2.05], [.86, h + .36], [1, h + .3], [1, h + .06], [.9, h]], S = 44;
    for (const [z, r] of [...P, P[0]]) for (let j = 0; j < S; j++) { const a = j / S * 6.2832, q = r > 2.5 ? r * (.985 + rnd() * .025) : r; m.v.push([Math.cos(a) * q, Math.sin(a) * q, z * .92]); }
    for (let i = 0; i < P.length; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; m.t.push([p, q, p + S], [q, q + S, p + S]); }
    const ring = g => { const l = Math.hypot(g[0], g[1]) || 1; return [g[0] / l * 1.98, g[1] / l * 1.98, 0]; }; fixWinding(m, ring);
    for (let i = 0; i < 9; i++) for (const z of [-.8, .8]) { const a = i / 9 * 6.283, w = shape(); lathe(w, [Math.cos(a) * 1.42, Math.sin(a) * 1.42, z], [Math.cos(a + .16) * 2.04, Math.sin(a + .16) * 2.04, z], 3, 6, k => [k, k === 0 || k === 1 ? .03 : .17], () => 1); fixWinding(w, g => [g[0], g[1], z * .9]); const n = m.v.length; m.v.push(...w.v); m.t.push(...w.t.map(t => t.map(k => k + n))); } if (o.size) for (const v of m.v) { const l = Math.hypot(v[0], v[1]); if (l > 1.41) { const k = (1.41 + (l - 1.41) * (o.size - 1.41) / (ROLL - 1.41)) / l; v[0] *= k; v[1] *= k; } } return m;
  }
  if (o.kind === 'frame') { // two squat carved posts, and the stone rails the wheel runs between
    for (const x of [o.x0, o.x1]) { const w = shape(), Q = [[0, .62], [.12, .62], [.14, .46], [.3, .46], [.32, .54], [.5, .54], [.52, .42], [.7, .42], [.72, .6], [.9, .6], [.92, .4], [1, .02]]; lathe(w, [x, -FLOOR - .3, 0], [x, o.top, 0], Q.length - 1, 10, k => Q[Math.round(k * (Q.length - 1))], () => .97 + rnd() * .06); fixWinding(w, () => [x, 0, 0].map((v, i) => i === 1 ? -.5 : v)); const n = m.v.length; m.v.push(...w.v); m.t.push(...w.t.map(t => t.map(k => k + n))); }
    for (const z of [-1.35, 1.35]) { const w = shape(); lathe(w, [o.x0, -FLOOR, z], [o.x1, -FLOOR, z], 12, 6, k => [k, .17], () => .8 + rnd() * .4); fixWinding(w, axisPoint([o.x0, -FLOOR, z], [o.x1, -FLOOR, z])); const n = m.v.length; m.v.push(...w.v); m.t.push(...w.t.map(t => t.map(k => k + n))); } return m;
  }
  if (o.kind === 'slab') { const w = o.wide, x = o.side * w; box(m, x, .3, 0, w, 3.6, .34); for (let i = 0; i < 5; i++) box(m, x, -2.6 + i * 1.35, .38, w * .96, .12, .1); box(m, o.side * .16, .3, .1, .16, 3.6, .42); return m; }
  if (o.kind === 'trunk') { const w = rnd() * 6; lathe(m, o.a, o.b, 14, 13, k => [k, k === 1 ? .02 : (o.r0 + (o.r1 - o.r0) * k) * (1 + .12 * Math.sin(k * 40 + w) + .5 * Math.max(0, .12 - k) * 8)], () => .93 + rnd() * .14); return m; }
  if (o.kind === 'gate') {
    const S = 26; // a rough wall with a hole, plus the inside of the hole
    const row = (f, z) => { for (let j = 0; j < S; j++) { const t = j / S * 2 * Math.PI, h = (o.h + .06 + rnd() * .22), r = h + (R * 1.7 + 1 - h) * f; m.v.push([o.hx + Math.cos(t) * r, o.hy + Math.sin(t) * r, z + (rnd() - .5) * .5]); } };
    row(0, -.7); row(0, .1); row(.1, .3); row(.28, .15); row(.55, .3); row(1, .1);
    for (let i = 0; i < 5; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; m.t.push([p, p + S, q], [q, p + S, q + S]); }
    m.t = m.t.map(([a, b, c]) => [a, c, b]);
  } else if (o.kind === 'boulder') {
    lathe(m, [0, -1.38, 0], [0, 1.38, 0], 9, 12, k => [k, Math.max(.05, Math.sin(k * Math.PI) * 1.38)], bump);
  } else {
    lathe(m, o.a, o.b, o.kind === 'spike' || o.kind === 'jaw' ? 8 : 12, 10, k => [k, k === 1 ? .02 : o.r0 + (o.r1 - o.r0) * k], bump);
  }
  return m;
}

class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas;
    this.p = { cave: this.prog(VS_CAVE, FRAG), obj: this.prog(VS_OBJ, FRAG), free: this.prog(VS_FREE, FRAG), cat: this.prog(VS_CAT, FRAG), mote: this.prog(VS_MOTE, FRAG), depth: this.prog(VS_DEPTH, FS_DEPTH) };
    const rnd = rngFrom(5), d = new Float32Array(N_CAVE * 6); let i = 0;
    LAYERS.forEach(([n, len], l) => { for (let k = 0; k < n; k++) d.set([rnd(), rnd(), rnd(), rnd(), len, l], 6 * i++); });
    this.cave = this.vao(d, [4, 2]);
    const [hull, fins] = missileShape(); fixWinding(hull, g => [0, 0, g[2]]);
    const a = scatter(hull, N_BODY - 900, rnd, true), b = scatter(fins, 900, rnd), all = new Float32Array(a.length + b.length); all.set(a); all.set(b, a.length);
    this.body = this.vao(all, [3, 3, 1]); const s1 = flat(hull), s2 = flat(fins), sd = new Float32Array(s1.length + s2.length); sd.set(s1); sd.set(s2, s1.length);
    this.bodySolid = this.vao(sd, [3]); this.bodySolid.n = sd.length / 3;
    this.jag = new Jaguar(rngFrom(77)); this.cat = { dots: this.vao(this.jag.dots, [3, 3, 2], gl.DYNAMIC_DRAW), solid: this.vao(this.jag.solid, [3], gl.DYNAMIC_DRAW) };
    this.free = new Float32Array(N_FREE * 5); this.freeV = this.vao(this.free, [4, 1], gl.DYNAMIC_DRAW);
    this.tex = gl.createTexture(); this.owned = [];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); this.post = new Post(this);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  vao(data, sizes, use) {
    const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(), st = sizes.reduce((x, y) => x + y) * 4; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW);
    sizes.reduce((o, n, i) => (gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o), o + n * 4), 0);
    return { v, b, n: data.length * 4 / st };
  }
  setLevel(L) { // what was made ahead is taken as it is; the rest is made now
    const gl = this.gl; this.L = L; this.owned.forEach(o => { gl.deleteBuffer(o.b); gl.deleteVertexArray(o.v); }); this.owned = []; if (L.rift) { this.rocks = []; return; }
    if (L.den) (this.den ||= new Den(this)).set(L); let m = L.made; if (!m) { const g = L.making || this.making(L); let q; do q = g.next(); while (!q.done); m = q.value; } L.making = L.made = null; gl.deleteTexture(this.tex); Object.assign(this, m);
  }
  *making(L) { // everything the caves need on the graphics side, in small steps
    const gl = this.gl, made = { tex: gl.createTexture(), owned: [], rocks: [] }, rnd = rngFrom((L.id ?? L.n) * 31 + 3), H = L.rings, g = new Float32Array(H * SEG * 4);
    for (let i = 0; i < H; i++) { const s = i * RING - L.back, [cx, cy] = L.mid(s); for (let j = 0; j < SEG; j++) { const t = j / SEG * 2 * Math.PI, r = L.rad[i * SEG + j]; g.set([cx + Math.cos(t) * r, cy + Math.sin(t) * r, -s, 1], (i * SEG + j) * 4); } }
    yield; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, made.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SEG, H, 0, gl.RGBA, gl.FLOAT, g);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    yield; const sol = new Float32Array((H - 1) * SEG * 18); let o = 0;
    for (let i = 0; i < H - 1; i++) for (let j = 0; j < SEG; j++) { const q = (a, b) => { const k = (a * SEG + b % SEG) * 4; sol[o++] = g[k]; sol[o++] = g[k + 1]; sol[o++] = g[k + 2]; }; q(i, j); q(i, j + 1); q(i + 1, j); q(i + 1, j + 1); q(i + 1, j); q(i, j + 1); }
    yield; made.owned.push(made.solid = this.vao(sol, [3])); yield; const self = this;
    const add = function* (m, n) { const r = { dots: self.vao(yield* scattering(m, n, rnd), [3, 3, 1]), solid: self.vao(flat(m), [3]) }; made.owned.push(r.dots, r.solid); return r; };
    for (const ob of L.obs) { yield; const m = rockShape(ob, L.r, rnd); if (ob.kind !== 'slab' && ob.kind !== 'gate' && ob.kind !== 'roller' && ob.kind !== 'frame') fixWinding(m, ob.kind === 'boulder' ? () => [0, 0, 0] : axisPoint(ob.a, ob.b)); yield; made.rocks.push({ ob, ...(yield* add(m, L.hall && ob.s > L.hall.from ? 3800 : ob.kind === 'gate' ? N_ROCK * 1.6 | 0 : ob.kind === 'roller' ? 8200 : ob.kind === 'frame' || ob.kind === 'slab' ? 3000 : ob.kind === 'trunk' || ob.kind === 'fall' ? 2600 : ob.kind === 'drip' ? 700 : N_ROCK)) }); }
    const cap = shape(), S = 20; for (let i = 0; i < 5; i++) for (let j = 0; j < S; j++) { const t = j / S * 6.2832, r = i * L.r * .36; cap.v.push([Math.cos(t) * r, Math.sin(t) * r, rnd() * .7 - .9]); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; cap.t.push([p, p + S, q], [q, p + S, q + S]); }
    made.cap = yield* add(cap, 1000); return made;
  }
  use(name, S) {
    const gl = this.gl, { p, u } = this.p[name]; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, S.vp); if (name === 'depth') return u;
    gl.uniform3fv(u.uCam, S.cam); gl.uniform3fv(u.uL1, S.l1); gl.uniform3fv(u.uL2, S.l2); gl.uniform1f(u.uI1, S.i1); gl.uniform1f(u.uI2, S.i2); gl.uniform1f(u.uReach, S.reach);
    gl.uniform1f(u.uPx, S.px); gl.uniform1i(u.uRods, S.rods); gl.uniform1i(u.uSelf, -1); gl.uniform4fv(u.uA, S.A); gl.uniform4fv(u.uB, S.B); gl.uniform4fv(u.uGate, S.gate); gl.uniform1f(u.uGateR, S.gateR); gl.uniform3fv(u.uFin, S.fin);
    gl.uniform3fv(u.uC, S.pal); gl.uniform1f(u.uFade, S.fade); gl.uniform1f(u.uNear, .45); return u;
  }
  draw(S) { // S: vp, cam, camS, t, missile matrix, lights, palette, free dots
    const gl = this.gl, L = this.L; let u, count = 0;
    this.post.begin(); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(...S.bg, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const near = this.rocks.filter(r => !r.ob.gone && r.ob.s > S.camS - 1 && r.ob.s < S.camS + VIEW * .75), M = new Map(), A = new Float32Array(24), B = new Float32Array(24); let k = 0; S.gateR = 0; S.gate = [0, 0, 0, 0];
    for (const r of near) {
      const o = r.ob, [x, y, g] = L.pose(o, S.t), c = Math.cos(g), q = Math.sin(g); M.set(r, new Float32Array([c, q, 0, 0, -q, c, 0, 0, 0, 0, 1, 0, x, y, -o.s, 1])); r.i = -1;
      if (o.kind === 'gate') { r.i = 99; if (!S.gateR && -o.s < S.l1[2]) { S.gateR = o.h; S.gate = [x + o.hx, y + o.hy, -o.s, 0]; } }
      else if (o.kind !== 'frame' && k < 4 && -o.s < S.l1[2] + 3) { const [a, b] = L.rod(o, S.t); A.set([...a, o.r0], k * 4); B.set([...b, o.r1], k * 4); r.i = k++; }
    }
    if (L.den) k = this.den.pick(S, A, B, k); S.rods = k; S.A = A; S.B = B;
    if (S.cat && !S.catBoom) for (const k of ['dots', 'solid']) { gl.bindBuffer(gl.ARRAY_BUFFER, this.cat[k].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.jag[k]); }
    // Invisible solids.
    gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 24); u = this.use('depth', S);
    const solid = (o, m, a, n) => { gl.uniformMatrix4fv(u.uM, false, m); gl.bindVertexArray(o.v); gl.drawArrays(gl.TRIANGLES, a || 0, n || o.n); };
    const i0 = Math.max(0, Math.floor((S.camS + L.back - (S.back ? VIEW : 0)) / RING) - 1), i1 = Math.min(L.on ? Math.floor((L.len + L.back) / RING) : L.rings - 1, i0 + Math.ceil(VIEW / RING) + (S.back ? 2 : 0)); if (L.den) this.den.solids(S, solid); if (!L.rift && i1 > i0) solid(this.solid, ID, i0 * SEG * 6, (i1 - i0) * SEG * 6);
    for (const r of near) if (r.ob.s > S.s - .6 && r.ob.kind !== 'drip' && r.ob.kind !== 'fall') solid(r.solid, M.get(r)); // rock already passed must not hide the missile
    if (S.body && !S.boom) solid(this.bodySolid, S.body);
    if (S.cat && !S.catBoom) solid(this.cat.solid, ID);
    const [ex, ey] = L.mid(L.len), capM = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ex, ey, -L.len, 1]), far = L.len - S.camS < VIEW && !L.endless && !L.vault && !S.back; if (far) solid(this.cap.solid, capM);
    gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(false);
    // Dots.
    if (S.gate_) count += this.rift.draw(S, S.gate_); if (!L.rift) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); u = this.use('cave', S); gl.uniform1i(u.uGrid, 0); gl.uniform1f(u.uBack, S.back ? 1 : 0); gl.uniform1f(u.uS, S.camS + (S.back ? -.4 : .4)); gl.uniform1f(u.uRun, L.run || 0); gl.uniform1f(u.uEnd, L.vault ? L.len + 17 : L.len); gl.uniform1f(u.uDuct, L.jungle ? 2 : L.duct ? 1 : L.hell ? 3 : L.skin || 0); gl.uniform1f(u.uTime, S.t); gl.uniform4fv(u.uScar, S.scars); gl.bindVertexArray(this.cave.v); for (let k = 0; k < (L.jungle ? this.post.level > 1 ? 3 : 2 : L.hall && hallAt(L, S.s + 25) > .3 ? (this.post.level > 1 ? 3 : 2) : L.hell || L.skin || (L.hall && hallAt(L, S.s + 25) > .1) ? 2 : 1); k++) { gl.uniform1f(u.uTwin, k); gl.drawArrays(gl.POINTS, 0, N_CAVE); count += N_CAVE; } }
    if (this.post.level) { u = this.use('mote', S); gl.uniform1f(u.uTime, S.t); gl.bindVertexArray(this.cave.v); const n = this.post.level > 1 ? 2200 : 1200; gl.drawArrays(gl.POINTS, 0, n); count += n; }
    u = this.use('obj', S);
    const dots = (o, m, n, self, alb, size, boom, lift) => { gl.uniformMatrix4fv(u.uM, false, m); gl.uniform1i(u.uSelf, self); gl.uniform1f(u.uAlb, alb); gl.uniform1f(u.uSize, size); gl.uniform1f(u.uBoom, boom || 0); gl.uniform1f(u.uLift, lift || 0); gl.bindVertexArray(o.v); gl.drawArrays(gl.POINTS, 0, n); count += n; };
    for (const r of near) { if (r.ob.kind === 'drip' || r.ob.kind === 'fall') continue; const d = r.ob.s - S.camS; dots(r.dots, M.get(r), Math.floor(r.dots.n * Math.max(.16, Math.min(1, 15 / Math.max(d, 1)))), r.i, r.ob.kind === 'roller' ? .85 : r.ob.kind === 'frame' ? 1.1 : 1.7, Math.min(1, (VIEW * .75 - d) / 12, Math.max(0, (r.ob.s - S.s + 2.4) / 1.8)), 0, r.ob.kind === 'drip' || r.ob.kind === 'fall' ? 1.15 : L.skin ? .95 : L.jungle ? .2 : .06); }
    if (L.den) this.den.dots(S, dots);
    if (far) dots(this.cap.dots, capM, this.cap.dots.n, -1, 1, 1);
    if (S.body) { gl.uniform3fv(u.uL1, S.bodyLight); gl.uniform1f(u.uI1, S.i1 * .85); gl.uniform1i(u.uRods, 0); gl.uniform1f(u.uGateR, 0); gl.uniform3f(u.uFin, 0, 0, 0); gl.uniform1f(u.uReach, 9); gl.uniform1f(u.uNear, .06); dots(this.body, S.body, N_BODY, -1, 1.1 * wink(S.safe), .62, S.boom, (L.rift ? .45 : .3) * S.i1); }
    if (S.cat) { const n = this.jag.n; u = this.use('cat', S); gl.uniform1f(u.uNear, .1); gl.uniform1f(u.uTime, S.t); gl.uniform1f(u.uAlb, .32); gl.uniform1f(u.uLift, 1 + Math.min(.7, Math.max(0, S.cat - 14) / 40)); gl.uniform1f(u.uSize, Math.max(.35, Math.min(1, 24 / S.cat))); gl.uniform1f(u.uBoom, S.catBoom); gl.bindVertexArray(this.cat.dots.v); gl.drawArrays(gl.POINTS, 0, n); count += n; }
    if (L.den) count += this.den.man(S);
    u = this.use('free', S); gl.bindVertexArray(this.freeV.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.freeV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.free, 0, S.nFree * 5); gl.drawArrays(gl.POINTS, 0, S.nFree); count += S.nFree;
    if (S.nGhost) { gl.depthFunc(gl.GREATER); gl.uniform1f(u.uFade, .42 * S.fade); gl.drawArrays(gl.POINTS, 0, S.nGhost); gl.depthFunc(gl.LEQUAL); count += S.nGhost; } // openings show faintly through whatever stands in front
    this.count = count; this.post.end(S.post);
  }
}
