// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// Free roam leaves marks. Every rocket blows a hole that stays, buildings come down when they have had enough, and bridges fall span by span. What is down stays down, from one visit to the next, until the bomb goes off.
const TYNE_RUIN = { key: 'missile-crisis-tyne-ruins', R: 24, span: 32, most: 900,
  names: { tyne: 'The Tyne Bridge', high: 'The High Level Bridge', swing: 'The Swing Bridge', millennium: 'The Millennium Bridge', edward: 'The King Edward Bridge', metro: 'The Metro bridge', redheugh: 'The Redheugh Bridge' },
  read() { try { const l = JSON.parse(localStorage.getItem(this.key) || '[]'); return Array.isArray(l) ? l.filter(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)) : []; } catch { return []; } },
  write(l) { if (typeof DEV !== 'undefined' && DEV.on) return; try { l.length ? localStorage.setItem(this.key, JSON.stringify(l)) : localStorage.removeItem(this.key); } catch { } } };
// What has been hit and what is down. It knows nothing of the picture; it hands that a list of what to change.
class TyneRuin {
  constructor() {
    const T = TYNE; this.hits = []; this.cells = new Map(); this.hurt = new Map(); this.fell = new Set(); this.spans = {}; this.struck = {}; this.due = []; this.queue = []; this.t = 0; TYNE.ruin = this;
    if (!T.blocks) { // every building by where it stands, and every bridge by its spans
      T.blocks = new Map(); T.builds.forEach((b, i) => { const xs = b.p.map(q => q[0]), zs = b.p.map(q => q[1]); b.at = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; b.mid = [(b.at[0] + b.at[1]) / 2, (b.at[2] + b.at[3]) / 2]; b.hp = Math.max(1, Math.min(8, Math.round(b.area * (b.h - b.y) / 14000))); b.keep = [[0, 0], ...b.p.map(q => [q[0] - b.mid[0], q[1] - b.mid[1]])].some(q => TYNE_ROOMS.at(b.mid[0] + q[0] * .9, b.mid[1] + q[1] * .9)); for (let x = Math.floor(b.at[0] / 64); x <= Math.floor(b.at[1] / 64); x++) for (let z = Math.floor(b.at[2] / 64); z <= Math.floor(b.at[3] / 64); z++) { const k = x + '|' + z; T.blocks.has(k) || T.blocks.set(k, []); T.blocks.get(k).push(i); } });
      for (const b of T.solid.bridges) { const ks = [...b.by.keys()].map(k => Math.floor(k * 8 / TYNE_RUIN.span)); b.ends = [Math.min(...ks), Math.max(...ks)]; }
    }
    this.all = T.builds.filter(b => !b.keep).length + T.solid.bridges.reduce((a, b) => a + b.ends[1] - b.ends[0] + 1, 0); for (const b of T.solid.bridges) this.spans[b.key] = new Map();
    for (const p of TYNE_RUIN.read()) this.hit(...p, false); for (const d of this.due) this.drop(d, false); this.due = [];
  }
  get down() { return this.fell.size + Object.values(this.spans).reduce((a, m) => { for (const v of m.values()) if (v > 1) a++; return a; }, 0); }
  get share() { return this.down / this.all * 100; }
  get status() { const s = this.share; return (s > 0 && s < 10 ? Math.max(.1, s).toFixed(1) : Math.floor(s)) + '% destroyed'; }
  static inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, d] = p[i], [e, f] = p[j]; if (d > z !== f > z && x < (e - a) * (z - d) / (f - d) + a) c = !c; } return c; }
  static far(p, x, z) { if (TyneRuin.inside(p, x, z)) return 0; let m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[j], dx = p[i][0] - a, dz = p[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; }
  gone(x, y, z) { const l = this.cells.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (l) for (const h of l) if ((x - h[0]) ** 2 + (y - h[1]) ** 2 + (z - h[2]) ** 2 < 290) return true; return false; } // inside a hole that has been blown
  out(key, u) { return this.spans[key].get(Math.floor(u / TYNE_RUIN.span)) > 1; } // this stretch of a bridge has fallen
  air(x, y, z) { if (this.gone(x, y, z)) return true; for (const b of TYNE.solid.bridges) { const m = this.spans[b.key]; if (!m.size || y < 1 || y > b.top + 12) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, w = -dx * b.s + dz * b.c; if (Math.abs(w) < b.wide && m.get(Math.floor(u / TYNE_RUIN.span)) > 1) return true; } return false; }
  hit(x, y, z, live = true) {
    const R = TYNE_RUIN.R, h = [x, y, z], r = Math.round; this.hits.push([r(x), r(y), r(z)]); for (let i = Math.floor((x - 18) / 32); i <= Math.floor((x + 18) / 32); i++) for (let j = Math.floor((z - 18) / 32); j <= Math.floor((z + 18) / 32); j++) { const k = i * 4096 + j; this.cells.has(k) || this.cells.set(k, []); this.cells.get(k).push(h); }
    if (!live) this.queue.push({ k: 'hole', at: h }); this.queue.push({ k: 'top', at: h, live });
    const near = new Set(); for (let i = Math.floor((x - R) / 64); i <= Math.floor((x + R) / 64); i++) for (let j = Math.floor((z - R) / 64); j <= Math.floor((z + R) / 64); j++) for (const b of TYNE.blocks.get(i + '|' + j) || []) near.add(b);
    for (const i of near) { const b = TYNE.builds[i]; if (b.keep || this.fell.has(i) || y > b.h + R * .5 || TyneRuin.far(b.p, x, z) > R * .7) continue; const n = (this.hurt.get(i) || 0) + 1; this.hurt.set(i, n); if (n >= b.hp) { this.fell.add(i); this.due.push({ i, at: h, t: .15 + Math.random() * .5 }); } }
    for (const b of TYNE.solid.bridges) { const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, w = -dx * b.s + dz * b.c, S = TYNE_RUIN.span; if (y > b.top + R * .5 || Math.abs(w) > b.wide + R * .5 || Math.abs(u) > b.far + R) continue;
      const m = this.spans[b.key], [lo, hi] = b.ends; for (let k = Math.max(lo, Math.floor((u - 12) / S)); k <= Math.min(hi, Math.floor((u + 12) / S)); k++) { const n = (m.get(k) || 0) + 1; if (n === 2) { m.set(k, 1.5); this.due.push({ key: b.key, k, at: h, t: .2 + Math.random() * .3 }); } else if (n < 2) m.set(k, n); }
      const n = this.struck[b.key] = (this.struck[b.key] || 0) + 1, mid = u / S; if (n === 5) { for (let k = lo; k <= hi; k++) if (!(m.get(k) > 1)) { m.set(k, 1.5); this.due.push({ key: b.key, k, at: null, t: .6 + Math.abs(k + .5 - mid) * .34 }); } this.due.push({ say: TYNE_RUIN.names[b.key] + ' is down.', t: 1.2 }); } } // after five hits the rest follows, span after span
    if (live) { if (this.hits.length > TYNE_RUIN.most) this.hits.shift(); if (!this.mute) TYNE_RUIN.write(this.hits); }
  }
  drop(d, live, W) {
    if (d.say) { if (live) W.say(d.say); return; }
    if (d.key) { const b = TYNE.solid.bridges.find(q => q.key === d.key), u = (d.k + .5) * TYNE_RUIN.span, x = b.x + b.c * u, z = b.z + b.s * u; this.spans[d.key].set(d.k, 2); this.queue.push({ k: 'span', key: d.key, n: d.k, at: d.at || [x, Math.min(b.top, 34) + 6, z], live }); if (live) this.noise(W, x, Math.min(b.top * .5, 26), z, 12, 5); return; }
    const b = TYNE.builds[d.i], [X, Z, C, GW, GH] = TYNE_DATA.grid; TYNE.whole ||= TYNE.city.slice(); for (let i = Math.max(0, Math.floor((b.at[0] - 2 - X) / C)); i <= Math.min(GW - 1, Math.floor((b.at[1] + 2 - X) / C)); i++) for (let j = Math.max(0, Math.floor((b.at[2] - 2 - Z) / C)); j <= Math.min(GH - 1, Math.floor((b.at[3] + 2 - Z) / C)); j++) if (TyneRuin.far(b.p, X + (i + .5) * C, Z + (j + .5) * C) < 1.6) TYNE.city[j * GW + i] = 0;
    this.queue.push({ k: 'build', b, at: [d.at[0], Math.min(d.at[1], b.y + 8), d.at[2]], live }); if (live) this.noise(W, b.mid[0], (b.y + b.h) / 2, b.mid[1], Math.min(40, (b.at[1] - b.at[0]) / 2), Math.min(40, (b.at[3] - b.at[2]) / 2));
  }
  noise(W, x, y, z, w, d) { const r = Math.random, near = Math.hypot(x - W.m.x, z - W.m.z) < 500; if (!near) return; W.sounds.push('crack', 'thud'); W.shake = Math.max(W.shake, 2); W.debris.shatter(x, y, z, Math.min(14, w), 5, Math.min(14, d), .9); for (let i = 0; i < 130; i++) { const a = r() * 6.283, s = 4 + r() * 13; W.puff(x + (r() * 2 - 1) * w, y * r(), z + (r() * 2 - 1) * d, Math.cos(a) * s, 1 + r() * 7, Math.sin(a) * s, 1.4 + r() * 2.8, 2.4, .8, r() < .1 ? 2 : 0); } }
  veil(r) { // nothing drives, shines or hangs where there is no longer anything to hold it. Returns what puts things back
    if (!this.hits.length) return null; const own = Object.hasOwn(r, 'put') ? r.put : null, put = r.put.bind(r), B = TYNE_PARK.bomb; r.put = (x, y, z, l, s, h) => { if (y > 110 || Math.abs(x - B[0]) + Math.abs(z - B[2]) < 16 || !this.air(x, y, z)) put(x, y, z, l, s, h); }; return () => { if (own) r.put = own; else delete r.put; };
  }
  step(dt, W) { for (const d of this.due) if ((d.t -= dt) <= 0) this.drop(d, true, W); this.due = this.due.filter(d => d.t > 0); if (W.off && this.due.length && !W.scene && !W.hurry) W.between = Math.max(W.between, 1.2); } // the next rocket waits until the last of it has come down
}
// The picture's side: dots are lifted out of the pieces of the city, thrown about as loose debris, and laid back down as rubble.
const TYNE_SCAR = {
  rubble(x, z) { return Math.max(ground(x, z), .1) + .1 + Math.random() ** 2 * 2.2; },
  load(r, o) { let c = this.open.get(o); if (!c) { const gl = r.gl, read = (b, n) => { const a = new Float32Array(n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, a); return a; }; o.sum ??= (gl.bindBuffer(gl.ARRAY_BUFFER, o.dots.b), gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) / 28); c = { q: read(o.dots.b, o.sum * 7), s: read(o.solid.b, o.solid.n * 3), dq: false, ds: false }; this.open.set(o, c); } return c; },
  open: new Map(),
  flush(r) { const gl = r.gl; for (const [o, c] of this.open) { if (c.dq) { gl.bindBuffer(gl.ARRAY_BUFFER, o.dots.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, c.q); } if (c.ds) { gl.deleteBuffer(o.solid.b); gl.deleteVertexArray(o.solid.v); o.solid = r.R.vao(c.s.length ? c.s : new Float32Array(9), [3]); } } this.open.clear(); },
  near(r, x0, x1, z0, z1, f) { for (const o of r.tyneObjs) if (!o.loose && !o.src.broken && o.x + o.r > x0 && o.x - o.r < x1 && o.z + o.r > z0 && o.z - o.r < z1) f(o); },
  lay(q, i, M, x, z, k) { const a = Math.random() * 6.283, s = k * Math.sqrt(Math.random()), X = x + Math.cos(a) * s, Z = z + Math.sin(a) * s, dx = X - M[12], dz = Z - M[14]; q[i] = dx * M[0] + dz * M[2]; q[i + 1] = this.rubble(X, Z) - M[13]; q[i + 2] = dx * M[8] + dz * M[10]; q[i + 3] = (Math.random() - .5) * .8; q[i + 4] = Math.random() < .12 ? 2.3 : 1; q[i + 5] = (Math.random() - .5) * .8; }, // M only turns and moves
  // Everything that passes the test comes loose. Live, it flies as a piece of its own until it has settled.
  take(r, box, test, at, live, c) {
    this.near(r, ...box, o => { const d = this.load(r, o), M = o.M, q = d.q, got = []; for (let i = 0; i < q.length; i += 7) { const a = q[i], b = q[i + 2], x = a * M[0] + b * M[8] + M[12], z = a * M[2] + b * M[10] + M[14], y = q[i + 1] + M[13]; if (y > -50 && test(x, y, z)) got.push(i); }
      const s = d.s; for (let i = 0; i < s.length; i += 9) { const a = (s[i] + s[i + 3] + s[i + 6]) / 3, b = (s[i + 2] + s[i + 5] + s[i + 8]) / 3, x = a * M[0] + b * M[8] + M[12], z = a * M[2] + b * M[10] + M[14]; if (test(x, (s[i + 1] + s[i + 4] + s[i + 7]) / 3 + M[13], z)) { s.fill(0, i, i + 9); d.ds = true; } }
      if (!got.length) return; d.dq = true; const spots = got.map(i => [q[i] * M[0] + q[i + 2] * M[8] + M[12], q[i] * M[2] + q[i + 2] * M[10] + M[14]]);
      if (live) { const f = new Float32Array(got.length * 7); got.forEach((i, n) => { f.set(q.subarray(i, i + 7), n * 7); q[i + 1] = -999; }); const e = { ...o, dots: r.R.vao(f, [3, 3, 1]), solid: r.R.vao(new Float32Array(9), [3]), M, loose: true, big: false, small: 60, own: [], src: { broken: { x: at[0], y: at[1], z: at[2], t: 0 } }, t0: c, host: o, got, spots }; r.objs.push(e); this.air.push(e); }
      else got.forEach((i, n) => this.lay(q, i, M, ...spots[n], 9)); });
  },
  air: [],
  // A hole that the shaders no longer carry is cut into the pieces themselves.
  cut(r, [x, y, z]) { const R2 = 18.7 ** 2 * .94, inn = (a, b, c) => (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2 < R2; this.near(r, x - 19, x + 19, z - 19, z + 19, o => { const d = this.load(r, o), M = o.M, q = d.q, W = (a, b) => [a * M[0] + b * M[8] + M[12], a * M[2] + b * M[10] + M[14]]; for (let i = 0; i < q.length; i += 7) { const [X, Z] = W(q[i], q[i + 2]); if (inn(X, q[i + 1] + M[13], Z)) { this.lay(q, i, M, X, Z, 14); d.dq = true; } }
      const out = []; let any = false; const go = (t, n) => { const P = [0, 3, 6].map(i => { const [X, Z] = W(t[i], t[i + 2]); return [X, t[i + 1] + M[13], Z]; }), lo = [0, 1, 2].map(i => Math.min(P[0][i], P[1][i], P[2][i])), hi = [0, 1, 2].map(i => Math.max(P[0][i], P[1][i], P[2][i])), D = [x, y, z].map((v, i) => Math.max(0, lo[i] - v, v - hi[i])); if (D[0] ** 2 + D[1] ** 2 + D[2] ** 2 > R2) return out.push(...t); const all = P.every(p => inn(...p)); if (all) { any = true; return; } const L = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); if (!n || L < 5) { if (inn((P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3, (P[0][2] + P[1][2] + P[2][2]) / 3)) any = true; else out.push(...t); return; } const a = t.slice(0, 3), b = t.slice(3, 6), c = t.slice(6, 9), m = (p, q) => p.map((v, i) => (v + q[i]) / 2), ab = m(a, b), bc = m(b, c), ca = m(c, a); for (const u of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) go(u.flat(), n - 1); };
      for (let i = 0; i < d.s.length; i += 9) go(Array.from(d.s.subarray(i, i + 9)), 5); if (any) { d.s = new Float32Array(out); d.ds = true; } }); },
  apply(r, D) { // brings the picture up to date with what has happened since the last frame
    const ruin = D.ruin, c = D.clock; for (const e of this.air) e.src.broken.t = c - e.t0; for (const o of r.tyneObjs) if (o.src.broken && o.t0 !== undefined) o.src.broken.t = c - o.t0;
    const late = this.air.find(e => c - e.t0 > 7); if (late) { const d = this.load(r, late.host); late.got.forEach((i, n) => this.lay(d.q, i, late.M, ...late.spots[n], 11)); d.dq = true; this.air.splice(this.air.indexOf(late), 1); r.objs.splice(r.objs.indexOf(late), 1); for (const v of [late.dots, late.solid]) { r.gl.deleteBuffer(v.b); r.gl.deleteVertexArray(v.v); } this.flush(r); }
    if (!ruin.queue.length) return; r.tyneScar = true;
    for (const e of ruin.queue.splice(0)) {
      if (e.k === 'hole') this.cut(r, e.at);
      else if (e.k === 'top') { const [x, y, z] = e.at, R = 11 ** 2; this.take(r, [x - 11, x + 11, z - 11, z + 11], (a, b, c) => b > y + 4 && (a - x) ** 2 + (c - z) ** 2 < R && !this.held(a, b, c), [x, y, z], e.live, c); } // what stood on the hole comes down after it: chimneys, columns, spires
      else if (e.k === 'build') { const b = e.b, n = 1.3; this.take(r, [b.at[0] - 2, b.at[1] + 2, b.at[2] - 2, b.at[3] + 2], (x, y, z) => x > b.at[0] - n && x < b.at[1] + n && z > b.at[2] - n && z < b.at[3] + n && y > b.y - 3 && !this.held(x, y, z) && TyneRuin.far(b.p, x, z) < n, e.at, e.live, c); }
      else for (const o of r.tyneObjs) if (o.src.bridge === e.key && o.span === e.n && !o.src.broken) { o.src.broken = { x: e.at[0], y: e.at[1], z: e.at[2], t: e.live ? 0 : 60 }; o.t0 = e.live ? c : c - 60; }
    }
    this.flush(r);
  },
  held(x, y, z) { for (const b of TYNE.solid.bridges) { if (y > b.top) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(-dx * b.s + dz * b.c) < b.wide && Math.abs(dx * b.c + dz * b.s) < b.far) return true; } return false; }, // parts of a bridge fall with the bridge
};
{
  const at = TyneSolid.prototype.at, lay = TYNE.ground, P = World.prototype, blast = P.blastAt, draw = WorldRenderer.prototype.draw, level = WorldRenderer.prototype.setLevel;
  TyneSolid.prototype.at = function (x, y, z, e) { const q = TYNE.ruin; return q && q.air(x, y, z) ? null : at.call(this, x, y, z, e); };
  TYNE.ground = function () { if (this.whole) this.city.set(this.whole); this.ruin = null; return lay.call(this); }; // every other flight finds the city whole
  P.blastAt = function (x, y, z, R, main) { if (!this.ruin || !main) return blast.call(this, x, y, z, R, main); while (this.holes.length > 11) { const h = this.holes.shift(); if (h.r > 15) this.ruin.queue.push({ k: 'hole', at: [h.x, h.y, h.z] }); } blast.call(this, x, y, z, TYNE_RUIN.R, main); this.ruin.hit(x, y, z); };
  WorldRenderer.prototype.setLevel = function (D) {
    for (const e of TYNE_SCAR.air) for (const v of [e.dots, e.solid]) { this.gl.deleteBuffer(v.b); this.gl.deleteVertexArray(v.v); } TYNE_SCAR.air = []; if (D.tyne && this.tyneScar !== undefined) { this.tyneAs = 'ruined'; this.tyneScar = undefined; } level.call(this, D); if (D.ruin) TYNE_SCAR.apply(this, D);
  };
  WorldRenderer.prototype.draw = function (D, S) { if (D.ruin) TYNE_SCAR.apply(this, D); return draw.call(this, D, S); };
}
