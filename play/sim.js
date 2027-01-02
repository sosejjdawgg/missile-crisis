// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The rules of the game: caves, obstacles, flight and collisions. No drawing here.
// World axes: x right, y up, z = -s, where s is metres travelled into the cave.
const RING = 1.2, SEG = 32, BACK = 14; // ring spacing, segments per ring, metres of cave behind the start
const FLOOR = 2.6, ROLL = 2.9, EYE = 1.05; // the jungle path: how far it lies below the middle, the radius of the stone rollers and of the hole through each
const WAIT = .9;                      // seconds the jaguar stands and stares before it bolts
const HIT = 0.2;                      // the missile's collision radius: a little slimmer than the hull you see (0.24), so a near miss is a miss

let gear = null; // the upgrades carried on this attempt; made by game.js, null when nothing is being flown
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// len: metres to the target. r: cave radius. speed: m/s. bend: how sharply the cave turns.
// reach: how far the flame lights. assist: how much the missile follows bends by itself.
// kinds: obstacles used. gap: metres between them. wind: m/s of sideways push. goal: target radius.
const LEVELS = [
  { name: 'VIRTUAL TRAINING 1', card: 'S', key: 'First light', jewel: { s: .33, a: 1.95, deep: 2.3, long: 24, keep: true, clue: 'Jewel in a shaft in the roof.' }, was: 160, tight: .15, rush: .2,
    course: [['needle', 50], ['spike', 76, .55], ['spike', 140, .62], ['spike', 165, .7], ['column', 190, 1.5], ['spike', 214, .8], ['swing', 238], ['spike', 262, .88], ['column', 286, 1.2]],
    brief: 'Strike the light at the end of the tunnel. Avoid the rocks. The tunnel narrows as you go.', run: 165, len: 320, r: 4.4, speed: 16, bend: .26, reach: 26, assist: .55, kinds: [], gap: 0, goal: 2 },
  { name: 'VIRTUAL TRAINING 2', card: 'S', key: 'Teeth', was: 600, hall: { from: 350, to: 826, w: 29 }, jewel: { s: .19689, a: -1.2, deep: 2.2, long: 17, clue: 'Jewel in a pit in the floor.' },          brief: 'Strike the light at the end of the cave. Avoid the rocks, lasers and heat-seeking missiles.', run: 165, len: 838, r: 4.3, speed: 19, bend: .34, reach: 25, assist: .45, kinds: ['spike'], gap: 21, goal: 1.9 },
  { id: 4, name: 'OPENING HAND', card: 'S', mission: 'airbase', speed: 56, cold: true, who: 'The General', brief: 'Strike the General at the airbase before the plane leaves. Fly low to avoid radar.', after: 'The General is eliminated.' },
  { id: 40, name: 'ACE OF SPADES', card: 'S', main: true, key: 'Home comforts', jewel: { bath: true, clue: 'Jewel in the bath.' }, den: true, chase: { lead: 17, v: 27.6, lost: 150 }, len: 1260, r: 4.3, speed: 24, bend: .2, reach: 27, assist: .62, kinds: ['rocks'], gap: 27, goal: 2, red: true, quarry: { name: 'The Ace of Spades', clue: 'Jewel in the bath.', won: 'Mission complete', behind: ' m behind the Ace of Spades', loose: 'You are losing the Ace of Spades.' }, brief: 'Chase and strike the Ace of Spades in the cave. Avoid the furniture and grenades.', after: 'The Ace of Spades is eliminated.' },
  { id: 55, name: 'VIRTUAL TRAINING 3', card: 'C', mission: 'range', tint: 'green', tune: 5, speed: 54, land: [0, 1, 2, -2], who: 'Target 1', brief: 'Fly in through the window of each tower, strike the target and fly out the other side.', after: 'All three targets are destroyed.' },
  { id: 5, name: 'JACK OF CLUBS', card: 'C', main: true, mission: 'highrise', speed: 54, land: [0, 1, 2, -1], who: 'The Broker', brief: 'Strike the Broker inside the tower. Enter through a window before the shutters close.', after: 'The Broker is eliminated.' },
  { id: 41, name: 'QUEEN OF DIAMONDS', card: 'D', main: true, road: true, speed: 60, cold: true, goals: ['The executive\'s car or plane', '', 'Jewel in the car park.'], brief: 'Destroy the executive\'s gold car, or his plane before it gets away. Avoid traffic, guard cars and grenades.', after: 'The executive is eliminated.' },
  { id: 6, name: 'VIRTUAL TRAINING 4', card: 'H', key: 'The vent', duct: true, run: 115, len: 620, r: 3.1, speed: 18, bend: .3, reach: 21, assist: .42, kinds: ['fan', 'gate', 'column', 'fan', 'spike'], gap: 28, wind: .6, goal: 1.8, sway: .7, red: true, cold: true, nodes: 3, brief: 'Strike the training target at the end of the vent. Hit both alarm boxes on the way. Avoid the fans.', after: 'The training target is destroyed.' },
  { id: 8, name: 'FULL HOUSE', card: 'H', mission: 'train', speed: 60, land: [1.4, 14, 90, 0], cold: true, who: 'The Witness', brief: 'Strike the Witness in the train engine. Destroy the gun car, missile car and signal car first.', after: 'The Witness is eliminated.' },
  { id: 9, name: 'KING OF HEARTS', card: 'H', main: true, mission: 'summit', speed: 60, who: 'The Chairman', brief: 'Strike the Chairman and the Treasurer before they reach the launch terminal.', after: 'Both targets are eliminated.' },
  { id: 10, name: 'JOKER', card: 'J', mission: 'bunker', speed: 60, land: [1.5, 18, 100, 40], cold: true, who: 'The door', brief: 'Destroy the generator, then the bunker door. Fly in and strike the target inside.', after: 'The bunker target is eliminated.',
    inside: { id: 10, name: 'Access vent', duct: true, len: 520, r: 3.1, speed: 21, bend: .32, reach: 18, assist: .4, kinds: ['fan', 'gate', 'spike', 'gate', 'fan', 'swing'], gap: 26, wind: .8, goal: 1.7, sway: .9, red: true, nodes: 0, cold: false } },
  { id: 100, name: 'HOUSE OF CARDS', card: 'A', tag: ' (Finale)', sky: true, len: 3400, speed: 80, cold: true, goals: ['The reactor', 'Enter the bunker shaft', 'Jewel in the shaft wall, halfway down.'], brief: 'Drop from orbit. Avoid asteroids, jets and lasers. Enter the bunker and strike the reactor.', after: 'The reactor is destroyed.',
    inside: { id: 101, name: 'Bunker shaft', vault: true, den: true, duct: true, won: 'Reactor destroyed', jewel: { s: .665, a: .5, deep: 2.6, long: 26, clue: 'Jewel in the shaft wall, halfway down.' }, len: 990, r: 4.4, speed: 27, bend: .15, reach: 32, assist: .6, kinds: [], gap: 0, goal: 3.4, cold: true, nodes: 0 } },
  { id: 77, name: 'BLACKJACK', card: 'W', jewel: { s: .5, a: .35, deep: 1.2, long: 34, clue: 'Jewel in a hollow beside the path.' }, bonus: true, jungle: true, tint: 'green', chase: { lead: 21, v: 38, lost: 130 }, len: 1750, r: 6.2, speed: 32, bend: .2, reach: 32, assist: .62, kinds: ['roller', 'rollers', 'log', 'roller', 'trio', 'trunk', 'rollers', 'log', 'roller', 'rollers', 'vine', 'trio', 'log'], gap: 36, goal: 2, cold: true, red: true, brief: 'Chase the black jaguar through the jungle. Strike before it crosses the river.', after: 'The jaguar is eliminated.' },
  ...(typeof TYNE_SPEC === 'undefined' ? [] : TYNE_ALL), // the two races and the free roam on the Tyne: tyne.js
];

