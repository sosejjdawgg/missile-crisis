// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// The Tyne as a level: the way through the bridges, what can be struck, and the light on the water. Loads after mapkit.js and touches no other mission.
// Gates that will not hold still: how far each swings, across and up, and how fast.
const TYNE_SWAY = { 6: [10, 2, 1.1], 14: [6, 0, 1.1], 20: [12, 4, 1], 21: [10, 0, 1.2] };
// The gates, in order: x, height, z, half-width, and what is called out on the way to it.
const TYNE_WAY = [
  [114, 16, 1040, 10, 'Under the Redheugh.'], [44, 14, 834, 9, 'Under the King Edward.'], [58, 15, 629, 9], [20, 13, 196, 8, 'High Level Bridge. Take the arch.'], [26, 17, 115, 8, 'Over the Swing Bridge, under the Tyne.'], [0, 14, 0, 9], [-8, 12, -210, 9], [60, 20, -440, 8, 'Through the Millennium Bridge.'], [116, 16, -700, 10], [184, 16, -850, 11, 'Round the barge.'],
  [292, 18, -1046, 13], [366, 18, -1062, 14], [366, 18, -984, 14, 'Halfway. Now back, by another way.'], [196, 16, -800, 11],
  [92, 17, -600, 9, 'The tight side of the arch.'], [84, 14, -442, 7], [24, 34, -120, 9, 'Up. Over the road, under the arch of the Tyne Bridge.'], [2.9, 40, 0, 7], [-34, 16, 116, 8, 'Dive. The far side of the Swing Bridge.'], [-22, 12, 196, 7], [0, 24, 420, 9, 'Up and over the Queen Elizabeth.'], [36, 49, 629, 9], [138, 13, 834, 8, 'Down. The other arch of the King Edward.'], [112, 47, 1040, 9, 'Over the Redheugh, to the finish.'], [112, 22, 1200, 14, 'The finish.'],
];
const TYNE_TURN = 13; // the gate at which the way back begins
class TyneRace {
  constructor(W, aim) { this.W = W; this.aim = aim; this.i = 0; this.missed = 0; this.clean = 0; this.before = false; this.T = TYNE_WAY.map((g, i) => { const a = TYNE_WAY[i - 1] || [112, 18, 1285], b = TYNE_WAY[i + 1] || [112, 20, 1400], u = V.norm([g[0] - a[0], g[1] - a[1], g[2] - a[2]]), v = V.norm([b[0] - g[0], b[1] - g[1], b[2] - g[2]]), t = V.norm([u[0] + v[0], u[1] + v[1], u[2] + v[2]]); return /* a gate at a bridge faces straight through it */ [0, 1, 3, 4, 5, 7, 15, 17, 18, 19, 21, 22, 23].includes(i) ? [0, 0, Math.sign(t[2])] : t; }); this.took = -9; this.streak = 0; this.show = new TyneShow(W, this); this.aimAt(); }
  gate(i) { const g = TYNE_WAY[i], w = TYNE_SWAY[i]; if (!w) return g; const a = this.W.clock * w[2] + i; return [g[0] + Math.sin(a) * w[0], g[1] + Math.cos(a * 1.3) * w[1], g[2], g[3]]; }
  pace(i) { return 62 + Math.min(20, i * 1.1) - (i > 9 && i < 14 ? 10 : 0); }
  get status() { return this.show.status; }
  get mood() { const u = this.i / TYNE_WAY.length; return { state: this.i > 22 ? 'final' : this.i > 13 ? 'launched' : this.i > 5 ? 'fire' : 'chase', heat: Math.min(1, .5 + .5 * u + .1 * (this.W.m.b || 0)) }; }
  aimAt() { const g = TYNE_WAY[this.i]; this.before = false; this.aim.at = [g[0], g[1], g[2]]; this.aim.name = this.i === TYNE_WAY.length - 1 ? 'The finish' : `Gate ${this.i + 1} of ${TYNE_WAY.length}`; const W = this.W, p = TYNE_WAY[this.i - 1], a = W.again; if (p) { const dx = g[0] - p[0], dz = g[2] - p[2]; a.x = p[0]; a.z = p[2]; a.y = p[1]; a.yaw = yawOf(dx, dz); } W.speed = this.pace(this.i); }
  next(hit) {
    const W = this.W, m = W.m, g = this.gate(this.i), d = Math.hypot(m.x - g[0], m.y - g[1], m.z - g[2]); this.took = W.clock;
    if (hit) { const tight = d < g[3] * .45; W.sounds.push('pick'); this.streak = tight ? this.streak + 1 : 0; if (tight) { this.clean++; W.boost = Math.min(3, W.boost + 1); } const [hx, hz] = heading(m.yaw); for (let k = 0; k < 70; k++) { const a = k / 70 * 6.283; W.puff(g[0] + Math.cos(a) * g[3] * .8 * -hz, g[1] + Math.sin(a) * g[3] * .8, g[2] + Math.cos(a) * g[3] * .8 * hx, hx * m.v * .8, Math.sin(a) * 6, hz * m.v * .8, .3 + Math.random() * .5, 1.5, .9); } if (tight && !TYNE_WAY[this.i + 1]?.[4]) W.say(this.streak > 1 ? `Clean, ${this.streak} in a row. Boost.` : 'Clean. Boost.'); }
    else { this.streak = 0; this.missed++; W.t += 3; W.say('Missed. Three seconds.'); }
    this.show.passed(this.i); if (++this.i >= TYNE_WAY.length) { this.show.finished(); TYNE_SPEC.result = `You came ${nth(this.show.placed)} of ${this.show.field}. ${this.missed ? this.missed + (this.missed > 1 ? ' gates' : ' gate') + ' missed' : 'No gates missed'}, ${this.clean} clean.`; this.aim.done = this.aim.found = this.aim.shown = true; W.after = null; W.end = 'won'; W.blast = { x: m.x, y: m.y, z: m.z, t: 0, quiet: true }; W.sounds.push('band'); return; }
    if (this.i === TYNE_TURN) W.say(`Halfway. ${W.t.toFixed(1)} seconds.`); else if (hit && TYNE_WAY[this.i][4]) W.say(TYNE_WAY[this.i][4]); this.aimAt();
  }
  step() {
    const W = this.W, m = W.m; W.near = Infinity; this.aim.at = this.gate(this.i).slice(0, 3); if (W.off) { this.before = false; return; } // no slowing down for a gate
    const g = this.gate(this.i), t = this.T[this.i], dx = m.x - g[0], dy = m.y - g[1], dz = m.z - g[2], s = dx * t[0] + dy * t[1] + dz * t[2], d = Math.hypot(dx, dy, dz), n = TYNE_WAY[this.i + 1] && this.gate(this.i + 1);
    if (s < 0) { this.before = true; } else if (this.before || d < g[3] * .7) { return this.next(Math.sqrt(Math.max(0, d * d - s * s)) < g[3] + 1); }
    if (n && Math.hypot(m.x - n[0], m.y - n[1], m.z - n[2]) < n[3]) { this.next(false); this.next(true); }
  }
  draw(r, eye, c) { // the next gate burns red, the two after it wait in white, and a thread of light runs between them
    const W = this.W; if (W.end || W.between > 0) return; let from = [W.m.x, W.m.y, W.m.z]; for (let k = 0; k < 3; k++) { if (this.i + k >= TYNE_WAY.length) break; const g = this.gate(this.i + k); const t = this.T[this.i + k], sx = V.norm([-t[2], 0, t[0]]), up = [t[1] * sx[2] - t[2] * sx[1], t[2] * sx[0] - t[0] * sx[2], t[0] * sx[1] - t[1] * sx[0]], q = up[1] < 0 ? -1 : 1, d = Math.hypot(g[0] - eye[0], g[1] - eye[1], g[2] - eye[2]), n = k ? 48 : 120, R = g[3], at = (a, b) => [g[0] + sx[0] * a + up[0] * b * q, g[1] + sx[1] * a + up[1] * b * q, g[2] + sx[2] * a + up[2] * b * q];
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + c * (k ? .3 : 1.1), w = R + (i % 3) * .3; r.put(...at(Math.cos(a) * w, Math.sin(a) * w), k ? .55 : 1.25 + .35 * Math.sin(a * 4 - c * 9), k ? .8 : 1.1, k ? 0 : 1); }
      if (!k) for (let j = 0; j < 4; j++) { const a = j * 1.5708 + .785, w = R * (1 - .22 * ((c * 1.6) % 1)); for (let i = 0; i < 9; i++) r.put(...at(Math.cos(a) * w + (i - 4) * .22, Math.sin(a) * w), 1.3, .9, 1); }
      const L = Math.hypot(g[0] - from[0], g[1] - from[1], g[2] - from[2]), m = Math.min(26, Math.floor(L / 9)); for (let i = 1; i < m; i++) { const u = (i + (c * 1.4) % 1) / m; if (k || u * L > 30) r.put(from[0] + (g[0] - from[0]) * u, from[1] + (g[1] - from[1]) * u, from[2] + (g[2] - from[2]) * u, k ? .3 : .55, .7); } from = g; }
  }
}
MISSIONS.tyne = W => {
  TYNE.ground(); W.tyne = TYNE; Object.assign(W.m, { x: 112, y: 18, z: 1285, yaw: 0 }); W.range = 4000;
  const x = 322, z = -1012, top = { y: 0, style: 'plain' }; W.box(x, z, 7, 18, 3.2, top); W.box(x, z + 10, 4.5, 5, 6, { y: 3.2, style: 'office' }); W.box(x, z + 10, .4, .4, 6, { y: 9.2, style: 'post' }); W.box(x, z - 7, 4.8, 7, 1.4, { y: 3.2, style: 'plain' });
  const home = [112, 18, 1285]; W.again = Object.assign(() => ({ x: W.again.x, z: W.again.z }), { x: home[0], y: home[1], z: home[2], yaw: 0 });
  const race = W.aim('primary', 'Round the barge and back', [x, 12, z], { r: -1e4 }); W.aims = [race, W.jewel([-28, 41, 0], 'Over the road on the Tyne Bridge, between other hangers than the rest.')]; W.rocketCount = 3; flockAt(W, 122, 560, 24); W.cut = { a0: 0, a1: -.1, d0: 184, d1: 170, h: -8 };
  W.script = w => { if (!w.race) { w.race = new TyneRace(w, race); w.range = 1200; } w.race.step(); };
  const step = W.step; W.step = function (dt, inp) { step.call(this, dt, inp); this.race?.show.step(dt); };
};
{
  const P = World.prototype, rings = P.scatterBoosts, strike = P.strike, spot = P.spot, paint = WorldView.prototype.draw, solid = P.solid, level = WorldRenderer.prototype.setLevel, scenery = WorldView.prototype.scenery, land = Briefing.prototype.land;
  P.scatterBoosts = function () { if (!this.tyne) return rings.call(this); this.boosts = []; };
  // Before the flight the camera looks at the Tyne Bridge, not at the barge.
  P.spot = function (a) { return this.vista && a === this.aims[0] ? this.vista : spot.call(this, a); };
  WorldView.prototype.draw = function (dt, w, W, H, dpr, mode, ...more) { const D = this.D; if (D?.tyne && (mode === 'title' || D.intro > 0)) D.vista = [0, 30, -36]; try { return paint.call(this, dt, w, W, H, dpr, mode, ...more); } finally { if (D) D.vista = null; } };
  P.strike = function () { const hit = strike.call(this); if (hit || !this.tyne) return hit; const S = this.spine; if (this.race?.show.hit(S[24], S[25], S[26])) return 'wall'; for (let i = 0; i < 27; i += 3) if (this.tyne.solid.at(this.spine[i], this.spine[i + 1], this.spine[i + 2])) return 'wall'; return null; };
  P.solid = function (x, y, z) { return solid.call(this, x, y, z) || (this.tyne && this.tyne.solid.at(x, y, z, .4) ? 'wall' : null); };
  WorldRenderer.prototype.setLevel = function (D) {
    level.call(this, D); if (!D.tyne) return; if (!this.tyneObjs) { const had = this.objs; this.objs = []; TYNE.draw(this); this.tyneObjs = this.objs; for (const o of this.tyneObjs) o.own = []; this.objs = had; } this.objs.push(...this.tyneObjs); // made once and kept
  };
  // The river is black glass: every lamp near it stands on its head in the water, broken up by the ripples, and the moon lays a path.
  WorldView.prototype.scenery = function (D, eye, c) {
    scenery.call(this, D, eye, c); if (!D.tyne) return; TYNE.from = D.m; D.race?.draw(this.r, eye, c); if (D.race) D.race.show.draw(this.r, eye, this.axes[2], c); TYNE_STREET.move(this.r, eye, this.axes[2], c, Math.min(.05, Math.max(0, c - (this.tyneAt ?? c)))); this.tyneAt = c; const r = this.r, S = this.lampsAt ||= TYNE.lamps(), hv = Math.max(1, eye[1]), F = this.axes[2];
    for (const l of S) { const dx = eye[0] - l[0], dz = eye[2] - l[2], d = Math.hypot(dx, dz); if (d > 620 || dx * F[0] + dz * F[2] > 40) continue; const t = l[1] / (l[1] + hv), n = d < 160 ? 7 : 4; for (let i = 0; i < n; i++) { const w = ((i * .618 + l[0] * .37 + c * .11) % 1 - .5) * (.12 + 6 / (d + 8)), k = t + w * (1 - t), x = l[0] + dx * k + Math.sin(c * 2.3 + i * 5 + l[2]) * .5, z = l[2] + dz * k; if (k > 0 && TYNE.wet(x, z)) r.put(x, .12, z, .34 + .3 * Math.sin(c * 3.1 + i * 2.4 + l[0]), .75); } }
    for (let i = 0; i < 420; i++) { const q = (i * .6180339) % 1, s = 12 + 620 * q * q, w = (((i * .7548) % 1) - .5) * (3 + s * .12), x = eye[0] - .1987 * s + .98 * w, z = eye[2] - .98 * s - .1987 * w; if (Math.sin(c * (1.5 + (i % 7) * .4) + i * 2.4) > .1 && TYNE.wet(x, z)) r.put(x, .14, z, .28 + .35 * q, .65); }
  };
  Briefing.prototype.land = function (D, add) { // on the map, the city and the bridges stand where they do outside
    if (!D.tyne) return land.call(this, D, add); land.call(this, D, add); const zs = [D.home.z, ...D.aims.map(a => D.spot(a)[2])], z0 = Math.min(...zs) - 190, z1 = Math.max(...zs) + 60, S = 2.5 / (z1 - z0), zc = (z0 + z1) / 2, hw = 420, r = rngFrom(70), far = z => (z1 - z) / (z1 - z0) * .8, ok = (x, z) => Math.abs(x) < hw * 1.05 && z > z0 && z < z1, P = (x, y, z, l) => ok(x, z) && add(x * S * 1.15, y * S * 1.5, (z - zc) * S, l, 0, far(z));
    for (const b of TYNE.builds) { const n = b.p.length; for (let i = 0; i < n; i++) { const a = b.p[i], e = b.p[(i + 1) % n], L = Math.hypot(e[0] - a[0], e[1] - a[1]); for (let k = 0; k < L * .22; k++) { const u = r(); P(a[0] + (e[0] - a[0]) * u, k % 3 ? b.h : b.y + (b.h - b.y) * r(), a[1] + (e[1] - a[1]) * u, .34); } } }
    for (const g of TYNE_WAY) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P(g[0] + Math.cos(a) * 12, g[1] + 12 + Math.sin(a) * 12, g[2], 1); }
    for (const b of TYNE.bridges) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), v = [...b.K.m.v, ...b.K.b.v]; for (let i = 0; i < 520; i++) { const p = v[Math.floor(r() * v.length)]; P(b.x + p[0] * c - p[2] * s, p[1], b.z + p[0] * s + p[2] * c, .85); } }
  };
}
