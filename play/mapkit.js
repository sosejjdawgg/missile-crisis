// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
'use strict'; // also keeps the names in here from replacing the game's own
// Lays the changes in maps.js over the missions: moved, resized, removed and added things, sculpted land, light and difficulty.
// Everything here works from outside. With an empty MAPS the game behaves exactly as if this file were not loaded.
const MAPKIT = {
  source: name => MAPS[name],           // the editor swaps this for its own drafts
  from: null,                           // the editor's "fly from here"
  missed: 0,                            // changes that no longer find what they changed
  kinds: ['things', 'boxes', 'people', 'trucks', 'guns'],
  kindOf: (list, o) => list === 'boxes' ? o.style : list === 'trucks' ? o.model : list === 'people' ? 'p' + o.kind : o.kind,
  cave: spec => 'cave:' + (spec.key || spec.name),
};

// ---- sculpted land. Every hill is a smooth bump; all of them are baked into one grid that the physics and the shader both read.
const SCULPT = { x0: -1008, z0: -3000, cell: 12, w: 169, h: 401, on: false, data: null, stamp: 0 };
{
  const S = SCULPT;
  S.set = hills => {
    const on = !!hills?.length; if (!on && !S.on) return; S.on = on; S.stamp++; if (!on) return;
    const d = S.data ||= new Float32Array(S.w * S.h); d.fill(0);
    for (const [x, z, r, h, flat] of hills) {
      const i0 = Math.max(1, Math.ceil((x - r - S.x0) / S.cell)), i1 = Math.min(S.w - 2, Math.floor((x + r - S.x0) / S.cell)), j0 = Math.max(1, Math.ceil((z - r - S.z0) / S.cell)), j1 = Math.min(S.h - 2, Math.floor((z + r - S.z0) / S.cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = S.x0 + i * S.cell, Z = S.z0 + j * S.cell, q = 1 - Math.hypot(X - x, Z - z) / r; if (q <= 0) continue; const k = q * q * (3 - 2 * q), o = j * S.w + i; d[o] = flat ? d[o] + (h - (S.base(X, Z) + d[o])) * Math.min(1, k * 1.6) : d[o] + h * k; }
    }
  };
  S.at = (x, z) => { // the same four points and the same blend as in the shader below
    const u = (x - S.x0) / S.cell, v = (z - S.z0) / S.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= S.w - 1 || j >= S.h - 1) return 0;
    const a = u - i, b = v - j, o = j * S.w + i, d = S.data; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + S.w] * (1 - a) + d[o + S.w + 1] * a) * b;
  };
  S.base = ground; globalThis.ground = (x, z) => S.on ? S.base(x, z) + S.at(x, z) : S.base(x, z);
  const UNIT = 15, GL = `uniform sampler2D uSculpt;
float H(vec2 p){ float h=H0(p); ivec2 z=textureSize(uSculpt,0); if(z.x<2) return h; vec2 g=(p-vec2(${S.x0}.,${S.z0}.))/${S.cell}.; ivec2 i=ivec2(floor(g)); if(i.x<0||i.y<0||i.x>=z.x-1||i.y>=z.y-1) return h; vec2 f=g-vec2(i);
  return h+mix(mix(texelFetch(uSculpt,i,0).r,texelFetch(uSculpt,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uSculpt,i+ivec2(0,1),0).r,texelFetch(uSculpt,i+ivec2(1,1),0).r,f.x),f.y); }
`;
  const prog = Renderer.prototype.prog; Renderer.prototype.prog = function (v, f) {
    const at = v.indexOf('float H(vec2 p){'); if (at < 0) return prog.call(this, v, f);
    const end = v.indexOf('\n', v.indexOf('return m*', at)) + 1, made = prog.call(this, v.slice(0, at) + 'float H0(vec2 p){' + v.slice(at + 16, end) + GL + v.slice(end), f), gl = this.gl;
    if (made.u.uSculpt) { gl.useProgram(made.p); gl.uniform1i(made.u.uSculpt, UNIT); } return made;
  };
  S.upload = r => { // to the picture, if the land has changed since last time
    if (r.sculpted === S.stamp) return; r.sculpted = S.stamp; const gl = r.gl; r.sculptT ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + UNIT); gl.bindTexture(gl.TEXTURE_2D, r.sculptT);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    if (S.on) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, S.w, S.h, 0, gl.RED, gl.FLOAT, S.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array(1)); gl.activeTexture(gl.TEXTURE0);
  };
  const level = WorldRenderer.prototype.setLevel; WorldRenderer.prototype.setLevel = function (D) {
    S.upload(this);
    return level.call(this, D);
  };
}

