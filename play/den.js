// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// Home comforts: a cave somebody has furnished, and the Lodger who runs through it. First the rules (furniture with weight,
// doors, grenades, the man himself), then how it all looks. sim.js calls in here for any level marked den.
// Every piece is a few boxes: [x, y, z, half width, half height, half depth], y measured from the floor, +z towards the player.
const legs = (x, z, h, t = .06) => [[-x, h / 2, -z, t, h / 2, t], [x, h / 2, -z, t, h / 2, t], [-x, h / 2, z, t, h / 2, t], [x, h / 2, z, t, h / 2, t]];
// Rough stone, standing or hanging: a turned shape with its surface broken up.
const crag = (m, y0, y1, w) => { let n = 0; const o = shape(); lathe(o, [0, y0, 0], [0, y1, 0], 13, 11, k => [k, w(k)], plain); for (const v of o.v) { n++; const j = 1 + .2 * Math.sin(v[1] * 3.1 + v[0] * 4) + .16 * Math.sin(v[2] * 5 + v[1] * 1.7 + 1) + .1 * Math.sin(n * 2.4); v[0] = v[0] * j + .12 * Math.sin(v[1] * 1.3); v[2] = v[2] * j + .12 * Math.cos(v[1] * 1.1); } const a = m.v.length; m.v.push(...o.v); for (const t of o.t) m.t.push(t.map(i => i + a)); };
const HOME = { // light: a rocket knocks it flying. Everything else stops a rocket.
  chair: { light: 1, n: 1100, b: [[0, .8, 0, .4, .06, .4], [0, 1.45, -.36, .4, .22, .05], [-.35, 1.2, -.36, .05, .4, .05], [.35, 1.2, -.36, .05, .4, .05], ...legs(.34, .34, .78, .05)] },
  stool: { light: 1, n: 700, b: [[0, 1, 0, .36, .07, .36], ...legs(.26, .26, .95, .05)] },
  lamp: { light: 1, lit: 2.75, n: 800, b: [[0, .06, 0, .36, .06, .36], [0, 1.25, 0, .045, 1.15, .045], [0, 2.75, 0, .42, .36, .42]] },
  tv: { light: 1, n: 1200, b: [[0, .45, 0, .8, .45, .36], [0, 1.45, 0, .72, .52, .3], [.3, 2.2, 0, .02, .3, .02], [-.3, 2.2, 0, .02, .3, .02]] },
  plant: { light: 1, n: 900, b: [[0, .35, 0, .3, .35, .3], [0, 1.2, 0, .06, .5, .06], [-.3, 1.65, 0, .34, .05, .12], [.3, 1.85, .1, .34, .05, .12], [0, 2.05, -.2, .12, .05, .36], [.05, 1.5, .3, .12, .05, .34]] },
  sheet: { light: 1, hang: 1, n: 1000, b: [[0, 0, 0, .85, .95, .03]] },
  case: { light: 1, n: 700, b: [[0, .42, 0, .62, .42, .26], [0, .9, 0, .16, .05, .05]] },
  sofa: { n: 2400, b: [[0, .45, .05, 1.55, .32, .62], [0, 1.05, -.52, 1.55, .6, .18], [-1.6, .75, .05, .2, .5, .64], [1.6, .75, .05, .2, .5, .64]] },
  armchair: { n: 1700, b: [[0, .45, .05, .62, .32, .6], [0, 1.1, -.5, .62, .68, .18], [-.72, .72, .05, .18, .46, .62], [.72, .72, .05, .18, .46, .62]] },
  coffee: { n: 1000, low: 1, b: [[0, .72, 0, 1.05, .07, .6], ...legs(.92, .48, .66)] },
  table: { n: 1900, low: 1, b: [[0, 1.3, 0, 1.05, .08, 2.1], ...legs(.9, 1.9, 1.24, .09)] },
  wardrobe: { n: 2500, b: [[0, 1.8, 0, 1.15, 1.7, .55], [0, 3.55, 0, 1.25, .08, .64], [0, .06, 0, 1.2, .06, .6], [-.1, 1.8, .6, .03, .2, .05], [.1, 1.8, .6, .03, .2, .05]] },
  bookcase: { n: 2600, b: [[-1.05, 1.75, 0, .07, 1.75, .4], [1.05, 1.75, 0, .07, 1.75, .4], [0, 1.75, -.38, 1.05, 1.75, .04], ...[.07, .9, 1.75, 2.6, 3.45].map(y => [0, y, 0, 1.05, .06, .4]), [-.4, 1.25, 0, .5, .28, .28], [.35, 2.08, 0, .55, .26, .28], [-.3, 2.92, 0, .6, .25, .28], [.4, .42, 0, .45, .28, .28]] },
  fridge: { n: 1700, b: [[0, .78, 0, .7, .74, .62], [0, 2.3, 0, .7, .74, .62], [.55, 1.2, .68, .04, .26, .05], [.55, 1.95, .68, .04, .26, .05]] },
  cooker: { n: 1300, b: [[0, .75, 0, .68, .75, .62], [0, 1.7, -.55, .68, .22, .06], [-.3, 1.53, .1, .22, .03, .22], [.3, 1.53, .1, .22, .03, .22]] },
  clock: { n: 1500, b: [[0, .4, 0, .5, .4, .36], [0, 1.7, 0, .36, .95, .28], [0, 3.05, 0, .5, .45, .36]] },
  bed: { n: 2600, b: [[0, .5, 0, 1.4, .22, 2], [0, .85, .05, 1.34, .16, 1.92], [0, 1.3, -2.02, 1.45, .9, .09], [0, .75, 2.02, 1.45, .5, .08], [-.62, 1.1, -1.5, .5, .12, .32], [.62, 1.1, -1.5, .5, .12, .32]] },
  bath: { n: 2000, b: [[-.72, .72, 0, .1, .5, 1.5], [.72, .72, 0, .1, .5, 1.5], [0, .72, -1.45, .72, .5, .1], [0, .72, 1.45, .72, .5, .1], [0, .3, 0, .66, .08, 1.4], [0, 1.5, -1.45, .05, .3, .05]] },
  toilet: { n: 1000, b: [[0, .4, .15, .32, .4, .42], [0, .86, .2, .42, .07, .5], [0, 1.25, -.42, .46, .42, .18]] },
  piano: { n: 2600, b: [[0, 1.35, -.2, 1.4, .24, 1.5], [0, 1.25, 1.55, 1.3, .1, .3], [-.62, 2.35, -.2, .06, .95, 1.4], ...legs(1.1, 1.2, 1.1, .12)] },
  chandelier: { hang: 1, lit: -.5, n: 1500, b: [[0, .75, 0, .04, .8, .04], [0, -.1, 0, .95, .06, .06], [0, -.1, 0, .06, .06, .95], ...[0, 1, 2, 3].map(i => [Math.cos(i * 1.571) * .95, .15, Math.sin(i * 1.571) * .95, .1, .24, .1]), [0, -.45, 0, .3, .3, .3]] },
  crate: { light: 1, n: 1000, b: [[0, .47, 0, .75, .44, .48], [0, .95, 0, .79, .05, .52], [-.45, .5, 0, .06, .47, .5], [.45, .5, 0, .06, .47, .5]] },
  barrel: { light: 1, n: 1100, b: [[0, .85, 0, .52, .85, .52]], form: m => { lathe(m, [0, 0, 0], [0, 1.7, 0], 10, 14, k => [k, k === 0 || k === 1 ? .1 : .56 + (Math.abs(k - .33) < .06 || Math.abs(k - .66) < .06 ? .05 : 0)], plain); } },
  tyre: { light: 1, n: 800, b: [[0, .27, 0, .66, .27, .66]], form: m => { lathe(m, [0, 0, 0], [0, .54, 0], 6, 16, k => [k, k < .05 || k > .95 ? .42 : .62 + .1 * Math.sin(k * 3.14)], plain); } },
  bulb: { light: 1, hang: 1, lit: -.8, n: 260, b: [[0, .2, 0, .025, .8, .025], [0, -.7, 0, .2, .14, .2]] },
  // rock never moves
  tooth: { rock: 1, n: 1900, b: [[0, .55, 0, .72, .6, .72], [0, 1.6, 0, .45, .55, .45], [0, 2.7, 0, .2, .6, .2]], form: m => crag(m, 0, 3.6, k => 1.12 * Math.pow(1 - k, .75) + .05) },
  fang: { rock: 1, hang: 1, n: 1500, b: [[0, 1, 0, .55, .6, .55], [0, .1, 0, .32, .5, .32], [0, -.9, 0, .13, .6, .13]], form: m => crag(m, -1.6, 1.9, k => .05 + .95 * Math.pow(k, 1.1)) },
  pillar: { rock: 1, n: 3400, b: [[0, .6, 0, .85, .7, .85], [0, 3.2, 0, .5, 2, .5], [0, 6.4, 0, .9, 1.4, .9]], form: m => crag(m, -.1, 7.8, k => .62 + 1.9 * Math.pow(Math.abs(k - .45), 2.2)) },
  boulder: { rock: 1, n: 1800, b: [[0, .7, 0, .95, .75, .9]], form: m => crag(m, -.4, 1.75, k => .1 + 1.25 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, k * 1.25 - .25), 2)))) },
  // An old van, parked right across the way with its nose to the left: you come in at the passenger's window and leave by the driver's.
  van: { fix: 1, n: 13000, form: m => { HOME.van.b.forEach((b, i, all) => { if (i < all.length - 4) box(m, ...b); }); for (const x of [-3.1, 5.3]) for (const z of [-1.6, 1.6]) for (const [r, w] of [[.8, .16], [.42, .2], [.12, .24]]) lathe(m, [x, .8, z - w], [x, .8, z + w], 4, 18, k => [k, k === 0 || k === 1 ? r * .72 : r], plain); for (const y of [1.6, 3.2]) box(m, 4.35, y, 1.72, 2.8, .05, .03); for (const x of [2.7, 4.4, 6]) box(m, x, 2.3, 1.72, .035, 1.6, .03); box(m, -3.05, 1.25, 1.72, 1.4, .05, .03); }, b: [...[-1.62, 1.62].flatMap(z => [[0, .95, z, 1.6, .52, .07], [4.35, 2.2, z, 2.85, 1.78, .07], [-1.52, 2.6, z, .1, 1.2, .08], [1.5, 2.6, z, .1, 1.2, .08], [-3.05, 1.2, z, 1.5, .55, .07], [.25, 1.75, z * 1.05, .22, .05, .05]]), [2.8, 3.95, 0, 4.4, .13, 1.66], [7.2, 2.2, 0, .07, 1.78, 1.6], [1.62, 1.6, 0, .07, 1.2, 1.55], [-3.05, 1.76, 0, 1.5, .08, 1.62], [-4.55, 1.15, 0, .1, .55, 1.62], [-4.68, .72, 0, .1, .16, 1.7], [-4.68, 1.3, -1.1, .06, .2, .24], [-4.68, 1.3, 1.1, .06, .2, .24], [.55, .95, -.78, .62, .32, .55], [.55, .95, .78, .62, .32, .55], [1.35, 1.7, -.78, .14, .62, .5], [1.35, 1.7, .78, .14, .62, .5], [-1.15, 1.3, 0, .3, .2, 1.5], [-.62, 1.5, -.8, .05, .36, .36], [3.6, 4.2, -.7, 2.4, .06, .06], [3.6, 4.2, .7, 2.4, .06, .06], ...[-3.1, 5.3].flatMap(x => [-1.5, 1.5].map(z => [x, .62, z, .55, .55, .2]))] },
  leaf: { n: 2400, b: [[-1.33, 1.95, 0, .17, 1.8, .08], [1.33, 1.95, 0, .17, 1.8, .08], [0, .85, 0, 1.17, .72, .08], [0, 3.72, 0, 1.17, .1, .08], [1.2, 1.5, .14, .06, .06, .1]] },
};
const DOOR = { w: 1.5, top: 1.2, win: [1.16, 1.02, 0] }; // half width; top above the middle; the window: half width, half height, middle
for (const h of Object.values(HOME)) { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const b of h.b) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b[a] - b[a + 3]); hi[a] = Math.max(hi[a], b[a] + b[a + 3]); } h.mid = lo.map((v, a) => (v + hi[a]) / 2); h.e = lo.map((v, a) => (hi[a] - v) / 2); h.R = Math.hypot(...h.e); h.c = h.b.map(b => [b[0] - h.mid[0], b[1] - h.mid[1], b[2] - h.mid[2], b[3], b[4], b[5]]); }

