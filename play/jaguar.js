// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The black jaguar: a body built of soft tubes drawn through moving joints, so the back really bends.
// It runs the way big cats do, a rotary gallop: hind paw, hind paw, a stretched flight, fore paw, fore paw,
// a gathered flight with all four legs folded under. The spine arches and opens with every stride, the head stays level,
// planted paws do not slide, and the tail swings against every turn.
const CAT = 2.7, STRIDE = 10.5, DUTY = .15; // size against a real jaguar, metres per stride at full speed, share of a stride each paw is down
const PAWS = [ // moment of touchdown within a stride, side, fore or hind
  { at: 0, x: -1, fore: 0 }, { at: .07, x: 1, fore: 0 }, { at: .4, x: 1, fore: 1 }, { at: .48, x: -1, fore: 1 }];
const blend = (a, b, k) => a + (b - a) * k, clamp1 = v => Math.max(-1, Math.min(1, v));

class Jaguar {
  constructor(rnd) {
    // Tubes: rows along, how many dots, and how thick around each joint: [half width, up, down].
    this.tubes = [
      { row: 26, n: 2700, r: [[.05, .05, .06], [.115, .1, .13], [.135, .125, .17], [.12, .115, .145], [.145, .125, .19], [.16, .14, .24], [.15, .16, .22], [.115, .125, .15], [.09, .1, .1]] },
      { row: 12, n: 900, r: [[.07, .06, .07], [.108, .095, .1], [.108, .088, .098], [.075, .06, .08], [.055, .042, .055], [.012, .012, .014]] },
      { row: 14, n: 520, r: Array.from({ length: 8 }, (_, i) => { const w = .036 - .0022 * i; return [w, w, w]; }) },
      ...PAWS.map(p => ({ row: 14, n: 720, r: p.fore ? [[.05, .1, .1], [.075, .1, .1], [.062, .07, .07], [.046, .05, .05], [.042, .045, .045], [.058, .045, .04], [.03, .025, .02]] : [[.06, .12, .12], [.09, .13, .13], [.075, .085, .085], [.042, .05, .05], [.036, .04, .04], [.055, .042, .038], [.03, .025, .02]] })),
      { row: 3, n: 60, r: [[.036, .036, .02], [.028, .03, .015], [.006, .006, .006]] }, { row: 3, n: 60, r: [[.036, .036, .02], [.028, .03, .015], [.006, .006, .006]] },
    ];
    [1.12, 1.24, 1.15, 1.17, 1.17, 1.17, 1.17, 1.1, 1.1].forEach((k, i) => this.tubes[i].r = this.tubes[i].r.map(q => q.map(v => v * k))); // stocky, heavy in the jaw and shoulder: a jaguar, not a cheetah
    this.sides = 12; const S = this.sides; let v = 0, d = 0, t = 0; for (const q of this.tubes) { q.v0 = v; v += (q.row + 1) * S; q.d0 = d; d += q.n; t += q.row * S * 6; }
    this.P = new Float32Array(v * 3); this.N = new Float32Array(v * 3); this.n = d; this.dots = new Float32Array(d * 8); this.solid = new Float32Array(t * 3); this.seed = []; this.idx = [];
    const spots = Array.from({ length: 46 }, () => [rnd(), rnd() * 6.283]);
    this.tubes.forEach((q, k) => {
      const area = []; let sum = 0; for (let i = 0; i < q.row; i++) { const u = i / q.row * (q.r.length - 1), j = Math.floor(u); area.push(sum += (q.r[j][0] + q.r[j][1] + .01) * (k > 2 && i > q.row - 4 ? 1.4 : 1)); }
      for (let i = 0; i < q.n; i++) {
        const x = rnd() * sum, row = area.findIndex(a => a >= x), a = rnd() * S, u = rnd(), j = Math.floor(a); let ember = 0;
        if (k === 0) for (const [su, sa] of spots) { const w = Math.hypot(((row + u) / q.row - su) * 9.5, Math.atan2(Math.sin(a / S * 6.283 - sa), Math.cos(a / S * 6.283 - sa)) * 1.15), up = Math.sin(a / S * 6.283); if (su > .04 && su < .86 && up > -.45 && w > .19 && w < .33 && rnd() < .8) ember = .5 + .5 * rnd(); } // broken rings: its rosettes
        this.seed.push([q.v0 + row * S + j, q.v0 + row * S + (j + 1) % S, q.v0 + (row + 1) * S + j, q.v0 + (row + 1) * S + (j + 1) % S, u, a - j, rnd(), ember]);
      }
      for (let i = 0; i < q.row; i++) for (let j = 0; j < S; j++) { const p = q.v0 + i * S + j, w = q.v0 + i * S + (j + 1) % S; this.idx.push(p, w, p + S, w, w + S, p + S); }
    });
    this.reset();
  }
  reset() { this.ph = .84; this.go = 0; this.yaw = 1.25; this.lean = 0; this.bend = 0; this.look = 1; this.tail = Array.from({ length: 7 }, () => [0, 0]); this.beat = []; this.t = 0; }