// ---- things that can be added. Each builds itself from ordinary parts, so it collides, hides and breaks like the rest.
// q: x, z, up (metres above the land), r, h, w, d, yaw, turn (a quarter turn for boxes, which always stand square)
{
  const thing = (kind, r, h) => ({ group: 'land', size: { r, h }, spin: true, make: (W, q) => { const o = W.thing(kind, q.x, q.z, q.r, q.h, q.yaw || 0, q.seed || 0); o.y += q.up || 0; o.mesh = thingMesh({ ...o, x: 31 * (q.seed || 0), z: 7 }); return [o]; } }); // its roughness belongs to the piece, not the place, so it keeps its shape when moved
  const box = (style, w, d, h) => ({ group: 'build', size: { w, d, h }, turn: true, lift: true, make: (W, q) => [B(W, q, 0, 0, q.w, q.d, 0, q.h, style)] });
  const B = (W, q, a, b, w, d, y, h, style) => { const g = ground(q.x, q.z) + (q.up || 0); return q.turn ? W.box(q.x + b, q.z + a, d, w, h, { y: g + y, style }) : W.box(q.x + a, q.z + b, w, d, h, { y: g + y, style }); };
  const gun = (kind, o) => ({ group: 'enemy', lift: true, make: (W, q) => { W.gun(kind, q.x, q.z, { ...o, ...(q.up > .5 && { up: ground(q.x, q.z) + q.up }) }); return []; } });
  const man = (o, kind = 1) => ({ group: 'enemy', lift: true, spin: true, make: (W, q) => { const y = ground(q.x, q.z) + (q.up || 0); W.person(kind, q.x, q.z, { act: 'stand', yaw: q.yaw || 0, ...o, ...(q.up > .5 && { y, room: [q.x - 5, q.x + 5, q.z - 5, q.z + 5, y] }) }); return []; } });
  MAPKIT.parts = {
    spire: { name: 'Rock spire', ...thing('spire', 9, 42) }, mesa: { name: 'Mesa', ...thing('mesa', 110, 95) },
    tent: { name: 'Tent', ...thing('tent', 7, 6.6) }, tower: { name: 'Watchtower', ...thing('tower', 2.6, 15), size: null }, mast: { name: 'Radio mast', ...thing('mast', 2.6, 25), size: { h: 25 } }, pillar: { name: 'Pillar', ...thing('pillar', 1.4, 15) }, fuel: { name: 'Fuel tank', ...thing('fuel', 2, 4.2) }, crate: { name: 'Crate', ...thing('crate', 1.3, 1.6), size: null },
    ...Object.fromEntries(['office', 'glass', 'wall', 'hangar', 'bridge', 'palace', 'slab', 'plain', 'post', 'shed', 'lift', 'desk', 'sim'].map(s => ['box-' + s, { name: 'Block', hide: true, ...box(s, 8, 8, 8) }])), // copies of blocks already in a mission
    cave: { name: 'Hollow rock', ...thing('tunnel', 9, 46), up: 7, hint: 'You can fly through it.' },
    house: { name: 'Building', ...box('office', 12, 10, 14) }, glass: { name: 'Glass tower', ...box('glass', 18, 18, 90) }, wall: { name: 'Wall', ...box('wall', 24, 1.6, 9) }, hangar: { name: 'Hangar', ...box('hangar', 13, 12, 9) },
    bridge: { name: 'Bridge', group: 'build', turn: true, size: { w: 22, d: 4, h: 12 }, hint: 'Height is the gap underneath.', make: (W, q) => [B(W, q, 0, 0, q.w, q.d, q.h, 3, 'bridge'), ...[-1, 1].map(s => B(W, q, s * (q.w - 1.6), 0, 1.6, q.d, 0, q.h, 'wall'))] },
    tunnel: { name: 'Tunnel', group: 'build', turn: true, lift: true, size: { w: 6, d: 40, h: 11 }, hint: 'Width and height are the space inside.', make: (W, q) => [...[-1, 1].map(s => B(W, q, s * (q.w + 1.5), 0, 1.5, q.d, -1, q.h + 1, 'wall')), B(W, q, 0, 0, q.w + 3, q.d, q.h, 3, 'wall')] },
    window: { name: 'Window tower', group: 'build', turn: true, size: { w: 16, d: 9, h: 60, sill: 26, gap: 10 }, hint: 'The window goes right through.', make: (W, q) => { const top = q.sill + q.gap, side = Math.max(1.5, q.w * .22); return [B(W, q, 0, 0, q.w, q.d, 0, q.sill, 'glass'), B(W, q, 0, 0, q.w, q.d, top, Math.max(2, q.h - top), 'glass'), ...[-1, 1].map(s => B(W, q, s * (q.w - side), 0, side, q.d, q.sill, q.gap, 'glass'))]; } },
    guard: { name: 'Guard', ...man({ temper: 'stand' }) }, charger: { name: 'Guard who charges', ...man({ temper: 'charge' }) }, rocket: { name: 'Rocket soldier', ...man({ temper: 'rocket' }) },
    patrol: { name: 'Patrol', land: true, group: 'enemy', size: { r: 30, n: 5 }, make: (W, q) => { W.patrol(Math.round(q.n), q.x, q.z, q.r, q.r); return []; } },
    post: { name: 'Outpost', group: 'enemy', hint: 'Four guards who call for help.', make: (W, q) => { for (let i = 0; i < 4; i++) W.person(1, q.x + i * 3 - 4.5, q.z + (i % 2) * 5, { act: 'talk', post: true, ...(q.up > .5 && { room: [q.x - 8, q.x + 8, q.z - 4, q.z + 9, ground(q.x, q.z) + q.up] }) }); return []; } },
    flak: { name: 'Flak gun', ...gun('flak', { every: .5 }) }, sam: { name: 'Missile launcher', ...gun('sam', { every: 7 }) }, light: { name: 'Searchlight', ...gun('light', { face: 0, arc: 1.2, pace: .6 }) },
    ...(World.prototype.laser && { laser: { name: 'Ground laser', group: 'enemy', make: (W, q) => { const y = ground(q.x, q.z) + (q.up || 0); W.box(q.x, q.z, 1.5, 1.5, 5, { y, style: 'shed' }); W.gun('laser', q.x, q.z, { up: y + 4.6, dir: [0, 0, -1], len: 0, heat: 0, fire: 0 }); return []; } } }),
    truck: { name: 'Gun truck', land: true, group: 'enemy', spin: true, make: (W, q) => { technical(W, q.x, q.z, q.yaw || 0); return []; } },
    heli: { name: 'Helicopter', group: 'enemy', lift: true, up: 42, size: { r: 40 }, make: (W, q) => { const y = ground(q.x, q.z) + q.up; W.car('heli', q.x, q.z, 0, { y, home: [q.x, y, q.z, q.r] }); return []; } },
    people: { name: 'Bystanders', land: true, group: 'enemy', size: { r: 8, n: 5 }, make: (W, q) => { W.wander(Math.round(q.n), q.x - q.r, q.x + q.r, q.z - q.r, q.z + q.r); return []; } },
    camel: { name: 'Camel', ...man({}, 3), lift: false, land: true },
  };
}

