// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// The Tyne as a level: the way through the bridges, what can be struck, and the light on the water. Loads after mapkit.js and touches no other mission.
// Gates that will not hold still: how far each swings, across and up, and how fast.
const TYNE_SWAY = { 11: [10, 2, 1.1], 28: [12, 4, 1], 29: [10, 0, 1.2] };
// The gates, in order: x, height, z, half-width, and what is called out on the way to it.
const TYNE_WAY = [
  [114, 16, 1040, 10, 'Under the Redheugh.'], [44, 14, 834, 9, 'Under the King Edward.'], [58, 15, 629, 9], [20, 13, 196, 8, 'High Level Bridge. Take the arch.'], [26, 17, 115, 8, 'Over the Swing Bridge, under the Tyne.'], [0, 14, 0, 9],
  [186, 41, -94, 12, 'Hard right. Bring it all the way round.'], [240, 43, -42, 11], [142, 35, 5.8, 8, 'Now the Tyne Bridge, end to end. Down the road, inside the arch.'], [-95, 33.5, -3.9, 7, 'Hold it straight.'], [-152, 56, -74, 12, 'Right. Over the rooftops.'],
  [10, 24, -292, 10, 'Dive for the river.'], [60, 20, -440, 8, 'Through the Millennium Bridge.'], [116, 16, -700, 10], [184, 16, -850, 11, 'Round the barge.'],
  [292, 18, -1046, 13], [366, 18, -1062, 14], [366, 18, -984, 14, 'Halfway. Now back, by another way.'], [197, 27, -770, 11],
  [198, 24, -590, 8, 'The gap behind the Baltic. Thread it.'], [198, 28, -505, 8], [140, 25, -438, 9, 'Hard right. Under the arch of the Millennium Bridge, bank to bank.'], [6, 26, -456, 8], [-46, 40, -392, 11, 'Left, and climb.'],
  [24, 34, -120, 9, 'Up. Over the road, under the arch of the Tyne Bridge.'], [2.9, 40, 0, 7], [-34, 16, 116, 8, 'Dive. The far side of the Swing Bridge.'], [-22, 12, 196, 7], [0, 24, 420, 9, 'Up and over the Queen Elizabeth.'], [36, 49, 629, 9], [138, 13, 834, 8, 'Down. The other arch of the King Edward.'], [112, 47, 1040, 9, 'Over the Redheugh, to the finish.'], [112, 22, 1200, 14, 'The finish.'],
];
// Where the way turns hard, or runs the length of a bridge, a gate says which way it faces. The line through it, and the way you start again from it, face the same way.
const TYNE_FACE = { 6: [1.15, 0, 0], 7: [0, -.05, 1.17], 8: [-1.15, 0, -.047], 9: [-1.1, 0, -.045], 10: [.15, 0, -1.1], 11: [.2, -.1, -1], 18: [-.05, 0, 1], 19: [0, 0, 1], 20: [0, 0, 1.1], 21: [-1.15, 0, -.13], 22: [-1.1, .1, -.19], 23: [.1, 0, 1.1] };
const TYNE_PACE = { 6: 58, 7: 52, 8: 54, 9: 68, 10: 56, 11: 64, 16: 58, 17: 56, 19: 66, 20: 62, 21: 48, 22: 64, 23: 54, 24: 66 };
// The two races. pace: metres a second on the way to a gate. par: how long the steady flier takes until you have a run of your own. lead: its head start.
const TYNE_RIVER = {
  spec: () => TYNE_SPEC, way: TYNE_WAY, sway: TYNE_SWAY, face: TYNE_FACE, turn: 18, home: [112, 18, 1285, 0], beyond: [112, 26, 1330], through: [0, 1, 3, 4, 5, 12, 25, 26, 27, 29, 30, 31], key: 'missile-crisis-tyne-ghost', par: 92, lead: 70, side: 5, big: 4.6,
  pace: i => TYNE_PACE[i] ?? 62 + Math.min(20, i * .85) - (i > 14 && i < 19 ? 10 : 0), calm: i => i in TYNE_PACE || i > 14 && i < 19,
  direct(S, dt, i, s) {
    const W = S.W, m = W.m, r = S.rnd, H = S.helis, lead = S.along(s + (i < 18 ? 85 : 70)), down = i < 6 || i > 27, go = (c, x, y, z, yaw, k) => S.fly(c, x, y, z, yaw, dt, k);
    if (down) go(H.chase, lead.p[0] + (i > 27 ? -34 : 34), 68, lead.p[2], yawOf(m.x - H.chase.x, m.z - H.chase.z), 1.6); else go(H.chase, 210, 88, -160, S.t * .3, .5); S.lamp = down && !W.off;
    const cross = (c, gate, back, y, dir, off) => { const p = S.along(S.S[gate + 1] - back), d = S.S[gate + 1] - back - s; go(c, p.p[0] + dir * (Math.max(-420, Math.min(420, d * .62)) + off), y + Math.abs(d) * .05, p.p[2], dir > 0 ? -Math.PI / 2 : Math.PI / 2, 12); };
    if (i < 18) { cross(H.a, 12, 128, 27, 1, 7); cross(H.b, 12, 60, 34, -1, 4); cross(H.c, 3, 190, 29, -1, 6); } else { cross(H.a, 24, 96, 31, -1, 6); cross(H.b, 28, 60, 37, 1, 6); cross(H.c, 29, 100, 24, 1, 9); } go(H.bend, 322 + Math.cos(S.t * .5) * 16, 47, -1012 + Math.sin(S.t * .5) * 16, S.t * .5 + 3.14);
    // Five missiles in the whole race, each from a place worth looking at: the castle keep, the roof of the Baltic, the barge as you come round it, the top of the Tyne Bridge, and the Redheugh.
    if (!W.off) for (const [g, past, x, y, z] of [[3, 60, -232, 56, 181], [12, 30, 163, 48, -524], [15, 10, 322, 12, -1012], [27, 20, 88, 62, 0], [30, 30, 114, 50, 1040]]) if (i === g && s > S.S[g] + past) S.once('shot' + g, () => S.shot([x, y, z], s, m));
    if ((S.next -= dt) < 0) { if (i >= 16 && i <= 24) { S.next = i >= 19 ? .16 : .3; const a = r(); S.fire(57 + Math.cos(a * 3.14) * 78, -440 + (r() - .5) * 60 + (r() < .3 ? 70 : 0)); } else if ((i >= 25 && i <= 26) || i === 8) { S.next = .22; S.fire(r() < .5 ? -95 - r() * 30 : 95 + r() * 30, (r() - .3) * 90, 62 + r() * 45); } else if (i >= 31 || W.end === 'won') { S.next = .15; S.fire(112 + (r() < .5 ? -1 : 1) * (45 + r() * 70), 1130 + r() * 170, 45 + r() * 60); } else S.next = .3; } // fireworks: the Millennium Bridge from the turn until you are through it, the Tyne Bridge as you come over the road, and both banks at the finish
    if (i === 22) S.once('gate', () => { for (let k = 0; k < 9; k++) S.fire(57 - 70 + k * 17.5, -400, 48 + 26 * Math.sin(k / 8 * 3.14), .8); });
    S.sky = /* out of the Tyne Bridge, straight ahead and then again over the river as you come round */ i > 6 && i < 11 && s < S.S[10] + 50 ? ['weyaye', -350, 126, -14, -Math.PI / 2] : i === 10 || i === 11 ? ['weyaye', 120, 116, -450, yawOf(270, -368)] : i < 17 ? ['city', 40, 132, i < 13 ? -330 : -1250, 0] : [S.place, ...(i < 26 ? [40, 126, -40] : [80, 122, 830]), Math.PI];
  },
};
const TYNE_CITY = {
  spec: () => TYNE_SPEC2, way: TYNE_STREETS.way, line: TYNE_STREETS.line, sway: {}, turn: 13, home: [-12, 14, -345, 0], beyond: [0, 0, 0], through: [], key: 'missile-crisis-streets-ghost', par: 88, lead: 45, side: .9, big: 2.3, push: .35,
  fans: [[-88, 62, 0, 5, 4, .75], [-797, 82, 30, 2, 5, .8], [-380, 84, 151, 3, 4, 1], [-232, 54, 181, 5, 3, 1], [-564, 101, 650, 2, 4, .7], [-440, 50, 560, 3, 4, .8]],
  pace: i => TYNE_STREETS.paces[i], calm: () => false,
  direct(S, dt, i, s) {
    const W = S.W, m = W.m, r = S.rnd, H = S.helis, ah = S.along(s + 60), over = Math.max(ground(ah.p[0], ah.p[2]) + 40, TYNE.roof(ah.p[0], ah.p[2]) + 16), inside = TYNE_SHED.has(m.x, m.z); S.fly(H.chase, ah.p[0], inside ? 78 : over, ah.p[2], yawOf(m.x - H.chase.x, m.z - H.chase.z), dt, 1.8); S.lamp = !W.off && !inside;
    const cross = (c, gate, y, dir) => { const g = this.way[gate], d = S.S[gate + 1] - s, D = S.along(S.S[gate + 1]).d, a = dir * Math.max(-420, Math.min(420, d * .7)); S.fly(c, g[0] - D[2] * a, g[1] + y + Math.abs(d) * .06, g[2] + D[0] * a, yawOf(D[2] * dir, -D[0] * dir), dt, 12); };
    cross(H.a, i < 9 ? 3 : 16, 26, 1); cross(H.b, i < 12 ? 7 : 21, 24, -1); cross(H.c, i < 14 ? 12 : 26, 30, 1); S.fly(H.bend, -797 + Math.cos(S.t * .5) * 26, 92, 30 + Math.sin(S.t * .5) * 26, S.t * .5 + 3.14, dt);
    if (!W.off && (S.wait = (S.wait ?? 2) - dt) < 0) { S.wait = 1.5 + r(); if (!inside && !TYNE_SHED.has(ah.p[0], ah.p[2])) S.volley(s + m.v * 1.15, r() < .5 ? -1 : 1, m.y + 13 + r() * 9, 75, 1.7); }
    if ((S.next -= dt) < 0) { S.next = .3; const f = i >= 17 && i <= 20 ? [-797, 30, 95, 30] : i >= 25 || W.end === 'won' ? [-10, 40, 60, 80] : null; if (f) { S.next = .17; const a = r() * 6.283; S.fire(f[0] + Math.cos(a) * f[3], f[1] + Math.sin(a) * f[3], f[2] + r() * 40, .8); } }
    const at = S.along(S.S[Math.min(this.way.length, i + 3)]), yaw = yawOf(at.p[0] - m.x, at.p[2] - m.z); if (S.sky?.i !== i) { S.sky = [i < 13 ? 'city' : S.place, at.p[0] + Math.sin(yaw) * 230, ground(at.p[0], at.p[2]) + 118, at.p[2] - Math.cos(yaw) * 230, yaw]; S.sky.i = i; } if (i >= 13) S.sky[0] = S.place;
  },
};
const clockText = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);
class TyneRace {
  constructor(W, aim, R) {
    this.W = W; this.aim = aim; this.R = R; this.i = 0; this.missed = 0; this.clean = 0; this.before = false; const way = this.way = R.way; this.took = -9; this.streak = 0; this.show = new TyneShow(W, this);
    this.T = way.map((g, i) => { if (R.line) { const S = this.show, a = S.along(S.S[i + 1] - 5).p, b = S.along(S.S[i + 1] + 5).p; return V.norm([b[0] - a[0], (b[1] - a[1]) * .4, b[2] - a[2]]); } if (R.face?.[i]) return V.norm(R.face[i]); const a = way[i - 1] || R.home, b = way[i + 1] || [112, 20, 1400], u = V.norm([g[0] - a[0], g[1] - a[1], g[2] - a[2]]), v = V.norm([b[0] - g[0], b[1] - g[1], b[2] - g[2]]), t = V.norm([u[0] + v[0], u[1] + v[1], u[2] + v[2]]); return /* a gate at a bridge faces straight through it */ R.through.includes(i) ? [0, 0, Math.sign(t[2])] : t; }); this.aimAt();
  }
  gate(i) { const g = this.way[i], w = this.R.sway[i]; if (!w) return g; const a = this.W.clock * w[2] + i; return [g[0] + Math.sin(a) * w[0], g[1] + Math.cos(a * 1.3) * w[1], g[2], g[3]]; }
  pace(i) { return this.R.pace(Math.min(i, this.way.length - 1)); }
  get status() { return this.show.status; }
  // The music races the clock: it gets faster a quarter of the way at a time, and when the time to beat is nearly gone it starts to count.
  get mood() { const u = this.i / this.way.length, left = this.show.target - this.W.t, end = u > .8 || left < 10; return { state: end ? 'dash' : 'rush', heat: Math.min(1, .45 + .5 * u + .1 * (this.W.m.b || 0)), beep: left < 10 ? Math.max(.1, Math.min(1, 1 - left / 10)) : 0, pace: 1.32 + .07 * Math.floor(Math.max(u, Math.min(1, this.W.t / this.show.target)) * 3.99) }; }
  // What the clock says: the time, and under it the time to beat, or for a moment after each gate how you stand against it.
  get clock() { const S = this.show, W = this.W, t = W.t, s = S.t - (S.passedAt ?? -9) < 2 ? S.split : null, two = v => v.toFixed(1); return { time: Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + two(Math.floor(t * 10) / 10 % 60), note: s === null ? (S.foe.mine ? 'Best ' : 'Beat ') + clockText(S.target) : (S.lost ? 'Missed, 3 s. ' : '') + (s > 0 ? '+' : '\u2212') + two(Math.abs(s)) + ' s', tone: s === null ? (t > S.target ? 'late' : '') : s > 0 ? 'late' : 'good' }; }
  aimAt() { const g = this.way[this.i]; this.before = false; this.aim.at = [g[0], g[1], g[2]]; this.aim.name = this.i === this.way.length - 1 ? 'The finish' : `Gate ${this.i + 1} of ${this.way.length}`; const W = this.W, p = this.way[this.i - 1], a = W.again; if (p) { const dx = g[0] - p[0], dz = g[2] - p[2]; a.x = p[0]; a.z = p[2]; a.y = p[1]; a.yaw = this.R.line || this.R.face?.[this.i - 1] ? yawOf(this.T[this.i - 1][0], this.T[this.i - 1][2]) : yawOf(dx, dz); } W.speed = this.pace(this.i); }
  next(hit) {
    const W = this.W, m = W.m, g = this.gate(this.i), d = Math.hypot(m.x - g[0], m.y - g[1], m.z - g[2]); this.took = W.clock;
    if (hit) { const tight = d < g[3] * .45; W.sounds.push('pick'); this.streak = tight ? this.streak + 1 : 0; if (tight) { this.clean++; W.boost = Math.min(3, W.boost + 1); W.hull = Math.min(HULL, W.hull + 1.5); } const [hx, hz] = heading(m.yaw); for (let k = 0; k < 70; k++) { const a = k / 70 * 6.283; W.puff(g[0] + Math.cos(a) * g[3] * .8 * -hz, g[1] + Math.sin(a) * g[3] * .8, g[2] + Math.cos(a) * g[3] * .8 * hx, hx * m.v * .8, Math.sin(a) * 6, hz * m.v * .8, .3 + Math.random() * .5, 1.5, .9); } if (tight && !this.way[this.i + 1]?.[4]) W.say(this.streak > 1 ? `Clean, ${this.streak} in a row. Boost.` : 'Clean. Boost.'); }
    else { this.streak = 0; this.missed++; W.t += 3; W.say('Missed. Three seconds.'); }
    this.show.passed(this.i, hit); if (++this.i >= this.way.length) { W.guide = null; this.show.finished(); this.R.spec().result = `You came ${nth(this.show.placed)}. ${this.missed ? this.missed + (this.missed > 1 ? ' gates' : ' gate') + ' missed' : 'No gates missed'}, ${this.clean} clean.`; this.aim.done = this.aim.found = this.aim.shown = true; W.after = null; W.end = 'won'; W.blast = { x: m.x, y: m.y, z: m.z, t: 0, quiet: true }; W.sounds.push('band'); return; }
    if (this.i === this.R.turn) W.say(`Halfway. ${W.t.toFixed(1)} seconds.`); else if (hit && this.way[this.i][4]) W.say(this.way[this.i][4]); this.aimAt();
  }
  step() {
    const W = this.W, m = W.m; W.near = Infinity; this.aim.at = this.gate(this.i).slice(0, 3); if (W.off) { this.before = false; return; } // no slowing down for a gate
    W.guide = { at: this.aim.at, name: this.aim.name }; const g = this.gate(this.i), t = this.T[this.i], dx = m.x - g[0], dy = m.y - g[1], dz = m.z - g[2], s = dx * t[0] + dy * t[1] + dz * t[2], d = Math.hypot(dx, dy, dz), n = this.way[this.i + 1] && this.gate(this.i + 1);
    if (s < 0) { this.before = true; } else if (this.before || d < g[3] * .7) { return this.next(Math.sqrt(Math.max(0, d * d - s * s)) < g[3] + 1); }
    if (n && Math.hypot(m.x - n[0], m.y - n[1], m.z - n[2]) < n[3]) { this.next(false); this.next(true); }
  }
  draw(r, eye, c) { // the next gate burns red, the two after it wait in white, and a thread of light runs between them
    const W = this.W; if (W.end || W.between > 0) return; const line = this.R.line; if (line) { const S = this.show, s0 = S.was ?? 0; for (let i = 2; i < 62; i++) { const q = Math.ceil(s0 / 3) * 3 + i * 3, p = S.along(q).p, on = (i * 3 - c * 60) % 36; r.put(p[0], p[1] - 2.2, p[2], (on < 0 ? on + 36 : on) < 9 ? 1.25 : .4, (on < 0 ? on + 36 : on) < 9 ? 1 : .7, i < 40 ? 1 : 0); } } let from = [W.m.x, W.m.y, W.m.z]; for (let k = 0; k < 3; k++) { if (this.i + k >= this.way.length) break; const g = this.gate(this.i + k); const t = this.T[this.i + k], sx = V.norm([-t[2], 0, t[0]]), up = [t[1] * sx[2] - t[2] * sx[1], t[2] * sx[0] - t[0] * sx[2], t[0] * sx[1] - t[1] * sx[0]], q = up[1] < 0 ? -1 : 1, d = Math.hypot(g[0] - eye[0], g[1] - eye[1], g[2] - eye[2]), n = k ? 48 : 120, R = g[3], at = (a, b) => [g[0] + sx[0] * a + up[0] * b * q, g[1] + sx[1] * a + up[1] * b * q, g[2] + sx[2] * a + up[2] * b * q];
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + c * (k ? .3 : 1.1), w = R + (i % 3) * .3; r.put(...at(Math.cos(a) * w, Math.sin(a) * w), k ? .55 : 1.25 + .35 * Math.sin(a * 4 - c * 9), k ? .8 : 1.1, k ? 0 : 1); }
      if (!k) for (let j = 0; j < 4; j++) { const a = j * 1.5708 + .785, w = R * (1 - .22 * ((c * 1.6) % 1)); for (let i = 0; i < 9; i++) r.put(...at(Math.cos(a) * w + (i - 4) * .22, Math.sin(a) * w), 1.3, .9, 1); }
      const L = Math.hypot(g[0] - from[0], g[1] - from[1], g[2] - from[2]), m = line ? 0 : Math.min(26, Math.floor(L / 9)); for (let i = 1; i < m; i++) { const u = (i + (c * 1.4) % 1) / m; if (k || u * L > 30) r.put(from[0] + (g[0] - from[0]) * u, from[1] + (g[1] - from[1]) * u, from[2] + (g[2] - from[2]) * u, k ? .3 : .55, .7); } from = g; }
  }
}
MISSIONS.tyne = W => {
  TYNE.ground(); W.tyne = TYNE; Object.assign(W.m, { x: 112, y: 18, z: 1285, yaw: 0 }); W.range = 4000;
  const x = 322, z = -1012, top = { y: 0, style: 'plain' }; W.box(x, z, 7, 18, 3.2, top); W.box(x, z + 10, 4.5, 5, 6, { y: 3.2, style: 'office' }); W.box(x, z + 10, .4, .4, 6, { y: 9.2, style: 'post' }); W.box(x, z - 7, 4.8, 7, 1.4, { y: 3.2, style: 'plain' });
  const home = [112, 18, 1285]; W.again = Object.assign(() => ({ x: W.again.x, z: W.again.z }), { x: home[0], y: home[1], z: home[2], yaw: 0 });
  const race = W.aim('primary', 'Round the barge and back', [x, 12, z], { r: -1e4 }); W.aims = [race, W.jewel([-26, 41, 0], 'Over the road on the Tyne Bridge, between other hangers than the rest.')]; W.rocketCount = 5; flockAt(W, 122, 560, 24); W.cut = { a0: 0, a1: -.1, d0: 184, d1: 170, h: -8 };
  W.script = w => { if (!w.race) { w.race = new TyneRace(w, race, TYNE_RIVER); w.range = 1200; } w.race.step(); };
  const step = W.step; W.step = function (dt, inp) { step.call(this, dt, inp); this.race?.show.step(dt); };
};
// Second race: the streets.
MISSIONS.tyne2 = W => {
  TYNE.ground(); W.tyne = TYNE; W.tyneLook = 'street'; const R = TYNE_CITY, home = R.home; Object.assign(W.m, { x: home[0], y: home[1], z: home[2], yaw: Math.PI }); W.range = 4000; W.vistaAt = [-300, 40, 120];
  W.again = Object.assign(() => ({ x: W.again.x, z: W.again.z }), { x: home[0], y: home[1], z: home[2], yaw: Math.PI });
  const race = W.aim('primary', 'Through the streets and back to the river', [-404, 40, 731], { r: -1e4 }); W.aims = [race, W.jewel([-232, 62, 181], 'Over the roof of the castle keep.')]; W.rocketCount = 6; flockAt(W, -640, 60, 16); W.cut = { a0: .6, a1: .5, d0: 330, d1: 300, h: 60 };
  W.script = w => { if (!w.race) { w.race = new TyneRace(w, race, R); w.range = 2400; } w.race.step(); };
  const step = W.step, back = W.reenter; W.step = function (dt, inp) { step.call(this, dt, inp); if (!this.off) this.m.yaw += this.m.sx * .62 * dt; this.race?.show.step(dt); }; // a tighter turn, for tight streets
  W.reenter = function () { back.call(this); const a = this.again; Object.assign(this.m, { x: a.x, y: a.y, z: a.z, yaw: a.yaw }); if (this.race) this.race.show.was = this.race.show.S[this.race.i]; }; // always from the last gate: the next street is no use
};
{
  const P = World.prototype, rings = P.scatterBoosts, strike = P.strike, spot = P.spot, paint = WorldView.prototype.draw, solid = P.solid, level = WorldRenderer.prototype.setLevel, scenery = WorldView.prototype.scenery, land = Briefing.prototype.land;
  P.scatterBoosts = function () { if (!this.tyne) return rings.call(this); this.boosts = []; };
  // Before the flight the camera looks at the Tyne Bridge, not at the barge.
  P.spot = function (a) { return this.vista && a === this.aims[0] ? this.vista : spot.call(this, a); };
  WorldView.prototype.draw = function (dt, w, W, H, dpr, mode, ...more) { const D = this.D; if (D?.tyne && (mode === 'title' || D.intro > 0)) D.vista = D.vistaAt || [0, 30, -36]; try { return paint.call(this, dt, w, W, H, dpr, mode, ...more); } finally { if (D) D.vista = null; } };
  P.strike = function () { const hit = strike.call(this); if (hit || !this.tyne) return hit; const S = this.spine; if (this.race?.show.hit(S[24], S[25], S[26])) return 'wall'; for (let i = 0; i < 27; i += 3) if (this.tyne.solid.at(this.spine[i], this.spine[i + 1], this.spine[i + 2])) return 'wall'; return null; };
  // The picture is taken from behind the rocket. Between buildings it moves closer rather than go into a wall.
  const box = P.inBox; P.inBox = function (x, y, z, e = 0) { return box.call(this, x, y, z, e) || (e === .5 && this.tyneLook && y > 2 && this.tyne.solid.at(x, y, z, .5) ? { name: 'wall', style: 'plain' } : null); };
  P.solid = function (x, y, z) { return solid.call(this, x, y, z) || (this.tyne && this.tyne.solid.at(x, y, z, .4) ? 'wall' : null); };
  WorldRenderer.prototype.setLevel = function (D) {
    level.call(this, D); if (!D.tyne) return; const look = D.tyneLook || 'river'; if (this.tyneObjs && this.tyneAs !== look) { for (const o of this.tyneObjs) for (const v of [o.dots, o.solid]) { this.gl.deleteBuffer(v.b); this.gl.deleteVertexArray(v.v); } this.tyneObjs = null; } if (!this.tyneObjs) { this.tyneAs = TYNE.look = look; const had = this.objs; this.objs = []; TYNE.draw(this); this.tyneObjs = this.objs; for (const o of this.tyneObjs) o.own = []; this.objs = had; } this.objs.push(...this.tyneObjs); // made once and kept
  };
  // The river is black glass: every lamp near it stands on its head in the water, broken up by the ripples, and the moon lays a path.
  WorldView.prototype.scenery = function (D, eye, c) {
    scenery.call(this, D, eye, c); if (!D.tyne) return; const bare = D.ruin?.veil(this.r); TYNE.from = D.scene ? { x: eye[0], z: eye[2] } : D.m; D.race?.draw(this.r, eye, c); (D.race?.show || D.show)?.draw(this.r, eye, this.axes, c); TYNE_ROOMS.draw(this.r, eye, this.axes[2]); TYNE_STREET.move(this.r, eye, this.axes[2], c, Math.min(.05, Math.max(0, c - (this.tyneAt ?? c)))); this.tyneAt = c; const r = this.r, S = this.lampsAt ||= TYNE.lamps(), hv = Math.max(1, eye[1]), F = this.axes[2];
    for (const l of S) { const dx = eye[0] - l[0], dz = eye[2] - l[2], d = Math.hypot(dx, dz); if (d > 620 || dx * F[0] + dz * F[2] > 40) continue; const t = l[1] / (l[1] + hv), n = d < 160 ? 7 : 4; for (let i = 0; i < n; i++) { const w = ((i * .618 + l[0] * .37 + c * .11) % 1 - .5) * (.12 + 6 / (d + 8)), k = t + w * (1 - t), x = l[0] + dx * k + Math.sin(c * 2.3 + i * 5 + l[2]) * .5, z = l[2] + dz * k; if (k > 0 && TYNE.wet(x, z)) r.put(x, .12, z, .34 + .3 * Math.sin(c * 3.1 + i * 2.4 + l[0]), .75); } }
    for (let i = 0; i < 420; i++) { const q = (i * .6180339) % 1, s = 12 + 620 * q * q, w = (((i * .7548) % 1) - .5) * (3 + s * .12), x = eye[0] - .1987 * s + .98 * w, z = eye[2] - .98 * s - .1987 * w; if (Math.sin(c * (1.5 + (i % 7) * .4) + i * 2.4) > .1 && TYNE.wet(x, z)) r.put(x, .14, z, .28 + .35 * q, .65); } bare?.();
  };
  Briefing.prototype.land = function (D, add) { // on the map, the city and the bridges stand where they do outside
    if (!D.tyne) return land.call(this, D, add); if (D.roam) { const all = add, end = [100, 20, -520]; D = Object.create(D, { aims: { value: [{ role: 'end' }] }, spot: { value: () => end } }); add = (x, y, z, l, kind = 0, order = 0) => { if (kind < 2) all(x, y, z, l, kind, order); }; } land.call(this, D, add); if (D.roam) this.marks.pop(); const zs = [D.home.z, ...D.aims.map(a => D.spot(a)[2])], z0 = Math.min(...zs) - 190, z1 = Math.max(...zs) + 60, S = 2.5 / (z1 - z0), zc = (z0 + z1) / 2, hw = 420, r = rngFrom(70), far = z => (z1 - z) / (z1 - z0) * .8, ok = (x, z) => Math.abs(x) < hw * 1.05 && z > z0 && z < z1, P = (x, y, z, l) => ok(x, z) && add(x * S * 1.15, y * S * 1.5, (z - zc) * S, l, 0, far(z));
    for (const b of TYNE.builds) { const n = b.p.length; for (let i = 0; i < n; i++) { const a = b.p[i], e = b.p[(i + 1) % n], L = Math.hypot(e[0] - a[0], e[1] - a[1]); for (let k = 0; k < L * .22; k++) { const u = r(); P(a[0] + (e[0] - a[0]) * u, k % 3 ? b.h : b.y + (b.h - b.y) * r(), a[1] + (e[1] - a[1]) * u, .34); } } }
    for (const g of D.tyneWay || TYNE_WAY) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P(g[0] + Math.cos(a) * 12, g[1] + 12 + Math.sin(a) * 12, g[2], 1); }
    for (const b of TYNE.bridges) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), v = [...b.K.m.v, ...b.K.b.v]; for (let i = 0; i < 520; i++) { const p = v[Math.floor(r() * v.length)]; P(b.x + p[0] * c - p[2] * s, p[1], b.z + p[0] * s + p[2] * c, .85); } }
  };
}
