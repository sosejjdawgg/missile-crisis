// What things are made of. One mesh serves both the picture and the collisions, so whatever looks solid is solid
// and whatever looks like a gap is a gap. Loaded before everything that draws or collides.
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

// A shape is a list of vertices and triangles; dots are scattered over its area.
function shape() { return { v: [], t: [] }; }
function lathe(m, a, b, rows, sides, radius, bump) { // rings of vertices around the line a-b
  const ax = V.norm(V.sub(b, a)), u = V.norm(V.cross(ax, Math.abs(ax[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), w = V.cross(ax, u), o = m.v.length;
  for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
    const [k, r0] = radius(i / rows), r = r0 * bump(), t = j / sides * 2 * Math.PI, c = Math.cos(t) * r, q = Math.sin(t) * r;
    m.v.push([0, 1, 2].map(d => a[d] + (b[d] - a[d]) * k + u[d] * c + w[d] * q));
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
    const p = o + i * sides + j, q = o + i * sides + (j + 1) % sides; m.t.push([p, q, p + sides], [q, q + sides, p + sides]);
  }
}
const flat = m => { const o = new Float32Array(m.t.length * 9); m.t.forEach((t, i) => t.forEach((k, j) => o.set(m.v[k], i * 9 + j * 3))); return o; };

const fixWinding = (m, inside) => { // make every normal point away from the shape's own axis
  m.t = m.t.map(t => { const [a, b, c] = t.map(k => m.v[k]), n = V.cross(V.sub(b, a), V.sub(c, a)), g = [0, 1, 2].map(d => (a[d] + b[d] + c[d]) / 3); return V.dot(n, V.sub(g, inside(g))) < 0 ? [t[0], t[2], t[1]] : t; }); return m;
};
const axisPoint = (a, b) => g => { const e = V.sub(b, a), u = V.dot(V.sub(g, a), e) / V.dot(e, e); return a.map((x, d) => x + e[d] * Math.max(0, Math.min(1, u))); };

function box(m, x, y, z, a, b, c) { const o = m.v.length; for (let i = 0; i < 8; i++) m.v.push([x + (i & 1 ? a : -a), y + (i & 2 ? b : -b), z + (i & 4 ? c : -c)]); for (const f of [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]]) m.t.push(f.map(k => o + k)); }

const wink = t => t > 0 ? (t * 5) % 1 < .45 ? .07 : 1.7 : 1; // a protected missile blinks
const REACH = .27; // the missile's own thickness
const plain = () => 1, tube = (m, a, b, r, k = 7) => lathe(m, a, b, 3, k, q => [q, r], plain), wheel = (m, x, z, r = .5) => lathe(m, [x - .15, r, z], [x + .15, r, z], 3, 10, k => [k, k === 0 || k === 1 ? .02 : r], plain);
const solidRod = (m, a, b, r, k = 6) => lathe(m, a, b, 4, k, q => [q, q === 0 || q === 1 ? .01 : r], plain);
// Standing things. Their roughness comes from their own place in the world, so it is the same every time.
const THINGS = {
  mesa(m, o, r) { const st = [1.12, 1.03, .98, .8, .78, .76, .62, .6]; lathe(m, [0, -12, 0], [0, o.h, 0], 14, 30, k => [k, k === 1 ? .1 : o.r * st[Math.min(7, Math.floor(k * 8))]], r(.07)); },
  spire(m, o, r, w) { lathe(m, [0, -4, 0], [0, o.h, 0], 12, 11, k => [k, k === 1 ? .1 : o.r * (1.12 - .5 * k + .13 * Math.sin(k * 17 + w))], r(.11)); },
  tent(m, o, r) { lathe(m, [0, -.3, 0], [0, o.h, 0], 6, o.seed % 3 === 0 ? 4 : 9, k => [k, k === 1 ? .03 : o.r * (1 - k) * (1 - .22 * Math.sin(k * 3.14)) + .12], r(.03)); fixWinding(m, axisPoint([0, 0, 0], [0, o.h, 0])); lathe(m, [0, o.h - .2, 0], [0, o.h + 1.6, 0], 2, 5, k => [k, .07], plain); },
  tower(m) { // a watchtower: four braced legs, a floor with a parapet, a roof
    const at = (s, t, y) => { const w = 2.3 - .9 * (y + .3) / 11.3; return [s * w, y, t * w]; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    C.forEach(([x, z], i) => { solidRod(m, at(x, z, -.3), at(x, z, 11), .19); const [u, v] = C[(i + 1) % 4]; for (const [y0, y1] of [[.4, 5.4], [5.4, 10.6]]) { solidRod(m, at(x, z, y0), at(u, v, y1), .08, 5); solidRod(m, at(u, v, y0), at(x, z, y1), .08, 5); } solidRod(m, at(x, z, 5.4), at(u, v, 5.4), .1, 5); solidRod(m, [x * 1.85, 12, z * 1.85], [x * 1.85, 14, z * 1.85], .09, 5); });
    box(m, 0, 11, 0, 2, .2, 2); for (const s of [-1.95, 1.95]) { box(m, 0, 11.8, s, 2, .6, .08); box(m, s, 11.8, 0, .08, .6, 2); } lathe(m, [0, 13.8, 0], [0, 15.4, 0], 3, 4, k => [k, 3 * (1 - k) + .05], plain);
  },
  mast(m, o) { // a radio mast: a lattice around a solid trunk, two dishes, and a long aerial
    const top = o.h * .8, at = (i, y) => { const a = i * 1.5708 + .7854, w = 2.6 - 2 * y / top; return [Math.cos(a) * w, y, Math.sin(a) * w]; }, N = 6;
    solidRod(m, [0, -.3, 0], [0, top, 0], .4, 9); solidRod(m, [0, top - .2, 0], [0, o.h, 0], .13); box(m, 0, .8, 0, 1.3, .8, 1.3);
    for (let i = 0; i < 4; i++) { solidRod(m, at(i, -.3), at(i, top), .18); for (let k = 0; k < N; k++) { const y0 = top * k / N, y1 = top * (k + 1) / N; solidRod(m, at(i, y1), at(i + 1, y1), .08, 5); solidRod(m, at(k % 2 ? i : i + 1, y0), at(k % 2 ? i + 1 : i, y1), .08, 5); } }
    for (const [y, a, q] of [[top * .52, .5, 2.1], [top * .72, 2.6, 1.7], [top * .88, -1.4, 1.3]]) { const d = [Math.cos(a), .12, Math.sin(a)], p = k => [d[0] * k, y + d[1] * k, d[2] * k]; solidRod(m, p(0), p(1.5), .12); lathe(m, p(1.3), p(2.1), 4, 14, k => [k, .1 + q * Math.sqrt(k)], plain); solidRod(m, p(1.4), p(2.9), .06, 5); }
    for (const y of [top, o.h * .9]) for (const s of [0, 1.57]) solidRod(m, [Math.cos(s) * -1.1, y, Math.sin(s) * -1.1], [Math.cos(s) * 1.1, y, Math.sin(s) * 1.1], .07, 5);
  },
  pillar(m, o) { lathe(m, [0, -.3, 0], [0, o.h, 0], 14, 14, k => [k, k === 0 || k === 1 ? .05 : o.r * (k < .1 || k > .9 ? 1.25 : 1 - .12 * k)], plain); },
  fuel(m, o) { lathe(m, [0, 0, 0], [0, o.h, 0], 8, 14, k => [k, k === 0 || k === 1 ? .05 : o.r * (Math.round(k * 8) % 3 === 0 ? 1.06 : 1)], plain); },
  crate(m, o) { if (o.seed % 3) box(m, 0, .55, 0, .6, .55, .6); else lathe(m, [0, 0, 0], [0, 1.7, 0], 4, 9, k => [k, k === 1 ? .05 : .7], plain); },
};
const thingMesh = o => { if (o.mesh) return o.mesh; const q = rngFrom(Math.round(o.x * 13 + o.z * 7 + o.h) & 0xffff), m = shape(), w = q() * 6; THINGS[o.kind](m, o, a => () => 1 - a + q() * a * 2, w); if (!['tower', 'mast', 'tent'].includes(o.kind)) fixWinding(m, axisPoint([0, 0, 0], [0, o.h, 0])); return o.mesh = m; };
const archMesh = a => {
  if (a.mesh) return a.mesh; const q = rngFrom(628), m = shape(), N = 14, S = 9, mid = k => a.a[1] + (a.b[1] - a.a[1]) * k + Math.sin(k * 3.14) * 5;
  for (let i = 0; i <= N; i++) { const k = i / N; for (let j = 0; j < S; j++) { const t = j / S * 6.283, r = a.r * (.85 + q() * .3); m.v.push([a.a[0] + (a.b[0] - a.a[0]) * k, mid(k) + Math.cos(t) * r, Math.sin(t) * r * .9]); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const p = i * S + j, u = i * S + (j + 1) % S; m.t.push([p, u, p + S], [u, u + S, p + S]); } return a.mesh = fixWinding(m, g => [g[0], mid((g[0] - a.a[0]) / (a.b[0] - a.a[0])), 0]);
};
const bogies = m => { for (const z of [-7.6, -5.8, 5.8, 7.6]) for (const x of [-1.1, 1.1]) wheel(m, x, z, .55); };
const MODELS = {
  truck(m) { box(m, 0, 1.05, 0, 1, .38, 2.2); box(m, 0, 1.75, -.35, .85, .42, .85); box(m, 0, 1.62, 1.5, .95, .22, .7); for (const x of [-1, 1]) for (const z of [-1.4, 1.4]) wheel(m, x, z); },
  car(m) { box(m, 0, .72, 0, .98, .3, 2.4); box(m, 0, 1.2, .15, .82, .26, 1.25); for (const x of [-.95, .95]) for (const z of [-1.5, 1.5]) wheel(m, x, z, .38); },
  train(m) { box(m, 0, 2.5, 0, 1.6, 1.45, 9.5); box(m, 0, 4.05, 0, 1.2, .16, 9.3); box(m, 0, .75, 0, 1.2, .3, 9); bogies(m); },
  tank(m) { lathe(m, [0, 2.4, -9], [0, 2.4, 9], 12, 14, k => [k, k === 0 || k === 1 ? .1 : 1.55], plain); box(m, 0, .75, 0, 1.2, .3, 9); bogies(m); },
  heli(m) { lathe(m, [0, 1.3, -2.6], [0, 1.4, 1.4], 7, 11, k => [k, .1 + 1.05 * Math.sin(Math.min(1, k * 1.15 + .12) * 3.14 * .8)], plain); lathe(m, [0, 1.6, 1.1], [0, 2, 5.2], 5, 7, k => [k, .32 - k * .2], plain); box(m, 0, 2.5, 5.1, .06, .8, .4); for (const x of [-.9, .9]) box(m, x, .15, 0, .06, .05, 1.8); },
  base(m) { lathe(m, [0, -1.7, 0], [0, -.2, 0], 4, 12, k => [k, 1.9 - k * 1], plain); },
  flak(m) { box(m, 0, .3, .5, .9, .6, 1); for (const x of [-.4, .4]) tube(m, [x, .5, 0], [x, .5, -4.6], .13); },
  sam(m) { for (const x of [-.6, .6]) for (const y of [.2, 1.2]) tube(m, [x, y, 1.6], [x, y, -2.4], .42, 9); },
  light(m) { lathe(m, [0, .3, .8], [0, .3, -.7], 4, 13, k => [k, .5 + k * .6], plain); },
};
const modelMesh = k => { const c = modelMesh.kept ||= {}; if (!c[k]) MODELS[k](c[k] = shape()); return c[k]; };

// A mesh ready to be struck: a flat list of triangles, each with the box around it.
const bake = m => {
  if (m.hull) return m.hull; const n = m.t.length, T = new Float32Array(n * 15); let far = 0, lo = 1e9, hi = -1e9;
  m.t.forEach((t, i) => { const o = i * 15; t.forEach((k, j) => { const v = m.v[k]; for (let d = 0; d < 3; d++) T[o + j * 3 + d] = v[d]; far = Math.max(far, Math.hypot(v[0], v[2])); lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); }); for (let d = 0; d < 3; d++) { T[o + 9 + d] = Math.min(T[o + d], T[o + 3 + d], T[o + 6 + d]); T[o + 12 + d] = Math.max(T[o + d], T[o + 3 + d], T[o + 6 + d]); } }); return m.hull = { T, n, far, lo, hi };
};
function offTri(T, o, px, py, pz) { // squared distance from a point to a triangle
  const ax = T[o], ay = T[o + 1], az = T[o + 2], bx = T[o + 3] - ax, by = T[o + 4] - ay, bz = T[o + 5] - az, cx = T[o + 6] - ax, cy = T[o + 7] - ay, cz = T[o + 8] - az, x = px - ax, y = py - ay, z = pz - az;
  const d1 = bx * x + by * y + bz * z, d2 = cx * x + cy * y + cz * z, bb = bx * bx + by * by + bz * bz, cc = cx * cx + cy * cy + cz * cz, bc = bx * cx + by * cy + bz * cz, det = bb * cc - bc * bc;
  if (det > 1e-12) { const u = (cc * d1 - bc * d2) / det, v = (bb * d2 - bc * d1) / det; if (u >= 0 && v >= 0 && u + v <= 1) { const X = x - u * bx - v * cx, Y = y - u * by - v * cy, Z = z - u * bz - v * cz; return X * X + Y * Y + Z * Z; } }
  const edge = (ex, ey, ez, qx, qy, qz) => { const l = ex * ex + ey * ey + ez * ez, k = l ? Math.max(0, Math.min(1, (qx * ex + qy * ey + qz * ez) / l)) : 0, X = qx - ex * k, Y = qy - ey * k, Z = qz - ez * k; return X * X + Y * Y + Z * Z; };
  return Math.min(edge(bx, by, bz, x, y, z), edge(cx, cy, cz, x, y, z), edge(cx - bx, cy - by, cz - bz, x - bx, y - by, z - bz));
}
// pts: x,y,z of points along the missile in the mesh's own space. Returns the first point that touches, or -1.
function strikes(m, pts, n, e) {
  const h = bake(m), T = h.T; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n * 3; i += 3) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); z0 = Math.min(z0, pts[i + 2]); z1 = Math.max(z1, pts[i + 2]); }
  x0 -= e; x1 += e; y0 -= e; y1 += e; z0 -= e; z1 += e; if (y0 > h.hi || y1 < h.lo) return -1;
  for (let i = 0; i < h.n; i++) { const o = i * 15; if (T[o + 9] > x1 || T[o + 12] < x0 || T[o + 10] > y1 || T[o + 13] < y0 || T[o + 11] > z1 || T[o + 14] < z0) continue; for (let k = 0; k < n; k++) if (offTri(T, o, pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]) < e * e) return k; } return -1;
}
// The same directions the picture uses to stand a model in the world: right, up and backwards.
const axes = (yaw, pit = 0) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pit), d = Math.sin(pit); return [a, 0, b, -b * d, c, a * d, -b * c, -d, a * c]; };
const local = (P, n, x, y, z, k, A, out) => { for (let i = 0; i < n * 3; i += 3) { const X = P[i] - x, Y = P[i + 1] - y, Z = P[i + 2] - z; for (let j = 0; j < 3; j++) out[i + j] = (X * A[j * 3] + Y * A[j * 3 + 1] + Z * A[j * 3 + 2]) / k; } return out; };
const offRod = (px, py, pz, ax, ay, az, bx, by, bz) => { const X = bx - ax, Y = by - ay, Z = bz - az, l = X * X + Y * Y + Z * Z, k = l ? Math.max(0, Math.min(1, ((px - ax) * X + (py - ay) * Y + (pz - az) * Z) / l)) : 0; return Math.hypot(px - ax - X * k, py - ay - Y * k, pz - az - Z * k); };
