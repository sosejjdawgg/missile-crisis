// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The controller: the one wired into the chair. Smirking on the main menu with the five masters in the dark behind, alone and broken when a mission is lost.
// The dots were laid on the figure beforehand, so each one keeps its place. Here they are only turned, lit and shaken.
const PILOT = {}, SPARKS = 900, CROWN = [0, 1.60, -.02];
const VS_PILOT = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aA; layout(location=2) in vec3 aN;
uniform mat4 uVP; uniform mat4 uM; uniform vec4 uHead; uniform vec3 uNeck; uniform float uBend, uBreath, uTime, uPx, uVis, uDim, uSolid, uSize, uPush, uCalm; uniform vec3 uEye; uniform vec2 uLow; uniform vec4 uS[3];
out vec4 vC; float h(float n){ return fract(sin(n*127.1)*43758.5453); }
mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); } mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); } mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
void main(){ float cl=aA.z*255., w=floor(aA.w*255.+.5), wb=floor(w/16.)/15., wh=mod(w,16.)/15.; vec3 p=aP, n=aN;
  p.z+=uBreath*wb*(1.-wh)*.007; p.y+=uBreath*wb*.0035; mat3 H=ry(uHead.y)*rx(uHead.x)*rz(uHead.z); p=mix(p,uNeck+H*(p-uNeck),wh); n=normalize(mix(n,H*n,wh)); if(cl>2.5) p.x+=.012*sin(uTime*1.3+aP.x*31.)*wh*(1.-wh)*4.;
  { mat3 B=rx(uBend*wb); vec3 c=vec3(0.,.74,-.02); p=c+B*(p-c); n=B*n; } vec4 q=uM*vec4(p,1.); n=mat3(uM)*n; vec3 E=uEye-q.xyz; float far=length(E); E/=far;
  if(uSolid>.5){ gl_Position=uVP*vec4(q.xyz-E*uPush,1.); gl_PointSize=uSize*uPx/far; vC=vec4(0.,0.,0.,1.); return; }
  gl_Position=uVP*q; float id=float(gl_VertexID), v=aA.x, rim=aA.y, r=h(id), face=dot(n,E); vec3 lo=vec3(.05,.07,.17), mid=vec3(.31,.48,.88), hi=vec3(.94,.97,1.);
  vec3 c=v<.5?mix(lo,mid,v*2.):mix(mid,hi,v*2.-1.); c=mix(c,mix(vec3(1.,.165,.118),vec3(1.,.92,.85),.12),rim); float b=.22+.95*max(v,rim*.9);
  if(cl>2.5){ float u=fract(aP.y*.9+uTime*.55+h(floor(aP.x*9.+31.)*3.+floor(aP.z*7.+9.)))*1.; b+=uVis*1.3*smoothstep(.93,1.,u); c=mix(c,vec3(1.,.55,.3),smoothstep(.93,1.,u)*min(1.,uVis)); }
  if(cl>.5&&cl<1.5){ // what they see: the flight, streaming past
    vec3 o=aP-uNeck; float a=o.x*13.+uHead.w, y=(o.y-.20)*34.; float ang=atan(y,a*1.6), rad=length(vec2(a,y)); float k=floor(ang*13.), st=fract(h(k)*7.+log(rad+.25)*.75-uTime*(.9+.5*h(k+3.))); float s=smoothstep(.72,1.,st)*step(.35,h(k+9.))+1.1*smoothstep(.55,.0,rad);
    c=mix(vec3(1.,.20,.07),vec3(1.,.93,.80),clamp(s*1.25+.10,0.,1.)); b=uVis*(.85+1.9*s)*(.85+.3*r); v=.6; }
  if(cl>1.5&&cl<2.5){ c=vec3(1.,.16,.08); b=.35+.75*pow(.5+.5*sin(uTime*2.1+aP.x*5.),4.); v=.5; }
  for(int i=0;i<3;i++){ vec3 d=uS[i].xyz-q.xyz; float l=dot(d,d), a=uS[i].w/(1.+38.*l)*max(0.,dot(n,d/sqrt(l+1e-4))*.8+.2); c=mix(c,vec3(1.,.80,.58),clamp(a*.8,0.,.85)); b+=a; }
  b*=mix(uLow.x,1.,smoothstep(1.14,1.36,aP.y))*uDim; b*=uLow.y>.5?smoothstep(.55,.95,aP.y):smoothstep(1.25,1.80,aP.y);
  float s=uSize*(.55+1.1*pow(clamp(max(v,rim*.9),0.,1.),.8))*(.8+.4*r); gl_PointSize=max(1.2,s*uPx/far); if(face<-.05) gl_Position=vec4(2.,2.,2.,1.); vC=vec4(c*b,1.); }`;
const FS_PILOT = `#version 300 es
precision highp float; in vec4 vC; out vec4 o; uniform float uSolid; void main(){ float d=length(gl_PointCoord-.5); if(uSolid>.5){ if(d>.5) discard; o=vec4(0.); return; } float a=smoothstep(.5,.34,d); if(a<.02) discard; o=vec4(vC.rgb*a,a)*vC.a; }`;
const VS_SPARK = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uPx; uniform vec3 uEye; out vec4 vC; void main(){ gl_Position=uVP*vec4(aP.xyz,1.); gl_PointSize=max(1.,aP.w*uPx/length(uEye-aP.xyz)); vC=vec4(aC.rgb*aC.a,1.); }`;