const spinM = (m, x, y, z, a) => { const s = Math.sin(a), k = Math.cos(a), u = 1 - k, r = [k + x * x * u, x * y * u - z * s, x * z * u + y * s, y * x * u + z * s, k + y * y * u, y * z * u - x * s, z * x * u - y * s, z * y * u + x * s, k + z * z * u], o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j]; return o; };
const drop_ = (m, e) => Math.abs(m[3]) * e[0] + Math.abs(m[4]) * e[1] + Math.abs(m[5]) * e[2]; // how far a turned box reaches down
const floorAt = (L, s) => L.mid(s)[1] - FLOOR;

function piece(L, k, s, x, yaw = 0, up = 0) { // stand a piece of furniture at s, x to the side of the middle
  const h = HOME[k], [mx, my] = L.mid(s), m = spinM([1, 0, 0, 0, 1, 0, 0, 0, 1], 0, 1, 0, yaw), o = { k, h, s, m, yaw, c: [mx + x, 0, -s], x, lie: x, v: [0, 0, 0], w: [0, 0, 0], free: false, still: 0, air: 0 };
  o.c[1] = h.hang ? my + up : my - FLOOR + up + h.mid[1]; L.home.push(o); return o;
}
// ---- the rooms, in order: raw cave, with scraps of somebody's living room in it. What each one is, and where.
const PLAN = [['rocks', 58], ['scrap', 86], ['camp', 116], ['teeth', 146], ['swing', 172], ['scrap', 200], ['camp', 230], ['rocks', 258], ['garage', 296], ['teeth', 334], ['scrap', 360], ['camp', 390], ['door', 428], ['rocks', 462], ['swing', 488], ['scrap', 514], ['teeth', 542], ['camp', 574], ['rocks', 604], ['door', 642], ['scrap', 676], ['swing', 704], ['camp', 734], ['teeth', 766], ['rocks', 794], ['scrap', 820], ['door', 858], ['camp', 894], ['teeth', 926], ['swing', 952], ['rocks', 980], ['scrap', 1006], ['camp', 1036], ['door', 1074], ['teeth', 1108], ['rocks', 1136], ['scrap', 1162]];
// The cave breathes: it opens into caverns and closes to a squeeze. [half width, height above the middle, half length, how long it takes to change]
const ROOM = { camp: [6.3, 5, 9, 9], swing: [2.75, 2.5, 4, 8], door: [1.75, 1.5, .7, 9], garage: [6, 2.5, 7, 6], teeth: [5, 4, 12, 6] };
const roomAt = (s, i, base) => { let v = base; for (const [k, at] of PLAN) { const R = ROOM[k]; if (!R) continue; const d = Math.abs(s - at) - R[2]; if (d < R[3]) v += (R[i] - base) * smooth(R[3], 0, Math.max(0, d)); } return v; };
const wideAt = (L, s) => roomAt(s, 0, L.r), tallAt = (L, s) => roomAt(s, 1, L.r * .8);
const VAN = { half: 1.75, win: [1.42, 1.12] }; // how thick it is, and its two windows, one behind the other: half width, half height
let scrapN = 0;
function furnish(L, kind, s) {
  const r = L.rnd, d = L.side = -(L.side || -1), q = (a, b) => a + (b - a) * r(), add = (k, ds, x, yaw = q(0, 6.28), up) => piece(L, k, s + ds, x, yaw, up), lane = (ds, x) => L.lane.push([s + ds, x]), trip = (o, how = 'trip') => { L.trips.push({ s: o.s, x: o.x, o, how }); return o; }, top = tallAt(L, s), man = (ds, x, kind) => L.foes.push({ s: s + ds, x, kind, st: 'idle', t: q(.05, .3), fire: 0, n: 0, wait: 0, id: 20 + L.foes.length }), fang = (ds, x) => add('fang', ds, x, undefined, tallAt(L, s + ds) - 1.35), bulb = (ds, x) => add('bulb', ds, x, 0, tallAt(L, s + ds) - .95);
  if (kind === 'rocks') { add('tooth', -5, -d * 2.5); add('pillar', 1, d * 2.3); add('boulder', 5, -d * 3); fang(-1, -d * 2.4); fang(6, d * .8); lane(-5, d * .8); lane(1, -d * .8); }
  else if (kind === 'teeth') { for (let i = 0; i < 3; i++) { const e = i % 2 ? -d : d, ds = (i - 1) * 11; add('pillar', ds, e * (i === 1 ? 1.5 : q(2, 2.5))); add(i === 1 ? 'boulder' : 'tooth', ds + 1.4, e * 3.4); fang(ds + 3, -e * 2.9); lane(ds, -e * 2); } }
  else if (kind === 'camp') { add('boulder', -8, -d * 4.6); trip(add('crate', -1, d * .6, q(-.4, .4))); add('crate', 3, -d * 3.6); add('crate', 3.2, -d * 3.5, .4, .95); add('barrel', 5, d * 4.6, 0); add('pillar', 9, -d * 2.6); bulb(0, 0); man(-1, -d * 4, 'gun'); man(6, d * 3.4, 'gun'); if (L.foes.length > 5) man(1, d * 4.9, 'gun'); lane(-6, d * .8); lane(8, d * .9); }
  else if (kind === 'swing') { add('tooth', -9, d * 3); man(8.5, -d * 2.1, 'swing'); bulb(9, 0); lane(-6, 0); lane(9, d * .8); }
  else if (kind === 'scrap') { const n = scrapN++ % 8; // one odd thing somebody carried down here, and something to fall over
    if (n === 0) { add('sofa', 0, -d * 2.3, d * .3); trip(add('chair', 3, d * .9)); } else if (n === 3) { add('armchair', 0, -d * 2.6, d * .9); add('tv', 4, d * 3, -d * .5); trip(add('stool', 1, d * .8)); } else if (n === 2) { add('table', 0, -d * 1.9, .1); trip(add('chair', -1, d * .9)); add('chair', 3, -d * .6); } else if (n === 1) { add('bath', 0, -d * 1.9, 0); trip(add('case', 2, d * .9)); }
    else if (n === 4) { add('fridge', 0, -d * 1.9, d * .4).pull = d; L.trips.push({ s, x: d, o: L.home.at(-1), how: 'pull' }); } else if (n === 5) { add('piano', 0, -d * 1.9, d * .2); trip(add('stool', 2.6, d * 1.1)); } else if (n === 6) { add('bed', 0, -d * 2, d * .15); trip(add('case', 1.5, d * 1)); } else { trip(add('coffee', 0, d * 1, 0), 'vault'); add('sofa', 1, -d * 2.4, d * .2); }
    add('tooth', -8, d * 3.3); if (n % 2) add('lamp', -2.5, -d * 3.4); else bulb(1, d * .6); lane(-3, d * 1); lane(4, d * 1); }
  else if (kind === 'garage') { const v = { s, van: piece(L, 'van', s, 0) }; L.vans.push(v); L.trips.push({ s: s - 1.6, x: 0, o: v.van, how: 'van', v }); add('bookcase', 3.2, -3.9, 0); add('bookcase', -7.5, 5.1, -1.4); add('tyre', -5, -3.4, 0); add('tyre', -5.1, -3.3, .5, .55); add('tyre', -4.9, -3.5, 1, 1.1); add('barrel', -4, 4.6, 0); add('barrel', -5.4, 4.9, 0); add('crate', 6, 3.6); bulb(-5, 1.5); bulb(5, -1); lane(-8, 0); lane(8, 0); }
  else { const o = { s, slam: true, a: 1.75, to: 1.75, open: true, glass: true }; L.doors.push(o); o.leaf = piece(L, 'leaf', s, 0); o.leaf.door = o; hang_(L, o); bulb(-6, 0); lane(-6, 0); lane(5, 0); }
}
// A door on its hinge: angle 0 is shut, 1.75 is folded back past the wall on his side.
function hang_(L, o) { const f = o.leaf, [mx, my] = L.mid(o.s), c = Math.cos(o.a), q = Math.sin(o.a); f.m = spinM([1, 0, 0, 0, 1, 0, 0, 0, 1], 0, 1, 0, o.a); f.c = [mx - DOOR.w + c * DOOR.w, my - FLOOR + f.h.mid[1], -o.s - q * DOOR.w]; }