// Two finished missions that are out of the running order. To bring one back, move its line into LEVELS.
const SHELVED = [
  { id: 3, name: 'The red one', mission: 'desert', speed: 56, who: 'The Courier', brief: 'Strike the Courier.', after: 'The Courier is eliminated.' },
  { id: 7, name: 'Three red cars', mission: 'motorcade', speed: 60, land: [1.5, 16, 100, 40], who: 'The Judge', brief: 'Strike the Judge. Two of the three red cars are decoys.', after: 'The Judge is eliminated.' },
];

function levelSpec(n) {
  if (n <= LEVELS.length) return LEVELS[n - 1];
  const k = n - LEVELS.length, e = 1 - Math.exp(-k / 9); // eases towards a limit so every depth stays possible
  return {
    id: n - 1, name: 'Simulation ' + k, len: Math.min(1400, 840 + 40 * k), r: 3.9 - .25 * e, speed: 27 + 6 * e, bend: .42 + .05 * e,
    reach: 16 - 3 * e, assist: .36 - .03 * e, kinds: ['rotor', 'swing', 'gate', 'boulder', 'column', 'spike'],
    gap: 23 + 3 * e, wind: 2 + 1 * e, goal: 1.4 - .1 * e, sway: 1.1 + .3 * e, cold: k % 3 === 1,
  };
}

// The wide place in the second cave, where one learns to dodge. Thin beams swing slowly from the walls, and small slow missiles follow your heat.
// How open the cave is at s: 0 a tunnel, 1 as wide as it gets.
const hallAt = (p, s) => { const e = (a, b) => { const t = Math.max(0, Math.min(1, (s - a) / (b - a))); return t * t * (3 - 2 * t); }; return e(p.hall.from, p.hall.from + 44) * (1 - e(p.hall.to - 84, p.hall.to)); };
const BURNS = 3; // what a rocket can take in there: a beam is one, a missile one too, or two from the fiercest of them
// What waits in it, by how far in it is (d). teeth: [d, angle, reach, thickness]. rays: [d, angles, swing, pace]. hubs: [d, beams, turning]. pods: [d, angles].
const HALL = { hot: 0, end: 414,
  teeth: [[38, 1.9, 6, 2.4], [58, -1.1, 6, 2.6], [90, -2.2, 7, 3.2], [124, .9, 7, 3], [154, 2.4, 6.5, 3.4], [184, -.9, 6, 3.2], [208, 1.3, 6.5, 3.4], [234, -2, 5.5, 3.2], [268, .5, 6, 3.4], [296, 2.7, 5.5, 3.2], [330, -1.4, 5.5, 3.4], [364, 1, 5.5, 3], [398, -2.6, 5, 2.8]],
  rays: [[48, [1.7], .2, .55], [84, [-.5], .22, .6], [116, [2.6], .24, .62], [146, [.2, 3.3], .24, .64], [176, [-1.8, 1.2], .26, .66], [228, [.6, 2.7], .28, .7], [256, [-.4, 1.7, 3.8], .26, .72], [306, [1.1, 4.2], .32, .8], [324, [0, 2.1, 4.2], .28, .82], [358, [.8, 2.4, 3.9], .3, .88], [376, [-.6, 2.6], .36, .95], [408, [.5, 2.6, 4.7], .3, .95]],
  hubs: [[204, 2, .3], [282, 3, -.36], [342, 3, .44], [392, 4, -.42]],
  pods: [[72, [-1.6]], [104, [2.2]], [134, [.4]], [160, [2.9]], [188, [-.3, 2.6]], [216, [1.5]], [240, [-2.6, .6]], [266, [2, -.8]], [290, [.1, 3]], [314, [1.2, 3.3]], [336, [-1.2, 2.2]], [354, [.7, 2.9]], [374, [-.4, 1.6, 3.6]], [396, [.2, 2.4]], [414, [1.4, 3.5, -.6]]] };
