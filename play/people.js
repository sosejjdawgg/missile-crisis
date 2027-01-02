// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// How people move. world.js decides what someone wants (run, aim, cower, fall); this file turns that into a body.
// Each frame: gait and gesture targets -> springs that give weight and overlap -> two-bone legs and arms with feet
// planted on the ground -> 14 bone matrices that carry the dots. A blast or a stumble hands the body to a ragdoll,
// and getting up blends back out of whatever heap it landed in.
// Body space: height 1, x to the person's right, y up, forward is -z.
const J = { pel: 0, che: 1, nec: 2, top: 3, sL: 4, sR: 5, eL: 6, eR: 7, hL: 8, hR: 9, pL: 10, pR: 11, kL: 12, kR: 13, aL: 14, aR: 15, tL: 16, tR: 17 }, NJ = 18, NB = 14;
const REST = [[0, .53, 0], [0, .76, 0], [0, .855, 0], [0, 1.005, 0], [-.105, .815, 0], [.105, .815, 0], [-.118, .65, 0], [.118, .65, 0], [-.122, .495, 0], [.122, .495, 0], [-.052, .51, 0], [.052, .51, 0], [-.054, .275, 0], [.054, .275, 0], [-.055, .04, 0], [.055, .04, 0], [-.055, .02, -.085], [.055, .02, -.085]];
const BONES = [[0, 1], [1, 2], [2, 3], [4, 6], [5, 7], [6, 8], [7, 9], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17]]; // the 14th is whatever is held in the right hand
const ARM = [.165, .155], LEG = [.235, .235];
const STICKS = (() => { const l = (a, b, k = 1) => [a, b, Math.hypot(...REST[a].map((v, i) => v - REST[b][i])), k], o = []; for (const [a, b] of BONES) o.push(l(a, b)); for (const [a, b] of [[4, 5], [10, 11], [0, 10], [0, 11], [1, 4], [1, 5], [2, 4], [2, 5], [4, 10], [5, 11], [4, 11], [5, 10], [12, 16], [13, 17], [0, 2]]) o.push(l(a, b, .8)); return o; })();
const APART = [[10, 14, .2], [11, 15, .2], [4, 8, .09], [5, 9, .09], [0, 3, .36], [12, 13, .07], [14, 15, .06], [8, 0, .1], [9, 0, .1], [3, 10, .34], [3, 11, .34], [12, 1, .16], [13, 1, .16]]; // joints that may not fold further
// Where a blast can part a body: the joints that leave together. Near the centre everything goes; further out, one limb or none.
const PIECES = [[2, 3], [4, 6, 8], [5, 7, 9], [10, 12, 14, 16], [11, 13, 15, 17], [0, 10, 11, 12, 13, 14, 15, 16, 17]], TRUNK = 1;

const basis = (o, k, ax, ay, az, sx, sy, sz) => { // side, along, across
  let l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; let d = ax * sx + ay * sy + az * sz; l = Math.hypot(sx, sy, sz) || 1; if (Math.abs(d) > .96 * l) { sx = ay; sy = az; sz = ax; d = ax * sx + ay * sy + az * sz; } sx -= ax * d; sy -= ay * d; sz -= az * d; l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
  o[k] = sx; o[k + 1] = sy; o[k + 2] = sz; o[k + 3] = ax; o[k + 4] = ay; o[k + 5] = az; o[k + 6] = sy * az - sz * ay; o[k + 7] = sz * ax - sx * az; o[k + 8] = sx * ay - sy * ax;
};
const BIND = (() => { const o = new Float32Array(NB * 9); BONES.forEach(([a, b], i) => basis(o, i * 9, ...REST[b].map((v, k) => v - REST[a][k]), 1, 0, 0)); basis(o, 13 * 9, 0, 1, 0, 1, 0, 0); return o; })(), BIND_AT = [...BONES.map(b => REST[b[0]]), [0, .5, 0]];
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Moves with a beginning, a middle and an end. Each row is one moment, and a smooth curve runs through all of them:
// when | hips: x, drop, z, turn | chest: lean, tilt, turn | head turn, nod | left foot: x, z, lift | right foot: x, z, lift | grip: x, y, z | what is gripped: round, up
const MOVES = {
  ready: { loop: 2.6, hold: 1, k: [ // bouncing on his toes with the plank cocked, never still
    [0, .012, .06, .02, .62, .16, .02, .78, -.55, .05, -.075, -.13, 0, .085, .1, 0, .125, .8, -.05, 2.1, 1.05], [.5, .02, .075, .034, .66, .18, .035, .86, -.6, .05, -.075, -.13, .008, .085, .1, 0, .135, .81, -.03, 2.25, 1.16], [1, .004, .062, .012, .6, .15, .0, .76, -.54, .04, -.075, -.13, 0, .085, .1, .01, .12, .79, -.055, 2.02, .98],
    [1.55, -.006, .078, .004, .58, .19, -.015, .74, -.52, .07, -.075, -.13, 0, .085, .1, .014, .115, .785, -.06, 1.95, 1.02], [2.1, .016, .066, .028, .64, .17, .03, .84, -.58, .05, -.075, -.13, .006, .085, .1, 0, .13, .805, -.035, 2.2, 1.12], [2.6, .012, .06, .02, .62, .16, .02, .78, -.55, .05, -.075, -.13, 0, .085, .1, 0, .125, .8, -.05, 2.1, 1.05]] },
  swing: { hold: 1, k: [ // weight back, a long step in, hips first, then chest, then arms, then the wood
    [0, .014, .066, .024, .64, .16, .02, .8, -.56, .05, -.075, -.13, 0, .085, .1, 0, .125, .8, -.05, 2.1, 1.05],
    [.16, .035, .085, .07, .92, .06, .07, 1.26, -.92, .06, -.06, -.07, .075, .09, .11, 0, .17, .84, .06, 2.65, 1.12],
    [.3, .02, .098, .035, .86, .08, .05, 1.38, -.98, .06, -.075, -.17, .06, .09, .115, 0, .18, .83, .085, 2.8, .92],
    [.4, -.002, .1, -.045, .38, .13, .0, 1.16, -.82, .08, -.08, -.235, .0, .09, .12, .004, .15, .765, .01, 2.35, .42],
    [.47, -.012, .084, -.085, -.02, .17, -.05, .5, -.36, .1, -.08, -.235, 0, .085, .115, .02, .07, .74, -.16, 1.2, .3],
    [.53, -.018, .07, -.105, -.3, .17, -.09, -.12, .1, .08, -.08, -.235, 0, .075, .1, .036, -.02, .755, -.25, -.02, .34],
    [.61, -.024, .062, -.12, -.56, .16, -.12, -.72, .55, .02, -.08, -.235, 0, .06, .07, .05, -.12, .79, -.19, -1.35, .42],
    [.74, -.03, .066, -.125, -.82, .2, -.14, -1.24, .8, -.02, -.085, -.235, 0, .045, .02, .065, -.17, .84, -.05, -2.5, .62],
    [.92, -.02, .09, -.14, -.86, .3, -.12, -1.36, .72, .04, -.09, -.235, .0, .06, -.12, .07, -.175, .83, .0, -2.85, .5],
    [1.12, .0, .1, -.17, -.5, .34, -.02, -.92, .5, .08, -.09, -.235, .0, .085, -.27, .0, -.13, .72, -.1, -2.3, .1],
    [1.42, .01, .075, -.18, -.1, .24, .03, -.3, .4, .06, -.08, -.22, .0, .08, -.24, .0, -.02, .6, -.15, -1.1, -.25],
    [1.85, .0, .045, -.17, .05, .14, .01, .05, .3, .02, -.07, -.2, .0, .075, -.12, .0, .07, .55, -.13, -.5, -.35]] },
  startle: { k: [ // the drop, the recoil, a step back to catch himself, and only then the decision
    [0, 0, .015, 0, 0, .04, 0, 0, 0, 0, -.055, -.01, 0, .055, .02, 0, .1, .5, -.05],
    [.07, .004, .055, .012, .04, .16, .01, .08, .02, -.06, -.057, -.012, 0, .057, .02, 0, .1, .6, -.13],
    [.17, .018, .068, .07, .16, -.16, .05, .3, -.12, -.16, -.062, -.03, 0, .07, .06, .05, .085, .86, -.2],
    [.29, .026, .074, .125, .22, -.24, .07, .4, -.2, -.12, -.066, -.045, .012, .085, .2, .022, .075, .93, -.17],
    [.43, .02, .098, .13, .16, -.06, .03, .26, -.1, .02, -.07, -.04, .0, .088, .235, 0, .08, .85, -.19],
    [.62, .008, .086, .1, .07, .12, .0, .1, 0, .05, -.07, -.02, .0, .08, .2, 0, .09, .72, -.18],
    [.85, 0, .06, .06, .02, .14, 0, .03, 0, .03, -.062, -.01, 0, .066, .1, 0, .09, .6, -.14]] },
};
for (const m of Object.values(MOVES)) { m.end = m.k.at(-1)[0]; m.k.forEach(r => { while (r.length < 21) r.push(0); }); }
const sampleMove = (m, t, out) => { const K = m.k, n = K.length; if (m.loop) t %= m.loop; t = clamp(t, 0, m.end - 1e-4); let i = 0; while (i < n - 2 && K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1], p = i ? K[i - 1] : m.loop ? K[n - 2] : a, q = i < n - 2 ? K[i + 2] : m.loop ? K[1] : b, h = b[0] - a[0], tp = i ? p[0] : m.loop ? p[0] - m.end : a[0] - h, tq = i < n - 2 ? q[0] : m.loop ? q[0] + m.end : b[0] + h, u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, c0 = 2 * u3 - 3 * u2 + 1, c1 = (u3 - 2 * u2 + u) * h, c2 = 3 * u2 - 2 * u3, c3 = (u3 - u2) * h; for (let j = 1; j < 21; j++) out[j] = c0 * a[j] + c1 * (b[j] - p[j]) / (b[0] - tp) + c2 * b[j] + c3 * (q[j] - a[j]) / (tq - a[0]); return out; };

