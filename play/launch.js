// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The launch, seen from inside the launcher: the clamps let go and the cable tears off, the bolt slams
// shut, the pin comes through the plate, the engine fights its hold, then the barrel, and out sideways in the gas. All dots, like everything else.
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
const coil = (turns, R, wire, len) => { const m = shape(), N = turns * 22, S = 7; for (let i = 0; i <= N; i++) { const t = i / 22 * 6.28318, c = Math.cos(t), s = Math.sin(t), z = i / N * len; for (let j = 0; j < S; j++) { const a = j / S * 6.28318, q = Math.cos(a) * wire; m.v.push([c * (R + q), s * (R + q), z + Math.sin(a) * wire]); } } for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; m.t.push([p, p + S, q], [q, p + S, q + S]); } return m; };
const turnedZ = (list, sides = 26) => { const m = shape(), z0 = list[0][0], z1 = list[list.length - 1][0]; lathe(m, [0, 0, z0], [0, 0, z1], list.length - 1, sides, k => { const [z, r] = list[Math.round(k * (list.length - 1))]; return [(z - z0) / (z1 - z0), Math.max(.004, r)]; }, () => 1); return fixWinding(m, axisPoint([0, 0, z0], [0, 0, z1])); };
const turnedBetween = (a, b, list, sides = 14) => { const m = shape(); lathe(m, a, b, list.length - 1, sides, k => list[Math.round(k * (list.length - 1))], () => 1); return fixWinding(m, axisPoint(a, b)); };
const join = (...ms) => { const m = shape(); for (const q of ms) { const o = m.v.length; m.v.push(...q.v); m.t.push(...q.t.map(t => t.map(k => k + o))); } return m; };
const made = f => { const m = shape(); f(m); return m; };
const ram = (len, r) => turnedZ([[0, .01], [.005, r * 1.5], [len * .1, r * 1.5], [len * .105, r], [len * .5, r], [len * .505, r * 1.12], [len * .54, r * 1.12], [len * .545, r], [len * .88, r], [len * .885, r * 1.35], [len * .995, r * 1.35], [len, r * .5]], 20);
// A frame that looks along the line from a to b, starting at a.
const along = (a, b, k = 1, kz = k) => { const z = V.norm(V.sub(b, a)), x = V.norm(V.cross(Math.abs(z[1]) < .9 ? [0, 1, 0] : [1, 0, 0], z)), y = V.cross(z, x); return new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * kz, z[1] * kz, z[2] * kz, 0, a[0], a[1], a[2], 1]); };

