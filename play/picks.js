// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// What hangs in the fractal stages of the endless run: two icons side by side, a repair and an upgrade. Fly into one, or pass over or under both.
const PICK = {
  s: 150, x: 2.9, r: 1.95, size: 1.55, // how far into the stage they hang, how far to each side, how near is near enough, how big they are
  kinds: {
    repair: { name: 'Repaired', hue: 5 }, decoy: { name: 'Decoy', hue: 2 }, shield: { name: 'Shield', hue: 2 }, shield2: { name: 'Stronger shield', hue: 2 }, shield3: { name: 'Reflecting shield', hue: 2 },
    squad: { name: 'Mini Squadron', hue: 2 }, rise: { name: 'Resurrection', hue: 2 }, focus: { name: 'Longer Focus', hue: 2 }, boost: { name: 'Longer boost', hue: 2 },
  },
  // the upgrades still worth having, in an order drawn from the run
  offer(gear, mods, r) {
    const own = gear.own, l = []; if (!gear.on.has('decoy')) l.push('decoy'); if (!gear.on.has('shield')) l.push('shield'); else if (own.shield < 3) l.push('shield' + (own.shield + 1)); if (!gear.on.has('squad')) l.push('squad'); if (!gear.on.has('rise') || gear.risen) l.push('rise'); if (!mods.focus) l.push('focus'); if (!mods.boost) l.push('boost');
    return ['repair', ...(l.length ? [l[Math.floor(r() * l.length)]] : [])];
  },
  // the pictures: is this point, from -1 to 1 each way, part of it?
  rocket(x, y) { const a = Math.abs(x); return y > .3 ? y < .95 && a < .24 * Math.sqrt(Math.max(0, 1 - ((y - .3) / .65) ** 2)) : y > -.5 ? a < .24 || (y < -.12 && a < .24 + (-.12 - y) * .85) : y > -.95 && a < .15 * (1 - (-.5 - y) / .5) && y < -.58; },
  plate(x, y, k = 1) { const a = Math.abs(x) / k, b = y / k; return b < .82 - .16 * Math.sin(Math.min(1, a / .74) * 3.1416) * .6 && a < (b > .05 ? .74 : .74 * Math.sqrt(Math.max(0, 1 - ((b - .05) / .98) ** 2))); },
  in: {
    repair(x, y) { const u = (x - y) * .7071, v = (x + y) * .7071; return Math.abs(u) < .17 && v > -.55 && v < .5 || Math.hypot(u, v - .62) < .42 && !(Math.abs(u) < .17 && v > .58) || Math.hypot(u, v + .66) < .31 && Math.hypot(u, v + .66) > .13; },
    decoy(x, y) { const P = PICK, a = x - .42; return P.rocket((x + .42) * 1.15, y * 1.05) || P.rocket(a * 1.15, y * 1.05) && !P.rocket(a * 1.15 * 1.75, y * 1.05 * 1.16 - .02) && (y * 6 + 60) % 2 < 1.35; },
    shield(x, y) { return PICK.plate(x, y) && (!PICK.plate(x, y, .8) || PICK.plate(x, y, .62) && x < 0); },
    shield2(x, y) { return PICK.plate(x, y) && !(PICK.plate(x, y, .82) && !(Math.abs(x) < .13 && Math.abs(y) < .42 || Math.abs(y) < .13 && Math.abs(x) < .42)); },
    shield3(x, y) { const a = Math.abs(x), b = Math.abs(y); return PICK.plate(x * 1.5 + .45, y * 1.15) && !PICK.plate(x * 1.5 + .45, y * 1.15, .74) || x > .2 && (Math.abs(b - (x - .2) * .8) < .09 && x < .95 || x > .68 && x < .95 && b > .3 && b < .62); },
    squad(x, y) { const k = 1.75; return [[0, .42], [-.56, -.36], [.56, -.36]].some(([a, b]) => PICK.rocket((x - a) * k * .8, (y - b) * k)); },
    rise(x, y) { const a = Math.abs(x), w = (a - .24) / .74, top = .12 + .55 * Math.sqrt(Math.max(0, w)); return PICK.rocket(x * 1.15, y * 1.15 + .12) || w > 0 && w < 1 && y < top && y > top - .62 * (1 - w * .55) + .1 * Math.abs(Math.sin(w * 9.4)) || Math.abs(Math.hypot(x / .34, (y - .98) / .1) - 1) < .3; },
    focus(x, y) { const d = Math.hypot(x, y); return d < .9 && d > .72 || Math.abs(x) < .07 && y > -.06 && y < .58 || Math.abs(y) < .07 && x > -.06 && x < .42; },
    boost(x, y) { const a = Math.abs(x); return a < .68 && [.72, .14, -.44].some(t => y < t - a * .8 && y > t - a * .8 - .3); },
  },
  dots(k) { const q = (this.made ||= {})[k]; if (q) return q; const o = [], f = this.in[k]; for (let j = 0, y = -1.08; y < 1.1; y += .068, j++) for (let x = -1.05 + (j % 2) * .039; x < 1.05; x += .078) if (f(x, y)) { const edge = !f(x - .08, y) || !f(x + .08, y) || !f(x, y - .08) || !f(x, y + .08); o.push([x, y, edge ? 1 : .62]); } return this.made[k] = o; },
  // Far away they seem nearer than they are, so that they can be read in time. At the rocket they are where they look to be.
  at(s, fs) { const d = s - fs; return fs + (d > 0 ? d / (1 + d / 30) : d); },
  // paint one. p: its middle, k: its size, l: how bright, t: the time
  paint(put, kind, p, k, l, t, far) {
    const h = this.kinds[kind].hue, c = Math.cos(.28 * Math.sin(t * 1.3)), s = Math.sin(.28 * Math.sin(t * 1.3)), run = (t * .7) % 1;
    for (const [x, y, e] of this.dots(kind)) { const g = .25 * Math.max(0, 1 - Math.abs((x + y) * .5 - (run * 4 - 2)) * 3); put(p[0] + x * c * k * .74, p[1] + y * k * .74, p[2] + x * s * k * .74, l * (.5 + .85 * e + g), .8 * far, h); }
    for (let i = 0; i < 84; i++) { const a = i / 84 * 6.2832, w = k * 1.16; put(p[0] + Math.cos(a) * w * c, p[1] + Math.sin(a) * w, p[2] + Math.cos(a) * w * s, l * (.55 + .7 * Math.pow(.5 + .5 * Math.cos(a * 2 - t * 3), 4)), .7 * far, h); }
  },
};
