// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// What light does after it leaves the dots: glow, shafts, contact shadow, heat, speed.
// Nothing here draws a shape. The glow itself is broken up into finer round dust, so even haze is made of dots.
const PV = `#version 300 es
precision highp float; out vec2 v; void main(){ v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; gl_Position=vec4(v*2.-1.,0.,1.); }`;
const PF = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D uT;
`;
const PF_DOWN = PF + `uniform vec2 uStep; uniform vec3 uBg; uniform float uFirst; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=min(texture(uT,v+(vec2(i&1,i>>1)*2.-1.)*uStep).rgb,vec3(6.)); c*=.25;
  if(uFirst>.5){ c=max(c-uBg*1.15,0.); float l=max(c.r,max(c.g,c.b)); c*=mix(.45,1.,smoothstep(.0,.9,l)); } o=vec4(c,1.); }`;
const PF_BLUR = PF + `uniform vec2 uStep; void main(){ vec3 c=texture(uT,v).rgb*.227; c+=(texture(uT,v+uStep*1.385).rgb+texture(uT,v-uStep*1.385).rgb)*.3162; c+=(texture(uT,v+uStep*3.231).rgb+texture(uT,v-uStep*3.231).rgb)*.0703; o=vec4(c,1.); }`;
const PF_RAYS = PF + `uniform vec3 uSunAt; void main(){ vec2 d=(uSunAt.xy-v)*.92/22., p=v+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5); vec3 c=vec3(0.); float k=1.; for(int i=0;i<22;i++){ c+=texture(uT,p).rgb*k; p+=d; k*=.94; } o=vec4(c/13.*uSunAt.z,1.); }`;
// Things in front darken what lies just behind them, so near and far stop sharing one plane.
const PF_AO = PF + `uniform vec2 uZ, uAsp; float z(vec2 p){ float d=textureLod(uT,p,0.).r*2.-1.; return 2.*uZ.x*uZ.y/(uZ.y+uZ.x-d*(uZ.y-uZ.x)); }
void main(){ float c=z(v), a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283, near=0., wide=0.; if(c>uZ.y*.8){ o=vec4(1.); return; }
  float r=clamp(1.3/c,.004,.12); for(int i=0;i<10;i++){ float q=i<5?(float(i)+.5)/5.:(float(i)+.5)/10.; a+=2.399; vec2 e=vec2(cos(a),sin(a))*uAsp; if(i<5){ float d=c-z(v+e*q*r); near+=2.*smoothstep(.02,.35,d)*smoothstep(3.5,.8,d); } else { float d=(c-z(v+e*(q-.5)*.09))/c; wide+=2.*smoothstep(.12,.5,d); } }
  o=vec4(clamp(1.-near*.095,0.,1.)*(1.-wide*.062)); }`;
// The three glows and the shafts, added up once at a quarter of the size, so that the last pass reads them in one go.
const PF_MIX = PF + `uniform sampler2D uB1,uB2,uRay; uniform float uRays; void main(){ o=vec4(texture(uT,v).rgb*.55+texture(uB1,v).rgb*.75+texture(uB2,v).rgb*.95+(uRays>.5?texture(uRay,v).rgb*1.8:vec3(0.)),1.); }`;
const PF_LAST = PF + `uniform sampler2D uB0,uAo; uniform vec2 uRes, uMid; uniform vec4 uRing, uHeat; uniform vec3 uBg, uCool; uniform float uTime, uDot, uGlow, uSmear, uFocus, uExp, uAoOn;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 glow(vec2 p){ return texture(uB0,p).rgb; }
void main(){ vec2 A=vec2(uRes.x/uRes.y,1.), p=v, m=(v-uMid)*A; float edge=length(m);
  if(uRing.w>.001){ vec2 d=(v-uRing.xy)*A; float r=length(d), q=(r-uRing.z)/(.03+uRing.z*.16); p-=d/A/(r+.001)*exp(-q*q)*uRing.w*(q>0.?1.:.6); }
  if(uHeat.w>.001){ vec2 d=(v-uHeat.xy)*A/uHeat.z; d.y+=.9; float k=exp(-dot(d*vec2(1.6,.8),d*vec2(1.6,.8)))*uHeat.w; p+=vec2(sin(v.y*190.+uTime*31.)+sin(v.y*83.-uTime*47.),cos(v.x*150.+uTime*29.))*.0016*k; }
  float split=(.0028*uSmear+.0012*uFocus+uRing.w*.08)*smoothstep(.12,.85,edge); vec2 s=m/A*split; vec3 c=texture(uT,p).rgb; if(split*edge*uRes.y>.35){ c.r=texture(uT,p+s).r; c.b=texture(uT,p-s).b; }
  if(uSmear>.01){ float w=uSmear*smoothstep(.26,.8,edge); if(w>.003){ vec3 b=c; for(int i=1;i<8;i++){ b=max(b*.97,texture(uT,p-(v-uMid)*w*.085*float(i)/8.).rgb*(1.-float(i)*.09)); } c=b; } }
  float l=max(c.r,max(c.g,c.b)), ao=1.; if(uAoOn>.5){ vec2 e=2.5/uRes; ao=.5*(texture(uAo,p+e).r+texture(uAo,p-e).r); } c=uBg*.75+max(c-uBg*.75,0.)*mix(ao,1.,smoothstep(.75,1.3,l)*.8);
  // Glow, stippled: each cell of the air holds one mote, as large as the light passing through it.
  vec2 g=gl_FragCoord.xy/uDot, id=floor(g); vec2 at=id+.5+(vec2(h(id),h(id+7.))-.5)*.9; vec3 G=glow(p), Gc=vec3(0.); G/=1.+1.6*max(G.r,max(G.g,G.b)); float mote=0., far=length(g-at); if(far<.61){ Gc=glow(at*uDot/uRes); Gc/=1.+.8*max(Gc.r,max(Gc.g,Gc.b)); float lum=max(Gc.r,max(Gc.g,Gc.b)); if(lum>.02){ float r=.46*sqrt(clamp(lum*1.6,0.,1.))*(.5+.6*h(id+3.))*step(.4,h(id+11.)); mote=smoothstep(r+.1,r-.35,far)*smoothstep(.02,.07,lum); } }
  c+=uGlow*(G*.8+Gc*mote*.4)*(1.-.5*smoothstep(.2,.8,l));
  c*=uExp*(1.-.5*smoothstep(.45,1.25,length((v-.5)*A*vec2(1.25,1.)))-.35*uFocus*smoothstep(.2,.75,edge)); l=max(c.r,max(c.g,c.b)); c=mix(c,c*uCool,smoothstep(.45,.0,l)*.55);
  c=mix(c,vec3(dot(c,vec3(.3,.55,.15))),-.3); l=max(c.r,max(c.g,c.b)); if(l>.86) c*=(.86+.14*(1.-exp(-(l-.86)/.14)))/l; c+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.003; o=vec4(max(c,uBg*.6),1.); }`;

class Post {
  constructor(R) {
    const gl = this.gl = R.gl; this.R = R; this.fbo = null; this.level = 2; this.w = 0; const hf = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); this.hdr = !!hf;
    try { this.p = { down: R.prog(PV, PF_DOWN), blur: R.prog(PV, PF_BLUR), rays: R.prog(PV, PF_RAYS), ao: R.prog(PV, PF_AO), mix: R.prog(PV, PF_MIX), last: R.prog(PV, PF_LAST) }; } catch (e) { console.warn(e); this.level = 0; }
    this.v = gl.createVertexArray();
  }
  target(w, h, hdr, depth) {
    const gl = this.gl, tex = (int, fmt, type, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const t = hdr ? tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let z = null; if (depth) { z = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { if (hdr) { this.hdr = false; return this.target(w, h, false, depth); } this.level = 0; } return { t, f, z, w, h };
  }
  begin() { // everything that follows is drawn into the light buffer
    const gl = this.gl, w = gl.canvas.width, h = gl.canvas.height; if (this.level < 1) { this.fbo = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return; }
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; (this.all || []).forEach(q => { gl.deleteTexture(q.t); q.z && gl.deleteTexture(q.z); gl.deleteFramebuffer(q.f); }); gl.activeTexture(gl.TEXTURE2);
      const T = (k, hdr = this.hdr, d) => this.target(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)), hdr, d); this.scene = T(1, this.hdr, true); this.b = [4, 8, 16].map(k => [T(k), T(k)]); this.ray = T(4); this.sum = T(4); this.ao = T(2.5, false); this.all = [this.scene, ...this.b.flat(), this.ray, this.sum, this.ao]; gl.activeTexture(gl.TEXTURE0); if (this.level < 1) return this.begin(); }
    this.fbo = this.scene.f; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
  }
  end(o) { // o: pal, cold, near, far, sun, mid, ring, heat, smear, focus, exp, t, dpr
    if (!this.fbo) return; const gl = this.gl, S = this.scene; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); gl.colorMask(true, true, true, true); gl.bindVertexArray(this.v); const bg = o.pal.slice(0, 3);
    const go = (name, to, src, set) => { const { p, u } = this.p[name]; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.w, to ? to.h : this.h); gl.useProgram(p); let i = 2; for (const [k, t] of Object.entries(src)) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k], i++); } set(u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    let from = S; this.b.forEach(([a, b], i) => { go('down', a, { uT: from.t }, u => { gl.uniform2f(u.uStep, 1 / from.w, 1 / from.h); gl.uniform3fv(u.uBg, bg); gl.uniform1f(u.uFirst, i ? 0 : 1); }); go('blur', b, { uT: a.t }, u => gl.uniform2f(u.uStep, 1 / a.w, 0)); go('blur', a, { uT: b.t }, u => gl.uniform2f(u.uStep, 0, 1 / a.h)); from = a; });
    const rays = this.level > 1 && o.sun && o.sun[2] > .01, ao = this.level > 1 && !!o.far; if (rays) go('rays', this.ray, { uT: this.b[1][0].t }, u => gl.uniform3fv(u.uSunAt, o.sun));
    if (ao) go('ao', this.ao, { uT: S.z }, u => { gl.uniform2f(u.uZ, o.near, o.far); gl.uniform2f(u.uAsp, Math.min(1, this.h / this.w), Math.min(1, this.w / this.h)); });
    go('mix', this.sum, { uT: this.b[0][0].t, uB1: this.b[1][0].t, uB2: this.b[2][0].t, uRay: this.ray.t }, u => gl.uniform1f(u.uRays, rays ? 1 : 0));
    go('last', null, { uT: S.t, uB0: this.sum.t, uAo: this.ao.t }, u => { gl.uniform2f(u.uRes, this.w, this.h); { const c = o.mid || [.5, .5]; gl.uniform2f(u.uMid, c[0], c[1]); }; gl.uniform4fv(u.uRing, o.ring || [0, 0, 0, 0]); gl.uniform4fv(u.uHeat, o.heat || [0, 0, 1, 0]); gl.uniform3fv(u.uBg, bg); gl.uniform3fv(u.uCool, o.cool || (o.cold ? [.8, .95, 1.12] : [1.04, .9, 1.02])); gl.uniform1f(u.uTime, o.t % 100); gl.uniform1f(u.uDot, 2.6 * o.dpr); gl.uniform1f(u.uSmear, o.smear || 0); gl.uniform1f(u.uFocus, o.focus || 0); gl.uniform1f(u.uExp, (o.base ?? 1.1) * (o.exp ?? 1)); gl.uniform1f(u.uGlow, o.glow ?? .8); gl.uniform1f(u.uAoOn, ao ? 1 : 0); });
    gl.activeTexture(gl.TEXTURE0); gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(null);
  }
}
// Where a point in the world falls on the picture: x, y in 0..1 and its distance.
const onScreen = (M, p) => { const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w * .5 + .5, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w * .5 + .5, w]; };
// Light source on or near the picture: full strength inside it, gone well outside.
const sunAt = (M, p, k) => { const q = onScreen(M, p), out = Math.max(Math.abs(q[0] - .5), Math.abs(q[1] - .5)); return [q[0], q[1], q[2] > 0 ? k * (1 - smooth(.5, .95, out)) : 0]; };