const BORE = .84, BARREL = 46, MUZZLE = -BARREL, FILM = { cut: 1.06, strike: 2.2, fire: 2.52, go: 3.1, bore: 3.26, out: 4.36, surge: 5.02, end: 5.86 };
class Launch {
  constructor(R) {
    this.R = R; const rnd = rngFrom(1908), mk = (m, n) => ({ dots: R.vao(scatter(m, n, rnd), [3, 3, 1]), solid: R.vao(flat(m), [3]) }), P = this.parts = {};
    this.p = { obj: R.prog(LAUNCH_VS, LAUNCH_FS), free: R.prog(LAUNCH_FREE, LAUNCH_FS) };
    // The cradle: two beams, three saddles, and the ribs of the cell round it.
    P.cell = mk(join(made(m => { for (const x of [-.62, .62]) { box(m, x, -.95, .3, .13, .05, 4.4); box(m, x, -1.15, .3, .05, .2, 4.4); box(m, x, -1.35, .3, .13, .05, 4.4); } for (const z of [-1.25, -.15, 1.2]) { box(m, 0, -.98, z, .95, .1, .2); box(m, 0, -.62, z, .3, .28, .12); } }),
      made(m => { for (const z of [-3.6, -1.9, .4, 2.6]) cutRing(m, () => 2.5, t => 2.16 + (Math.cos(t * 12) > .8 ? -.1 : 0), z - .12, z + .12, 72); }), ...[.5, 1.1, 2.1, 2.7, 3.6].map(a => turnedBetween([Math.cos(a) * 2.1, Math.sin(a) * 2.1, -4.4], [Math.cos(a) * 2.1, Math.sin(a) * 2.1, 4.4], Array.from({ length: 23 }, (_, i) => [i / 22, i % 5 === 2 ? .1 : .055]), 10))), 34000);
    P.jaw = mk(made(m => { // half a clamp, on the right hand side, with the arm it swings on
      const A = 1.32, N = 26, o = m.v.length; for (let i = 0; i <= N; i++) { const t = -A + 2 * A * i / N, c = Math.cos(t), s = Math.sin(t), r = .285 + (i % 5 === 0 ? .03 : 0), q = .47; m.v.push([c * r, s * r, -.15], [c * r, s * r, .15], [c * q, s * q, -.15], [c * q, s * q, .15]); }
      for (let i = 0; i < N; i++) { const p = o + i * 4, q = p + 4; m.t.push([p, p + 1, q], [q, p + 1, q + 1], [p + 2, q + 2, p + 3], [q + 2, q + 3, p + 3], [p, q, p + 2], [q, q + 2, p + 2], [p + 1, p + 3, q + 1], [q + 1, p + 3, q + 3]); }
      box(m, .56, 0, 0, .12, .13, .11); box(m, .64, -.33, 0, .07, .33, .1); box(m, .13, .43, 0, .07, .08, .12); }), 9000);
    P.body = mk((() => { const [h, f] = missileShape(); fixWinding(h, g => [0, 0, g[2]]); return join(h, f); })(), 20000);
    P.cyl = mk(ram(1, .12), 5200); P.rod = mk(turnedZ([[0, .01], [.005, .11], [.08, .11], [.085, .055], [.98, .055], [1, .01]], 16), 2600);
    P.plug = mk(join(turnedZ([[0, .01], [.01, .1], [.09, .1], [.1, .16], [.26, .16], [.27, .13], [.42, .13], [.44, .08], [.5, .08]], 18), made(m => { for (let i = 0; i < 7; i++) { const a = i * .8976; box(m, Math.cos(a) * .06, Math.sin(a) * .06, -.05, .009, .009, .06); } })), 4200);
    P.hose = mk(turnedZ([[-.09, .055], [-.05, .055], [-.045, .078], [.045, .078], [.05, .055], [.09, .055]], 12), 620);
    // The breech: a bolt head with four lugs that slides home and turns, on a carriage pushed by two rams.
    P.breech = mk(join(made(m => { cutRing(m, () => 1.75, t => 1.02 + (Math.cos(t * 4) > 0 ? .14 : 0), .5, .95, 144); cutRing(m, () => 1.75, () => 1.2, 0, .5, 72); cutRing(m, () => 1.2, () => .115, 0, .3, 72); cutRing(m, () => .34, () => .2, -.05, .02, 40); }), made(m => { for (let i = 0; i < 12; i++) { const a = i * .5236 + .26; box(m, Math.cos(a) * 1.46, Math.sin(a) * 1.46, 1, .1, .1, .07); } for (const s of [-1, 1]) box(m, s * 2, 0, .72, .42, .34, .3); })), 26000);
    P.head = mk(made(m => { cutRing(m, t => .84 + (Math.cos(t * 4) > .12 ? .26 : 0), () => .24, -.24, .24, 144); cutRing(m, t => .56 - (Math.abs(Math.cos(t * 6)) > .93 ? .05 : 0), () => .4, .24, 1.35, 96); }), 13000);
    P.block = mk(join(made(m => { cutRing(m, t => Math.min(1.28, .98 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)))), () => .42, -.3, .3, 96); for (const s of [-1, 1]) { box(m, s * 1.28, 0, 0, .32, .3, .22); box(m, 0, s * 1.05, 0, .26, .2, .36); } }), made(m => { for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .7854; box(m, Math.cos(a) * 1.02, Math.sin(a) * 1.02, -.33, .1, .1, .05); } })), 15000);
    P.rail = mk(join(...[-1, 1].map(s => turnedBetween([0, s * 1.42, 2.6], [0, s * 1.42, 9.5], [[0, .15], [.05, .15], [.06, .1], [.4, .1], [.94, .1], [.95, .17], [1, .17]], 14)), made(m => { cutRing(m, t => Math.min(1.9, 1.62 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)))), () => .23, 7.1, 7.6, 96); })), 15000);
    P.latch = mk(turnedZ([[0, .1], [.01, .17], [.05, .2], [.6, .2], [.61, .26], [.8, .26], [.81, .1], [1.3, .1]], 18), 4200);
    P.striker = mk(turnedZ([[-1.5, .01], [-1.47, .06], [-1.4, .085], [-.92, .09], [-.88, .13], [-.35, .13], [-.33, .36], [-.12, .36], [-.1, .2], [1.5, .2], [1.52, .29], [1.75, .29], [1.77, .01]]), 13000);
    P.coil = mk(coil(9, .33, .05, 1), 12000);
    P.sear = mk((() => { const m = shape(); box(m, 0, .55, 0, .11, .62, .16); box(m, 0, 1.12, -.12, .13, .1, .3); lathe(m, [-.2, 0, 0], [.2, 0, 0], 3, 16, k => [k, k === 0 || k === 1 ? .02 : .2], () => 1); return m; })(), 6000);
    P.outer = mk((() => { const m = shape(), L = [[-9, 1.18], [-6.2, 1.18], [-6.1, 1.36], [-5.7, 1.36], [-5.6, 1.18], [-3.6, 1.16], [-3.5, 1.42], [-2.9, 1.42], [-2.85, 1.2], [-2.45, 1.2], [-2.4, 1.42], [-1.8, 1.42], [-1.75, 1.2], [-1.35, 1.2], [-1.3, 1.46], [0, 1.4]].map(([z, r]) => [z, r]); // muzzle end, with its brake
      lathe(m, [0, 0, 9], [0, 0, 0], L.length - 1, 40, k => { const [z, r] = L[Math.round(k * (L.length - 1))]; return [(z + 9) / 9, r]; }, () => 1); fixWinding(m, axisPoint([0, 0, 9], [0, 0, 0])); cutRing(m, () => 1.4, t => BORE + .05 * Math.max(0, Math.cos(t * 8)), -.02, .02, 96); return m; })(), 34000);
    // The bore: eight lands and grooves winding round it. It repeats along its length, so a short piece is the whole barrel.
    const W = this.wrap = 16, n = 21000, d = new Float32Array(n * 7); for (let i = 0; i < n; i++) { let t, z = (rnd() - .5) * W, r, nx, k; do { t = rnd() * 6.28318; k = Math.cos((t - z / W * 6.28318 * .75) * 8); } while (rnd() > (Math.abs(k) < .35 ? 1 : k > 0 ? .75 : .34)); r = BORE + (k > .1 ? 0 : k < -.1 ? .09 : .045); nx = Math.abs(k) < .35 ? Math.sin((t - z / W * 6.28318 * .75) * 8) * .9 : 0; const c = Math.cos(t), s = Math.sin(t), l = Math.hypot(1, nx); d.set([c * r, s * r, z, (-c + s * nx) / l, (-s - c * nx) / l, 0, rnd()], i * 7); } this.bore = R.vao(d, [3, 3, 1]);
    this.free = new Float32Array(14000 * 5); this.freeV = R.vao(this.free, [4, 1], R.gl.DYNAMIC_DRAW); this.t = 9; this.on = false;
    this.gas = Array.from({ length: 2600 }, (_, i) => { const a = rnd() * 6.28318, u = Math.sqrt(rnd()); return { a, u, r: rnd(), q: rnd(), k: i }; });
    // Out of the barrel it is thrown about by its own engine: the nose swings, the path follows the nose, then the fins win.
    const Q = this.path = [], h = 1 / 120; let x = 0, y = 0; for (let i = 0; i * h < 2.4; i++) { const s = i * h, k = smooth(.0, .16, s) * Math.exp(-Math.max(0, s - .75) * 3.2), yaw = .46 * k * Math.sin(s * 9.5), pitch = k * (.3 * Math.sin(s * 7.7 + 2.7) - .04), v = (this.along(FILM.out + s) - this.along(FILM.out + s + h)) / h; x -= v * Math.sin(yaw) * .13 * h; y += v * Math.sin(pitch) * .13 * h; Q.push([x, y, yaw, pitch, 1.5 * k * Math.sin(s * 5.6)]); }
  }
  begin(from = 0) { const F = FILM; this.t = from; this.on = true; this.cues = [[.08, 'hiss'], [.34, 'clamp'], [.7, 'tear'], [F.cut + .06, 'ram'], [F.cut + .34, 'lock'], [F.strike - .3, 'sear'], [F.strike, 'strike'], [F.fire, 'cough'], [F.fire + .17, 'cough'], [F.fire + .3, 'roar'], [F.go, 'clamp'], [F.bore, 'bore'], [F.out - .05, 'muzzle'], [F.surge, 'surge']].filter(c => c[0] >= from); }
  end() { this.on = false; }
  step(dt, play) { this.t += dt; while (this.cues.length && this.cues[0][0] <= this.t) play(this.cues.shift()[1]); if (this.t >= FILM.end) this.on = false; return this.on; }
  // How hard the engine burns: it catches, chokes, catches, chokes, and then goes all at once.
  burn(t) { const s = t - FILM.fire; if (s < 0) return 0; if (s < .17) return 1.1 * Math.exp(-s * 17); if (s < .3) return 1.25 * Math.exp(-(s - .17) * 17); return 1 + .9 * Math.exp(-(s - .3) * 6) + .16 * Math.sin(s * 71) * Math.sin(s * 23); }
  // Where the missile is along the barrel (its middle).
  along(t) { const F = FILM; if (t < F.fire) return 0; if (t < F.go) return -.09 * smooth(.28, .5, t - F.fire); if (t < F.bore) return -.09 - .81 * ((t - F.go) / (F.bore - F.go)) ** 1.7; if (t < F.out) { const k = (t - F.bore) / (F.out - F.bore); return -.9 - (BARREL - 3.4) * (k * .3 + k * k * .7); } const s = t - F.out; return MUZZLE + 2.5 - 66 * s - 16 * s * s - 22 * Math.max(0, s - .64) ** 2; }
  // Its whole pose: middle, swing, tip and roll. Held, it strains; in the barrel it knocks from wall to wall; outside it fishtails.
  pose(t) {
    const F = FILM, S = Math.sin, z = this.along(t); if (t < F.fire) return [0, 0, z, 0, 0, 0];
    if (t < F.bore) { const k = this.burn(t) * .8 * smooth(0, .4, t - F.fire); return [.022 * k * S(t * 143), .02 * k * S(t * 117 + 1), z + .025 * k * S(t * 96), .016 * k * S(t * 88), .014 * k * S(t * 101 + 2), 0]; }
    if (t < F.out) { const k = Math.min(1, (t - F.bore) * 6) * Math.min(1, (F.out - t) * 9); return [.085 * k * S(t * 24), .075 * k * S(t * 19.3 + 1), z, .045 * k * S(t * 24 + 1.2), .04 * k * S(t * 19.3 + 2.4), z * -.29 + .26]; }
    const Q = this.path, i = Math.min(Q.length - 1.001, (t - F.out) * 120), a = Q[i | 0], b = Q[(i | 0) + 1], w = i % 1, L = j => a[j] + (b[j] - a[j]) * w; return [L(0), L(1), z, L(2), L(3), (MUZZLE + 2.5) * -.29 + .26 + L(4) + (t - F.out) * .5];
  }
  put(x, y, z, l, s) { if (this.n >= 14000) return; const a = this.free, o = 5 * this.n++; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = l; a[o + 4] = s; }
  draw(dt, W, H, dpr, pal, cold, cool, calm, share = 1) { // share: how many of the dots a slow phone can manage
    const gl = this.R.gl, R = this.R, t = this.t, F = FILM, asp = W / H, P = this.parts, C = Math.cos, S = Math.sin, sm = smooth, ex = Math.exp; this.n = 0;
    const [mx, my, mz, yaw, pit, rol] = this.pose(t), burn = this.burn(t), after = x => t < x ? 0 : ex(-(t - x) * 9), hit = t > F.strike;
    const M = (x, y, z, r = 0, k = 1, kz = k) => new Float32Array([C(r) * k, S(r) * k, 0, 0, -S(r) * k, C(r) * k, 0, 0, 0, 0, kz, 0, x, y, z, 1]);
    const turned = (x, y, z, ya, pi, ro) => mul(new Float32Array([C(ya), 0, -S(ya), 0, 0, 1, 0, 0, S(ya), 0, C(ya), 0, x, y, z, 1]), mul(new Float32Array([1, 0, 0, 0, 0, C(pi), S(pi), 0, 0, -S(pi), C(pi), 0, 0, 0, 0, 1]), M(0, 0, 0, ro)));
    // ---- the camera, shot by shot
    let e, a, fov = asp < 1 ? 74 : 54, tilt = 0; const mixv = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), key = [1.6, 2.6, 5.5]; let I = 1, heat = 0, fire = [0, 0, 3];
    const tc = t - F.cut, shot = t < F.cut ? 0 : t < F.strike ? 1 : t < F.fire ? 2 : t < F.bore ? 3 : t < F.out ? 4 : 5;
    if (shot === 0) { // beside the missile: the front clamp opens, the cable tears away
      const k = t / F.cut, j = sm(0, 1, k); e = [1.9 - .3 * j, .75 + .35 * j, -3.5 + 2.2 * j]; a = [.1, -.02 + .32 * j, -1.2 + 1.7 * j]; tilt = .2 - .3 * j; key[0] = -1.1 + .8 * j; key[1] = 1.7; key[2] = -2.7 + 2.1 * j; I = .95; fov -= 4;
    } else if (shot === 1) { // behind: the bolt goes home and turns, the pin is drawn back, and holds
      const k = tc / (F.strike - F.cut), j = sm(0, .62, k), q = sm(.5, .98, k); e = [3.1 - .5 * j - .7 * q, 2.5 - .45 * j - .5 * q, 6.3 - .4 * j + .35 * q]; a = [0, -.05 - .2 * q, 3.7 + 1.35 * q]; tilt = -.22 + .3 * j; fov -= 8 + 10 * q; key[0] = -1.4 + .5 * q; key[1] = 2.8; key[2] = 6.2; I = 1.75 - .7 * q;
    } else if (shot === 2) { // the other side of the plate, as the pin comes through it
      const s = t - F.strike, j = sm(0, F.fire - F.strike, s); e = [.5 + .12 * j, .26 + .06 * j, .42 - .24 * j]; a = [0, 0, 1.6]; tilt = -.35 - .1 * j; fov += 6 - 20 * ex(-s * 16); key[0] = -1.5; key[1] = 1.3; key[2] = .9; I = .5; heat = 1.6 * ex(-s * 7) + .12; fire = [0, 0, 1.1];
    } else if (shot === 3) { // held down, close behind the tail, while the engine chokes and catches
      const k = (t - F.fire) / (F.bore - F.fire), q = sm(F.go, F.bore, t); e = [1.72 - .1 * k, .5 - .1 * k, -1.35 + .3 * k]; a = [0, .02, 1.85 - .7 * q]; tilt = .16 - .26 * k; heat = 2.3 * burn; fire = [mx, my, mz + 2.1]; I = .3; key[0] = -1.4; key[1] = 2.2; key[2] = .2; fov += 2 + 12 * sm(.28, .4, t - F.fire);
    } else if (shot === 4) { // ahead of the nose, looking back at what is coming
      const k = (t - F.bore) / (F.out - F.bore); e = [.46 * C(k * 2.6 + .6), .46 * S(k * 2.6 + .6), mz - 2.1 - 1.15 - .9 * k]; a = [0, 0, mz + 1]; tilt = -.5 + k * 1.1; heat = 3.4 + S(t * 60) * .5; fire = [mx, my, mz + 1.9]; I = .75; key[0] = -e[0] * 1.3; key[1] = Math.abs(e[1]) + .3; key[2] = mz - 2.9; fov += 16 + 10 * k;
    } else { // outside, close beside the muzzle while it fishtails past; then round behind the tail as it steadies
      const s = t - F.out, b = sm(.2, .95, s), lag = this.pose(Math.max(F.out, t - .07)), an = 2.62 * (1 - b) + .03, far = 6.6 - 1.3 * b; // riding with it: from ahead, round its side, to the seat the game is flown from
      e = [lag[0] + S(an) * far * .86, lag[1] + .55 + .85 * b, mz + C(an) * far]; const w = sm(0, .12, s); a = [mx * w, my * w + .5 * b, mz - .3 - 9 * b * b]; tilt = .34 * (1 - b) * C(s * 2); fov += 6 * (1 - b) + 14 * b + 9 * after(F.surge); heat = 5.5 * ex(-s * 3) + 2.4 * burn; fire = [mx + S(yaw) * 1.9, my - S(pit) * 1.9, mz + 1.9]; I = .9; key.splice(0, 3, e[0] * .4 + 1.5, 5, mz + 1);
    }
    const jolt = calm ? 0 : (shot === 0 ? .03 * after(.36) + .05 * after(.72) : 0) + (shot === 1 ? .07 * after(F.cut + .38) + .02 * after(F.strike - .28) : 0) + (shot === 2 ? .16 * ex(-(t - F.strike) * 9) : 0) + (shot === 3 ? .035 * burn + .05 * after(F.go) : 0) + (shot === 4 ? .02 : 0) + (shot === 5 ? .16 * ex(-(t - F.out) * 3.2) + .07 * after(F.surge) + .018 : 0), J = i => (S(t * (61 + i * 13) + i) + S(t * (97 + i * 7))) * jolt; e = e.map((v, i) => v + J(i)); a = a.map((v, i) => v + J(i + 3));
    const D = V.norm(V.sub(a, e)), Sx = V.norm(V.cross(D, [S(tilt), C(tilt), 0])), U = V.cross(Sx, D), f = 1 / Math.tan(fov * Math.PI / 360), zn = .12, zf = 90, Pm = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]), vp = mul(Pm, new Float32Array([Sx[0], U[0], -D[0], 0, Sx[1], U[1], -D[1], 0, Sx[2], U[2], -D[2], 0, -V.dot(Sx, e), -V.dot(U, e), V.dot(D, e), 1]));
    // ---- the machine
    const list = [], body = P.body, push = (a, b, L, k) => list.push([P.cyl, along(a, b, k, L)], [P.rod, along(b, a, k, L * 1.12)]); let bore = 0; // a ram: a sleeve at one end, a bright rod at the other
    if (shot === 0 || shot === 3) {
      list.push([P.cell, ID]); const spring = (x, w) => { const s = t - x; return s < 0 ? 0 : w * (1 - ex(-s * 13) * C(s * 34)); }; // thrown open, and it bounces on its stop
      for (const [z, at] of [[-1.25, .36], [-.15, F.go]]) { const w = shot === 3 && z < -1 ? 1 : spring(at, 1), strain = z > -1 && shot === 3 && t < F.go ? .05 * burn * Math.abs(S(t * 60)) : 0, an = -(w * 1.02 + strain);
        for (const s of [1, -1]) { const c = C(an), q = S(an), m = new Float32Array([c * s, q, 0, 0, -q * s, c, 0, 0, 0, 0, 1, 0, 0, 0, z, 1]); m[12] = s * (.64 - (c * .64 + q * .62)); m[13] = -.62 - (q * .64 - c * .62); list.push([P.jaw, m]); const lug = [m[0] * .66 + m[12], m[1] * .66 + m[13], z]; push([s * 1.62, -.88, z], lug, .52, .8); } }
      { // the cable that fed it: a plug on the body, a hose up to the roof of the cell
        const s = t - .72, go = Math.max(0, s), free_ = 1 - ex(-go * 7), A = [1.25, 2.05, .35], from = [.2, .25, .55], out = shot === 3 ? 1 : free_, sw = out * ex(-go * 1.6) * S(go * 15) * .5, E = [from[0] + .78 * out + sw * .6 + (s < 0 ? .012 * sm(-.3, 0, s) * S(t * 120) : 0), from[1] + .85 * out - .25 * Math.abs(sw), from[2] + .5 * out + sw], bend = [.55 + .5 * out - sw * .7, 1.25 - .5 * out * (1 - free_) + .25 * out, .45 + sw * .8], B = k => [0, 1, 2].map(i => (1 - k) ** 2 * E[i] + 2 * k * (1 - k) * bend[i] + k * k * A[i]);
        const N = 17; for (let i = 0; i < N; i++) list.push([P.hose, along(B((i + .5) / N * .86 + .14), B((i + .9) / N * .86 + .14))]); const back = V.norm(V.sub(B(.16), E)), base = out < .01 ? V.norm([.62, .78, 0]) : back; list.push([P.plug, along(E, V.add ? V.add(E, base) : E.map((v, i) => v + base[i]), .9)]);
      }
      list.push([body, turned(mx, my, mz, yaw, pit, rol)]);
    } else if (shot === 1 || shot === 2) {
      const w = sm(0, 1, Math.min(1, Math.max(0, (tc - .06) / .3))) ** 1.6, bump = tc > .36 ? .07 * ex(-(tc - .36) * 14) * Math.abs(S((tc - .36) * 40)) : 0, zb = 4.75 - 2 * w + bump, lock = .7854 * (1 - sm(.42, .56, tc)), slide = sm(.56, .64, tc), draw_ = sm(.44, .78, tc), slam = hit ? 1 : 0, kick = hit ? .1 * ex(-(t - F.strike) * 16) * C((t - F.strike) * 70) : 0, trip = -.8 * sm(-.3, -.22, t - F.strike);
      const zs = hit ? 2.7 + kick : zb + 1.5 + .95 * draw_ + (t > F.strike - .24 ? .035 * sm(-.24, -.02, t - F.strike) : 0);
      list.push([P.breech, M(0, 0, 1.95 + (hit ? -kick * .35 : 0))], [P.head, M(0, 0, zb, lock)], [P.block, M(0, 0, zb + 1.45)], [P.rail, ID], [P.striker, M(0, 0, zs)], [P.coil, M(0, 0, zs, 0, 1, Math.max(.5, 6.95 - zs))]);
      for (const s of [1, -1]) { push([s * 1.42, -.02, 9.2], [s * 1.42, -.02, zb + 1.6], 2.6, 1.5); list.push([P.latch, along([s * (2 - .86 * slide), 0, 2.72], [s * 5, 0, 2.72])]); }
      { const c = C(trip), s = S(trip); list.push([P.sear, new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, -1.32, zs + .15 + 2.2 * slam, 1])]); }
    } else { list.push([body, turned(mx, my, mz, yaw, pit, rol)]); if (t < F.out + .02) bore = 1; else list.push([P.outer, M(0, 0, MUZZLE)]); }
    // ---- fire, gas and sparks
    const G = this.gas, spray = (from, n, s, o, dir, wide, v, l0, drop = 1.6) => { if (s <= 0) return; for (let i = from; i < from + n; i++) { const g = G[i], d = (1 - ex(-s * 3.4)) / 3.4 * v * (.25 + g.r), l = l0 * ex(-s * (2.4 + 5 * g.q)); if (l < .02) continue; const c = C(g.a) * wide * g.u, q = S(g.a) * wide * g.u; for (let j = 0; j < 3; j++) { const k = d * (1 - j * .07); this.put(o[0] + (dir[0] + c) * k, o[1] + (dir[1] + q) * k - s * s * drop * (1 - j * .12), o[2] + (dir[2] + (g.q - .5) * wide) * k, l * (1 - j * .28), .7); } } };
    if (shot === 0) { // vapour off the cold clamps, then sparks where the plug was
      for (const s of [1, -1]) spray(s > 0 ? 0 : 300, 260, t - .36, [s * .5, .2, -1.25], [s * .8, .4, 0], 1, 3.4, .75, .1); spray(700, 420, t - .72, [.2, .27, .55], [.7, .8, .2], 1.1, 5, 2.6, 2.6);
      for (let i = 0; i < 420; i++) { const g = G[i + 1200], q = (g.r + t * (.5 + g.q * .5)) % 1; this.put(.25 + C(g.a) * (.1 + q * .7) * g.u + q * .5, -.45 - q * .55 + .1 * S(g.a * 3 + t * 5), -1.9 + g.q * 3.2 + S(g.a) * q * .4, .3 * (1 - q) * Math.min(1, q * 6), 1.3); }
    }
    if (shot === 1) { spray(0, 240, tc - .37, [0, 0, 2.95], [0, .2, .5], 2.4, 4, 1.5); for (const s of [1, -1]) { spray(s > 0 ? 400 : 560, 150, tc - .37, [s * 1.42, 0, 6.6], [s * .3, .5, .2], .9, 2.6, .6, .1); spray(s > 0 ? 720 : 800, 70, tc - .63, [s * 1.2, 0, 2.95], [-s * .2, .3, .5], 1, 3, 1.6); } }
    if (shot === 2) { // the hit: a crown of sparks, a ring across the plate, grit shaken off everything
      const s = t - F.strike; spray(0, 420, s + .012, [0, 0, 1.86], [0, 0, -.45], 1.7, 8, 2.6, 1.2); spray(1100, 300, s + .012, [0, 0, 1.9], [0, 0, -.12], 2.6, 7, 2.4, 1.2);
      const w = .12 + 5.2 * (1 - ex(-s * 4.5)) * .5; for (let i = 0; i < 420; i++) { const g = G[i + 1600], r = w * (1 - .16 * g.u * g.r); this.put(C(g.a) * r, S(g.a) * r, 1.86 - .1 * g.q * w, 1.9 * ex(-s * 6.5) * (.5 + g.q), .8); }
      for (let i = 0; i < 300; i++) { const g = G[i + 2300], r = .3 + 1.4 * g.u; this.put(C(g.a) * r, S(g.a) * r - s * s * 4 * (.5 + g.r), 1.85 - s * (1 + 3 * g.q), .5 * ex(-s * 3), .6); } }
    if (shot === 3) { // held: every catch of the engine throws a tongue past us, and the last one does not stop
      const s = t - F.fire, full = s > .3 ? s - .3 : 0, len = s < .3 ? 1.9 : 2.4 + 5.5 * (1 - ex(-full * 9)), vx = S(yaw), vy = -S(pit);
      for (let i = 0; i < 2600; i++) { const g = G[i], q = (g.r + t * (5.2 + g.q * 2)) % 1, z = q * len, core = i % 3 === 0, w = core ? .12 * (1 - q) * (1 + .5 * C(z * 6)) + .03 : (.16 + z * .19 + .06 * S(z * 9 - t * 60 + g.a)) * (.35 + .65 * g.u), an = g.a + q * 2; this.put(mx + vx * z + C(an) * w, my + vy * z + S(an) * w, mz + 1.32 + z, burn * (core ? 3 * (1 - q * .7) : 2.1 * (1 - q) + .22), core ? 1.1 : .9 + 1.2 * q); }
      for (let k = 0; k < 2; k++) { const s0 = s - k * .17; if (s0 > 0) for (let i = 0; i < 500; i++) { const g = G[(i + 900 * k) % 2600], d = (1 - ex(-s0 * 5)) * (.8 + 2.6 * g.r); this.put(C(g.a) * d * (.25 + .5 * g.u), S(g.a) * d * (.25 + .5 * g.u) + s0 * .3, 1.6 + d * .8, 1.8 * ex(-s0 * (5 + 4 * g.q)) + .12 * ex(-s0 * 2), 1.4 + 1.5 * d); } }
      if (full) for (let i = 0; i < 2400; i++) { const g = G[i], b = 1 - ex(-full * (2.5 + 3 * g.q)), an = g.a * 1.3 + 1, r = b * (.7 + 1.9 * g.u), roll = S(g.a * 4 + full * 9) * .2 * b; this.put(C(an) * (r + roll), Math.max(-1.3, S(an) * (r + roll) * .8 + .2 * b), 4.6 - 4.8 * b * g.r, (.8 * ex(-full * 2.2) + .2) * (.3 + .7 * g.q) * Math.min(1, full * 14), 1 + .7 * b); } // it hits the wall of the cell and rolls back round the missile
      for (const x of [1, -1]) spray(x > 0 ? 0 : 400, 380, t - F.go, [x * .42, .05, -.15], [x * .9, .7, .8], 1.3, 8, 3, 1.4);
    }
    const tail = z => [mx + S(yaw) * z, my - S(pit) * z];
    if (shot === 4) { // the charge fills the bore behind it and licks past the fins
      for (let i = 0; i < 2300; i++) { const g = G[i], q = (g.r + t * (3.2 + g.q)) % 1, z = mz + 1.35 + q * q * 9.6, w = Math.min(BORE - .04, (.22 + q * 2.2) * (.6 + .5 * g.u)) * (.35 + .65 * g.u), an = g.a + q * 3 + t * 5, k = 1 - q; if (z > 2.2) continue; this.put(mx * k + C(an) * w, my * k + S(an) * w, z, (2.4 - 1.9 * q) * burn * (.6 + .4 * g.q), .9 + .5 * q); }
      for (let i = 0; i < 300; i++) { const g = G[i], q = (g.r + t * 4) % 1, an = g.a, w = BORE - .06 - .05 * g.u; this.put(C(an) * w, S(an) * w, mz + 1.2 - q * 2.8, 1.1 * (1 - q) * g.q, .7); } // blow-by, racing ahead along the grooves
      const off = Math.hypot(mx, my), to = Math.atan2(my, mx), rub = sm(.05, .085, off); if (rub) for (let i = 0; i < 420; i++) { const g = G[i + 1100], q = (g.r + t * 5) % 1, an = to + (g.u - .7) * .8 + q * (g.q - .5) * 1.6, w = BORE - .03 - q * .42 * g.q; for (let j = 0; j < 3; j++) this.put(C(an) * w, S(an) * w, mz + .7 + q * 3.6 - j * .09, 3 * rub * (1 - q) * (1 - j * .3), .8); } // fins on the wall: a fan of sparks
      const k = (t - F.bore) / (F.out - F.bore); for (let i = 0; i < 140; i++) { const g = G[i + 900], z = e[2] + 9 - ((g.r * 18 + t * (20 + 60 * k)) % 18), w = .3 + .45 * g.u; for (let j = 0; j < 4; j++) this.put(C(g.a) * w, S(g.a) * w, z + j * .06 * (1 + 5 * k), .34 - j * .07, .6); }
    }
    if (shot === 5) { // out: a ring of shock, a flower of burnt gas, then the flame itself
      const s = t - F.out + .02, sl = 1 - ex(-s * 2.4);
      for (let i = 0; i < 640; i++) { const g = G[i], w = 1.2 + sl * 5.4 + (i % 3) * .05, l = 1.9 * Math.exp(-s * 2.3); this.put(C(g.a) * w, S(g.a) * w, MUZZLE - .4 - sl * 1.6 + (g.q - .5) * .16, l, .9); if (i % 2) this.put(C(g.a) * w * .62, S(g.a) * w * .62, MUZZLE - 1 - sl * 3.2, l * .7, .7); }
      for (let i = 0; i < 5200; i++) { const g0 = G[i % 2600], g = i < 2600 ? g0 : { a: g0.a * 1.7 + 2, u: g0.q, r: g0.u * g0.r, q: g0.u }, jet = i % 5 < 2, b = 1 - Math.exp(-s * (1.5 + 2 * g.q)), lob = .65 + .5 * Math.max(0, C(g.a * 3 + 1)), d = jet ? b * (3 + 6 * g.r) : b * (1.4 + 3.6 * g.r) * lob, w = jet ? .25 + d * .2 * g.u : .75 * g.u + d * (.55 + .4 * g.u), z = MUZZLE - .1 - d * (jet ? 1 : .42), curl = S(g.a * 5 + d * 2 - s * 3) * .22 * b, l = (jet ? 2.6 : 2.2) * Math.exp(-s * (.95 + 1.3 * g.q)) * (1.1 - .5 * g.r) + .3 * sm(.1, .5, s) * (.25 + .75 * Math.max(0, C(g.a - 1))) * Math.exp(-s * .45); this.put(C(g.a + curl * .5) * (w + curl), S(g.a + curl * .5) * (w + curl) + .15 * s * b, z, l, 1.2 + 1.7 * b * (jet ? .4 : 1)); }
      if (s > .12) { // the flame, left hanging in the air along the path the tail took
        const K = 16, T = Array.from({ length: K + 1 }, (_, i) => { const o = this.pose(Math.max(F.out, t - i / K * .15)); return [o[0] + S(o[3]) * 1.32, o[1] - S(o[4]) * 1.32, o[2] + 1.32, S(o[3]), -S(o[4])]; }), kick = 1 + 1.3 * after(F.surge);
        for (let i = 0; i < 2600; i++) { const g = G[i], q = (g.r + t * (2.6 + g.q * 1.4)) % 1, x = q * K, A = T[x | 0], B = T[Math.min(K, (x | 0) + 1)], w = x % 1, L = j => A[j] + (B[j] - A[j]) * w, d = q * 1.2, core = i % 3 === 0, r = (core ? .14 * (1 - q) + .03 : .15 + .62 * q * (.6 + .4 * S(q * 20 - t * 30 + g.a))) * g.u, z = L(2) + d; if (z > MUZZLE + 1) continue; this.put(L(0) + L(3) * d + C(g.a + q * 4) * r, L(1) + L(4) * d + S(g.a + q * 4) * r + q * q * .2, z, ((core ? 3 : 2.1) * (1 - q) ** 1.4 + .16 * (1 - q)) * kick, .9 + 1.7 * q); } }
      for (let i = 0; i < 260; i++) { const g = G[i + 1200], d = s * (4 + 13 * g.r) * Math.exp(-s * .35), l = 1.6 * Math.exp(-s * (1 + 1.6 * g.q)); for (let j = 0; j < 3; j++) { const q = d * (1 - j * .035); this.put(C(g.a) * q * .5 * g.u, S(g.a) * q * .5 * g.u - s * s * .5, MUZZLE - q * .8, l * (1 - j * .3), .7); } }
      const long = 1.1 + 2.2 * sm(0, 1, s); for (let i = 0; i < 760; i++) { const g = G[i + 1500], B = 60, z = e[2] - 24 * sm(.2, .95, s) + (((g.r * 911 - e[2]) % B) + B) % B - B / 2, r = 1.5 + 8 * g.u * g.q, l = (.35 + .9 * g.q) * Math.min(1, s * 7); for (let j = 0; j < 6; j++) this.put(mx * .4 + C(g.a) * r, my * .4 + S(g.a) * r, z + j / 6 * long, l * (1 - j / 7), .95); }
    }
    // ---- drawing
    const bang = calm ? 0 : shot === 2 ? 1.1 * ex(-(t - F.strike) * 13) : shot === 3 ? .55 * Math.max(0, burn - .75) : shot === 5 ? 1.6 * ex(-(t - F.out) * 9) + .6 * after(F.surge) : 0, last = 1, first = sm(0, .18, t);
    R.post.begin(); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.clearColor(pal[0], pal[1], pal[2], 1); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 24); const d0 = R.p.depth; gl.useProgram(d0.p); gl.uniformMatrix4fv(d0.u.uVP, false, vp); for (const [o, m] of list) { gl.uniformMatrix4fv(d0.u.uM, false, m); gl.bindVertexArray(o.solid.v); gl.drawArrays(gl.TRIANGLES, 0, o.solid.n); } gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const px = Math.min(W, H * .62) / 430 * dpr, set = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uIn, first * last); gl.uniform3fv(u.uC, pal.slice(0, 12)); return u; };
    const u = set(this.p.obj); gl.uniform3fv(u.uCam, e); gl.uniform3fv(u.uKey, key); gl.uniform3fv(u.uFire, fire); gl.uniform1f(u.uI, I * 1.5); gl.uniform1f(u.uHeat, heat); gl.uniform1f(u.uWrap, 0); let count = this.n;
    for (const [o, m] of list) { gl.uniform1f(u.uAlb, o === P.body ? 1.25 : o === P.rod || o === P.striker ? 1.35 : 1); gl.uniformMatrix4fv(u.uM, false, m); gl.bindVertexArray(o.dots.v); const n = Math.round(o.dots.n * share); gl.drawArrays(gl.POINTS, 0, n); count += n; }
    if (bore) { gl.uniform1f(u.uAlb, 1); gl.uniform1f(u.uWrap, this.wrap); gl.uniformMatrix4fv(u.uM, false, ID); gl.bindVertexArray(this.bore.v); gl.drawArrays(gl.POINTS, 0, this.bore.n); count += this.bore.n; }
    set(this.p.free); gl.bindVertexArray(this.freeV.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.freeV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.free, 0, this.n * 5); gl.drawArrays(gl.POINTS, 0, this.n); gl.bindVertexArray(null); gl.depthMask(true);
    R.count = count; R.post.end({ pal, cold, cool, t, dpr, glow: .42 + .4 * bang, exp: 1 + bang * .8, ring: calm ? null : shot === 5 && t < F.out + .5 ? [.5, .5, (t - F.out) * 1.6, .04 * ex(-(t - F.out) * 5)] : shot === 2 ? [.5, .5, (t - F.strike) * 2.2, .05 * ex(-(t - F.strike) * 9)] : null });
  }
}