const nearHome = (L, s, d) => { const H = L.home, o = []; for (const h of H) if (Math.abs(-h.c[2] - s) < d) o.push(h); return o; };
function touching(o, x, y, z, m) { const dx = x - o.c[0], dy = y - o.c[1], dz = z - o.c[2], M = o.m; if (dx * dx + dy * dy + dz * dz > (o.h.R + m) ** 2) return false; const a = M[0] * dx + M[3] * dy + M[6] * dz, b = M[1] * dx + M[4] * dy + M[7] * dz, c = M[2] * dx + M[5] * dy + M[8] * dz; for (const q of o.h.c) { const u = Math.max(0, Math.abs(a - q[0]) - q[3]), v = Math.max(0, Math.abs(b - q[1]) - q[4]), w = Math.max(0, Math.abs(c - q[2]) - q[5]); if (u * u + v * v + w * w < m * m) return true; } return false; }
// What would stop a rocket here. Light things never do, and neither does anything still flying through the air.
function homeHit(L, x, y, s, m) {
  for (const v of L.vans) if (!v.blown && Math.abs(v.s - s) < VAN.half) { const c = L.mid(v.s); if (Math.abs(x - c[0]) + m > VAN.win[0] + .1 || Math.abs(y - c[1]) + m > VAN.win[1] + .1) return 'van'; }
  for (const o of L.doors) if (Math.abs(o.s - s) < .4) { const c = L.mid(o.s), dx = Math.abs(x - c[0]), dy = y - c[1]; if (dx + m > DOOR.w + .12 || dy + m > DOOR.top + .1) return 'doorway'; if (o.leaf && !o.gone && o.a < .7 && Math.abs(o.s - s) < .2 && (dx + m > DOOR.win[0] + .1 || Math.abs(dy - DOOR.win[2]) + m > DOOR.win[1] + .1)) return 'slam'; }
  for (const o of L.home) { if (o.h.light || o.h.fix || o.air > 0 || o.door || Math.abs(-o.c[2] - s) > 3.4) continue; if (touching(o, x, y, -s, m * .9)) return o.k; }
  return null;
}
// Let go of a piece: from now on it has weight.
function loosen(L, o, v, spin = 5) { if (o.h.rock) return; const q = Math.random; if (!o.free) { o.free = true; L.loose.push(o); } o.still = 0; o.sleep = false; o.falling = null; for (let a = 0; a < 3; a++) { o.v[a] += v[a]; o.w[a] += (q() - .5) * spin; } o.air = Math.max(o.air, .9); }
function freeStep(L, o, dt) {
  if (o.sleep) return; const e = o.h.e, c = o.c, v = o.v, w = o.w, k = 1 / (.42 * o.h.R * o.h.R); o.air = Math.max(0, o.air - dt); v[1] -= 17 * dt; for (let a = 0; a < 3; a++) c[a] += v[a] * dt; const sp = Math.hypot(...w); if (sp > 14) for (let a = 0; a < 3; a++) w[a] *= 14 / sp; if (sp > .01) o.m = spinM(o.m, w[0] / sp, w[1] / sp, w[2] / sp, Math.min(sp, 14) * dt);
  const s = -c[2], [mx, my] = L.mid(s), g = my - FLOOR, W = wideAt(L, s) * .97, m = o.m; let hits = 0, deep = 0, thud = 0;
  if (c[1] - o.h.R < g + .02) for (let i = 0; i < 8; i++) { // the corners that touch the floor each push back
    const a = i & 1 ? e[0] : -e[0], b = i & 2 ? e[1] : -e[1], d = i & 4 ? e[2] : -e[2], rx = m[0] * a + m[1] * b + m[2] * d, ry = m[3] * a + m[4] * b + m[5] * d, rz = m[6] * a + m[7] * b + m[8] * d, y = c[1] + ry - g; if (y > 0) continue; hits++; deep = Math.min(deep, y);
    const px = v[0] + w[1] * rz - w[2] * ry, py = v[1] + w[2] * rx - w[0] * rz, pz = v[2] + w[0] * ry - w[1] * rx; if (py > 0) continue; thud = Math.max(thud, -py); const jn = -(1 + (py < -3 ? .28 : 0)) * py / (1 + k * (rx * rx + rz * rz)) * .6, f = Math.min(.55 * jn, .5 * Math.hypot(px, pz)) / (Math.hypot(px, pz) || 1), jx = -px * f, jz = -pz * f;
    v[0] += jx; v[1] += jn; v[2] += jz; w[0] += k * (ry * jz - rz * jn); w[1] += k * (rz * jx - rx * jz); w[2] += k * (rx * jn - ry * jx);
  }
  if (deep < 0) c[1] -= deep * .8; const wide = Math.min(1.2, o.h.R * .55), dx = c[0] - mx; if (Math.abs(dx) > W - wide) { c[0] = mx + Math.sign(dx) * (W - wide); if (v[0] * dx > 0) { thud = Math.max(thud, Math.abs(v[0])); v[0] *= -.4; w[1] += v[2] * .15; } } if (c[1] > my + tallAt(L, s) * .92 - wide * .5 && v[1] > 0) v[1] *= -.3;
  if (hits) { const fr = Math.exp(-dt * 2.2); for (let a = 0; a < 3; a++) w[a] *= fr; v[0] *= fr; v[2] *= fr; } if (thud > 4 && o.k === 'piano') L.ev.push(['chord', .8]); o.loud = Math.max(0, (o.loud || 0) - dt); if (thud > 5 && !o.loud) o.loud = .16, L.ev.push(['clatter', Math.min(1, thud / 14), c.slice()]);
  o.still = Math.hypot(...v) + Math.hypot(...w) * .5 < .55 && hits ? o.still + dt : 0; if (o.still > .3) { o.sleep = true; o.v = [0, 0, 0]; o.w = [0, 0, 0]; } o.s = -c[2];
}
// Everything that moves by itself, once per picture.
function homeStep(L, f, dt) {
  if (!(dt > 0)) return; L.loose ||= []; const n = Math.max(1, Math.ceil(dt / (1 / 70))), h = dt / n;
  for (const o of L.loose) if (!o.sleep && Math.abs(o.s - f.s) < 90) for (let i = 0; i < n; i++) freeStep(L, o, h); if (L.loose.length > 60) L.loose = L.loose.filter(o => !o.sleep || o.s > f.s - 8);
  for (const o of L.doors) if (o.leaf && !o.gone && o.a !== o.to) { o.a = o.to < o.a ? Math.max(o.to, o.a - dt * 15) : Math.min(o.to, o.a + dt * 6); if (o.a === 0) L.ev.push(['slam', 1, [L.mid(o.s)[0], L.mid(o.s)[1], -o.s]]); hang_(L, o); }
  for (const o of L.home) if (o.falling) { const t = o.falling; t.v += (2.2 + 9 * Math.sin(t.a)) * dt; t.a = Math.min(1.571, t.a + t.v * dt); const e = o.h.e; o.m = spinM(spinM([1, 0, 0, 0, 1, 0, 0, 0, 1], 0, 1, 0, o.yaw), 0, 0, 1, -t.d * t.a); o.c[0] = t.x + t.d * (Math.sin(t.a) * e[1] - (1 - Math.cos(t.a)) * e[0]); o.c[1] = floorAt(L, o.s) + drop_(o.m, e); if (t.a >= 1.571) { o.falling = null; L.ev.push(['crash', 1, o.c.slice()]); } }
  for (const v of L.vans) if (v.fuse > 0 && (v.fuse -= dt) <= 0) { // it does not survive the visit
    const o = v.van, p = [o.c[0], o.c[1], o.c[2]], q = Math.random; v.blown = true; bang(L, f, p, .98); loosen(L, o, [(q() - .5) * 5, 10, -9], 5); for (let i = 0; i < 4; i++) { const t = piece(L, 'tyre', v.s + 2, (q() - .5) * 5, 0, 1.5); loosen(L, t, [(q() - .5) * 9, 4 + q() * 7, -38 - q() * 16], 20); } }
  for (const g of L.bombs) { if (g.out) continue; g.t += dt; g.v[1] -= 16 * dt; for (let a = 0; a < 3; a++) g.p[a] += g.v[a] * dt; const y = floorAt(L, -g.p[2]) + .16, c = L.mid(-g.p[2])[0]; if (g.p[1] < y) { g.p[1] = y; if (g.v[1] < -1.5) L.ev.push(['clink', .5, g.p]); g.v[1] *= -.38; g.v[0] *= .7; g.v[2] *= .7; } const wide = wideAt(L, -g.p[2]) * .9; if (Math.abs(g.p[0] - c) > wide) { g.p[0] = c + Math.sign(g.p[0] - c) * wide; g.v[0] *= -.4; }
    const u = g.t / g.fuse; if ((g.beat = (g.beat || 0) + dt * (3 + 16 * u * u)) > 1) { g.beat -= 1; g.on = 1; L.ev.push(['tick', .4 + .6 * u, g.p]); } g.on = Math.max(0, (g.on || 0) - dt * 7); if (g.t > g.fuse) { g.out = true; g.o = 0; bang(L, f, g.p, 1); } }
}
// A blast: it kills a rocket close by, shoves one further off, and sends the furniture flying.
function bang(L, f, p, k, dir = 0) {
  L.ev.push(['bang', k, p.slice()]); let n = 0; for (const o of nearHome(L, -p[2], 9)) { const d = [o.c[0] - p[0], o.c[1] - p[1] + 1.1, o.c[2] - p[2]], l = Math.hypot(...d) || 1; if (o.h.rock || (o.h.fix && !o.free) || l > 8.5 || (o.door && l > 5) || n++ > 16) continue; if (o.door) o.door.gone = true; const heavy = o.h.light ? 1.35 : 1.1 / Math.max(.8, Math.sqrt(o.h.R)), j = 19 * k * heavy * (1 - l / 11); loosen(L, o, [d[0] / l * j, Math.max(3, d[1] / l * j * .8 + 4 * heavy), d[2] / l * j - dir * 9 * heavy], 13); if (o.k === 'piano') L.ev.push(['chord', 1]); }
  for (const g of L.foes) { const d = [L.mid(g.s)[0] + g.x - p[0], -g.s - p[2]], l = Math.hypot(...d); if (g.st !== 'down' && l < 6.5) fell_(L, g, [d[0] / (l || 1) * 12, 9, d[1] / (l || 1) * 12]); }
  if (f && !f.kill && !f.end && !(f.safe > 0) && dir === 0 && k === 1) { const dx = f.x - p[0], dy = f.y - p[1], dz = -f.s - p[2], l = Math.hypot(dx, dy, dz); if (l < BLAST) f.end = 'grenade'; else if (l < 10) { const j = 13 * (1 - l / 10); f.vx += dx / l * j; f.vy += dy / l * j; f.jolt = 1.4 * (1 - l / 10); } }
}
const BLAST = 3.2; // metres: closer than this to a grenade and the rocket is gone
// ---- his friends. They sit about until something with a flame on it comes round the corner. Some shoot, some swing at it.
function fell_(L, g, v) { g.st = 'down'; g.kick = v; L.ev.push(['cry', 1, [L.mid(g.s)[0] + g.x, L.mid(g.s)[1], -g.s]]); }
const DENTS = 12; // bullets a rocket can take in here
function sting(L, f, n) { if (f.safe > 0) return; f.dents = (f.dents || 0) + n; f.jolt = Math.max(f.jolt || 0, .3 + .25 * n); if (f.dents >= DENTS) f.end = 'gunned'; else if (f.dents >= 5 && !f.warned_) { f.warned_ = true; f.said = 'You cannot take much more of this.'; } }
function gang(L, f, dt) {
  const q = Math.random; f.dents = Math.max(0, (f.dents || 0) - dt * .45); for (const g of L.foes) {
    const d = g.s - f.s; if (d > 60 || d < -16 || g.st === 'down') continue; const m = L.mid(g.s), X = m[0] + g.x, y0 = m[1] - FLOOR, at = [X, y0 + 1.9, -g.s]; g.flash = Math.max(0, (g.flash || 0) - dt); g.mark = Math.max(0, (g.mark || 0) - dt);
    if (g.st === 'idle') { if (d < 50 && (g.t -= dt) < 0) { g.st = 'fright'; g.t = .3 + q() * .25; g.mark = .8; L.ev.push(['spot', .8, at], ['cry', .7, at]); if (!L.met) { L.met = true; f.said = 'He has friends. Keep moving.'; } } continue; }
    if (g.st === 'fright') { if ((g.t -= dt) < 0) g.st = g.kind === 'gun' ? 'shoot' : 'wind'; continue; }
    if (g.st === 'shoot') { g.wait -= dt; if (g.wait < 0 && d > -13 && !(f.kill || f.end)) { g.n++; g.wait = g.n % 6 ? .085 : .34 + q() * .25; const V_ = 80, dist = Math.hypot(X - f.x, d), T = dist / (V_ + (d > 0 ? f.v : -f.v * .6)), e = () => (q() + q() - 1) * (1.35 + dist * .045), to = [f.x + f.vx * T + e(), f.y + f.vy * T + e(), -(f.s + f.v * T)], v = [to[0] - at[0], to[1] - at[1], to[2] - at[2]], l = Math.hypot(...v) || 1; if (L.shots.length < 44) L.shots.push({ p: at.slice(), v: v.map(a => a / l * V_), t: 0 }); g.flash = .05; L.ev.push(['shot', .8, at]); } }
    if (g.st === 'wind' && d < f.v * .36 + 1) { g.st = 'lunge'; g.t = 0; L.ev.push(['huff', 1, at]); }
    if (g.st === 'lunge') { g.t += dt; const want = f.x - m[0], go = want - g.x; if (d > -.5) { g.x += Math.max(-9 * dt, Math.min(9 * dt, go - Math.sign(go) * .8)); g.s -= 2.5 * dt; } if (!g.hit && d < 1.3 && d > -.8 && Math.abs(go) < 1.7 && f.y - y0 < 4.1) { g.hit = true; const s = Math.sign(go) || 1; f.vx += s * 12; f.vy += 2.5; f.v *= .76; f.jolt = 1.2; sting(L, f, 2); L.ev.push(['dink', 1, at], ['clatter', 1, at]); f.said = 'He hit you with a plank.'; } }
    if (Math.abs(d) < .7 && Math.abs(X - f.x) < .75 && f.y - y0 < 3 && !(f.safe > 0)) { fell_(L, g, [(X - f.x) * 9, 7, -f.v * .8]); f.v *= .84; f.jolt = Math.max(f.jolt || 0, .8); L.ev.push(['thud', 1, at]); }
  }
  for (const b of L.shots) { const w = [b.v[0], b.v[1], b.v[2] + f.v], p = [b.p[0] - f.x, b.p[1] - f.y, b.p[2] + f.s], W = V.dot(w, w), u = Math.max(0, Math.min(dt, -V.dot(p, w) / W)), l = Math.hypot(p[0] + w[0] * u, p[1] + w[1] * u, p[2] + w[2] * u); for (let a = 0; a < 3; a++) b.p[a] += b.v[a] * dt; b.t += dt; if (l < .5 && !f.end && !f.kill) { b.t = 9; L.ev.push(['dink', 1, b.p.slice()]); sting(L, f, 1); continue; } const s = -b.p[2], c = L.mid(s), dx = b.p[0] - c[0], dy = b.p[1] - c[1]; if (b.t > .05 && Math.hypot(dx, dy) > L.wall(s, Math.atan2(dy, dx))) { b.t = 9; L.ev.push(['chip', .4, b.p.slice()]); } }
  if (L.shots.length) L.shots = L.shots.filter(b => b.t < 1.1);
}
const laneAt = (L, s) => { const P = L.lane; let i = P.findIndex(q => q[0] > s); if (i < 0) return P[P.length - 1][1]; if (!i) return P[0][1]; const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * smooth(0, 1, (s - a[0]) / (b[0] - a[0] || 1)); };