  // One tube through its joints. up: which way is the top of it.
  loft(q, J, up, W) {
    const S = this.sides, m = J.length - 1, at = (i, u) => { const p = J[Math.max(0, i - 1)], a = J[i], b = J[Math.min(m, i + 1)], c = J[Math.min(m, i + 2)], u2 = u * u, u3 = u2 * u; return [0, 1, 2].map(d => .5 * (2 * a[d] + (b[d] - p[d]) * u + (2 * p[d] - 5 * a[d] + 4 * b[d] - c[d]) * u2 + (3 * a[d] - p[d] - 3 * b[d] + c[d]) * u3)); };
    const mid = []; for (let i = 0; i <= q.row; i++) { const u = i / q.row * m, j = Math.min(m - 1, Math.floor(u)); mid.push(at(j, u - j)); }
    for (let i = 0; i <= q.row; i++) {
      const T = V.norm(V.sub(mid[Math.min(q.row, i + 1)], mid[Math.max(0, i - 1)])), X = V.norm(V.cross(T, up)), U = V.cross(X, T), u = i / q.row * (q.r.length - 1), j = Math.min(q.r.length - 2, Math.floor(u)), k = u - j, ks = k * k * (3 - 2 * k), [w, h, l] = [0, 1, 2].map(d => blend(q.r[j][d], q.r[j + 1][d], ks)), end = i === 0 ? -1 : i === q.row ? 1 : 0;
      for (let s = 0; s < S; s++) {
        const c = Math.cos(s / S * 6.2832), e = Math.sin(s / S * 6.2832), b = e > 0 ? h : l, o = (q.v0 + i * S + s) * 3, f = end ? .15 : 1, p = [0, 1, 2].map(d => mid[i][d] + (X[d] * c * w + U[d] * e * b) * f), n = V.norm([0, 1, 2].map(d => X[d] * c / w + U[d] * e / b + (end ? T[d] * end * 30 : 0)));
        W(p, this.P, o, 1); W(n, this.N, o, 0);
      }
    }
  }
  // Two bones from a to c with lengths l1, l2, the joint pushed towards `way`. Returns joint and the end it can really reach.
  bone(a, c, l1, l2, way) {
    let d = V.sub(c, a), l = Math.hypot(...d) || 1e-6; const max = (l1 + l2) * .995; if (l > max) { d = d.map(v => v * max / l); l = max; c = a.map((v, i) => v + d[i]); }
    const x = (l * l + l1 * l1 - l2 * l2) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), D = d.map(v => v / l), k = V.dot(way, D), B = V.norm(way.map((v, i) => v - D[i] * k)); return [a.map((v, i) => v + D[i] * x + B[i] * h), c];
  }

  // c: the runner from the rules. base: the ground under it, heading: its way through the bend, slope: rise of the path.
  pose(c, base, heading, slope, dt, clock) {
    const still = c.wait > 0, ease = (v, to, k) => v + (to - v) * (1 - Math.exp(-dt * k)), sp = c.v; this.t += dt; this.beat.length = 0;
    this.go = ease(this.go, still ? 0 : 1, 9); const crouch = still ? Math.max(0, Math.min(1, (.45 - c.wait) / .3)) : 1 - this.go, G = this.go;
    this.yaw = ease(this.yaw, still ? 1.25 - .5 * crouch : heading, still ? 6 : 11); this.lean = ease(this.lean, Math.max(-.5, Math.min(.5, c.ax * .0062)), 9); this.bend = ease(this.bend, clamp1(c.ax / 90), 10);
    const len = STRIDE * Math.pow(Math.max(.12, Math.min(1.15, sp / 39)), .55), was = this.ph; let u = -1;
    if (c.jump) { u = clamp1((c.s - c.jump.a) / (c.jump.b - c.jump.a)); this.ph = ease(this.ph, .19 + .2 * u, 22); } // a leap is the stretched flight, held
    else if (!still) this.ph = (this.ph + dt * sp / len) % 1;
    const f = this.ph, w = 6.2832, fold = Math.cos(w * (f - .84)) * G, s = blend(.35, fold, G) + .5 * crouch * (1 - G), up = Math.pow(Math.max(0, u < 0 ? 0 : 4 * u * (1 - u)), .7);
    const hop = c.jump ? 4 * u * (1 - u) * c.jump.h / CAT : 0, y0 = .615 - .1 * crouch * (1 - G) - .03 * G + .05 * Math.cos(2 * w * (f - .33)) * G + .008 * Math.sin(this.t * 5) * (1 - G) + hop;
    const pitch = (u >= 0 ? .42 * (1 - 2 * u) : .12 * Math.sin(w * (f + .05))) * G + .1 * crouch * (1 - G), half = .41 - .075 * s, arch = .085 * s + .01, cp = Math.cos(pitch), spn = Math.sin(pitch);
    // Trunk, in body space: [side, up, forward]. It leans about the ground and curves into the turn; the paws stay where they are.
    const cl = Math.cos(this.lean), sl = Math.sin(this.lean), B = (z, y, x = 0) => { const Z = z * cp - y * spn, Y = y0 + z * spn + y * cp, X = x + this.bend * .3 * z * z * Math.sign(1); return [X * cl + (Y - hop) * sl, (Y - hop) * cl - X * sl + hop, Z]; };
    const level = y0 * .35 + (.585 + hop) * .65, neck = B(half + .15, .07), glance = blend(1.05, this.look * .0 + (c.glance || 0), G), hy = glance + this.bend * .35 * G, hp = -.12 - .1 * crouch * (1 - G), H = [neck[0] + .1 * Math.sin(hy), level + .17 - .12 * crouch * (1 - G) + .04 * G * (1 - Math.abs(s)), neck[2] + .13 * Math.cos(hy * .8)];
    const F = [Math.sin(hy) * Math.cos(hp), Math.sin(hp), Math.cos(hy) * Math.cos(hp)], R = [Math.cos(hy), 0, -Math.sin(hy)], Uh = V.cross(F, R).map((v, i, a) => a[1] < 0 ? -v : v), hd = (z, y, x = 0) => [0, 1, 2].map(i => H[i] + F[i] * z + Uh[i] * y + R[i] * x);
    const M = [Math.cos(this.yaw), Math.sin(this.yaw)], sc = CAT, toW = (p, A, o, pos) => { const x = (p[0] * M[0] + p[2] * M[1]) * (pos ? sc : 1), y = p[1] * (pos ? sc : 1) + (pos ? p[2] * M[0] * sc * slope : 0), z = (p[0] * M[1] - p[2] * M[0]) * (pos ? sc : 1); A[o] = x + (pos ? base[0] : 0); A[o + 1] = y + (pos ? base[1] : 0); A[o + 2] = z + (pos ? base[2] : 0); };
    this.world = p => { const o = [0, 0, 0]; toW(p, o, 0, 1); return o; };
    const T = this.tubes, UP = [0, 1, .001], rump = B(-half - .1, -.03 - .05 * s);
    this.loft(T[0], [B(-half - .17, -.05 - .06 * s), rump, B(-half + .02, .005), B(-half * .5, arch * .75), B(0, arch), B(half * .5, arch * .55 - .01), B(half - .02, .015), neck, hd(-.06, -.01)], UP, toW);
    this.loft(T[1], [hd(-.1, -.02), hd(-.02, .015), hd(.08, .015), hd(.165, -.025), hd(.215, -.04), hd(.24, -.045)], UP, toW);
    [-1, 1].forEach((x, i) => this.loft(T[7 + i], [hd(-.02, .07, x * .088), hd(-.03, .125, x * .108), hd(-.035, .158, x * .114)], [0, .001, 1], toW));
    this.eyes = [-1, 1].map(x => this.world(hd(.145, .045, x * .068))); this.face = V.sub(this.world(hd(1, 0)), this.world(H));
    // Tail: the base swings against the turn, and each joint follows the one before it a little later, like a whip.
    const T0 = this.tail, ty = still ? .9 * Math.sin(this.t * 2.6) : -this.bend * 1.25 + .1 * Math.sin(w * f), tp = still ? -.5 : .08 + .3 * Math.sin(w * (f - .3)) + (u >= 0 ? .35 * (1 - 2 * u) : 0); T0[0][0] = ease(T0[0][0], ty, 16); T0[0][1] = ease(T0[0][1], tp, 16); for (let i = 1; i < 7; i++) { T0[i][0] = ease(T0[i][0], T0[i - 1][0], 15); T0[i][1] = ease(T0[i][1], T0[i - 1][1], 15); }
    const tail = [B(-half - .12, .0)]; for (let i = 0; i < 7; i++) { const [a, b] = T0[i], p = tail[i], q = b + i * i * .012 * (still ? 2.2 : 1), g = .118, e = a * (1 + i * .1); tail.push([p[0] + Math.sin(e) * g, Math.max(.05, p[1] + Math.sin(q) * g), p[2] - Math.cos(e) * Math.cos(q) * g]); } this.loft(T[2], tail, UP, toW);
    // Legs. A paw on the ground travels back exactly as fast as the ground does.
    const sweep = Math.min(.72, DUTY * len / CAT);
    PAWS.forEach((q, i) => {
      const k = (f - q.at + 1) % 1, side = q.x * (q.fore ? .115 : .1), lead = q.fore ? .44 : -.3; let z, y;
      if (k < DUTY) { z = sweep * (.5 - k / DUTY); y = 0; } else { const e = (k - DUTY) / (1 - DUTY), e2 = e * e, e3 = e2 * e, m = -.95; z = sweep * (-.5 * (2 * e3 - 3 * e2 + 1) + .5 * (3 * e2 - 2 * e3)) + m * (e3 - 2 * e2 + e) + m * (e3 - e2); y = (q.fore ? .27 : .3) * Math.pow(Math.sin(Math.PI * Math.pow(e, .75)), 1.1); }
      if (!q.fore) z += .16 * Math.max(0, fold); else z -= .1 * Math.max(0, fold);
      const rest = q.fore ? .43 + (q.x > 0 ? .05 : -.03) : -.36 + (q.x > 0 ? -.1 : .06), paw = [side * blend(1.1, .8, G), blend(0, y, G) + hop * (1 - .0) + .035, blend(rest, lead + z, G)]; if (u >= 0) paw[1] += .16 * up;
      const j = q.fore ? B(half - .0 + .07 * clamp1((paw[2] - .42) * 2), -.1, side) : B(-half + .02, -.03, side * .9);
      if (q.fore) {
        const back = V.norm([0, .25 + .5 * y, -1]), wrist = [paw[0], paw[1] + .075, paw[2] - .035 - .16 * y], [el, wr] = this.bone(j, wrist, .235, .25, back), g = V.sub(wr, wrist), end = paw.map((v, d) => v + g[d]), top = B(half - .05 - .05 * clamp1((paw[2] - .42) * 2), .1, side * .62);
        this.loft(T[3 + i], [top, j, el, [0, 1, 2].map(d => (el[d] + wr[d]) / 2), wr, end, [end[0], end[1] - .012 - .1 * y, end[2] + .085]], [.001, .2, 1], toW); this.paw = end;
      } else {
        const lift = y / .3, hock = [paw[0], paw[1] + .165 - .06 * lift, paw[2] - .085 - .1 * lift - Math.max(0, -z) * .12], [kn, hk] = this.bone(j, hock, .27, .265, [0, .15, 1]), g = V.sub(hk, hock), end = paw.map((v, d) => v + g[d]);
        this.loft(T[3 + i], [B(-half + .03, .07, side * .7), j, kn, [0, 1, 2].map(d => (kn[d] + hk[d]) / 2), hk, end, [end[0], end[1] - .012 - .1 * y, end[2] + .085]], [.001, .2, 1], toW);
      }
      if (!still && u < 0 && dt > 0) { const d = (was - q.at + 1) % 1; if (d > .5 && k < .5) this.beat.push({ p: this.world([paw[0], .03, paw[2]]), fore: q.fore }); }
    });
    this.back = [0, .2, .4, .6, .8, 1].map(e => this.world(B(blend(-half - .1, half, e), .13 + arch * Math.sin(e * 3.14)))); this.heart = this.world(B(.05, -.02)); this.write();
  }
  write() {
    const { P, N, dots: D, solid: Q } = this; let o = 0;
    for (const [a, b, c, d, u, v, r, e] of this.seed) { const k0 = (1 - u) * (1 - v), k1 = (1 - u) * v, k2 = u * (1 - v), k3 = u * v; for (let i = 0; i < 3; i++) { D[o + i] = P[a * 3 + i] * k0 + P[b * 3 + i] * k1 + P[c * 3 + i] * k2 + P[d * 3 + i] * k3; D[o + 3 + i] = N[a * 3 + i] * k0 + N[b * 3 + i] * k1 + N[c * 3 + i] * k2 + N[d * 3 + i] * k3; } D[o + 6] = r; D[o + 7] = e; o += 8; }
    for (let i = 0; i < this.idx.length; i++) { const k = this.idx[i] * 3; Q[i * 3] = P[k]; Q[i * 3 + 1] = P[k + 1]; Q[i * 3 + 2] = P[k + 2]; }
  }
}
