// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The upgrades: what the store sells, what each one does in flight, and how it is drawn.
// Prices are in jewels. Each entry of ups is one more level of the same item, always for one jewel.
const WARES = [
  { id: 'decoy', name: 'Decoy', cost: 2, text: 'Drops a hologram of your rocket for enemies to fire at. Recharges in 10 seconds.', ups: [] },
  { id: 'shield', name: 'Shield', cost: 1, text: 'Absorbs as much damage as your whole hull.', ups: ['Double strength', 'Reflects damage back'] },
  { id: 'squad', name: 'Mini Squadron', cost: 3, text: 'Three small rockets orbit yours and fire by themselves. They reload one at a time, 10 seconds each.', ups: [] },
  { id: 'rise', name: 'Resurrection', cost: 3, text: 'When your last rocket is lost, it rises from the wreckage. Once per mission.', ups: [] },
];
const UP_COST = 1, SLOTS = 1, FULL = 14; // FULL: the shield holds as much as the hull of a rocket in the open
const worthOf = (w, n) => n > 0 ? w.cost + (n - 1) * UP_COST : 0; // what has been paid for an item at level n
const GHOST = 5, LIFE = 5.5, RECHARGE = 10;
const OVER = new Set(['won', 'through', 'away', 'fled', 'river', 'dropped', 'flown', 'undone', 'missed', 'ground', 'escaped', 'lost', 'short']); // ends that are not a crash
const BREAKS = new Set(['spike', 'column', 'swing', 'rotor', 'boulder', 'jaw', 'trunk', 'log', 'vine']);
const RISE = { dark: 1.15, up: 3.1 }; // seconds of wreckage, then seconds of coming back
let ghostDots = null; const ghost_ = () => { if (ghostDots) return ghostDots; const r = rngFrom(404), [h, f] = missileShape(); fixWinding(h, g => [0, 0, g[2]]); const a = scatter(h, 380, r, true), b = scatter(f, 130, r), o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return ghostDots = o; };
const near3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

class Gear {
  constructor(kit) {
    const own = { ...kit?.own }; this.own = own; this.spare = 0; this.on = new Set((kit?.on || []).filter(k => own[k] > 0).slice(0, SLOTS)); this.t = 0; this.risen = false; this.sounds = []; this.did = 0;
    this.max = this.on.has('shield') ? FULL * (own.shield > 1 ? 2 : 1) : 0; this.mirror = this.on.has('shield') && own.shield > 2; this.crew = this.on.has('squad') ? [0, 1, 2].map(i => ({ i, load: 1 })) : []; this.fresh();
  }
  // A new rocket carries a full shield and a loaded squadron. A new stretch of the same flight only clears the air.
  fresh() { this.shield = this.max; this.wait = 0; for (const c of this.crew) c.load = 1; this.clear(); }
  // Found on the way, in the endless run. What is carried already is kept.
  add(id) { const shield = id.startsWith('shield'), k = shield ? 'shield' : id; if (id === 'repair') { this.spare = Math.min(2, this.spare + 1); this.shield = this.max; return; } if (!this.on.has(k)) this.own[k] = 1; else if (shield) this.own.shield++; this.on.add(k); if (shield) { this.max = FULL * (this.own.shield > 1 ? 2 : 1); this.mirror = this.own.shield > 2; this.shield = this.max; } if (k === 'squad') this.crew = [0, 1, 2].map(i => ({ i, load: 1 })); if (k === 'rise') this.risen = false; }
  clear() { this.holo = null; this.bolts = []; this.rays = []; this.pops = []; this.glow = 0; this.from = null; this.pause = .8; this.echo = 0; this.lit = null; }
  play(k) { if (this.sounds.length < 12) this.sounds.push(k); }
  kind(L) { return L.road ? 'road' : L.sky ? 'sky' : L.aims ? 'world' : 'cave'; }
  spot(L, x, y, s) { return L.road || L.sky ? L.at(x, y, s) : [x, y, -s]; }
  pop(p, k = 1, fire = true) { if (this.pops.length < 14) this.pops.push({ p, k, t: 0, fire }); }

