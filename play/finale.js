// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// The finale. A rocket is let go by a satellite, falls through the edge of the air, the clouds, the jets and the guns,
// and goes down a hole in the ground. What happens when it reaches the bottom is seen from outside.
// First the rules of the fall (Sky), then the pictures (Doom). Everything is dots; most of them are moved by the graphics chip alone.
const PLANET = 14000, DECK = 1050, MOUTH = 4.4, SKY_DENTS = 12; // radius of the small round world, height of the clouds, radius of the hole, hits a rocket can take

class Sky {
  constructor(n, spec) {
    Object.assign(this, { wind: 0, sway: 0, assist: 0, bend: 0 }, spec || levelSpec(n)); this.n = n; this.r = 30; this.lat = 27; this.obs = []; this.nodes = []; this.scars = []; this.ev = [];
    const N = this.N = Math.ceil((this.len + 160) / 4), P = this.P = new Float32Array(N * 3), k0 = 25, end = k0 + this.len / 4; let y = 0, z = 0; // the line of the fall, worked out backwards from the hole
    for (let i = Math.round(end); i >= 0; i--) { P[i * 3 + 1] = y; P[i * 3 + 2] = z; const a = this.dive((i - k0) * 4); y += Math.sin(a) * 4; z += Math.cos(a) * 4; } y = 0; z = 0; for (let i = Math.round(end); i < N; i++) { P[i * 3 + 1] = y; P[i * 3 + 2] = z; const a = this.dive(this.len); y -= Math.sin(a) * 4; z -= Math.cos(a) * 4; }
    this.top = P[k0 * 3 + 1]; const r = rngFrom(4242); this.junk = []; for (let i = 0; i < 46; i++) { const s = 160 + i * 10.4, a = r() * 6.283, w = i % 3 ? 5 + 22 * r() : 7 * r(); this.junk.push({ s, x: Math.cos(a) * w, y: Math.sin(a) * w, r: .8 + 1.9 * r() * r(), a: r() * 6, w: (r() - .5) * 2.4, k: i % 4 }); }
    this.boosts = [[330, -5, 3], [760, 6, -3], [1180, -9, 5], [1720, 9, 4], [2250, -7, -4], [2720, 6, 6]].map(([s, x, y]) => ({ s, x, y, got: false }));
    // What waits on the way down, and where. Each line: how far along, what, and how many.
    this.plan = [[860, 'say', 'Air. It burns for a moment.'], [1010, 'cross', 3], [1190, 'head', 2], [1330, 'aam', 1], [1450, 'cross', 4], [1600, 'head', 3], [1730, 'aam', 2], [1880, 'cross', 3], [2010, 'aam', 1], [2090, 'say', 'The guns on the ground have seen you.'], [2130, 'flak', 5], [2250, 'sam', 1], [2360, 'flak', 6], [2430, 'laser', 1], [2520, 'sam', 2], [2650, 'flak', 7], [2730, 'laser', -1], [2800, 'sam', 1], [2880, 'flak', 6], [2960, 'say', 'There is the hole. Line it up.'], [3010, 'sam', 1]];
    this.clear(0);
  }
  clear(s) { this.jets = []; this.hunters = []; this.tracers = []; this.flak = []; this.beams = []; this.next = this.plan.findIndex(p => p[0] >= s); if (this.next < 0) this.next = this.plan.length; this.queue = []; }
  dive(s) { const K = [[0, 50], [520, 49], [900, 45], [1180, 34], [2050, 34], [2600, 41], [3050, 50], [9e9, 50]]; for (let i = 1; i < K.length; i++) if (s < K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i]; return (p + (q - p) * smooth(a, b, Math.max(a, s))) * Math.PI / 180; } return .87; }
  // Where (x across, y up from the line, s along it) is in the world.
  at(x, y, s) { const u = Math.max(0, Math.min(this.N - 2, s / 4 + 25)), i = Math.floor(u), k = u - i, P = this.P, a = this.dive(s); return [x, P[i * 3 + 1] + (P[i * 3 + 4] - P[i * 3 + 1]) * k + Math.cos(a) * y, P[i * 3 + 2] + (P[i * 3 + 5] - P[i * 3 + 2]) * k - Math.sin(a) * y]; }
  axes(s) { const a = this.dive(s); return [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, -Math.sin(a), -Math.cos(a)]]; }
  mid() { return [0, 0]; } slope() { return [0, 0]; } windAt() { return [0, 0]; } wall() { return this.edge(this.s_ || 0); } target() { return [0, 0]; }
  edge(s) { return 5 + 25 * smooth(this.len - 30, this.len - 520, s); }
  height(s) { const k = this.at(0, 0, s)[1] / this.top; return 400000 * Math.pow(Math.max(0, k), 2.2) + Math.max(0, k) * 900; } // what the instrument reads
  part(s) { return s < 480 ? 'space' : s < 960 ? 'burn' : s < 2080 ? 'cloud' : 'guns'; }
  marks() { return [0, 940, 2060]; }
  sting(f, n, x, y) { if (f.safe > 0 || f.end) return; f.dents = (f.dents || 0) + n; f.jolt = Math.max(f.jolt || 0, .5 + .3 * n); if (x !== undefined) { const l = Math.hypot(f.x - x, f.y - y) || 1; f.vx += (f.x - x) / l * 3 * n; f.vy += (f.y - y) / l * 3 * n; } if (f.dents >= SKY_DENTS) f.end = 'gunned'; else if (f.dents > 6 && !f.warned_) { f.warned_ = true; f.said = 'You cannot take much more of this.'; } }
  fly(f, input, dt) {
    const q = Math.random, burning = input.flare && f.fuel > 0 && !f.dry; f.fuel = burning ? Math.max(0, f.fuel - dt / 1.9) : Math.min(1, f.fuel + dt / 6); if (f.fuel === 0) f.dry = true; else if (f.fuel > .2 || !input.flare) f.dry = false; f.flare += ((burning ? 1 : 0) - f.flare) * Math.min(1, dt * 7);
    if (input.boost) { input.boost = false; if (f.boost > 0 && f.burn < .2) { f.boost--; f.burn = BOOST; f.fired = true; } } f.burn = Math.max(0, f.burn - dt); f.b += ((f.burn > 0 ? 1 : 0) - f.b) * Math.min(1, dt * 8);
    const fast = this.speed * (1 + .12 * smooth(2100, 3300, f.s)); f.v += (fast * (1 + .5 * f.b) - f.v) * Math.min(1, dt * (2 + 3 * f.b)); const m = Math.hypot(input.x, input.y), k = m > 1 ? 1 / m : 1, e = Math.min(1, dt * 6); f.vx += (input.x * k * this.lat - f.vx) * e; f.vy += (input.y * k * this.lat - f.vy) * e;
    f.x += f.vx * dt; f.y += f.vy * dt; f.s += f.v * dt; f.t += dt; f.safe = Math.max(0, (f.safe || 0) - dt); f.dents = Math.max(0, (f.dents || 0) - dt * .35); this.s_ = f.s;
    { const lim = this.edge(f.s), d = Math.hypot(f.x, f.y); if (d > lim) { const p = Math.min(1, dt * 7) * (d - lim) / d; f.x -= f.x * p; f.y -= f.y * p; } const near = smooth(this.len - 480, this.len - 60, f.s) * 1.15; f.x -= f.x * near * dt; f.y -= f.y * near * dt; } // the last stretch leans towards the hole
    for (const o of this.boosts) if (!o.got && Math.abs(o.s - f.s) < 1.4 && Math.hypot(o.x - f.x, o.y - f.y) < 3) { o.got = true; o.t = 0; f.boost = Math.min(3, f.boost + 1); f.picked = true; }
    while (this.next < this.plan.length && this.plan[this.next][0] < f.s) { const [, w, n] = this.plan[this.next++]; if (w === 'say') f.said = n; else if (w === 'laser') this.beams.push({ t: 0, side: n, x: f.x + n * 34, y: f.y - 14, g: [n * 170, 0, this.at(0, 0, f.s + 420)[2]] }), this.ev.push(['charge', 1]); else for (let i = 0; i < Math.abs(n); i++) this.queue.push([f.t + i * (w === 'flak' ? .34 : w === 'sam' || w === 'aam' ? .9 : w === 'head' ? .5 : .28), w, i]); }
    this.queue = this.queue.filter(o => { if (o[0] > f.t) return true; this.send(f, o[1], o[2]); return false; });
    for (const o of this.junk) { o.a += o.w * dt; if (Math.abs(o.s - f.s) < o.r + .8 && !(f.safe > 0)) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < o.r + .35 && Math.abs(o.s - f.s) < o.r) f.end = 'junk'; } if (!o.by && o.s < f.s) { o.by = true; if (Math.hypot(o.x - f.x, o.y - f.y) < o.r + 3.2) f.whisk = true; } }
    for (const j of this.jets) {
      j.t += dt; if (j.down) { j.vy -= 22 * dt; j.a += j.spin * dt; } j.x += j.vx * dt; j.y += j.vy * dt; j.s += j.vs * dt; const d = j.s - f.s; if (d < 6 && !j.by) { j.by = true; this.ev.push(['whisk', 1], ['roar', 1]); f.jolt = Math.max(f.jolt || 0, 1.2 * Math.max(0, 1 - Math.hypot(j.x - f.x, j.y - f.y) / 40)); }
      if (!j.down && d > 40 && d < 330 && (j.wait -= dt) < 0) { j.n++; j.wait = j.n % 7 ? .075 : .55 + q() * .4; const V = 210, T = d / (V + f.v * .9 - j.vs * 0), er = () => (q() + q() - 1) * (2.4 + d * .018), p = [j.x + (j.n % 2 ? 1.2 : -1.2), j.y, j.s - 6], to = [f.x + f.vx * T * .8 + er(), f.y + f.vy * T * .8 + er()]; this.tracers.push({ p, v: [(to[0] - p[0]) / T, (to[1] - p[1]) / T, -V], t: 0 }); j.flash = .05; this.ev.push(['shot', .8]); } j.flash = Math.max(0, (j.flash || 0) - dt);
      if (!f.end && !(f.safe > 0) && Math.abs(d) < 5 && Math.abs(f.x - j.x) < 5.2 && Math.abs(f.y - j.y) < 1.5) { const wide = Math.abs(f.x - j.x); if (wide < 2 || Math.abs(f.y - j.y) < .9) f.end = 'jet'; }
    }
    for (const h of this.hunters) {
      h.t += dt; const d = h.s - f.s; if (h.dead) continue; const sam = h.k === 'sam', lead = Math.min(1.2, Math.max(0, d) / 130); if (d > 34) { const want = (v, a, va) => Math.max(-18, Math.min(18, (a + va * lead * .6 - v) * 2.1)), g = Math.min(1, dt * 3); h.vx += (want(h.x, f.x, f.vx) - h.vx) * g; h.vy += (want(h.y, f.y, f.vy) - h.vy) * g; } h.x += h.vx * dt; h.y += h.vy * dt; const s0 = h.s; h.s += h.vs * dt;
      if ((h.beep = (h.beep || 0) - dt) < 0 && d > 0 && d < 330) { h.beep = .07 + d / 700; this.ev.push(['beep', 1]); }
      if (d < 1.5 && !h.gone) { h.gone = true; const l = Math.hypot(h.x - f.x, h.y - f.y); if (l < (sam ? 2 : 1.7) && !(f.safe > 0)) { h.dead = true; this.ev.push(['boom', 1, [h.x, h.y, f.s + 2]]); this.sting(f, sam ? 8 : 6, h.x, h.y); } else { f.whisk = true; f.jolt = Math.max(f.jolt || 0, l < 7 ? 1 : .3); if (l < 5) f.said = 'Missed you by a hair.'; } } if (d < -90) h.dead = true;
    }
    for (const b of this.tracers) { const w = [b.v[0], b.v[1], b.v[2] - f.v], p = [b.p[0] - f.x, b.p[1] - f.y, b.p[2] - f.s], W = V.dot(w, w), u = Math.max(0, Math.min(dt, -V.dot(p, w) / W)), l = Math.hypot(p[0] + w[0] * u, p[1] + w[1] * u, p[2] + w[2] * u); for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; b.t += dt; if (l < .62 && !f.end) { b.t = 9; this.ev.push(['dink', 1, [f.x, f.y, f.s]]); this.sting(f, 1); } if (b.p[2] < f.s - 30) b.t = 9; }
    for (const o of this.flak) { o.t += dt; if (!o.done && o.t > o.fuse) { o.done = true; o.t = 0; o.fuse = 0; this.ev.push(['flak', 1, [o.x, o.y, o.s]]); const l = Math.hypot(o.x - f.x, o.y - f.y, (o.s - f.s) * .7); if (l < 5.2) this.sting(f, 3, o.x, o.y); else if (l < 14) f.jolt = Math.max(f.jolt || 0, 1.2 * (1 - l / 14)); } }
    for (const b of this.beams) { b.t += dt; if (b.t < 1.2) { b.x = f.x + b.side * 26; b.y = f.y - 9; continue; } if (!b.on) { b.on = true; this.ev.push(['beam', 1]); } const dx = f.x - b.x, dy = f.y - b.y, l = Math.hypot(dx, dy), v = Math.min(l, 17 * dt); if (l > .01) { b.x += dx / l * v; b.y += dy / l * v; } b.hot = l < 1.5; if (b.t < 3.4) { if (l < 7) this.ev.push(['singe', 1]); if (b.hot) { this.ev.push(['sizzle', 1]); b.bite = (b.bite || 0) + dt * 7; if (b.bite > 1) { b.bite--; this.sting(f, 1); } } } }
    this.jets = this.jets.filter(j => j.s > f.s - 120 && j.t < 12); this.hunters = this.hunters.filter(h => !h.dead); this.tracers = this.tracers.filter(b => b.t < 3); this.flak = this.flak.filter(o => !(o.done && o.t > 1.4)); this.beams = this.beams.filter(b => b.t < 3.5);
    if (!f.end && f.s >= this.len) f.end = Math.hypot(f.x, f.y) < MOUTH - .3 ? 'through' : 'ground';
  }
  send(f, w, i) {
    const q = Math.random; if (w === 'cross') { const side = i % 2 ? -1 : 1, T = 2.5 + i * .12, y = f.y + (i - 1) * 6 + (q() - .5) * 4; this.jets.push({ t: 0, x: f.x + side * 190, y, s: f.s + f.v * T + 40, vx: -side * 74, vy: 0, vs: -18, a: 0, wait: .3 + i * .2, n: 0, way: -side * 1.25 }); this.ev.push(['roar', .7]); }
    else if (w === 'head') { const a = q() * 6.283, d = 4 + 5 * q(); this.jets.push({ t: 0, x: f.x + Math.cos(a) * d + (i - .5) * 9, y: f.y + Math.sin(a) * d * .7, s: f.s + 430 + i * 30, vx: -Math.cos(a) * 1.2, vy: 0, vs: -62, a: 0, wait: .5, n: 0, way: 0 }); this.ev.push(['horn', .6]); }
    else if (w === 'aam') { const a = q() * 6.283; this.hunters.push({ k: 'aam', t: 0, x: f.x + Math.cos(a) * 60, y: f.y + 20 + Math.sin(a) * 30, s: f.s + 390, vx: 0, vy: 0, vs: -45 }); this.ev.push(['sam', 1]); if (!this.told) { this.told = true; f.said = 'Missile. Turn late and turn hard.'; } }
    else if (w === 'sam') { this.hunters.push({ k: 'sam', t: 0, x: f.x + (i % 2 ? -1 : 1) * (30 + 30 * q()), y: f.y - 70, s: f.s + 370, vx: 0, vy: 18, vs: -34 }); this.ev.push(['sam', 1]); }
    else if (w === 'flak') { const T = 1.05; this.flak.push({ x: f.x + f.vx * T * .7 + (q() - .5) * 13, y: f.y + f.vy * T * .7 + (q() - .5) * 13, s: f.s + f.v * T + 5, t: 0, fuse: T }); this.ev.push(['cannon', .7]); }
  }
  hits() { return null; }
  restart(f, s) { let m = 0; for (const k of this.marks()) if (k <= s) m = k; f.s = m; f.v = this.speed; f.dents = 0; this.clear(m); this.told = false; for (const b of this.boosts) if (b.s > m) b.got = false; }
}
