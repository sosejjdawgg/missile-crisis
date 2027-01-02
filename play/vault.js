// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// Under the mountain: the second half of the finale. A drilled hole, a guarded bunker, a bore hole a very long way down, and the reactor.
// Rules first, then the lights. The guards and their crates are borrowed from den.js.
const VAULT = { hole: 82, hall: 116, drop: 432, shaft: 468, room: 926, len: 990 }; // where each part begins
const vaultRound = s => s < 100 ? smooth(VAULT.hall, VAULT.hole, s) : smooth(VAULT.drop, VAULT.shaft, s); // 1 in the round parts, 0 in the square ones
const GUARDS = [152, 212, 292, 356]; // the guard rooms, where the passage widens
const vaultWide = s => { let w = 3.9; for (const g of GUARDS) w += 2.5 * smooth(19, 9, Math.abs(s - g)); return w; };
const vaultTall = s => { let h = 2.7; for (const g of GUARDS) h += 1.5 * smooth(19, 9, Math.abs(s - g)); return h; };
const vaultPipe = s => { if (s < 200) return 3.1; const c = VAULT.len - 24, q = (s - c) / 45; return Math.max(4.4, Math.abs(q) < 1 ? 18 * Math.sqrt(1 - q * q) : 0); }; // the shaft, and the round hall at the bottom of it
const vaultPace = s => s < VAULT.drop ? 27 + 2 * s / VAULT.drop : 29 + 15 * smooth(VAULT.drop, VAULT.drop + 230, s);
function vaultRad(s, th, slow, seam) {
  const c = Math.abs(Math.cos(th)), q = Math.sin(th), k = vaultRound(s), box = Math.min(vaultWide(s) / Math.max(.01, c), (q < 0 ? FLOOR : vaultTall(s)) / Math.max(.01, Math.abs(q))) * seam;
  return box * (1 - k) + vaultPipe(s) * (s < 200 ? 1 + slow * .7 : seam) * k;
}
function vaultFill(L) {
  const r = L.rnd, q = (a, b) => a + (b - a) * r(), add = (k, s, x, yaw = q(0, 6.28), up) => piece(L, k, s, x, yaw, up), man = (s, x) => L.foes.push({ s, x, kind: 'gun', st: 'idle', t: q(.03, .2), fire: 0, n: 0, wait: 0, id: 40 + L.foes.length }); let d = 1;
  GUARDS.forEach((g, i) => { d = -d; add('post', g - 8, d * 2.5, 0); add('rack', g - 2, -d * 5.4, d * 1.57); add('rack', g + .8, -d * 5.4, d * 1.57); add('console', g + 3, d * 4.6, -d * 1.57); add('crate', g - 3, d * 4.4); add('crate', g - 3.1, d * 4.3, .3, .95); add('drum', g + 7, d * 3.4, 0); add('drum', g + 8, d * 4.3, 0); add('crate', g + 6, -d * 3.2, .2); add('bulb', g, 0, 0, vaultTall(g) - .95); man(g - 1, d * 3.6); man(g + 6, -d * 4.2); if (i) man(g + 10, d * 2.6); });
  L.slabs = []; for (const s of [182, 254, 326, 400]) { const o = { s, gap: 5, near: false }; L.slabs.push(o); const [px, py] = L.mid(s); for (const side of [-1, 1]) L.obs.push({ kind: 'slab', s, side, px, py, of: o, wide: 2.6, a: [side * 2.6, -FLOOR, 0], b: [side * 2.6, 3, 0], r0: 2.4, r1: 2.4, ph: 0 }); }
  const R0 = L.r, at = (k, s) => { L.addObstacle(k, s); return L.obs[L.obs.length - 1]; }; at('gate', 462);
  { const o = at('rotor', 512); o.w = Math.sign(o.w) * .55; } at('column', 552); at('gate', 594); at('swing', 636); at('rotor', 684).w *= .5; { const o = at('gate', 728); o.w = .9; o.mx = 1; o.my = .5; o.hx = o.hy = 0; } at('column', 770); at('rotor', 822).w *= .75; at('gate', 872);
  { const [px, py] = L.mid(948); L.obs.push({ kind: 'rotor', s: 948, px, py, ph: 1, a: [-14.5, 0, 0], b: [14.5, 0, 0], r0: .62, r1: .62, w: .5 }); } L.r = R0;
}
// Every tick: blast doors that start to close when they hear you, never quite far enough.
const SLAB = 1.42; // half the space that is left
function vaultStep(L, f, dt) {
  for (const o of L.slabs) { const d = o.s - f.s; if (!o.near && d < 88 && d > 0) { o.near = true; L.ev.push(['horn', .7]); if (!L.shutting) { L.shutting = true; f.said = 'The blast doors are closing. Take the middle.'; } } if (o.near && o.gap > SLAB) { o.gap = Math.max(SLAB, o.gap - dt * 1.35); if (o.gap === SLAB) L.ev.push(['slam', 1, [f.x, f.y, -o.s]]); } }
  if (f.s > VAULT.drop - 12 && !L.dropped) { L.dropped = true; f.said = 'The bore hole. Straight down.'; } if (f.s > VAULT.room - 30 && !L.arrived) { L.arrived = true; f.said = 'The reactor. Go into the light.'; }
}
const vaultMarks = [0, 122, 236, 340, 446, 566, 700, 846]; // where the next rocket takes over

