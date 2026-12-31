// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// The bonus stages between endless worlds: canyons and shafts dressed in patterns without an end. Five designs, five colour schemes each.
// The way in and the way out are patterns too:
// Every pattern is exactly self-similar about its centre: turned and enlarged by one fixed step it lands on itself. So one ring of it is
// worked out once, kept, and drawn again at every size at the same time, and falling into it can go on for ever without a seam.
// A dot of the ring: x, y (the plane of the pattern), z (how far it stands out towards the eye), t (which of the two colours), n (which way it faces), l (its own light).
const RIFT = {
  len: 640, speed: 47, seg: 96, burn: .95, reach: 2.7, near: 95, // metres, metres a second, points round a wall, seconds of boost from a ring, how near counts as through it, how far off the way in is seen
  names: ['spirals', 'mandelbrot', 'pearls', 'squares', 'stars'],
  // background, three colours that chase each other through the pattern, and the brightest light
  schemes: [
    [['#050309', '#7A2BFF', '#FF3FB4', '#2BD9FF', '#FFF1FF'], ['#080302', '#FF4A14', '#FFC02A', '#C2185B', '#FFF3CC'], ['#02070A', '#00B3A6', '#2F6BFF', '#D9FF5A', '#EFFFFA'], ['#050506', '#8E98B4', '#E8E2D4', '#4A5F9E', '#FFFFFF'], ['#040802', '#4FD61A', '#FF2F92', '#FFE23A', '#FBFFE0']],
    [['#07030A', '#B31CFF', '#FF9A1F', '#8FA8FF', '#FFF4E4'], ['#02060C', '#1668FF', '#1FF0C8', '#C04BFF', '#E8FFFB'], ['#090402', '#E8480C', '#FFD23E', '#2FA39A', '#FFF8DC'], ['#030803', '#19C24A', '#D8FF3C', '#0E7F8C', '#F7FFE4'], ['#080307', '#FF2D78', '#FFC9DE', '#5A2BE0', '#FFFFFF']],
    [['#070408', '#FF6FB0', '#FFD8B8', '#7C5CFF', '#FFFFFF'], ['#02070A', '#0FB4DC', '#FF6A48', '#F6E27A', '#FFF6EA'], ['#060402', '#D8930A', '#2FBF86', '#FF5A2A', '#FFF7D4'], ['#050308', '#5E35FF', '#2FE6FF', '#FF46D8', '#F2F7FF'], ['#080302', '#FF2424', '#FFA8DC', '#FFB52E', '#FFF1EE']],
    [['#020702', '#0ED455', '#C4FF30', '#00A3B8', '#F3FFE0'], ['#080306', '#FF1C74', '#7B39FF', '#FFB21F', '#FFE8F4'], ['#03050B', '#2563FF', '#FFCF33', '#FF4F9A', '#FFFCE6'], ['#080402', '#FF6400', '#00CFC2', '#FFE07A', '#FFF5E0'], ['#050507', '#7F8BB5', '#FF365F', '#E9ECF5', '#FFFFFF']],
    [['#060308', '#A928FF', '#F0A51E', '#A9BEE8', '#FFF6E6'], ['#02060B', '#2A93FF', '#BFEFFF', '#7A4DFF', '#FFFFFF'], ['#070309', '#FF35C6', '#1FD98A', '#FF7A2A', '#FFF0FB'], ['#080402', '#FF4422', '#FFD75A', '#8C2BD9', '#FFF7E2'], ['#030704', '#17CF90', '#8C9BFF', '#F2FF6A', '#F0FFFA']],
  ].map(d => d.map(s => ({ css: s, rgb: s.flatMap(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)) }))),
  // for the way in. slope: how deep the funnel is. turn: how it rolls. size: of a dot
  look: [{ slope: 1.35, turn: .3, size: 1 }, { slope: 1.1, turn: .05, size: .9 }, { slope: 1.2, turn: -.3, size: 1.05 }, { slope: 1.7, turn: .2, size: 1 }, { slope: 1.25, turn: -.15, size: .95 }],
  // the cut of each place. a: half the narrow way, b: half the wide way, p: how square, folds: how many rolls the walls are gathered into, deep: how deeply, lean: how far each gap turns from the last, lift: how far the pattern stands off the wall, across, along: how many patterns go round half the wall and how long one is
  cut: [{ a: 7.5, b: 15, p: 2, folds: 6, deep: .2, wind: .035, lean: 1.2, lift: 1, across: 2, along: 25 }, { a: 7, b: 21, p: 2.6, folds: 10, deep: .3, wind: 0, lean: .55, lift: 1.1, across: 2, along: 25 }, { a: 8.5, b: 12, p: 2, folds: 8, deep: .12, beads: .2, wind: 0, lean: 1.5, lift: 1.9, across: 2, along: 25 }, { a: 7.5, b: 14, p: 14, folds: 0, deep: 0, wind: 0, lean: .7854, lift: -1.1, across: 2, along: 25 }, { a: 6.5, b: 24, p: 2.3, folds: 12, deep: .34, wind: 0, lean: .4, lift: .8, across: 2, along: 25 }],
  pick(i, seed) { // every five passages show all five designs, never the same one twice running; each design goes through its colours the same way
    const deal = (k, salt) => { const r = rngFrom(seed * 17 + k * 131 + salt), a = [0, 1, 2, 3, 4]; for (let j = 4; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [a[j], a[q]] = [a[q], a[j]]; } return a; };
    const g = Math.floor(i / 5); let a = deal(0, 3); for (let k = 1; k <= g; k++) { const b = deal(k, 3); if (b[0] === a[4]) b.push(b.shift()); a = b; } const d = a[i % 5]; return [d, deal(Math.floor(g / 5), 40 + d)[g % 5]];
  },
  plan(i, seed) { // where the narrow gaps lie and which way each one leans
    const [d, c] = this.pick(i, seed), r = rngFrom(seed * 7 + i * 401 + 11), C = this.cut[d], gaps = []; let lean = 0, way = r() < .5 ? -1 : 1; for (let s = 92; s < this.len - 70; s += 88 + r() * 24) { gaps.push({ s, lean, w: 3.7 - .5 * r() }); lean += way * C.lean * (.75 + .5 * r()); if (C.lean < 1 && Math.abs(lean) > .8 || r() < .3) way = -Math.sign(lean || way); }
    return { d, c, gaps, seed: seed + i };
  },
  frame(k, s) { // the cut at s, measured once for every angle
    const C = this.cut[k.d], S = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); }; let shut = 0, lean = k.gaps[0].lean, w = 3.4; for (let i = 0; i < k.gaps.length; i++) { const g = k.gaps[i], v = 1 - S(4, 34, Math.abs(s - g.s)); if (v > shut) { shut = v; w = g.w; } if (i) lean += (g.lean - k.gaps[i - 1].lean) * S(k.gaps[i - 1].s + 12, g.s - 14, s); }
    const free = Math.max(1 - S(0, 45, s), S(this.len - 60, this.len - 15, s)); return { C, lean, s, a: (C.a + (w - C.a) * shut) * (1 - free) + 9 * free, b: (C.b + (Math.min(C.b, 12) - C.b) * shut) * (1 - free) + 9 * free, fold: C.deep * (1 - .6 * shut) * (1 - free), bead: (C.beads || 0) * (1 - shut) * (1 - free) * Math.abs(Math.cos(s * Math.PI / 20)) };
  },
  far(o, th) { // from the middle of the way to the wall, looking along the angle th
    const u = th - o.lean, C = o.C; let r = Math.pow(Math.pow(Math.abs(Math.cos(u)) / o.a, C.p) + Math.pow(Math.abs(Math.sin(u)) / o.b, C.p), -1 / C.p); if (C.folds) r *= 1 - o.fold * Math.abs(Math.sin((u + C.wind * o.s) * C.folds / 2)); return Math.max(1.9, r * (1 - o.bead));
  },
  wall(k, s, th) { if (this.last_?.k !== k || this.last_.s !== s) this.last_ = { k, s, o: this.frame(k, s) }; return this.far(this.last_.o, th); },
  fill(L) { // rings to boost through: in every gap, and in long curving lines between them
    const k = L.rift, r = rngFrom(k.seed * 3 + 1); L.boosts = []; const add = (s, x, y) => { const c = L.mid(s); L.boosts.push({ s, x: c[0] + x, y: c[1] + y, got: false, ring: true }); }; let last = 34, ph = r() * 6.28; const line = (from, to) => { const n = Math.max(1, Math.floor((to - from) / 19)); for (let i = 0; i < n; i++) { const s = from + (i + .5) * (to - from) / n, a = ph + i * .75, m = Math.min(4.2, L.wall(s, a) - 3); add(s, Math.cos(a) * m, Math.sin(a) * m); } ph += 2.4 + r(); };
    for (const g of k.gaps) { line(last, g.s - 14); add(g.s, 0, 0); last = g.s + 16; } line(last, L.len - 50);
  },
  spec(i, seed, from) { return { id: 5000 + (seed * 31 + i) % 9999, endless: true, rift: this.plan(i, seed), name: from.name, len: this.len, r: 9, speed: this.speed, bend: .3, reach: 30, assist: .8, kinds: [], gap: 0, goal: 9, red: false, nodes: 0, sway: 0, wind: 0, turn: .7 }; },
};

