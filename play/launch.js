// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// The launch, seen from inside the launcher: in among the gears, along the striker, through the ignition, up the
// rifled barrel ahead of the nose, and out of the muzzle with the gas. All dots, like everything else.
const LAUNCH_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float r;
uniform mat4 uVP,uM; uniform vec3 uCam,uKey,uFire; uniform float uPx,uI,uHeat,uWrap,uAlb,uIn; out float vL; out float vA;
void main(){ vec3 q=p; if(uWrap>0.) q.z=uCam.z+mod(p.z-uCam.z+uWrap*.5,uWrap)-uWrap*.5; vec3 P=(uM*vec4(q,1.)).xyz, N=normalize(mat3(uM)*n), E=uCam-P; float w=length(E); E/=w; float face=dot(N,E);
  vec3 k=uKey-P, f=uFire-P; float dk=length(k), df=length(f); float a=max(0.,dot(N,k/dk)), b=max(0.,.25+.75*dot(N,f/df));
  float l=uAlb*(.035+uI*1.25*pow(a,1.3)/(1.+dk*dk*.03)+uHeat*b/(1.+df*df*.16)); vec3 h=normalize(k/dk+E); l+=uAlb*uI*.9*pow(max(0.,dot(N,h)),26.)/(1.+dk*dk*.03);
  l*=.72+.56*fract(r*17.3); vL=l*uIn; vA=smoothstep(-.05,.14,face)*smoothstep(.35,.9,w)*smoothstep(.008,.05,vL); gl_Position=uVP*vec4(P,1.); gl_PointSize=uPx*clamp(9./w,1.5,4.6)*(.8+.3*min(1.,l)); if(vA<.01) gl_Position=vec4(2.); }`;
const LAUNCH_FREE = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in float z; uniform mat4 uVP; uniform float uPx,uIn; out float vL; out float vA;
void main(){ gl_Position=uVP*vec4(a.xyz,1.); float w=gl_Position.w; vL=a.w*uIn; vA=smoothstep(.01,.09,vL)*smoothstep(.12,.6,w); gl_PointSize=uPx*z*clamp(9./max(.1,w),1.2,7.); if(vA<.01) gl_Position=vec4(2.); }`;
const LAUNCH_FS = `#version 300 es
precision highp float; in float vL; in float vA; uniform vec3 uC[4]; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2., a=(1.-smoothstep(.68,1.,d))*vA; if(a<.02) discard; vec3 c=mix(uC[0],uC[1],smoothstep(0.,.13,vL)); c=mix(c,uC[2],smoothstep(.1,.46,vL)); c=mix(c,uC[3],smoothstep(.42,1.05,vL)); o=vec4(c*a*(1.+.9*max(0.,vL-1.)),a); }`;