// The same kind of place in the endless run, dealt afresh each time. heat: 0 to 1, how fierce it is from the start; it always gets worse further in.
function hallDeal(L) {
  const r = rngFrom(L.id * 5 + 9), { from, to, heat } = L.hall, end = to - from - 66, out = { hot: heat * .6, end, teeth: [], rays: [], hubs: [], pods: [] }, turn = () => r() * 6.283; let k = 0;
  for (let d = 36; d < end; d += 27 + 8 * r()) out.teeth.push([d, turn(), 5.8 + r(), 2.2 + r()]);
  for (let d = 50; d < end; k++) { const u = Math.min(1, heat * .55 + .6 * d / end), n = u < .35 ? 1 : u < .75 ? 2 : 3, a = turn(); if (k % 3 === 2) out.hubs.push([d, u < .5 ? 2 : u < .85 ? 3 : 4, (r() < .5 ? -1 : 1) * (.3 + .14 * u)]); else out.rays.push([d, Array.from({ length: n }, (_, i) => a + i * 6.283 / n + (r() - .5) * .6), .24 + .1 * u, .55 + .4 * u]); d += (36 - 12 * u) * L.speed / 21; }
  for (let d = 66; d < end; ) { const u = Math.min(1, heat * .55 + .6 * d / end), a = turn(); out.pods.push([d, Array.from({ length: u < .45 ? 1 : 2 }, (_, i) => a + i * (2.2 + r()))]); d += (34 - 10 * u) * L.speed / 21; }
  return out;
}
function hallFill(L) {
  const at = L.hall.from, plan = L.hall.heat === undefined ? HALL : hallDeal(L); L.ev = []; L.warm = [];
  // Rock teeth from floor and roof, well to the side of the way through: a: which way they grow from, reach: how close to the middle they come.
  for (const [d, a, reach, r0] of plan.teeth) { const s = at + d, c = Math.cos(a), q = Math.sin(a), [px, py] = L.mid(s), w = L.wall(s, a) + 1; L.obs.push({ kind: 'spike', s, px, py, ph: 0, a: [c * w, q * w, 0], b: [c * reach, q * reach, 0], r0, r1: .25 }); }
  const spot = (s, a, d) => { const [mx, my] = L.mid(s), r = L.wall(s, a) - d; return [mx + Math.cos(a) * r, my + Math.sin(a) * r]; };
  // Beams from the walls, one at a time to begin with, then in pairs and threes. swing: how far each turns to either side of the middle, and how fast.
  L.rays = plan.rays.flatMap(([d, on, swing, w]) => on.map((a, i) => { const s = at + d, [x, y] = spot(s, a, .25); return { s, a, swing, w, ph: d * .7 + i * 1.3, x, y }; }));
  // Wheels: a lamp hanging in the open with beams all round it, turning. The way through is between two of them.
  L.hubs = plan.hubs.map(([d, n, w], h) => { const s = at + d, [mx, my] = L.mid(s), x = mx + [2, -2.5, 2, -1.5][h % 4], y = my + [1, 1.5, -1, 1][h % 4]; for (let i = 0; i < n; i++) L.rays.push({ s, a: i / n * 2 * Math.PI, spin: w, x, y }); return { s, x, y }; });
  L.rays.sort((a, b) => a.s - b.s);
  // The missiles in their pods along the walls: singly, then in twos and threes, and each a little quicker than the last.
  L.pods = plan.pods.flatMap(([d, on]) => on.map((a, i) => { const s = at + d + i * 2.5, [x, y] = spot(s, a, .4); return { s, x, y, a, hot: plan.hot + (1 - plan.hot) * d / plan.end, out: false }; }));
}
const rayAim = (b, t) => b.spin ? b.a + b.spin * t : b.a + Math.PI + b.swing * Math.sin(b.w * t + b.ph); // which way a beam points just now
function scorch(L, f, n, how) { if (f.safe > 0 || f.end || f.sore > 0) return; if (gear && (n = gear.soak(n, BURNS, how)) <= 0) { f.sore = .7; f.jolt = Math.max(f.jolt || 0, .5); return; } f.dents = (f.dents || 0) + n; f.sore = .7; f.jolt = Math.max(f.jolt || 0, .7 * n); L.ev.push([how === 'laser' ? 'sizzle' : 'boom', .7]); if (f.dents >= BURNS) f.end = how; else f.said = f.dents > 1 ? 'Badly damaged. One more hit destroys you.' : 'You are damaged. Avoid the red.'; }
function hallStep(L, f, dt) {
  if (f.s < L.hall.from - 20) return; f.sore = Math.max(0, (f.sore || 0) - dt); if (!f.wide_ && f.s > L.hall.from - 14) { f.wide_ = true; f.said = 'Lasers ahead. Avoid the red.'; }
  { const c = L.mid(f.s), k = Math.max(0, Math.min(1, (f.s - L.hall.to + 88) / 70)) * 2.4; f.x -= (f.x - c[0]) * k * dt; f.y -= (f.y - c[1]) * k * dt; } // the way out draws you in a little
  for (const b of L.rays) { const d = b.s - f.s; if (Math.abs(d) < f.v * dt * .5 + .25) { const a = rayAim(b, f.t), dx = f.x - b.x, dy = f.y - b.y, u = dx * Math.cos(a) + dy * Math.sin(a), w = Math.abs(dx * Math.sin(a) - dy * Math.cos(a)); if (u > -.3 && w < HIT + .16) scorch(L, f, 1, 'laser'); else if (w < 1.6 && !b.by) { b.by = true; f.whisk = true; } } }
  if (f.dents && f.sore <= 0 && (f.calm_ = (f.calm_ || 0) + dt) > 6) { f.dents--; f.calm_ = 0; f.said = 'Damage repaired.'; } if (f.sore > 0) f.calm_ = 0; // left alone for a while, it mends a little
  { const q = (f.s - L.hall.from) / (L.hall.to - L.hall.from), n = q > .63 ? 2 : q > .36 ? 1 : 0; if (n > (f.stage_ || 0)) { f.stage_ = n; f.said = n > 1 ? 'More missiles ahead.' : 'Missiles ahead.'; L.ev.push(['alarm', .6]); } }
  for (const p of L.pods) if (!p.out && p.s - f.s < 3.9 * f.v && p.s > f.s + 20 && f.s > L.hall.from + 12) { p.out = true; const c = L.mid(p.s); L.warm.push({ x: p.x, y: p.y, s: p.s, vx: (c[0] - p.x) * .5, vy: (c[1] - p.y) * .5, t: 0, beep: 0, hot: p.hot || 0 }); L.ev.push(['sam', .5 + .4 * (p.hot || 0)]); if (!L.told_) { L.told_ = true; f.said = 'It follows your heat. Turn away late.'; } }
  for (const h of L.warm) { h.t += dt; const d = h.s - f.s, off = Math.hypot(h.x - f.x, h.y - f.y), cap = 7.6 + 1.2 * (h.hot || 0) + Math.max(0, off - 7) * .55, g = Math.min(1, dt * 3.2); if (d > 8.5 - 2 * (h.hot || 0)) { const c = L.slope(f.s), lead = Math.min(.9, d / 24) * .8, T = gear?.bait() || f, X = T.x + (T.vx + c[0] * f.v * L.assist) * lead, Y = T.y + (T.vy + c[1] * f.v * L.assist) * lead; h.vx += (Math.max(-cap, Math.min(cap, (X - h.x) * 1.9)) - h.vx) * g; h.vy += (Math.max(-cap, Math.min(cap, (Y - h.y) * 1.9)) - h.vy) * g; } h.x += h.vx * dt; h.y += h.vy * dt; h.s -= (5 + 3 * (h.hot || 0)) * dt; if ((h.beep -= dt) < 0 && d > 0) { h.beep = .09 + d / 120; L.ev.push(['beep', .8]); }
    if (d < .5 && !h.gone) { h.gone = true; const l = Math.hypot(h.x - f.x, h.y - f.y); if (l < 1.2) { h.dead = true; h.hit = !(f.safe > 0); scorch(L, f, h.hot > .75 ? 2 : 1, 'seeker'); } else if (l < 3) f.whisk = true; } if (d < -30) h.dead = true; }
  if (L.warm.some(h => h.dead)) L.warm = L.warm.filter(h => !h.dead);
}

