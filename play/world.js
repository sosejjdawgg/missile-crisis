// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// Open-air missions: the world, the people in it, and everything that shoots back.
// x right, y up. Missions are laid out in missions.js; nothing here draws.
const SUN = (() => { const az = -1.0, el = .27; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; })();
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const crest = a => { const s = 1 - Math.abs(Math.sin(a)); return s * s; };
// LAND: height of the dunes, where the flat part ends and the dunes begin, and the road's bend (-1: a round flat camp instead of a road).
let LAND = [1, 70, 270, -1];
const roadX = z => LAND[3] * Math.sin(z * .0042);
// The same height formula is written again in GLSL in world-render.js. Change both together.
function ground(x, z) {
  if (!LAND[0]) return 0;
  const m = LAND[0] * (.05 + .95 * smooth(LAND[1], LAND[2], LAND[3] < 0 ? Math.hypot(x, z * .9) : Math.abs(x - roadX(z))));
  return m * (25 * crest(z * .0105 + x * .004 + .8 * Math.sin(x * .006 + 1)) + 8 * crest(z * .022 - x * .027 + Math.sin(z * .011)) + 1.5 * Math.sin(x * .07 + z * .04 + Math.sin(x * .03)));
}
const heading = y => [Math.sin(y), -Math.cos(y)], yawOf = (x, z) => Math.atan2(x, -z);
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const TALL = 2.8; // people are drawn larger than life so that they read from the air
const LOW = 14;      // metres above the land around it: at or below this the missile is lost against the ground
const FORGET = 4;    // seconds out of everyone's sight before they lose you
const AFTER = 3.3;  // seconds to watch what a rocket did before the next one flies
const SMOKE = 960; // billows of smoke in the air at once
// An interceptor: two solid hits kill, one leaves you in pieces. It steers hard until it commits, so the way out is a late, hard
// break (better with a boost), the ground, or something solid in between. One that misses swings round and comes again.
const RAGE = { sams: 3, sam: .4, rate: .4, err: 8, low: 7, hold: 4 }; // the guns while the General is getting away
const SAM = { v: 112, turn: 1.9, commit: 74, late: .12, hit: 10, graze: 5, near: 6.5 };
// Ground lasers. The beam starts on the ground beside your path and burns its way towards where you would be if you flew straight on.
// chase: how fast it closes in, metres a second. a hard turn begun while it charges escapes it.
const LASER = { reach: 340, charge: 1.3, burn: 2.1, rest: 3.2, chase: 33, wise: .9, side: 25, bite: 8, near: 16, wide: 1.45 };
const SAFE = 2.5;  // seconds after a relaunch in which nothing can hurt the missile. It blinks for as long.
const HULL = 14;  // how much the missile can take: a bullet costs 1, flak 2, a rocket 4, an interceptor 5
const FLESH = [.09, .035, .06, .034, .034, .028, .028, .048, .048, .036, .036, .026, .026]; // how thick each bone in people.js is, for a body of height 1
const CARS = { truck: { w: 1, l: 2.3, h: 2.1 }, car: { w: 1, l: 2.4, h: 1.5 }, train: { w: 1.7, l: 9.6, h: 4.2 }, heli: { w: 1.2, l: 3.4, h: 2.4 }, plane: { w: 1.9, l: 9.6, h: 4.6 } };