// A flat ring cut to any outline: outer(t) and inner(t) give the radius at angle t.
const cutRing = (m, outer, inner, z0, z1, N) => {
  const o = m.v.length; for (let i = 0; i < N; i++) { const t = i / N * 6.28318, c = Math.cos(t), s = Math.sin(t), a = outer(t), b = inner(t); m.v.push([c * a, s * a, z0], [c * a, s * a, z1], [c * b, s * b, z0], [c * b, s * b, z1]); }
  for (let i = 0; i < N; i++) { const p = o + i * 4, q = o + (i + 1) % N * 4; m.t.push([p, q, p + 1], [q, q + 1, p + 1], [p + 2, p + 3, q + 2], [q + 2, p + 3, q + 3], [p + 1, q + 1, p + 3], [q + 1, q + 3, p + 3], [p, p + 2, q], [q, p + 2, q + 2]); }
};
const cog = (R, n, thick) => { // teeth, a rim, a thin web with windows, and a hub
  const m = shape(), tooth = t => { const k = (t * n / 6.28318) % 1; return R * (k < .5 ? 1.13 : 1) * (k < .06 || (k > .44 && k < .5) ? .975 : 1); };
  cutRing(m, tooth, () => R * .8, -thick / 2, thick / 2, n * 16); cutRing(m, () => R * .3, () => R * .12, -thick * .8, thick * .8, 40); const w = thick * .16;
  for (let i = 0; i < 6; i++) { const a = i * 1.0472, c = Math.cos(a), s = Math.sin(a), h = R * .075, o = m.v.length; for (const [r, u, z] of [[.28, -1, -1], [.28, 1, -1], [.82, 1, -1], [.82, -1, -1], [.28, -1, 1], [.28, 1, 1], [.82, 1, 1], [.82, -1, 1]]) m.v.push([c * r * R - s * u * h, s * r * R + c * u * h, z * w * 1.6]); for (const f of [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2], [1, 2, 6], [1, 6, 5], [0, 4, 7], [0, 7, 3]]) m.t.push(f.map(k => o + k)); }
  return m;
};
const coil = (turns, R, wire, len) => { const m = shape(), N = turns * 22, S = 7; for (let i = 0; i <= N; i++) { const t = i / 22 * 6.28318, c = Math.cos(t), s = Math.sin(t), z = i / N * len; for (let j = 0; j < S; j++) { const a = j / S * 6.28318, q = Math.cos(a) * wire; m.v.push([c * (R + q), s * (R + q), z + Math.sin(a) * wire]); } } for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; m.t.push([p, p + S, q], [q, p + S, q + S]); } return m; };
const turnedZ = (list, sides = 26) => { const m = shape(), z0 = list[0][0], z1 = list[list.length - 1][0]; lathe(m, [0, 0, z0], [0, 0, z1], list.length - 1, sides, k => { const [z, r] = list[Math.round(k * (list.length - 1))]; return [(z - z0) / (z1 - z0), Math.max(.004, r)]; }, () => 1); return fixWinding(m, axisPoint([0, 0, z0], [0, 0, z1])); };