async function pilotOpen(d) { // unpack: small steps along a curve through space, then the light on each dot
  const raw = Uint8Array.from(atob(d.z), c => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), rnd = rngFrom(5); let at = 0;
  const part = (n, full) => {
    const col = () => b.subarray(at, at += n), P = [col(), col(), col(), col(), col(), col()], W = col(), N = full ? [col(), col()] : null, T = full ? col() : null, C = full ? col() : null, S = 20, out = new ArrayBuffer(n * S), F = new Float32Array(out), U = new Uint8Array(out), I = new Int8Array(out), q = [0, 0, 0], k = d.k / 8191;
    const to = new Uint32Array(n); for (let i = 0; i < n; i++) to[i] = i; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = to[i]; to[i] = to[j]; to[j] = t; } // shuffled, so that a slow phone can draw only the first few
    for (let i = 0; i < n; i++) {
      const o = to[i] * S; for (let a = 0; a < 3; a++) { const z = P[a][i] | P[a + 3][i] << 8; q[a] += (z >> 1) ^ -(z & 1); F[o / 4 + a] = d.o[a] + q[a] * k; }
      U[o + 15] = W[i]; if (!full) continue; U[o + 12] = T[i] / 63 * 255; U[o + 13] = (C[i] >> 4) / 7 * 255; U[o + 14] = C[i] & 15;
      let x = N[0][i] / 15.5 - 1, y = N[1][i] / 15.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z) || 1; I[o + 16] = x / l * 127; I[o + 17] = y / l * 127; I[o + 18] = z / l * 127;
    } return out; };
  return { dots: part(d.n, true), solid: part(d.m, false), n: d.n, m: d.m };
}