  // ---- the decoy
  drop(L, f) {
    if (!this.on.has('decoy') || this.wait > 0 || !f) return false; this.wait = RECHARGE; this.play('holo'); const h = this.holo = { t: 0, world: !!L.aims, side: 1 };
    if (L.aims) { const m = L.m, c = Math.cos(m.pitch), [hx, hz] = heading(m.yaw), v = m.v + 24; Object.assign(h, { x: m.x + hx * 2, y: m.y - 1, z: m.z + hz * 2, vx: hx * c * v - hz * h.side * 9, vy: Math.min(3, Math.sin(m.pitch) * v), vz: hz * c * v + hx * h.side * 9, yaw: m.yaw, pitch: m.pitch, v }); }
    else { const c = L.mid(f.s); Object.assign(h, { ox: f.x - c[0], oy: f.y - c[1], fall: Math.min(0, f.vy * .4), x: f.x, y: f.y - .3, s: f.s + 1.5, vx: 0, vy: 0, v: f.v + 14 }); }
    return true;
  }
  // What the enemy takes to be the rocket, while there is a copy of it in the air.
  bait() { const h = this.holo; return h && h.t < LIFE - .3 ? h : null; }
  float(L, f, dt) {
    const h = this.holo; if (!h) return; h.t += dt; if (h.t > LIFE) { this.holo = null; return; }
    if (h.world) {
      h.vy = Math.max(-46, h.vy - 15 * dt); const x = h.x + h.vx * dt, z = h.z + h.vz * dt; if (!h.down && L.solid(x, h.y + .5, z) && h.y > ground(x, z) + 1.5) { h.vx *= .05; h.vz *= .05; } else { h.x = x; h.z = z; } h.y += h.vy * dt; const g = Math.max(ground(h.x, h.z) + 1.1, -1e9);
      if (h.y < g || (h.vy < 0 && L.solid(h.x, h.y - .9, h.z))) { h.y = Math.max(g, h.y); h.vy = 0; h.down = true; const q = Math.exp(-dt * 3.4); h.vx *= q; h.vz *= q; }
      const v = Math.hypot(h.vx, h.vz); h.v = Math.hypot(v, h.vy); if (v > 2) h.yaw = yawOf(h.vx, h.vz); h.pitch = Math.max(-.75, Math.atan2(h.vy, Math.max(v, 14)));
    } else {
      const gap = h.s - f.s, sky = !!L.sky; h.v = f.v + (15 - gap) * 2.2; h.s += h.v * dt; h.fall = Math.max(sky ? -11 : -9, h.fall - (sky ? 10 : 13) * dt); h.oy += h.fall * dt; h.ox += h.side * (L.road ? 1.6 : sky ? 4 : 1.5) * Math.max(0, 1 - h.t * 1.2) * dt; h.ox *= Math.exp(-dt * .5); const c = L.mid(h.s), low = L.road ? .55 : sky ? h.oy : -L.wall(h.s, -Math.PI / 2) + .75; if (h.oy < low) { h.oy = low; h.fall = 0; h.down = true; } h.x = c[0] + h.ox; h.y = c[1] + h.oy;
    }
  }
  // Damage from fire that was meant for the rocket and went somewhere else. Small, and only where it lands.
  scathe(D, x, y, z, R) {
    this.did = 6; D.direct = false; for (const p of D.people) if (p.state !== 'ride' && p.state !== 'gone' && !p.lost && Math.hypot(p.x - x, p.y + 1 - y, p.z - z) < R) D.fell(p, x, z, R);
    for (const g of D.guns) if (!g.dead && Math.hypot(g.x - x, g.y - y, g.z - z) < R + .8) this.down(D, g); for (const c of D.trucks) if (!c.wreck && Math.hypot(Math.max(0, Math.hypot(c.x - x, c.z - z) - c.l * .7), c.y + 1 - y) < R * .5) D.smash(c, x, z, R);
    for (const a of D.aims) if (!a.done && a.at && !a.errand && !a.jewel && Math.hypot(a.at[0] - x, a.at[1] - y, a.at[2] - z) < a.r + R * .3) D.fulfil(a);
  }
  down(D, g) { if (g.dead) return; g.dead = true; g.wreck = 1; this.did = 6; D.burst(g.x, g.y, g.z, 1); D.billow(g.x, g.y, g.z, 2.4, 3.5, 1.6); D.shake = Math.max(D.shake, .8); this.pop([g.x, g.y, g.z], 2); }

  // ---- the shield. Everything that hurts asks here first and gets back what is left of the blow.
  soak(n, max, how, src) {
    if (this.safe) return 0;    if (!(this.shield > 0) || !(n > 0)) return n; const u = n / max * FULL, k = Math.min(u, this.shield); this.shield = this.shield - k < .01 ? 0 : this.shield - k; this.glow = Math.min(1.5, this.glow + .35 + k * .16); this.from = Math.random() * 6.283; this.play(this.shield > 0 ? 'ward' : 'wardoff'); if (this.mirror) this.riposte(how, src); return (u - k) / FULL * max;
  }
  save(f) { if (this.safe && f.end && !OVER.has(f.end)) { f.end = null; f.safe = Math.max(f.safe || 0, .5); return true; } if (f.end && !(this.shield > 0) && this.spare > 0 && !OVER.has(f.end)) { this.spare--; this.play('wardoff'); f.end = null; f.safe = Math.max(f.safe || 0, 1.4); f.jolt = 2.2; return true; } if (!f.end || !(this.shield > 0) || OVER.has(f.end)) return false; this.bash(); f.end = null; f.safe = Math.max(f.safe || 0, 1.1); f.jolt = Math.max(f.jolt || 0, 1.2); return true; }
  bash() { this.shield = Math.max(0, this.shield - FULL); this.glow = 1.6; this.from = null; this.play(this.shield > 0 ? 'ward' : 'wardoff'); }
  saves(D, hit) { // in the open: the ground and bare rock are bounced off, unless a target is right there
    if (this.safe) { D.safe = Math.max(D.safe || 0, .25); return true; }
    if (!(this.shield > 0) || !['sand', 'rock', 'mast'].includes(hit)) return false; const m = D.m; if (D.todo().some(a => { const g = a.found && !a.jewel && !a.errand && D.spot(a); return g && Math.hypot(g[0] - m.x, g[1] - m.y, g[2] - m.z) < 14; })) return false;
    this.bash(); D.safe = Math.max(D.safe || 0, 1.1); D.shake = Math.max(D.shake, 2.2); m.pitch = Math.max(m.pitch, .3); return true;
  }
  riposte(how, src) {
    if (this.echo > 0 || !['shot', 'sam', 'flak', 'laser', 'gunned', 'nade', 'missile', 'front', 'seeker', 'grenade'].includes(how)) return; this.echo = .1; const L = this.L, f = this.f; if (!L) return; this.did = 6;
    if (L.aims) { const D = L; let g = src; if (how === 'sam') g = D.guns.find(q => !q.dead && src && Math.hypot(q.x - src[0], q.z - src[2]) < 7); else if (how === 'flak') g = D.guns.find(q => !q.dead && src && Math.hypot(q.x - src[0], q.z - src[2]) < 3); if (!g || g.dead || g.lost) return; const p = [g.x, g.y + (g.size ? 1.2 : 0), g.z]; this.rays.push({ p, t: 0 }); this.play('ray');
      if (g.size) { if (!D.aims.some(a => a.who === g) && g.state !== 'ride' && g.state !== 'gone') { D.direct = false; D.fell(g, D.m.x, D.m.z, 3); } } else if (g.kind && (g.burnt = (g.burnt || 0) + 1) >= (g.kind === 'sam' ? 1 : 3)) this.down(D, g); return; }
    const c = this.prey(L, f).filter(q => !q.danger).sort((a, b) => a.d - b.d)[0]; if (!c) return; this.rays.push({ p: c.at(), t: 0 }); this.play('ray'); if ((c.id.burnt = (c.id.burnt || 0) + 1) >= c.hp) c.kill();
  }