class Level {
  constructor(n, spec) {
    const p = Object.assign(this, { wind: 0, sway: 0, cold: false }, spec || levelSpec(n));
    this.n = n; const id = p.id ?? n; // a level keeps its own dice wherever it sits in the campaign
    const rnd = this.rnd = rngFrom(7919 * id + 17);
    this.lat = p.rift ? 11 : 6 + .42 * p.speed; // fastest sideways flight
    // The centre line is a few sine waves, faded in so that every cave starts straight.
    const wave = f => { const L = (62 + rnd() * 26) * f; return { k: 2 * Math.PI / L, a: 0, ph: rnd() * 6.28 }; };
    this.wx = [wave(1), wave(.62)]; this.wy = [wave(1.15), wave(.7)];
    [this.wx, this.wy].forEach((w, i) => w.forEach((q, j) => q.a = p.bend * (j ? .3 : .75) * (i ? (p.jungle ? .32 : .7) : 1) / q.k));
    this.windPh = rnd() * 6;
    const more = Math.ceil((p.run || 0) / RING / 4) * 4; this.run = more * RING; this.back = BACK + this.run; // a straight run-in before the start, to spend the speed of the barrel in
    this.rings = Math.ceil((p.len + BACK + 4) / RING) + 1 + more;
    this.rad = new Float32Array(this.rings * SEG);
    const a1 = rnd() * 6, a2 = rnd() * 6;
    const dice0 = rnd, late = rngFrom(97 * id + 5), old = p.was ? Math.ceil((p.was + BACK + 4) / RING) + 1 + more : 1e9, first = rngFrom(61 * id + 3); // a cave made longer keeps its first part exactly as it was
    for (let i = 0; i < this.rings; i++) for (let j = 0; j < SEG; j++) { const rnd = i < more ? first : i < old ? dice0 : late;
      const s = i * RING - this.back, th = j / SEG * 2 * Math.PI;
      const slow = .07 * Math.sin(s * .21 + a1 + 2 * th) + .06 * Math.sin(s * .37 + a2 - 3 * th) + .05 * Math.sin(s * .11 + a2);
      // Ledges: the cave widens slowly, then steps in, so each step faces the flame and catches its light.
      const q = s / 5.6 + .22 * Math.sin(2 * th + a1) + .16 * Math.sin(3 * th + a2), step = q - Math.floor(q), ledge = step < .78 ? step / .78 : (1 - step) / .22;
      if (p.rift) { this.rad[i * SEG + j] = RIFT.room; continue; }
      if (p.vault) { this.rad[i * SEG + j] = vaultRad(s, th, slow, i % 4 ? 1 : .955); continue; }
      if (p.jungle) { // a trodden path between green walls: flat floor, steep sides, a low roof of leaves
        const c = Math.cos(th), q = Math.sin(th), tight = .5 + .5 * Math.sin(s * .031 + a1), w = p.r * (.86 + .3 * tight) + .35 * Math.sin(s * .21 + a2 + (c > 0 ? 2 : 0)); this.rad[i * SEG + j] = q < 0 ? Math.min(w / Math.max(.01, Math.abs(c)), FLOOR / -q) : 1 / Math.pow(Math.pow(Math.abs(c) / w, 3) + Math.pow(q / (p.r * 1.12 + slow * 6), 3), 1 / 3) * (1 + (rnd() - .5) * .06); continue; }
      if (p.den) { const c = Math.abs(Math.cos(th)), q = Math.sin(th), w = wideAt(this, s) * (1 + slow * 1.1 + ledge * .1 - .05 + (rnd() - .5) * .12); this.rad[i * SEG + j] = q < 0 ? Math.min(w / Math.max(.01, c), FLOOR / -q) : 1 / Math.pow(Math.pow(c / w, 4) + Math.pow(q / (tallAt(this, s) * (1 + slow * 1.4 + ledge * .08 + (rnd() - .5) * .12)), 4), .25); continue; } // a cave with a floor somebody has swept
      if (p.duct) { const seam = Math.abs((i % 4) - 0) < .5 ? .95 : 1; this.rad[i * SEG + j] = p.r / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th))) * seam; continue; } // sheet metal: square, with a rib every few metres
      if (p.hell) { const c = Math.sin(th), w = p.r * (1 + slow * 1.3 + ledge * .12 + (rnd() - .5) * .16); this.rad[i * SEG + j] = c < 0 ? Math.min(w, p.r * .74 / -c) : w; continue; } // a lake of lava lies along the bottom
      if (p.form) { const open = p.hall ? hallAt(p, s) : 0; this.rad[i * SEG + j] = (p.r + open * (p.hall ? p.hall.w - p.r : 0)) * MAD.form[p.form](th, s, p.twist) * (1 + slow * (.35 + open)); continue; }
      this.rad[i * SEG + j] = p.r * (.98 + slow + ledge * .17 + (rnd() - .5) * .2); if (p.tight) this.rad[i * SEG + j] *= 1 - p.tight * Math.max(0, Math.min(1, (s - 135) / 130)); if (p.hall) { const k = hallAt(p, s); if (k > 0) this.rad[i * SEG + j] += k * (p.hall.w * (Math.sin(th) < 0 ? .74 : .92 + .08 * Math.cos(2 * th)) * (1 + slow * 1.5) - p.r); }
    }
    const boxes = p.nodes || 0; this.scars = []; this.nodes = []; this.obs = []; if (p.den) Object.assign(this, { home: [], doors: [], lane: [[0, 0]], trips: [], loose: [], bombs: [], ev: [], vans: [], foes: [], shots: [] });
    if (p.vault) vaultFill(this); else if (p.course) for (const [k, s, much] of p.course) { this.addObstacle(k, s); const o = this.obs[this.obs.length - 1], [x, y] = [o.b[0], o.b[1]]; if (k === 'spike') { const l = Math.hypot(x, y), out = this.r * (1 - much) + Math.max(0, l - this.r * .4) * .3, g = Math.atan2(o.a[1], o.a[0]); o.b = [Math.cos(g) * out, Math.sin(g) * out, o.b[2]]; } if (k === 'column') { const n = [o.a[1] - y, x - o.a[0]], l = Math.hypot(...n), mx = (o.a[0] + x) / 2, my = (o.a[1] + y) / 2, sg = n[0] * mx + n[1] * my < 0 ? -1 : 1; for (const e of ['a', 'b']) o[e] = [o[e][0] - mx + sg * n[0] / l * much, o[e][1] - my + sg * n[1] / l * much, 0]; } } // much: how far a tooth reaches in, or how far a column stands from the middle
    else if (p.den) { scrapN = 0; for (const [k, s] of PLAN) this.addObstacle(k, s); } else if (p.kinds.length) for (let s = p.duct ? 62 : p.chase ? 110 : 34, i = 0; s < p.len - 24; s += p.gap * (.85 + rnd() * .3), i++) { if (p.hall && s > p.hall.from - 8) break; const k = p.kinds[i % p.kinds.length], pad = k === 'trio' ? 19 : k === 'rollers' ? 9.5 : 0; s += pad; this.addObstacle(k, s); s += pad; }
    if (p.hall) hallFill(this); if (p.jungle) this.dig(); if (p.den) { this.trips.sort((a, b) => a.s - b.s); this.lane.sort((a, b) => a[0] - b[0]); }
    this.addNodes(boxes); if (this.jewel) this.addJewel(this.jewel);
    // Boost rings: fly through one for another burst. They keep clear of rock, and use their own dice so the caves stay as they were.
    this.boosts = []; const dice = rngFrom(53 * id + 7); if (p.rift) ; else if (p.chase) this.fuelLine(dice); else for (let s = 78; s < p.len - 40; s += 105 + dice() * 40) { let q = s; for (const o of this.obs) if (Math.abs(o.s - q) < 5) q = o.s + 6; const [x, y] = this.mid(q), a = dice() * 6.28, d = this.r * .34; this.boosts.push({ s: q, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, got: false }); }
  }
  // Pits across the path, halfway between obstacles. The jaguar clears each one, and every low log, in a single leap.
  dig() {
    this.jumps = this.obs.filter(o => o.kind === 'log' && o.low).map(o => ({ s: o.s, half: 5, h: 2.1 }));
    const at = [...new Set(this.obs.map(o => o.s))].sort((a, b) => a - b); let k = 0;
    for (let i = 1; i < at.length; i++) { const s = (at[i] + at[i - 1]) / 2; if (at[i] - at[i - 1] < 30 || k++ % 3 === 1) continue; this.jumps.push({ s, half: 6.5, h: 1.5, pit: true });
      for (let q = Math.ceil((s - 4 + this.back) / RING); q <= (s + 4 + this.back) / RING; q++) for (let j = 0; j < SEG; j++) { const th = j / SEG * 2 * Math.PI, y = Math.sin(th), e = q * SEG + j; if (y < -.2 && this.rad[e] * -y > FLOOR - .05) this.rad[e] *= (FLOOR + 2.6) / FLOOR; } }
    this.jumps.sort((a, b) => a.s - b.s);
  }
  // The chase: a ring of light every hundred metres or so, set in the clear line, always between two obstacles.
  fuelLine(dice) { let last = 0; for (let s = 62; s < this.len - 60; s += 4) { if (s - last < (last ? 90 : 60) || (this.den ? nearHome(this, s, 7).some(o => !o.h.light && !o.h.hang) || this.doors.some(o => Math.abs(o.s - s) < 9) || this.vans.some(o => Math.abs(o.s - s) < 12) : this.obs.some(o => Math.abs(o.s - s) < 13))) continue; last = s; const [x, y] = this.mid(s), side = dice() < .5 ? -1 : 1; this.boosts.push({ s, x: x + side * (.5 + dice() * 1.3), y: y - .6 + dice() * 1.1, got: false }); } }
  // The jewel of a cave has a chamber of its own: the rock is hollowed out to one side, roomy enough to turn in, with a trail of glints leading there.
  // jewel: { s: how far along, a: which way (0 right, a quarter turn is up), deep, long }. In the furnished cave it lies in the bath.
  addJewel(k) {
    if (k.bath) { const o = this.home.find(o => o.k === 'bath'), c = this.mid(o.s); this.gem = { s: o.s, x: o.c[0], y: c[1] - FLOOR + 2.55, got: false }; return; }
    let s = this.len * k.s; if (this.obs.length && !k.keep) { const at = [...new Set(this.obs.filter(o => o.kind !== 'log').map(o => o.s))].filter(q => !this.obs.some(o => { const d = Math.abs(o.s - q); return d > 11 && d < (this.jungle ? 32 : 17); })).sort((a, b) => Math.abs(a - s) - Math.abs(b - s)); s = at[0] || s; this.obs = this.obs.filter(o => Math.abs(o.s - s) > 11); if (this.jumps) this.jumps = this.jumps.filter(o => Math.abs(o.s - s) > 14); } // it takes the place of one obstacle, so there is time to go and come back
    for (let i = 0; i < this.rings; i++) { const d = Math.abs(i * RING - this.back - s) / k.long; if (d >= 1) continue; const e = 1 - d * d; for (let j = 0; j < SEG; j++) { const t = Math.abs(Math.atan2(Math.sin(j / SEG * 6.28318 - k.a), Math.cos(j / SEG * 6.28318 - k.a))); if (t < 1.25) this.rad[i * SEG + j] += k.deep * e * (1 - (t / 1.25) ** 2); } }
    const w = this.wall(s, k.a) - 2.2, [mx, my] = this.mid(s); this.gem = { s, x: mx + Math.cos(k.a) * w, y: my + Math.sin(k.a) * w, got: false };
  }
  // Red boxes to fly through. The last one is hidden: it only shows when the player holds Focus.
  addNodes(k) { for (let i = 0; i < k; i++) { let s = this.len * (.22 + .24 * i); for (const o of this.obs) if (Math.abs(o.s - s) < 7) s = o.s + 9; if (i === k - 1) for (let d = 0, ok = 0; d < 60 && !ok; d++) for (const q of [s + d, s - d]) if (!ok && this.obs.every(o => q < o.s ? o.s - q > 7 : q - o.s > 15)) { s = q; ok = 1; } const [x, y] = this.mid(s), a = this.rnd() * 6.28, d = this.r * .36; this.nodes.push({ s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, hidden: i === k - 1, hit: false }); } }
  mid(s) {
    const e = Math.max(0, Math.min(1, s / 40)), f = e * e * (3 - 2 * e);
    let x = 0, y = 0;
    for (const w of this.wx) x += w.a * (Math.sin(w.k * s + w.ph) - Math.sin(w.ph));
    for (const w of this.wy) y += w.a * (Math.sin(w.k * s + w.ph) - Math.sin(w.ph));
    return [x * f, y * f];
  }
  slope(s) { const a = this.mid(s - .25), b = this.mid(s + .25); return [(b[0] - a[0]) * 2, (b[1] - a[1]) * 2]; }
  wall(s, th) { // distance from the centre line to the rock
    let u = (s + this.back) / RING, v = th / (2 * Math.PI) * SEG;
    v = ((v % SEG) + SEG) % SEG;
    const i = Math.max(0, Math.min(this.rings - 2, Math.floor(u))), j = Math.floor(v) % SEG, k = (j + 1) % SEG;
    u = Math.max(0, Math.min(1, u - i)); v -= Math.floor(v);
    const R = this.rad;
    return (R[i * SEG + j] * (1 - v) + R[i * SEG + k] * v) * (1 - u) + (R[(i + 1) * SEG + j] * (1 - v) + R[(i + 1) * SEG + k] * v) * u;
  }
  // Every solid is a tapered rod between a and b (local to its pivot), except gates, which are a wall with a hole.
  addObstacle(kind, s) {
    if (this.den && !this.vault) return furnish(this, kind, s);
    if (kind === 'rollers' || kind === 'trio') { // several in a row, each a beat behind the last
      const m = kind === 'trio' ? 3 : 2; let first; for (let i = 0; i < m; i++) { const z = s + (i - (m - 1) / 2) * 19; this.addObstacle('roller', z); const a = this.obs[this.obs.length - 1]; first ||= a; a.w = first.w; a.ph = first.ph + i * .85; } return; }
    if (kind === 'fan') { this.addObstacle('rotor', s); const a = this.obs[this.obs.length - 1]; a.w *= this.duct ? .42 : .8; this.fans = (this.fans || 0) + 1; if (this.duct && this.fans < 5) return; this.obs.push({ ...a, ph: a.ph + Math.PI / 2 }); return; }
    if (kind === 'drips' || kind === 'jaw') { // several pieces that belong together
      const [x, y] = this.mid(s), rnd = this.rnd, R = this.r;
      if (kind === 'drips') { const ph = rnd(), n = 4; for (let i = 0; i < n; i++) this.obs.push({ kind: 'drip', s: s + (i % 2) * 2.4, px: x + (i - 1.5) * R * .46 + (rnd() - .5) * .5, py: y, a: [0, 0, 0], b: [0, 2.3, 0], r0: .55, r1: .12, ph: ph + i * .37, w: .5 + rnd() * .08, top: R * 1.02, drop: R * 1.9 }); return; }
      const th = rnd() * 3.14, c = Math.cos(th), q = Math.sin(th), ph = rnd() * 6.28, w = 1.5 + rnd() * .5; for (const k of [-1, 1]) this.obs.push({ kind: 'jaw', s, px: x, py: y, a: [c * k * (R + 2.6), q * k * (R + 2.6), 0], b: [c * k * .25, q * k * .25, 0], r0: 1.5, r1: .2, ph, w, dx: c * k * R * .72, dy: q * k * R * .72 }); return; }
    if (kind === 'moon') { this.addObstacle('gate', s); const a = this.obs[this.obs.length - 1], h = this.rnd() * 6.28; a.hx = a.hy = 0; a.h = Math.max(a.h, 1.85); a.mx = Math.cos(h) * this.r * .4; a.my = Math.sin(h) * this.r * .4; a.w = .9 + this.rnd() * .4; return; } // an opening that will not keep still
    const rnd = this.rnd, R = this.r, [cx, cy] = this.mid(s), o = { kind, s, px: cx, py: cy, ph: rnd() * 6.28 };
    if (kind === 'needle') Object.assign(o, { kind: 'roller', size: 1.95, deep: 2.3, a: [0, 0, -.9], b: [0, 0, .9], r0: 1.95, r1: 1.95, lo: -1.15, hi: 1.15, w: .7 }); // a smaller wheel, rocking to and fro in the bottom of the tunnel. there is room to pass over it
    else if (kind === 'roller') { // a great stone wheel, taller than anything on the path, rolling from side to side across it between two carved posts
      const w = this.wall(s, 0), w2 = this.wall(s, Math.PI); this.obs.push({ kind: 'frame', s, px: cx, py: cy, x0: -w2 + .25, x1: w - .25, top: 1.5, a: [0, 0, 0], b: [0, 0, 0], r0: 0, r1: 0 });
      Object.assign(o, { a: [0, 0, -.9], b: [0, 0, .9], r0: ROLL, r1: ROLL, lo: ROLL + .9 - w2, hi: w - ROLL - .9, py: cy - FLOOR + ROLL, w: .82 + rnd() * .25 });
    } else if (kind === 'trunk') {
      const x = (rnd() < .5 ? -1 : 1) * (.7 + rnd() * 1.3), k = (rnd() - .5) * 1.6; Object.assign(o, { a: [x, -FLOOR - .4, 0], b: [x + k, R * 1.3, 0], r0: 1, r1: .62 });
    } else if (kind === 'fall') { // lava pouring from the roof into the lake
      const x = (rnd() < .5 ? -1 : 1) * R * (.2 + rnd() * .42); Object.assign(o, { a: [x, -R, 0], b: [x, R + .8, 0], r0: 1.05, r1: .8 });
    } else if (kind === 'log') {
      const low = this.logs = (this.logs || 0) + 1, y = low % 3 ? -1.75 : .5 + rnd() * .4, k = (rnd() - .5) * (low % 3 ? .5 : 1.4); Object.assign(o, { low: low % 3 > 0, a: [-R * 1.45, y - k, 0], b: [R * 1.45, y + k, 0], r0: .62, r1: .5 });
    } else if (kind === 'vine') {
      Object.assign(o, { py: cy + R + .7, a: [0, 0, 0], b: [0, -R * 1.5, 0], r0: .16, r1: .6, amp: .55, w: 1.7 + rnd() * .5 });
    } else if (kind === 'spike') {
      const th = (rnd() < .5 ? 1 : -1) * Math.PI / 2 + (rnd() - .5) * 1.9, c = Math.cos(th), q = Math.sin(th), len = R * (.95 + rnd() * .35);
      Object.assign(o, { a: [c * (R + .9), q * (R + .9), 0], b: [c * (R - len), q * (R - len), (rnd() - .5) * 1.2], r0: this.duct ? .5 : 1.15, r1: .16 });
    } else if (kind === 'column') {
      const th = Math.PI / 2 + (rnd() - .5) * 1.5, c = Math.cos(th), q = Math.sin(th), k = (rnd() < .5 ? -1 : 1) * (.3 + rnd() * 1.1), h = R + 1.1;
      Object.assign(o, { a: [c * h - q * k, q * h + c * k, 0], b: [-c * h - q * k, -q * h + c * k, 0], r0: this.duct ? .36 : .7, r1: this.duct ? .36 : .7 });
    } else if (kind === 'swing') {
      Object.assign(o, { py: cy + R + .5, a: [0, 0, 0], b: [0, -R * 1.45, 0], r0: .28, r1: .85, amp: .62, w: 1.5 + rnd() * .5 });
    } else if (kind === 'rotor') {
      Object.assign(o, { a: [0, -R - (this.duct ? 0 : .7), 0], b: [0, R + (this.duct ? 0 : .7), 0], r0: this.duct ? .22 : .5, r1: this.duct ? .22 : .5, w: (rnd() < .5 ? -1 : 1) * (.8 + rnd() * .4) });
    } else if (kind === 'boulder') {
      const th = rnd() * 3.14;
      Object.assign(o, { a: [0, 0, 0], b: [0, 0, .01], r0: 1.35, r1: 1.35, mx: Math.cos(th) * R * .62, my: Math.sin(th) * R * .62, w: 1.2 + rnd() * .5 });
    } else if (kind === 'gate') {
      const th = rnd() * 6.28, h = (this.duct || this.endless ? 2.1 : 1.7) + rnd() * .25, k = (R - h - .25) * Math.sqrt(rnd()) * (this.duct ? .7 : 1);
      Object.assign(o, { hx: Math.cos(th) * k, hy: Math.sin(th) * k, h });
    }
    this.obs.push(o);
  }
  // Where an obstacle is at time t: pivot x, pivot y, angle.
  pose(o, t) {
    if (o.kind === 'slab') return [o.px + o.side * o.of.gap, o.py, 0];
    if (o.kind === 'roller') { const k = .5 + .5 * Math.sin(o.w * t + o.ph + .3 * Math.sin(2 * (o.w * t + o.ph))), x = o.lo + (o.hi - o.lo) * k; return [o.px + x, o.deep ? o.py - Math.sqrt(o.deep * o.deep - x * x) : o.py, -x / (o.size || ROLL)]; }
    if (o.kind === 'swing' || o.kind === 'vine') return [o.px, o.py, o.amp * Math.sin(o.w * t + o.ph)];
    if (o.kind === 'rotor') return [o.px, o.py, o.w * t + o.ph];
    if (o.kind === 'boulder') { const q = Math.sin(o.w * t + o.ph); return [o.px + o.mx * q, o.py + o.my * q, 0]; }
    if (o.kind === 'gate' && o.w) { const q = Math.sin(o.w * t + o.ph); return [o.px + o.mx * q, o.py + o.my * q, 0]; }
    if (o.kind === 'jaw') { const q = .5 + .5 * Math.sin(o.w * t + o.ph); return [o.px + o.dx * q, o.py + o.dy * q, 0]; }
    if (o.kind === 'drip') { const u = (((o.w * t + o.ph) % 1) + 1) % 1, k = Math.max(0, (u - .3) / .7); return [o.px, o.py + o.top - k * k * o.drop, 0]; } // it swells, lets go, and falls
    return [o.px, o.py, 0];
  }
  rod(o, t) {
    const [x, y, g] = this.pose(o, t), c = Math.cos(g), q = Math.sin(g), f = p => [x + c * p[0] - q * p[1], y + q * p[0] + c * p[1], -o.s + p[2]];
    return [f(o.a), f(o.b)];
  }
  hop(c) { if (!c.jump) return 0; const u = Math.max(0, Math.min(1, (c.s - c.jump.a) / (c.jump.b - c.jump.a))); return 4 * u * (1 - u) * c.jump.h; }
  preyAt(f) { const c = f.prey, [x, y] = this.mid(c.s); return [x + c.x, y - FLOOR + 1.35 + this.hop(c), -c.s]; } // the middle of its body
  target(t) {
    const [x, y] = this.mid(this.len);
    return [x + this.sway * Math.sin(t * .9), y + this.sway * .5 * Math.sin(t * 1.3)];
  }
  windAt(t) {
    if (!this.wind) return [0, 0];
    const g = Math.max(0, Math.sin(t * .8 + this.windPh)), d = Math.floor((t * .8 + this.windPh) / (2 * Math.PI)) * 2.4;
    return [Math.cos(d) * g * this.wind, Math.sin(d) * g * this.wind * .6];
  }
  // How thick an obstacle is at a share u of its length, as drawn: its lumps at their thinnest, and its last stretch narrowing to a point.
  thick(o, u) {
    if (o.kind === 'boulder') return o.r0 * .88; const rows = o.kind === 'spike' || o.kind === 'jaw' ? 8 : 12, k = Math.min(1, (1 - u) * rows), r = o.r0 + (o.r1 - o.r0) * Math.min(u, 1 - 1 / rows);
    return .85 * r * k;
  }
  hits(x, y, s, t, m = HIT) {
    const [cx, cy] = this.mid(s), dx = x - cx, dy = y - cy;
    if (Math.hypot(dx, dy) + m > this.wall(s, Math.atan2(dy, dx))) return 'wall';
    if (this.den) { const k = homeHit(this, x, y, s, m); if (k || !this.vault) return k; }
    for (const o of this.obs) {
      if (o.gone || Math.abs(o.s - s) > 2.6) continue;
      if (o.kind === 'gate') {
        const p = o.w ? this.pose(o, t) : [o.px, o.py]; if (Math.abs(o.s - s) < .3 && Math.hypot(x - p[0] - o.hx, y - p[1] - o.hy) + m > o.h + .13) return 'gate'; // the ragged rim starts this far out
        continue;
      }
      if (o.kind === 'roller') { const p = this.pose(o, t), d = Math.hypot(x - p[0], y - p[1]); if (Math.abs(o.s - s) < .92 && d < (o.size || ROLL) * .97 + m && d + m > EYE + .02) return 'roller'; continue; }
      if (o.kind === 'slab') { if (Math.abs(o.s - s) < .4 + m && (x - o.px) * o.side + m > o.of.gap) return 'slab'; continue; }
      if (o.kind === 'frame') { if (Math.abs(o.s - s) < .42 + m && y < o.py + o.top && (x < o.px + o.x0 + .42 + m || x > o.px + o.x1 - .42 - m)) return 'frame'; continue; }
      const [a, b] = this.rod(o, t), ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [x - a[0], y - a[1], -s - a[2]];
      const u = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
      if (Math.hypot(ap[0] - ab[0] * u, ap[1] - ab[1] * u, ap[2] - ab[2] * u) < this.thick(o, u) + m) return o.kind;
    }
    return null;
  }
}

