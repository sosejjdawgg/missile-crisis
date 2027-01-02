// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// Turns a bridge into pieces the open-air renderer can draw. Each piece is 32 m long, so far pieces use few dots.
const TYNE_DRAW = {
  piece: 32, dense: { tyne: [7, .9], millennium: [8, 1.1], high: [3.4, .7], swing: [5, .9], metro: [4, .8], edward: [3.6, .7], redheugh: [4, .55] }, // dots per square metre on bars and on blocks, before the renderer thins them with distance
  flood: { tyne: [.75, .72], high: [.6, .42], millennium: [.9, .75], swing: [.6, .4], metro: [.45, .28], edward: [.35, .22], redheugh: [.35, .22] }, // share of dots lit by the bridge's own floodlights, and how brightly
  bridge(r, key, at, rnd = rngFrom(515)) { // at: x, z, yaw (turn of the bridge's own x axis)
    const K = buildBridge(key), by = new Map(), c = Math.cos(at.yaw), s = Math.sin(at.yaw), out = [];
    [K.m, K.b].forEach((src, bar) => { for (const t of src.t) { // long flat faces are cut up first, so that no piece carries a whole deck
      const xs = t.map(i => src.v[i][0]), lo = Math.floor(Math.min(...xs) / this.piece), hi = Math.floor(Math.max(...xs) / this.piece);
      for (let k = lo; k <= hi; k++) { let poly = t.map(i => src.v[i]); if (lo !== hi) for (const [e, g] of [[k * this.piece, 1], [(k + 1) * this.piece, -1]]) { const q = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], u = (a[0] - e) * g, v = (b[0] - e) * g; if (u >= 0) q.push(a); if (u * v < 0) q.push(a.map((w, d) => w + (b[d] - w) * u / (u - v))); }); poly = q; } if (poly.length < 3) continue;
        by.has(k) || by.set(k, [shape(), shape()]); const m = by.get(k)[bar], o = m.v.length; m.v.push(...poly); for (let i = 1; i < poly.length - 1; i++) m.t.push([o, o + i, o + i + 1]); }
    } });
    const [share, glow] = this.flood[key];
    for (const [k, both] of by) {
      const mid = (k + .5) * this.piece, q = [], solid = []; let h = 1, w = 1; const lamps = K.lamps.filter(l => Math.floor(l[0] / this.piece) === k);
      both.forEach((m, j) => { if (!m.t.length) return; m.v = m.v.map(p => [p[0] - mid, p[1], p[2]]); let area = 0; for (const t of m.t) { const [a, b, d] = t.map(i => m.v[i]); area += Math.hypot(...V.cross(V.sub(b, a), V.sub(d, a))) / 2; } for (const p of m.v) { h = Math.max(h, p[1]); w = Math.max(w, Math.abs(p[2])); }
        const base = scatter(m, Math.min(9000, Math.round(area * this.dense[key][j])), rnd); solid.push(...flat(m)); for (let i = 0; i < base.length; i += 7) { const d = [...base.subarray(i, i + 7)], up = d[1]; if (rnd() < share * (j ? .6 : 1) && up > .5) { const g = 2 + glow * (.45 + .55 * rnd()) * (.75 + .25 * d[4]) * (j ? .7 : 1); d[3] *= g; d[4] *= g; d[5] *= g; } q.push(d); } });
      for (const l of lamps) for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, u = rnd() * 2 - 1, e = Math.sqrt(1 - u * u), g = .35; q.push([l[0] - mid + Math.cos(a) * e * g, l[1] + u * g, l[2] + Math.sin(a) * e * g, Math.cos(a) * e * 3.3, u * 3.3, Math.sin(a) * e * 3.3, rnd() * .1]); }
      for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
      const o = { dots: TYNE.thin(r.R.vao(new Float32Array(q.flat()), [3, 3, 1]), at.x, at.z), solid: r.R.vao(new Float32Array(solid), [3]), x: at.x + c * mid, y: at.y || 0, z: at.z + s * mid, r: Math.hypot(this.piece / 2, w), h, alb: 1.15, yaw: at.yaw, span: k, src: { bridge: key }, get small() { return 36 * (r.q ?? 1) - h; } }; o.own = [o.dots, o.solid]; o.count = q.length;
      o.M = new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, o.x, o.y, o.z, 1]); out.push(o);
    }
    r.objs.push(...out); return { K, pieces: out };
  },
};