class Rig {
  constructor(p) {
    const r = rngFrom(p.id * 97 + 11); this.J = new Float32Array(NJ * 3); this.P = new Float32Array(NJ * 3); this.L = new Float32Array(NJ * 3); this.from = null; this.mat = new Float32Array(NB * 12); this.s = {}; this.ph = r() * 6.28; this.dt = 0; this.age = 0; this.up = 0; this.rag = 0; this.ox = p.x; this.oy = p.y; this.oz = p.z; this.yaw = p.yaw; this.v = 0; this.tired = 0; this.id = p.id; this.seed = r() * 100; this.head = [1, 0, 0]; this.gun = [0, 1, 0];
    this.way = { stride: .88 + r() * .24, swing: .75 + r() * .6, hunch: (r() - .35) * .16, wide: .85 + r() * .4, sway: .6 + r() * .9, bounce: .8 + r() * .5, lead: r() < .5 ? 0 : 1, idle: r() }; // everyone walks their own way
    this.feet = [-1, 1].map(s => ({ x: 0, z: 0, a: 0, fx: 0, fz: 0, t: 1, s }));
  }
  spring(k, to, f, z, dt) { const s = this.s[k] ||= { x: to, v: 0 }, w = f * 6.283, n = dt > .02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { s.v += (w * w * (to - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; } return s.x; }
  kick(k, v) { if (this.s[k]) this.s[k].v += v; }
  noise(t, i) { const a = this.seed + i * 7.3; return Math.sin(t * 1.0 + a) * .5 + Math.sin(t * 2.17 + a * 1.7) * .3 + Math.sin(t * 4.3 + a * 2.9) * .2; }

  // Two bones from a towards t, bending towards the pole. Writes the middle and end joints.
  reach(a, mid, end, l1, l2, tx, ty, tz, px, py, pz) {
    const L = this.L, ax = L[a * 3], ay = L[a * 3 + 1], az = L[a * 3 + 2]; let dx = tx - ax, dy = ty - ay, dz = tz - az, d = Math.hypot(dx, dy, dz) || 1e-4; const m = (l1 + l2) * .995, k = d > m ? m / d : 1; dx *= k; dy *= k; dz *= k; d = Math.max(.04, d * k);
    const q = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), h = l1 * Math.sqrt(1 - q * q), ux = dx / d, uy = dy / d, uz = dz / d, e = px * ux + py * uy + pz * uz; px -= ux * e; py -= uy * e; pz -= uz * e; const pl = Math.hypot(px, py, pz) || 1;
    L[mid * 3] = ax + ux * l1 * q + px / pl * h; L[mid * 3 + 1] = ay + uy * l1 * q + py / pl * h; L[mid * 3 + 2] = az + uz * l1 * q + pz / pl * h; L[end * 3] = ax + dx; L[end * 3 + 1] = ay + dy; L[end * 3 + 2] = az + dz;
  }

  pose(p, W, dt, near) { // the living body
    const S = TALL * p.size, L = this.L, w = this.way, t = this.age += dt, set = (j, x, y, z) => { L[j * 3] = x; L[j * 3 + 1] = y; L[j * 3 + 2] = z; }, v = (p.on ? 0 : p.v) / S, turn = Math.atan2(Math.sin(p.yaw - this.yaw), Math.cos(p.yaw - this.yaw)) / dt; this.yaw = p.yaw;
    const acc = this.spring('acc', clamp((v - this.v) / dt, -7, 7), 3, 1, dt); this.v = v; const run = smooth(.75, 1.9, v), go = smooth(.1, .4, v), crawl = p.creep ? 1 : 0, still = 1 - go; this.tired = clamp(this.tired + (v > 1.5 ? dt * .12 : -dt * .05), 0, 1);
    const ground_ = p.act === 'sit' && p.state === 'idle' ? p.sit : 0, squat = Math.max(0, p.sit - ground_), kneel = p.temper === 'kneel' && p.kind === 1 ? squat : 0, aim = p.aim, cower = p.hands * squat;
    const T = W.off && W.blast ? W.blast : W.m, dx = T.x - p.x, dz = T.z - p.z, pit = this.spring('pit', p.know === 0 ? clamp(Math.atan2(T.y - p.y - 2.4, Math.hypot(dx, dz)), -.5, 1.1) : 0, 2.5, .8, dt);
    const shiv = p.shiver * .007, q = i => Math.sin(t * (43 + i * 9) + i * 5) * shiv; // trembling
    // Gait. One stride covers this much ground, so the planted foot never slides.
    const stride = (.74 + .74 * run + .1 * Math.max(0, v - 2.2)) * w.stride, duty = mix(.63, .36, run); this.ph = (this.ph + (crawl ? .9 : v / stride) * dt) % 1; const ph = this.ph, c2 = Math.cos(ph * 12.566 + (run > .5 ? .6 : 0)), s1 = Math.sin(ph * 6.283 + .5);
    // Trunk.
    const crouch = this.spring('crouch', .012 + .035 * run + (kneel ? kneel * .4 : squat * .33) + ground_ * .4 + aim * .035 * (1 - squat) + p.shiver * .02 * still + this.up * .16 + crawl * .4, 2.6, .72, dt);
    const lean = this.spring('lean', .03 + w.hunch + .2 * run * go + clamp(acc * .055, -.4, .35) + p.lean * (.55 - .2 * run) + cower * .35 + ground_ * .25 - pit * aim * .3 + aim * .07 + this.up * .5 + crawl * 1.25, 2.4, .55, dt);
    const bank = this.spring('bank', clamp(turn * v * .045, -.4, .4) + still * w.sway * .035 * this.noise(t * .35, 1), 2.2, .6, dt), blade = this.spring('blade', aim * .5 + p.talk * .1 * this.noise(t * .8, 2), 3, .7, dt), look = this.spring('look', clamp(p.head, -1.9, 1.9) + (p.know === null ? .5 * this.noise(t * .45, 3) : 0), 2.8, .62, dt), nod = this.spring('nod', pit * .55 * (1 - cower) - cower * .5 - ground_ * .1 + .06 * this.noise(t * .9, 4), 2.6, .65, dt);
    const twist = go * mix(.1, .3, run) * s1, weight = still * (1 - squat) * .02 * Math.sign(this.noise(t * .16, 5)) , hipX = this.spring('hipX', weight * w.sway, 1.2, .8, dt) + go * mix(.016, .008, run) * Math.sin(ph * 6.283 + 1.2), breath = Math.sin(t * mix(1.5, 6.5, this.tired) + this.seed) * mix(.003, .009, this.tired);
    const py = .53 - crouch + go * mix(.011, .026 * w.bounce, run) * -c2, pz = still * (crouch * .22 + lean * .1) + crawl * .1, hx = Math.sin(bank), cl = Math.cos(lean), sl = Math.sin(lean), l2 = lean * .9 + w.hunch * .7 + cower * .4, l3 = lean * .2 - nod + crawl * -.5;
    set(0, hipX + q(1), py, pz); const cx = L[0] + .23 * hx, cy = py + .23 * cl + breath, cz = pz - .23 * sl; set(1, cx + q(2), cy, cz); const nx = cx + .09 * hx * 1.1, ny = cy + .095 * Math.cos(l2) + breath * .5, nz = cz - .095 * Math.sin(l2); set(2, nx, ny, nz);
    const gy = look * .72 + blade * -.2, hy = -.02 * go * c2; set(3, nx + .15 * (hx * .4 + Math.sin(this.noise(t * .5, 6) * .12)) + q(3), ny + .15 * Math.cos(l3) + hy * .1, nz - .15 * Math.sin(l3) * Math.cos(gy)); this.head = [Math.cos(gy), 0, Math.sin(gy)];
    const ty = -twist * 1.25 + blade + look * .28, tr = go * .05 * s1 + bank * .5, sx = Math.cos(ty), sz = Math.sin(ty), shr = p.hands * .02 + p.arms * .025 + breath, bx = cx + .05 * hx, by = cy + .055 * cl + shr, bz = cz - .055 * sl; set(4, bx - sx * .105, by + tr * .1, bz - sz * .105); set(5, bx + sx * .105, by - tr * .1, bz + sz * .105);
    const py2 = twist * .8, roll = go * .035 * s1; set(10, L[0] - Math.cos(py2) * .052, py - .02 + roll, pz - Math.sin(py2) * .052); set(11, L[0] + Math.cos(py2) * .052, py - .02 - roll, pz + Math.sin(py2) * .052);
    // Feet: a walking cycle on the move, planted and stepping when standing.
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), base = p.room || p.on ? null : p.y;
    for (const f of this.feet) {
      const i = f.s < 0 ? 0 : 1, u = (ph + (i ? .5 : 0)) % 1, step = stride * duty; let gx = f.s * mix(.05, .032, run) * w.wide, gz, lift = 0, fp;
      if (u < duty) { const k = u / duty; gz = mix(-step / 2, step / 2, k); fp = k < .16 ? mix(.32 * (1 - run * .7), 0, k / .16) : k > .62 ? -Math.pow((k - .62) / .38, 1.4) * .95 : 0; lift = Math.max(0, -fp) * .062; }
      else { const k = (u - duty) / (1 - duty), e = k * k * (3 - 2 * k); gz = mix(step / 2, -step / 2, e) - run * .05 * Math.sin(k * 3.14); lift = mix(.045, .2, run) * Math.sin(Math.pow(k, .72) * 3.14159) + .058 * (1 - k); fp = mix(-.95 - .35 * run, .32 * (1 - run * .7), smooth(.15, .95, k)); }
      gz -= .015 + .05 * run; // the body leads the feet a little
      let ox = f.s * .056 * w.wide, oz = (i === w.lead ? -1 : 1) * .02; if (aim > .4) { ox = f.s * .068; oz = i ? .1 : -.1; } if (kneel > .3) { ox = f.s * .06; oz = i ? .2 : -.12; } else if (squat > .3) { ox = f.s * .075; oz = i === w.lead ? -.05 : .05; } if (ground_ > .3) { ox = f.s * .075; oz = -.27 - i * .04; } if (crawl) { ox = f.s * .08; oz = .4 - .09 * Math.sin(ph * 6.283 + i * 3.14); }
      const hxw = p.x + (c * ox - s * oz) * S, hzw = p.z + (s * ox + c * oz) * S; if (!f.set || go > .5 || crawl || p.on) { const lx = mix(ox, gx, go), lz = mix(oz, gz, go); f.x = p.x + (c * lx - s * lz) * S; f.z = p.z + (s * lx + c * lz) * S; f.t = 1; f.set = true; }
      else { const off = Math.hypot(hxw - f.x, hzw - f.z) / S, other = this.feet[1 - i]; if (f.t >= 1 && other.t >= 1 && off > (squat > .3 ? .05 : .085)) { f.t = 0; f.fx = f.x; f.fz = f.z; } if (f.t < 1) { f.t = Math.min(1, f.t + dt * 4.2); const e = smooth(0, 1, f.t); f.x = mix(f.fx, hxw, e); f.z = mix(f.fz, hzw, e); } }
      const wx = (f.x - p.x) / S, wz = (f.z - p.z) / S, sxl = c * wx + s * wz, szl = -s * wx + c * wz, hop = f.t < 1 ? Math.sin(f.t * 3.14) * .05 : 0, X = mix(sxl, gx, go), Z = mix(szl, gz, go), Y = .04 + lift * go + hop * (1 - go) + (kneel > .3 && i ? .03 : 0), dh = near && base !== null ? clamp((ground(p.x + (c * X - s * Z) * S, p.z + (s * X + c * Z) * S) - base) / S, -.12, .16) : 0, a = i ? 15 : 14; let pitch = fp * go - hop * 6 * (1 - go); if (kneel > .3 && i) pitch = -1.1; if (crawl) pitch = -1.3;
      this.reach(i ? 11 : 10, i ? 13 : 12, a, LEG[0], LEG[1], X, Y + dh, Z, f.s * (.16 + squat * .5 + ground_ * .5), ground_ ? .8 : .1, -1); const k = a * 3; set(i ? 17 : 16, L[k] + f.s * .012, L[k + 1] - .02 + Math.sin(pitch) * .085, L[k + 2] - Math.cos(pitch) * .085);
    }
    // Hands: swinging, talking, holding a rifle, covering the head, thrown up in panic.
    const guard = p.kind === 1; p.burst > 0 && aim > .5 && (this.shotT = (this.shotT || 0) - dt) < 0 && (this.shotT = .1, this.kick('rec', 1.6), this.kick('lean', -.35)); const rec = this.spring('rec', 0, 7, .5, dt);
    for (const i of [0, 1]) {
      const k = i ? 1 : -1, a = i ? 5 : 4, X = L[a * 3], Y = L[a * 3 + 1], Z = L[a * 3 + 2], sw = -Math.sin(ph * 6.283 + (i ? 3.1416 : 0) + 1.25) * go * mix(.42, .95, run) * w.swing - go * mix(.1, .38, run), el = mix(.16 + go * .14, 1.75 + .3 * Math.sin(ph * 6.283 + (i ? 3.14 : 0)), run * go) + still * .12;
      let hx2 = X + k * (.02 + .03 * run) - run * k * .05 * (.5 + sw), hy2 = Y - Math.cos(sw) * ARM[0] - Math.cos(sw + el) * ARM[1], hz2 = Z - Math.sin(sw) * ARM[0] - Math.sin(sw + el) * ARM[1], ex = k * .5, ey = -.35, ez = 1; const to = (x, y, z, m, gx, gy2, gz2) => { hx2 = mix(hx2, x, m); hy2 = mix(hy2, y, m); hz2 = mix(hz2, z, m); if (gx !== undefined) { ex = mix(ex, gx, m); ey = mix(ey, gy2, m); ez = mix(ez, gz2, m); } };
      if (ground_ > .05) to(k * .1, .27 + .02 * this.noise(t, 9 + i), -.17, ground_); if (p.talk > .02 && !guard) { const on = smooth(-.25, .3, this.noise(t * .55, 11 + i * 3)) * clamp(p.talk * .85, 0, 1); to(X + k * (.03 + .06 * this.noise(t * 2.3, 14 + i)), cy - .04 + .085 * this.noise(t * 2.9, 17 + i), cz - .2 - .05 * this.noise(t * 2.1, 20 + i), on, k, -.6, .3); }
      if (guard) { const bobx = go * .015 * s1; i ? to(cx + sx * .07 + bobx, cy - .15, cz - .1, 1, 1, -.5, .6) : to(cx - sx * .06 + bobx, cy - .02 + go * .01 * c2, cz - .15, 1, -1, -.8, .1); if (aim > .02) { const bx2 = L[15] - sx * .035, by2 = L[16] + .025, bz2 = L[17] - .03 + rec * .03, dy = Math.sin(pit), dzz = -Math.cos(pit); i ? to(bx2, by2 + dy * .1 - .03, bz2 + dzz * .1, aim, .9, -.7, .2) : to(bx2 - .01, by2 + dy * .27 - .015, bz2 + dzz * .27, aim, -.5, -1, .1); } }
      if (p.arms > .03 && !guard) { const m = clamp(p.arms, 0, 1); to(X + k * (.07 + .07 * Math.sin(t * 9.5 + i * 2 + this.seed)), Y + .23 + .06 * Math.sin(t * 12 + i * 2.4 + this.seed), Z - .07 + .09 * Math.sin(t * 8 + i * 3 + this.seed), m, k, .2, .3); }
      if (p.hands > .03) to(nx + k * .062, ny + .125, nz + .035, clamp(p.hands * 1.1, 0, 1), k * .8, .1, -1); if (crawl) to(k * .11, .03 + .05 * Math.max(0, Math.sin(ph * 6.283 + i * 3.14)), cz - .19 - .1 * Math.sin(ph * 6.283 + i * 3.14 + 1.5), 1, k, .4, .4);
      const f = guard ? 7 : run > .5 ? 8 : 4.2, hh = i ? 'R' : 'L', jx = this.spring('x' + hh, hx2 - cx, f, .62, dt) + cx, jy = this.spring('y' + hh, hy2 - cy, f, .62, dt) + cy, jz = this.spring('z' + hh, hz2 - cz, f, .62, dt) + cz; this.reach(a, i ? 7 : 6, i ? 9 : 8, ARM[0], ARM[1], jx + q(4 + i), jy + q(6 + i), jz, ex, ey, ez);
    }
    this.act(p, dt);
    this.gun = [L[24] - L[27] + (1 - aim) * .02, L[25] - L[28] + .012, L[26] - L[29]];
    // Out of body space.
    const O = this.J; for (let j = 0; j < NJ; j++) { const x = L[j * 3] * S, z = L[j * 3 + 2] * S; O[j * 3] = p.x + c * x - s * z; O[j * 3 + 1] = p.y + L[j * 3 + 1] * S; O[j * 3 + 2] = p.z + s * x + c * z; } const r3 = a => [c * a[0] - s * a[2], a[1], s * a[0] + c * a[2]]; this.head = r3(this.head); this.gun = r3(this.gun);
    if (this.bat) this.bat = r3(this.bat);
    if (this.up > 0) { this.up = Math.max(0, this.up - dt / .95); const k = smooth(0, 1, 1 - this.up), F = this.from; for (let j = 0; j < NJ * 3; j += 3) { O[j] = mix(F[j] + p.x - F[NJ * 3], O[j], k); O[j + 1] = mix(F[j + 1], O[j + 1], k); O[j + 2] = mix(F[j + 2] + p.z - F[NJ * 3 + 1], O[j + 2], k); } for (let n = 0; n < 3; n++) this.hold(S); p.v *= Math.exp(-dt * 5 * this.up); }
  }
  // Lays a move over the pose just worked out. p.move: { name, t, flip, high, amp }. It fades in and out, so nothing ever snaps.
  act(p, dt) {
    const m = p.move; this.bat = null; this.mw = clamp((this.mw || 0) + (m ? dt / .11 : -dt / .24), 0, 1); if (m) { if (this.mn !== m.name && this.mw > .3 && this.mv) { this.mo = this.mv.slice(); this.mx = 1; } this.mn = m.name; sampleMove(MOVES[m.name], m.t, this.mv ||= new Float32Array(21)); this.mf = m.flip ? -1 : 1; this.high = m.high || 0; this.amp = m.amp ?? 1; } if (this.mw <= 0 || !this.mv) return;
    if (this.mx > 0) { this.mx = Math.max(0, this.mx - dt / .16); const e = smooth(0, 1, this.mx); if (m) for (let j = 1; j < 21; j++) this.mv[j] += (this.mo[j] - this.mv[j]) * e; }
    const v = this.mv, L = this.L, was = this.lw ||= new Float32Array(NJ * 3), f = this.mf, k = this.mw * this.mw * (3 - 2 * this.mw), A = this.amp, held = MOVES[this.mn].hold, S1 = f > 0 ? 1 : 0; was.set(L); const set = (j, x, y, z) => { L[j * 3] = x; L[j * 3 + 1] = y; L[j * 3 + 2] = z; };
    const px = v[1] * f * A, py = .53 - v[2] * A, pz = v[3] * A, py2 = v[4] * f * A, lean = v[5] * A, tilt = v[6] * f * A, cy = v[7] * f * A, cl = Math.cos(lean), sl = Math.sin(lean), br = Math.sin(this.age * 3.1 + this.seed) * .004;
    set(0, px, py, pz); const cx = px + .23 * Math.sin(tilt), c_y = py + .23 * cl * Math.cos(tilt) + br, cz = pz - .23 * sl; set(1, cx, c_y, cz); const nx = cx + .095 * Math.sin(tilt * .8), ny = c_y + .094 * Math.cos(lean * .8), nz = cz - .095 * Math.sin(lean * .8); set(2, nx, ny, nz);
    const hy = cy * .35 - v[8] * f * -.65, nod = lean * .3 - v[9] + this.high * .25; set(3, nx + .15 * Math.sin(tilt * .4), ny + .15 * Math.cos(nod), nz - .15 * Math.sin(nod)); const gy = clamp(cy + v[8] * f, -1.6, 1.6); if (k > .5) this.head = [Math.cos(gy), 0, Math.sin(gy)];
    const sx = Math.cos(cy), sz = Math.sin(cy), bx = cx + .05 * Math.sin(tilt), by = c_y + .055 * cl, bz = cz - .055 * sl, drop = Math.sin(tilt) * .105; set(4, bx - sx * .105, by + drop, bz - sz * .105); set(5, bx + sx * .105, by - drop, bz + sz * .105);
    const hc = Math.cos(py2) * .052, hs = Math.sin(py2) * .052; set(10, px - hc, py - .02, pz - hs); set(11, px + hc, py - .02, pz + hs);
    for (const s of [0, 1]) { const o = (S1 ? s : 1 - s) ? 13 : 10, a = s ? 15 : 14, X = v[o] * f * (o ? 1 : 1), Z = v[o + 1], lift = Math.max(0, v[o + 2]), turn = py2 * .75; this.reach(s ? 11 : 10, s ? 13 : 12, a, LEG[0], LEG[1], X, .04 + lift, Z, Math.sin(turn) + (s ? .18 : -.18), .1, -Math.cos(turn)); const q = a * 3, pit = -lift * 9; set(s ? 17 : 16, L[q] + Math.sin(turn + (s ? .15 : -.15)) * .085, L[q + 1] - .02 + Math.sin(pit) * .085, L[q + 2] - Math.cos(turn) * Math.cos(pit) * .085); }
    if (held) { // both hands on one thing: it leads, they follow
      const a = v[19] * f, e = v[20] + this.high * smooth(1.6, .2, Math.abs(v[19])) * .7, d = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], gx = v[16] * f, gy2 = v[17] + this.high * smooth(1.6, .2, Math.abs(v[19])) * .12, gz = v[18]; this.bat = d; const hi = S1 ? 5 : 4, lo = S1 ? 4 : 5;
      for (const [sh, off] of [[hi, .035], [lo, -.045]]) { const s = sh === 5 ? 1 : -1; this.reach(sh, sh + 2, sh + 4, ARM[0], ARM[1], gx + d[0] * off, gy2 + d[1] * off, gz + d[2] * off, s * .55 + sx * s * .4, -.75, .35 + sz * s * .4); }
    } else if (p.kind === 1) { // he keeps hold of the rifle whatever the rest of him does
      const dy = v[17] - .5, turn = cy; for (const s of [0, 1]) { const h = s ? 27 : 24, rx = was[h] - was[3], ry = was[h + 1] - was[4], rz = was[h + 2] - was[5], c = Math.cos(turn), q = Math.sin(turn); this.reach(s ? 5 : 4, s ? 7 : 6, s ? 9 : 8, ARM[0], ARM[1], cx + rx * c - rz * q, c_y + ry + dy * .25, cz + rx * q + rz * c - .02, s ? 1 : -1, -.6, .4); }
    } else for (const s of [0, 1]) { const w = s ? 1 : -1, sh = s ? 5 : 4, off = s ? .012 * Math.sin(this.age * 9) : .03; this.reach(sh, sh + 2, sh + 4, ARM[0], ARM[1], cx + w * v[16] + sx * 0, v[17] - v[2] + off, v[18] + pz + cz * .3, w * .9, -.55, .35); }
    if (k < 1) { for (let j = 0; j < NJ * 3; j++) L[j] = was[j] + (L[j] - was[j]) * k; }
  }
  hold(S) { const O = this.J, C = this.cut; for (const [a, b, l, k] of STICKS) { if (C && C[a] !== C[b]) continue; const i = a * 3, j = b * 3, dx = O[j] - O[i], dy = O[j + 1] - O[i + 1], dz = O[j + 2] - O[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, e = (d - l * S) / d * .5 * k; O[i] += dx * e; O[i + 1] += dy * e; O[i + 2] += dz * e; O[j] -= dx * e; O[j + 1] -= dy * e; O[j + 2] -= dz * e; } for (const [a, b, l] of APART) { if (C && C[a] !== C[b]) continue; const i = a * 3, j = b * 3, dx = O[j] - O[i], dy = O[j + 1] - O[i + 1], dz = O[j + 2] - O[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (d < l * S) { const e = (d - l * S) / d * .4; O[i] += dx * e; O[i + 1] += dy * e; O[i + 2] += dz * e; O[j] -= dx * e; O[j + 1] -= dy * e; O[j + 2] -= dz * e; } } }

  sever(p, W) { // p.torn: 0 to 1, how close the blast was. Returns how many pieces came away.
    const q = Math.random, k = p.torn, C = this.cut = new Uint8Array(NJ), O = this.J, P = this.P, h = 1 / 60, B = p.from || [p.x, p.y, p.z]; let n = 0; const some = PIECES.map((_, i) => i).sort(() => q() - .5), want = k > .72 ? 6 : k > .45 ? 3 + Math.round(q() * 2) : k > .2 ? 1 + Math.round(q() * 1.4) : 0;
    const order = k > .72 ? [5, 0, 1, 2, 3, 4] : some.filter(i => i < 5); for (const i of order) { if (n >= want) break; n++; for (const j of PIECES[i]) C[j] = i + 1; } if (!n) { this.cut = null; return 0; }
    for (let g = 0; g <= 6; g++) { const js = []; for (let j = 0; j < NJ; j++) if (C[j] === g) js.push(j * 3); if (!js.length) continue; let x = 0, y = 0, z = 0; for (const i of js) { x += O[i]; y += O[i + 1]; z += O[i + 2]; } x /= js.length; y /= js.length; z /= js.length;
      let dx = x - B[0], dy = Math.max(.2, y - B[1] + .8), dz = z - B[2]; const l = Math.hypot(dx, dy, dz) || 1, s = (g ? 9 + 17 * k : 5 + 9 * k) * (.65 + q() * .7), vx = dx / l * s + (q() - .5) * 9, vy = Math.max(4, dy / l * s * .7) + 3 + q() * (4 + 7 * k), vz = dz / l * s + (q() - .5) * 9, wx = (q() - .5) * 26, wy = (q() - .5) * 26, wz = (q() - .5) * 26;
      for (const i of js) { const rx = O[i] - x, ry = O[i + 1] - y, rz = O[i + 2] - z; P[i] = O[i] - (vx + wy * rz - wz * ry) * h; P[i + 1] = O[i + 1] - (vy + wz * rx - wx * rz) * h; P[i + 2] = O[i + 2] - (vz + wx * ry - wy * rx) * h; } // each piece leaves as one, turning
      if (g) for (let e = 0; e < 7; e++) W.puff(x, y, z, vx * (.4 + q() * .6) + (q() - .5) * 5, vy * q(), vz * (.4 + q() * .6) + (q() - .5) * 5, .25 + q() * .7, 1.7, .7, 2); }
    this.trail = 1.1; return n;
  }
  drop(p, W) { // let go of the body, keeping the speed it had and adding the push
    const O = this.J, P = this.P, q = Math.random, push = Math.hypot(p.vx, p.vz), up = p.state === 'still' ? Math.max(2, p.vy || 0) : push > 2 ? 1.5 + push * .28 : .6, h = 1 / 60, lx = p.vx / (push || 1), lz = p.vz / (push || 1); for (let j = 0; j < NJ; j++) { const high = clamp((O[j * 3 + 1] - p.y) / 2.8, 0, 1), k = .55 + high * .75 + (q() - .5) * .35; P[j * 3] = O[j * 3] - (p.vx * k + lx * high * 1.5) * h; P[j * 3 + 1] = O[j * 3 + 1] - up * (.8 + q() * .5) * h; P[j * 3 + 2] = O[j * 3 + 2] - (p.vz * k + lz * high * 1.5) * h; } this.rag = 1e-3; this.calm = 0; this.asleep = false; this.up = 0; this.left = 0; this.room = p.room; this.held = p.on ? null : p.y; if (p.torn > .2) this.sever(p, W);
  }
  fall(p, W, dt) { // ragdoll: joints as weights, bones as sticks
    const S = TALL * p.size, O = this.J, P = this.P, h = 1 / 60, alive = p.state !== 'still'; this.rag += dt; if (this.asleep) return; this.left += dt; let n = 0; const many = W.loose > 12, turns = many ? 4 : 7;
    if (this.trail > 0) { this.trail -= dt; if (this.cut && Math.random() < dt * (many ? 16 : 40)) { const j = [3, 8, 9, 14, 15][(Math.random() * 5) | 0], i = j * 3; if (this.cut[j]) W.puff(O[i], O[i + 1], O[i + 2], (Math.random() - .5) * 2, Math.random() * 2, (Math.random() - .5) * 2, .3 + Math.random() * .5, 1.5, .65, 2); } }
    while (this.left >= h && n++ < 4) { this.left -= h; let move = 0;
      for (let j = 0; j < NJ; j++) { const i = j * 3; let vx = (O[i] - P[i]) * .994, vy = (O[i + 1] - P[i + 1]) * .996, vz = (O[i + 2] - P[i + 2]) * .994; const m = Math.hypot(vx, vy, vz); if (m > .75) { const k = .75 / m; vx *= k; vy *= k; vz *= k; } move += m; P[i] = O[i]; P[i + 1] = O[i + 1]; P[i + 2] = O[i + 2]; if (alive && this.rag > .5 && j > 5) { const k = .004; vx += (Math.random() - .5) * k; vz += (Math.random() - .5) * k; vy += Math.random() * k * .6; } O[i] += vx; O[i + 1] += vy - 19 * h * h; O[i + 2] += vz; }
      for (let k = 0; k < turns; k++) { this.hold(S); if (many ? k === turns - 1 : k % 2 === 0) for (let j = 0; j < NJ; j++) { const i = j * 3, r = (j === 3 ? .02 : j < 3 ? .075 : .03) * S, R = this.room, inR = R && O[i] > R[0] - 1 && O[i] < R[1] + 1 && O[i + 2] > R[2] - 1 && O[i + 2] < R[3] + 1, g = (inR && O[i + 1] > R[4] - 2 ? R[4] : W.dug(O[i], O[i + 2])) + r; if (O[i + 1] < g) { O[i + 1] = g; const f = .55; P[i] += (O[i] - P[i]) * f; P[i + 2] += (O[i + 2] - P[i + 2]) * f; P[i + 1] = Math.min(P[i + 1], g) + (g - Math.min(P[i + 1], g)) * .8; } } }
      if (W.solids.length && !this.room) for (const j of [0, 1, 3, 12, 13]) { const i = j * 3, q = W.within(O[i], O[i + 1], O[i + 2]); if (q) for (let a = 0; a < 3; a++) O[i + a] += q[a] * q[3]; }
      this.calm = move / NJ < .009 ? this.calm + h : 0; if (this.calm > .5 && !alive) this.asleep = true; }
    p.x = O[0]; p.z = O[2]; if (this.room && (p.x < this.room[0] || p.x > this.room[1] || p.z < this.room[2] || p.z > this.room[3]) && !alive) p.room = this.room = null;
    const hx = O[15] - O[12], hz = O[17] - O[14], l = Math.hypot(hx, hz) || 1; this.head = [hx / l, 0, hz / l]; this.gun = [O[24] - O[27], O[25] - O[28], O[26] - O[29]];
  }
  update(p, W, dt, near) {
    const loose = p.state === 'still' || ((p.state === 'trip' || p.state === 'down') && !(p.creep && this.rag > .8)) || (p.state === 'gone' && this.rag > 0);
    if (loose) { if (!this.rag) { if (!this.age) this.pose(p, W, .016, false); this.drop(p, W); } else if (p.torn > .2 && !this.cut && !p.tore) { p.tore = true; this.asleep = false; this.calm = 0; this.sever(p, W); } this.fall(p, W, dt); if (p.state !== 'still' && p.state !== 'gone' && !p.room) p.y = ground(p.x, p.z); }
    else { if (this.rag) { this.rag = 0; this.up = 1; this.from = new Float32Array(NJ * 3 + 2); this.from.set(this.J); this.from[NJ * 3] = p.x; this.from[NJ * 3 + 1] = p.z; const O = this.J; if (p.crawl || p.creep) p.yaw = this.yaw = yawOf(O[6] - O[0], O[8] - O[2]); this.s = {}; for (const f of this.feet) f.set = false; } this.pose(p, W, dt, near); }
    this.ox = p.x; this.oy = p.y; this.oz = p.z; this.skin(TALL * p.size, this.rag > 0);
  }
  skin(S) { // bone matrices: rest pose to where the bone is now
    const O = this.J, M = this.mat, B = skinTmp, C = this.cut, hs = [O[33] - O[30], O[34] - O[31], O[35] - O[32]], ss = [O[15] - O[12], O[16] - O[13], O[17] - O[14]]; if (C) { const F = this.side ||= [[...hs], [...ss]]; if (C[10] !== C[11]) for (let i = 0; i < 3; i++) hs[i] = F[0][i]; if (C[4] !== C[5]) for (let i = 0; i < 3; i++) ss[i] = F[1][i]; } // a lost limb no longer says which way the body faces
    for (let b = 0; b < NB; b++) {
      const gun = b === 13, a = gun ? 27 : BONES[b][0] * 3, e = gun ? 0 : BONES[b][1] * 3, dx = gun ? this.gun[0] : O[e] - O[a], dy = gun ? this.gun[1] : O[e + 1] - O[a + 1], dz = gun ? this.gun[2] : O[e + 2] - O[a + 2], side = b === 2 ? this.head : b === 0 || (b > 6 && b < 13) ? hs : ss; basis(B, 0, dx, dy, dz, side[0], side[1], side[2]);
      const Q = BIND, k = b * 9, o = b * 12, at = BIND_AT[b]; for (let i = 0; i < 3; i++) { const m0 = (B[i] * Q[k] + B[3 + i] * Q[k + 3] + B[6 + i] * Q[k + 6]) * S, m1 = (B[i] * Q[k + 1] + B[3 + i] * Q[k + 4] + B[6 + i] * Q[k + 7]) * S, m2 = (B[i] * Q[k + 2] + B[3 + i] * Q[k + 5] + B[6 + i] * Q[k + 8]) * S; M[o + i * 4] = m0; M[o + i * 4 + 1] = m1; M[o + i * 4 + 2] = m2; M[o + i * 4 + 3] = O[a + i] - m0 * at[0] - m1 * at[1] - m2 * at[2]; }
    }
  }
}
const skinTmp = new Float32Array(9);

// Moves every body once per picture. Far people are updated less often.
function animate(W, dt, eye) {
  W.loose = 0; for (const p of W.people) if (p.rig && p.rig.rag > 0 && !p.rig.asleep) W.loose++;
  W.frame = (W.frame || 0) + 1; for (const p of W.people) {
    if (p.kind === 3 || p.state === 'ride' || (p.state === 'gone' && p.fade > .1)) continue; const g = p.rig ||= new Rig(p), d = eye ? Math.hypot(p.x - eye[0], p.y - eye[1], p.z - eye[2]) : 0, every = (d < 90 ? 1 : d < 220 ? 2 : d < 500 ? 4 : 8) * (W.rich < .6 && d > 40 ? 2 : 1); g.dt += dt; if (g.age && (W.frame + p.id) % every) continue; if (g.dt > 0) g.update(p, W, Math.min(g.dt, .07), d < 120); g.dt = 0;
  }
}

// ---- the body itself: every dot knows which one or two bones carry it. Code: 0 everyone, 1 guards, 2 coats, 3 long robes.
function bodyShape(rnd) {
  const flatZ = (m, k, dz = 0) => { m.v.forEach(v => { v[2] = v[2] * k + dz; }); return m; }, at = (y, a, b, lo, hi) => [a, b, smooth(lo, hi, y), 0], parts = [];
  const add = (m, w, skin) => parts.push([m, w, skin]);
  add(flatZ(turned(.46, .865, [.02, .078, .083, .079, .074, .079, .09, .1, .103, .09, .045, .03]), .68), 1.7, p => at(p[1], 0, 1, .56, .72));
  add(turned(.84, .905, [.034, .031, .031, .034]), .25, p => at(p[1], 1, 2, .845, .885));
  add(flatZ(turned(.878, 1.012, [.012, .036, .046, .052, .054, .05, .034, .004]), 1.13, -.008), 1, () => [2, 2, 0, 0]);
  for (const s of [-1, 1]) { const i = s < 0 ? 0 : 1, arm = shape(), leg = shape();
    lathe(arm, [s * .102, .845, 0], [s * .122, .5, 0], 12, 8, k => [k, k === 0 || k === 1 ? .006 : k < .15 ? .038 : mix(.036, .021, k) + .005 * Math.exp(-(((k - .66) / .1) ** 2))], () => 1); add(fixWinding(arm, axisPoint([s * .102, .845, 0], [s * .122, .5, 0])), .85, p => at(-p[1], 3 + i, 5 + i, -.675, -.625));
    add(flatZ(rod([s * .122, .505, 0], [s * .124, .435, -.004], .017, .013, 4, 6), 1.25), .2, () => [5 + i, 5 + i, 0, 0]);
    lathe(leg, [s * .05, .55, 0], [s * .055, .045, 0], 14, 9, k => [k, k === 0 || k === 1 ? .006 : mix(.062, .025, Math.pow(k, .85)) + .009 * Math.exp(-(((k - .68) / .1) ** 2))], () => 1); add(fixWinding(leg, axisPoint([s * .05, .55, 0], [s * .055, .045, 0])), 1.25, p => at(-p[1], 7 + i, 9 + i, -.31, -.24));
    add(rod([s * .055, .026, .03], [s * .058, .018, -.095], .025, .019, 5, 7), .3, () => [11 + i, 11 + i, 0, 0]); }
  // guards: helmet, vest, rifle
  const helm = turned(.93, 1.022, [.064, .064, .061, .054, .036, .01]); add(flatZ(helm, 1.12, -.004), .5, () => [2, 2, 0, 1]); add(flatZ(turned(.58, .83, [.03, .092, .1, .112, .114, .1, .04]), .78), .8, p => { const q = at(p[1], 0, 1, .56, .72); q[3] = 1; return q; });
  const gun = shape(); box(gun, 0, .6, 0, .009, .17, .014); box(gun, 0, .43, .012, .009, .06, .02); box(gun, 0, .58, .04, .007, .02, .032); box(gun, 0, .84, 0, .005, .075, .005); add(gun, .55, () => [13, 13, 0, 1]);
  // civilians: a coat that follows the thighs, a robe that follows the shins
  const coat = shape(); lathe(coat, [0, .66, 0], [0, .33, 0], 8, 12, k => [k, .078 + .042 * k], () => 1); flatZ(coat, .78); add(fixWinding(coat, axisPoint([0, 1, 0], [0, 0, 0])), 1.1, p => [0, p[0] < 0 ? 7 : 8, smooth(.56, .36, p[1]) * smooth(0, .05, Math.abs(p[0])) * .85 + smooth(.56, .36, p[1]) * .08, 2]);
  const robe = shape(); lathe(robe, [0, .42, 0], [0, .1, 0], 8, 12, k => [k, .1 + .035 * k], () => 1); flatZ(robe, .82); add(fixWinding(robe, axisPoint([0, 1, 0], [0, 0, 0])), 1.1, p => { const i = p[0] < 0 ? 0 : 1; return [7 + i, 9 + i, smooth(.34, .2, p[1]) * .8, 3]; });
  const dots = [], solid = [], all = [], sum = parts.reduce((a, p) => a + p[1], 0); for (const [m, w, skin] of parts) { const k = Math.round(3400 * w / sum), d = scatter(m, k, rnd, true); for (let i = 0; i < k; i++) { const v = [...d.subarray(i * 7, i * 7 + 7)]; all.push([...v, ...skin(v)]); } const f = flat(m); for (let i = 0; i < f.length; i += 3) { const v = [f[i], f[i + 1], f[i + 2]]; solid.push(...v, ...skin(v)); } }
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } all.forEach(a => dots.push(...a)); return [new Float32Array(dots), new Float32Array(solid)];
}
// The same body with far fewer corners: nobody sees it, it only casts shadows and hides what stands behind.
function bodyPlain() {
  const o = [], put = (m, a, b, k, code) => { const f = flat(m); for (let i = 0; i < f.length; i += 3) o.push(f[i], f[i + 1], f[i + 2], a, b, k, code); }, P = j => REST[j], w = [.088, .095, .04, .034, .034, .025, .025, .052, .052, .034, .034, .026, .026];
  BONES.forEach(([a, b], i) => { const p = [...P(a)], q = [...P(b)]; if (i === 0) p[1] -= .06; if (i === 1) p[1] -= .02; if (i === 11 || i === 12) p[2] += .04; put(rod(p, q, i === 2 ? .05 : w[i], i === 2 ? .05 : w[i] * .85, 3, 5), i, i, 0, 0); });
  put(rod([0, .84, 0], [0, .58, 0], .12, .1, 3, 6), 0, 1, 0, 1); put(rod([0, .84, .01], [0, .5, 0], .013, .013, 2, 3), 13, 13, 0, 1);
  for (const [i, x] of [[7, -.045], [8, .045]]) { put(rod([x, .62, 0], [x, .34, 0], .07, .08, 3, 5), 0, i, .5, 2); put(rod([x, .42, 0], [x, .12, 0], .075, .09, 3, 5), i, i + 2, .5, 3); }
  return new Float32Array(o);
}
// Instance: I = row in the bone table, fade, 1 guard or 2 target, clothes. J.x = a number that stays with the person.
const SKIN = `
layout(location=3) in vec4 q; layout(location=4) in vec4 I; layout(location=5) in vec4 J; uniform highp sampler2D uBones;
mat4x3 bone(float b){ int x=int(b+.5)*3, y=int(I.x+.5); return transpose(mat3x4(texelFetch(uBones,ivec2(x,y),0),texelFetch(uBones,ivec2(x+1,y),0),texelFetch(uBones,ivec2(x+2,y),0))); }
bool worn(){ return q.w<.5||(q.w<1.5&&I.z==1.)||(q.w>1.5&&q.w<2.5&&I.z!=1.&&I.w>.5)||(q.w>2.5&&I.z!=1.&&I.w>1.5); }
void skin(inout vec3 p, inout vec3 n){ mat4x3 A=bone(q.x); if(q.z>.001) A=A*(1.-q.z)+bone(q.y)*q.z; p=A*vec4(p,1.); n=mat3(A)*n; }`;