// ---- the lights. put(x, y, z, light, size); 10 more is red, 20 more is gold.
function vaultLights(L, f, t, put, heat) {
  const s0 = f.s, z1 = s0 + 104; let n = 0;
  for (let s = Math.ceil((s0 - 4) / 11) * 11; s < z1; s += 11) { const c = L.mid(s), d = s - s0, far = .75 + Math.max(0, d) / 60, on = smooth(104, 86, d); n++;
    if (s > VAULT.hall && s < VAULT.drop) { // strip lamps along the roof, and an alarm turning on every other one
      const y = vaultTall(s) - .14, k = Math.round(s / 11), bad = (k * 7) % 5 === 1 ? (Math.sin(t * 31 + k) > .2 ? .3 : 1) : 1; for (let i = 0; i < 34; i++) put(c[0] + (i / 33 - .5) * 2.6, c[1] + y, -s + ((i % 2) - .5) * .16, 1.2 * on * bad, .8 * far);
      if (k % 2) { const a = t * 5.5 + k, x = c[0] + (k % 4 === 1 ? 1 : -1) * (vaultWide(s) - .25), y2 = c[1] + 1.5; for (let i = 0; i < 26; i++) { const b = i * 2.399, u = 1 - i / 13, w = Math.sqrt(1 - u * u) * .2; put(x + Math.cos(b) * w, y2 + u * .2, -s + Math.sin(b) * w, 10 + (.5 + .9 * Math.max(0, Math.cos(a))) * on, .8 * far); } for (let i = 0; i < 46; i++) { const u = i / 46, w = vaultWide(s) * 1.7 * u, b = a + (((i * 7) % 11) / 11 - .5) * .34; put(x - Math.sign(x - c[0]) * Math.abs(Math.cos(b)) * w, y2 + Math.sin(i) * .12 * u, -s + Math.sin(b) * w, 10 + .5 * (1 - u) * on, .7 * far); } } }
    else if (s > VAULT.shaft - 14 && s < VAULT.room - 8) { // hoops of light down the bore hole, a pulse running ahead of you
      const p = Math.pow(.5 + .5 * Math.sin(s * .075 - t * 7), 4), red = Math.round(s / 11) % 4 === 0, w = vaultPipe(s) - .1, m = 84; for (let i = 0; i < m; i++) { const a = i / m * 6.283; if (!red && (i % 21) > 15) continue; put(c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, -s, (red ? 10 : 0) + (.42 + 1.05 * p) * on, .7 * far); } }
  }
  for (const o of L.slabs) { const d = o.s - s0; if (d < -1 || d > 88) continue; const c = L.mid(o.s), far = .8 + d / 50, beat = .6 + .4 * Math.sin(t * 12); for (const sd of [-1, 1]) for (let i = 0; i < 54; i++) { const y = -FLOOR + i / 53 * (FLOOR + vaultTall(o.s)); put(c[0] + sd * (o.gap + .06), c[1] + y, -o.s + .5, (o.near ? 10 + 1.35 * beat : .9), .85 * far); } }
  // what is in the way of a fast rocket is edged in red from far off
  for (const o of L.obs) { const d = o.s - s0; if (d < -1 || d > 96 || o.kind === 'gate' || o.kind === 'slab' || !o.a) continue; const [a, b] = L.rod(o, f.t), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.min(120, Math.round(l * 6)), far = .75 + Math.max(0, d) / 55, on = smooth(96, 82, d); for (let i = 0; i < m; i++) { const u = (i + .5) / m, w = (o.r0 + (o.r1 - o.r0) * u) * (i % 2 ? .8 : -.8), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; put(a[0] + (b[0] - a[0]) * u + nx * w, a[1] + (b[1] - a[1]) * u + ny * w, a[2] + o.r0 * .7 + .1, 10 + (.75 + .35 * Math.sin(t * 9 + i * .4)) * on, .75 * far); } }
  if (s0 > VAULT.room - 175) reactor(L, f, t, put, heat);
}
// The heart of it: a small gold sun, held in three turning rings, in a cage of light. heat: how far gone it is once hit.
function reactor(L, f, t, put, heat) {
  const [cx, cy] = L.mid(L.len), z = -L.len, on = smooth(VAULT.room - 175, VAULT.room - 120, f.s), R = 2.7 * (1 + .05 * Math.sin(t * 6)) + heat * 7, wild = 1 + heat * 5;
  for (let i = 0; i < 1500; i++) { const u = 1 - (i + .5) / 750, a = i * 2.399 + t * (.7 + .5 * Math.sin(u * 5)) * wild, w = Math.sqrt(1 - u * u), g = .5 + .5 * Math.sin(u * 9 + t * 5 + Math.sin(a * 3) * 2), q = R * (1 + .09 * g + heat * .3 * Math.sin(i * 7.7 + t * 30)); put(cx + Math.cos(a) * w * q, cy + u * q, z + Math.sin(a) * w * q, 20 + (.75 + .8 * g + heat) * on, 1.05); }
  for (let k = 0; k < 3; k++) { const w = [4.6, 6.4, 8.6][k] * (1 + heat * .5), a0 = t * [1.1, -.8, .5][k] * wild, ca = Math.cos(a0), sa = Math.sin(a0); for (let i = 0; i < 230; i++) { const a = i / 230 * 6.283, x = Math.cos(a) * w, y = Math.sin(a) * w * ca, zz = Math.sin(a) * w * sa, run = Math.pow(.5 + .5 * Math.cos(a * 2 - t * 9 * (k % 2 ? -1 : 1)), 8); const o = k === 1 ? [y, x] : [x, y]; put(cx + o[0], cy + o[1], z + zz, 20 + (.4 + 1.2 * run + heat) * on, .9); } }
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .39, x = cx + Math.cos(a) * 13.4, y = cy + Math.sin(a) * 13.4; for (let i = 0; i < 60; i++) { const u = i / 60, zz = z + 34 - u * 44, w = Math.min(1, vaultPipe(-zz) / 18); put(cx + (x - cx) * w, cy + (y - cy) * w, zz, (.3 + 1.1 * Math.pow(.5 + .5 * Math.sin(u * 12 - t * 8 + k), 6)) * on, .85); } } // coolant, running down the walls
  for (let i = 0; i < 150; i++) { const u = ((i * .618 + t * .9 * wild) % 1), a = i * 2.399, w = 12 * (1 - u) + 2.6, c = Math.cos(a + u * 4), q = Math.sin(a + u * 4); put(cx + c * w, cy + q * w, z + 8 * Math.sin(i) * (1 - u), 20 + 1.1 * u * on, .7); } // sparks falling into it
}