// ---- laying the changes over a finished mission
{
  const K = MAPKIT, far = (o, c) => Math.hypot(o.x - c.was[1], o.z - c.was[2]);
  K.laid = s => !!(s.den || s.course || s.hall); // caves whose contents have their own fixed places
  K.laser = (W, b) => b.style === 'shed' && W.guns.find(g => g.kind === 'laser' && Math.abs(g.x - b.x) < .1 && Math.abs(g.z - b.z) < .1); // the laser on this stand; the two are one piece
  K.fixed = (list, o) => !!(o.go || o.guard || o.moves); // follows a script of its own, so moving it by hand means nothing
  // How high something stands above the land. Guns are kept at their hinge, 2.2 m up.
  K.up = (list, o) => list === 'people' && !o.room ? 0 : (list === 'people' ? o.room[4] : o.y) - ground(o.x, o.z) - (list === 'guns' ? 2.2 : 0);
  K.aimUp = p => p[1] - ground(p[0], p[2]);
  const inside = (b, x, z, e = 1) => b.w ? Math.abs(x - b.x) < b.w + e && Math.abs(z - b.z) < b.d + e : Math.hypot(x - b.x, z - b.z) < b.r + e;
  const moveAim = (W, a, dx, dy, dz) => { if (a.at) a.at = [a.at[0] + dx, a.at[1] + dy, a.at[2] + dz]; if (a.item) { a.item = [a.item[0] + dx, a.item[1] + dy, a.item[2] + dz]; a.first = [...a.item]; } if (a.zone) a.zone = [a.zone[0] + dx, a.zone[1] + dz, a.zone[2]]; };
  const flee = (e, dx, dy, dz) => { // every place someone means to run to
    if (!e || e.codes) return e; const q = { ...e }; if (q.at) q.at = [q.at[0] + dx, q.at[1] + dz]; if (q.next?.at) q.next = flee(q.next, dx, dy, dz);
    if (q.lift) { const l = q.lift = { ...q.lift }; if (l.at) l.at = [l.at[0] + dx, l.at[1] + dz]; if (l.room) l.room = [l.room[0] + dx, l.room[1] + dx, l.room[2] + dz, l.room[3] + dz, l.room[4] + dy]; } return q;
  };
  const moveTruck = (c, dx, dy, dz) => { c.x += dx; c.y += dy; c.z += dz; if (c.home) c.home = [c.home[0] + dx, c.home[1] + dy, c.home[2] + dz, c.home[3]]; if (c.leaves) { c.leaves = { ...c.leaves }; for (const k of ['floor', 'high']) if (c.leaves[k] !== undefined) c.leaves[k] += dy; } };
  const movePerson = (W, p, dx, dy, dz) => {
    p.x += dx; p.z += dz; if (p.way) p.way = p.way.map(w => [w[0] + dx, w[1] + dz]); if (p.room) { const q = p.room; p.room = [q[0] + dx, q[1] + dx, q[2] + dz, q[3] + dz, q[4] + dy]; } p.y = p.room ? p.room[4] : ground(p.x, p.z); p.escape = flee(p.escape, dx, dy, dz);
    for (const a of W.aims) if (a.who === p && a.zone) a.zone = [a.zone[0] + dx, a.zone[1] + dz, a.zone[2]];
  };
  // Whatever stands on, in or is fixed to something goes with it.
  function carry(W, b, dx, dy, dz, was, seen = new Set()) {
    if (seen.has(b)) return; seen.add(b); const top = was.y + was.h, on = (x, z, y, e) => inside(was, x, z, e) && y > (was.w ? was.y - .5 : top - 3) && y < top + 9;
    for (const c of W.boxes) if (c !== b && !seen.has(c) && c.y >= top - 1 && c.y < top + 9 && inside(was, c.x, c.z, -.5) && was.w) { const w = { x: c.x, y: c.y, z: c.z, w: c.w, d: c.d, h: c.h }; c.x += dx; c.y += dy; c.z += dz; carry(W, c, dx, dy, dz, w, seen); }
    for (const p of W.people) if (p.room && !seen.has(p) && on((p.room[0] + p.room[1]) / 2, (p.room[2] + p.room[3]) / 2, p.room[4], 1)) { seen.add(p); movePerson(W, p, dx, dy, dz); }
    for (const g of W.guns) if (g.up !== undefined && !seen.has(g) && on(g.x, g.z, g.up, 2)) { seen.add(g); g.x += dx; g.z += dz; g.y += dy; g.up += dy; }
    for (const a of W.aims) if (a.at && !seen.has(a) && (a.thing === b || (!a.thing && inside(was, a.at[0], a.at[2], 4) && a.at[1] > was.y - 1 && a.at[1] < top + 7))) { seen.add(a); moveAim(W, a, dx, dy, dz); }
    for (const c of W.trucks) if (was.w && !c.go && !seen.has(c) && on(c.x, c.z, c.y, 0)) { seen.add(c); moveTruck(c, dx, dy, dz); }
    const T = W.terminal; if (T && (T.box === b || T.under === b) && !seen.has(T)) { seen.add(T); T.x += dx; T.y += dy; T.z += dz; for (const q of [T.box, T.under]) if (!seen.has(q)) { seen.add(q); q.x += dx; q.y += dy; q.z += dz; } for (const p of W.people) if (p.escape?.codes) p.escape = { ...p.escape, at: [p.escape.at[0] + dx, p.escape.at[1] + dz] }; }
    const D = W.door; if (D && !seen.has(D) && was.w && Math.abs(D.y - top) < 2 && inside(was, D.x, D.z, 2)) { seen.add(D); D.x += dx; D.y += dy; D.z += dz; if (W.shelter) W.shelter = [W.shelter[0] + dx, W.shelter[1] + dz]; }
  }
  // May this be taken away? Not if the mission needs it.
  K.needed = (W, list, o) => (list === 'people' && (o === W.target || o.clerk || W.aims.some(a => a.who === o))) || (list === 'trucks' && (o.go || o.leaves || W.aims.some(a => a.car === o) || W.people.some(p => p.escape?.car === o || p.seat === o))) || (list === 'things' && W.aims.some(a => a.thing === o)) || (list === 'boxes' && W.terminal && (o === W.terminal.box || o === W.terminal.under)) || (list === 'boxes' && W.aims.some(a => a.at && !a.jewel && inside(o, a.at[0], a.at[2], 1.5) && a.at[1] > o.y - 1 && a.at[1] < o.y + o.h + 7));
  function find(W, list, c) { // the thing a change speaks of, even if the mission has been rewritten a little since
    const all = W[list].filter(o => o._k && !o._c && K.kindOf(list, o) === c.was[0]), i = all.find(o => o._k === list + '/' + c.i); if (i && far(i, c) < 2) return i;
    const near = all.sort((a, b) => far(a, c) - far(b, c))[0]; return near && far(near, c) < 2 ? near : i;
  }
  function change(W, list, o, c) {
    if (c.gone) { if (K.needed(W, list, o)) return; W[list] = W[list].filter(q => q !== o); if (list === 'boxes') { const l = K.laser(W, o); W.guns = W.guns.filter(g => g !== l); } if (list === 'trucks') W.people = W.people.filter(p => p.on !== o); return; }
    const x = c.x ?? o.x, z = c.z ?? o.z, was = { x: o.x, y: o.y, z: o.z, w: o.w, d: o.d, h: o.h, r: o.r }, dx = x - o.x, dz = z - o.z, up = c.up ?? K.up(list, o), y = ground(x, z) + up;
    if (list === 'people') { if (c.up !== undefined && c.up > .5 && !o.room) o.room = [o.x - 5, o.x + 5, o.z - 5, o.z + 5, o.y]; movePerson(W, o, dx, o.room ? y - o.room[4] : 0, dz); if (c.temper) o.temper = c.temper; if (c.yaw !== undefined) o.yaw = c.yaw; return; }
    if (list === 'trucks') { const was0 = o.yaw, foot = o.steps && W.beside ? W.beside(o, o.steps.foot) : null; if (c.yaw !== undefined) o.yaw = c.yaw; moveTruck(o, dx, y - o.y, dz);
      if (foot) { const a = o.yaw - was0, C = Math.cos(a), S = Math.sin(a), px = o.x - dx, pz = o.z - dz, turn = q => { const X = q.x - px, Z = q.z - pz, up = q.y - ground(q.x, q.z); q.x = o.x + X * C - Z * S; q.z = o.z + X * S + Z * C; q.y = ground(q.x, q.z) + up; }; W.boxes.filter(b => !b._c && b.style === 'post' && b.w > .4 && b.w < .5 && Math.hypot(b.x - px, b.z - pz) < 12).forEach(turn); W.guns.filter(g => g.wakes && !g._c).forEach(turn); } // its boarding steps, and the guns that guard its way out, go with it
      return; }
    if (list === 'guns') { o.x = x; o.z = z; o.y = y + 2.2; if (up > .5) o.up = y; else delete o.up; if (c.every) o.every = c.every; if (o.home) o.home = [x, y, z]; return; }
    const kept = list === 'things' && c.r === undefined && c.h === undefined ? thingMesh(o) : null;
    o.x = x; o.z = z; o.y = y; for (const k of ['r', 'h', 'w', 'd', 'yaw', 'style']) if (c[k] !== undefined) o[k] = c[k]; if (list === 'boxes') o.r = Math.hypot(o.w, o.d); if (kept) o.mesh = kept; else delete o.mesh;
    carry(W, o, dx, o.y + o.h - was.y - was.h, dz, was);
  }
  K.apply = (W, E) => {
    for (const list of K.kinds) W[list].forEach((o, i) => { o._k = list + '/' + i; o._w = [K.kindOf(list, o), +o.x.toFixed(1), +o.z.toFixed(1)]; }); W.aims.forEach((a, i) => { a._k = 'aims/' + i; }); K.missed = 0; if (!E) return;
    const R = W.R, rnd = W.rnd, r2 = rngFrom(99); W.rnd = r2; W.R = (a, b) => a + r2() * (b - a); // changes throw their own dice, so the rest of the mission stays as it was
    const by = { things: [], boxes: [], people: [], trucks: [], guns: [] }; for (const [k, c] of Object.entries(E.set || {})) { const [list, i] = k.split('/'); if (by[list]) by[list].push({ ...c, i }); }
    for (const list of K.kinds) { const todo = by[list].map(c => [find(W, list, c), c]); for (const [o, c] of todo) if (o) { o._c = true; change(W, list, o, c); } else K.missed++; }
    W.aims.forEach((a, i) => {
      const c = E.set?.['aims/' + i], t = E.set?.['aims/' + i + '/to'], p = a.item || a.at;
      if (c && p && (!c.name || c.name === a.name)) { const x = c.x ?? p[0], z = c.z ?? p[2], y = ground(x, z) + (c.up ?? K.aimUp(p)), dx = x - p[0], dz = z - p[2]; moveAim(W, a, dx, y - p[1], dz); if (a.jewel && a.zone) { const s = Math.min(a.zone[2], 60); if (Math.hypot(a.zone[0] - x, a.zone[1] - z) > s) a.zone = [x, z, a.zone[2]]; } if (a.thing && (dx || dz)) { thingMesh(a.thing); a.thing.x += dx; a.thing.z += dz; a.thing.y += a.at[1] - p[1]; } }
      if (t && a.to) { const dx = t.x - a.to[0], dz = t.z - a.to[2]; a.to = [t.x, ground(t.x, t.z) + 6, t.z]; for (const p of W.people) if (p.clerk === a) movePerson(W, p, dx, 0, dz); }
    });
    (E.add || []).forEach((q, i) => { const part = K.parts[q.t]; if (!part) return; const n = K.kinds.map(l => W[l].length); part.make(W, { ...part.size, up: part.up || 0, seed: i, ...q }); K.kinds.forEach((l, j) => W[l].slice(n[j]).forEach(o => { o._a = i; })); });
    const s = E.set?.start; if (s && !W.spawn) Object.assign(W.m, { x: s.x, z: s.z, y: ground(s.x, s.z) + (s.up ?? 14), yaw: s.yaw ?? W.m.yaw });
    const g = E.set?.again; if (g && W.again && typeof W.again === 'object') { W.again = { ...W.again, x: g.x, z: g.z }; if (W.again.y !== undefined) W.again.y = ground(g.x, g.z) + (g.up ?? W.again.y); }
    const f = E.set?.fire; if (f && W.fire) W.fire = [f.x, f.z];
    if (E.rockets) W.rocketCount = E.rockets; if (E.sams) W.samMax = E.sams; if (E.spread) W.spread = E.spread; if (E.light) { W.tint = E.light; W.cold = ['teal', 'cold', 'violet'].includes(E.light); }
    W.R = R; W.rnd = rnd;
  };
  const lay = (name, make, city) => W => {
    const E = K.source(name); if (city) { TYNE.ground(); K.city(name, E); } else { if (E?.land) LAND = [...E.land]; SCULPT.set(E?.hills); } if (E?.speed) W.speed = E.speed; make(W); K.apply(W, E); W._e = E;
    if (city && E?.set?.start && W.again && !W.spawn) Object.assign(W.again, { x: W.m.x, y: W.m.y, z: W.m.z, yaw: W.m.yaw });
    if (K.from) { const f = K.from; Object.assign(W.m, { x: f.x, z: f.z, y: f.y, yaw: f.yaw }); W.again = { ...f }; if (f.gate) { const script = W.script; W.script = w => { const first = !w.race; script(w); if (first && w.race) { const r = w.race; r.i = f.gate; r.show.was = r.show.S[f.gate]; r.show.foe.s = r.show.was + r.R.lead; r.aimAt(); } }; } } // a test flight can begin in the middle of a race
  };
  for (const [name, make] of Object.entries(MISSIONS)) MISSIONS[name] = lay(name, make);
  // Newcastle comes later, when it is picked. Its streets and bridges are measured and stay put. The gates, the bomb and the cards are numbers in its own files: they are put in place before each flight, always counted from where they first stood.
  let was = null; K.race = name => name === 'tyne' ? TYNE_RIVER : name === 'tyne2' ? TYNE_CITY : null;
  const cards = () => typeof TYNE_CARDS !== 'undefined' && Array.isArray(TYNE_CARDS) ? TYNE_CARDS : [];
  K.cards = name => name === 'tyne3' ? cards() : []; // the bomb has a place of its own in a draft, set/bomb, because the mission's first goal is only a blind until it is unlocked
  K.city = (name, E) => {
    const to = (c, p) => { const x = c?.x ?? p[0], z = c?.z ?? p[2]; return c ? [x, ground(x, z) + (c.up ?? K.aimUp(p)), z] : p; }, R = K.race(name), s = E?.set || {};
    if (R) R.way.forEach((g, i) => { const c = s['gate/' + i], o = was[name][i], p = to(c, o); g[0] = p[0]; g[1] = p[1]; g[2] = p[2]; g[3] = c?.r ?? o[3]; });
    if (name === 'tyne') R.home = s.start ? [...to(s.start, was.home), 0] : was.home;
    if (name === 'tyne3') { const put = (o, p) => { for (let i = 0; i < 3; i++) o[i] = p[i]; }; put(TYNE_PARK.bomb, to(s.bomb, was.bomb)); cards().forEach((q, i) => put(q.at, to(s['card/' + q.key], was.cards[i]))); }
  };
  if (typeof tyneFetch === 'function') { const get = tyneFetch; globalThis.tyneFetch = async function () {
    await get(); if (was) return; was = { tyne: TYNE_RIVER.way.map(g => [...g]), tyne2: TYNE_CITY.way.map(g => [...g]), home: TYNE_RIVER.home, bomb: [...TYNE_PARK.bomb], cards: cards().map(q => [...q.at]) };
    for (const name of ['tyne', 'tyne2', 'tyne3']) MISSIONS[name] = lay(name, MISSIONS[name], true);
  }; }
  // Boost rings are strung out by the game itself. Once one has been moved by hand, the whole string is kept as it is.
  const rings = World.prototype.scatterBoosts; World.prototype.scatterBoosts = function () { rings.call(this); const q = this._e?.rings; if (q) this.boosts = q.map(([x, up, z]) => ({ x, y: ground(x, z) + up, z, got: false })); };
  // Caves are drawn from numbers alone, so their changes are numbers too.
  const spec = levelSpec; globalThis.levelSpec = n => { const s = spec(n), E = s.mission || s.sky || s.road ? null : K.source(K.cave(s)); if (!E) return s; const q = { ...s, ...E }; if (typeof E.jewel === 'number') q.jewel = s.jewel?.s ? { ...s.jewel, s: s.hall ? Math.min(E.jewel, (s.hall.from - 30) / s.len) : E.jewel } : s.jewel; if (K.laid(s)) q.len = s.len; return q; }; // a jewel's change is only how far along it lies; a cave laid out by hand has a fixed length, and a jewel stays out of the great hall
}
