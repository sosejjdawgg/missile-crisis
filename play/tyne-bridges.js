// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// The seven bridges of the Tyne, in metres, upstream to downstream. Each is built about its own middle:
// x runs along the bridge, z across it (+z downstream), and y = 0 is high water.
// 'known' holds published figures, 'scan' what the Environment Agency's laser scan measured, 'guess' what neither shows.
// Heights in the scan sit about where the published clearances put them; where the two differ, the scan is used.
const TYNE_BRIDGES = {
  redheugh: { name: 'Redheugh Bridge', known: { main: 160, side: 100, width: 15.8, clear: 26.06 }, scan: { top: 38.9, fall: 6e-5, wide: 16.8, north: 340, south: 170 }, guess: { deepAtPier: 11, deepMid: 3.6 } },
  edward: { name: 'King Edward VII Bridge', known: { width: 15.25, clear: 25.3, deep: 8.2, girders: 5, apart: 3.35 }, scan: { piers: [-176, -97, 0, 101, 162], rail: 33.7, wide: 16.2 }, guess: { pier: 7 } },
  metro: { name: 'Queen Elizabeth II Bridge', known: { main: 164.7, total: 352.7, width: 10.2, clear: 25.01 }, scan: { deck: 28.1, fall: 1e-4, top: [[0, 36.4], [30, 36.6], [82, 42.4], [168, 32.8]] }, guess: { pier: 3 } },
  high: { name: 'High Level Bridge', known: { span: 38.1, spans: 6, total: 407.8, width: 12.2, rise: 5.33, columns: 3.02 }, scan: { pitch: 42.2, rail: 33.8, road: 26.6, wide: 13.1 }, guess: { ribs: 4 } },
  swing: { name: 'Swing Bridge', known: { swing: 85.7, total: 170.8, width: 14.48, clear: 4.42 }, scan: { deck: 6.8, end: 6, girder: 12.8, roof: 15.2, lantern: 19, top: 22 }, guess: {} },
  tyne: { name: 'Tyne Bridge', known: { span: 161.95, total: 397.72, ribs: 14, foot: 4 }, scan: { top: 59.2, depth: 6.4, deck: 28.7, fall: 5.5e-5, wide: 20.7, towerNear: 84.9, towerFar: 96.2, towerTop: 41, towerHalf: 15 }, guess: { panels: 28 } },
  millennium: { name: 'Gateshead Millennium Bridge', known: { hinges: 105, total: 126, width: 8, cables: 18 }, scan: { top: 47.6, lean: .284, deckMid: 6.5, deckEnd: 2.9, bow: 36, off: 7 }, guess: {} },
};