// ---- the five rings. Each is a generator, so it can be worked out a little at a time while a world is being flown.
const cx = { mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sqrt: a => { const r = Math.hypot(a[0], a[1]), x = Math.sqrt(Math.max(0, (r + a[0]) / 2)); return [x, (a[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2))]; } };
const RINGS = {
  // The Julia set around the fixed point it spirals out of. Pulling every point back through the map towards that point and
  // straightening the map there gives the pattern its exact spiral symmetry: one step is the multiplier of the point.
  *spiral(out) {
    const lam = [.35, 1.05], q = cx.mul(lam, lam), c = [lam[0] / 2 - q[0] / 4, lam[1] / 2 - q[1] / 4], al = [lam[0] / 2, lam[1] / 2], rho = Math.hypot(...lam), arg = Math.atan2(lam[1], lam[0]), step = 12, P = Math.pow(rho, step), L = Math.log(P), back = 64, up = back * Math.log(rho), r = rngFrom(5);
    const seen = new Set(), LR = 210, AR = 1050; let n = 0, tries = 0;
    let stack = [[.5, .1, 0]]; const been = new Set();
    while (stack.length && n < 15000 && tries < 26000) { tries++; const k = Math.floor(r() * stack.length), z = stack[k]; stack[k] = stack[stack.length - 1]; stack.pop(); const s = cx.sqrt([z[0] - c[0], z[1] - c[1]]);
      for (const g of [1, -1]) { const w = [s[0] * g, s[1] * g, z[2] + 1], key = Math.round(w[0] * 420) * 4096 + Math.round(w[1] * 420); if (w[2] < 9 || !been.has(key)) { been.add(key); if (stack.length < 5e4) stack.push(w); } }
      if (z[2] < 12) continue; let w = [z[0], z[1]], bit = 0; for (let i = 0; i < back; i++) { const v = cx.sqrt([w[0] - c[0], w[1] - c[1]]), g = v[0] * al[0] + v[1] * al[1] > 0 ? 1 : -1; w = [v[0] * g, v[1] * g]; }
      const e = [w[0] - al[0], w[1] - al[1]]; let u = Math.log(Math.hypot(e[0], e[1])) + up, a = Math.atan2(e[1], e[0]) + back * arg; const m = Math.floor(u / L); u -= m * L; a -= m * step * arg; a = ((a % 6.283185) + 6.283185) % 6.283185;
      for (let j = 0; j < step; j++) { // the ring holds twelve steps, so every point is found twelve times over
        let v = u + j * Math.log(rho), b = a + j * arg; if (v >= L) { v -= L; b -= step * arg; } b = ((b % 6.283185) + 6.283185) % 6.283185; const key = Math.floor(v / L * LR) * 2000 + Math.floor(b / 6.283185 * AR); if (seen.has(key)) continue; seen.add(key);
        const R = Math.exp(v), arm = .5 + .5 * Math.sin(5 * b - v * 5 * (arg - 6.283185 / 5) / Math.log(rho)); out(R * Math.cos(b), R * Math.sin(b), R * (.1 + .16 * arm), Math.max(0, Math.min(1, arm * 1.3 - .2)), 0, 0, 1, .35 + .75 * r()); if (r() < .16) { const h = R * .05, g = r() * 6.28; out(R * Math.cos(b) + h * Math.cos(g) * r(), R * Math.sin(b) + h * Math.sin(g) * r(), R * (-.05 - .3 * r()), 1 - arm, 0, 0, 1, .2 * r()); } n++; }
      if (!(tries % 60)) yield; }
    return { P, turn: step * arg };
  },
  // The Mandelbrot set, standing upright, with another whole one inside its heart, and so on. Between the two: the lines of equal escape time.
  *mandelbrot(out) {
    const f = [-.16, 0], P = 3.55, r = rngFrom(7), inner = (x, y) => { const q = (x - .25) ** 2 + y * y; return q * (q + (x - .25)) < .25 * y * y || (x + 1) ** 2 + y * y < .0625; };
    const de = (x, y, N = 90) => { if (inner(x, y)) return null; let a = 0, b = 0, da = 0, db = 0; for (let i = 0; i < N; i++) { const p = 2 * (a * da - b * db) + 1; db = 2 * (a * db + b * da); da = p; const t = a * a - b * b + x; b = 2 * a * b + y; a = t; const m = a * a + b * b; if (m > 400) { const l = Math.sqrt(m), d = l * Math.log(l) / Math.hypot(da, db), nu = i + 1 - Math.log2(Math.log(l) / Math.log(20)); const g = cx.div([a, b], [da, db]), gl = Math.hypot(...g) || 1; return { d, nu, gx: g[0] / gl, gy: g[1] / gl }; } } return null; };
    const put = (x, y, z, t, nx, ny, nz, l) => out(y - f[1], -(x - f[0]), z, t, ny, -nx, nz, l); // antenna up
    let n = 0, tries = 0; while (n < 13000 && tries < 90000) { if (!(++tries % 90)) yield; let x = -2.02 + r() * 2.6, y = (r() * 2 - 1) * 1.22; const far = r(); let k = de(x, y); if (!k) continue;
      if (far < .7) { for (let i = 0; i < 6 && k && k.d > .0045; i++) { x -= k.gx * k.d * .95; y -= k.gy * k.d * .95; k = de(x, y, 160); } if (!k || k.d > .03) { if (!k) { put(x, y, .3, .1, 0, 0, 1, .8); n++; } continue; } put(x, y, .3 + r() * .04, .12 * r(), k.gx * .6, k.gy * .6, .7, .7 + .5 * r()); n++; }
      else { const u = (x - f[0]) / P + f[0], v = y / P; const R = Math.hypot(x - f[0], y); if (R > 2.3) continue; const want = Math.round(k.nu * 1.5) / 1.5, move = (k.nu - want) * k.d * .62; x += k.gx * move; y += k.gy * move; const dp = Math.min(1, k.d * 1.6); put(x, y, .26 - .55 * dp, .35 + .65 * Math.min(1, k.d * 2.4), -k.gx * .5, -k.gy * .5, .8, .5 - .28 * dp + .15 * r()); n++; } }
    for (let i = 0; i < 1500; i++) { const a = i / 1500 * 6.283185, x = Math.cos(a) / 2 - Math.cos(2 * a) / 4, y = Math.sin(a) / 2 - Math.sin(2 * a) / 4, h = r(); put(x, y, .3 - .5 * h * h, h * .5, -Math.cos(a) * .5, -Math.sin(a) * .5, .7, 1.1 - .8 * h); } // the lip of the heart, going back into the dark
    // whatever lies outside the set all the way out to the heart of the next one
    let m = 0, go = 0; while (m < 2600 && go < 30000) { if (!(++go % 90)) yield; const a = r() * 6.283185, w = P * .62 * Math.sqrt(r()), x = f[0] + Math.cos(a) * w * 1.05, y = Math.sin(a) * w, X = f[0] + (x - f[0]) / P, Y = y / P, q = (X - .25) ** 2 + Y * Y; if (!(q * (q + (X - .25)) < .22 * Y * Y)) continue; const k = de(x, y, 30); if (!k || k.d < .25) continue; const want = Math.round(k.nu * 6) / 6, mv = (k.nu - want) * k.d * .7; put(x + k.gx * mv, y + k.gy * mv, -.35, 1, -k.gx * .6, -k.gy * .6, .7, .2 + .16 * r()); m++; }
    return { P, turn: 0 };
  },
  // Circles that touch: each one touches the three before it and the three after, smaller by the same step every time (Coxeter's sequence), and every gap between them filled with circles without end.
  *pearls(out) {
    const g = (1 + Math.sqrt(5)) / 2, k = g + Math.sqrt(g), r = rngFrom(9), B = [1, k, k * k, k * k * k].map(v => v), C = [[0, 0]]; // curvatures and centres of the first four
    const place = (p, q, b, side) => { const d = Math.hypot(q.x - p.x, q.y - p.y), a = 1 / p.b + 1 / b, c = 1 / q.b + 1 / b, x = (a * a - c * c + d * d) / (2 * d), y = side * Math.sqrt(Math.max(0, a * a - x * x)), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d; return { b, x: p.x + ux * x - uy * y, y: p.y + uy * x + ux * y }; };
    const c0 = { b: 1, x: 0, y: 0 }, c1 = { b: k, x: 1 + 1 / k, y: 0 }, c2 = place(c0, c1, k * k, 1), next = (a, b, c, d) => { const n = { b: 2 * (b.b + c.b + d.b) - a.b }; n.x = (2 * (b.b * b.x + c.b * c.x + d.b * d.x) - a.b * a.x) / n.b; n.y = (2 * (b.b * b.y + c.b * c.y + d.b * d.y) - a.b * a.y) / n.b; return n; };
    const c3 = [1, -1].map(s => place(c1, c2, k * k * k, s)).sort((p, q) => Math.abs(Math.hypot(p.x, p.y) - 1 - 1 / p.b) - Math.abs(Math.hypot(q.x, q.y) - 1 - 1 / q.b))[0], c4 = next(c0, c1, c2, c3);
    const lam = cx.div([c1.x - c0.x, c1.y - c0.y], [c2.x - c1.x, c2.y - c1.y]), P = Math.hypot(...lam), turn = Math.atan2(lam[1], lam[0]); // one step out
    const O = cx.div([cx.mul(lam, [c1.x, c1.y])[0] - c0.x, cx.mul(lam, [c1.x, c1.y])[1] - c0.y], [lam[0] - 1, lam[1]]), all = [[c0, 0]];
    const fill = (a, b, c, d, n) => { const e = next(d, a, b, c); if (e.b > 150 || e.b <= 0) return; all.push([e, n]); fill(a, b, e, c, n + 1); fill(a, c, e, b, n + 1); fill(b, c, e, a, n + 1); }; fill(c0, c2, c3, c1, 1); fill(c0, c1, c3, c2, 1);
    const sum = all.reduce((s, [c]) => s + Math.pow(1 / c.b, 1.35), 0); let j = 0;
    for (const [c, n] of all) { const R = 1 / c.b, m = Math.max(9, Math.round(15500 * Math.pow(R, 1.35) / sum)); for (let i = 0; i < m; i++) { const rim = i % 3 === 0, w = rim ? .97 + .03 * r() : Math.sqrt((i + .5) / m), a = i * 2.399963, h = Math.sqrt(Math.max(0, 1 - w * w)), x = Math.cos(a) * w, y = Math.sin(a) * w; out(c.x - O[0] + x * R * .985, c.y - O[1] + y * R * .985, h * R * .8, n % 2 ? .85 : .1, x, y, Math.max(.08, h), rim ? .75 : 1.05); } if (!(++j % 12)) yield; }
    return { P, turn, wrap: false };
  },
  // Sierpinski's carpet cut into the walls of a square shaft, each frame a little smaller and turned a little further than the one round it.
  *squares(out) {
    const tw = .2, P = 3 * (Math.cos(tw) + Math.sin(tw)) * .93, r = rngFrom(11); // the frame runs from 1/3 of its half width out to its whole half width
    const box = (x, y, h, n) => { // a block: bright edges, a scatter on its face, walls that go back. h: half its side
      const top = .32 - n * .1, e = n === 0 ? 150 : n === 1 ? 46 : 14; for (let s = 0; s < 4; s++) for (let i = 0; i < e; i++) { const u = (i + .5) / e * 2 - 1, q = h * .93, [a, b] = [[u * q, q], [q, -u * q], [-u * q, -q], [-q, u * q]][s]; out(x + a, y + b, top, n / 2, [0, 1, 0, -1][s] * .5, [1, 0, -1, 0][s] * .5, .8, 1.15); if (n < 2 && i % 2) { const d = r(); out(x + a, y + b, top - d * d * (.8 - n * .3), .5 + n / 4, [0, 1, 0, -1][s], [1, 0, -1, 0][s], .25, .75 * (1 - .8 * d)); } } };
    const hole = (x, y, h, n) => { box(x, y, h, n); if (n < 2) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) hole(x + i * h * 2, y + j * h * 2, h / 3, n + 1); };
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) { hole(i * 2, j * 2, 1 / 3, 1); yield; }
    for (const [h, l, z] of [[1, 1.3, .3], [2.97, .95, .42]]) for (let s = 0; s < 4; s++) for (let i = 0; i < 260; i++) { const u = (i + .5) / 130 - 1, q = h, [a, b] = [[u * q, q], [q, -u * q], [-u * q, -q], [-q, u * q]][s]; out(a, b, z, h > 1 ? 1 : 0, 0, 0, 1, l); if (h === 1) for (let k = 0; k < 4; k++) { const d = k < 2 ? (Math.floor(r() * 5) + 1) / 5 : r(); out(a, b, z - d * 1.5, d, -[0, 1, 0, -1][s], -[1, 0, -1, 0][s], .3, 1 - .75 * d); } } yield;
    for (let i = 0; i < 3000; i++) { const x = r() * 6 - 3, y = r() * 6 - 3; if (Math.max(Math.abs(x), Math.abs(y)) < 1.02) continue; const X = Math.round(x * 9) / 9, Y = Math.round(y * 9) / 9; let a = (X + 3) / 6, b = (Y + 3) / 6, ok = true; for (let q = 0; q < 3; q++) { a = (a * 3) % 3; b = (b * 3) % 3; if (a > .98 && a < 2.02 && b > .98 && b < 2.02) ok = false; a %= 1; b %= 1; } if (ok) out(X, Y, .28, .25, 0, 0, 1, .3); }
    return { P, turn: -tw, wrap: false };
  },
  // Koch's snowflake. Take a flake a third of its size from each tip and what is left in the middle is the flake again, turned by a twelfth: the same cut goes on for ever.
  *snowflakes(out) {
    const r = rngFrom(13), P = 3, S3 = Math.sqrt(3), line = d => { let l = [[1, 0]]; const pts = Array.from({ length: 4 }, (_, i) => [Math.cos(i * 2.0944 + 1.5708), Math.sin(i * 2.0944 + 1.5708)]); let p = pts; for (let k = 0; k < d; k++) { const q = []; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3, m = [a[0] + dx, a[1] + dy]; q.push(a, m, [m[0] + dx * .5 + dy * S3 / 2, m[1] + dy * .5 - dx * S3 / 2], [m[0] + dx, m[1] + dy]); } q.push(p[p.length - 1]); p = q; } return p; };
    const curve = [0, 1, 2, 3, 4, 5].map(line); // radius 1, a tip straight up
    const flake = (x, y, R, a, d, n, z) => { const c = curve[d], C = Math.cos(a) * R, S = Math.sin(a) * R; for (let i = 0; i < c.length - 1; i++) { const [px, py] = c[i], l = Math.hypot(px, py); out(x + C * px - S * py, y + S * px + C * py, z, n, (C * px - S * py) / R / l * .6, (S * px + C * py) / R / l * .6, .75, 1.15 - .3 * (n > .5)); if (r() < .4) { const e = r(); out(x + C * px - S * py, y + S * px + C * py, z - e * R * .7, 1 - n, (C * px - S * py) / R / l, (S * px + C * py) / R / l, .2, .65 * (1 - e)); } } };
    const cut = (x, y, R, a, k, n) => { // a flake of radius R: six small ones at the tips, and the middle again
      flake(x, y, R, a, k === 0 ? 5 : k === 1 ? 4 : k === 2 ? 3 : 2, k % 2 ? .95 : .05, .18 * Math.sqrt(R) + .06 * k); if (k > 2) return; for (let i = 0; i < 6; i++) { const b = a + 1.5708 + i * 1.0472; cut(x + Math.cos(b) * R * 2 / 3, y + Math.sin(b) * R * 2 / 3, R / 3, a, k + (R < .5 ? 2 : 1), n + 1); } if (k < 2 && k > 0) flake(x, y, R / S3, a + .5236, 3, .5, .3 * R); };
    for (const [R, a] of [[P, 0], [P / S3, .5236]]) { flake(0, 0, R, a, 5, R === P ? .1 : .9, .22 * R); for (let i = 0; i < 6; i++) { const b = a + 1.5708 + i * 1.0472; cut(Math.cos(b) * R * 2 / 3, Math.sin(b) * R * 2 / 3, R / 3, a, 1, 1); yield; } }
    for (let i = 0; i < 900; i++) { const b = Math.floor(r() * 12) * .5236 + 1.5708, w = Math.exp(r() * Math.log(P)); out(Math.cos(b) * w, Math.sin(b) * w, -.12 * w, i % 2, 0, 0, 1, .35 + .4 * r()); }
    return { P, turn: 0, wrap: false };
  },
};
RIFT.make = [RINGS.spiral, RINGS.mandelbrot, RINGS.pearls, RINGS.squares, RINGS.snowflakes];