  // ---- the squadron. What could be shot at just now: things on their way here first, then whoever sent them.
  prey(L, f) {
    const out = [], add = (id, d, danger, hp, at, kill, ok) => { if (!this.bolts.some(b => b.id === id && b.hp <= b.n)) out.push({ id, d, danger, hp, at, kill, ok }); };
    if (L.aims) {
      const D = L, m = D.m, [hx, hz] = heading(m.yaw), me = [m.x, m.y, m.z], sees = q => D.clear(m.x, m.y, m.z, ...q);
      for (const k of D.rockets) { const d = Math.hypot(k.x - m.x, k.y - m.y, k.z - m.z); if (k.rail > 0 || k.lost || k.lure || k.age < .7 || d > 170 || k.v[0] * (m.x - k.x) + k.v[1] * (m.y - k.y) + k.v[2] * (m.z - k.z) < 0) continue; add(k, d, true, 1, () => [k.x, k.y, k.z], () => { k.life = 0; D.rockets = D.rockets.filter(q => q !== k); D.burst(k.x, k.y, k.z, .9); D.billow(k.x, k.y, k.z, 2, 2.6, 1.5); this.pop([k.x, k.y, k.z], 1.8); }, () => k.life > 0); }
      if (D.seen) for (const g of D.guns) { if (g.dead || g.kind === 'light' || D.aims.some(a => a.thing === g)) continue; const d = Math.hypot(g.x - m.x, g.y - m.y, g.z - m.z); if (d > 190 || (g.x - m.x) * hx + (g.z - m.z) * hz < d * .25 || !sees([g.x, g.y + 1, g.z])) continue; add(g, d, false, 1, () => [g.x, g.y, g.z], () => this.down(D, g), () => !g.dead); }
      if (D.seen) for (const p of D.people) { if (p.kind !== 1 || p.lost || p.know !== 0 || p.state === 'gone' || p.state === 'ride' || D.aims.some(a => a.who === p)) continue; const d = Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z); if (d > 95 || (p.x - m.x) * hx + (p.z - m.z) * hz < d * .3 || !sees([p.x, p.y + 1.6, p.z])) continue; add(p, d + 60, false, 1, () => [p.x, p.y + 1.2, p.z], () => { D.direct = false; D.burst(p.x, p.y + 1, p.z, .5); D.fell(p, p.x - hx, p.z - hz, 4); this.pop([p.x, p.y + 1, p.z], 1); }, () => !p.lost && p.state !== 'gone'); }
      return out;
    }
    const at = (x, y, s) => this.spot(L, x, y, s), boom = (p, k) => { this.pop(p, k); f.jolt = Math.max(f.jolt || 0, .25); };
    if (L.sky) {
      for (const h of L.hunters) { const d = h.s - f.s; if (h.dead || h.gone || d < 12 || d > 190) continue; add(h, d, true, 1, () => at(h.x, h.y, h.s), () => { h.dead = true; boom(at(h.x, h.y, h.s), 2.4); }, () => !h.dead && !h.gone); }
      for (const o of L.junk) { const d = o.s - f.s; if (d < 26 || d > 130 || o.r > 4.5) continue; if (Math.hypot(o.x - f.x - f.vx * .25, o.y - f.y - f.vy * .25) > o.r + .9) continue; add(o, d, true, 1, () => at(o.x, o.y, o.s), () => { boom(at(o.x, o.y, o.s), 1 + o.r * .7); o.by = true; o.s = -1e4; }, () => o.s > 0); }
      for (const j of L.jets) { const d = j.s - f.s; if (j.t < 1.2 || d < 20 || d > 330) continue; add(j, d, false, 2, () => at(j.x, j.y, j.s), () => { boom(at(j.x, j.y, j.s), 5); L.jets = L.jets.filter(q => q !== j); }, () => L.jets.includes(j)); } return out;
    }
    if (L.road) {
      for (const n of L.nades) { const d = n.s - f.s; if (n.gone || n.t < .15 || d < 1) continue; add(n, d, true, 1, () => at(n.x, n.y, n.s), () => { n.gone = true; boom(at(n.x, n.y, n.s), 1.4); }, () => !n.gone && L.nades.includes(n)); }
      for (const m of L.darts) if (m.t > .7 && m.t < m.D - .2 && !m.done) add(m, 20 + 100 * (1 - m.t / m.D), true, 1, () => L.dart(m, m.t), () => { const p = L.dart(m, m.t); m.done = true; L.darts = L.darts.filter(q => q !== m); boom(p, 1.8); }, () => !m.done && m.t < m.D);
      for (const m of L.fronts) if (m.t > .4 && m.t < m.D - .2) add(m, 20 + 100 * (1 - m.t / m.D), true, 1, () => at(...L.front(m, m.t)), () => { const p = at(...L.front(m, m.t)); L.fronts = L.fronts.filter(q => q !== m); boom(p, 1.8); }, () => L.fronts.includes(m));
      for (const o of L.traffic) { const d = o.s - f.s; if (o.gone || o.hit || o.never || d < 12 || d > 60 || Math.abs(o.x - f.x - f.vx * .2) > o.hx + .5 || f.y > (o.y || 0) + o.y1 + .4) continue; add(o, d, true, o.k === 'bus' ? 2 : 1, () => at(o.x, 1, o.s), () => { boom(at(o.x, 1, o.s), 2); L.knock(o, o.x - f.x || 1, 12); L.ev.push(['boom', .7]); }, () => !o.hit && !o.gone); }
      for (const g of L.guards) { const d = g.s - f.s; if (g.out || d < 3 || d > 60) continue; add(g, d, false, 1, () => at(g.x, 1, g.s), () => { boom(at(g.x, 1, g.s), 1.8); L.smash(g, g.x - f.x); }, () => !g.out); }
      for (const h of L.helis) { if (h.t < 1.8 || h.hid) continue; add(h, h.s - f.s + 20, false, 2, () => at(h.x, h.y + 1, h.s), () => { boom(at(h.x, h.y + 1, h.s), 3.6); h.gone = true; L.helis = L.helis.filter(q => q !== h); L.ev.push(['boom', 1], ['crunch', 1]); }, () => L.helis.includes(h)); } return out;
    }
    for (const h of L.warm || []) { const d = h.s - f.s; if (h.dead || d < 5 || d > 80) continue; add(h, d, true, 1, () => at(h.x, h.y, h.s), () => { h.dead = true; boom(at(h.x, h.y, h.s), 1); }, () => !h.dead); }
    if (L.den) { for (const b of L.bombs) { const d = -b.p[2] - f.s; if (b.out || b.t < .2 || d < 2 || d > 45) continue; add(b, d, true, 1, () => [...b.p], () => { b.out = true; b.o = 0; boom([...b.p], 1.2); }, () => !b.out); }
      for (const g of L.foes) { const d = g.s - f.s; if (g.st === 'down' || g.st === 'idle' || d < 4 || d > 46) continue; add(g, d, false, 1, () => { const c = L.mid(g.s); return [c[0] + g.x, c[1] - FLOOR + 1.3, -g.s]; }, () => { const c = L.mid(g.s); fell_(L, g, [(c[0] + g.x - f.x) * 4, 7, -12]); boom([c[0] + g.x, c[1] - FLOOR + 1.3, -g.s], .7); }, () => g.st !== 'down'); } }
    for (const o of L.obs) { const d = o.s - f.s; if (o.gone || !BREAKS.has(o.kind) || d < 7 || d > 40) continue; const c = L.mid(o.s), c0 = L.mid(f.s), T = d / Math.max(10, f.v), X = c[0] + f.x - c0[0] + f.vx * Math.min(T, .4) * .4, Y = c[1] + f.y - c0[1] + f.vy * Math.min(T, .4) * .4; if (this.rod(L, o, X, Y, f.t + T) > .55) continue;
      const mid = () => { const [a, b] = L.rod(o, f.t), u = Math.max(0, Math.min(1, this.near_(a, b, X, Y))); return a.map((v, i) => v + (b[i] - v) * u); }; add(o, d, true, 1, mid, () => { const p = mid(); o.gone = true; this.broke = { o, p, a: L.rod(o, f.t) }; boom(p, 1.3); }, () => !o.gone); }
    return out;
  }
  near_(a, b, x, y) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; return l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0; }
  rod(L, o, x, y, t) { const [a, b] = L.rod(o, t), u = Math.max(0, Math.min(1, this.near_(a, b, x, y))); return Math.hypot(a[0] + (b[0] - a[0]) * u - x, a[1] + (b[1] - a[1]) * u - y) - L.thick(o, u); } // how far a point passes from the stone
  shoot(L, f) {
    const ready = this.crew.filter(c => c.load >= 1); if (!ready.length || this.pause > 0) return; this.pause = .12; const all = this.prey(L, f); if (!all.length) return; all.sort((a, b) => b.danger - a.danger || a.d - b.d); const t = all[0]; if (!t.danger && ready.length < 2) return; // one is always kept back for what may still come
    const c = ready[0], to = t.at(), P = this.at(c.i), d = near3(P, to), v = (L.aims ? L.m.v : f.v) + 105; c.load = 0; this.pause = .3; this.did = 6; this.bolts.push({ id: t.id, hp: t.hp, n: 1 + this.bolts.filter(b => b.id === t.id).length, t: 0, T: Math.max(.14, Math.min(L.aims ? 1.3 : .6, d / v)), p: P, side: c.i * 2.094 + this.t * 1.9, go: t }); this.play('mini');
  }
  at(i) { const F = this.fr, a = this.t * 1.9 + i * 2.094, R = F.R; return F.P.map((v, k) => v + (F.X[k] * Math.cos(a) + F.Y[k] * Math.sin(a)) * R + F.Z[k] * (.25 + .3 * Math.sin(this.t * 1.3 + i * 2))); }
  path(b, u) { const to = b.last, w = Math.sin(u * Math.PI) * Math.min(3.5, near3(b.p, to) * .07), F = this.fr, c = Math.cos(b.side), s = Math.sin(b.side); return b.p.map((v, k) => v + (to[k] - v) * u + (F.X[k] * c + F.Y[k] * s) * w); }

  // ---- every step of flight
  step(L, f, dt) {
    this.L = L; this.f = f; this.t += dt; this.wait = Math.max(0, this.wait - dt); this.pause -= dt; this.echo -= dt; this.did -= dt; this.glow *= Math.exp(-dt * 3.2); { const c = this.crew.filter(c => c.load < 1).sort((a, b) => b.load - a.load)[0]; if (c) c.load = Math.min(1, c.load + dt / RECHARGE); } // one at a time
    if (L.aims) { const m = L.m, c = Math.cos(m.pitch), [hx, hz] = heading(m.yaw), Z = [hx * c, Math.sin(m.pitch), hz * c], X = [Math.cos(m.yaw), 0, Math.sin(m.yaw)]; this.fr = { P: [m.x, m.y, m.z], X, Y: V.cross(X, Z), Z, R: 1.9 }; }
    else if (L.road || L.sky) { const [X, Y, Z] = L.axes(f.s); this.fr = { P: L.at(f.x, f.y, f.s), X, Y, Z, R: L.road ? 1.05 : 1.6 }; } else this.fr = { P: [f.x, f.y, -f.s], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, -1], R: 1.1 };
    this.float(L, f, dt); if (this.holo && !L.aims) this.draws(L, f);
    for (const b of this.bolts) { b.t += dt; if (b.go.ok()) b.last = b.go.at(); else if (!b.dud) { b.dud = true; b.T = Math.min(b.T, b.t + .1); } b.last ||= b.p; if (b.t >= b.T) { b.done = true; if (!b.dud) { b.id.shot_ = (b.id.shot_ || 0) + 1; if (b.id.shot_ >= b.hp) { b.go.kill(); this.play('pop'); } else { this.pop(b.last, 1.2); this.play('pop'); } } } }
    this.bolts = this.bolts.filter(b => !b.done); for (const r of this.rays) r.t += dt; this.rays = this.rays.filter(r => r.t < .24); for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < .8);
    if (this.crew.length && !(L.aims && L.off) && !(L.sky && f.s < 150) && !(f.safe > 1.6)) this.shoot(L, f); if (L.aims) this.settle(L);
  }
  settle(D) { // something was destroyed while the rocket is still in the air
    if (D.off || !(this.did > 0)) return; const a = D.aims.filter(a => a.done && !a.shown && !a.errand && !a.jewel); if (!a.length) return;
    if (D.todo().length) { for (const q of a) q.shown = true; return; } const g = D.spot(a[0]), m = D.m; D.why = 'target'; D.rocketsLeft = D.rockets_ - D.fired; D.between = AFTER; D.blast = { x: g[0], y: g[1], z: g[2], t: 0 }; this.pop([m.x, m.y, m.z], 1); D.linger();
  }
  draws(L, f) { // on a road, in a cave or in the sky: what the fire drawn to the copy does where it lands
    const h = this.holo, q = this.bait(); if (!q) return;
    if (L.hall) for (const w of L.warm) if (!w.dead && Math.abs(w.s - h.s) < 1.4 && Math.hypot(w.x - h.x, w.y - h.y) < 2.6) { w.dead = true; const p = [w.x, w.y, -w.s]; this.pop(p, 1.4); this.play('pop'); for (const o of L.obs) if (!o.gone && BREAKS.has(o.kind) && Math.abs(o.s - w.s) < 4) { o.gone = true; this.broke = { o, p, a: L.rod(o, f.t) }; } }
    if (L.den) for (const b of L.shots) if (b.lure) for (const g of L.foes) { if (g === b.by || g.st === 'down') continue; const c = L.mid(g.s); if (Math.hypot(b.p[0] - c[0] - g.x, b.p[2] + g.s) < .75 && b.p[1] < c[1] - FLOOR + 3) { fell_(L, g, [b.v[0] * .1, 5, b.v[2] * .12]); b.t = 9; break; } }
    if (L.road) for (const b of L.tracers) if (b.lure && b.t > .03) for (const g of L.guards) if (!g.out && Math.abs(b.p[2] - g.s) < 2.4 && Math.abs(b.p[0] - g.x) < 1.1 && b.p[1] < 1.8) { b.t = 9; if ((g.holed = (g.holed || 0) + 1) > 3) L.smash(g, g.x - f.x); break; }
    if (L.sky) for (const w of L.hunters) if (!w.dead && Math.abs(w.s - h.s) < 5 && Math.hypot(w.x - h.x, w.y - h.y) < 5) { w.dead = true; const p = L.at(w.x, w.y, w.s); this.pop(p, 3); this.play('pop'); for (const o of L.junk) if (Math.hypot(o.x - w.x, o.y - w.y, o.s - w.s) < 9 + o.r) { this.pop(L.at(o.x, o.y, o.s), 1 + o.r * .6); o.by = true; o.s = -1e4; } }
  }

  // ---- resurrection
  canRise(end) { return this.on.has('rise') && !this.risen && !OVER.has(end); }

  // ---- how it all looks. put: place a dot (x, y, z, light, size, hue); hue GHOST is the cold blue light of the projector.
  // o: P, X, Y, Z (right, up, forward of the rocket), k (its size), eye, lift (0 to 1 while it rises), under (where the wreck lies)
  paint(put, o) {
    const { P, X, Y, Z, k, eye } = o, t = this.t, S = Math.sin, C = Math.cos, far = p => 1 + Math.min(2.4, near3(p, eye) / 62);
    const at = (p, a, b, c) => [p[0] + X[0] * a + Y[0] * b + Z[0] * c, p[1] + X[1] * a + Y[1] * b + Z[1] * c, p[2] + X[2] * a + Y[2] * b + Z[2] * c];
    if (o.lift !== undefined) return this.ascend(put, o, at);
    if (this.holo) { // the copy: the same body in thin blue light, cut by moving lines, never quite still
      const h = this.holo, p = this.L.aims ? [h.x, h.y, h.z] : this.spot(this.L, h.x, h.y, h.s), G = ghost_(), n = G.length / 7, d = far(p), on = Math.min(1, h.t * 5) * Math.min(1, (LIFE - h.t) * 2.5), blink = h.t > LIFE - 1 && S(t * 60) > .2 ? .35 : 1; let F = Z, U = Y;
      if (this.L.aims) { const c = C(h.pitch), [hx, hz] = heading(h.yaw); F = [hx * c, S(h.pitch), hz * c]; U = V.cross([C(h.yaw), 0, S(h.yaw)], F); } else { const w = Math.max(-.6, h.fall * .035); F = V.norm(Z.map((v, i) => v + Y[i] * w)); } const R = V.norm(V.cross(F, U)); U = V.cross(R, F); const slip = S(t * 23) * S(t * 7.3) > .72 ? .16 : 0, grow = k * (1 + .25 * Math.exp(-h.t * 6)) * (this.L.aims || this.L.sky ? 1 + Math.min(1.1, near3(p, eye) / 40) : 1);
      for (let i = 0; i < n; i++) { const q = i * 7, z = G[q + 2], band = .5 + .5 * S(z * 11 - t * 17), off = slip * S(Math.floor(z * 6) * 9.1), a = G[q] + off, b = G[q + 1], face = .55 + .45 * Math.abs(G[q + 3] * .6 + G[q + 4] * .8), l = (.62 + 1.25 * band * band * band) * face * on * blink; put(p[0] + (R[0] * a + U[0] * b - F[0] * z) * grow, p[1] + (R[1] * a + U[1] * b - F[1] * z) * grow, p[2] + (R[2] * a + U[2] * b - F[2] * z) * grow, l, .72 * d, GHOST); }
      for (let i = 0; i < 70; i++) { const u = (i * .618 + t * 2.3) % 1, a = i * 2.4, w = .13 * (1 - u); put(p[0] - F[0] * (1.3 + u * 1.5) * k + (R[0] * C(a) + U[0] * S(a)) * w, p[1] - F[1] * (1.3 + u * 1.5) * k + (R[1] * C(a) + U[1] * S(a)) * w, p[2] - F[2] * (1.3 + u * 1.5) * k + (R[2] * C(a) + U[2] * S(a)) * w, (1.3 - u) * on * blink, .8 * d, GHOST); }
      for (let j = 0; j < 2; j++) { const u = (t * .9 + j * .5) % 1, z = 1.9 - 3.6 * u, w = (.42 + .1 * S(u * 9)) * k; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; put(p[0] + (R[0] * C(a) + U[0] * S(a)) * w + F[0] * z * k, p[1] + (R[1] * C(a) + U[1] * S(a)) * w + F[1] * z * k, p[2] + (R[2] * C(a) + U[2] * S(a)) * w + F[2] * z * k, .75 * S(u * Math.PI) * on, .6 * d, GHOST); } }
      if (h.t < .5) for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, w = .4 + h.t * 7; put(...at(P, C(a) * w, S(a) * w, 0), 1.4 * (1 - h.t * 2), .8, GHOST); } // it splits off with a ring of light
    }
    if (this.max && o.on !== false) { // a bubble, all but unseen until something strikes it
      const left = this.shield / this.max, g = this.glow, seen = this.shield > 0 ? 1 : Math.min(1, g * 1.2); if (seen > .03) { const N = 460, flick = left < .3 && S(t * 31) > .3 ? .4 : 1; for (let i = 0; i < N; i++) { const u = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - u * u), a = i * 2.399963 + t * .25, w = this.shield > 0 ? 1 : 1 + (1 - seen) * 1.6, rim = Math.pow(1 - Math.abs(u), 2); let l = .055 + .1 * Math.pow(.5 + .5 * S(u * 7 - t * 3), 8) + .06 * rim; if (g > .02) { const d = this.from === null ? 0 : 1 - C(a - this.from) * q, wave = Math.exp(-Math.pow((d - (1.5 - g) * 1.4) * 2.6, 2)); l += g * (.22 + 1.3 * (this.from === null ? .55 : wave)); } put(...at(P, C(a) * q * 1.02 * k * w, S(a) * q * 1.02 * k * w, u * 2.45 * k * w - .3), l * seen * flick, .62 + .3 * Math.min(1, g), GHOST); }
        if (this.mirror && this.shield > 0) for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, s = i % 2 ? 1 : -1, z = S(a * 2 + t * 1.7 * s) * .9; put(...at(P, C(a) * 1.08 * k, S(a) * 1.08 * k, z * k), .3 + .7 * Math.pow(.5 + .5 * S(a * 3 - t * 6 * s), 6) + .5 * g, .62, GHOST); } }
    }
    if (o.on !== false) for (const c of this.crew) { const p = this.at(c.i), G = ghost_(), s = .3 * k, full = c.load >= 1; for (let i = 0; i < 84; i++) { const q = (i * 6 % 510) * 7, z = G[q + 2], u = (1.3 - z) / 3.4, live = u < c.load; if (!live) continue; const face = .5 + .5 * Math.max(0, G[q + 4]); put(...at(p, G[q] * s * 1.25, G[q + 1] * s * 1.25, -z * s), live ? (full ? .95 : .55) * face + (full ? 0 : .8 * Math.max(0, 1 - Math.abs(u - c.load) * 12)) : .14, .62, full ? 0 : GHOST); } if (full) for (let i = 0; i < 12; i++) { const u = (i * .618 + t * 5) % 1, w = .06 * (1 - u); put(...at(p, C(i * 2.4) * w, S(i * 2.4) * w, -(1.35 * s + u * .55)), (1.5 - u) * (full ? 1 : .45), .62, 4); } }
    for (const b of this.bolts) { if (!b.last) continue; const u = Math.min(1, b.t / b.T); for (let i = 0; i < 34; i++) { const w = u - i * .011 * (1 + i * .03); if (w < 0) break; const p = this.path(b, w), d = far(p), e = i * .006; put(p[0] + S(i * 9) * e, p[1] + C(i * 7) * e, p[2] + S(i * 5) * e, i < 5 ? 1.9 : 1.5 * (1 - i / 34), (i < 5 ? 1.15 : .85) * d, i < 5 ? GHOST : 4); } }
    for (const r of this.rays) { const l = 1.9 * (1 - r.t / .24), D = near3(P, r.p), n = Math.min(260, 70 + D | 0); for (let i = 0; i < n; i++) { const u = (i + Math.random()) / n, p = P.map((v, j) => v + (r.p[j] - v) * u), w = .05 * far(p); put(p[0] + (Math.random() - .5) * w, p[1] + (Math.random() - .5) * w, p[2] + (Math.random() - .5) * w, l, .75 * far(p), GHOST); } for (let i = 0; i < 30; i++) { const a = i * 2.4, w = .5 * far(r.p) * Math.sqrt(i / 30); put(...at(r.p, C(a) * w, S(a) * w, 0), l, 1 * far(r.p), GHOST); } }
    for (const b of this.pops) { const u = b.t / .8, w = (.5 + 2.1 * (1 - Math.exp(-b.t * 8))) * b.k, n = 170, d = far(b.p); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.399963, m = w * (.55 + .6 * ((i * .618) % 1)); put(b.p[0] + C(a) * q * m, b.p[1] + y * m + u * u * b.k, b.p[2] + S(a) * q * m, 2.1 * Math.pow(1 - u, 1.6 + (i % 3) * .5), .95 * d, 4); } if (b.t < .3) for (let i = 0; i < 50; i++) { const a = i / 50 * 6.283; put(...at(b.p, C(a) * b.t * 16 * b.k * .6, S(a) * b.t * 16 * b.k * .6, 0), 1.5 * (1 - b.t / .3), .8 * d, 0); } }
  }
  // It comes back: light falls on the wreck from above, wheels turn within wheels, six wings open, and every dot of the body finds its place again.
  ascend(put, o, at) {
    const { P, X, Y, Z, k, eye, lift: u, under } = o, t = this.t, S = Math.sin, C = Math.cos, G = ghost_(), e = (a, b) => { const q = Math.max(0, Math.min(1, (u - a) / (b - a))); return q * q * (3 - 2 * q); }, open = e(.18, .55), shut = 1 - e(.86, 1), sky = o.up || [0, 1, 0], hue = 0, tall = o.tall || 30, W = under || P;
    const n = G.length / 7, B = this.dust ||= Array.from({ length: 1500 }, (_, i) => { const r = S(i * 127.1) * 43758.5, a = r - Math.floor(r), q = S(i * 311.7) * 9871.3, b = q - Math.floor(q); return [a * 6.283, .4 + 5.5 * Math.sqrt(b), a * .45]; });
    for (let i = 0; i < 1500; i++) { const q = (i % n) * 7, [a, w, late] = B[i], g = e(.06 + late * .8, .5 + late), s = 1 - g, tw = a + s * 7 + (1 - s) * 0, x = G[q] * k, y = G[q + 1] * k, z = -G[q + 2] * k, H = at(P, x, y, z), r = w * s, A = tw; put(H[0] * g + (W[0] + C(A) * w) * s + X[0] * C(A) * r * g, H[1] * g + (W[1] + .15 + s * g * 6) * s, H[2] * g + (W[2] + S(A) * w) * s + X[2] * C(A) * r * g, (.35 + 1.1 * g + .8 * S(g * Math.PI)) * Math.min(1, u * 8), .7 + .3 * s, s > .5 && i % 3 ? 4 : hue); }
    // shafts of light coming down
    const fall = e(0, .16); for (let j = 0; j < 9; j++) { const a = j * .698 + .2 * S(t * .5 + j), r0 = j ? 1.1 + .5 * (j % 3) : 0, lean = j ? 2.2 + (j % 4) : 0, l = (j ? .75 : 1.3) * fall * shut * (.75 + .25 * S(t * 3 + j * 2)); if (l < .02) continue; const m = j ? 190 : 420, big = o.big || 1; for (let i = 0; i < m; i++) { const v = (Math.abs(S(i * 12.9898 + j * 7) * 43758.5) % 1 + t * .35 * (1 + j % 3 * .3)) % 1, h = tall * (1 - v) * (v > 1 - fall ? 1 : fall), w = (j ? .25 + h * .03 : .35 + .07 * h) * Math.sqrt((i * .7549) % 1), b = i * 2.399, x = C(a) * (r0 + lean * h / tall) + C(b) * w, z = S(a) * (r0 + lean * h / tall) + S(b) * w; put(P[0] + x + sky[0] * h, P[1] + sky[1] * h - .3, P[2] + z + sky[2] * h, l * (.35 + .9 * v), .8 * big, hue); } }
    // wheels within wheels, their rims set with eyes
    if (open > .02) for (let j = 0; j < 4; j++) { const r = (1.75 + j * .52) * k * (.35 + .65 * open) * (1 + (1 - shut) * 2.4), a = t * (1.1 - j * .16) * (j % 2 ? 1 : -1) + j * 1.1, b = j * .8 + t * .4 * (j % 2 ? -1 : 1), m = 260, U = [C(a), S(a) * S(b), S(a) * C(b)], Q = [-S(a) * .2, C(b), -S(b)], l = (.75 + .25 * S(t * 4 + j)) * open * shut; for (let i = 0; i < m; i++) { const c = i / m * 6.283 + t * .8 * (j % 2 ? 1 : -1), w = r * (1 + (i % 2) * .035); put(...at(P, (U[0] * C(c) + Q[0] * S(c)) * w, (U[1] * C(c) + Q[1] * S(c)) * w, (U[2] * C(c) + Q[2] * S(c)) * w), (.4 + .9 * Math.pow(.5 + .5 * S(c * 4 - t * 7), 4)) * l * 1.25, .8 * (o.big || 1), hue); }
      for (let q = 0; q < 8; q++) { const c = q / 8 * 6.283 + t * .3, wide = Math.max(.12, S(t * 1.7 + q * 2.1 + j) > -.92 ? 1 : .1); for (let i = 0; i < 15; i++) { const v = i / 14 * 6.283, pu = i > 10, dx = pu ? C(i * 2.4) * .025 : C(v * 1.27) * .15, dy = pu ? S(i * 2.4) * .025 : S(v * 1.27) * .065 * wide, cc = c + dx / r, w = r + dy; put(...at(P, (U[0] * C(cc) + Q[0] * S(cc)) * w, (U[1] * C(cc) + Q[1] * S(cc)) * w, (U[2] * C(cc) + Q[2] * S(cc)) * w), (pu ? 2.1 : 1.3) * l, .7 * (o.big || 1), hue); } } }
    // six wings
    const wing = e(.4, .72) * (1 - e(.93, 1)); if (wing > .02) for (let j = 0; j < 6; j++) { const side = j % 2 ? 1 : -1, row = j >> 1, lift = [.95, .28, -.42][row] + .16 * S(t * 3.2 - row * .5) * wing, len = [3.9, 4.5, 3.3][row] * k * wing; for (let i = 0; i < 288; i++) { const v = (i % 48) / 48, f = Math.floor(i / 48) / 6, a = lift + .85 * v * (1 - v) + f * .1, drop = f * (.35 + 1.15 * S(v * 2.6)) * k * .75, x = side * (.24 + C(a) * v * len), y = S(a) * v * len + .35 * S(v * 3) * k - drop; put(...at(P, x, y, -.5 - .35 * v - f * .35), (.5 + .95 * (1 - f) + .3 * S(v * 30 - t * 5)) * wing, .85 * (o.big || 1), hue); } }
    const g = e(.9, 1); if (g > 0) for (let i = 0; i < 380; i++) { const y = 1 - 2 * (i + .5) / 380, q = Math.sqrt(1 - y * y), a = i * 2.399963, w = (.4 + 6.5 * g) * k; put(...at(P, C(a) * q * w, y * w, S(a) * q * w), 2 * (1 - g * .6), 1, hue); }
  }
}