// The Lodger. He runs, stumbles, falls over what he owns, pulls wardrobes down behind him, throws grenades over his shoulder,
// and now and then slams a door and cannot help looking to see if it worked.
function bolt(L, f, dt) {
  const c = f.prey, C = L.chase, q = Math.random, gap = c.s - f.s, part = c.s / L.len; L.loose ||= []; f.hush = 0;
  if (c.wait > 0) { c.yaw = 3.14; if ((c.wait -= dt) <= 0) { c.bolt = true; c.st = 'run'; c.v = 14; } return; }
  c.t = (c.t || 0) + dt; c.cool = Math.max(0, (c.cool || 0) - dt); c.leap = Math.max(0, c.leap - dt); c.run = (c.run || 0) + dt; c.left = Math.max(0, (c.left || 0) - dt);
  const scare = Math.max(0, Math.min(1, (17 - gap) / 8)); c.wind = Math.max(0, Math.min(1, (c.wind ?? 1) + dt * (scare > 0 ? -scare / 4.5 : .02)));
  let v = C.v - 2.4 * part + 8 * scare * Math.min(1, c.wind * 5) - 7 * smooth(34, 62, gap) + (c.leap > 0 ? 17 : 0) + (c.run < 2.5 ? 4 : 0), want = laneAt(L, c.s + c.v * .16);
  if (c.st === 'peek') { v = 0; want = 0; c.v *= Math.exp(-dt * 16); c.yaw = 3.14; const o = c.door; c.s += (o.s + 1.05 - c.s) * Math.min(1, dt * 14); if (c.left <= 0) { c.st = 'run'; c.v = 13; c.cool = 1.6; c.yaw = 0; } }
  else if (c.st === 'stumble') { v *= .62; if (c.left <= 0) c.st = 'run'; } else if (c.st === 'fall') { v = 5; if (c.left <= 0) { c.st = 'run'; c.up = true; c.cool = 2; c.wind = Math.max(c.wind, .5); } }
  if (c.st !== 'peek') { c.v += (v - c.v) * Math.min(1, dt * (c.st === 'fall' ? 5 : c.leap > 0 ? 9 : 3.6)); c.s += c.v * dt; }
  c.vx += ((want - c.x) * 60 - c.vx * 13) * dt; c.x += c.vx * dt; if (c.jump && c.s > c.jump.b) c.jump = null;
  // What is in his way.
  while (c.next < L.trips.length && L.trips[c.next].s < c.s + 1) { const t = L.trips[c.next++], o = t.o; if (t.how === 'van') { c.jump = { a: c.s - .1, b: c.s + 6, h: 1.15 }; c.dive = .42; t.v.broke = true; L.ev.push(['glass', 1, [L.mid(o.s)[0], L.mid(o.s)[1], -o.s + 1.6]], ['huff', 1]); if (!(gap > 70)) f.said = 'In through the window. Out through the other.'; continue; } if (o.free || c.jump && t.how !== 'pull') continue;
    if (t.how === 'pull') { if (gap > 9 && gap < 46 && q() < .8) { o.falling = { a: .02, v: .5, d: t.x < o.x ? -1 : 1, x: o.c[0] }; c.grab = .35; L.ev.push(['creak', 1, o.c]); } }
    else if (t.how === 'vault') { if (c.st === 'run') { c.jump = { a: c.s - .2, b: c.s + 5.5, h: 1.7 }; L.ev.push(['huff', 1]); } }
    else if (Math.abs(c.x + L.mid(c.s)[0] - o.c[0]) < 1.5) { loosen(L, o, [(q() - .5) * 7, 5 + q() * 3, -c.v * (.35 + q() * .4)], 16); L.ev.push(['clatter', .9, o.c.slice()], ['yelp', .7]); if (c.st === 'run' && c.cool <= 0) { if (q() < .34 && c.run > 6) { c.st = 'fall'; c.left = 1.15; c.fell = true; } else { c.st = 'stumble'; c.left = .6; } c.cool = 1.2; } } }
  while (c.nextDoor < L.doors.length && L.doors[c.nextDoor].s < c.s - .9) { const o = L.doors[c.nextDoor++]; if (o.leaf && !o.gone && c.st === 'run' && gap > (c.peeks ? 14 : 26) && gap < 60 && part > .32 && (!c.peeks || q() < .85)) { o.to = 0; o.open = false; c.st = 'peek'; c.left = c.peeks ? 1.15 : .62; c.door = o; f.said = c.peeks ? 'Through the window.' : 'He slammed it. Fly through the little window.'; c.peeks = (c.peeks || 0) + 1; } }
  // Grenades: over the shoulder, to one side, timed for when you get there. High and wide is always clear.
  c.arm = (c.arm ?? 3.2) - dt; if (c.arm <= 0 && c.st === 'run' && gap > 15 && gap < 60 && !L.doors.some(o => Math.abs(o.s - c.s) < 13) && !L.vans.some(o => Math.abs(o.s - c.s) < 16)) { const x = L.mid(c.s)[0], side = c.x > 0 ? 1 : -1; c.arm = 3.3 + q() * 2.6 - 1.1 * part; c.toss = .5; const y = floorAt(L, c.s) + 2.2, go = 7 + q() * 3, at = c.s + go * .8; L.bombs.push({ p: [x + c.x, y, -c.s], v: [side * (.5 + q() * 1.6), 3.2, -go], t: 0, fuse: Math.max(.95, Math.min(2.5, (at - f.s) / Math.max(20, f.v) - .06)) }); L.ev.push(['pin', 1]); if (!c.warned) { c.warned = true; f.said = 'Grenade. Keep away from the red light.'; } }
  c.dive = Math.max(0, (c.dive || 0) - dt); c.toss = Math.max(0, (c.toss || 0) - dt); c.grab = Math.max(0, (c.grab || 0) - dt);
  if (c.st !== 'peek') c.yaw = 0; if (c.st === 'run' && gap < 40 && !(c.back > 0) && q() < dt * .55) c.back = .7; c.back = Math.max(0, (c.back || 0) - dt);
  const p = L.preyAt(f), dx = Math.abs(f.x - p[0]), dy = f.y - p[1];
  if (gap < 1.5 && !(c.leap > 0)) {
    if (dx < 1.15 && dy > -1.7 && dy < 1.75) { const n = c.lost || 0; if (c.st !== 'peek' && (n < 1 || (n < 2 && part < .62) || part < .34)) { const got = n < 2; if (got) c.lost = n + 1; c.leap = 1.25; if (c.st === 'fall') c.up = true; c.st = 'run'; if (got) f.torn_ = [c.lost, p]; L.ev.push(['yelp', 1], ['rip', 1]); f.said = !got ? 'He wriggled free.' : n ? 'You only got his dressing gown.' : 'You only got his shoe.'; } else f.kill = { t: 0, real: 0, part: 0, at: [f.x, f.y, -f.s], from: c.st, s: c.s }; }
    else if (gap < .3) { c.leap = 1.1; c.st = 'run'; L.ev.push(['yelp', 1]); f.said = 'He ducked. Again.'; f.slipped = false; }
  }
  if (!f.end && gap > C.lost) f.end = 'away'; if (!f.end && c.s >= L.len - 60) f.end = 'fled';
}
// The rocket against light things and glass, every tick.
function brush(L, f) {
  if (f.end || f.kill) return; for (const v of L.vans) if (!v.done && f.s > v.s + VAN.half) { v.done = true; v.fuse = .3; L.ev.push(['glass', 1, [f.x, f.y, -f.s]], ['crunch', .8]); if (!(f.safe > 0)) { f.through = 'van'; f.boost = Math.min(3, f.boost + 1); } }
  for (const o of L.home) { if (!o.h.light || o.s < f.s - 1.6 || o.s > f.s + 1.6 || o.hitT > f.t - .4) continue; if (touching(o, f.x, f.y, -f.s, HIT + .05)) { o.hitT = f.t; const q = Math.random; loosen(L, o, [(o.c[0] - f.x) * 6 + (q() - .5) * 5, 4 + q() * 4, -f.v * (.7 + q() * .4)], 22); if (o.h.lit) o.dead = true; L.ev.push(['smash', 1, o.c.slice(), o.k]); if (!(f.safe > 0)) { f.v *= .8; f.vx += (f.x - o.c[0]) * 3; f.jolt = Math.max(f.jolt || 0, .5); } } }
  for (const o of L.doors) if (o.leaf && !o.gone && o.a < .7 && f.s > o.s - .3 && f.s < o.s + 1.5) { o.gone = true; loosen(L, o.leaf, [(Math.random() - .5) * 4, 3, -13], 6); L.ev.push(['glass', 1, [f.x, f.y, -o.s]]); if (!(f.safe > 0)) { f.through = true; f.boost = Math.min(3, f.boost + 1); } }
}