class World {
  constructor(n, spec) {
    Object.assign(this, spec, { n });
    LAND = spec.land || [1, 70, 270, -1];
    const rnd = this.rnd = rngFrom(4242 + (spec.id ?? n) * 31); this.R = (a, b) => a + rnd() * (b - a);
    this.m = { x: 0, y: 0, z: 1300, yaw: 0, pitch: 0, v: 40, roll: 0 };
    this.x = this.y = this.s = this.vx = this.vy = 0; this.t = 0; this.end = null; this.fuel = 1; this.flare = 0; this.hull = HULL; this.shake = 0; this.flash = 0;
    this.seen = 0; this.seenAt = 0; this.said = []; this.sounds = []; this.bullets = []; this.rockets = []; this.bursts = []; this.puffs = []; this.scars = []; this.clock = 0; this.blast = null; this.intro = 4; this.dinks = 0; this.boost = 2; this.burn = 0; this.boosts = [];
    this.things = []; this.boxes = []; this.people = []; this.trucks = []; this.guns = []; this.birds = []; this.traffic = []; this.door = null; this.fire = null; this.arch = null; this.holes = []; this.falls = []; this.between = 0; this.notes = {};
    this.route = []; this.reachWin = 5.5; this.who ||= 'The red one'; this.cut = { a0: -1, a1: -1.55, d0: 19, d1: 11, h: 1.2 };
    MISSIONS[spec.mission](this); this.battery(); this.solids = []; this.fireballs = []; this.debris = new Debris(7000, 230, (x, z) => this.dug(x, z), (x, y, z) => this.within(x, y, z));
    this.near = Infinity; this.home = { ...this.m }; this.scatterBoosts();
    this.rockets_ = this.rocketCount || this.aims.length; this.aims.forEach(a => { if (a.role === 'hidden') a.found = false; else { a.found = true; if (a.who) a.who.mark = true; } }); this.fired = 1;
  }
  // ---- building blocks used by the missions
  thing(kind, x, z, r, h, yaw = 0, seed = 0) { const o = { kind, x, z, y: ground(x, z), r, h, yaw, seed }; this.things.push(o); return o; }
  box(x, z, w, d, h, o = {}) { const b = { kind: 'box', x, z, w, d, h, y: o.y ?? ground(x, z), style: 'plain', yaw: 0, r: Math.hypot(w, d), ...o }; this.boxes.push(b); return b; }
  person(kind, x, z, o = {}) {
    const R = this.R, p = { kind, x, z, y: 0, yaw: R(0, 6.28), v: 0, vx: 0, vz: 0, ph: R(0, 6.28), run: 0, arms: 0, fall: 0, sit: 0, aim: 0, talk: 0, hands: 0, shiver: 0, head: 0, lean: 0, state: 'idle', wait: 0, know: null, size: R(.92, 1.08), id: this.people.length, dust: 0, look: R(0, .15), brave: this.rnd(), burst: 0, fade: 0, ...o };
    p.temper ??= kind === 1 ? ['stand', 'charge', 'kneel', 'charge', 'stand', 'rocket'][Math.floor(this.rnd() * 6)] : ['run', 'run', 'back', 'cower', 'freeze', 'help', 'hide', 'run'][Math.floor(this.rnd() * 8)]; this.people.push(p); return p;
  }
  circle(x, z, r, k, o) { for (let i = 0; i < k; i++) { const a = i / k * 6.28 + this.R(-.2, .2), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; this.person(o.kind || 0, px, pz, { ...o, yaw: yawOf(x - px, z - pz) }); } }
  wander(k, x0, x1, z0, z1, o = {}) { const R = this.R; for (let i = 0; i < k; i++) { const at = () => [R(x0, x1), R(z0, z1)], a = at(); this.person(o.kind || 0, a[0], a[1], { act: 'walk', way: [a, at(), at()], leg: 0, ...o }); } }
  patrol(k, x, z, rx, rz, o = {}) { for (let i = 0; i < k; i++) { const a = i / k * 6.28, w = [0, .5, 1, .5].map(q => [x + Math.cos(a + q) * rx, z + Math.sin(a + q) * rz]); this.person(1, w[0][0], w[0][1], { act: 'walk', way: w, leg: 0, ...o }); } }
  car(model, x, z, yaw, o = {}) { const c = { model, x, z, y: ground(x, z), yaw, pitch: 0, v: 0, go: false, i: this.trucks.length, load: 0, leg: 0, ...CARS[model], ...o }; this.trucks.push(c); return c; }
  rider(c, side, back, h, o = {}) { return this.person(1, c.x, c.z, { on: c, off: [side, back], up: h, temper: 'stand', ...o }); }
  // Anti-air never stands alone: every gun gets a twin on the nearest free ground, firing out of step with it.
  battery() {
    this.samMax = (this.samMax || 1) * 2;
    for (const g of [...this.guns]) if (g.kind !== 'light' && g.kind !== 'laser' && !g.guard) for (let i = 0; i < 48; i++) {
      const a = i * 2.399 + g.id, d = (g.up === undefined ? 10 : 5.5) + i * .35, x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d, y = g.y - 2.2;
      if (this.guns.some(q => Math.hypot(q.x - x, q.z - z) < 5) || this.things.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 3.5) || (LAND[3] >= 0 && LAND[3] && g.up === undefined && Math.abs(x - roadX(z)) < 11)) continue;
      if (g.up === undefined ? Math.abs(ground(x, z) - y) > 4 || this.inBox(x, y + 1, z, 2.5) || this.trucks.some(q => Math.hypot(q.x - x, q.z - z) < 6) : !this.inBox(x, g.up - 1, z, -1.5)) continue;
      const { kind, up, floor, every, reach } = g; this.gun(kind, x, z, { ...(up !== undefined && { up }), ...(floor !== undefined && { floor }), ...(every && { every }), ...(reach && { reach }), wait: g.wait + (every || (kind === 'sam' ? 6 : .42)) / 2 }); break;
    }
  }
  // Smoke is kept as a ring of round billows. The picture gives each one its lit side, its shadow and its slow swelling.
  billow(x, y, z, r, life, hot = 1, thin = 0) { const S = this.smoke ||= new Float32Array(SMOKE * 8), i = this.smokeAt = ((this.smokeAt ?? -1) + 1) % SMOKE; S.set([x, y, z, r, this.clock, thin ? -life : life, Math.random(), hot], i * 8); this.smokeN = Math.min(SMOKE, (this.smokeN || 0) + 1); }
  gun(kind, x, z, o = {}) { const g = { kind, x, z, y: (o.up ?? ground(x, z)) + 2.2, yaw: this.R(0, 6), pitch: .5, wait: this.R(.5, 3), sweep: this.R(0, 6), id: this.guns.length, ...o }; this.guns.push(g); return g; }

  // A laser on its concrete stand, on the nearest free ground.
  laser(x, z, o = {}) {
    for (let i = 0; i < 40; i++) { const a = i * 2.399, d = i * .9, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (i < 39 && (this.inBox(X, ground(X, Z) + 2, Z, 4) || this.things.some(q => Math.hypot(q.x - X, q.z - Z) < q.r + 4) || this.guns.some(q => Math.hypot(q.x - X, q.z - Z) < 9) || this.trucks.some(q => Math.hypot(q.x - X, q.z - Z) < q.l + 4))) continue; x = X; z = Z; break; }
    this.box(x, z, 1.5, 1.5, 5, { style: 'shed' }); return this.gun('laser', x, z, { up: ground(x, z) + 4.6, dir: [0, 0, -1], len: 0, heat: 0, fire: 0, ...o });
  }
  scald(g, dt, live) {
    const me = this.m, m = this.mark, r = Math.random, dx = m.x - g.x, dy = m.y - g.y, dz = m.z - g.z, d = Math.hypot(dx, dy, dz), cp = Math.cos(m.pitch), [hx, hz] = heading(m.yaw); if (!live || this.safe > 0) { g.heat = g.fire = 0; g.wait = Math.max(g.wait, 1.4); return; }
    if (g.fire <= 0 && !g.heat) { // waiting for a clear look
      const see = this.seen && d < LASER.reach && d > 38 && (this.skim > LOW * .6 || d < 150) && this.clear(g.x, g.y + 1, g.z, m.x, m.y, m.z); if (see) { this.watched = 0; g.yaw = turnTo(g.yaw, yawOf(dx, dz), dt * 2.4); g.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - g.pitch) * Math.min(1, dt * 3); g.wait -= dt; }
      if (see && g.wait < 0 && this.guns.filter(q => q.kind === 'laser' && !q.dead && (q.heat || q.fire > 0)).length < (this.laserMax || 2)) { g.heat = .001; g.s = r() < .5 ? -1 : 1; this.sounds.push('charge'); if (!(this.clock - (this.lased ?? -99) < 9)) { this.lased = this.clock; this.say('A laser is charging. Turn hard.'); } } return; }
    if (g.heat) { g.heat += dt / LASER.charge; const T = Math.max(0, 1 - g.heat) * LASER.charge, x = m.x + hx * cp * m.v * T - hz * g.s * LASER.side, z = m.z + hz * cp * m.v * T + hx * g.s * LASER.side; if (g.heat < .8 || !g.at) g.at = [x, ground(x, z) + .3, z]; if (g.heat >= 1) { g.heat = 0; g.fire = LASER.burn; g.go = [hx * cp * m.v, Math.sin(m.pitch) * m.v, hz * cp * m.v]; this.sounds.push('beam'); this.shake = Math.max(this.shake, 1.2 * Math.max(.2, 1 - d / 400)); } }
    else { g.fire -= dt; { const e = Math.min(1, dt * LASER.wise), w = [hx * cp * m.v, Math.sin(m.pitch) * m.v, hz * cp * m.v]; for (let i = 0; i < 3; i++) { g.go[i] += (w[i] - g.go[i]) * e; g.at[i] += g.go[i] * dt; } } const q = [m.x - g.at[0], m.y - g.at[1], m.z - g.at[2]], l = Math.hypot(...q), s = Math.min(l, (g.blind ? .62 : 1) * LASER.chase * dt); if (l > .01) for (let i = 0; i < 3; i++) g.at[i] += q[i] / l * s; if (g.fire <= 0) { g.fire = 0; g.wait = (g.every || LASER.rest) * (g.blind ? 1.7 : 1) + r(); return; } }
    const v = V.norm([g.at[0] - g.x, g.at[1] - g.y - .5, g.at[2] - g.z]); g.dir = v; g.yaw = yawOf(v[0], v[2]); g.pitch = Math.asin(v[1]); const X = g.x + v[0] * 6.6, Y = g.y + .5 + v[1] * 6.6, Z = g.z + v[2] * 6.6; g.from = [X, Y, Z];
    if (((g.n = (g.n || 0) + 1) & 1) || !g.len) { let k = 0; g.hits = false; for (; k < 430; k += 5) if (this.solid(X + v[0] * k, Y + v[1] * k, Z + v[2] * k)) { g.hits = true; for (let j = 0; j < 4; j++) if (this.solid(X + v[0] * (k - 1.25), Y + v[1] * (k - 1.25), Z + v[2] * (k - 1.25))) k -= 1.25; break; } g.len = Math.max(0, k); }
    if (g.heat) return; const ex = X + v[0] * g.len, ey = Y + v[1] * g.len, ez = Z + v[2] * g.len;
    if (g.hits) { // it burns a line through whatever it touches
      const p = g.last, n = p ? Math.min(14, Math.ceil(Math.hypot(ex - p[0], ey - p[1], ez - p[2]) / .8)) : 1; for (let i = 1; i <= n; i++) { const k = i / n; this.scars.push([p ? p[0] + (ex - p[0]) * k : ex, p ? p[1] + (ey - p[1]) * k : ey, p ? p[2] + (ez - p[2]) * k : ez, this.clock]); } if (this.scars.length > 420) this.scars.splice(0, this.scars.length - 420);
      for (let i = 0; i < 5; i++) this.puff(ex, ey + .2, ez, (r() - .5) * 20, 5 + r() * 18, (r() - .5) * 20, .25 + r() * .6, 2, .9, 1); for (let i = 0; i < 2; i++) this.debris.grit(ex, ey + .2, ez, (r() - .5) * 14, 5 + r() * 12, (r() - .5) * 14, 1, .5 + r() * .5, 1); if (r() < dt * 22) this.billow(ex, ey + .8, ez, 1 + r(), 3.5, 1.8); g.last = [ex, ey, ez];
      if (m !== me && r() < dt * 14) gear.scathe(this, ex, ey, ez, 2.6);
    } else g.last = null;
    this.sear_(g, dt, X, Y, Z, v);
  }
  sear_(g, dt, X, Y, Z, v) { // what the beam does to the rocket itself
    const m = this.m, r = Math.random, [hx, hz] = heading(m.yaw), ox = m.x - X, oy = m.y - Y, oz = m.z - Z, u = Math.max(0, Math.min(g.len, ox * v[0] + oy * v[1] + oz * v[2])), off = Math.hypot(ox - v[0] * u, oy - v[1] * u, oz - v[2] * u); if (off > LASER.near) return;
    const hit = off < LASER.wide, k = hit ? 1 : .55 * (1 - off / LASER.near); if (k > (this.searing || 0)) this.searing = k; this.shake = Math.max(this.shake, hit ? 1.5 : k * .9);
    for (let i = 0, n = hit ? 16 : Math.ceil(k * 9); i < n; i++) { const a = r() * 6.283, w = hit ? .5 : 1 + r() * 3, s = hit ? 10 + r() * 26 : 4 + r() * 9; this.puff(m.x + Math.cos(a) * w, m.y + Math.sin(a) * w, m.z + (r() - .5) * 2, hx * m.v * (hit ? .55 : .8) + Math.cos(a) * s, Math.sin(a) * s + 3, hz * m.v * (hit ? .55 : .8) + (r() - .5) * s, .15 + r() * .5, hit ? 2.4 : 1.3, hit ? 1.1 : .6, 1); }
    if (hit) { this.scorch = 1; if (r() < dt * 30) this.billow(m.x - hx * 2, m.y, m.z - hz * 2, .9 + r() * .8, 3, 2.2); if (r() < .5) this.debris.grit(m.x, m.y, m.z, hx * m.v * .6 + (r() - .5) * 12, 2 + r() * 8, hz * m.v * .6 + (r() - .5) * 12, 1, .5, 1); this.sounds.push('sizzle'); g.bite = (g.bite || 0) + dt * LASER.bite; while (g.bite >= 1 && !this.off) { g.bite--; this.hurt(1, 'laser', g); } } else if (k > .15) this.sounds.push('singe');
  }

  // A gun carried by one vehicle to protect another. It sees low flyers too, and close to its charge it does not miss for long.
  guard(car, charge, kind) { for (const s of kind === 'flak' ? [-4.6, 4.6] : [0]) this.gun(kind, car.x, car.z, { guard: car, charge, at: s, wait: 1 }); }
  escort(g, dt, live) {
    const c = g.guard, m = this.mark, [hx, hz] = heading(c.yaw), q = g.charge; g.x = c.x + hx * g.at; g.z = c.z + hz * g.at; g.y = c.y + 6.7; if (c.wreck) { g.dead = true; g.wreck = 1; return; }
    const dx = m.x - q.x, dy = m.y - q.y - 3, dz = m.z - q.z, d = Math.hypot(dx, dy, dz), ax = m.x - g.x, ay = m.y - g.y, az = m.z - g.z, near = live && d < 330 && !q.wreck; if (!near) { g.yaw += Math.sin(this.clock * .4 + g.id) * dt * .3; return; }
    g.yaw = turnTo(g.yaw, yawOf(ax, az), dt * 6); g.pitch += (Math.max(-.1, Math.atan2(ay, Math.hypot(ax, az))) - g.pitch) * Math.min(1, dt * 6); g.wait -= dt; if (g.wait > 0) return; if (!this.barred && d < 260) { this.barred = true; this.say('The engine is guarded. Take the other cars first.'); }
    if (g.kind === 'sam') { if (d < 230 && this.rockets.filter(k => k.keen).length < 3) { g.wait = d < 120 ? 1 : 1.7; g.pitch = 1.2; this.launch(g.x, g.y + 1.5, g.z, 'sam'); this.rockets[this.rockets.length - 1].keen = true; } return; }
    const kill = d < 58, T = Math.min(.5, Math.hypot(ax, ay, az) / 230), cp = Math.cos(m.pitch), [mx, mz] = heading(m.yaw), r = e => (Math.random() + Math.random() - 1) * e, k = 26 / (d + 1); g.wait = kill ? .1 : .3; // outside the ring it only draws the wall you would have to fly through
    this.bursts.push(kill ? { x: m.x + mx * cp * m.v * T + r(5), y: m.y + Math.sin(m.pitch) * m.v * T + r(4), z: m.z + mz * cp * m.v * T + r(5), t: T, T, hard: 2, lure: m !== this.m, from: [g.x, g.y, g.z] } : { x: q.x + dx * k + r(20), y: q.y + 5 + Math.abs(r(13)), z: q.z - q.v * -T + dz * k + r(16), t: T, T, from: [g.x, g.y, g.z] }); g.kick = 1; if (Math.random() < .6) this.sounds.push('cannon');
    const v = this.aimAt(g.x, g.y, g.z, 230, .01); for (let i = 0; i < 14; i++) { const s = 6 + Math.random() * 34, w = () => (Math.random() - .5) * .5; this.puff(g.x + v[0] * 7, g.y + v[1] * 7 + .7, g.z + v[2] * 7, (v[0] + w()) * s, (v[1] + w()) * s, (v[2] + w()) * s, .07 + Math.random() * .13, 2, 1.5, 1); }
  }

  say(t) { if (t) this.said.push(t); }
  place(c) { return [c.x, c.y + c.h * .62, c.z]; }
  get mark() { return (!this.off && gear?.bait()) || this.m; } // what the enemy takes to be the rocket
  get off() { return !!this.end || this.between > 0 || this.intro > 0 || !!this.lift; } // no missile in the air
  // Something that must be destroyed: a person, or a point with a radius.
  aim(role, name, what, o = {}) { return { role, name, who: Array.isArray(what) || what.model ? null : what, car: what.model ? what : null, at: Array.isArray(what) ? what : null, r: 6, done: false, ...o }; }
  // An errand: snatch an item in flight, then fly it through the drop. It costs no rocket.
  errand(item, at, drop, to, o = {}) { const a = this.aim('hidden', item, [at[0], ground(...at) + 5, at[1]], { errand: true, item: [at[0], ground(...at) + 5, at[1]], first: [at[0], ground(...at) + 5, at[1]], drop, to: [to[0], ground(...to) + 6, to[1]], zone: [at[0], at[1], 70], ...o }); this.circle(to[0], to[1], 5, 5, { act: 'talk', temper: 'clerk', clerk: a, hold: true }); return a; }
  // The jewel: something to fly through, in a place nobody sensible would go. It costs no rocket.
  jewel(at, clue, o = {}) { return this.aim('hidden', 'The jewel', at, { jewel: true, r: 4, zone: [at[0], at[2], 90], clue, ...o }); }
  // A run of hollow rock on the sand, laid where the ground is flattest near x, z.
  tunnel(x, z, r, h, yaw, seed = 1) {
    let best = null; for (let i = 0; i < 40; i++) { const a = i * 2.399, d = i * .9, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, [hx, hz] = heading(yaw); let lo = 1e9, hi = -1e9; for (let k = -1.8; k <= 1.81; k += .15) { const g = ground(X + hx * h * .5 * k, Z + hz * h * .5 * k); if (Math.abs(k) < 1.05) lo = Math.min(lo, g); hi = Math.max(hi, g); } if (!best || hi - lo < best.w) best = { X, Z, w: hi - lo, hi }; }
    const o = this.thing('tunnel', best.X, best.Z, r, h, yaw, seed); o.y = best.hi + r * .5; const [hx, hz] = heading(yaw); this.things = this.things.filter(q => q === o || q.kind !== 'spire' || [-60, -45, -30, -15, 0, 15, 30, 45, 60].every(d => Math.hypot(q.x - o.x - hx * d, q.z - o.z - hz * d) > q.r * 1.4 + r + 1)); return o;
  }
  // Whatever a lost rocket was carrying comes down in the open: the nearest spot that can be flown through from several sides.
  settle(x, z) {
    for (let d = 0; d < 150; d += 7) for (let k = 0; k < (d ? 12 : 1); k++) {
      const X = x + Math.cos(k * .5236 + d) * d, Z = z + Math.sin(k * .5236 + d) * d, Y = ground(X, Z) + 5; if (this.solid(X, Y, Z)) continue; let open = 0;
      for (let i = 0; i < 16; i++) { const c = Math.cos(i * .3927), s = Math.sin(i * .3927); let free = 1; for (let q = 2; q < 46 && free; q += 2) if (this.solid(X + c * q, Y + q * .12, Z + s * q)) free = 0; open += free; } if (open > 5) return [X, Y, Z];
    } return null;
  }
  // Where to look for something not found yet: the ring from the map, or its vehicle if that has driven off.
  hunch(a) { const g = a.moves ? this.spot(a) : a.zone; return a.moves ? [g[0], g[1] + 6, g[2]] : [g[0], ground(g[0], g[1]) + 4, g[1]]; }
  known() { return this.aims.filter(a => !a.done && a.found); }
  spot(a) { if (a.errand) return a.carry ? a.to : a.item; if (a.at) return a.at; if (a.car) return this.place(a.car); const p = a.who; return p.state === 'ride' ? this.place(p.seat) : [p.x, p.y + 1.7, p.z]; }
  get cleared() { return this.aims.every(a => a.done || a.role === 'hidden'); } // enough to go on: the hidden one is a bonus
  quit() { if (this.end || !this.cleared) return; const m = this.m; this.between = 0; this.end = 'won'; this.blast ||= { x: m.x, y: m.y, z: m.z, t: 0, quiet: true }; }
  todo() { return this.aims.filter(a => !a.done); }
  goal() { // the red light nearest to where the missile is heading
    const m = this.m, [hx, hz] = heading(m.yaw); let best = null, bd = 1e9; this.goalAim = null; for (const a of this.known()) { const g = this.spot(a), dx = g[0] - m.x, dz = g[2] - m.z, d = Math.hypot(dx, g[1] - m.y, dz) * (1.7 - (dx * hx + dz * hz) / (Math.hypot(dx, dz) + 1)); if (d < bd) { bd = d; best = g; this.goalAim = a; } }
    if (!best) { const h = this.todo()[0]; if (h?.zone) best = this.hunch(h); } if (best) this.lastGoal = best; return best || this.lastGoal || [0, 0, 0];
  }
  glows() { // every red light in the world. Focus dims the false ones.
    const out = this.known().map(a => [...this.spot(a), 1, a]); for (const d of this.doubles || []) { if (d.fade || d.wreck) continue; const g = d.model ? this.place(d) : [d.x, d.y + 1.7, d.z]; out.push([...g, 1 - .93 * this.flare, null]); } return out;
  }
  seek() { // the hidden target shows itself up close, or from farther off through Focus
    const m = this.m, [hx, hz] = heading(m.yaw); for (const a of this.aims) if (!a.found && !a.done) { const g = this.spot(a), dx = g[0] - m.x, dy = g[1] - m.y, dz = g[2] - m.z, d = Math.hypot(dx, dy, dz); if (d < (this.flare > .5 ? 420 : 110) && (dx * hx + dz * hz) / d > .8 && this.clear(m.x, m.y, m.z, g[0], g[1] + 1, g[2])) this.reveal(a); }
  }
  reveal(a) { a.found = true; if (a.who) a.who.mark = true; this.say('There. ' + a.name + '.'); this.sounds.push('found'); }
  left() { const g = this.goal(); return Math.hypot(g[0] - this.m.x, g[1] - this.m.y, g[2] - this.m.z); }
  dug(x, z) { // the ground with its craters. The shader digs the same shape.
    const g = ground(x, z); let y = g; for (const h of this.holes) { const d = Math.hypot(x - h.x, z - h.z) / h.r; if (d < 1.9 && Math.abs(h.y - g) < h.r) y += h.r * (-.42 * (1 - smooth(0, 1.1, d)) + .13 * Math.exp(-(((d - 1.2) / .22) ** 2))); } return y;
  }
  within(x, y, z) { // which way is out of the wall this point has entered
    for (const b of this.solids) { if (b.broken) continue; const w = b.w || b.r, e = b.d || b.r, dx = x - b.x, dz = z - b.z, px = w - Math.abs(dx), pz = e - Math.abs(dz), top = b.y + b.h - y, low = y - b.y; if (px < 0 || pz < 0 || top < 0 || low < 0 || this.holed(x, y, z)) continue; const m = Math.min(px, pz, top, low + .4); return m === top ? [0, 1, 0, top] : m === px ? [Math.sign(dx), 0, 0, px] : m === pz ? [0, 0, Math.sign(dz), pz] : [0, -1, 0, low]; } return null;
  }
  // What the blast tears out of whatever it struck, thrown back the way the missile came and out of the far side.
  rubble(x, y, z, R, main) {
    this.solids = [...this.boxes.filter(b => b.style !== 'rail'), ...this.things.filter(o => o.kind === 'pillar')].filter(b => Math.abs(b.x - x) < (b.w || b.r) + 55 && Math.abs(b.z - z) < (b.d || b.r) + 55); const k = (main ? 1 : .6) * (this.rich ?? 1);
    let wall = null, near = R * .6; for (const b of this.solids) { const dx = Math.abs(x - b.x) - (b.w || b.r), dz = Math.abs(z - b.z) - (b.d || b.r), dy = Math.max(b.y - y, y - b.y - b.h), d = Math.max(dx, dz, dy); if (d < near) { near = d; wall = dy > Math.max(dx, dz) ? [0, y > b.y + b.h / 2 ? 1 : -1, 0] : dx > dz ? [Math.sign(x - b.x), 0, 0] : [0, 0, Math.sign(z - b.z)]; } }
    if (wall) { const [a, b, c] = wall; this.debris.burst(x + a, y + b, z + c, R, k * .75, wall, 1.1); this.debris.burst(x - a * 3, y - b, z - c * 3, R, k * .3, [-a, .2, -c], 1.1); } if (!wall || y - ground(x, z) < R * .5) this.debris.burst(x, y, z, R, wall ? k * .3 : k, null, .8);
    this.fireballs.push({ x, y, z, R, t: 0 }); if (this.fireballs.length > 6) this.fireballs.shift();
  }
  holed(x, y, z) { for (const h of this.holes) if (Math.hypot(x - h.x, y - h.y, z - h.z) < h.r * .9) return true; return false; }
  inBox(x, y, z, e = 0) { for (const b of this.boxes) if (!b.broken && Math.abs(x - b.x) < b.w + e && Math.abs(z - b.z) < b.d + e && y > b.y - e && y < b.y + b.h + e && !(this.holes.length && this.holed(x, y, z))) return b; return null; }
  clear(ax, ay, az, bx, by, bz) { const n = this.boxes.length ? 22 : 9, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz), some = this.boxes.some(b => b.x + b.w > x0 && b.x - b.w < x1 && b.z + b.d > z0 && b.z - b.d < z1); for (let i = 1; i < n; i++) { const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k; if (ground(x, z) > y || (some && this.inBox(x, y, z, -.4))) return false; } return true; }
  puff(x, y, z, vx, vy, vz, life, lum, size, kind = 0) { if (this.puffs.length < 1500) this.puffs.push({ x, y, z, vx, vy, vz, life, max: life, lum, size, kind }); }
  sparks(x, y, z, n, s, up = 6) { const r = () => Math.random() - .5; for (let i = 0; i < n; i++) this.puff(x, y, z, r() * s, Math.random() * up, r() * s, .25 + Math.random() * .5, 1.5, .75, 2); }

  steer(m, ix, iy, dt) { // pure flight, also used by the test pilot
    m.sx += (ix - m.sx) * Math.min(1, dt * 7); m.sy += (iy - m.sy) * Math.min(1, dt * 7);
    m.v += ((this.speed * (1 + .75 * (m.b || 0)) - 14 * m.pitch) - m.v) * Math.min(1, dt * (1.2 + 3.5 * (m.b || 0))); if (m === this.m) thrown(this, this, m, this.speed - 14 * m.pitch, dt);
    m.yaw += m.sx * 1.35 * dt; m.pitch += (m.sy * .8 - m.pitch) * Math.min(1, dt * 3.2); m.roll += (-m.sx * .75 - m.roll) * Math.min(1, dt * 6);
    const c = Math.cos(m.pitch), [hx, hz] = heading(m.yaw); m.x += hx * c * m.v * dt; m.y += Math.sin(m.pitch) * m.v * dt; m.z += hz * c * m.v * dt;
  }
  // Boost rings hang along the way to the targets, low enough to stay under the interceptors.
  scatterBoosts() {
    const far = Math.min(...this.aims.map(a => this.spot(a)[2])), moving = this.aims.some(a => a.car || a.who?.state === 'ride'), end = moving ? far - 1700 : far + 70, city = !LAND[0], T = this.spot(this.aims[0]), side = i => (i % 2 ? 1 : -1);
    for (let z = this.home.z - 150, i = 0; z > end; z -= 165, i++) for (let k = 0; k < 14; k++) { const q = (this.home.z - z) / (this.home.z - far), x = LAND[3] >= 0 ? roadX(z) + side(i) * this.R(5, 17) : this.home.x + (T[0] - this.home.x) * q + side(i) * this.R(2, city ? 14 : 24), y = city ? 60 + (T[1] - 60) * Math.min(1, q * 1.1) + this.R(-6, 6) : ground(x, z) + this.R(6.5, 8.5); let free = true; for (const dz of [-14, 0, 14]) for (const d of [-5, 0, 5]) if (this.solid(x + d, y, z + dz) || (!dz && this.solid(x, y + Math.max(-4, d), z))) free = false; if (free) { this.boosts.push({ x, y, z, got: false }); break; } }
  }
  step(dt, input) {
    this.clock += dt; const m = this.m, r = Math.random; m.sx ??= 0; m.sy ??= 0;
    this.sear = (this.sear || 0) + ((this.searing || 0) - (this.sear || 0)) * Math.min(1, dt * (this.searing ? 16 : 4)); this.searing = 0; this.scorch = Math.max(0, (this.scorch || 0) - dt / 5); while (this.scars.length && this.clock - this.scars[0][3] > 7) this.scars.shift();
    if (!this.lift) this.tempest(dt); if (this.between > 0) this.aftermath(dt); if (this.lift) this.ascend_(dt);
    else if (!this.off) {
      if (input.boost) { input.boost = false; if (this.boost > 0 && this.burn < .2) { this.boost--; this.burn = BOOST; this.shake = Math.max(this.shake, .5); this.sounds.push('boost'); } }
      this.burn = Math.max(0, this.burn - dt); m.b = (m.b || 0) + ((this.burn > 0 ? 1 : 0) - (m.b || 0)) * Math.min(1, dt * 8);
      for (const q of this.boosts) if (!q.got && Math.abs(q.z - m.z) < 12 && Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z) < 5.2) { q.got = true; this.boost = Math.min(3, this.boost + 1); this.sounds.push('pick'); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, [hx, hz] = heading(m.yaw); this.puff(q.x + Math.cos(a) * 4, q.y + Math.sin(a) * 4, q.z, hx * m.v * .8 - Math.cos(a) * 5, -Math.sin(a) * 5, hz * m.v * .8, .3 + Math.random() * .5, 1.5, .9); } }
      this.t += dt; const mag = Math.max(1, Math.hypot(input.x, input.y)); this.steer(m, input.x / mag, input.y / mag, dt); this.vx = m.sx; this.vy = m.sy;
      if (this.hull < 6) { m.yaw += Math.sin(this.t * 9) * .035 * (6 - this.hull) * dt; if (r() < dt * (7 - this.hull) * 7) this.sparks(m.x, m.y, m.z, 1, 9, 5); } // a battered missile shudders and sheds sparks
      if (this.door && this.seen && !this.door.stuck && this.door.time) this.door.k = Math.min(1, this.door.k + dt / this.door.time);
      this.seek(); this.shield(dt); this.collide();
    }
    if (this.blast) this.blast.t += dt; for (const b of this.fireballs) b.t += dt; for (const h of this.holes) { h.t += dt; if (h.r > 5 && h.t < 26 && r() < dt * 26 * (1 - h.t / 28)) { const a = r() * 6.28, w = h.r * .5 * r(); this.puff(h.x + Math.cos(a) * w, ground(h.x, h.z) > h.y - h.r ? ground(h.x, h.z) : h.y, h.z + Math.sin(a) * w, 1 + r(), 5 + r() * 4, r() - .5, 2.5 + r() * 2.5, .9, 1.9, r() < .12 ? 1 : 0); } } this.collapse(dt);
    this.truce = Math.max(0, (this.truce || 0) - dt); for (const a of this.aims) if (a.fell) { a.fell.t += dt; a.fell.y = Math.max(ground(a.fell.x, a.fell.z) + .7, a.fell.y - (a.fell.t < .5 ? 2 : 3.2) * dt); }
    if (!this.told && !this.seen && !this.off) { const p = this.people.find(p => p.post && p.know === null && p.state === 'idle'); if (p) { const d = Math.hypot(p.x - m.x, p.z - m.z), [hx, hz] = heading(m.yaw); if (d < 300 && (p.x - m.x) * hx + (p.z - m.z) * hz > 0) { this.told = true; this.say('An outpost ahead. Stay low and go wide of it.'); } } }
    this.doubt = Math.max(0, (this.doubt || 0) - dt * 1.1); this.watched = (this.watched || 0) + dt;
    this.flash *= Math.exp(-dt * 9); this.full = Math.max(0, (this.full || 0) - dt); this.move(dt); this.shots(dt); this.air(dt); this.drive(dt); if (this.rockets.some(k => k.kind === 'sam')) this.watched = Math.min(this.watched, 1);
    if (this.seen && !this.off && this.watched > FORGET) { this.seen = 0; for (const p of this.people) p.doubt = 0; const early = this.radio > 0; if (early || !this.muted) this.radio = 0; this.full = 0; for (const g of this.guns) g.order = undefined; this.say(early ? 'They lost you before they could call it in.' : 'They have lost you. Stay low.'); this.sounds.push('lost'); } this.flock(dt);
    for (const p of this.puffs) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = Math.exp(-dt * (p.kind === 2 ? 1.1 : 2)); p.vx *= q; p.vz *= q; p.vy = p.kind === 2 ? p.vy - 12 * dt : p.vy * q; if (p.kind === 2) { const g = ground(p.x, p.z) + .1; if (p.y < g) { p.y = g; p.vy *= -.25; } } }
    this.puffs = this.puffs.filter(p => p.life > 0); this.shake *= Math.exp(-dt * 6);
    if (this.pierce) for (const l of [this.panes, this.hits]) for (const q of l) if (q.t !== undefined) q.t += dt; if (this.script && this.intro <= 0 && !this.end) { this.dt_ = dt; this.script(this, dt); }
  }
  solid(x, y, z) { // roughly what stands at this point: used to plan, place and find a way. What the missile really hits is decided in strike().
    if (y < ground(x, z) + .35) return 'sand';
    for (const o of this.things) {
      if (o.tip || o.broken) continue;
      if (o.kind === 'tunnel') { const [a, , b, , , , , , ] = axes(o.yaw), dx = x - o.x, dz = z - o.z, l = dx * -b + dz * a, d = Math.hypot(dx * a + dz * b, y - o.y); if (Math.abs(l) < o.h / 2 + .5 && d > o.r - .7 && d < o.r + 3.6) return 'rock'; continue; }
      if (o.kind === 'mesa' || o.kind === 'spire') { const d = Math.hypot(o.x - x, o.z - z), k = (y - o.y) / o.h; if (k < 1 && d < o.r * (1.02 - .42 * Math.max(0, k)) + .3 && !this.holed(x, y, z)) return 'rock'; }
      else if (o.kind === 'pillar') { if (Math.hypot(o.x - x, o.z - z) < o.r + .3 && y < o.y + o.h) return 'wall'; }
      else if (Math.hypot(o.x - x, o.z - z) < o.r * (o.kind === 'tower' || o.kind === 'mast' ? 1 : .75) && y < o.y + o.h && (o.kind !== 'mast' || y < o.y + 8 || Math.hypot(o.x - x, o.z - z) < 1.4)) return o.kind === 'crate' ? 'sand' : o.kind;
    }
    const b = this.inBox(x, y, z, .3); if (b) return b.name || 'wall';
    const D = this.door; if (D && !D.broken && !this.holed(x, y, z) && Math.abs(x - D.x) < D.w && Math.abs(z - D.z) < 1 && y < D.y + D.h && y > D.y + D.h * (1 - D.k) - .3) return 'door';
    const A = this.arch; if (A && !A.broken) { const k = (x - A.a[0]) / (A.b[0] - A.a[0]); if (k > 0 && k < 1 && Math.hypot(y - A.a[1] - (A.b[1] - A.a[1]) * k - Math.sin(k * 3.14) * 5, z - A.a[2]) < A.r * .9) return 'rock'; }
    return null;
  }
  touches(c, x, y, z, e) { const [hx, hz] = heading(c.yaw), dx = x - c.x, dz = z - c.z; return Math.abs(dx * hx + dz * hz) < c.l + e && Math.abs(dx * -hz + dz * hx) < c.w + e && y > c.y - e && y < c.y + c.h + e; }
  // What the missile touches right now, tested along its whole length against the very shapes that are drawn.
  strike() {
    const m = this.m, [hx, hz] = heading(m.yaw), c = Math.cos(m.pitch), d = Math.sin(m.pitch), n = 9, P = this.spine ||= new Float32Array(27), Q = this.spineL ||= new Float32Array(27); this.struck = null;
    for (let i = 0; i < n; i++) { const k = -1.1 + i * .37; P[i * 3] = m.x + hx * c * k; P[i * 3 + 1] = m.y + d * k; P[i * 3 + 2] = m.z + hz * c * k; }
    if (m.y < ground(m.x, m.z) + .35) return 'sand';
    const on = (mesh, x, y, z, k, yaw, pit = 0) => { const h = bake(mesh); if (Math.hypot(m.x - x, m.z - z) > h.far * k + 3 || (!pit && (m.y - y > h.hi * k + 2 || m.y - y < h.lo * k - 2))) return false; const i = strikes(mesh, local(P, n, x, y, z, k, axes(yaw, pit), Q), n, REACH / k); return i >= 0 && !(this.holes.length && this.holed(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); };
    for (const o of this.things) if (!o.tip && !o.broken && on(thingMesh(o), o.x, o.y, o.z, 1, o.kind === 'mesa' ? 0 : o.yaw)) { this.struck = o; return ['mesa', 'spire', 'tunnel'].includes(o.kind) ? 'rock' : o.kind; }
    const A = this.arch; if (A && !A.broken && on(archMesh(A), 0, 0, A.a[2], 1, 0)) return 'rock';
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], b = this.inBox(x, y, z, REACH); if (b) return b.name || 'wall'; const D = this.door; if (D && !D.broken && Math.abs(x - D.x) < D.w && Math.abs(z - D.z) < .45 && y < D.y + D.h && y > D.y + D.h * (1 - D.k) - REACH && !this.holed(x, y, z)) return 'door'; }
    for (const g of this.guns) if (Math.abs(g.x - m.x) < 11 && Math.abs(g.z - m.z) < 11) { const k = (g.kick || 0) * 1.7; if (on(modelMesh('base'), g.x, g.y, g.z, 1.5, 0) || on(modelMesh(g.kind), g.x - Math.sin(g.yaw) * k, g.y, g.z + Math.cos(g.yaw) * k, g.kind === 'light' ? 1.2 : 1.65, g.yaw, g.pitch || .001)) { this.struck = g; return 'gun'; } }
    for (const c of this.trucks) if (Math.abs(c.x - m.x) < 13 && Math.abs(c.z - m.z) < 13 && !(c.fling && c.fling.h > 0)) {
      const blades = c.model === 'heli' && !c.wreck && Math.abs(m.y - c.y - 2.9) < .4 && Math.hypot(m.x - c.x, m.z - c.z) < 5.6;
      if (blades || on(modelMesh(c.tank ? 'tank' : c.model), c.x, c.y, c.z, 1, c.yaw, c.pitch || .001)) return this.todo().some(a => a.car === c || (a.who?.state === 'ride' && a.who.seat === c)) ? 'target' : c.double ? 'double' : c.model === 'heli' ? 'heli' : c.model === 'train' ? 'train' : 'truck'; }
    for (const p of this.people) if (p.state !== 'ride' && p.state !== 'gone' && Math.abs(p.x - m.x) < 4 && Math.abs(p.z - m.z) < 4 && this.limbs(p, P, n)) return this.todo().some(a => a.who === p) ? 'target' : 'other';
    return null;
  }
  // A person is made of rods: trunk, head, arms, thighs, shins and feet, wherever they are at this moment.
  limbs(p, P, n) {
    const S = TALL * p.size, g = p.rig, near = (a, b, r) => { for (let i = 0; i < n * 3; i += 3) if (offRod(P[i], P[i + 1], P[i + 2], ...a, ...b) < r + REACH) return true; return false; };
    if (g && g.age) { const J = g.J, x = p.x - g.ox, y = p.y - g.oy, z = p.z - g.oz, k = g.rag > 0 ? 0 : 1, at = i => [J[i * 3] + x * k, J[i * 3 + 1] + y * k, J[i * 3 + 2] + z * k]; for (let i = 0; i < BONES.length; i++) if (near(at(BONES[i][0]), at(BONES[i][1]), S * FLESH[i])) return true; return false; }
    const [hx, hz] = heading(p.yaw), at = (s, y, f) => [p.x + (hx * f - hz * s) * S, p.y + y * S, p.z + (hz * f + hx * s) * S];
    if (p.kind === 3) { if (near(at(0, .6, -.42), at(0, .62, .4), S * .15) || near(at(0, .62, -.16), at(0, .92, -.02), S * .1) || near(at(0, .6, .36), at(0, .72, .66), S * .07) || near(at(0, .7, .62), at(0, 1.02, .7), S * .055) || near(at(0, 1.03, .66), at(0, .98, .9), S * .045)) return true; for (const s of [-.09, .09]) for (const f of [-.34, .32]) if (near(at(s, .52, f), at(s, 0, f), S * .042)) return true; return false; }
    if (p.fall > .5) return near(at(0, .06, -.5), at(0, .06, .5), S * .08); const low = p.sit > .5 ? .36 : 0;
    if (near(at(0, .55 - low, 0), at(0, .84 - low, 0), S * .09) || near(at(0, .9 - low, 0), at(0, .97 - low, 0), S * .06)) return true; for (const s of [-1, 1]) if (near(at(s * .052, .5 - low, 0), at(s * .055, .02, low), S * .04) || near(at(s * .11, .8 - low, 0), at(s * .12, .5 - low, 0), S * .03)) return true; return false;
  }
  collide() {
    const m = this.m; let hit = null; if (this.pierce) this.passing();
    for (const a of this.todo()) if (a.errand && a.found) { const g = this.spot(a), d = Math.hypot(g[0] - m.x, g[1] - m.y, g[2] - m.z);
      if (!a.carry && d < 8) { a.carry = true; this.say(a.got); this.sounds.push('found'); } else if (a.carry && d < 11) { a.carry = false; a.done = true; a.fell = { x: m.x, y: m.y, z: m.z, t: 0 }; this.truce = 7; this.say(a.thanks); this.sounds.push('band'); if (!this.todo().length) { this.end = 'won'; this.blast = { x: m.x, y: m.y, z: m.z, t: 0, quiet: true }; return; } } }
    for (const a of this.todo()) if (a.jewel) { const [x, y, z] = a.at; if (Math.hypot(x - m.x, y - m.y, z - m.z) < a.r) { a.done = a.found = a.shown = true; this.say('The jewel is yours.'); this.sounds.push('jewel'); const [hx, hz] = heading(m.yaw); for (let i = 0; i < 220; i++) { const b = i * 2.399, u = 1 - i / 110, q = Math.sqrt(1 - u * u), s = 6 + Math.random() * 16; this.puff(x, y, z, Math.cos(b) * q * s + hx * m.v * .8, u * s, Math.sin(b) * q * s + hz * m.v * .8, .5 + Math.random() * .9, 1.7, .9, 1); } if (!this.todo().length) { this.end = 'won'; this.blast = { x: m.x, y: m.y, z: m.z, t: 0, quiet: true }; return; } } }
    for (const a of this.todo()) { if (a.errand || a.jewel || a.hole) continue; const g = this.spot(a); if (a.who?.state === 'ride' ? this.touches(a.who.seat, m.x, m.y, m.z, .5) : a.car ? this.touches(a.car, m.x, m.y, m.z, .5) : Math.hypot(g[0] - m.x, g[1] - m.y, g[2] - m.z) < (a.at ? Math.min(3, a.r) : 2.2)) hit = 'target'; }
    hit ||= this.strike(); if (hit && hit !== 'target' && (this.safe > 0 || gear?.saves(this, hit))) hit = null;
    if (!hit && this.left() > (this.range || 1900) && this.known().every(a => { const g = this.spot(a); return Math.hypot(g[0] - m.x, g[2] - m.z) > (this.range || 1900); })) hit = 'lost';
    if (hit) this.explode(hit);
  }
  // A tower with a way through it: the glass goes, the target goes, and the rocket flies on. It counts once the rocket is out again.
  passing() {
    const m = this.m, was = this.wasZ ?? m.z, r = Math.random; this.wasZ = m.z; if (Math.abs(was - m.z) > 20) return;
    for (const p of this.panes) if (p.t === undefined && (was - p.z) * (m.z - p.z) <= 0 && Math.abs(m.x - p.x) < p.w && m.y > p.y && m.y < p.y + p.h) { p.t = 0; p.at = [m.x, m.y]; p.v = Math.sign(m.z - was) * m.v; this.sounds.push('glass', 'crunch'); this.shake = Math.max(this.shake, 1.5); this.flash = Math.min(1.4, this.flash + .4); }
    for (const a of this.aims) if (a.hole && !a.done) { const h = a.hole, d = m.z - h.z, p = a.who;
      if (!a.hit && Math.abs(d) < 1.5 && Math.abs(m.x - h.x) < h.w && m.y > h.y && m.y < h.y + h.h) { a.hit = true; p.fade = .001; p.state = 'gone'; this.hits.push({ x: p.x, y: h.y, z: p.z, v: Math.sign(m.z - was) * m.v, t: 0 }); this.sounds.push('boom', 'strike'); this.shake = Math.max(this.shake, 2.8); this.flash = 1.4; this.burn = Math.max(this.burn, .6); this.safe = Math.max(this.safe || 0, .4); for (let i = 0; i < 160; i++) { const b = r() * 6.283, u = r() * 2 - 1, q = Math.sqrt(1 - u * u), s = 6 + r() * 22; this.puff(p.x, h.y + 2.4, p.z, Math.cos(b) * q * s, u * s, Math.sin(b) * q * s + Math.sign(m.z - was) * m.v * .5 * r(), .4 + r() * .9, 1.6, .9, 1); } }
      if (a.hit && Math.abs(d) > h.d + 1) { a.shown = true; this.fulfil(a); if (!this.cleared) this.sounds.push('found'); } }
  }
  finale_() { // the last one is down: look back at the tower as it goes up
    const a = this.aims.filter(a => a.hole).at(-1), h = a.hole; a.shown = false; this.why = 'target'; this.rocketsLeft = this.rockets_ - this.fired; this.between = AFTER; this.blastAt(h.x, h.y + h.h / 2, h.z, 12, true); for (const b of this.boxes) if (!b.broken && b.x === h.x && b.z === h.z && b.y > h.y) this.bring(b, h.x, h.y + h.h, h.z + 14); this.linger();
  }
  explode(why) { // this rocket is spent. What it did is judged a moment later, once things have finished falling.
    const m = this.m; this.why = why; this.between = AFTER; this.rocketsLeft = this.rockets_ - this.fired;
    for (const a of this.aims) if (a.carry) { a.carry = false; a.item = this.settle(m.x, m.z) || a.first; this.say(a.dropped); }
    if (why === 'lost') { this.end = this.cleared ? 'won' : why; this.blast = { x: m.x, y: m.y, z: m.z, t: 0, quiet: true }; return; }
    this.blastAt(m.x, Math.max(m.y, ground(m.x, m.z) + .4), m.z, this.power || 9, true); this.linger();
  }
  linger() { // a target that has just gone is worth a longer look
    const a = this.aims.find(a => a.done && !a.shown && !a.errand); if (!a || !this.blast || this.blast.quiet) return; for (const b of this.aims) if (b.done) b.shown = true; this.scene ||= new Wreck(this, a.name);
  }
  aftermath(dt) {
    this.linger(); if (this.scene) { this.scene.step(dt); if (this.scene.on && !this.scene.over) return; } const left = this.pierce && this.cleared ? 0 : this.todo().length; this.between -= dt; if (!left && (this.blast.t > .9 || this.scene?.over)) { this.end = 'won'; this.between = 0; return; }
    if (this.between > 0) return; this.between = 0;
    if (this.rocketsLeft >= (this.pierce ? 1 : Math.max(1, this.todo().filter(a => a.role !== 'hidden').length))) { // the next rocket is already in the air
      this.scene?.clear(); this.fired++; Object.assign(this.m, this.home, { v: 44, roll: 0, sx: 0, sy: 0, pitch: 0 }, typeof this.again === 'function' ? this.again(this) : this.again || {}); this.m.y = this.again?.y ?? ground(this.m.x, this.m.z) + 16; const g = this.goal(); if (this.again?.yaw === undefined) this.m.yaw = yawOf(g[0] - this.m.x, g[2] - this.m.z); this.hull = HULL; this.fuel = 1; this.full = 0; if (!this.muted) this.radio = 0; for (const g of this.guns) g.order = undefined; this.boost = Math.max(2, this.boost); this.burn = this.m.b = 0; this.boosts.forEach(q => q.got = false); this.reenter(); this.near = Infinity; this.launched = true; this.slow = 0; this.say((this.fired === 2 ? 'Second rocket. ' : 'Last rocket. ') + (this.known().length ? this.known().map(a => a.name).join(', ') + '.' : (this.todo().some(a => a.jewel) ? 'Find the jewel.' : 'Find the hidden one.')));
    } else if (!this.cleared && gear?.canRise('')) this.raise_(); else this.end = this.cleared ? 'won' : 'short';
  }
  // The last rocket gets up from where it fell.
  raise_() {
    const m = this.m, b = this.blast; gear.risen = true; gear.fresh(); this.scene?.clear(); const from = [b.x, b.y, b.z], yaw = m.yaw; Object.assign(m, { v: 44, roll: 0, sx: 0, sy: 0, pitch: 0, yaw }); m.x = b.x; m.z = b.z; m.y = Math.max(ground(m.x, m.z) + 16, this.again?.y ? Math.min(this.again.y, b.y + 16) : 0);
    this.hull = HULL; this.fuel = 1; this.full = 0; if (!this.muted) this.radio = 0; for (const g of this.guns) g.order = undefined; this.boost = Math.max(2, this.boost); this.reenter(); this.near = Infinity; this.launched = true; this.slow = 0; this.lift = { t: 0, from, y0: Math.min(m.y, b.y + 1.5), y1: m.y }; m.y = this.lift.y0; this.sounds.push('ascend');
  }
  ascend_(dt) { const k = this.lift, m = this.m; k.t += dt; const u = Math.min(1, k.t / RISE.up); m.y = k.y0 + (k.y1 - k.y0) * smooth(0, .9, u); m.sx = m.sy = 0; this.shake = Math.max(this.shake, .25 + .5 * u); this.warn = 1e9; if (u >= 1) { this.lift = null; this.safe = SAFE; this.burn = BOOST; m.v = this.speed * 1.5; this.shake = 2.4; this.sounds.push('boost', 'risen'); } }

  // Back in the air after a loss: a stretch of open sky ahead, nothing already on its way, and a moment in which nothing can hurt.
  reenter() {
    const m = this.m, x0 = m.x, z0 = m.z, y0 = m.y - ground(m.x, m.z), g = this.goal(), roof = this.again?.y; let best = null, far = -1; this.safe = SAFE; this.bullets = []; this.rockets = []; this.bursts = []; m.b = this.burn = 0; this.sear = this.scorch = 0;
    for (const side of [0, 1, -1, 2, -2, 3, -3, 4, -4]) for (const back of [0, 40]) {
      const [cx, cz] = heading(m.yaw), x = x0 - cz * side * 11 - cx * back, z = z0 + cx * side * 11 - cz * back, yaw = this.again?.yaw ?? yawOf(g[0] - x, g[2] - z), [hx, hz] = heading(yaw), y = roof ?? ground(x, z) + y0; let run = 0;
      for (let d = 0; d <= 210; d += 3) { const X = x + hx * d, Z = z + hz * d, Y = roof ?? Math.max(y, ground(X, Z) + 9); if ([[0, 0], [2.5, 0], [-2.5, 0], [0, 2], [0, -2]].some(([s, u]) => this.solid(X - hz * s, Y + u, Z + hx * s)) || this.trucks.some(c => Math.hypot(c.x - X, c.z - Z) < c.l + 3 && Y < c.y + c.h + 3 && Y > c.y - 3)) break; run = d; }
      if (run > far + 6) { far = run; best = { x, z, y, yaw }; } if (far >= 207) break;
    }
    Object.assign(m, best);
  }
  shield(dt) { // while it lasts, the ground pushes back instead of killing, and it does not run out inside something
    if (!(this.safe > 0)) return; const m = this.m, g = ground(m.x, m.z) + 2.2; if (m.y < g) { m.y = g; m.pitch = Math.max(m.pitch, 0); } this.safe -= dt; if (this.safe <= 0) this.safe = this.held !== 0 && (this.solid(m.x, m.y, m.z) || this.strike()) && (this.held = (this.held ?? 3) - .2) > 0 ? .2 : 0; if (!this.safe) this.held = undefined;
  }

  // ---- destruction. A blast opens a hole in walls and sand, brings down what stood on it, and sets off fuel.
  blastAt(x, y, z, R, main) {
    const r = Math.random; this.direct = !!main; if (main || !this.blast || this.blast.t > 1) this.blast = { x, y, z, t: 0 }; this.shake = Math.max(this.shake, main ? 4.2 : 2.6); this.sounds.push('boom');
    if (this.holes.length > 19) this.holes.splice(this.holes.findIndex(h => h.r < 5) > -1 ? this.holes.findIndex(h => h.r < 5) : 0, 1); this.holes.push({ x, y, z, r: R * .78, t: 0 });
    this.rubble(x, y, z, R, main); const n = main ? 420 : 240; for (let i = 0; i < n; i++) { const a = r() * 6.283, e = Math.pow(r(), 1.6) * 1.5, s = (6 + r() * r() * 46) * R / 9, low = i % 3 === 0; this.puff(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s * (low ? .15 : .8) + 2, Math.sin(a) * Math.cos(e) * s, .7 + r() * 2.6, low ? .5 : 1.4, low ? 1.1 : .9, low ? 0 : 2); }
    for (const o of this.things) if (!o.tip && !o.broken && o.kind !== 'mesa' && o.kind !== 'tunnel') {
      const d = Math.hypot(o.x - x, o.z - z) - o.r, tall = o.y + o.h; if (d > R * (o.kind === 'spire' ? .45 : .7) || y > tall + R * .6) continue; const dx = o.x - x, dz = o.z - z, l = Math.hypot(dx, dz) || 1;
      if (o.kind === 'fuel') { o.broken = { x, y, z, t: 0 }; this.falls.push({ t: .16 + r() * .22, fuel: true, x: o.x, y: o.y + 1.5, z: o.z, R: 15 }); }
      else if (['spire', 'tower', 'mast', 'pillar'].includes(o.kind)) { o.tip = { t: 0, yaw: yawOf(dx / l, dz / l), a: 0 }; this.sounds.push('crack'); } else { o.broken = { x, y, z, t: 0 }; this.debris.shatter(o.x, o.y + o.h / 2, o.z, o.r * .8, o.h / 2, o.r * .8, o.kind === 'crate' ? .35 : .9, dx / l * 9, dz / l * 9, 1.1); }
    }
    for (const b of this.boxes) if (!b.broken) { // small structures come down whole, large ones keep their holes
      const d = Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w), Math.max(0, y - b.y - b.h, b.y - y), Math.max(0, Math.abs(z - b.z) - b.d)); if (d < R * .55 && ['bridge', 'slab', 'post', 'desk', 'shed', 'rail'].includes(b.style) && !(b.style === 'rail')) this.bring(b, x, y, z);
    }
    if (this.arch && !this.arch.broken && Math.hypot(x - (this.arch.a[0] + this.arch.b[0]) / 2, y - this.arch.a[1] - 3, z - this.arch.a[2]) < 30 && y > this.arch.a[1] - 12) { this.arch.broken = { x, y, z, t: 0 }; this.falls.push({ t: 2.1, x: 0, z: this.arch.a[2], w: 30, d: 7, y: this.arch.a[1] }); }
    if (this.door && Math.hypot(x - this.door.x, z - this.door.z) < this.door.w + 2 && Math.abs(z - this.door.z) < R * .7 && Math.abs(y - this.door.y - this.door.h / 2) < this.door.h) this.door.broken = { x, y, z, t: 0 };
    for (const g of this.guns) if (!g.dead && Math.hypot(g.x - x, g.y - y, g.z - z) < R + 1.5) { g.dead = true; g.wreck = 1; }
    for (const c of this.trucks) if (!c.wreck && Math.hypot(Math.max(0, Math.hypot(c.x - x, c.z - z) - c.l * .7), c.y + 1 - y) < R * (this.aims.some(a => a.car === c || a.who?.seat === c) ? .8 : .55)) this.smash(c, x, z, R);
    if (main && this.struck?.guard) this.smash(this.struck.guard, x, z, R);
    for (const p of this.people) {
      if (p.state === 'gone' || p.state === 'ride') continue; const dx = p.x - x, dz = p.z - z, dy = p.y + 1.5 - y, d = Math.hypot(dx, dz, dy);
      if (d < R * (this.aims.some(a => a.who === p) ? .82 : .8)) this.fell(p, x, z, R); else if (d < R * 2.6 && !p.on) { const k = (R * 2.8 - d) * (p.room ? .14 : .5) / (d + .5); p.state = 'down'; p.wait = 2 + r() * 3; p.crawl = r() < .6; p.vx = dx * k; p.vz = dz * k; p.yaw = yawOf(-dx, -dz); this.alert(p, .1); } else if (d < 260) this.alert(p, .1 + d / 300);
    }
    for (const a of this.aims) if (!a.done && a.at && !a.errand && !a.jewel && (main && a.thing && a.thing === this.struck || Math.hypot(a.at[0] - x, a.at[1] - y, a.at[2] - z) < a.r + (main ? 0 : R * .3))) this.fulfil(a);
  }
  fulfil(a) { if (a.done) return; a.done = true; a.found = true; if (a.then) a.then(this); else if (this.todo().length) this.say(a.name + ' is gone.'); }
  fell(p, x, z, R = 9) { // someone the blast has reached
    const aim = this.aims.find(a => a.who === p); if (aim) { p.fade = .001; p.state = 'gone'; if (!aim.done && !this.direct) this.notes.accident = true; this.fulfil(aim); return; }
    const near = 1 - Math.hypot(p.x - x, p.z - z) / (R * .8); if (this.blast && this.clock - (this.gibAt ?? -9) > .8) this.gibs = 0; this.gibAt = this.clock; if (p.lost) { if (near > .5 && !p.torn) { p.torn = near; p.from = [x, p.y - .5, z]; } return; } // a second blast finds what the first one left
    p.torn = Math.max(0, Math.min(1, near * 1.15)); p.from = [x, p.y - .5, z]; if (p.torn > .2 && ++this.gibs >= 4 && !(this.slow > 0)) { this.slow = 1; this.sounds.push('slow'); } p.lost = true; p.state = 'still'; p.on = null; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) + .5, k = p.room ? 3 : 9 + Math.random() * 8; p.vx = dx / d * k; p.vz = dz / d * k; p.vy = p.room ? 2 : 6 + Math.random() * 7; p.air = .1; p.yaw = yawOf(-dx, -dz); if (p.kind === 0) this.notes.hurt = (this.notes.hurt || 0) + 1;
  }
  smash(c, x, z, R = 9) { if (c.wreck) return; c.wreck = true; this.debris.shatter(c.x, c.y + 1, c.z, c.w, .8, Math.min(5, c.l), c.model === 'train' ? 1 : .6, (c.x - x) * .8, (c.z - z) * .8, 1.3); const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz) + .5; if (c.model !== 'train') c.fling = { vx: dx / d * 7, vz: dz / d * 7, vy: 7 + Math.random() * 4, h: .05, roll: 0, w: (Math.random() < .5 ? -1 : 1) * 3.2 }; if (c.fuel) this.falls.push({ t: .2, fuel: true, x: c.x, y: c.y + 2, z: c.z, R: 20 }); const load = this.aims.find(a => a.car === c); if (load) this.fulfil(load); for (const p of this.people) if (p.on === c || (p.state === 'ride' && p.seat === c)) { p.x = c.x; p.z = c.z; this.fell(p, x, z, R); } }
  bring(b, x, y, z) { b.broken = { x, y, z, t: 0 }; this.sounds.push('crack'); this.falls.push({ t: Math.sqrt(Math.max(1, b.y - ground(b.x, b.z)) / 9) + .15, x: b.x, z: b.z, w: b.w + 1, d: b.d + 1.5, y: b.y }); }
  collapse(dt) {
    for (const o of this.things) if (o.tip && !o.broken) { const k = o.tip; k.t += dt; k.a = Math.min(1.5, .035 + k.a * (1 + dt * 2.1) + dt * dt); if (k.a >= 1.5) { // it lands
      const [hx, hz] = heading(k.yaw), n = Math.ceil(o.h / 6); this.sounds.push('thud', 'crack'); this.shake = Math.max(this.shake, 1.8); for (let i = 0; i < 5; i++) { const q = o.h * (i + .5) / 5; this.debris.shatter(o.x + hx * q, ground(o.x + hx * q, o.z + hz * q) + o.r * .7, o.z + hz * q, o.r * .8, o.r * .5, o.r * .8, .55, hx * 4, hz * 4); } o.broken = { x: o.x + hx * o.h * .5, y: o.y - 3, z: o.z + hz * o.h * .5, t: 0 }; for (let i = 0; i <= n; i++) { const q = o.h * i / n, w = o.r * (1 - .4 * i / n) + 1.4; this.crush(o.x + hx * q, o.z + hz * q, w + 1.5, w + 1.5, o.y + o.h); } } }
    for (const o of [...this.things, ...this.boxes]) if (o.broken) o.broken.t += dt; if (this.arch?.broken) this.arch.broken.t += dt; if (this.door?.broken) this.door.broken.t += dt;
    for (const f of this.falls) if ((f.t -= dt) <= 0 && !f.done) { f.done = true; if (f.fuel) this.blastAt(f.x, f.y, f.z, f.R, false); else { this.sounds.push('thud'); this.shake = Math.max(this.shake, 1.6); const area = Math.min(3, .5 + f.w * f.d / 90); this.debris.shatter(f.x, ground(f.x, f.z) + 1, f.z, f.w, 1, f.d, area); this.crush(f.x, f.z, f.w, f.d, f.y); } } this.falls = this.falls.filter(f => !f.done);
    for (const b of this.boxes) if (b.style === 'slab' && !b.broken && b.props && b.props.filter(p => p.tip || p.broken).length >= b.need) this.bring(b, b.x, b.y - 4, b.z); // a roof without its pillars
  }
  crush(x, z, w, d, y) {
    this.direct = false;
    for (let i = 0; i < 26; i++) this.puff(x + (Math.random() - .5) * w * 2, ground(x, z) + .5, z + (Math.random() - .5) * d * 2, (Math.random() - .5) * 14, 1 + Math.random() * 7, (Math.random() - .5) * 14, 1 + Math.random() * 1.8, .6, 1.1);
    for (const p of this.people) if (p.state !== 'ride' && p.state !== 'gone' && Math.abs(p.x - x) < w && Math.abs(p.z - z) < d && p.y < y) { this.why ||= 'fall'; if (this.why === 'target') this.why = 'fall'; this.fell(p, x, z, 1); }
    for (const c of this.trucks) if (!c.wreck && c.model !== 'heli' && Math.abs(c.x - x) < w + 1 && Math.abs(c.z - z) < d + c.l && c.y < y) { if (c.seated !== false) this.why = this.why === 'target' ? 'fall' : this.why; this.smash(c, x, z); }
  }
  hurt(k, why, src) { // returns true if that was the end. src: who or what did it
    if (this.off) return true; if (this.safe > 0) return false; if (gear && (k = gear.soak(k, HULL, why, src)) <= 0) { this.flash = Math.min(1.2, this.flash + .2); return false; } const was = this.hull; this.hull = Math.max(0, this.hull - k); this.flash = Math.min(1.6, this.flash + .5 + k * .2);
    if (this.hull <= 0) { this.explode(why); return true; } if (was > 3 && this.hull <= 3) this.say('Badly damaged.'); return false;
  }

  // ---- how the place answers. While its secondary target stands, one sighting brings everything at once.
  // Clear it first and the guards are on their own: no launchers, gunners firing by eye, nobody passing the word.
  mute(line) { this.muted = true; this.full = 0; this.radio = -1; for (const g of this.guns) { if (g.kind === 'sam' && !g.guard) g.dead = true; g.order = undefined; g.blind = true; } for (const k of this.rockets) if (k.kind === 'sam' && !k.keen) k.lost = true; this.say(line); this.sounds.push('lost'); }
  scramble() {
    const m = this.m, D = g => Math.hypot(g.x - m.x, g.z - m.z), up = this.guns.filter(g => g.kind === 'sam' && !g.dead && !g.guard && D(g) < 1000).sort((a, b) => D(a) - D(b)).slice(0, 7); this.full = 9;
    up.forEach((g, i) => { g.order = .5 + i * .34; g.loose = i > 1; g.wait = Math.max(g.wait, 5 + i); }); const men = this.people.filter(p => p.temper === 'rocket' && p.kind === 1 && !p.lost); for (const p of men) p.reload = .3 + Math.random() * 1.4;
    this.sounds.push('siren', 'horn'); this.say(up.length ? 'Full alert. Every launcher is firing. Get low.' : 'Full alert. Everyone is firing.');
  }
  // ---- noticing the missile
  alert(p, delay) { if (!p.numb && p.know === null && p.state !== 'gone' && (p.state === 'idle')) p.know = delay; }
  raise(p) {
    if (!(p.far && p.kind !== 1)) { this.watched = 0; this.spotted = true; }
    if (p.far && p.kind !== 1) { if (!this.scatter) { this.scatter = 1; this.say('The caravan scatters.'); } }
    else if (!this.seen) { this.seen = 1; this.seenAt = this.t; this.sounds.push('horn'); this.say(this.muted ? 'They have seen you, but they cannot call it in.' : p.post ? 'The outpost has seen you. It is calling for help.' : this.lines?.seen || 'They have seen you.'); }
    for (const q of this.people) { const d = Math.hypot(q.x - p.x, q.z - p.z, q.y - p.y); if (d < 30) this.alert(q, .15 + d / 26 + Math.random() * .3); }
    if (p.kind === 1 && !this.radio) this.radio = p.post ? 6 : 1.2;
  }
  // 0 when the missile hugs the ground, 1 when it stands out against the sky.
  // Height over the land nearby, not only the spot below: skimming from crest to crest still counts as low.
  get skim() {
    const m = this.m; if (this.skimAt === m.y + m.x) return this.skimmed; const [hx, hz] = heading(m.yaw); let g = ground(m.x, m.z);
    for (const d of [20, 40]) for (const s of [-1, 1]) g = Math.max(g, ground(m.x + hx * d * s, m.z + hz * d * s), ground(m.x - hz * d * s, m.z + hx * d * s));
    this.skimAt = m.y + m.x; return this.skimmed = m.y - g;
  }
  get bare() { const k = Math.max(0, Math.min(1, (this.skim - LOW) / 14)); return k * k * (3 - 2 * k); }
  alarm(t) { this.watched = 0; this.spotted = true; if (!this.seen) { this.seen = 1; this.seenAt = this.t; this.sounds.push('horn'); if (this.guns.some(g => !g.dead && g.kind !== 'light')) this.sounds.push('siren'); this.say(t); } this.radio ||= .8; }
  look(p) {
    const m = this.m; if (this.off) return false;
    const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz, m.y - p.y), high = Math.max(0, m.y - ground(m.x, m.z) - 11), [fx, fz] = heading(p.yaw), front = (dx * fx + dz * fz) / (d + .1) > .15;
    const near = p.kind === 1 ? 54 : 42, reach = near + ((p.kind === 1 ? 165 : 120) + Math.min(220, high * (this.boxes.length > 20 ? 1 : 6)) - near) * this.bare; // low down, only someone close by can pick you out
    const k = 1 - d / Math.max(reach * (front ? 1 : .5), 34); return k > 0 && this.clear(p.x, p.y + 2, p.z, m.x, m.y, m.z) ? k : 0;
  }

  // ---- people
  move(dt) {
    const m = this.m, [mx, mz] = heading(m.yaw), r = Math.random, T = this.target, over = this.off && this.blast, danger = over ? this.blast : m;
    if (this.radio > 0 && (this.radio -= dt) <= 0) { this.radio = -1; if (this.people.some(p => !p.post && !p.far && p.know === null)) { if (this.muted) this.say('The camp is warned.'); this.sounds.push('horn'); } if (!this.muted && !this.off) this.scramble(); for (const p of this.people) if (!p.post && !p.far) this.alert(p, r() * 1.4); }
    for (const p of this.people) {
      if (p.state === 'gone') { p.fade += dt; continue; }
      if (p.state === 'ride') { const c = p.seat; p.x = c.x; p.z = c.z; p.y = c.y + 1; continue; }
      if (p.bang !== undefined && (p.bang += dt) > 1.5) p.bang = undefined;
      p.look -= dt; if ((p.know === null || (p.know === 0 && !this.seen && p.kind === 1)) && p.look < 0) { // it takes a moment to be sure: longer at the edge of sight, no time at all up close
        const gap = .12 + r() * .08, k = this.look(p); p.look = gap; p.doubt = k ? (p.doubt || 0) + gap * (1.6 + 6 * k) : Math.max(0, (p.doubt || 0) - gap * .8); if (k) this.doubt = Math.max(this.doubt || 0, Math.min(1, p.doubt));
        if (p.doubt > 1) { p.doubt = 0; if (p.know === 0) { p.bang = 0; this.sounds.push('spot'); this.raise(p); } else { p.know = .1 + r() * .25; p.first = true; } } }
      if (p.escape?.codes && (this.storm || this.terminal.dead) && p.state === 'bolt') { p.escape = p.escape.next; p.stay = 0; if (p === T && this.grounded) p.escape.blocked = true; }
      let want = null, speed = 0, arms = 0, aim = 0, sit = 0, fall = 0, hands = 0, shiver = 0, lean = 0, eyes = 0;
      const toM = yawOf(danger.x - p.x, danger.z - p.z), dM = Math.hypot(danger.x - p.x, danger.z - p.z, (danger.y - p.y) * .5), away = [(p.x - danger.x) / (dM + 1), (p.z - danger.z) / (dM + 1)], rush = !over && dM < 34 && (away[0] * mx + away[1] * mz) > .55;
      if (p.know !== null && p.know > 0) { p.know -= dt; if (p.know <= 0) { p.know = 0; p.state = 'turn'; p.wait = .3 + r() * .5; if (p.kind === 1 && (p.first || dM < 170)) { p.bang = 0; if (!(this.clock - this.lastBang < .7)) { this.lastBang = this.clock; this.sounds.push('spot'); } } this.raise(p); if (p.kind === 0 && r() < .55) this.sounds.push('cry'); } }
      const seeM = () => { const on = !this.off && dM < (p.long || 230) * (.4 + .6 * this.bare) && this.clear(p.x, p.y + 2, p.z, m.x, m.y, m.z); if (on) this.watched = 0; return on; };
      const shoot = (rate, wild) => { p.burst -= dt; if (p.burst < -(p.rest ?? .55)) p.burst = .5 + r() * .7; if (p.burst > 0 && (p.next = (p.next || 0) - dt) < 0) { p.next = rate; this.fireAt(p, wild); } };

      if (p.clerk && p.state !== 'still' && p.state !== 'down' && p.state !== 'trip') { // the clerks have a schedule to keep
        const f = p.clerk.fell; p.yaw = turnTo(p.yaw, f ? yawOf(f.x - p.x, f.z - p.z) : toM, dt * 4); arms = f ? (Math.sin(this.clock * 6 + p.id) > 0 ? 1 : .6) : p.clerk.carry ? .9 : 0; p.talk = f ? 0 : 1; if (f && Math.hypot(f.x - p.x, f.z - p.z) > 3.5) { want = [f.x - p.x, f.z - p.z]; speed = 5; }
      } else if (p.on) { // standing on a vehicle, or manning its gun
        const c = p.on, [hx, hz] = heading(c.yaw); p.x = c.x + hx * p.off[1] - hz * p.off[0]; p.z = c.z + hz * p.off[1] + hx * p.off[0]; p.y = c.y + p.up;
        if (p.sky !== undefined) { p.yaw = turnTo(p.yaw, yawOf(Math.sin(p.sky), Math.cos(p.sky)), dt * 8); aim = 1; } else if (p.know === 0) { p.yaw = turnTo(p.yaw, toM, dt * 8); aim = 1; p.shaking = c.v * .01; if (seeM()) shoot(p.rate || .11, p.wild || 1); } else p.yaw = c.yaw + (p.face || 0);
      } else if (p.state === 'storm') { // called to a wreck: sprint in, take a place in the ring, face out and fire at the sky
        want = [p.post2[0] - p.x, p.post2[1] - p.z]; speed = 8.2; lean = .4; arms = 0; aim = .35; p.late = (p.late || 0) + dt; if (Math.hypot(...want) < (p.near || 1.5) || p.late > 5) p.there = true; if (p.there) { want = null; lean = .2; p.yaw = turnTo(p.yaw, yawOf(Math.sin(p.arc), Math.cos(p.arc)), dt * 8); if (p.job === 'lead') { aim = 0; arms = .6 + .4 * Math.sin(this.clock * 6 + p.id); eyes = Math.sin(this.clock * 3) * .9; } else { aim = 1; shiver = .2; sit = p.job === 'kneel' ? .55 : 0; } }
      } else if (p.state === 'still') { fall = 1; if (p.air > 0) { p.vy -= 20 * dt; p.air = Math.max(0, p.air + p.vy * dt); } else { p.vx *= Math.exp(-dt * 6); p.vz *= Math.exp(-dt * 6); } p.x += p.vx * dt; p.z += p.vz * dt; }
      else if (p.state === 'idle') {
        if (p.act === 'sit') { sit = 1; p.talk = .25; }
        else if (p.act === 'talk') p.talk = .5 + .5 * Math.sin(this.clock * .7 + p.id * 2);
        else if (p.act === 'speech') { p.talk = 1.4 + 1.2 * Math.sin(this.clock * 1.6 + p.id) * Math.sin(this.clock * .6); eyes = Math.sin(this.clock * .5) * .6; }
        else if (p.act === 'listen') { p.talk = Math.max(0, Math.sin(this.clock * .4 + p.id * .3) - .7) * 9; eyes = Math.sin(this.clock * .3 + p.id) * .25; }
        else if (p.act === 'walk') { p.talk = 0; if (p.wait > 0) { p.wait -= dt; eyes = Math.sin(this.clock * .8 + p.id) * .8; } else { const w = p.way[p.leg]; want = [w[0] - p.x, w[1] - p.z]; speed = p.slow || 1.9; if (Math.hypot(...want) < 1.5) { p.leg = (p.leg + 1) % p.way.length; p.wait = p.slow ? 0 : r() * 3; } } }
        else if (p.act === 'follow') { want = [T.x + p.off[0] - p.x, T.z + p.off[1] - p.z]; const d = Math.hypot(...want); speed = Math.min(2.6, d); if (d < .6) want = null; }
      } else if (p.state === 'turn') { // the frozen second in which they understand
        p.yaw = turnTo(p.yaw, toM, dt * 10); arms = p.first && p.kind !== 3 ? .55 : 0; hands = p.kind === 0 ? .7 : 0; shiver = .6; lean = -.25; p.wait -= dt; p.talk = 0;
        if (p.wait <= 0) {
          p.wait = 1 + r() * 2; p.side = Math.sign((p.x - m.x) * -mz + (p.z - m.z) * mx) || 1;
          if (p.kind === 2) { p.state = 'bolt'; if (p === T) this.say(p.escape?.blocked ? this.who + ' has no way out now.' : this.lines?.bolt || this.who + ' is running for the ' + (p.escape?.car?.leaves?.name || 'truck') + '.'); }
          else if (p.kind === 1) p.state = p.close ? 'shield' : 'shoot';
          else if (p.temper === 'cower') { p.state = 'cower'; p.wait = 1.5 + r() * 3; } else if (p.temper === 'freeze') { p.state = 'freeze'; p.wait = 2 + r() * 3; } else p.state = 'flee';
          if (p.temper === 'hide') p.hide = this.things.filter(o => ['tent', 'spire', 'crate', 'pillar'].includes(o.kind) && Math.hypot(o.x - p.x, o.z - p.z) < 70).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[Math.floor(r() * 3)];
        }
      } else if (p.state === 'cower') { sit = 1; hands = 1; shiver = 1; lean = .9; p.wait -= dt; p.yaw = turnTo(p.yaw, toM + 3.14, dt * 5); if (p.wait < 0 && !p.room) { p.state = 'flee'; p.wait = 2 + r() * 2; } }
      else if (p.state === 'freeze') { p.yaw = turnTo(p.yaw, toM, dt * 5); hands = .9; shiver = 1; lean = -.3; p.wait -= dt; if (rush) this.dive(p, mx, mz); else if (p.wait < 0) { p.state = 'flee'; p.wait = 2; this.sounds.push('cry'); } }
      else if (p.state === 'flee') {
        if (p.mark && p.kind === 0) { const z = this.aims.find(a => a.who === p)?.zone; if (z && Math.hypot(p.x - z[0], p.z - z[1]) > 300) { p.state = 'cower'; p.wait = 1e9; } } // even the frightened run out of breath
        speed = (p.kind === 3 ? 10.5 : 7) * (.85 + p.brave * .3); arms = p.kind === 3 ? 0 : (p.brave > .6 ? 1 : .08); lean = .3; shiver = .25; eyes = p.temper === 'back' || Math.sin(this.clock * 1.1 + p.id * 2.3) > .72 ? Math.max(-1.7, Math.min(1.7, Math.atan2(Math.sin(toM - p.yaw), Math.cos(toM - p.yaw)))) : 0;
        if (rush && p.kind === 0 && r() < dt * 9) { this.dive(p, mx, mz); }
        else if (p.temper === 'help' && !p.done && (p.friend ||= this.people.find(q => q !== p && q.kind === 0 && (q.state === 'trip' || q.state === 'cower') && !q.helped && Math.hypot(q.x - p.x, q.z - p.z) < 26))) { // run back for someone who fell
          const q = p.friend; q.helped = p; want = [q.x - p.x, q.z - p.z]; arms = 0; if (Math.hypot(...want) < 1.7) { want = null; lean = .8; p.pull = (p.pull || 0) + dt; q.wait = Math.max(q.wait, .2); if (p.pull > .7) { q.state = 'flee'; q.wait = 5; q.side = p.side; q.pair = p; p.done = true; } } }
        else if (p.pair && p.pair.state === 'flee') { const q = p.pair; want = [q.x + .9 - p.x, q.z + .4 - p.z]; speed = Math.min(8, Math.hypot(...want) * 3); }
        else if (p.hide) { const o = p.hide, ox = o.x - danger.x, oz = o.z - danger.z, od = Math.hypot(ox, oz) + .1; want = [o.x + ox / od * (o.r + 1) - p.x, o.z + oz / od * (o.r + 1) - p.z]; if (Math.hypot(...want) < 1.2) { want = null; sit = 1; hands = 1; shiver = 1; lean = .7; } }
        else { const sw = Math.sin(this.clock * 1.3 + p.id * 1.7) * .5; want = [away[0] * .7 - mz * p.side + sw * away[1], away[1] * .7 + mx * p.side - sw * away[0]];
          p.wait -= dt; if (p.wait < 0) { p.wait = 1.4 + r() * 2.6; if (r() < .26 && p.kind === 0) { p.state = 'trip'; p.vx = Math.sin(p.yaw) * 4; p.vz = -Math.cos(p.yaw) * 4; p.wait = .8 + r() * 1.6; p.crawl = r() < .5; if (r() < .5) this.sounds.push('cry'); } } if (dM > 330) { p.state = 'turn'; p.first = false; p.wait = 2 + r() * 2; } }
      } else if (p.state === 'trip' || p.state === 'down') { fall = 1; shiver = .5; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.exp(-dt * 3); p.vz *= Math.exp(-dt * 3); p.wait -= dt; if (p.crawl) { const [fx, fz] = heading(p.yaw); p.x += fx * dt * 1.3; p.z += fz * dt * 1.3; p.ph += dt * 6; p.creep = 1; } if (p.wait < 0) { p.creep = 0; p.crawl = false; p.state = p.kind === 1 ? 'shoot' : p.kind === 2 ? 'bolt' : 'flee'; p.side ||= 1; p.wait = 3; p.hide = null; } }
      else if (p.state === 'shoot') { // guards: some plant their feet, some kneel, some run at you firing
        p.yaw = turnTo(p.yaw, toM, dt * 9); aim = 1; lean = .25; shiver = .15; sit = p.temper === 'kneel' ? .55 : 0; const see = seeM();
        if (rush && p.temper !== 'kneel' && r() < dt * 3 && !p.room) this.dive(p, mx, mz);
        else if (see) { if (p.temper === 'rocket' && !p.room) { p.reload = (p.reload ?? .6) - dt; if (p.reload < 0 && dM > 30) { p.reload = 4.5; this.launch(p.x, p.y + 2.4, p.z, 'rocket'); } } else shoot(.1, p.temper === 'charge' ? 1.35 : 1); if (p.temper === 'charge' && dM > 14 && !p.room) { want = [m.x - p.x, m.z - p.z]; speed = 7.2; } }
        else if (dM > 50 && !this.end && !p.room && !p.hold) { want = [m.x - p.x, m.z - p.z]; speed = 5; aim = .5; sit = 0; eyes = Math.sin(this.clock * 3 + p.id) * .7; } if (over && this.blast.t > 1.5 + p.brave * 2) aim = .2; }
      else if (p.state === 'shield') { // bodyguards put themselves between the missile and their charge
        const near = dM < 85 && T && T.state !== 'gone', ox = T ? danger.x - T.x : 0, oz = T ? danger.z - T.z : 0, od = Math.hypot(ox, oz) + .1, sp = near ? 3 : 1.8, s = (p.rank ?? 0) - 1; want = [T.x + ox / od * sp - oz / od * s * 1.8 - p.x, T.z + oz / od * sp + ox / od * s * 1.8 - p.z]; speed = 8; if (Math.hypot(...want) < .8) want = null;
        if (near) { aim = 1; if (seeM()) shoot(.085, 1.5); if (!want) { p.yaw = turnTo(p.yaw, toM, dt * 12); lean = .35; } } else { arms = 0; eyes = Math.sin(this.clock * 4 + p.id) * .9; } if (T.state === 'ride' || T.state === 'gone') p.state = 'shoot'; }
      else if (p.state === 'board') { // up the steps, a last look back from the door, and in
        const c = p.escape.car, S = c.steps; p.climb += dt; const k = Math.min(1, p.climb / S.time), side = S.foot[0] + (S.door[0] - S.foot[0]) * k, up = Math.max(0, (k - .3) / .7) * S.up, q = this.beside(c, [side, S.foot[1]]); p.x = q[0]; p.z = q[1]; p.v = 0; p.step = up; lean = k < 1 ? .3 : 0; shiver = .3;
        if (k < 1) { p.yaw = turnTo(p.yaw, c.yaw + (S.foot[0] < 0 ? 1.571 : -1.571), dt * 9); p.ph += dt * 3.2; p.run += (.45 - p.run) * Math.min(1, dt * 14); } else { p.yaw = turnTo(p.yaw, toM, dt * 8); hands = .25; }
        if (c.wreck || p.escape.blocked) { p.state = 'bolt'; p.step = 0; p.wait = 2; } else if (p.climb > S.time + .9) { p.state = 'ride'; p.step = 0; p.seat = c; c.load = p.escape.load; this.sounds.push('thud'); if (p === T) this.say('The door is shut. The engines are starting.'); }
      } else if (p.state === 'bolt') { // the target: runs, looks back, stumbles
        const c = p.escape?.car, cut = p.escape?.blocked || c?.wreck, e = cut && this.shelter ? this.shelter : c?.steps ? this.beside(c, c.steps.foot) : c ? [c.x, c.z] : p.escape?.at || [p.x + away[0] * 20, p.z + away[1] * 20]; want = [e[0] - p.x, e[1] - p.z]; speed = p.pace || 5.4; arms = .05; lean = .4; shiver = .4; eyes = Math.sin(this.clock * 2.1) > .1 ? Math.max(-1.8, Math.min(1.8, Math.atan2(Math.sin(toM - p.yaw), Math.cos(toM - p.yaw)))) : 0;
        p.wait -= dt; if (p.wait < 0) { p.wait = 2.5 + r() * 3; if (r() < .45 && Math.hypot(...want) > 12) { p.state = 'trip'; p.vx = Math.sin(p.yaw) * 5; p.vz = -Math.cos(p.yaw) * 5; p.wait = .7 + r() * .5; } }
        if (Math.hypot(...want) < 2.6) { if (cut) { want = null; p.state = 'cower'; p.wait = 1e9; } else if (c?.steps) { p.state = 'board'; p.climb = 0; p.v = 0; if (p === T) this.say(this.who + ' is boarding. Every gun is firing.'); this.sounds.push('siren', 'horn'); } else if (c) { p.state = 'ride'; p.seat = c; c.load = p.escape.load || 1.7; if (p === T) this.say(this.who + ' is in the ' + (c.leaves?.name || 'truck') + '. It is about to leave.'); } else { want = null; speed = 0; hands = .8; if (p.escape?.codes) { hands = 0; aim = .55; lean = .5; } p.stay = (p.stay || 0) + dt; p.yaw = turnTo(p.yaw, toM, dt * 5); if (p.escape?.codes) { p.yaw = turnTo(p.yaw, yawOf(this.terminal.x - p.x, this.terminal.z - p.z), dt * 9); if (p.stay > p.escape.wait) this.storming(this.aims.find(a => a.who === p)?.name || this.who); } else if (p.escape?.lift && p.stay > p.escape.wait) { const q = p.escape.lift; p.escape = { car: q.car, load: q.load }; p.room = q.room; p.x = q.at[0]; p.z = q.at[1]; p.pace = q.pace; p.stay = 0; this.say(this.who + ' is on the roof. The helicopter is starting.'); } else if (this.aims.some(a => a.who === p) && p.stay > (p.escape?.wait || 4) && !this.end && !this.aims.find(a => a.who === p)?.done) this.explodeAway('escaped', p); } } }
      if (want) {
        let l = Math.hypot(...want) || 1, wx = want[0] / l, wz = want[1] / l;
        if (!p.room) { for (const o of this.things) { if (o.kind === 'mesa') continue; const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz), q = o.r + 2.2; if (d < q && o !== p.hide) { const s = Math.sign(ox * wz - oz * wx) || 1, k = (q - d) / 2.2; wx += (ox / d * 1.1 + oz / d * s * .9) * k; wz += (oz / d * 1.1 - ox / d * s * .9) * k; } }
          for (const b of this.boxes) if (b.y < p.y + 2 && Math.abs(p.x - b.x) < b.w + 1.6 && Math.abs(p.z - b.z) < b.d + 1.6) { const ex = (p.x - b.x) / b.w, ez = (p.z - b.z) / b.d; if (Math.abs(ex) > Math.abs(ez)) { wx = Math.sign(ex); wz += Math.sign(wz || 1) * .6; } else { wz = Math.sign(ez); wx += Math.sign(wx || 1) * .6; } } }
        for (const q of this.people) if (q !== p) { const ox = p.x - q.x, oz = p.z - q.z, d = ox * ox + oz * oz; if (d < 1.7 && d > 0 && p.pair !== q) { wx += ox * .5; wz += oz * .5; } }
        p.yaw = turnTo(p.yaw, yawOf(wx, wz), dt * (speed > 4 ? 9 : 4)); p.v += (speed - p.v) * Math.min(1, dt * 5);
      } else p.v += (0 - p.v) * Math.min(1, dt * 9);
      if (!fall && !p.on) { const [fx, fz] = heading(p.yaw); p.x += fx * p.v * dt; p.z += fz * p.v * dt; }
      if (p.room) { p.x = Math.max(p.room[0], Math.min(p.room[1], p.x)); p.z = Math.max(p.room[2], Math.min(p.room[3], p.z)); p.y = p.room[4]; } else if (!p.on) p.y = ground(p.x, p.z); if (p.air > 0) p.y += p.air; if (p.step > 0) p.y += p.step;
      p.ph += p.v * dt * (p.kind === 3 ? 1.15 : 1.75) / p.size;
      const e = Math.min(1, dt * 7); p.run += ((p.creep ? .5 : Math.min(1, p.v / 6)) - p.run) * e; p.arms += (arms - p.arms) * e; p.fall += (fall - p.fall) * Math.min(1, dt * 9); p.sit += (sit - p.sit) * e; p.aim += (aim - p.aim) * e; p.hands += (hands - p.hands) * e; p.shiver += (shiver - p.shiver) * e; p.head += (eyes - p.head) * Math.min(1, dt * 9); p.lean += (lean - p.lean) * e;
      if (p.v > 4 && !p.room && (p.dust -= dt) < 0) { p.dust = .09; this.puff(p.x, p.y + .15, p.z, (r() - .5) * 1.4, .5 + r() * .8, (r() - .5) * 1.4, .5 + r() * .6, .5, .6); }
    }
  }
  dive(p, mx, mz) { const s = p.side || 1; p.state = 'trip'; p.vx = -mz * s * 9; p.vz = mx * s * 9; p.yaw = yawOf(p.vx, p.vz); p.wait = .9 + Math.random(); p.fall = .4; if (Math.random() < .4) this.sounds.push('cry'); }
  explodeAway(why, p) { this.end = why; const g = p ? [p.x, p.y + 1.7, p.z] : this.goal(); this.blast = { x: g[0], y: g[1], z: g[2], t: 0, quiet: true }; }

  // ---- guns, rockets, flak, interceptors, searchlights
  aimAt(x, y, z, speed, err) { const m = this.mark, c = Math.cos(m.pitch), [hx, hz] = heading(m.yaw), d = Math.hypot(m.x - x, m.y - y, m.z - z), k = d / speed * m.v, r = () => (Math.random() + Math.random() - 1) * err; const v = V.norm([m.x + hx * c * k - x, m.y + Math.sin(m.pitch) * k - y, m.z + hz * c * k - z]); return V.norm([v[0] + r(), v[1] + r(), v[2] + r()]); }
  fireAt(p, wild = 1) {
    if (this.truce > 0) return; // the war is paused for the delivery
    const y = p.y + 2.2, v = this.aimAt(p.x, y, p.z, 190, .11 * wild * (this.spread || 1) * (this.muted ? 1.35 : 1)); this.bullets.push({ x: p.x + v[0] * 1.2, y: y + v[1] * 1.2, z: p.z + v[2] * 1.2, v, life: 1.9, s: 190, by: p.know === undefined ? null : p, lure: this.mark !== this.m });
    this.puff(p.x + v[0] * 1.5, y, p.z + v[2] * 1.5, v[0] * 6, v[1] * 6, v[2] * 6, .09, 1.5, 1.3, 1); if (Math.random() < .45) this.sounds.push('shot');
  }
  launch(x, y, z, kind, loose) { if (kind === 'sam') return this.ignite(x, y, z, loose); const v = kind === 'rocket' ? this.aimAt(x, y, z, 80, .05) : [0, 1, 0]; this.rockets.push({ x, y, z, v, kind, s: kind === 'rocket' ? 80 : 40, life: kind === 'rocket' ? 4 : 7.5, age: 0, lure: this.mark !== this.m }); this.sounds.push(kind === 'rocket' ? 'launch' : 'sam'); if (kind !== 'rocket') { this.say('A missile is hunting you. Turn hard.'); for (let i = 0; i < 16; i++) { const a = i * .785 + Math.random() * .5, d = 1.5 + (i >> 3) * 3.2; this.billow(x + Math.cos(a) * d, Math.max(y - 2.5, this.dug(x, z) + .8), z + Math.sin(a) * d, 1.8 + Math.random() * 1.2, 5 + Math.random() * 2, .7); } } else this.billow(x, y, z, .8, 2, 1); for (let i = 0; i < 24; i++) this.puff(x, y, z, (Math.random() - .5) * 9, Math.random() * 3, (Math.random() - .5) * 9, .8 + Math.random(), .6, 1); }
  // An interceptor leaves the ground: the pad lights, smoke rolls out across the sand, and only then does the weight begin to move.
  ignite(x, y, z, loose) {
    const a = Math.random() * 6.283, t = loose ? .34 : .1; this.rockets.push({ x, y, z, v: V.norm([Math.cos(a) * t, 1, Math.sin(a) * t]), kind: 'sam', s: 0, life: loose ? 6.2 : 8, age: 0, rail: .55, pad: [x, Math.max(y - 2.5, this.dug(x, z)), z], loose, spin: a }); this.sounds.push('ignite');
    if (!(this.clock - this.warned < 6)) { this.warned = this.clock; if (!this.full) this.say('A missile is hunting you. Turn hard.'); }
  }
  liftoff(k, dt) { // the first second and a half, close to the pad
    const [x, y, z] = k.pad, q = Math.random, t = k.age, d = Math.hypot(x - this.m.x, z - this.m.z), near = Math.max(0, 1 - d / 620), rich = this.rich ?? 1; if (t < 1.5) this.shake = Math.max(this.shake, (k.rail > 0 ? .5 : 1.9 * (1 - t / 1.7)) * near * near + .25 * near);
    if (d > 800) return; for (k.pour = (k.pour || 0) + dt * (k.loose ? 26 : 44) * rich * (t < 1 ? 1 : .4); k.pour > 0; k.pour--) { const a = q() * 6.283, w = 1.5 + Math.min(15, t * 17) * (.55 + q() * .55), X = x + Math.cos(a) * w, Z = z + Math.sin(a) * w; this.billow(X, Math.max(y, this.dug(X, Z)) + .7 + q() * 1.2, Z, 1.3 + q() * 1.7, 4 + q() * 3, w < 6 ? 1.7 : .5); }
    for (let i = 0, n = dt * 260 * rich; i < n; i++) { const a = q() * 6.283, s = 14 + q() * 30; this.puff(x + Math.cos(a), y + .4 + q(), z + Math.sin(a), Math.cos(a) * s, 1 + q() * 7, Math.sin(a) * s, .2 + q() * .5, 1.9, 1.05, q() < .5 ? 1 : 2); } // fire thrown flat along the ground
    if (k.rail <= 0 && !k.shock) { k.shock = true; this.sounds.push('sam'); for (let i = 0; i < 130 * rich; i++) { const a = q() * 6.283, s = 9 + q() * 20; this.debris.grit(x + Math.cos(a) * 2, y + .4, z + Math.sin(a) * 2, Math.cos(a) * s, 3 + q() * 12, Math.sin(a) * s, .4 + q(), .5 + q() * .5, 1); } }
  }
  shots(dt) {
    const m = this.m;
    if (!this.off) for (this.wake = (this.wake || 0) + m.v * dt; this.wake > 0;) { this.wake -= 1.9; const c = Math.cos(m.pitch), [hx, hz] = heading(m.yaw), b = 4.1 + this.wake; this.billow(m.x - hx * c * b, m.y - Math.sin(m.pitch) * b, m.z - hz * c * b, .55 + Math.random() * .35, 4.5, .9, 1); } // our own trail
    for (const b of this.bullets) {
      const ox = b.x - m.x, oy = b.y - m.y, oz = b.z - m.z, L = b.s * dt, u = Math.max(0, Math.min(L, -(ox * b.v[0] + oy * b.v[1] + oz * b.v[2])));
      if (!this.off && !b.spent && Math.hypot(ox + b.v[0] * u, oy + b.v[1] * u, oz + b.v[2] * u) < .95) { // it glances off the casing
        const nrm = V.norm([ox + (Math.random() - .5) * 2, Math.abs(oy) + Math.random() * 2, oz + (Math.random() - .5) * 2]), d = V.dot(b.v, nrm); b.x = m.x + nrm[0] * .5; b.y = m.y + nrm[1] * .5; b.z = m.z + nrm[2] * .5;
        b.v = V.norm(b.v.map((q, i) => q - 1.7 * d * nrm[i] + nrm[i] * .3)); b.spent = true; b.life = .55; b.s = 75; this.dinks++; this.shake = Math.max(this.shake, .22); this.sounds.push('dink'); m.yaw += (Math.random() - .5) * .03; m.pitch += (Math.random() - .5) * .03;
        for (let i = 0; i < 16; i++) { const s = 9 + Math.random() * 22; this.puff(b.x, b.y, b.z, (b.v[0] + (Math.random() - .5) * .9) * s, (b.v[1] + (Math.random() - .5) * .9) * s, (b.v[2] + (Math.random() - .5) * .9) * s, .12 + Math.random() * .35, 1.6, .65, 2); }
        this.hurt(1, 'shot', b.by); continue;
      }
      b.x += b.v[0] * L; b.y += b.v[1] * L; b.z += b.v[2] * L; b.life -= dt; if (b.y < ground(b.x, b.z)) { if (!b.spent && this.bullets.length < 120) this.puff(b.x, b.y + .2, b.z, 0, 3, 0, .5, .6, .8); if (b.lure && !b.spent) gear?.scathe(this, b.x, b.y, b.z, 1.6); b.life = 0; }
    }
    this.bullets = this.bullets.filter(b => b.life > 0);
    let warn = 1e9; const fake = this.mark !== m && this.mark;
    for (const k of this.rockets) {
      k.age += dt; k.life -= dt; const sam = k.kind !== 'rocket', d = Math.hypot(k.x - m.x, k.y - m.y, k.z - m.z);
      if (sam && k.age < 2) this.liftoff(k, dt); if (k.rail > 0) { k.rail -= dt; if (!this.off) warn = Math.min(warn, d + 60); continue; }
      if (sam && k.age < 1.25) { const c = k.spin + k.age * 9; k.v = V.norm([k.v[0] + Math.cos(c) * dt * .9, k.v[1] + dt * .4, k.v[2] + Math.sin(c) * dt * .9]); } // it corkscrews on its own thrust until it finds its feet
      if (sam && fake && !k.lost && k.age > .9) k.lure = true; else if (sam && k.lure && !fake) { k.lost = true; k.life = Math.min(k.life, 1.2); }
      if (sam && k.lost && !k.lure && !this.off && !this.muted && this.skim > LOW + 4 && d < 240 && k.life > .3) { k.lost = false; k.low = 0; k.life = Math.max(k.life, 3.5); this.say('It sees you again.'); }
      if (sam && !this.off && !k.lost && !k.lure) { k.low = this.skim <= LOW && d > 45 && !k.keen ? (k.low || 0) + dt : 0; if (k.low > (this.rage ? RAGE.hold : 1.5)) { k.lost = true; k.life = Math.min(k.life, 1.6 + Math.random()); if (!(this.clock - this.shook < 5)) { this.shook = this.clock; this.say('Too low. It has lost you.'); } } }
      if (sam && !this.off) k.s = Math.min((this.samSpeed || SAM.v) * (k.twice ? .86 : 1), k.s + (k.age < 1.1 ? 55 : 95) * dt); if (sam && k.lost) { k.v = V.norm([k.v[0] + Math.sin(k.age * 5 + k.spin) * dt, k.v[1] - dt * .35, k.v[2] + Math.cos(k.age * 4 + k.spin) * dt]); } else if (sam && !this.off) { if (k.age > 1.1) { const v = this.aimAt(k.x, k.y, k.z, k.s, 0), a = Math.acos(Math.max(-1, Math.min(1, V.dot(v, k.v)))), late = d < SAM.commit && !k.passed && !k.lure, t = Math.min(1, (this.samTurn || SAM.turn) * (late ? SAM.late : k.lure ? 2.6 : 1) * (k.loose ? .7 : 1) * dt / (a + 1e-6)); if (a > 1.9 && k.age > 2.3 && !k.lure) { if (!k.loose && !k.twice) { k.twice = k.passed = true; k.life = Math.max(k.life, 5); } else if (!k.passed) k.life = Math.min(k.life, 1); } if (k.passed && a < .6) k.passed = false; k.v = V.norm(k.v.map((q, i) => q + (v[i] - q) * t)); } if (!k.lure) warn = Math.min(warn, d); }
      k.x += k.v[0] * k.s * dt; k.y += k.v[1] * k.s * dt; k.z += k.v[2] * k.s * dt;
      for (k.run = (k.run || 0) + k.s * dt; k.run > 0;) { k.run -= sam ? (k.loose ? 5.2 : 3) : 1.6; const b = k.run + (sam ? 4.4 : 2.1), w = () => (Math.random() - .5) * (sam ? .9 : .4); this.billow(k.x - k.v[0] * b + w(), k.y - k.v[1] * b + w(), k.z - k.v[2] * b + w(), sam ? (k.age < 1.6 ? 2.6 : 1.8) + Math.random() * 1.1 + (k.loose ? .5 : 0) : .6 + Math.random() * .35, sam ? 5 + Math.random() * 1.5 : 2.4); }
      if (sam && !this.off) { if (d < 30) k.close = true; else if (k.close && d > 34) { k.close = false; this.sounds.push('pass'); this.shake = Math.max(this.shake, .6); } }
      const e = Math.hypot(k.x - m.x, k.y - m.y, k.z - m.z), hit = Math.min(d, e) < (sam ? 3 : 2.2), fuse = sam && !hit && !k.lost && k.age > 1.4 && e > d && d < SAM.near; // it goes off beside you if it cannot go off against you
      if (!this.off && (hit || fuse)) { this.burst(k.x, k.y, k.z, 1); this.billow(k.x, k.y, k.z, 2.6, 3, 1.6); this.shake = hit ? 3 : 1.8; if (sam) { const s = Math.sign((k.x - m.x) * Math.cos(m.yaw) + (k.z - m.z) * Math.sin(m.yaw)) || 1; m.yaw -= s * (hit ? .3 : .16); m.pitch += (m.y > k.y ? .2 : -.2); } this.hurt(sam ? (hit ? SAM.hit : SAM.graze) : 4, sam ? 'sam' : 'shot', k.pad); k.life = 0; } else if (k.lure && !this.off && k.age > .3 && (fake && Math.hypot(k.x - fake.x, k.y - fake.y, k.z - fake.z) < 3.4 || k.age > (sam ? 1.1 : .3) && this.solid(k.x, k.y, k.z))) { gear.did = 6; this.blastAt(k.x, Math.max(k.y, ground(k.x, k.z) + .4), k.z, sam ? 7.5 : 5, false); k.life = 0; } else if (k.age > (sam ? 1.1 : .3) && this.solid(k.x, k.y, k.z)) { this.burst(k.x, k.y, k.z, .7); if (this.holes.length < 9) this.holes.push({ x: k.x, y: k.y, z: k.z, r: 2.6, t: 0 }); k.life = 0; } else if (k.life <= 0) this.burst(k.x, k.y, k.z, .6);
    }
    this.rockets = this.rockets.filter(k => k.life > 0); this.warn = warn; if (warn < 260 && !this.off) { this.beep = (this.beep || 0) - dt; if (this.beep < 0) { this.beep = .07 + warn / 700; this.sounds.push('beep'); } }
    for (const b of this.bursts) if ((b.t -= dt) <= 0 && !b.done) { b.done = 1; const d = Math.hypot(b.x - m.x, b.y - m.y, b.z - m.z); this.burst(b.x, b.y, b.z, .8); if (b.lure && !this.off) gear?.scathe(this, b.x, b.y, b.z, 4.6); if (!this.off && d < 6.5) { this.shake = 1; this.hurt(b.hard || 1, 'flak', b.from); } else if (d < 22) this.shake = Math.max(this.shake, 1 - d / 30); if (!this.off && d < 22) { const k = .075 * (1 - d / 22), s = Math.sign((b.x - m.x) * Math.cos(m.yaw) + (b.z - m.z) * Math.sin(m.yaw)) || 1; m.yaw -= s * k; m.pitch += (m.y > b.y ? .5 : -.5) * k; } for (let i = 0; i < 5; i++) this.billow(b.x + (Math.random() - .5) * 5, b.y + (Math.random() - .5) * 4, b.z + (Math.random() - .5) * 5, 1.2 + Math.random() * 1.3, 3 + Math.random() * 1.5, 1.4, 1); } // a near miss shoves the rocket off its line
    this.bursts = this.bursts.filter(b => !b.done);
  }
  burst(x, y, z, k) { if (y - this.dug(x, z) < 4) for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 11; this.debris.grit(x, Math.max(y, ground(x, z) + .2), z, Math.cos(a) * v, 4 + Math.random() * 9, Math.sin(a) * v, Math.random() * .9, .5 + Math.random() * .4, .8); } this.sounds.push(k > .75 ? 'flak' : 'thud'); for (let i = 0; i < 70 * k; i++) { const a = Math.random() * 6.28, e = Math.asin(Math.random() * 2 - 1), s = (5 + Math.random() * 16) * k, c = Math.cos(e); this.puff(x, y, z, Math.cos(a) * c * s, Math.sin(e) * s, Math.sin(a) * c * s, .3 + Math.random() * 1.1, i % 2 ? 1.5 : .55, .9, i % 2 ? 1 : 0); } }
  air(dt) {
    const m = this.mark, skim = m === this.m ? this.skim : 1e3, alt = m === this.m ? m.y - ground(m.x, m.z) : 1e3, live = !this.off && !(this.truce > 0), rage = this.rage = this.covering(); if (rage) { this.seen ||= 1; this.watched = 0; this.full = Math.max(this.full, .5); }
    for (const g of this.guns) {
      if (g.guard && !g.dead) { this.escort(g, dt, live); if (!g.dead) continue; }
      if (g.dead) { g.hot = false; g.pitch += (-.35 - g.pitch) * Math.min(1, dt * 2); if (g.wreck && Math.random() < dt * 9) this.puff(g.x, g.y, g.z, 0, 4, 0, 1.8, .5, 1); continue; }
      if (g.order !== undefined && live) { g.pitch += (1.35 - g.pitch) * Math.min(1, dt * 5); if ((g.order -= dt) <= 0) { g.order = undefined; this.launch(g.x, g.y + 1.5, g.z, 'sam', g.loose); } }
      const dx = m.x - g.x, dy = m.y - g.y, dz = m.z - g.z, d = Math.hypot(dx, dy, dz), yaw = yawOf(dx, dz), pit = Math.atan2(dy, Math.hypot(dx, dz)), roof = g.up !== undefined;
      if (g.kind === 'laser') { this.scald(g, dt, live); continue; }
      if (g.kind === 'light') {
        if (!this.seen || d > 520) { g.sweep += dt * (g.pace || .5); g.yaw = (g.face || 0) + Math.sin(g.sweep) * (g.arc || 1.1); g.pitch = .1 + .09 * Math.sin(g.sweep * 1.7); } else { g.yaw = turnTo(g.yaw, yaw, dt * 1.6); g.pitch += (pit - g.pitch) * Math.min(1, dt * 1.6); }
        const [hx, hz] = heading(g.yaw), c = Math.cos(g.pitch); g.dir = [hx * c, Math.sin(g.pitch), hz * c]; g.hot = live && d < 430 && (skim > LOW || d < 60) && m === this.m && (dx * g.dir[0] + dy * g.dir[1] + dz * g.dir[2]) / d > .9955 && this.clear(g.x, g.y, g.z, m.x, m.y, m.z); if (g.hot) this.alarm('The light has found you.');
        continue;
      }
      if (!live || !this.seen || (g.wakes && !rage)) { g.yaw += Math.sin(this.clock * .4 + g.id) * dt * .3; continue; }
      const low = g.floor ?? 0, see = d < (g.reach || 620) && d > 45 && (roof && m === this.m ? m.y : alt) > low && skim > (rage ? RAGE.low : LOW + .5) && this.clear(g.x, g.y + 1, g.z, m.x, m.y, m.z);
      if (see) this.watched = 0; g.yaw = turnTo(g.yaw, yaw, dt * 3); g.pitch += (Math.max(.05, pit) - g.pitch) * Math.min(1, dt * 4); g.wait -= see ? dt : 0;
      if (see && g.wait < 0) {
        if (g.kind === 'sam') { if (this.rockets.filter(k => k.kind === 'sam').length < (this.samMax || 1) + (rage ? RAGE.sams : 0)) { g.wait = (g.every || 6) * (rage ? RAGE.sam : 1); this.launch(g.x, g.y + 1.5, g.z, 'sam'); } else g.wait = 1; }
        else { g.wait = (g.every || .42) * (g.blind ? 2.1 : rage ? RAGE.rate : this.full > 0 ? .7 : 1); const T = d / 230, c = Math.cos(m.pitch), [hx, hz] = heading(m.yaw), e = (rage ? RAGE.err : this.flakErr || 21) * (g.blind ? 1.7 : 1), q = () => (Math.random() + Math.random() - 1) * e; this.bursts.push({ x: m.x + hx * c * m.v * T + q(), y: m.y + Math.sin(m.pitch) * m.v * T + q() * .7, z: m.z + hz * c * m.v * T + q(), t: T, T, lure: m !== this.m, from: [g.x, g.y, g.z] }); const v = this.aimAt(g.x, g.y, g.z, 230, .01); for (let i = 0; i < 26; i++) { const s = 6 + Math.random() * 34, w = () => (Math.random() - .5) * .5; this.puff(g.x + v[0] * 7, g.y + v[1] * 7 + .7, g.z + v[2] * 7, (v[0] + w()) * s, (v[1] + w()) * s, (v[2] + w()) * s, .07 + Math.random() * .13, 2, 1.5, 1); } if (Math.random() < .5) this.billow(g.x + v[0] * 8, g.y + v[1] * 8, g.z + v[2] * 8, .9, 1.8, 1.2, 1); g.kick = 1; this.sounds.push('cannon'); }
      }
      g.kick = (g.kick || 0) * Math.exp(-dt * 12);
    }
  }

  // ---- vehicles
  drive(dt) {
    const m = this.m, r = Math.random;
    this.over = !!this.gone && this.target.state === 'gone'; // with the target gone, the convoy slows and stops short of the end of the road: nobody else drives out of reach
    this.trucks.forEach((c, i) => {
      if (c.fling && c.fling.h > 0) { const f = c.fling; f.vy -= 20 * dt; f.h += f.vy * dt; f.roll += f.w * dt; c.x += f.vx * dt; c.z += f.vz * dt; if (f.h <= 0) { f.h = 0; f.roll = Math.round(f.roll / 1.57) * 1.57 + .2; this.sounds.push('thud'); } }
      if (c.parkedAt) return; if (c.wreck && Math.random() < dt * 12) this.puff(c.x, c.y + 1.5, c.z, (Math.random() - .5) * 2, 4 + Math.random() * 3, (Math.random() - .5) * 2, 1.6 + Math.random(), .5, 1.1, Math.random() < .4 ? 1 : 0);
      if (c.wreck && c.leaves) { const g = this.floorAt(c), up = c.y - g; if (up > .1) { c.fall = (c.fall || 0) + 14 * dt; c.y = Math.max(g, c.y - c.fall * dt); const [hx, hz] = heading(c.yaw); c.x += hx * c.v * dt; c.z += hz * c.v * dt; c.pitch = Math.max(-.6, c.pitch - dt * .5); } else c.v = 0; return; }
      if (c.leaves) { this.depart(c, dt); return; }
      if (c.wreck && c.model === 'heli') { c.y = Math.max(ground(c.x, c.z), c.y - 16 * dt); return; }
      if (c.model === 'heli') { // circles its post, then faces the missile and fires
        c.a = (c.a ?? c.i * 2) + dt * .35; const dx = m.x - c.x, dz = m.z - c.z, d = Math.hypot(dx, dz), hunt = this.seen && !this.off && d < 420, px = c.home[0] + Math.cos(c.a) * c.home[3], pz = c.home[2] + Math.sin(c.a) * c.home[3], py = c.home[1] + Math.sin(c.a * 2.3) * 4; const k = Math.min(1, dt * .8);
        c.x += (px - c.x) * k; c.y += (py - c.y) * k; c.z += (pz - c.z) * k; c.yaw = turnTo(c.yaw, hunt ? yawOf(dx, dz) : c.a + 3.14 + 1.57, dt * 2); c.pitch = hunt ? -.2 : -.1; c.spin = (c.spin || 0) + dt * 23;
        const spy = 75 + 255 * this.bare; if (!this.off && d < spy && this.clear(c.x, c.y, c.z, m.x, m.y, m.z)) { this.watched = 0; if (!this.seen) { c.doubt = (c.doubt || 0) + dt * (.8 + 3 * (1 - d / spy)); this.doubt = Math.max(this.doubt || 0, Math.min(1, c.doubt)); if (c.doubt > 1) { c.doubt = 0; this.alarm('The helicopter has seen you.'); } } } else c.doubt = Math.max(0, (c.doubt || 0) - dt);
        if (hunt && d < 130 + 290 * this.bare && this.clear(c.x, c.y, c.z, m.x, m.y, m.z)) { c.burst = (c.burst || 0) - dt; if (c.burst < -1.1) c.burst = 1.1; if (c.burst > 0 && (c.next = (c.next || 0) - dt) < 0) { c.next = .075; this.fireAt({ x: c.x, y: c.y - 1.6, z: c.z }, 1.05); } } return;
      }
      if (!c.go && !c.wreck && !c.parked) { const lead = this.target?.escape?.car; if (c === lead ? this.target.state === 'ride' && this.target.seat === c && (c.load -= dt) < 0 : lead && !lead.leaves && lead.go && (c.late = (c.late || 0) + dt) > i * 1.6) { c.go = true; if (c === lead) this.say('The truck is moving.'); this.sounds.push('engine'); } }
      if (c.wreck && c.model !== 'train') c.v *= Math.exp(-dt * 2); else if (c.go && c.model === 'train') { c.v = this.over ? Math.max(this.gone(this.trucks.find(q => q.engine) || c) ? 0 : 9, c.v - 5 * dt) : c.vmax; }
      else if (c.go) {
        const way = c.route || this.route, w = way[Math.min(c.leg, way.length - 1)], dx = w[0] + (c.lane ?? i * 9) - c.x, dz = w[1] - c.z; if (Math.hypot(dx, dz) < 24) c.leg++;
        c.yaw = turnTo(c.yaw, yawOf(dx, dz), dt * 2.2); c.v = this.over ? Math.max(this.gone(c) ? 0 : 10, c.v - 6 * dt) : Math.min((this.seen && c.panic) || c.vmax || 31, c.v + 8 * dt);
        if (r() < dt * 50) { const [hx, hz] = heading(c.yaw); this.puff(c.x - hx * 2, c.y + .3, c.z - hz * 2, (r() - .5) * 4 - hx * 3, 1 + r() * 2, (r() - .5) * 4 - hz * 3, 1.2 + r() * 1.6, .6, 1); }
      }
      const [hx, hz] = heading(c.yaw); c.x += hx * c.v * dt; c.z += hz * c.v * dt; c.y = ground(c.x, c.z); if (c.model !== 'train') c.pitch = Math.atan2(ground(c.x + hx * 2, c.z + hz * 2) - ground(c.x - hx * 2, c.z - hz * 2), 4);
      if (!this.end && !c.wreck && this.target?.seat === c && this.target.state === 'ride' && (this.gone ? this.gone(c) : Math.hypot(c.x, c.z) > 950)) this.explodeAway('escaped');
    });
  }
  // The launch terminal: whoever types the codes in fires everything the mountain has, without end. Only breaking the terminal stops it.
  storming(name) { if (this.storm || this.terminal.dead) return; this.storm = { t: 0, wait: 1.2 }; this.muted = false; this.shake = Math.max(this.shake, 2); this.sounds.push('siren', 'horn', 'ignite'); this.say(name + ' has used the codes. Every missile is launching. Stay low.'); }
  tempest(dt) {
    const q = this.terminal, s = this.storm, m = this.m, r = Math.random; if (!q) return;
    if (!q.dead && (q.box.broken || q.under.broken)) { q.dead = true; if (s) { s.over = 0; for (const k of this.rockets) if (k.kind === 'sam') k.lost = true; this.say('The terminal is destroyed. The launches have stopped.'); } else this.say('The terminal is destroyed. The codes are useless.'); }
    this.dark = Math.max(0, Math.min(1, (this.dark || 0) + (s && s.over === undefined ? dt / 9 : -dt / 6))); if (!s) return; s.t += dt; if (s.over !== undefined) { s.over += dt; return; } this.watched = 0;
    if ((s.horn = (s.horn || 0) - dt) < 0) { s.horn = 7; this.sounds.push('siren'); } if ((s.far = (s.far || 0) - dt) < 0) { s.far = .5 + r() * .7; this.sounds.push('sam'); }
    if (this.off || this.safe > 0 || (s.wait -= dt) > 0) return; s.wait = .9 + r() * .7; if (this.rockets.filter(k => k.kind === 'sam' && !k.lost).length >= 5) return;
    for (let i = 0; i < 8; i++) { const a = m.yaw + (r() - .5) * 2.6, d = 190 + r() * 220, x = m.x + Math.sin(a) * d, z = m.z - Math.cos(a) * d, y = ground(x, z); if (this.solid(x, y + 3, z) || this.solid(x, y + 14, z)) continue; this.launch(x, y + 1.5, z, 'sam', r() < .5); break; }
  }
  // A spot beside a vehicle: metres to its right, metres ahead of its middle.
  beside(c, [side, on]) { const [hx, hz] = heading(c.yaw); return [c.x + hx * on - hz * side, c.z + hz * on + hx * side]; }
  // While the target boards and flies off, every gun covers the escape: faster, truer, and it never loses sight of you. Cutting the power first prevents all of it.
  covering() { const T = this.target, c = T?.escape?.car; return !!c?.steps && !c.wreck && !this.muted && !this.off && !this.end && (T.state === 'board' || (T.state === 'ride' && T.seat === c)); }
  floorAt(c) { return c.leaves.floor !== undefined && Math.hypot(c.x - c.from[0], c.z - c.from[1]) < c.leaves.near ? c.leaves.floor : ground(c.x, c.z); }
  // The way out. A plane needs its runway, a helicopter climbs first; either is gone for good when its time in the air is up.
  depart(c, dt) {
    const E = c.leaves, T = this.target, aboard = T?.state === 'ride' && T.seat === c, stuck = T?.escape?.blocked, [hx, hz] = heading(c.yaw); c.from ||= [c.x, c.z];
    if (!c.go) { c.y = this.floorAt(c); if (aboard && !this.off) { if (stuck) { c.spin = (c.spin || 0) + dt * 4; return; } c.spin = (c.spin || 0) + dt * Math.min(23, 4 + (c.warm = (c.warm || 0) + dt) * 4); if ((c.load -= dt) < 0) { c.go = true; c.u = 0; this.sounds.push('engine'); this.say(c.model === 'plane' ? 'The plane is rolling.' : 'The helicopter is lifting off.'); } if (Math.random() < dt * 30) this.puff(c.x - hx * 5, c.y + .6, c.z - hz * 5, (Math.random() - .5) * 8 - hx * 9, 1 + Math.random() * 2, (Math.random() - .5) * 8 - hz * 9, 1 + Math.random(), .5, 1); } return; }
    c.u += dt; c.spin = (c.spin || 0) + dt * 23;
    if (c.model === 'plane') { c.v = Math.min(E.v, c.v + E.pull * dt); const up = c.v >= E.lift; if (up) c.climb = Math.min(E.rise, (c.climb || 0) + dt * 4); c.pitch = up ? Math.min(.2, c.pitch + dt * .2) : 0; c.y = up ? c.y + (c.climb || 0) * dt : ground(c.x, c.z); if (!up && Math.random() < dt * 60) this.puff(c.x - hx * 6, c.y + .4, c.z - hz * 6, (Math.random() - .5) * 7 - hx * 8, 1 + Math.random() * 3, (Math.random() - .5) * 7 - hz * 8, 1.4 + Math.random() * 1.6, .6, 1); }
    else { const up = Math.min(1, c.u / 4); c.yaw = turnTo(c.yaw, E.yaw, dt * .9); if (up >= 1) c.v = Math.min(E.v, c.v + 7 * dt); c.pitch = c.v > 1 ? -.16 : 0; const hi = E.high; c.y += ((hi - c.y) * .35 + 0) * dt * up; }
    c.x += hx * c.v * dt; c.z += hz * c.v * dt; if (c.y < ground(c.x, c.z) + 3 && c.u > 6) c.y = ground(c.x, c.z) + 3;
    if (!this.end && !this.off && aboard && c.u > E.time) this.explodeAway('escaped');
  }
  // Seconds until the primary target is out of reach, or null while there is no race.
  flees() {
    const run = (x, z, X, Z, v) => Math.hypot(X - x, Z - z) / v; if (this.terminal && !this.storm && !this.terminal.dead) { let t = 1e9; for (const p of this.people) if (p.escape?.codes && ['bolt', 'trip', 'down'].includes(p.state)) t = Math.min(t, run(p.x, p.z, ...p.escape.at, p.pace) + p.escape.wait - (p.stay || 0)); if (t < 1e9) return { by: 'codes', t: Math.max(0, t) }; }
    const T = this.target, a = this.aims.find(q => q.who === T && q.role === 'primary'); if (!T || !a || a.done) return null; const c = T.state === 'ride' ? T.seat : T.escape?.car, E = T.escape;
    if (this.gone && T.state === 'ride' && c.go && !c.leaves) { if (!this.spotted || !this.line) return null; return { by: 'tunnel', t: Math.max(0, (c.z - this.line) / Math.max(1, c.v)) }; }
    if (E?.blocked || !['bolt', 'board', 'ride', 'trip', 'down'].includes(T.state) || T.know === null && T.state !== 'ride' || E?.codes) return null; let t;
    if (E?.lift) { const q = E.lift; t = run(T.x, T.z, ...E.at, T.pace) + E.wait - (T.stay || 0) + run(...q.at, q.car.x, q.car.z, q.pace) + q.load + q.car.leaves.time; return { by: 'helicopter', t }; }
    if (!c?.leaves || c.wreck) return null; const S = c.steps; t = T.state === 'board' ? S.time + .9 - T.climb + E.load + c.leaves.time : T.state !== 'ride' ? (S ? S.time + .9 : 0) + run(T.x, T.z, ...(S ? this.beside(c, S.foot) : [c.x, c.z]), T.pace || 5.4) + (E.load || 1.7) + c.leaves.time : c.go ? c.leaves.time - c.u : c.load + c.leaves.time; return { by: c.leaves.name, t: Math.max(0, t) };
  }
  flock(dt) {
    const m = this.m;
    for (const b of this.birds) {
      if (!b.up && !this.off && Math.hypot(b.x - m.x, b.z - m.z) < 150 - (b.i % 9) * 6) { b.up = true; const a = Math.random() * 6.28; b.vx = Math.cos(a) * 6 + (b.x > m.x ? 7 : -7); b.vz = Math.sin(a) * 5 - 5; b.vy = 7 + Math.random() * 6; if (b.i % 11 === 0) this.sounds.push('wings'); }
      if (b.up) { b.ph += dt * 17; b.vy += (1.2 - b.vy) * dt * .7; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
    }
  }
}