// The jaguar: it stares, bolts, picks the open side of every stone or dives through its eye, leaps logs and pits,
// and springs away if you reach it out of line. Like every big cat it is a sprinter: it starts faster than it can keep up.
function flee(L, f, dt) {
  const c = f.prey, C = L.chase, gap = c.s - f.s;
  if (c.wait > 0) { if ((c.wait -= dt) <= 0) c.bolt = true; return; }
  const next = L.obs.find(o => o.kind !== 'log' && o.kind !== 'frame' && o.s > c.s + .5 && o.s < c.s + 36), wl = L.wall(c.s, Math.PI) - 1.1, wr = L.wall(c.s, 0) - 1.1; c.eye = null;
  c.want = 2.4 * Math.sin(c.s * .045 + 1) + 1 * Math.sin(c.s * .11);
  if (next) {
    const at = f.t + (next.s - c.s) / Math.max(20, c.v);
    if (next.kind === 'roller') { const x = L.pose(next, at)[0] - next.px; if (next.dive === undefined && next.s - c.s < 22) next.dive = Math.abs(x) < 1.25; if (next.dive) { c.want = x; c.eye = next; } else c.want = x > 0 ? x - ROLL - 1.35 : x + ROLL + 1.35; }
    else { const x = next.kind === 'vine' ? -next.b[1] * Math.sin(L.pose(next, at)[2]) : next.a[0]; c.want = x > 0 ? x - 2.9 : x + 2.9; }
  }
  c.want = Math.max(-wl, Math.min(wr, c.want));
  if (c.jump && c.s > c.jump.b) c.jump = null;
  if (!c.jump) { if (c.eye && c.eye.s - c.s < 9) c.jump = { a: c.s, b: c.eye.s + 9, h: 1.5 }; else { const j = L.jumps.find(j => c.s > j.s - j.half - .8 && c.s < j.s - 2); if (j) c.jump = { a: c.s, b: j.s + j.half, h: j.h }; } }
  // Its wind: when you are close it finds another gear, until it has none left. It gets a little back whenever you drop away.
  const scare = Math.max(0, Math.min(1, (20 - gap) / 9)); c.wind = Math.max(0, Math.min(1, (c.wind ?? 1) + dt * (scare > 0 ? -scare / 5.5 : .012))); c.leap = Math.max(0, c.leap - dt); c.run = (c.run || 0) + dt;
  const v = Math.max(c.run < 3 ? f.v + 5 : 0, C.v + 1.5 - 3.5 * c.s / L.len + 5 * Math.exp(-c.run / 1.2) + 12.5 * scare * Math.min(1, c.wind * 5) - Math.max(0, Math.min(1, (gap - 21) / 14)) * Math.max(0, C.v + 1.5 - 3.5 * c.s / L.len - 32.6) + (c.leap > 0 ? 12 : 0)); c.v += (v - c.v) * Math.min(1, dt * (c.run < 3 ? 7 : 4));
  c.ax = Math.max(-130, Math.min(130, (c.want - c.x) * 80 - c.vx * 14)); c.vx += c.ax * dt; c.x += c.vx * dt; c.s += c.v * dt;
  if (gap < 2.8 && !(c.leap > 0)) { const p = L.preyAt(f); if (Math.abs(f.x - p[0]) < 1.6 && Math.abs(f.y - p[1]) < 1.9) f.end = 'won'; else if (gap < .4) { c.leap = 1.1; if (!c.jump) c.jump = { a: c.s, b: c.s + 24, h: 1.8 }; f.slipped = true; } }
  if (!f.end && gap > C.lost) f.end = 'away'; if (!f.end && c.s >= L.len) f.end = 'river';
}
// What the barrel gave it. It leaves at v0, holds that, then settles to the speed of the mission so gently that it never feels like a brake.
function launchOf(L) { const v = L.speed; return L.sky ? { v0: 128, hold: .8, T: 5 } : L.road ? { v0: 118, hold: .6, T: 3.6 } : L.mission || L.aims ? { v0: v * 2.3, hold: .7, T: L.near_ ? 3.6 : 5 } : L.den ? { v0: 62, hold: .3, T: 3 } : L.chase ? { v0: 88, hold: .4, T: 3.2 } : L.r < 3.5 ? { v0: 66, hold: .4, T: 3.2 } : { v0: 84, hold: .5, T: 3.8 }; }
const extraOf = (L, k = launchOf(L)) => (k.v0 - L.speed) * (k.hold + k.T) / 2; // how much further it gets than it would have
function thrown(L, f, m, v, dt) { const k = f.kick; if (!k) return; k.t += dt; const x = Math.max(0, Math.min(1, (k.t - k.hold) / (k.T - k.hold))), u = 1 - x * x * (3 - 2 * x); if (u <= 0) { f.kick = null; return; } m.v = Math.max(m.v, v + (k.v0 - v) * u); m.b = Math.max(m.b || 0, Math.min(1, u * 1.3)); }
const BOOST = 1.5; // seconds one boost lasts; three can be carried
const newFlight = L => ({ ...(L.chase && { prey: { s: L.chase.lead, v: 0, x: 0, vx: 0, ax: 0, leap: 0, jump: null, eye: null, want: 0, wait: WAIT, next: 0, nextDoor: 0 } }), x: 0, y: 0, s: 0, vx: 0, vy: 0, v: L.speed * .5, t: 0, fuel: 1, flare: 0, boost: L.chase || L.road ? 1 : 2, burn: 0, b: 0, end: null });