const BORE = .84, BARREL = 46, MUZZLE = -BARREL, FILM = { strike: 1.72, fire: 1.9, bore: 2.42, out: 3.72, end: 6.1 };
class Launch {
  constructor(R) {
    this.R = R; const rnd = rngFrom(1908), mk = (m, n) => ({ dots: R.vao(scatter(m, n, rnd), [3, 3, 1]), solid: R.vao(flat(m), [3]) }), P = this.parts = {};
    this.p = { obj: R.prog(LAUNCH_VS, LAUNCH_FS), free: R.prog(LAUNCH_FREE, LAUNCH_FS) };
    P.big = mk(cog(1.5, 26, .42), 20000); P.mid = mk(cog(.95, 16, .4), 12000); P.small = mk(cog(.55, 10, .5), 8000);
    P.lock = mk((() => { const m = shape(); cutRing(m, t => 1.75 + (Math.cos(t * 12) > .3 ? .1 : 0), t => 1.06 - (Math.cos(t * 6) > .25 ? .16 : 0), -.28, .28, 216); return m; })(), 14000);
    P.breech = mk((() => { const m = shape(); cutRing(m, () => 1.7, t => .98 + (Math.cos(t * 6) > .25 ? 0 : .12), -.5, 0, 144); cutRing(m, () => .8, () => .11, .02, .3, 72); return m; })(), 18000); // the face the striker passes through
    P.striker = mk(turnedZ([[-1.5, .01], [-1.46, .05], [-1.1, .065], [-1.05, .13], [-.35, .13], [-.33, .36], [-.12, .36], [-.1, .2], [1.5, .2], [1.52, .29], [1.75, .29], [1.77, .01]]), 13000);
    P.coil = mk(coil(9, .33, .05, 1), 12000); P.back = mk((() => { const m = shape(); cutRing(m, t => .78 + (Math.cos(t * 8) > .6 ? .1 : 0), () => .23, -.18, .18, 128); return m; })(), 8000);
    P.sear = mk((() => { const m = shape(); box(m, 0, .55, 0, .11, .62, .16); box(m, 0, 1.12, -.12, .13, .1, .3); lathe(m, [-.2, 0, 0], [.2, 0, 0], 3, 16, k => [k, k === 0 || k === 1 ? .02 : .2], () => 1); return m; })(), 6000);
    P.frame = mk((() => { const m = shape(); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .7854, x = Math.cos(a) * 2.05, y = Math.sin(a) * 2.05; const q = shape(); lathe(q, [x, y, 1.4], [x, y, 9.5], 12, 12, k => [k, (Math.round(k * 12) % 4 === 0 ? .2 : .13)], () => 1); fixWinding(q, axisPoint([x, y, 1.4], [x, y, 9.5])); const o = m.v.length; m.v.push(...q.v); m.t.push(...q.t.map(t => t.map(k => k + o))); } return m; })(), 13000);
    P.shaft = mk((() => { const m = shape(); lathe(m, [0, 0, -1.2], [0, 0, 1.2], 4, 14, k => [k, k === 0 || k === 1 ? .02 : .1], () => 1); return fixWinding(m, axisPoint([0, 0, -1.2], [0, 0, 1.2])); })(), 2400);
    P.outer = mk((() => { const m = shape(), L = [[-9, 1.18], [-6.2, 1.18], [-6.1, 1.36], [-5.7, 1.36], [-5.6, 1.18], [-3.6, 1.16], [-3.5, 1.42], [-2.9, 1.42], [-2.85, 1.2], [-2.45, 1.2], [-2.4, 1.42], [-1.8, 1.42], [-1.75, 1.2], [-1.35, 1.2], [-1.3, 1.46], [0, 1.4]].map(([z, r]) => [z, r]); // muzzle end, with its brake
      lathe(m, [0, 0, 9], [0, 0, 0], L.length - 1, 40, k => { const [z, r] = L[Math.round(k * (L.length - 1))]; return [(z + 9) / 9, r]; }, () => 1); fixWinding(m, axisPoint([0, 0, 9], [0, 0, 0])); cutRing(m, () => 1.4, t => BORE + .05 * Math.max(0, Math.cos(t * 8)), -.02, .02, 96); return m; })(), 34000);
    // The bore: eight lands and grooves winding round it. It repeats along its length, so a short piece is the whole barrel.
    const W = this.wrap = 16, n = 21000, d = new Float32Array(n * 7); for (let i = 0; i < n; i++) { let t, z = (rnd() - .5) * W, r, nx, k; do { t = rnd() * 6.28318; k = Math.cos((t - z / W * 6.28318 * .75) * 8); } while (rnd() > (Math.abs(k) < .35 ? 1 : k > 0 ? .75 : .34)); r = BORE + (k > .1 ? 0 : k < -.1 ? .09 : .045); nx = Math.abs(k) < .35 ? Math.sin((t - z / W * 6.28318 * .75) * 8) * .9 : 0; const c = Math.cos(t), s = Math.sin(t), l = Math.hypot(1, nx); d.set([c * r, s * r, z, (-c + s * nx) / l, (-s - c * nx) / l, 0, rnd()], i * 7); } this.bore = R.vao(d, [3, 3, 1]);
    this.free = new Float32Array(14000 * 5); this.freeV = R.vao(this.free, [4, 1], R.gl.DYNAMIC_DRAW); this.t = 9; this.on = false;
    this.gas = Array.from({ length: 2600 }, (_, i) => { const a = rnd() * 6.28318, u = Math.sqrt(rnd()); return { a, u, r: rnd(), q: rnd(), k: i }; });
  }
  begin(from = 0) { this.t = from; this.on = true; this.cues = [[.05, 'gears'], [.62, 'lock'], [1.28, 'sear'], [FILM.strike, 'strike'], [FILM.fire, 'ignite'], [FILM.bore, 'bore'], [FILM.out - .05, 'muzzle']].filter(c => c[0] >= from); }
  end() { this.on = false; }
  // Time runs thick at the strike and again as the nose clears the muzzle.
  step(dt, play) { this.t += dt; while (this.cues.length && this.cues[0][0] <= this.t) play(this.cues.shift()[1]); if (this.t >= FILM.end) this.on = false; return this.on; }
  // Where the missile is along the barrel (its middle), and how far it has turned.
  shell(t) { const F = FILM; if (t < F.fire) return 0; if (t < F.bore) return -.9 * ((t - F.fire) / (F.bore - F.fire)) ** 2.2; if (t < F.out) { const k = (t - F.bore) / (F.out - F.bore); return -.9 - (BARREL - 3.4) * (k * .35 + k * k * .65); } const s = t - F.out; return MUZZLE + 2.5 - 2.1 * s - 1.7 * s * s - 9 * Math.max(0, s - 1.35) ** 2.4; }
  put(x, y, z, l, s) { if (this.n >= 14000) return; const a = this.free, o = 5 * this.n++; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = l; a[o + 4] = s; }
  draw(dt, W, H, dpr, pal, cold, cool, calm, share = 1) { // share: how many of the dots a slow phone can manage
    const gl = this.R.gl, R = this.R, t = this.t, F = FILM, asp = W / H, P = this.parts, C = Math.cos, S = Math.sin, sm = smooth; this.n = 0;
    const mz = this.shell(t), spin = t < F.fire ? .3 : .3 + (mz * -.29), slam = t < F.strike - .1 ? 0 : Math.min(1, ((t - F.strike + .1) / .1) ** 2), rec = t > F.strike ? .16 * Math.exp(-(t - F.strike) * 7) : 0;
    const zs = 4.35 + .35 * sm(.1, 1.2, t) - (1.62 + .35) * slam + rec, turn = t * .9 + .5 * Math.sin(t * 2), lock = .5236 * (1 - sm(.35, .66, t)), trip = -.75 * sm(1.24, 1.36, t);
    // ---- the camera
    let e, a, fov = asp < 1 ? 74 : 54, tilt = 0; const mixv = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), key = [1.6, 2.6, 5.5]; let I = 1, heat = 0, fire = [0, 0, 3];
    if (t < F.fire) { // among the gears, then along the striker to its point
      const k = t / F.fire, j = sm(0, 1, k), q = sm(.55, 1, k); e = [1.5 - .75 * j + 1.1 * S(k * 3.14) * .5, 1.9 - 1.25 * j, 12.6 - 6.6 * j - 1.55 * q]; a = [.25 * (1 - j), .15 * (1 - j), 5.6 - 1.6 * j - 1.9 * q]; tilt = .42 * (1 - j) - .16; fov -= 22 - 6 * q; key[0] = 2.4 - 1.2 * j; key[1] = 3.4 - 1.6 * j; key[2] = 9.4 - 4.4 * j; I = 2.6 - 1.5 * q;
      if (t > F.strike) { heat = 3.2 * (1 - Math.exp(-(t - F.strike) * 22)); fire = [0, 0, 1.75]; }
    } else if (t < F.bore) { // through the plate: in the chamber behind the fins as it lights
      const k = (t - F.fire) / (F.bore - F.fire); e = [.34 - .1 * k, .26 - .1 * k, mz + 3.1 - .5 * k]; a = [0, 0, mz - 2]; tilt = .25 - .3 * k; heat = 3.4 * Math.min(1, k * 4) * (1.1 - .2 * S(k * 40)); fire = [0, 0, mz + 1.6]; I = .25; key[2] = mz - 1; key[0] = .3; key[1] = .4; fov += 14;
    } else if (t < F.out) { // ahead of the nose, looking back at what is coming
      const k = (t - F.bore) / (F.out - F.bore), q = sm(0, .22, k); e = [.46 * C(k * 2.6 + .6), .46 * S(k * 2.6 + .6), mz - 2.1 - 1.15 - .9 * k]; a = [0, 0, mz + 1]; tilt = -.5 + k * 1.1; heat = 3 + S(t * 60) * .3; fire = [0, 0, mz + 1.9]; I = .75; key[0] = -e[0] * 1.3; key[1] = Math.abs(e[1]) + .3; key[2] = mz - 2.9; fov += 16 + 10 * k;
    } else { // outside, close beside the muzzle; then round behind the tail as it leaves
      const s = t - F.out, L = F.end - F.out, k = sm(.85, L - .55, s), side = [3.9 - .5 * s, 1.2 + .3 * s, MUZZLE - 4.6 - 1.3 * s], tail = [.2, 1.35, mz + 4.9], b = k * k * (3 - 2 * k); e = mixv(side, tail, b); a = mixv([0, 0, mixv([MUZZLE - .2], [mz - .4], sm(.05, .75, s))[0]], [0, .55, mz - 9], b ** 4); tilt = .3 * (1 - b); heat = 5.5 * Math.exp(-s * 2.2) + 2.2; fire = [0, 0, s < .45 ? MUZZLE - .5 : mz + 1.8]; I = .8; key.splice(0, 3, 2.5, 5, MUZZLE - 6 + (mz - MUZZLE + 6) * b);
    }
    const jolt = calm ? 0 : (t > F.strike ? .05 * Math.exp(-(t - F.strike) * 9) : 0) + (t > F.fire && t < F.out ? .014 : 0) + (t > F.out ? .11 * Math.exp(-(t - F.out) * 3.5) : 0), J = i => (S(t * (61 + i * 13) + i) + S(t * (97 + i * 7))) * jolt; e = e.map((v, i) => v + J(i)); a = a.map((v, i) => v + J(i + 3));
    const D = V.norm(V.sub(a, e)), Sx = V.norm(V.cross(D, [S(tilt), C(tilt), 0])), U = V.cross(Sx, D), f = 1 / Math.tan(fov * Math.PI / 360), zn = .12, zf = 90, Pm = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]), vp = mul(Pm, new Float32Array([Sx[0], U[0], -D[0], 0, Sx[1], U[1], -D[1], 0, Sx[2], U[2], -D[2], 0, -V.dot(Sx, e), -V.dot(U, e), V.dot(D, e), 1]));
    // ---- the machine
    const M = (x, y, z, r = 0, k = 1, kz = k) => new Float32Array([C(r) * k, S(r) * k, 0, 0, -S(r) * k, C(r) * k, 0, 0, 0, 0, kz, 0, x, y, z, 1]), list = [], shellM = M(0, 0, mz, spin); let bore = 0;
    if (t < F.fire) {
      list.push([P.big, M(1.95, .75, 6.2, turn)], [P.shaft, M(1.95, .75, 6.2, turn)], [P.mid, M(-.35, 1.72, 6.2, -turn * 26 / 16 + .1)], [P.shaft, M(-.35, 1.72, 6.2, 0)], [P.small, M(-1.62, .82, 6.2, turn * 2.6 + .2)], [P.shaft, M(-1.62, .82, 6.2, 0)], [P.big, M(-1.5, -1.5, 5.1, -turn * .8)], [P.mid, M(1.05, -1.62, 5.1, turn * .8 * 26 / 16 + .12)], [P.shaft, M(1.05, -1.62, 5.4, 0)], [P.shaft, M(-1.5, -1.5, 5.4, 0)],
        [P.lock, M(0, 0, 2.45, lock)], [P.breech, M(0, 0, 1.95)], [P.striker, M(0, 0, zs)], [P.coil, M(0, 0, zs, 0, 1, Math.max(.5, 6.9 - zs))], [P.back, M(0, 0, 7.05)], [P.frame, M(0, 0, 0)]);
      { const c = C(trip), s = S(trip); list.push([P.sear, new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, -1.32, zs + .15 + 1.97 * slam, 1])]); }
      list.push([{ dots: R.body, solid: R.bodySolid }, shellM]);
    } else { list.push([{ dots: R.body, solid: R.bodySolid }, shellM]); if (t < F.out + .02) bore = 1; else list.push([P.outer, M(0, 0, MUZZLE)]); }
    // ---- fire, gas and sparks
    const G = this.gas;
    if (t > F.strike && t < F.bore) for (let i = 0; i < 420; i++) { const g = G[i], s = t - F.strike, v = 2 + g.r * 7, d = v * s * (1 - .3 * s), l = 2 * Math.exp(-s * (3 + 5 * g.q)); for (let j = 0; j < 3; j++) { const q = d * (1 - j * .06); this.put(C(g.a) * q * (.35 + g.u), S(g.a) * q * (.35 + g.u) - s * s * 1.6, 2.0 + (.2 + g.q) * q * .8, l * (1 - j * .28), .7); } } // the primer goes: a crown of sparks back along the striker
    if (t > F.fire && t < F.out + .3) { // the charge: it fills the bore behind the missile and licks past the fins
      const len = .6 + 9 * sm(F.fire, F.fire + .9, t), hot = sm(F.fire, F.fire + .12, t); for (let i = 0; i < 2300; i++) { const g = G[i], q = (g.r + t * (3.2 + g.q)) % 1, z = mz + 1.35 + q * q * len, w = Math.min(BORE - .04, (.22 + q * 2.2) * (.6 + .5 * g.u)) * (.35 + .65 * g.u), an = g.a + q * 3 + t * 5; if (z > 2.2) continue; this.put(C(an) * w, S(an) * w, z, (2.2 - 1.75 * q) * hot * (.6 + .4 * g.q), .9 + .5 * q); }
      if (t > F.bore) for (let i = 0; i < 300; i++) { const g = G[i], q = (g.r + t * 4) % 1, an = g.a, w = BORE - .06 - .05 * g.u; this.put(C(an) * w, S(an) * w, mz + 1.2 - q * 2.8, 1.1 * (1 - q) * g.q, .7); } // blow-by, racing ahead along the grooves
    }
    if (t > F.bore - .1 && t < F.out) { const k = (t - F.bore) / (F.out - F.bore); for (let i = 0; i < 140; i++) { const g = G[i + 900], z = e[2] + 9 - ((g.r * 18 + t * (20 + 60 * Math.max(0, k))) % 18), w = .3 + .45 * g.u; for (let j = 0; j < 4; j++) this.put(C(g.a) * w, S(g.a) * w, z + j * .06 * (1 + 5 * Math.max(0, k)), .34 - j * .07, .6); } }
    if (t > F.out - .02) { // out: a ring of shock, a flower of burnt gas, then the flame itself
      const s = t - F.out + .02, sl = 1 - Math.exp(-s * 2.4);
      for (let i = 0; i < 640; i++) { const g = G[i], w = 1.2 + sl * 5.4 + (i % 3) * .05, l = 1.9 * Math.exp(-s * 2.3); this.put(C(g.a) * w, S(g.a) * w, MUZZLE - .4 - sl * 1.6 + (g.q - .5) * .16, l, .9); if (i % 2) this.put(C(g.a) * w * .62, S(g.a) * w * .62, MUZZLE - 1 - sl * 3.2, l * .7, .7); }
      for (let i = 0; i < 5200; i++) { const g0 = G[i % 2600], g = i < 2600 ? g0 : { a: g0.a * 1.7 + 2, u: g0.q, r: g0.u * g0.r, q: g0.u }, jet = i % 5 < 2, b = 1 - Math.exp(-s * (1.5 + 2 * g.q)), lob = .65 + .5 * Math.max(0, C(g.a * 3 + 1)), d = jet ? b * (3 + 6 * g.r) : b * (1.4 + 3.6 * g.r) * lob, w = jet ? .25 + d * .2 * g.u : .75 * g.u + d * (.55 + .4 * g.u), z = MUZZLE - .1 - d * (jet ? 1 : .42), curl = S(g.a * 5 + d * 2 - s * 3) * .22 * b, l = (jet ? 2.6 : 2.2) * Math.exp(-s * (.95 + 1.3 * g.q)) * (1.1 - .5 * g.r) + .3 * sm(.1, .5, s) * (.25 + .75 * Math.max(0, C(g.a - 1))) * Math.exp(-s * .45); this.put(C(g.a + curl * .5) * (w + curl), S(g.a + curl * .5) * (w + curl) + .15 * s * b, z, l, 1.2 + 1.7 * b * (jet ? .4 : 1)); }
      if (s > .2) for (let i = 0; i < 1500; i++) { const g = G[i], q = (g.r + t * (4 + g.q * 2)) % 1, len = 2.6 + 3 * sm(1.3, 2.1, s), w = (.08 + .34 * S(Math.min(1, q * 1.8) * 2.7)) * g.u, z = mz + 1.3 + q * len; if (z > MUZZLE + 1) continue; this.put(C(g.a + q * 4) * w, S(g.a + q * 4) * w, z, 2.3 - 2 * q, 1); }
      for (let i = 0; i < 260; i++) { const g = G[i + 1200], d = s * (4 + 13 * g.r) * Math.exp(-s * .35), l = 1.6 * Math.exp(-s * (1 + 1.6 * g.q)); for (let j = 0; j < 3; j++) { const q = d * (1 - j * .035); this.put(C(g.a) * q * .5 * g.u, S(g.a) * q * .5 * g.u - s * s * .5, MUZZLE - q * .8, l * (1 - j * .3), .7); } }
      for (let i = 0; i < 500; i++) { const g = G[i + 1500], B = 30, wr = v => ((v % B) + B) % B - B / 2; this.put(e[0] + wr(g.a * 40 - e[0]), e[1] + wr(g.u * 77 - e[1]), e[2] - 8 + wr(g.r * 91 - e[2]), .1 + .22 * g.q + .5 * Math.exp(-s * 3), .55); } // dust hanging in the dark
    }
    // ---- drawing
    const bang = calm ? 0 : t > F.strike && t < F.bore ? .8 * Math.exp(-(t - F.strike) * 16) : t > F.out ? 1.6 * Math.exp(-(t - F.out) * 9) : 0, last = 1 - sm(F.end - .28, F.end, t), first = sm(0, .25, t);
    R.post.begin(); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.clearColor(pal[0], pal[1], pal[2], 1); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 24); const d0 = R.p.depth; gl.useProgram(d0.p); gl.uniformMatrix4fv(d0.u.uVP, false, vp); for (const [o, m] of list) { gl.uniformMatrix4fv(d0.u.uM, false, m); gl.bindVertexArray(o.solid.v); gl.drawArrays(gl.TRIANGLES, 0, o.solid.n); } gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const px = Math.min(W, H * .62) / 430 * dpr, set = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uIn, first * last); gl.uniform3fv(u.uC, pal.slice(0, 12)); return u; };
    const u = set(this.p.obj); gl.uniform3fv(u.uCam, e); gl.uniform3fv(u.uKey, key); gl.uniform3fv(u.uFire, fire); gl.uniform1f(u.uI, I * 1.5); gl.uniform1f(u.uHeat, heat); gl.uniform1f(u.uWrap, 0); let count = this.n;
    for (const [o, m] of list) { gl.uniform1f(u.uAlb, o.dots === R.body ? 1.25 : 1); gl.uniformMatrix4fv(u.uM, false, m); gl.bindVertexArray(o.dots.v); const n = Math.round(o.dots.n * share); gl.drawArrays(gl.POINTS, 0, n); count += n; }
    if (bore) { gl.uniform1f(u.uAlb, 1); gl.uniform1f(u.uWrap, this.wrap); gl.uniformMatrix4fv(u.uM, false, ID); gl.bindVertexArray(this.bore.v); gl.drawArrays(gl.POINTS, 0, this.bore.n); count += this.bore.n; }
    set(this.p.free); gl.bindVertexArray(this.freeV.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.freeV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.free, 0, this.n * 5); gl.drawArrays(gl.POINTS, 0, this.n); gl.bindVertexArray(null); gl.depthMask(true);
    R.count = count; R.post.end({ pal, cold, cool, t, dpr, glow: .42 + .4 * bang, exp: 1 + bang * .8, ring: !calm && t > F.out && t < F.out + .5 ? [.5, .5, (t - F.out) * 1.6, .04 * Math.exp(-(t - F.out) * 5)] : null });
  }
}