class Pilot {
  constructor(R) { this.R = R; this.p = R.prog(VS_PILOT, FS_PILOT); this.q = R.prog(VS_SPARK, FS_PILOT); this.sets = {}; this.bits = []; this.buf = new Float32Array(SPARKS * 8); const gl = R.gl; this.sv = gl.createVertexArray(); this.sb = gl.createBuffer(); gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferData(gl.ARRAY_BUFFER, this.buf, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindVertexArray(null); this.t = 0; this.lamps = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; }
  // The figures come in after the page, the lost one after the first.
  fetch(f) { return (this.wait ||= {})[f] ||= new Promise((yes, no) => { const here = document.querySelector('script[src*="pilot.js"]'), s = document.createElement('script'); s.src = here ? here.src.replace('pilot.js', 'pilot-' + f + '.js') : 'pilot-' + f + '.js'; s.onload = yes; s.onerror = no; document.head.append(s); }).then(async () => { for (const k of f === 'menu' ? ['menu', 'master'] : ['over']) { const d = await pilotOpen(PILOT[k]); PILOT[k] = null; this.sets[k] = { dots: this.up(d.dots), solid: this.up(d.solid), n: d.n, m: d.m }; } }).catch(e => { console.warn('pilot', e); }); }
  up(data) { const gl = this.R.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 20, 16); gl.bindVertexArray(null); return v; }
  ready(k) { return !!this.sets[k] && (k !== 'menu' || !!this.sets.master); }
  begin() { this.t = 0; this.bits = []; this.next = 0; this.cues = [[.02, 'zap'], [.34, 'zap'], [.72, 'zap'], [2.5, 'zap']]; }
  // Hot specks thrown off a point. They fall, bounce off nothing, and go out.
  spray(p, n, v, out = [0, .4, .6]) { for (let i = 0; i < n && this.bits.length < SPARKS - 160; i++) { const r = Math.random, a = r() * 6.283, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), s = v * (.3 + r()); this.bits.push({ p: [...p], v: [(Math.cos(a) * q + out[0]) * s, (z + out[1]) * s, (Math.sin(a) * q + out[2]) * s], t: 0, end: .35 + r() * .9, k: .8 + r() }); } }
  draw(k, dt, W, H, dpr, share, calm, play, room) { // k: which figure. room: the clear part of the menu, top and bottom, for the face
    const R = this.R, gl = R.gl, F = this.sets[k], menu = k === 'menu', asp = W / H, wide = asp > 1, S = Math.sin, t = this.t += dt, r = Math.random, sm = smooth; let head, bend, vis, breath, eye, at, fov, shift = [0, 0], low = 1; this.lamps.forEach(l => l[3] *= Math.exp(-dt * 13));
    const neck = [0, 1.275, -.05], over = !menu;
    if (menu) {
      const nod = calm ? 0 : 1, tip = sm(.90, 1, S(t * .37)) * nod; head = [.018 * S(t * .9) + .05 * tip, .055 * S(t * .43) * nod, .014 * S(t * .61) + .05 * tip, 0]; bend = .01 * S(t * .5); breath = S(t * 1.5); vis = 1.05 + .06 * S(t * 23) * nod + .35 * tip; const a = .23 + .05 * S(t * .21) * nod;
      const d = wide ? 1.55 : 1.72; eye = [d * S(a), 1.40 + .02 * S(t * .3), d * Math.cos(a)]; at = [.0, wide ? 1.40 : 1.33, 0]; fov = wide ? 30 : 40; shift = wide ? [-.42, .06] : [0, .035]; low = wide ? .3 : .07;
      if (!calm && (this.next = (this.next ?? 2) - dt) < 0) { this.next = 2.5 + r() * 4; const p = [.09 * (r() - .5) * 2, 1.60, .02]; this.lamps[0] = [...p, .8]; this.spray(p, 9, .5); }
    } else {
      // Thrown back by the current; then it lets go of them, and they let go of everything.
      const fit = calm ? 0 : Math.exp(-Math.max(0, t - .75) * 4), fall = sm(.8, 2.3, t), dip = .10 * Math.exp(-Math.max(0, t - 2.2) * 2.2) * S(Math.max(0, t - 2.2) * 7) , sob = calm ? 0 : sm(2.6, 4, t) * (.5 + .5 * S(t * .7)), J = f => S(t * f) * S(t * f * .37 + 1);
      const no = sm(3.6, 4.4, t) * (1 - sm(6.2, 7.4, t)) * S((t - 3.6) * 3.1) * .15 * (calm ? 0 : 1), sink = .13 * sm(5, 13, t), tw = this.twitch = (this.twitch || 0) * Math.exp(-dt * 9);
      head = [-.72 * (1 - fall) + dip + sink + .012 * S(t * 9) * sob + fit * .13 * J(61) - tw * .16, .12 * (1 - fall) + no + fit * .12 * J(53), -.20 * (1 - fall) + fit * .14 * J(71) + tw * .07, 0]; bend = -.10 * (1 - fall) + .055 * sm(1, 3.4, t) + .035 * sink + fit * .03 * J(47); breath = sob * S(t * 2.3) * 1.5 + .4 * S(t * 1.1) + fit * 2 * J(37);
      const dying = Math.max(0, 1 - sm(1.2, 3.4, t)), stut = r() < .5 ? 1 : .15; vis = 1.7 * fit + dying * (t > 1 ? stut : 1) * .9 + .055 + .8 * tw * stut;
      const a = -.24 + .05 * S(t * .17), d = 1.62 - .34 * sm(1.4, 9, t); eye = [d * S(a), 1.02 + .04 * sm(2, 9, t), d * Math.cos(a)]; at = [0, wide ? 1.33 : 1.27 + .03 * sm(1.4, 9, t), 0]; fov = wide ? 36 : 46; shift = wide ? [-.36, 0] : [0, -.03]; low = .8; if (fit > .02) { eye[0] += .012 * fit * J(83); eye[1] += .012 * fit * J(97); }
      while (this.cues?.length && this.cues[0][0] <= t) { play?.(this.cues.shift()[1]); this.spray(this.top(head, bend), calm ? 12 : 60, 1.5); }
      if ((this.next -= dt) < 0) { const hard = t < 1.1, side = r() < .5 ? -1 : 1, spot = r() < .6 ? this.top(head, bend, side * .06) : this.brow(head, bend, side * .085); this.next = hard ? .05 + r() * .09 : t < 4 ? .25 + r() * .6 : .9 + r() * 2.2; if (!calm || r() < .3) { this.spray(spot, hard ? 26 : 10 + r() * 22, hard ? 1.5 : .95, [side * .5, .3, .5]); this.lamps[Math.floor(r() * 3)] = [spot[0] + side * .05, spot[1] + .03, spot[2] + .10, hard ? 1.9 : 1.2]; if (!hard && r() < .55) this.twitch = 1; if (t > 1.4 && r() < .3) play?.('dink', .3); } this.arc = hard || r() < .4 ? { a: [side * (.1 + .3 * r()), 2.35, -.1], b: spot, t: .10 } : null; }
    }
    // ---- the camera
    const D = V.norm(V.sub(at, eye)), X = V.norm(V.cross(D, [0, 1, 0])), U = V.cross(X, D); let f = 1 / Math.tan(fov * Math.PI / 360); if (menu && !wide && room) { const q = V.sub([0, 1.455, .04], eye), z = V.dot(q, D); f = Math.max(1.7, Math.min(3.1, (room[1] - room[0]) * 5.8 * z)); shift[1] = f * V.dot(q, U) / z - (1 - room[0] - room[1]); } const zn = .1, zf = 30, P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, shift[0], shift[1], (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]), vp = mul(P, new Float32Array([X[0], U[0], -D[0], 0, X[1], U[1], -D[1], 0, X[2], U[2], -D[2], 0, -V.dot(X, eye), -V.dot(U, eye), V.dot(D, eye), 1]));
    const px = H * dpr * f / 2, post = R.post; post.begin(); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let { p, u } = this.p; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uNeck, neck); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uTime, t % 600); gl.uniform4fv(u['uS[0]'] || u.uS, this.lamps.flat());
    const show = (set, M, o) => { const solid = on => { gl.uniform1f(u.uSolid, on ? 1 : 0); gl.colorMask(!on, !on, !on, !on); gl.depthMask(on); }; gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4fv(u.uHead, o.head); gl.uniform1f(u.uBend, o.bend); gl.uniform1f(u.uBreath, o.breath); gl.uniform1f(u.uVis, o.vis); gl.uniform1f(u.uDim, o.dim); gl.uniform2f(u.uLow, o.low, o.cut ?? 1); gl.uniform1f(u.uPush, o.push);
      solid(true); gl.uniform1f(u.uSize, o.block); gl.bindVertexArray(set.solid); gl.drawArrays(gl.POINTS, 0, set.m); solid(false); const n = Math.floor(set.n * o.share); gl.uniform1f(u.uSize, o.size / Math.sqrt(o.share)); gl.bindVertexArray(set.dots); gl.drawArrays(gl.POINTS, 0, n); return n; };
    let n = show(F, ID, { head, bend, breath, vis, dim: 1, low, push: .016, block: .0125, size: .0030, share }); // nearest first: what stands behind them is never worked out twice
    if (menu) for (const i of [0, 1, -1, 2, -2]) { // the masters: far back, and only as much of them as a passing light allows
      const w = t * .33 - Math.abs(i) * .9 - (i < 0 ? .7 : 0), lit = .46 + .5 * sm(.1, 1, S(w)), z = -2.6 - .22 * Math.abs(i), gap = wide ? .52 : .345, c = Math.cos(-i * .10), s = S(-i * .10), sway = .012 * S(t * .4 + i * 2);
      n += show(this.sets.master, new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, i * gap - .60 + sway, (wide ? -.30 : -.13) - .03 * Math.abs(i) + (i ? 0 : .10), z, 1]), { head: [0, 0, 0, 0], bend: .02 * S(t * .3 + i), breath: 0, vis: 0, dim: lit, low: 1, cut: 0, push: .03, block: .030, size: .0072, share: .8 * share }); }
    // ---- sparks, and the arcs that throw them
    const B = this.buf; let m = 0; const put = (x, y, z, s, c, l) => { if (m >= SPARKS) return; B.set([x, y, z, s, ...c, l], 8 * m++); };
    this.bits = this.bits.filter(b => (b.t += dt) < b.end); for (const b of this.bits) { b.v[1] -= 3.4 * dt; const q = Math.exp(-dt * 1.1); for (let i = 0; i < 3; i++) { b.v[i] *= q; b.p[i] += b.v[i] * dt; } const c = 1 - b.t / b.end; put(...b.p, .0042 * b.k * (.4 + .6 * c), [1, .35 + .6 * c, .10 + .7 * c * c], 2.6 * c); put(b.p[0] - b.v[0] * .012, b.p[1] - b.v[1] * .012, b.p[2] - b.v[2] * .012, .003 * b.k, [1, .4 + .3 * c, .15], 1.2 * c); }
    if (this.arc && (this.arc.t -= dt) > 0) { const { a, b } = this.arc; let l = [...a]; for (let i = 1; i <= 9; i++) { const q = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * i / 9 + (i < 9 ? (r() - .5) * .10 : 0)); for (let e = 0; e < 9; e++) put(...[0, 1, 2].map(j => l[j] + (q[j] - l[j]) * e / 9), .0046, [.75, .88, 1], 2.2); l = q; } }
    if (over) for (let i = 0; i < 70; i++) { const c = (t * .16 + i * .618) % 1, a = i * 2.4, o = this.top(head, bend); if (t < c / .16 * .5) continue; put(o[0] + Math.cos(a) * (.03 + .16 * c) + .05 * S(t * .8 + c * 5 + i), o[1] + c * .62, o[2] + S(a) * (.03 + .12 * c), .004 + .004 * c, [.42, .46, .60], .55 * (1 - c) * Math.min(1, c * 8)); } // smoke off the crown
    gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B, 0, m * 8); const e = this.q; gl.useProgram(e.p); gl.uniformMatrix4fv(e.u.uVP, false, vp); gl.uniform1f(e.u.uPx, px); gl.uniform3fv(e.u.uEye, eye); gl.uniform1f(e.u.uSolid, 0); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, m); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(null); gl.depthMask(true);
    this.count = n + m; post.end({ pal: [0, 0, 0], cold: true, cool: [1, 1, 1], near: zn, t, dpr, glow: over ? .55 : .42, base: 1.05, exp: over ? Math.min(1, t * 6 + .2) : Math.min(1, t * 1.4) });
  }
  // Where the crown and the visor's edge are, with the head turned this way.
  at_(q, h, bend) { const n = [0, 1.275, -.05], c = Math.cos, s = Math.sin, X = (p, a) => [p[0], p[1] * c(a) - p[2] * s(a), p[1] * s(a) + p[2] * c(a)], Y = (p, a) => [p[0] * c(a) + p[2] * s(a), p[1], -p[0] * s(a) + p[2] * c(a)], Z = (p, a) => [p[0] * c(a) - p[1] * s(a), p[0] * s(a) + p[1] * c(a), p[2]]; let p = Y(X(Z([q[0] - n[0], q[1] - n[1], q[2] - n[2]], h[2]), h[0]), h[1]).map((v, i) => v + n[i]); p = X([p[0], p[1] - .74, p[2] + .02], bend); return [p[0], p[1] + .74, p[2] - .02]; }
  top(h, bend, x = 0) { return this.at_([.02 + x, 1.60, .055], h, bend); }
  brow(h, bend, x) { return this.at_([x, 1.45, .12], h, bend); }
}