// The next rocket of a chase takes over where the last one fell, a little way behind the jaguar, which is as tired as it was.
function follow(L, f, prey) {
  if (L.den) { let s = Math.max(3, prey.s - 25); for (let k = 0; k < 14 && (L.doors.some(o => o.s > s - 1 && o.s < s + 9) || L.vans.some(o => o.s > s - 3 && o.s < s + 14) || nearHome(L, s + 5, 6).some(o => !o.h.light && !o.h.hang)); k++) s = Math.max(3, s - 2); Object.assign(f, { s, prey, v: L.speed }); if (prey.st === 'peek') prey.st = 'run'; Object.assign(prey, { leap: 0, arm: Math.max(prey.arm || 0, 2.5) }); [f.x, f.y] = L.mid(s); return; }
  let s = Math.max(3, prey.s - 27); for (let k = 0; k < 9 && L.obs.some(o => o.s > s - 1 && o.s < s + 12); k++) s = Math.max(3, s - 3);
  Object.assign(f, { s, prey, v: L.speed }); Object.assign(prey, { leap: 0, run: 0 }); [f.x, f.y] = L.mid(s);
}

// Advance one tick. input: x, y in -1..1 and flare (Focus held) true/false. Sets f.end to 'won' or to what was hit.
function fly(L, f, input, dt) {
  if (L.fly) return L.fly(f, input, dt);
  const pace = L.vault ? vaultPace(f.s) : L.speed * (1 + (L.rush || 0) * Math.max(0, Math.min(1, (f.s - 125) / 130))), lat = L.vault ? 6 + .42 * pace : L.lat;
  const burning = input.flare && f.fuel > 0 && !f.dry;
  f.fuel = burning ? Math.max(0, f.fuel - dt / (1.6 * (f.longer || 1))) : Math.min(1, f.fuel + dt / 6);
  if (f.fuel === 0) f.dry = true; else if (f.fuel > .2 || !input.flare) f.dry = false;
  f.flare += ((burning ? 1 : 0) - f.flare) * Math.min(1, dt * 7);
  if (L.chase && f.t < WAIT + .25) input.boost = false;
  if (input.boost) { input.boost = false; if (f.boost > 0 && f.burn < .2) { f.boost--; f.burn = BOOST * (f.further || 1); f.fired = true; } }
  f.burn = Math.max(0, f.burn - dt); f.b += ((f.burn > 0 ? 1 : 0) - f.b) * Math.min(1, dt * 8);
  f.v += (pace * (1 + .6 * f.b) - f.v) * Math.min(1, dt * (L.rift ? .9 + 3 * f.b : L.mouth && f.s < 45 ? 1.1 + 3 * f.b : 2.5 + 3 * f.b)); thrown(L, f, f, pace, dt); if (L.chase && !f.hot && f.t < WAIT + .25) f.v = Math.min(f.v, 5); // it waits on its flame while the jaguar stares back
  const m = Math.hypot(input.x, input.y), k = m > 1 ? 1 / m : 1, e = Math.min(1, dt * (L.rift ? 4.5 : 7));
  f.vx += (input.x * k * lat - f.vx) * e; f.vy += (input.y * k * lat - f.vy) * e;
  const c = L.slope(f.s), w = L.windAt(f.t);
  f.x += (f.vx + c[0] * f.v * L.assist + w[0]) * dt;
  f.y += (f.vy + c[1] * f.v * L.assist + w[1]) * dt;
  f.s += f.v * dt; f.t += dt;
  for (const q of L.boosts) if (!q.got && Math.abs(q.s - f.s) < .7 && Math.hypot(q.x - f.x, q.y - f.y) < (L.chase ? 2.1 : 1.45)) { q.got = true; q.t = 0; f.boost = Math.min(3, f.boost + 1); f.picked = true; }
  for (const q of L.nodes) if (!q.hit && Math.abs(q.s - f.s) < .6 && Math.hypot(q.x - f.x, q.y - f.y) < 2.2) { q.hit = true; f.got = q; }
  { const q = L.gem; if (q && !q.got && Math.abs(q.s - f.s) < .8 && Math.hypot(q.x - f.x, q.y - f.y) < 2) { q.got = true; q.t = 0; f.gem = true; } }
  if (L.chase || L.course) for (const o of L.obs) if (o.kind === 'roller' && f.s > o.s && f.s - f.v * dt <= o.s && Math.hypot(f.x - L.pose(o, f.t)[0], f.y - L.pose(o, f.t)[1]) < EYE) { f.boost = Math.min(3, f.boost + 1); f.eye = true; } // through the hole in a roller: another boost
  if (L.course && !f.told_ && f.s > 22) { f.told_ = true; f.said = 'Thread the needle for a boost, or fly over it.'; } if (L.rush && !f.tight_ && f.s > 126) { f.tight_ = true; f.said = 'The tunnel narrows here.'; }
  if (L.hall) { hallStep(L, f, dt); if (f.end) return; }
  if (f.prey) (L.den ? bolt : flee)(L, f, dt); if (f.end || f.kill) return; if (L.den) { brush(L, f); gang(L, f, dt); if (L.vault) vaultStep(L, f, dt); if (f.end) return; }
  if (L.endless && f.s >= L.len + (L.on && !L.rift ? RIFT.out : -.8)) f.end = 'through'; else if (L.on && f.s >= L.len - .8 && !L.rift) f.end = null; else if (f.s >= L.len - .8) {
    const g = L.target(f.t);
    f.end = Math.hypot(f.x - g[0], f.y - g[1]) < L.goal ? (L.nodes.every(q => q.hit || q.hidden) ? 'won' : 'undone') : 'missed';
  } else {
    if (L.rift || f.s < 0) { // inside a pattern, or not yet in the tunnel behind it: nothing to strike. Far from the middle a soft spring leads the rocket back
      const q = L.mid(f.s), dx = f.x - q[0], dy = f.y - q[1], d = Math.hypot(dx, dy), over = d - ((L.rift ? L.room ?? RIFT.room : 3) - 2); if (over > 0) { f.vx -= dx / d * over * 24 * dt; f.vy -= dy / d * over * 24 * dt; } f.end = null; return;
    }
    f.end = L.hits(f.x, f.y, f.s, f.t);
    if (f.safe > 0) { // just relaunched: walls only turn it aside, and everything else is flown through
      f.safe = Math.max(0, f.safe - dt); if (f.end === 'wall') { const q = L.mid(f.s), dx = f.x - q[0], dy = f.y - q[1], d = Math.hypot(dx, dy) || 1, over = d + HIT - L.wall(f.s, Math.atan2(dy, dx)) + .02; f.x -= dx / d * over; f.y -= dy / d * over; } else if (f.end && !f.safe) f.safe = .1; f.end = null; return;
    }
    if (f.end === 'wall' && L.hell && f.y - L.mid(f.s)[1] < -L.r * .74 + .9) f.end = 'lava'; f.rub = Math.max(0, (f.rub || 0) - dt * .4);
    if (f.end === 'wall' && (L.duct || L.jungle || L.den || L.endless || (L.hall && f.s > L.hall.from - 10) || (L.jewel && Math.abs(f.s - L.gem.s) < L.jewel.long)) && f.rub < .8) { // sheet metal: a brush scrapes and throws sparks, only grinding along it kills
      f.end = null; f.rub += dt * (L.endless ? 1.1 : 1.4); if (L.jungle) f.v *= Math.exp(-dt * 1.1); /* leaves drag */ const q = L.mid(f.s), dx = f.x - q[0], dy = f.y - q[1], d = Math.hypot(dx, dy) || 1, over = d + HIT - L.wall(f.s, Math.atan2(dy, dx)) + .01; f.x -= dx / d * over; f.y -= dy / d * over;
      const out = Math.max(0, (f.vx * dx + f.vy * dy) / d); f.vx -= dx / d * out * 1.25; f.vy -= dy / d * out * 1.25; f.scrape = [dx / d, dy / d]; if (L.hits(f.x, f.y, f.s, f.t) === 'wall') f.end = 'wall';
    }
    if (!f.end) for (const o of L.obs) if (o !== f.near && Math.abs(o.s - f.s) < .35) { const k = L.hits(f.x, f.y, f.s, f.t, HIT + .38); if (k && k !== 'wall') { f.near = o; f.whisk = true; } break; } // that was close
  }
}
if (typeof module !== 'undefined') module.exports = { Level, LEVELS, fly, flee, follow, newFlight, HIT };