// ---- how it looks. One mesh of dots per kind of furniture, moved about by its own matrix.
const VS_LODGER = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 r; uniform float uGlow;
void main(){ vec3 N=normalize(n), E=normalize(uCam-p); float facing=dot(N,E), sh=.3+.7*max(0.,dot(N,normalize(vec3(-.35,.7,.6)))), rim=pow(1.-clamp(facing,0.,1.),2.), l=light(p,N,.5), on=smoothstep(-.1,.14,facing);
  if(r.y>0.){ dot_(p,r.y*(.16+.62*sh+.3*rim+.5*l)*uGlow,.62*on,0.); vRed=1.; } else dot_(p,-r.y*(.35+.75*sh+.4*l),.72*on,0.); }`;
class Den {
  constructor(R) {
    this.R = R; R.p.lodger = R.prog(VS_LODGER, FRAG); const rnd = rngFrom(4040), mk = (m, n) => ({ dots: R.vao(scatter(m, n, rnd), [3, 3, 1]), solid: R.vao(flat(m), [3]) }); this.mesh = {};
    for (const [k, h] of Object.entries(HOME)) { const m = shape(); if (h.form) { h.form(m); for (const v of m.v) for (let a = 0; a < 3; a++) v[a] -= h.mid[a]; } else for (const b of h.c) box(m, ...b); this.mesh[k] = mk(m, Math.round(h.n * (h.light || h.rock ? 1.2 : 1.7))); }
    { // the wall a door hangs in: rough rock with a square way through, and a frame of dressed timber round it
      const m = shape(), S = 48, ring_ = (f, z, rough) => { for (let j = 0; j < S; j++) { const t = j / S * 6.28318, c = Math.cos(t), q = Math.sin(t), mid = (DOOR.top - FLOOR) / 2, hh = (DOOR.top + FLOOR) / 2, k = 1 / Math.max(Math.abs(c) / (DOOR.w + .1), Math.abs(q) / (hh + .1)), r = k + (8 - k) * f; m.v.push([c * r, mid + q * r, z + (rnd() - .5) * rough]); } };
      ring_(0, -.45, .05); ring_(0, .3, .05); ring_(.07, .34, .1); ring_(.2, .28, .35); ring_(.4, .36, .4); ring_(1, .2, .3); for (let i = 0; i < 5; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; m.t.push([p, q, p + S], [q, q + S, p + S]); }
      this.wall = mk(m, 3600); const g = shape(), h = (DOOR.top + FLOOR) / 2, y = (DOOR.top - FLOOR) / 2; box(g, -DOOR.w - .14, y, .4, .14, h, .1); box(g, DOOR.w + .14, y, .4, .14, h, .1); box(g, 0, DOOR.top + .14, .4, DOOR.w + .28, .14, .1); this.frame = mk(g, 1500); }
    // The Lodger: the crowd's own body with a bigger head, chunky trainers, a dressing gown and a face.
    const D = new Float32Array([...bodyShape(rnd)[0], ...bodyShape(rnd)[0]]), out = [], solid = [], turn_ = [0, .9, .005], big = 1.32; for (let i = 0; i < D.length; i += 11) { const v = [...D.subarray(i, i + 11)]; if (v[10] === 1 || v[10] === 3) continue; let red = .85 + v[6] * .3; const head = v[7] === 2 && v[8] === 2;
      if (head) { for (let a = 0; a < 3; a++) v[a] = turn_[a] + (v[a] - turn_[a]) * big; const x = Math.abs(v[0]), y = v[1], front = v[2] < -.03; if (front && ((x - .027) ** 2 + (y - .975) ** 2 < .017 ** 2)) continue; if (front && x < .024 && Math.abs(y - .92) < .011) continue; }
      const shoe = v[7] >= 11; if (shoe) { const s = v[0] < 0 ? -1 : 1; v[0] = s * .056 + (v[0] - s * .056) * 1.85; v[1] = .025 + (v[1] - .02) * 1.75; v[2] = -.03 + (v[2] + .03) * 1.5; red = -1.15; } out.push([...v.slice(0, 6), v[6], red, v[7], v[8], v[9], v[10]]); }
    const extra = (x, y, z, l, b = 2, nz = -1) => out.push([x, y, z, 0, 0, nz, rnd(), l, b, b, 0, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = i * 2.399, r = .0165 * Math.sqrt(i / 26); if (r > .006) extra(s * .027 + Math.cos(a) * r, .975 + Math.sin(a) * r, -.066 + r * .3, -1.25); } // wide eyes
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; extra(Math.cos(a) * .024, .92 + Math.sin(a) * .013, -.066, -.7); } for (const s of [-1, 1]) for (let i = 0; i < 8; i++) extra(s * (.014 + i * .0035), 1.002 + .004 * Math.sin(i * .5), -.062, 1.6); // an open mouth, raised brows
    for (const s of [-1, 1]) for (let i = 0; i < 240; i++) { const a = rnd() * 6.283, u = rnd(); out.push([s * .056 + Math.cos(a) * (.045 + .004 * (rnd() - .5)), .012 + (i % 3) * .009, -.032 + Math.sin(a) * .1, Math.cos(a), .1, Math.sin(a), u, -1.3, s < 0 ? 11 : 12, s < 0 ? 11 : 12, 0, 0]); } // thick white soles
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } this.src = out; const pl = bodyPlain(); for (let i = 0; i < pl.length; i += 7) if (pl[i + 6] !== 1 && pl[i + 6] !== 3) solid.push([...pl.subarray(i, i + 7)]); this.sol = solid;
    this.skinD = new Float32Array(out.length * 8); this.skinS = new Float32Array(solid.length * 3); this.manD = R.vao(this.skinD, [3, 3, 2], R.gl.DYNAMIC_DRAW); this.manS = R.vao(this.skinS, [3], R.gl.DYNAMIC_DRAW); this.M = new Float32Array(16); this.hire(rnd);
  }
  set(L) { this.L = L; this.rig = null; this.ready = false; this.crew.forEach(c => c.on = false); }
  // Three more bodies, for whichever of his friends are nearest.
  hire(rnd) {
    const [D] = bodyShape(rnd), src = [], P = bodyPlain(), sol = []; for (let i = 0; i < D.length; i += 11) if (D[i + 10] < 2) src.push([...D.subarray(i, i + 11)]); for (let i = 0; i < P.length; i += 7) if (P[i + 6] < 2) sol.push([...P.subarray(i, i + 7)]); const R = this.R, dyn = R.gl.DYNAMIC_DRAW;
    this.crew = [0, 1, 2].map(() => { const dD = new Float32Array(src.length * 8), dS = new Float32Array(sol.length * 3); return { src, sol, dD, dS, v: R.vao(dD, [3, 3, 2], dyn), vs: R.vao(dS, [3], dyn), n: 0, on: false }; });
  }
  wear(b, rig, armed, n) { // the same skinning as the Lodger's, without his wardrobe
    const M = rig.mat, D = b.dD, S = b.dS; let o = 0, k = 0; for (const v of b.src) { if (k++ >= n) break; const gun = v[10] === 1; if (gun && !armed) { D[o + 1] = -999; D[o + 7] = 0; o += 8; continue; } const A = v[7] * 12, B = v[8] * 12, w = v[9]; for (let i = 0; i < 3; i++) { const q = A + i * 4, e = B + i * 4; let p = M[q] * v[0] + M[q + 1] * v[1] + M[q + 2] * v[2] + M[q + 3], m = M[q] * v[3] + M[q + 1] * v[4] + M[q + 2] * v[5]; if (w > .001) { p += (M[e] * v[0] + M[e + 1] * v[1] + M[e + 2] * v[2] + M[e + 3] - p) * w; m += (M[e] * v[3] + M[e + 1] * v[4] + M[e + 2] * v[5] - m) * w; } D[o + i] = p; D[o + 3 + i] = m; } D[o + 6] = v[6]; D[o + 7] = gun ? -1.3 : -.95; o += 8; } b.n = Math.min(n, b.src.length);
    o = 0; for (const v of b.sol) { const a = v[3] * 12; for (let i = 0; i < 3; i++) { const q = a + i * 4; S[o++] = M[q] * v[0] + M[q + 1] * v[1] + M[q + 2] * v[2] + M[q + 3]; } } const gl = this.R.gl; gl.bindBuffer(gl.ARRAY_BUFFER, b.v.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, b.n * 8); gl.bindBuffer(gl.ARRAY_BUFFER, b.vs.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S);
  }
  // The body follows the bones here on the processor: it is one man, so that is cheap.
  dress(rig, c, n = 1e9) {
    let left = n; const M = rig.mat, D = this.skinD, S = this.skinS, lost = c.lost || 0; let o = 0; for (const v of this.src) { if (left-- <= 0) break;
      const a = v[8] * 12, b = v[9] * 12, k = v[10]; if ((v[11] === 2 && lost > 1) || (v[7] < 0 && lost && v[8] === 12)) { D[o + 7] = 0; if (v[8] === 12 && v[7] > -1.2) D[o + 7] = .9; else { D[o] = 0; D[o + 1] = -999; D[o + 2] = 0; o += 8; continue; } } else D[o + 7] = v[7]; D[o + 6] = v[6];
      for (let i = 0; i < 3; i++) { const q = a + i * 4; let p = M[q] * v[0] + M[q + 1] * v[1] + M[q + 2] * v[2] + M[q + 3], n = M[q] * v[3] + M[q + 1] * v[4] + M[q + 2] * v[5]; if (k > .001) { const e = b + i * 4; p += (M[e] * v[0] + M[e + 1] * v[1] + M[e + 2] * v[2] + M[e + 3] - p) * k; n += (M[e] * v[3] + M[e + 1] * v[4] + M[e + 2] * v[5] - n) * k; } D[o + i] = p; D[o + 3 + i] = n; } o += 8; }
    o = 0; for (const v of this.sol) { const a = v[3] * 12; for (let i = 0; i < 3; i++) { const q = a + i * 4; S[o++] = M[q] * v[0] + M[q + 1] * v[1] + M[q + 2] * v[2] + M[q + 3]; } }
    const gl = this.R.gl; for (const [v, d] of [[this.manD, D], [this.manS, S]]) { gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, d === D ? Math.min(n, this.src.length) * 8 : 0); } this.ready = true;
  }
  mat(o) { const m = o.m, M = this.M; M[0] = m[0]; M[1] = m[3]; M[2] = m[6]; M[3] = 0; M[4] = m[1]; M[5] = m[4]; M[6] = m[7]; M[7] = 0; M[8] = m[2]; M[9] = m[5]; M[10] = m[8]; M[11] = 0; M[12] = o.c[0]; M[13] = o.c[1]; M[14] = o.c[2]; M[15] = 1; return M; }
  at(s) { const [x, y] = this.L.mid(s); return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, -s, 1]); }
  // What is in the picture, and which few pieces throw the big shadows.
  pick(S, A, B, k) {
    const back = S.back, a = back ? S.camS - 62 : S.camS - 1, b = back ? S.camS + 1 : S.camS + 66; this.seen = this.L.home.filter(o => { const s = -o.c[2]; if (!(s > a && s < b)) return false; if (!S.view || !S.eye2 || o.slam) return true; const p = S.cam, q = S.eye2, e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [o.c[0] - p[0], o.c[1] - p[1], o.c[2] - p[2]], u = Math.max(0, Math.min(S.view > 1 ? 1.06 : .86, V.dot(w, e) / V.dot(e, e))); return Math.hypot(w[0] - e[0] * u, w[1] - e[1] * u, w[2] - e[2] * u) > o.h.R * .75 + (S.view > 1 ? .55 : .25); }); this.walls = this.L.doors.filter(o => o.s > a && o.s < b);
    const ls = -S.l1[2], tall = this.seen.filter(o => !o.h.light && !o.h.hang && !o.door && (back ? -o.c[2] < ls - 1 : -o.c[2] > ls + 3)).sort((p, q) => Math.abs(-p.c[2] - ls) - Math.abs(-q.c[2] - ls)); for (const o of this.seen) o.i = -1;
    for (const o of tall) { if (k >= 4) break; const e = o.h.e, ax = e[0] > e[1] ? 0 : 1, l = e[ax] * .8, r = Math.min(e[1 - ax], .9) * .9, d = [o.m[ax] * l, o.m[3 + ax] * l, o.m[6 + ax] * l]; A.set([o.c[0] - d[0], o.c[1] - d[1], o.c[2] - d[2], r], k * 4); B.set([o.c[0] + d[0], o.c[1] + d[1], o.c[2] + d[2], r], k * 4); o.i = k++; } return k;
  }
  solids(S, solid) { for (const o of this.seen) if (S.back || S.view || -o.c[2] > S.s - 1.4) solid(this.mesh[o.k].solid, this.mat(o)); for (const o of this.walls) if (S.back || S.view || o.s > S.s - .6) { const m = this.at(o.s); solid(this.wall.solid, m); } if (this.ready) solid(this.manS, ID); if (!S.view) for (const c of this.crew) if (c.on) solid(c.vs, ID); }
  dots(S, dots) {
    const far = d => Math.max(.22, Math.min(1, 13 / Math.max(d, 1))), fade = d => S.view ? Math.min(1, d / 1.6) : Math.min(1, (66 - d) / 10, Math.max(0, d / 2.2)); for (const o of this.seen) { const d = Math.abs(-o.c[2] - S.camS), m = this.mesh[o.k].dots, z = fade(d); if (z > .02) dots(m, this.mat(o), Math.floor(m.n * far(d * (o.h.fix ? .55 : 1.5))), o.i, o.h.light ? 1 : o.h.rock ? .42 : o.h.fix ? 1.25 : .72, z, 0, o.h.lit && !o.dead ? .24 : o.h.rock ? .03 : .07); }
    for (const o of this.walls) { const d = Math.abs(o.s - S.camS), M = this.at(o.s), z = fade(d); if (z < .02) continue; dots(this.wall.dots, M, Math.floor(3600 * far(d * .7)), 99, 1.2, z, 0, .05); dots(this.frame.dots, M, Math.floor(1500 * far(d)), 99, 1.6, z, 0, .3); }
  }
  share(d) { return Math.round(this.src.length * Math.max(.24, Math.min(1, 9 / Math.max(1, d)))); }
  man(S) { if (!this.ready) return 0; const R = this.R, gl = R.gl, u = R.use('lodger', S), n = Math.min(this.manD.n, this.share(S.manAt)); gl.uniform1f(u.uNear, .1); gl.uniform1f(u.uGlow, (S.view ? 1.35 : 1) + Math.min(.5, S.manAt / 90)); gl.bindVertexArray(this.manD.v); gl.drawArrays(gl.POINTS, 0, n); let all = n; if (!S.view) { gl.uniform1f(u.uGlow, 1.1); for (const c of this.crew) if (c.on) { gl.bindVertexArray(c.v.v); gl.drawArrays(gl.POINTS, 0, c.n); all += c.n; } } return all; }
}

// ---- the Lodger in flight and in the air, and everything that crackles round him. One of these per flight.
class Lodger {
  constructor(L, den, host) { Object.assign(this, { L, den, host }); this.p = { id: 5, x: 0, y: 0, z: 0, yaw: 3.14, size: .95, kind: 0, state: 'run', act: '', v: 0, sit: 0, temper: '', aim: 0, hands: 0, know: null, shiver: 0, creep: 0, lean: 0, head: 0, talk: 0, arms: 0, burst: 0, vx: 0, vz: 0, vy: 0, torn: 0, room: null }; this.rig = new Rig(this.p); this.lost = []; this.t = 0; this.W = { off: false, blast: null, m: { x: 0, y: 0, z: 0 }, solids: [], loose: 0, within: () => null, dug: (x, z) => floorAt(L, -z), puff: (x, y, z, vx, vy, vz) => host.rubble.grit(x, y, z, vx * .5, vy * .5, vz * .5, .5, .5, .8) }; this.fire = []; this.men = new Map(); }
  // His friends, from what the rules say they are doing.
  friends(f, dt, put) {
    const L = this.L, near = L.foes.filter(g => { const d = g.s - f.s; return d > (g.st === 'down' ? -9 : -4) && d < 62; }).sort((a, b) => Math.abs(a.s - f.s) - Math.abs(b.s - f.s)).slice(0, 3); this.den.crew.forEach((c, i) => c.on = i < near.length); for (const g of this.men.keys()) if (!near.includes(g)) this.men.delete(g);
    near.forEach((g, i) => { const m = L.mid(g.s), x = m[0] + g.x, y = m[1] - FLOOR, d = g.s - f.s; let b = this.men.get(g); if (!b) { const p = { id: g.id, x, y, z: -g.s, yaw: g.x > 0 ? 1.57 : -1.57, size: .96, kind: g.kind === 'gun' ? 1 : 0, state: 'idle', act: 'talk', v: 0, sit: 0, temper: '', aim: 0, hands: 0, know: null, shiver: 0, creep: 0, lean: 0, head: 0, talk: .8, arms: 0, burst: 0, vx: 0, vz: 0, vy: 0, torn: 0, room: null }; b = { p, rig: new Rig(p), t: 0 }; this.men.set(g, b); } const p = b.p, st = g.st, to = Math.atan2(f.x - x, f.s - g.s), turn = Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)), e = (v, w, k = 12) => v + (w - v) * Math.min(1, dt * k); b.t += dt;
      if (st === 'down') { if (p.state !== 'still') { p.state = 'still'; const k = g.kick || [0, 6, -10]; p.vx = k[0]; p.vy = k[1]; p.vz = k[2]; p.from = [x, y + 1, -g.s]; p.torn = 0; b.rig.rag = 0; } p.room = [-1e4, 1e4, -1e6, 1e6, floorAt(L, -b.rig.J[2])]; if (b.rig.room) b.rig.room = p.room; }
      else { p.x = x; p.z = -g.s; const jump = st === 'fright' ? Math.max(0, Math.sin(Math.min(1, (.8 - (g.mark || 0)) / .3) * 3.14)) * .75 : 0; p.y = y + jump; if (st !== 'idle') { p.yaw += turn * Math.min(1, dt * 14); p.know = 0; p.talk = 0; } p.kind = g.kind === 'gun' && st !== 'fright' ? 1 : 0; p.arms = e(p.arms, st === 'fright' ? 1 : st === 'wind' ? .7 : st === 'lunge' ? .5 : 0, 20); p.aim = e(p.aim, st === 'shoot' ? 1 : 0); p.burst = g.flash > 0 ? 1 : 0; p.lean = e(p.lean, st === 'fright' ? -.5 : st === 'lunge' ? 1.1 : st === 'wind' ? -.2 : 0, 16); p.v = st === 'lunge' ? 7 : 0; p.shiver = st === 'fright' ? 1 : 0; }
      if (dt > 0) b.rig.update(p, this.W, Math.min(dt, .05), false); this.den.wear(this.den.crew[i], b.rig, g.kind === 'gun', Math.round(this.den.crew[i].src.length * Math.max(.3, Math.min(1, 13 / Math.max(1, d + 6)))));
      const J = b.rig.J, far = .8 + Math.max(0, d) / 45; if (g.mark > 0) { const y2 = J[10] + .75, k = Math.min(1, g.mark * 4); for (let j = 0; j < 34; j++) { const bar = j < 26, u = bar ? j / 26 : 0; put(J[9] + ((j % 3) - 1) * .07 * (bar ? .6 + u * .6 : 1), bar ? y2 + .35 + u * .75 : y2 + ((j >> 1) % 2) * .09, J[11] + .1, 1.7 * k, far); } } // !
      if (g.flash > 0) for (let j = 0; j < 26; j++) { const a = j * 2.399, r = .4 * Math.random(), u = Math.random(), v = [f.x - J[27], f.y - J[28], -f.s - J[29]], l = Math.hypot(...v) || 1; put(J[27] + v[0] / l * (.8 + u) + Math.cos(a) * r * (1 - u), J[28] + v[1] / l * (.8 + u) + Math.sin(a) * r * (1 - u), J[29] + v[2] / l * (.8 + u), 1.7, far); }
      if (g.kind === 'swing' && st !== 'down') { const a = st === 'lunge' ? Math.min(1, g.t / .3) * 3.4 - 1.9 : -1.9 + .1 * Math.sin(b.t * 5), s = Math.sign(f.x - x) || 1, hx = J[27], hy = J[28], hz = J[29]; for (let j = 0; j < 70; j++) { const u = (j % 24) / 24 * 1.9, w = ((j / 24 | 0) - 1) * .09; put(hx + s * Math.cos(a * .55) * u, hy + Math.sin(-a * .75) * u * .8 + w, hz + .5 * u * Math.sin(a), 1.15, far); } } }); // the plank
    for (const b of L.shots) { const l = Math.hypot(...b.v); for (let j = 0; j < 9; j++) { const u = j * .22; put(b.p[0] - b.v[0] / l * u, b.p[1] - b.v[1] / l * u, b.p[2] - b.v[2] / l * u, 1.8 - j * .15, .9); } }
  }
  floor(s) { this.p.room = [-1e4, 1e4, -1e6, 1e6, floorAt(this.L, s)]; if (this.rig.room) this.rig.room = this.p.room; }
  walls() { // the ragdoll stays inside the cave
    const O = this.rig.J, P = this.rig.P, L = this.L; for (let j = 0; j < NJ; j++) { const i = j * 3, m = L.mid(-O[i + 2]), dx = O[i] - m[0], w = wideAt(L, -O[i + 2]) * .92, up = m[1] + tallAt(L, -O[i + 2]) * .88; if (Math.abs(dx) > w) { O[i] = m[0] + Math.sign(dx) * w; P[i] = O[i] + (O[i] - P[i]) * .4; } if (O[i + 1] > up) { O[i + 1] = up; P[i + 1] = up + .02; } } }
  live(f, dt) {
    const c = f.prey, p = this.p, L = this.L, m = L.mid(c.s), gap = c.s - f.s, y = floorAt(L, c.s); this.t += dt; this.W.m.x = f.x; this.W.m.y = f.y; this.W.m.z = -f.s; const seen = this.den.share(gap + 5) + 60; if (dt <= 0) { this.den.dress(this.rig, c, seen); return; }
    if (c.st === 'fall') { if (c.fell) { c.fell = false; p.state = 'trip'; p.vx = c.vx * .4; p.vz = -5; p.vy = 0; this.rig.rag = 0; } this.floor(c.s); this.rig.update(p, this.W, Math.min(dt, .05), false); // the heap keeps up with where he is
      const J = this.rig.J, P = this.rig.P, dz = -c.s - J[2], dx = m[0] + c.x - J[0], k = Math.min(1, dt * 9); for (let i = 0; i < NJ * 3; i += 3) { J[i] += dx * k; P[i] += dx * k; J[i + 2] += dz * k; P[i + 2] += dz * k; } this.rig.skin(TALL * p.size); }
    else {
      if (p.state === 'trip') { p.state = 'run'; } p.room = null; p.x = m[0] + c.x; p.z = -c.s; const jump = L.hop(c); p.y = y + jump; p.on = 0; const peek = c.st === 'peek', want = c.yaw || 0, scared = Math.max(0, Math.min(1, (22 - gap) / 14)), go = 1 - Math.exp(-dt * (peek ? 16 : 11)); p.yaw += (want - p.yaw) * go; if (want === 0 && !peek && c.st !== 'peek') { const sl = L.slope(c.s); p.yaw += (Math.atan2(c.vx + sl[0] * c.v, Math.max(8, c.v)) * .8 - p.yaw) * go * .5; }
      p.v = c.wait > 0 || peek ? 0 : Math.min(13, c.v * .5); p.lean = c.dive > 0 ? 2.4 : c.st === 'stumble' ? 1.5 : peek ? .25 : .25 + .25 * scared; p.arms = c.dive > 0 ? 1 : c.wait > 0 ? 0 : c.st === 'stumble' ? 1 : c.toss > 0 || c.grab > 0 ? .9 : peek ? .55 : jump > .1 ? .8 : scared * .55; p.head = c.back > 0 ? 2 : c.toss > 0 ? 1.5 : 0; p.shiver = peek || c.wait > 0 ? 1 : 0; p.hands = 0; this.rig.update(p, this.W, Math.min(dt, .05), false); }
    this.p.x = m[0] + c.x; this.p.z = -c.s; this.den.dress(this.rig, c, seen);
  }
  shed([n, at], v) { const L = this.L, q = Math.random; this.lost.push({ n, p: [at[0], at[1], at[2]], v: [(q() - .5) * 5, 7, -v * .75], w: q() * 6, a: 0, t: 0 }); }
  // Things he no longer wears: a trainer turning over in the air, a dressing gown opening like a sheet.
  things(dt, put) { const L = this.L; for (const o of this.lost) { o.t += dt; const y = floorAt(L, -o.p[2]) + .1; o.v[1] -= (o.n === 2 ? 4 : 14) * dt; for (let a = 0; a < 3; a++) o.p[a] += o.v[a] * dt; if (o.p[1] < y) { o.p[1] = y; o.v[1] = Math.abs(o.v[1]) > 1.5 ? -o.v[1] * .4 : 0; o.v[0] *= .6; o.v[2] *= .6; o.w *= .5; } o.a += o.w * dt * 2.2; if (o.t > 9) continue;
      const C = Math.cos(o.a), S = Math.sin(o.a); if (o.n !== 2) for (let i = 0; i < 90; i++) { const a = i * 2.399, u = i / 90, sole = i < 40, x = Math.cos(a) * .13, z = Math.sin(a) * (sole ? .3 : .26 * (1 - u * .3)), h = sole ? 0 : u * .22 * (z > 0 ? 1.3 : .8); put(o.p[0] + x, o.p[1] + h * C - z * S, o.p[2] + h * S + z * C, 1.25, .85); }
      else for (let i = 0; i < 220; i++) { const u = (i % 15) / 14 - .5, v = Math.floor(i / 15) / 14 - .5, wv = .22 * Math.sin(u * 7 + o.t * 9) + .15 * Math.sin(v * 6 - o.t * 7); put(o.p[0] + u * 1.7, o.p[1] + wv + .3 + v * .5 * C, o.p[2] + v * 1.9, 10.35 + .25 * wv, .75); } } }
  bones(put, l, n = 60) { const J = this.rig.J; for (let i = 0; i < n; i++) { const [a, b] = BONES[i % 13], k = ((i * .618) % 1), g = i * 2.4; put(J[a * 3] + (J[b * 3] - J[a * 3]) * k + Math.sin(g) * .07, J[a * 3 + 1] + (J[b * 3 + 1] - J[a * 3 + 1]) * k + Math.cos(g) * .07, J[a * 3 + 2] + (J[b * 3 + 2] - J[a * 3 + 2]) * k, l, .75); } }
  blastBall(put, p, t, k = 1, n = 520) { if (t > 1.3) return; for (let i = 0; i < n; i++) { const a = i * 2.399, u = 1 - i / (n / 2), q = Math.sqrt(1 - u * u), w = (.6 + 4.6 * k * (1 - Math.exp(-t * 6))) * (1 + .25 * Math.sin(a * 3 + u * 9)), y = p[1] + u * w * .8 + t * 1.4; put(p[0] + Math.cos(a) * q * w, Math.max(floorAt(this.L, -p[2]) + .05, y), p[2] + Math.sin(a) * q * w, 1.9 * Math.exp(-t * (3 + i % 4)), 1.15); } }
  grenades(dt, f, put) {
    for (const g of this.L.bombs) { const p = g.p, d = -p[2] - f.s; if (d < -30 || d > 80) continue; if (g.out) { g.o += dt; this.blastBall(put, p, g.o, 1.5, 900); continue; } const far = Math.max(0, d) / 55, u = Math.min(1, g.t / g.fuse), y = floorAt(this.L, -p[2]) + .05, on = g.on || 0;
      for (let i = 0; i < 46; i++) { const a = i * 2.399, k = 1 - i / 23, w = Math.sqrt(1 - k * k) * .34; put(p[0] + Math.cos(a) * w, p[1] + .12 + k * .4, p[2] + Math.sin(a) * w, i % 5 ? -1.2 : 10.4 + 1.3 * on, .7 + far); }
      for (let i = 0; i < 110; i++) { const a = i * 2.399, w = (.18 + 1.25 * on) * Math.sqrt(i / 110); put(p[0] + Math.cos(a) * w, p[1] + .2 + Math.sin(a) * w, p[2] + .35, 10 + 1.9 * on * (1 - i / 140), .8 + .7 * on + far); } // the light on it
      const tall = tallAt(this.L, -p[2]) + FLOOR; for (let i = 0; i < 90; i++) { const v = i / 90, a = i * 2.399, w = .1 + .12 * on; put(p[0] + Math.cos(a) * w, y + v * tall * .92, p[2] + Math.sin(a) * w, 10 + (.25 + 1.3 * on) * (1 - v * .6), .7 + far); } // a red column, floor to roof: seen over anything
      for (let i = 0; i < 200; i++) { const a = i / 100 * 6.283, w = BLAST * (i < 100 ? 1 + .02 * (i % 3) : i % 2 ? 1 - .95 * u : Math.sqrt(((i * .618) % 1))); put(p[0] + Math.cos(a) * w, y, p[2] + Math.sin(a) * w, 10.18 + .5 * on + .3 * u, .7 + far); } } } // how far it reaches, and how long is left
  // The hit. Three pictures: his face, the tunnel behind him filling with fire, and where he ends up.
  strike(f) {
    const L = this.L, c = f.prey, p = this.p, q = Math.random, k = f.kill; k.o = k.at.slice(); this.boomAt = 0; p.state = 'still'; p.torn = 0; p.from = k.at; p.vx = (q() - .5) * 5; p.vz = -33; p.vy = 7.5; p.room = null; this.floor(c.s); this.rig.rag = 0; this.rig.cut = null; k.front = c.s;
    bang(L, f, [k.at[0], k.at[1] - .3, k.at[2] + .6], 1.5, 1); this.host.rubble.burst(k.at[0], k.at[1], k.at[2], 5, .6, [0, .2, -1], 1); for (const o of L.doors) if (o.leaf && Math.abs(o.s - c.s) < 4) o.gone = true;
  }
  // Arms and legs thrash all the way through the air, each to its own beat.
  kick(t, k) { const P = this.rig.P, w = t * 46, A = .085 * k; for (const [j, ph, a] of [[8, 0, 1], [9, 2.4, 1], [6, .4, .6], [7, 2.8, .6], [14, 1.2, 1.1], [15, 4.3, 1.1], [16, 1, .7], [17, 4.1, .7], [12, 1.6, .6], [13, 4.7, .6]]) { P[j * 3] -= A * a * .6 * Math.cos(w * .8 + ph * 2); P[j * 3 + 1] -= A * a * Math.sin(w + ph); P[j * 3 + 2] -= A * a * .5 * Math.cos(w + ph); } }
  // Something solid is waiting behind him. It is stood there while the camera looks the other way.
  block(f, at) {
    const L = this.L, k = f.kill, J = this.rig.J; let s = at; for (const o of [...L.doors, ...L.vans]) if (Math.abs(o.s - s) < 4) s = o.s + 5; const c = L.mid(s), side = Math.max(-1, Math.min(1, (J[3] - c[0]) / 3)), kind = ['pillar', 'fridge', 'pillar', 'wardrobe'][Math.floor(Math.random() * 4)]; L.home = L.home.filter(o => Math.abs(-o.c[2] - s) > 3 || Math.abs(o.c[0] - J[3]) > 3.2 || o.free); const o = piece(L, kind, s, J[3] - c[0], kind === 'pillar' ? 1 : side * .2); o.slam = true; k.wall = { s, o, z: -s + (kind === 'pillar' ? .78 : .62) }; k.cut = k.real;
  }
  slam(f) {
    const k = f.kill, w = k.wall, O = this.rig.J, P = this.rig.P, L = this.L; let hit = false; for (let j = 0; j < NJ; j++) { const i = j * 3; if (O[i + 2] < w.z + .12) { const v = P[i + 2] - O[i + 2]; O[i + 2] = w.z + .12; P[i + 2] = O[i + 2] - Math.min(.05, Math.abs(v) * .14); P[i] = O[i] - (O[i] - P[i]) * .5; if (j < 4) hit = true; } }
    if (hit && !k.hit) { k.hit = k.real; const p = [O[3], O[4], w.z]; L.ev.push(['slam', 1, p], ['crash', 1, p], ['yelp', 1]); if (w.o.k === 'fridge') L.ev.push(['clatter', 1, p]); this.host.rubble.burst(p[0], p[1], p[2] + .3, 2.2, .3, [0, .4, .7], 1); w.t = 0; for (let j = 0; j < NJ * 3; j += 3) { P[j] = O[j] - (O[j] - P[j]) * .3; P[j + 1] = O[j + 1] - (O[j + 1] - P[j + 1]) * .2; } }
  }
  // He got away. He runs on a little, stops, holds his knees, pants, looks back, wipes his face and lets out the longest sigh of his life.
  rest(f, dt) {
    const L = this.L, c = f.prey, r = f.relief, p = this.p; if (!r.set) { r.set = true; r.t = 0; let s = c.s + 14; const free = s => !L.doors.some(o => Math.abs(o.s - s) < 9) && !L.vans.some(o => Math.abs(o.s - s) < 12) && !nearHome(L, s - 1, 6).some(o => Math.abs(o.c[0] - L.mid(-o.c[2])[0]) < 2.6 && !o.h.hang); for (let i = 0; i < 60 && !free(s); i++) s += 1.5; s = Math.min(s, L.len - 8); r.s = s; c.st = 'run'; c.jump = null; c.dive = c.toss = c.grab = 0; if (p.state !== 'run') { p.state = 'run'; this.rig.rag = 0; } this.rig = new Rig(p); }
    r.t += dt; const t = r.t, run = Math.max(0, 1 - t / 1.1), s = r.s - 4.2 * run * run, cyc = t < 1.2 ? 0 : (t - 1.2) % 6.4, up = t < 1.2 ? 0 : smooth(3, 3.7, cyc) * (1 - smooth(5.6, 6.3, cyc)), bent = t < .9 ? 0 : smooth(.9, 1.5, t) * (1 - up), m = L.mid(s), beat = t * (7.4 - 1.6 * Math.min(1, t / 9)), breath = Math.sin(beat); c.s = s; c.x = 0; c.v = 0;
    p.x = m[0]; p.z = -s; p.y = m[1] - FLOOR; p.room = null; p.on = 0; p.yaw = 0; p.v = run * 7.6; p.aim = 0; p.hands = 0; p.arms = 0; p.shiver = .25 * bent; p.lean = 2.5 * bent + .16 * breath * bent - .42 * up * smooth(3.6, 4.2, cyc) + .3 * run; p.sit = .25 * bent; p.head = t > .5 && t < 1.2 ? 2 : cyc > 5 && cyc < 5.8 ? 1.7 : 0; if (dt > 0) this.rig.update(p, this.W, Math.min(dt, .05), false);
    const J = this.rig.J, arm = (sh, el, h, x, y, z, k) => { const S = sh * 3, E = el * 3, H = h * 3; for (let a = 0; a < 3; a++) J[H + a] += ([x, y, z][a] - J[H + a]) * k; const out = sh === 4 ? -.3 : .3; J[E] += ((J[S] + J[H]) / 2 + out - J[E]) * k; J[E + 1] += ((J[S + 1] + J[H + 1]) / 2 - J[E + 1]) * k; J[E + 2] += ((J[S + 2] + J[H + 2]) / 2 + .1 - J[E + 2]) * k; };
    const heave = .07 * breath * (bent + .4 * up); for (const j of [1, 2, 3, 4, 5]) J[j * 3 + 1] += heave; arm(4, 6, 8, J[36] - .05, J[37] + .14, J[38] - .12, bent); arm(5, 7, 9, J[39] + .05, J[40] + .14, J[41] - .12, bent); // hands on his knees
    const wipe = up * smooth(3.7, 4.1, cyc) * (1 - smooth(4.9, 5.3, cyc)); arm(5, 7, 9, J[9] + .22 * Math.cos((cyc - 3.7) * 5), J[10] - .06, J[11] - .24, wipe); // the back of a hand across the forehead
    this.rig.skin(TALL * p.size); this.den.dress(this.rig, c);
    const n = Math.floor(beat / 6.283); if (bent > .5 && n !== r.n) { r.n = n; L.ev.push(['pant', 1]); r.puff = 0; } if (up > .5 && r.sigh !== Math.floor((t - 1.2) / 6.4)) { r.sigh = Math.floor((t - 1.2) / 6.4); L.ev.push(['sigh', 1]); r.long = 0; } r.puff = (r.puff ?? 9) + dt; r.long = (r.long ?? 9) + dt; r.from = [J[9], J[10] - .3, J[11] - .3, 1 - bent * .7, bent];
  }
  breath(f, put) { const r = f.relief, q = r.from; if (!q) return; for (const [t, len, n, far] of [[r.puff, .75, 60, .8], [r.long, 2, 170, 1.9]]) if (t < len) for (let i = 0; i < n; i++) { const u = t / len, a = i * 2.399, v = (i % 17) / 17, w = (.04 + .34 * u) * Math.sqrt((i * .618) % 1) * far, z = far * (1 - Math.exp(-u * 3)) * (.35 + .65 * v); put(q[0] + Math.cos(a) * w, q[1] + Math.sin(a) * w - q[4] * z * .8 + .12 * u, q[2] - z * (1 - .4 * q[4]), .5 * (1 - u), .7); } for (let i = 0; i < 6; i++) { const u = (r.t * .9 + i * .37) % 1; if (q[4] > .4) put(q[0] + Math.sin(i * 2.4) * .16, q[1] - .05 - u * u * 1.5, q[2] + .05, 1.4 * (1 - u), .9); } } // breath, and sweat
  restView(f, tall) { const r = f.relief, L = this.L, s = r.s, z = Math.min(1, r.t / 6), d = 5.6 - 1.5 * z * (2 - z), m = L.mid(s), at = L.mid(s + d); return { e: [at[0] + .9, at[1] - FLOOR + 1.35, -(s + d)], a: [m[0], m[1] - FLOOR + (tall ? 1.5 : 1.75), -s], roll: .03, fov: tall ? 64 : 44, back: true }; }
  // Returns how fast the world should move, given real seconds.
  film(f, dt) {
    const k = f.kill, L = this.L; if (!k.head) { k.head = this.rig.J.slice(9, 12); if (k.from === 'fall') k.head[1] = Math.max(k.head[1], floorAt(L, k.s) + .5); } k.real += dt; if (!k.o) { if (k.real < .42) { this.den.dress(this.rig, f.prey); return dt * .03; } k.real = 0; this.strike(f); } // the nose arrives, and for half a second nothing else happens
    const len = [1.3, k.hit ? k.hit + 1.15 : 4, 2.7]; if (k.real > len[k.part] && k.part < 3) { k.real = 0; k.part++; if (k.part === 2) { k.rest = -this.rig.J[2]; } } const speed = k.part === 0 ? (k.real < .16 ? .02 : .07 + .1 * k.real) : k.part === 1 ? (k.hit ? (k.real - k.hit < .13 ? .02 : .42) : k.wall ? .24 : .3 + .12 * k.real) : .6, h = dt * speed; k.t += h;
    const J = this.rig.J, s = -J[2]; this.floor(s); const n = Math.max(1, Math.ceil(h / .017)); if (k.part === 1 && !k.wall && s > k.s + 8.5) this.block(f, s + 6.2); for (let i = 0; i < n; i++) { if (!k.hit) this.kick(k.t + h * i / n, h / n * 60); this.rig.update(this.p, this.W, h / n || 1e-5, false); this.walls(); if (k.wall) this.slam(f); } this.rig.skin(TALL * this.p.size); this.den.dress(this.rig, f.prey);
    k.front = Math.max(k.front, Math.min(k.wall ? k.wall.s - 7.5 : s - 1, k.s + 27 * (1 - Math.exp(-k.t * 1.35)))); for (const o of nearHome(L, (k.front + s) / 2, 8)) { if (o.blown || o.slam || o.h.rock) continue; const d = -o.c[2]; if (d < k.front + 1.5 || Math.hypot(o.c[0] - J[0], o.c[1] - J[1], o.c[2] - J[2]) < 2) { o.blown = true; if (o.door) o.door.gone = true; loosen(L, o, [(o.c[0] - L.mid(d)[0]) * 1.2 + (Math.random() - .5) * 6, 4 + Math.random() * 6, -(o.h.light ? 24 : 13) * (.7 + Math.random() * .5)], 12); L.ev.push(['smash', .8, o.c.slice(), o.k]); } }
    if (k.part === 2 && !k.shoes) { k.shoes = true; const at = [J[0], J[1] + 4, J[2] + 1.2]; this.lost.push({ n: 1, p: [at[0] - .5, at[1], at[2]], v: [.4, 1, -1.5], w: 5, a: 0, t: 0 }); if (!f.prey.lost) this.lost.push({ n: 1, p: [at[0] + .9, at[1] + 2.6, at[2] + .4], v: [-.2, 0, -1], w: -6, a: 1, t: 0 }); }
    return h;
  }
  // The camera for each picture: where from, where to, how wide.
  view(f, tall) {
    const k = f.kill, L = this.L, J = this.rig.J, body = [J[3], J[4], J[5]], s = -body[2], m = L.mid(s), low = floorAt(L, s), ease = Math.min(1, k.real / 1.2);
    if (k.part === 0) { const side = k.at[0] > L.mid(k.s)[0] ? -1 : 1, h = k.head; const t = k.o ? k.real + .5 : k.real, z = Math.min(1, t / 1.6); return { e: [h[0] + side * (1.35 + .5 * z), Math.max(low + .6, h[1] + .22), h[2] - 1.15 - 1.5 * z], a: [h[0] - side * .1, h[1] - .12 - .15 * z, h[2] + .45 - .8 * z], roll: side * .1, fov: tall ? 64 : 46, back: true }; }
    if (k.wall && k.part === 1) { const w = k.wall, c = L.mid(w.s), at = L.mid(w.s - 7.2), t = k.real - k.cut, e = [at[0] + (body[0] > c[0] ? -1.5 : 1.5), floorAt(L, w.s - 7.2) + 1.5, -(w.s - 7.2 + .5 * t)]; return { e, a: [w.o.c[0] * .7 + body[0] * .3, floorAt(L, w.s) + 1.9, -w.s], roll: .06, fov: tall ? 70 : 50, back: false }; }
    if (k.part === 1) { const d = 7.5 - 1.2 * k.real / 2.9, at = L.mid(s + d); return { e: [at[0] + (body[0] - m[0]) * .4 + .4, Math.max(floorAt(L, s + d) + .7, at[1] - .6), -(s + d)], a: [body[0], body[1] * .7 + m[1] * .3, body[2] + 1], roll: .1 * Math.sin(k.real), fov: tall ? 78 : 56, back: true }; }
    const u = Math.min(1, k.real / 2.5), d = 4.2 + 2.6 * u * (2 - u), at = L.mid(s - d); return { e: [at[0] - 1.1, floorAt(L, s - d) + 1.1 + 1.2 * u, -(s - d)], a: [body[0], low + 1.5, body[2]], roll: -.05, fov: tall ? 72 : 52, back: false };
  }
  flames(f, put) { // the fire that comes down the tunnel after him
    const k = f.kill, L = this.L, t = k.t; this.blastBall(put, k.at, t, 1.1, 900); const n = 2600, s0 = k.s - 6, len = k.front - s0; if (t > .02) for (let i = 0; i < n; i++) { const u = (i * .6180339) % 1, s = s0 + len * Math.sqrt(u), a = i * 2.399 + t * (1 + (i % 5) * .4), edge = 1 - (k.front - s) / Math.max(1, len), w = L.r * .82 * Math.sqrt(((i * .7548777) % 1)) * (.55 + .45 * Math.min(1, (k.front - s) / 4)) * (1 + .12 * Math.sin(a * 3 + s)), m = L.mid(s), y = Math.max(m[1] - FLOOR + .05, m[1] + Math.sin(a) * w * .85), cool = Math.exp(-t * (.8 + 1.4 * (1 - edge))); put(m[0] + Math.cos(a) * w, y, -s, (1.7 * Math.pow(edge, 1.5) + .25) * cool + .06 * Math.exp(-t * .5), 1 + .8 * (1 - edge)); } }
}
