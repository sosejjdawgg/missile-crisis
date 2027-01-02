// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The endless run: one rocket, one world after another. The first three are always the same, in the same order.
// After those each world draws its own shape, light, walls and dangers. They are simulations, and their names say only what they are.
const MAD = {
  // how the tunnel is cut, seen from the front: radius at angle a and distance s
  form: {
    round: () => 1, star: (a, s, k) => 1 + .2 * Math.cos(5 * a + s * .05 * k), flower: (a, s, k) => 1 + .17 * Math.cos(3 * a - s * .08 * k), square: (a, s, k) => { const b = a + s * .035 * k; return Math.min(1.24, .98 / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)))); },
    triangle: (a, s, k) => { const b = ((a + s * .03 * k) % 2.0944 + 2.0944) % 2.0944 - 1.0472; return Math.min(1.42, .84 / Math.cos(b)); }, throat: (a, s) => 1.02 + .16 * Math.sin(s * .32), slot: (a, s, k) => { const b = a + s * .02 * k; return 1 / Math.sqrt((Math.cos(b) / 1.3) ** 2 + (Math.sin(b) / .86) ** 2); },
  },
  // what covers the walls: numbers the cave shader knows
  skin: { spiral: 4, wires: 5, stars: 6, eyes: 7, pulse: 8, checks: 9 },
  light: ['violet', 'teal', 'acid', 'blood', 'gold', 'rose', 'bone', 'cold', 'warm', 'green', 'hell'],
  // name, form, skin, light, light it drifts towards, dangers, how much the world rolls
  worlds: [
    ['Boulder tunnel', 'flower', 'eyes', 'violet', 'rose', ['boulder', 'moon', 'gate', 'boulder'], 0],
    ['Rotor tunnel', 'round', 'wires', 'gold', 'bone', ['rotor', 'swing', 'fan', 'rotor'], .5],
    ['Uneven tunnel', 'throat', 'pulse', 'blood', 'rose', ['jaw', 'jaw', 'spike', 'gate'], 0],
    ['Square tunnel', 'square', 'wires', 'teal', 'acid', ['moon', 'column', 'fan', 'gate'], .8],
    ['Star tunnel', 'star', 'spiral', 'rose', 'teal', ['swing', 'jaw', 'boulder', 'spike'], 1],
    ['Open space', 'round', 'stars', 'cold', 'violet', ['boulder', 'boulder', 'moon', 'column'], .7],
    ['Pillar tunnel', 'square', 'checks', 'bone', 'gold', ['column', 'gate', 'jaw', 'rotor'], .6],
    ['Triangle tunnel', 'triangle', 'wires', 'acid', 'violet', ['gate', 'moon', 'swing'], 1.1],
    ['Narrow tunnel', 'slot', 'spiral', 'violet', 'gold', ['rotor', 'boulder', 'jaw', 'moon'], 1.3],
    ['Fan tunnel', 'star', 'eyes', 'gold', 'teal', ['fan', 'moon', 'jaw', 'swing'], 1.5],
    ['Spike tunnel', 'slot', 'pulse', 'teal', 'cold', ['spike', 'jaw', 'column', 'gate'], .4],
    ['Closing rocks', 'throat', 'checks', 'bone', 'blood', ['jaw', 'jaw', 'jaw', 'moon'], .5],
  ],
  called: { round: 'Round tunnel', star: 'Star tunnel', flower: 'Wide tunnel', square: 'Square tunnel', triangle: 'Triangle tunnel', throat: 'Uneven tunnel', slot: 'Narrow tunnel' },
};
function endlessWorld(i, seed, before) { // the i-th world of a run
  const r = rngFrom(seed * 13 + i * 977 + 5), pick = l => l[Math.floor(r() * l.length)], id = 1000 + Math.floor(r() * 1e6), base = { id, endless: true, goal: 9, red: false, nodes: 0 };
  if (i === 0) return { ...base, name: 'Virtual training', len: 660, r: 4.4, speed: 19, bend: .3, reach: 26, assist: .5, kinds: ['spike', 'spike', 'column'], gap: 33 };
  if (i === 1) return { ...base, name: 'Jungle', jungle: true, tint: 'green', cold: true, len: 840, r: 6.2, speed: 25, bend: .2, reach: 32, assist: .58, kinds: ['roller', 'log', 'trunk', 'roller', 'vine', 'rollers'], gap: 37 };
  if (i === 2) return { ...base, name: 'Lava tunnel', hell: true, tint: 'hell', len: 880, r: 4.9, speed: 25, bend: .34, reach: 24, assist: .46, kinds: ['drips', 'fall', 'spike', 'drips', 'jaw', 'fall'], gap: 27, sway: 0 };
  const e = 1 - Math.exp(-(i - 2) / 8), hard = { len: 600 + Math.floor(r() * 240), speed: 24 + 9 * e, bend: .32 + .1 * r(), reach: 20, assist: .42, gap: 30 + 2 * e, wind: 1.2 * e, turn: 0 };
  const deck = MAD.worlds.map((w, k) => [rngFrom(seed * 31 + k * 71)(), w]).sort((a, b) => a[0] - b[0]).map(q => q[1]); let w = deck[i - 3];
  if (!w) { // the deck is spent: deal new worlds, forever
    if (r() < .14) { const again = endlessWorld(pick([1, 2]), seed + i); r(); return { ...again, ...hard, id, speed: 27 + 4 * e, tint: pick(MAD.light), drift: pick(MAD.light), turn: r() * .8 }; }
    const danger = ['boulder', 'moon', 'gate', 'rotor', 'swing', 'jaw', 'column', 'spike', 'fan', 'drips']; r(); r(); const form = pick(Object.keys(MAD.form)); w = [MAD.called[form], form, pick(Object.keys(MAD.skin)), pick(MAD.light), pick(MAD.light), [pick(danger), pick(danger), pick(danger), pick(danger)], r() * 1.6]; }
  const hall = i % 2 ? { from: hard.len, to: hard.len + 500, w: 20 + 5 * r(), heat: Math.min(1, (i - 3) / 9) } : null; if (hall) hard.len += 525; // every other world opens out, partway through, into a wide place with beams and missiles in it
  return { ...base, ...hard, ...(hall ? { hall } : null), name: w[0], r: w[1] === 'triangle' ? 4.6 : 4.3, form: w[1], twist: r() < .5 ? -1 : 1, skin: MAD.skin[w[2]], tint: w[3], drift: w[4], cold: ['teal', 'cold', 'violet'].includes(w[3]), kinds: w[5], turn: w[6] };
}