// Every member goes two ways: into the shape that is drawn, and into 'rods', which is what the missile can hit.
class BridgeKit {
  constructor() { this.m = shape(); this.b = shape(); this.rods = []; this.blocks = []; this.lamps = []; }
  beam(a, b, w, h = w) { // a square bar from a to b, w across and h deep
    const f = V.norm(V.sub(b, a)), s = V.norm(V.cross(f, Math.abs(f[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), u = V.cross(s, f), o = this.m.v.length;
    for (let i = 0; i < 8; i++) { const e = i & 4 ? b : a, p = (i & 1 ? 1 : -1) * w / 2, q = (i & 2 ? 1 : -1) * h / 2; this.m.v.push([0, 1, 2].map(d => e[d] + s[d] * p + u[d] * q)); }
    const mid = a.map((v, d) => (v + b[d]) / 2);
    for (const t of [[0, 1, 2], [1, 3, 2], [4, 6, 5], [5, 6, 7], [0, 4, 1], [1, 4, 5], [2, 3, 6], [3, 7, 6], [0, 2, 4], [2, 6, 4], [1, 5, 3], [3, 5, 7]]) {
      const [p, q, r] = t.map(k => this.m.v[o + k]), n = V.cross(V.sub(q, p), V.sub(r, p)), g = p.map((v, d) => (v + q[d] + r[d]) / 3 - mid[d]); this.m.t.push((V.dot(n, g) < 0 ? [t[0], t[2], t[1]] : t).map(k => o + k));
    }
    this.rods.push([...a, ...b, Math.max(w, h) / 2]);
  }
  block(x0, x1, y0, y1, z0, z1) { box(this.b, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2); this.blocks.push([x0, x1, y0, y1, z0, z1]); }
  truss(n, at, w, thin, zs) { // at(i) -> [x, low, high]; diagonals alternate about the middle
    for (const z of zs) for (let i = 0; i < n; i++) {
      const [x0, l0, h0] = at(i), [x1, l1, h1] = at(i + 1); this.beam([x0, l0, z], [x1, l1, z], w); this.beam([x0, h0, z], [x1, h1, z], w); if (i && h0 - l0 > 1) this.beam([x0, l0, z], [x0, h0, z], thin);
      if (i < n / 2) this.beam([x0, h0, z], [x1, l1, z], thin); else this.beam([x0, l0, z], [x1, h1, z], thin);
    }
  }
  lampRow(x0, x1, y, zs, every) { for (let x = x0; x <= x1; x += every) for (const z of zs) this.lamps.push([x, y, z]); }
}
const mixTo = (a, b, k) => a + (b - a) * k;

const crownAt = (list, x) => { x = Math.abs(x); for (let i = 1; i < list.length; i++) if (x <= list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return mixTo(p, q, (x - a) / (b - a)); } return list[list.length - 1][1]; };

const BRIDGE_PLANS = {
  // A road or railway that rises and falls: short slabs, a parapet on both sides.
  way(K, x0, x1, y, thick, half, wall = 1.1) { const n = Math.max(1, Math.round((x1 - x0) / 14)); for (let i = 0; i < n; i++) { const a = mixTo(x0, x1, i / n), b = mixTo(x0, x1, (i + 1) / n), t = y((a + b) / 2); K.block(a, b, t - thick, t, -half, half); if (wall) for (const s of [-1, 1]) K.block(a, b, t, t + wall, s * half - .15, s * half + .15); } },
  tyne(K, { known: k, scan: q0, guess: g }) {
    const L = k.span / 2, n = g.panels, half = q0.wide / 2, road = x => q0.deck - q0.fall * x * x, Z = [-k.ribs / 2, k.ribs / 2], low = q => k.foot + (q0.top - q0.depth - k.foot) * (1 - q * q), deep = q => q > .92 ? mixTo(q0.depth, .6, (q - .92) / .08) : q0.depth;
    const at = i => { const x = -L + k.span * i / n, q = Math.abs(x) / L, y = low(q); return [x, y, y + deep(q)]; };
    K.truss(n, at, 1.1, .5, Z);
    for (let i = 1; i < n; i++) { // cross-bracing between the ribs, except where the road runs through
      const [x, l, h] = at(i), [x1, , h1] = at(i + 1), r = road(x); if (l > r + 7 || l < r - 4) K.beam([x, l, Z[0]], [x, l, Z[1]], .5);
      if (h > r + 7) { K.beam([x, h, Z[0]], [x, h, Z[1]], .5); if (i < n - 1 && h1 > r + 7) K.beam([x, h, Z[i % 2]], [x1, h1, Z[1 - i % 2]], .35); }
      if (l > r + 1) for (const z of Z) K.beam([x, r, z], [x, l, z], .3); else if (h < r - 3) for (const z of Z) K.beam([x, h, z], [x, r - 2, z], .6);
    }
    this.way(K, -k.total / 2, k.total / 2, road, 2.4, half);
    for (const s of [-1, 1]) { // granite towers: a five-storey middle under the road and a taller block either side of it
      const a = Math.min(s * q0.towerNear, s * q0.towerFar), b = Math.max(s * q0.towerNear, s * q0.towerFar), e = half - .6; K.block(a, b, 0, 25.4, -e, e);
      for (const z of [-1, 1]) { const p = [z * (half - .3), z * q0.towerHalf].sort((u, v) => u - v); K.block(a, b, 0, q0.towerTop - 2, ...p); K.block(a + 1.2, b - 1.2, q0.towerTop - 2, q0.towerTop, p[0] + .6, p[1] - .6); }
      for (let x = q0.towerFar + 22; x < k.total / 2 - 8; x += 24) for (const z of [-5, 5]) K.beam([s * x, 0, z], [s * x, 25, z], 1.8);
    }
    for (let x = -192; x <= 192; x += 22) for (const z of [-half + .5, half - .5]) K.lamps.push([x, road(x) + 6, z]);
  },
  high(K, { known: k, scan: q, guess: g }) {
    const half = q.pitch * k.spans / 2, W = q.wide / 2, pier = q.pitch - k.span, rib = [-W + .5, -W / 3, W / 3, W - .5], N = 12, under = q.rail - 1.4;
    this.way(K, -k.total / 2, k.total / 2, () => q.road, 1, W, 0); this.way(K, -k.total / 2, k.total / 2, () => q.rail, 1.4, W);
    for (let i = 0; i <= k.spans; i++) { const x = -half + i * q.pitch; K.block(x - pier / 2, x + pier / 2, -4, q.road - 1, -W - 1, W + 1); for (const z of [-1, 1]) { const p = [z * (W + .5), z * (W - .9)].sort((u, v) => u - v); K.block(x - 1.5, x + 1.5, q.road - 1, under, ...p); } }
    for (let i = 0; i < k.spans; i++) { const x0 = -half + i * q.pitch + pier / 2, len = k.span, y = u => q.road + .1 + (k.rise - .2) * (1 - (2 * u - 1) ** 2);
      for (const z of rib) for (let j = 0; j < N; j++) { const p = j / N, r = (j + 1) / N; K.beam([x0 + len * p, y(p), z], [x0 + len * r, y(r), z], .3, 1); if (j) K.beam([x0 + len * p, q.road, z], [x0 + len * p, under, z], .36); } }
    for (const s of [-1, 1]) for (let x = half + 11; x < k.total / 2; x += 11) K.block(s * x - 1.2, s * x + 1.2, 0, q.road - 1, -W, W);
    K.lampRow(-k.total / 2 + 5, k.total / 2 - 5, under - .5, [-W + 1.6, W - 1.6], 19);
  },
  swing(K, { known: k, scan: q }) {
    const L = k.swing / 2, W = k.width / 2, road = x => mixTo(q.deck, q.end, Math.min(1, Math.abs(x) / 48)), n = 20, Z = W - 3;
    K.truss(n, i => { const x = -L + k.swing * i / n; return [x, road(x) - 1.6, road(x) + .7 + (q.girder - q.deck - .7) * (1 - (x / L) ** 2)]; }, .7, .35, [-Z, Z]);
    this.way(K, -k.total / 2, k.total / 2, road, 1.4, W);
    for (const x of [-L, L]) K.block(x - 3.5, x + 3.5, -4, 4.2, -W - 6, W + 6); K.block(-7, 7, -4, 5, -W - 8, W + 8); for (const s of [-1, 1]) K.block(s * (L + 21) - 1.6, s * (L + 21) + 1.6, -4, 4.2, -W, W);
    for (const x of [-3, 3]) for (const z of [-Z, Z]) K.beam([x, q.girder - 1, z], [x, q.roof, z * .8], .6); K.block(-3.5, 3.5, q.roof - .5, q.roof + .6, -3.5, 3.5); K.block(-2.7, 2.7, q.roof + .6, q.lantern - .8, -2.7, 2.7);
    const c = shape(); lathe(c, [0, q.lantern - .8, 0], [0, q.top, 0], 6, 12, u => [u, u === 1 ? .1 : 2.7 * (1 - u) ** 1.4 + .15], () => 1); fixWinding(c, axisPoint([0, q.lantern - 1, 0], [0, q.top, 0])); const o = K.m.v.length; K.m.v.push(...c.v); K.m.t.push(...c.t.map(t => t.map(i => i + o))); K.rods.push([0, q.lantern - .5, 0, 0, q.top - .6, 0, .9]);
    for (let x = -80; x <= 80; x += 16) for (const z of [-W + .4, W - .4]) K.lamps.push([x, road(x) + 4.5, z]); for (let i = 0; i < 12; i++) K.lamps.push([Math.cos(i * .524) * 2.8, q.roof + 2, Math.sin(i * .524) * 2.8]);
  },
  millennium(K, { known: k, scan: q }) { // the arch leans upstream, the deck bows downstream (-z)
    const L = k.hinges / 2, base = 3, up = q.top - base, N = 30, arch = u => { const h = up * (1 - u * u); return [u * L, base + h, h * q.lean]; }, deck = u => { const b = 1 - u * u; return [u * L, mixTo(q.deckEnd, q.deckMid, b), -q.off - q.bow * b]; };
    for (let i = 0; i < N; i++) { const p = -1 + 2 * i / N, r = -1 + 2 * (i + 1) / N, w = 1.3 + 1.5 * Math.abs((p + r) / 2); K.beam(arch(p), arch(r), w); const a = deck(p), b = deck(r), m = (v, dy, dz) => [v[0], v[1] + dy, v[2] + dz]; K.beam(m(a, -.4, 2), m(b, -.4, 2), 3.2, .8); K.beam(m(a, -.7, -2), m(b, -.7, -2), 3, .7); for (const z of [-3.6, .2, 3.6]) this.rail_(K, m(a, 0, z), m(b, 0, z)); }
    for (let i = 1; i <= k.cables; i++) { const u = -.86 + 1.72 * (i - .5) / k.cables; K.beam(arch(u), deck(u), .12); K.rods.pop(); } // cables are drawn but do not stop a missile
    for (const s of [-1, 1]) { K.block(Math.min(s * (L - 2), s * k.total / 2), Math.max(s * (L - 2), s * k.total / 2), -4, base, -14, 3); K.block(s * (L + 5) - 3, s * (L + 5) + 3, base, base + 4, -6, 1); }
    for (let i = 0; i <= 60; i++) { const u = -1 + i / 30; K.lamps.push(arch(u)); if (i % 2) K.lamps.push(deck(u).map((v, d) => d === 1 ? v + .7 : v)); }
  },
  rail_(K, a, b) { K.beam([a[0], a[1] + 1.2, a[2]], [b[0], b[1] + 1.2, b[2]], .12); K.rods.pop(); },
  metro(K, { known: k, scan: q, guess: g }) {
    const H = 168, L = k.main / 2, W = k.width / 2, n = 42, road = x => q.deck - q.fall * x * x, top = x => crownAt(q.top, x);
    K.truss(n, i => { const x = -H + 2 * H * i / n; return [x, road(x) - 1, top(x)]; }, .9, .45, [-W, W]); this.way(K, -k.total / 2, k.total / 2, road, .9, W, 0);
    for (let i = 1; i < n; i++) { const x = -H + 2 * H * i / n; K.beam([x, top(x), -W], [x, top(x), W], .4); } for (const x of [-L, L]) K.block(x - g.pier / 2, x + g.pier / 2, -4, road(x) - 1.2, -W + .5, W - .5);
    K.lampRow(-H + 6, H - 6, 27.4, [-W, W], 24);
  },
  edward(K, { known: k, scan: q, guess: g }) {
    const W = q.wide / 2, rail = q.rail, low = rail - k.deep, P = q.piers;
    for (let s = 0; s < P.length - 1; s++) { const x0 = P[s], len = P[s + 1] - x0, n = Math.round(len / 6); for (let j = 0; j < k.girders; j++) { const z = (j - (k.girders - 1) / 2) * k.apart; K.beam([x0, low + .4, z], [x0 + len, low + .4, z], .8); if (j === 0 || j === k.girders - 1) for (let i = 0; i < n; i++) { const a = x0 + len * i / n, b = x0 + len * (i + 1) / n; K.beam([a, low, z], [b, rail - 1, z], .45); K.beam([a, rail - 1, z], [b, low, z], .45); } } K.blocks.push([x0, x0 + len, low, rail, -k.apart * 2, k.apart * 2]); }
    this.way(K, P[0], P[P.length - 1], () => rail, 1, W); for (const p of P) { K.block(p - g.pier / 2, p + g.pier / 2, -4, low - 1, -W - 1.5, W + 1.5); K.block(p - g.pier / 2 + 1, p + g.pier / 2 - 1, low - 1, rail - 1, -W, W); }
    K.lampRow(P[0] + 10, P[P.length - 1] - 10, rail + 5, [-W, W], 40);
  },
  redheugh(K, { known: k, scan: q, guess: g }) {
    const L = k.main / 2, W = q.wide / 2, top = x => q.top - q.fall * x * x * (x < 0 ? .55 : .5), deep = x => mixTo(g.deepAtPier, g.deepMid, Math.min(1, Math.abs(Math.abs(x) - L) / 70) ** .6), n = 74, A = -q.north, B = q.south;
    for (let i = 0; i < n; i++) { const a = mixTo(A, B, i / n), b = mixTo(A, B, (i + 1) / n), m = (a + b) / 2; K.block(a, b, top(m) - deep(m), top(m) - .6, -W * .55, W * .55); }
    this.way(K, A, B, top, .6, W); for (const x of [-L, L]) for (const s of [-1, 1]) for (const z of [-3, 0, 3]) K.block(x + s * 2.6 - .9, x + s * 2.6 + .9, -4, top(x) - g.deepAtPier, z - 1.2, z + 1.2); for (let x = -L - k.side; x > A; x -= 45) K.block(x - 1.4, x + 1.4, 0, top(x) - g.deepMid, -4, 4);
    for (let x = A + 10; x < B; x += 32) K.lamps.push([x, top(x) + 9, 0]);
  },
};
function buildBridge(key) { const K = new BridgeKit(), b = TYNE_BRIDGES[key]; BRIDGE_PLANS[key].call(BRIDGE_PLANS, K, b); return K; }
if (typeof module !== 'undefined') module.exports = { TYNE_BRIDGES };