// ---- drawing
const RIFT_COL = `vec3 col(vec3 C[5], float t, float l){ t=fract(t)*3.; vec3 k=t<1.?mix(C[1],C[2],smoothstep(.15,.85,t)):t<2.?mix(C[2],C[3],smoothstep(.15,.85,t-1.)):mix(C[3],C[1],smoothstep(.15,.85,t-2.)); vec3 c=mix(C[0],k*.4,smoothstep(0.,.16,l)); c=mix(c,k,smoothstep(.12,.62,l)); c=mix(c,C[4],smoothstep(.95,1.9,l)); return c*(1.+.6*smoothstep(1.1,2.2,l)); }`;
const FS_RIFT = `#version 300 es
precision highp float; in vec3 vC; in float vA; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.66,r)*vA; o=vec4(vC*a,a); }`;
// The way in. One ring of the pattern, drawn once for every size that can be seen; the small ones with fewer dots.
const VS_RIFT = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b;
uniform mat4 uVP; uniform vec3 uO, uC[5]; uniform vec2 uTurn; uniform float uScale, uSlope, uD, uPx, uSize, uOn, uBeat, uTime, uLev; out vec3 vC; out float vA;
${RIFT_COL}
void main(){ vec2 c=uTurn; mat2 R=mat2(c.x,c.y,-c.y,c.x); vec2 q=R*a.xy*uScale; float r=length(q), z=(a.z*(1.+.55*uBeat)+uSlope*length(a.xy))*uScale; vec3 P=vec3(uO.xy+q,uO.z+z);
  gl_Position=uVP*vec4(P,1.); float w=gl_Position.w; if(w<.7){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vC=vec3(0.); vA=0.; return; }
  vec3 N=normalize(vec3(R*b.xy,b.z)), Lh=normalize(vec3(uO.xy,uO.z+uD*.32)-P); float rel=r/uD, l=b.w*(.34+.9*max(0.,dot(N,Lh))+.25*max(0.,N.z))*(.8+.5*uBeat)*uOn*smoothstep(.7,4.,w)*smoothstep(.004,.02,rel);
  vC=col(uC,a.w*.4+.13*uLev+.12*uTime,l); float s=uSize*(.6+1.5*sqrt(min(l,1.3)))*clamp(pow(11./w,.6),.42,2.3); gl_PointSize=s*uPx+1.; float m=max(gl_PointSize,2.2); vA=smoothstep(.02,.16,l)*gl_PointSize*gl_PointSize/(m*m); gl_PointSize=m; }`;
// The walls. Dots lie on them in rows, like beadwork, and each works out for itself what part of the pattern it is.
const RIFT_AT = `uniform highp sampler2D uWall; uniform float uRun, uRows; const int SG=${RIFT.seg};
vec4 at(float s, float th){ float v=clamp((s+uRun)/${RING},0.,uRows-1.01), u=fract(th)*float(SG); int i=int(v), j=int(u); float f=fract(v), g=fract(u); int k=(j+1)%SG; j=j%SG; return mix(mix(texelFetch(uWall,ivec2(j,i),0),texelFetch(uWall,ivec2(k,i),0),g),mix(texelFetch(uWall,ivec2(j,i+1),0),texelFetch(uWall,ivec2(k,i+1),0),g),f); }`;
const VS_BEAD = `#version 300 es
precision highp float; precision highp int; uniform mat4 uVP; uniform vec3 uC[5], uFire; uniform vec4 uBand; uniform vec3 uCut; uniform int uKind, uCols; uniform float uS, uPx, uBeat, uTime, uWave, uGrow, uShift, uEnd; out vec3 vC; out float vA;
${RIFT_AT}
${RIFT_COL}
vec2 cm(vec2 a, vec2 b){ return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
vec2 hexa(vec2 p, out vec2 id){ const vec2 H=vec2(1.7320508,1.); vec2 a=mod(p,H)-H*.5, b=mod(p-H*.5,H)-H*.5; vec2 q=dot(a,a)<dot(b,b)?a:b; id=p-q; return q; }
float hh(vec2 p){ return fract(sin(dot(floor(p*7.+.5),vec2(127.1,311.7)))*43758.5453); }
// How a wall is dressed at the place p. x: which colour (0 to 1, round and round), y: how far it stands out, z: its light.
// px: the distance to the next dot. Whatever would be finer than that is left out, so nothing flickers.
vec3 F(int k, vec2 p, float m, float px){
  if(k==0){ // spirals, with spirals in the gaps between them, and in the gaps of those
    float s=1.; vec2 id; vec3 o=vec3(.5,.1,.16); for(int i=0;i<4;i++){ if(s*px>.13) break; vec2 q=hexa(p*s+float(i)*vec2(.31,.17),id); float r=length(q), R=.47; if(r<R){ float w=hh(id)<.5?1.:-1., a=atan(q.y,q.x)*w, l=log(r+.012), arm=sin(a*3.-l*4.6+m*2.), sub=sin(a*3.-l*4.6+m*2.+1.2)*sin(l*13.+a*2.); float up=smoothstep(-.35,.55,arm), b=px*s; o=vec3(fract(.12+.5*up+.16*l+float(i)*.21),up*smoothstep(R,R*.7,r),.12+up*(.62+.55*smoothstep(-.1,.7,sub)*step(b,.05))+.7*exp(-pow((r-R*.95)/max(.035,b),2.))+.9*exp(-r*r*240.)); break; } o=vec3(.62+.13*float(i),0.,.3); s*=2.03; } return o; }
  if(k==1){ // Mandelbrot sets standing in rows, each with another in its heart, and lines of equal escape between them
    float s=1.; vec3 o=vec3(0.); vec2 q=p; q.x+=.5*mod(floor(q.y/1.),2.); q=vec2(fract(q.x)-.5,fract(q.y)-.5); s=1./2.75; vec2 c=vec2(-.62-q.y*2.75,q.x*2.75); float t=0.;
    for(int j=0;j<3;j++){ vec2 z=vec2(0.); float n=0., tr=9.; int N=j==0?34:22; for(int i=0;i<34;i++){ if(i>=N) break; z=cm(z,z)+c; tr=min(tr,dot(z,z)); if(dot(z,z)>40.) break; n+=1.; }
      if(dot(z,z)>40.){ float nu=n-log2(max(1.,log(length(z))/1.844)), b=.5+.5*sin(nu*6.2832*(n<6.?1.:.5)-m*3.); o=vec3(fract(t+.06*nu),clamp(nu*.09,0.,1.),.3+.03*min(nu,14.)+.6*b*b*smoothstep(1.,5.,nu)+(n>9.?.55:0.)); break; }
      o=vec3(fract(t+.55),.95,.07+.55*smoothstep(.12,.0,abs(tr-.12))); c=(c-vec2(-.16,0.))*3.7+vec2(-.16,0.); t+=.37; if(px*2.75*pow(3.7,float(j+1))>.5) break; } return o; }
  if(k==2){ // circles that touch, turned inside out again and again
    vec2 z=p*1.7; float s=1.7, t=0., best=9.; for(int i=0;i<6;i++){ if(s*px>.7) break; z=mod(z+1.,2.)-1.; float r=dot(z,z); if(r<best){ best=r; t=float(i); } float q=(1.13+.09*sin(m))/r; z*=q; s*=q; }
    float d=sqrt(clamp(best,0.,1.)), e=abs(z.y)*.25/s; return vec3(fract(t*.23+.12*log(s)),1.-d,.22+.95*(1.-d)*(1.-d)+.55*smoothstep(.0,.05,e)*(1.-.5*d)+.6*smoothstep(.86,1.,d)); }
  if(k==3){ // Sierpinski's carpet, with a lamp or a pit in every window
    vec2 z=fract(p*.5)*3., id=floor(p*.5); float s=1.5, h=1., t=0., l=.36; for(int i=0;i<4;i++){ if(s*px>.75) break; vec2 q=abs(z-1.5); float b=max(q.x,q.y)-.5, e=abs(b)/s; if(b<0.&&h>.9){ h=0.; t=.33+float(i)*.27; float d=-b*2., k=fract(d*2.5-m*.8+hh(id)); l=.1+.75*step(.55,k)*(1.-.35*d); } l+=.85*exp(-e*e/(px*px)*.8)*step(h,1.); id=id*3.+floor(z); z=fract(z)*3.; s*=3.; } return vec3(fract(t),h,min(l,1.6)); }
  // stars with many legs, sewn like beads: rings of petals round an eye, the legs reaching from star to star, and smaller stars in every space left
  float s=.8; vec2 id; vec3 o=vec3(.75,.12,.3); for(int i=0;i<3;i++){ if(s*px>.09) break; vec2 q=hexa(p*s+float(i)*vec2(.5,.2887),id); float r=length(q), a=atan(q.y,q.x), g=hh(id), n=i==0?12.:i==1?10.:8., R=.34+.06*g, b=px*s;
    float leg=abs(sin(a*n*.5))*r*2./n*1.0, petal=R*(.86+.14*cos(a*n+m)); if(r<petal){ float u=r/petal*4., w=floor(u), f=u-w, bead=.5+.5*cos(a*n*(w<1.?.5:1.)+w*3.14159); o=vec3(fract(g*.3+w*.27+float(i)*.17),1.-r/petal*.6,.3+.85*bead*sin(f*3.14159)+(w<1.?.7:0.)); break; }
    if(i<2&&leg<max(b*1.1,.03)&&r<.62){ o=vec3(fract(.45+g*.3),.55,.95-.6*r); break; } o=vec3(fract(.72+.2*float(i)),.1,.34); s*=2.1; }
  return o; }

void main(){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vC=vec3(0.); vA=0.; int row=gl_VertexID/uCols, col_=gl_VertexID%uCols; float sp=uBand.x, n=floor((uS+uBand.y)/sp)+float(row), s=n*sp; if(s>uEnd) return; float th=(float(col_)+.5*mod(n,2.))/float(uCols);
  vec4 W=at(s,th), W2=at(s,th+.008); float ds=s-uS, big=W.w/float(uCols); float a=abs(th-.5)*2.; // the two halves mirror each other
  vec2 p=vec2(a*uCut.x,s/uCut.y-uTime*.05); float px=max(2./float(uCols)*uCut.x,sp/uCut.y); vec3 f=F(uKind,p,uGrow+s*.012,px);
  vec2 in_=normalize(W2.xy-W.xy+1e-5); in_=vec2(-in_.y,in_.x); vec3 P=vec3(W.xy+in_*f.y*uCut.z*min(1.,W.w*.022)*(.8+.7*uBeat),-s); gl_Position=uVP*vec4(P,1.); float w=gl_Position.w; if(w<.8){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float band=smoothstep(uBand.y-.01,uBand.y+uBand.w,ds)*smoothstep(uBand.z,uBand.z-uBand.w*2.5-1.,ds); vec3 d=uFire-P; float fire=.28/(1.+dot(d,d)*.03), wave=exp(-pow((s-uWave)*.12,2.)), far=smoothstep(30.,130.,ds);
  float l=f.z*(.5+.22*uBeat+fire+.9*wave)*(1.-.35*far)+.12*far; l*=smoothstep(.8,3.5,w)*smoothstep(uEnd,uEnd-14.,s);
  vC=col(uC,f.x+uShift+.22*sin(s*.021+a*2.4)+.1*sin(s*.09-a*5.),l); float z=min(big,sp*1.7)*uPx/w*(.55+.5*min(1.2,l)); gl_PointSize=clamp(z,1.5*uBand.x/uBand.x,uPx*.03)+1.; float m=max(gl_PointSize,2.2); vA=band*smoothstep(.02,.14,l)*gl_PointSize*gl_PointSize/(m*m); gl_PointSize=m; }`;
const VS_RIFT_SOLID = `#version 300 es
precision highp float; precision highp int; uniform mat4 uVP; uniform int uFrom; 
${RIFT_AT}
void main(){ int q=gl_VertexID/6, c=gl_VertexID%6, S=48, i=q/S+uFrom, j=q%S; int a=(c==1||c==3||c==5)?1:0, b=(c==2||c==3||c==4)?1:0; if(c==3){a=1;b=1;} if(c==4){a=0;b=1;} if(c==5){a=1;b=0;} vec4 W=at(float(i+b)*${RING}-uRun,float(j+a)/float(S)); vec4 V=at(float(i+b)*${RING}-uRun,float(j+a)/float(S)+.01); vec2 o=normalize(V.xy-W.xy+1e-5); gl_Position=uVP*vec4(W.xy+vec2(o.y,-o.x)*1.3,-(float(i+b)*${RING}-uRun),1.); }`;

class Rift {
  constructor(R) { this.R = R; this.p = R.prog(VS_RIFT, FS_RIFT); this.bead = R.prog(VS_BEAD, FS_RIFT); this.solid = R.prog(VS_RIFT_SOLID, FS_DEPTH); this.ring = []; this.job = null; this.tex = R.gl.createTexture(); this.none = R.gl.createVertexArray(); }
  // Work on a design for at most `ms` milliseconds. True when it is ready.
  ready(d, ms = 1e9) {
    if (this.ring[d]) return true; const t0 = performance.now(); if (this.job?.d !== d) { const a = []; this.job = { d, a, g: RIFT.make[d]((...v) => { for (const q of v) a.push(q); }) }; }
    for (;;) { const q = this.job.g.next(); if (q.done) { this.keep(d, this.job.a, q.value); this.job = null; return true; } if (performance.now() - t0 > ms) return false; }
  }
  keep(d, a, o) { // stir the dots, so that any first part of them is an even sample of the whole
    const n = a.length / 8, m = Math.min(n, 26000), r = rngFrom(3), at = Uint32Array.from({ length: n }, (_, i) => i), f = new Float32Array(m * 8); for (let i = 0; i < m; i++) { const j = i + Math.floor(r() * (n - i)), t = at[i]; at[i] = at[j]; at[j] = t; for (let k = 0; k < 8; k++) f[i * 8 + k] = a[at[i] * 8 + k]; }
    this.ring[d] = { ...this.R.vao(f, [4, 4]), P: o.P, turn: o.turn };
  }
  set(L) { // the walls of a new passage
    const gl = this.R.gl, H = L.rings, G = RIFT.seg, g = new Float32Array(H * G * 4); const N = 128, X = new Float32Array(N + 1), Y = new Float32Array(N + 1), A = new Float32Array(N + 1); for (let i = 0; i < H; i++) { const s = i * RING - L.back, [x, y] = L.mid(s), o = RIFT.frame(L.rift, s); // points at even steps along the wall, starting from the top of the cut
      for (let j = 0; j <= N; j++) { const t = o.lean + (j / N + .25) * 2 * Math.PI, r = RIFT.far(o, t); X[j] = Math.cos(t) * r; Y[j] = Math.sin(t) * r; A[j] = j ? A[j - 1] + Math.hypot(X[j] - X[j - 1], Y[j] - Y[j - 1]) : 0; }
      for (let j = 0, q = 0; j < G; j++) { const want = j / G * A[N]; while (A[q + 1] < want) q++; const u = (want - A[q]) / (A[q + 1] - A[q] || 1), e = (i * G + j) * 4; g[e] = x + X[q] + (X[q + 1] - X[q]) * u; g[e + 1] = y + Y[q] + (Y[q + 1] - Y[q]) * u; g[e + 2] = -s; g[e + 3] = A[N]; } }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, G, H, 0, gl.RGBA, gl.FLOAT, g); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); this.L = L;
  }
  walls_(q, S) { const gl = this.R.gl, u = q.u; gl.useProgram(q.p); gl.uniformMatrix4fv(u.uVP, false, S.vp); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uWall, 0); gl.uniform1f(u.uRun, this.L.back); gl.uniform1f(u.uRows, this.L.rings); gl.bindVertexArray(this.none); return u; }
  hide(S) { const gl = this.R.gl, u = this.walls_(this.solid, S), from = Math.max(0, Math.floor((S.camS + this.L.back) / RING)), n = Math.min(this.L.rings - 2 - from, 112); if (n < 1) return; gl.uniform1i(u.uFrom, from); gl.drawArrays(gl.TRIANGLES, 0, n * 48 * 6); }
  walls(S) {
    const gl = this.R.gl, k = this.L.rift, C = RIFT.cut[k.d], o = S.rift, u = this.walls_(this.bead, S), q = Math.sqrt(o.q); gl.uniform3fv(u.uC, o.pal); gl.uniform3fv(u.uFire, S.l1); gl.uniform3f(u.uCut, C.across, C.along, C.lift); gl.uniform1i(u.uKind, k.d); gl.uniform1f(u.uS, S.camS); gl.uniform1f(u.uPx, S.px * o.focal); gl.uniform1f(u.uBeat, o.beat); gl.uniform1f(u.uTime, S.t); gl.uniform1f(u.uWave, o.wave); gl.uniform1f(u.uGrow, o.grow); gl.uniform1f(u.uShift, o.shift); gl.uniform1f(u.uEnd, this.L.len + 6);
    let count = 0; for (const [from, to, cols, sp, soft] of [[0, 17, 280, .18, .4], [13, 44, 240, .36, 4], [36, 132, 180, .9, 8]]) { const c = Math.round(cols * q), s = sp / q, n = Math.ceil((to - from) / s) * c; gl.uniform1i(u.uCols, c); gl.uniform4f(u.uBand, s, from, to, soft); gl.drawArrays(gl.POINTS, 0, n); count += n; } return count;
  }
  // The way in. o: d (design), pal, O (centre), D (from the eye to the centre), z (how far in, as a logarithm), on, beat, q (share of dots)
  draw(S, o) {
    const gl = this.R.gl, g = this.ring[o.d]; if (!g) return 0; const { p, u } = this.p, L = Math.log(g.P), look = RIFT.look[o.d]; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, S.vp); gl.uniform3fv(u.uO, o.O);
    gl.uniform1f(u.uSlope, look.slope); gl.uniform1f(u.uD, o.D); gl.uniform1f(u.uPx, S.px); gl.uniform1f(u.uSize, look.size); gl.uniform1f(u.uOn, o.on); gl.uniform1f(u.uBeat, o.beat); gl.uniform1f(u.uTime, S.t); gl.uniform3fv(u.uC, o.pal); gl.bindVertexArray(g.v);
    let count = 0; const top = Math.floor((Math.log(o.D * .95) - o.z) / L); for (let k = top; k > top - 6; k--) { const s = Math.exp(o.z + k * L), big = s * Math.sqrt(g.P) / o.D; if (big < .006) break; const n = Math.floor(g.n * o.q * Math.min(1, Math.max(.05, Math.pow(big * 3.2, 1.15)))), a = k * g.turn + (o.z + S.t) * look.turn; gl.uniform1f(u.uScale, s); gl.uniform1f(u.uLev, k); gl.uniform2f(u.uTurn, Math.cos(a), Math.sin(a)); gl.drawArrays(gl.POINTS, 0, n); count += n; }
    return count;
  }
}
