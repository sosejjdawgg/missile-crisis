// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The store: four upgrades, paid for with the jewels found in the missions. Each one is shown working, in dots, on the rocket itself.
class Shop {
  constructor(o) { // o: save, store (writes it), play (a sound), back (leave)
    Object.assign(this, o); this.at = 0; this.box = document.getElementById('shelf'); this.stage = document.getElementById('stage'); this.cards = WARES.map((w, i) => this.card(w, i)); this.turn = 0; document.getElementById('leave').onclick = () => o.back();
  }
  get kit() { const k = this.save.kit ||= { own: {}, on: [] }; k.own ||= {}; k.on ||= []; return k; }
  get found() { return Object.keys(this.save.jewels || {}).length; }
  get left() { return Math.max(0, this.found - WARES.reduce((a, w) => a + worthOf(w, this.kit.own[w.id] || 0), 0)); }
  card(w, i) {
    const mk = (tag, cls, into) => { const e = document.createElement(tag); if (cls) e.className = cls; into.append(e); return e; }, e = mk('div', 'ware', this.box), c = { w, i, e, pic: mk('canvas', '', e), show: this.demo(w) }, t = mk('div', 'about', e), b = mk('div', 'buys', e); c.pic.setAttribute('aria-hidden', 'true');
    c.name = mk('b', '', t); c.name.textContent = w.name; c.text = mk('p', '', t); c.text.textContent = w.text; c.more = mk('p', 'more', t); c.buy = mk('button', 'buy', b); c.up = mk('button', 'buy', b); e.addEventListener('pointerdown', () => { this.at = i; this.mark(); }); c.buy.onclick = () => this.press(c); c.up.onclick = () => this.grow(c); return c;
  }
  mark() { this.cards.forEach(c => c.e.classList.toggle('sel', c.i === this.at)); }
  open() { this.at = Math.max(0, WARES.findIndex(w => this.kit.on.includes(w.id))); this.fill(); this.mark(); }
  fill() {
    const k = this.kit, n = this.left; document.getElementById('purse').innerHTML = `<b class="gem">◆</b> ${n} ${n === 1 ? 'jewel' : 'jewels'} to spend. Equip one at a time.`;
    for (const c of this.cards) { const own = k.own[c.w.id] || 0, on = k.on.includes(c.w.id), next = c.w.ups[own - 1]; const price = v => `<span class="gem">◆</span> ${v}`;
      c.buy.innerHTML = own ? on ? 'Equipped' : 'Equip' : 'Buy ' + price(c.w.cost); c.buy.disabled = !own && n < c.w.cost; c.buy.classList.toggle('now', on); c.buy.setAttribute('aria-label', own ? (on ? 'Remove ' : 'Equip ') + c.w.name : `Buy ${c.w.name} for ${c.w.cost} jewels`); if (own) c.buy.setAttribute('aria-pressed', on); else c.buy.removeAttribute('aria-pressed');
      c.up.hidden = !own || !next; if (next) { c.up.innerHTML = 'Upgrade ' + price(UP_COST); c.up.disabled = n < UP_COST; c.up.setAttribute('aria-label', `Upgrade ${c.w.name}: ${next}, for ${UP_COST} jewel`); }
      c.more.textContent = !c.w.ups.length ? '' : !own ? c.w.ups.length + ' upgrades: ' + c.w.ups.map(q => q.toLowerCase()).join(', ') + '.' : next ? `Upgrade ${own} of ${c.w.ups.length}: ${next.toLowerCase()}.` : 'Fully upgraded: ' + c.w.ups.map(q => q.toLowerCase()).join(', ') + '.'; c.more.hidden = !c.more.textContent; c.show = this.demo(c.w); }
  }
  press(c) {
    const k = this.kit, id = c.w.id; if (!k.own[id]) { if (this.left < c.w.cost) return; k.own[id] = 1; if (k.on.length < SLOTS) k.on.push(id); this.play('jewel'); } else if (k.on.includes(id)) { k.on = k.on.filter(q => q !== id); this.play('clink'); } else { k.on.push(id); while (k.on.length > SLOTS) k.on.shift(); this.play('pick'); } this.store(); this.fill();
  }
  grow(c) { const k = this.kit, id = c.w.id; if (!k.own[id] || !c.w.ups[k.own[id] - 1] || this.left < UP_COST) return; k.own[id]++; this.play('jewel'); this.store(); this.fill(); }

  // ---- the little shows. A real one of each, flown on the spot.
  demo(w) { const own = this.save.kit?.own?.[w.id] || 1, g = new Gear({ own: { [w.id]: own }, on: [w.id] }); g.L = { road: false }; g.fr = { P: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, -1], R: 1.25 }; g.clock = 0; g.next = .6; return g; }
  run(g, w, dt) {
    g.t += dt; g.clock += dt; g.glow *= Math.exp(-dt * 3.2); for (const c of g.crew) c.load = Math.min(1, c.load + dt / 3.2); for (const p of g.pops) p.t += dt; g.pops = g.pops.filter(p => p.t < .8); for (const r of g.rays) r.t += dt; g.rays = g.rays.filter(r => r.t < .24);
    for (const b of g.bolts) { b.t += dt; if (b.t >= b.T) { b.done = true; g.pop(b.last, .5); } } g.bolts = g.bolts.filter(b => !b.done); const far = () => { const a = Math.random() * 6.283; return [Math.cos(a) * 3.4, Math.sin(a) * 2.2, -1.5 + Math.random() * 2]; };
    if (w.id === 'decoy') { const h = g.holo; if (h) { h.t += dt; h.fall = Math.max(-1.5, h.fall - dt * 2.4); h.y = Math.max(-1.75, h.y + h.fall * dt); h.s += (.9 - h.s) * dt; if (h.t > LIFE) g.holo = null; } else if (g.clock > g.next) { g.holo = { t: 0, x: 0, y: -.3, s: 0, fall: -.2 }; g.next = g.clock + LIFE + .8; } }
    if (w.id === 'shield' && g.clock > g.next) { g.next = g.clock + 1.1 + Math.random(); g.glow = 1.2; g.from = Math.random() * 6.283; if (g.mirror) g.rays.push({ p: far(), t: 0 }); }
    if (w.id === 'squad' && g.clock > g.next) { g.next = g.clock + 1; const c = g.crew.find(c => c.load >= 1); if (c) { c.load = 0; const p = g.at(c.i); g.bolts.push({ t: 0, T: .45, p, last: far(), side: Math.random() * 6 }); } }
  }
  picture(cv, g, w, pal, big) {
    const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (W < 8 || H < 8) return; const a = Math.round(W * d), b = Math.round(H * d); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    const rise = w.id === 'rise', yaw = 1.05 + .35 * Math.sin(g.t * .5), pit = .2 + .06 * Math.sin(g.t * .7), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), rest_ = rise ? Math.max(0, Math.min(1, (g.t % 5.4 - RISE.up) * 2.2)) : 0, reach = rise ? 3.4 - 1.5 * rest_ : w.id === 'decoy' ? 1.75 : 1.75, s = Math.min(W / (rise ? 6.6 - 2.3 * rest_ : big ? 4.3 : 3.6), H / 2 / reach), oy = w.id === 'decoy' ? H / 2 + s * .95 * (big ? 1 : .9) - s * 0 : rise ? H * .56 : H / 2, C = this.tints(pal), rough = big ? 1 : 0, dot = big ? 1.15 : .9; let n = 0;
    const put = (X, Y, Z, l, size, hue = 0) => { if (!(l > .03) || (!rough && n++ % 2)) return; const u = X * cy + Z * sy, v = -X * sy + Z * cy, q = Y * cp - v * sp, r = Math.max(.55, dot * (.6 + .5 * Math.min(1.3, l)) * Math.min(1.25, size)); x.globalAlpha = Math.min(1, .16 + l * .95); x.fillStyle = C[hue === 4 ? 1 : hue === GHOST ? 2 : 0][Math.min(7, l * 5 | 0)]; x.beginPath(); x.arc(W / 2 + u * s, oy - q * s, r, 0, 6.3); x.fill(); };
    const o = { P: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, -1], k: .95, eye: [0, 0, 0] }, G = this.body ||= this.skin(), t = g.t, m = G.length / 7 * (big ? 1 : .55) | 0, u = rise ? (g.t % 5.4) / RISE.up : 0;
    if (rise && u < 1) return g.paint(put, { ...o, lift: u, under: [0, -1.9, 0], tall: 7 }), void (x.globalAlpha = 1);
    for (let i = 0; i < m; i++) { const q = i * 7, nx = G[q + 3], ny = G[q + 4], nz = G[q + 5], face = -nx * sy + nz * cy; if (face < -.25) continue; put(G[q] * .95, G[q + 1] * .95, G[q + 2] * .95, .2 + 1.05 * Math.max(0, ny * .75 + nx * .45 + .15) + .5 * Math.pow(1 - Math.abs(face), 2), .95, 0); }
    for (let i = 0; i < 70; i++) { const v = (i * .618 + t * 3.1) % 1, c = i * 2.4, e = .15 * (1 - v * .7); put(Math.cos(c) * e, Math.sin(c) * e, 1.25 + v * 1.25, 1.5 * (1 - v), 1, 4); } g.paint(put, o); x.globalAlpha = 1;
  }
  skin() { const r = rngFrom(12), [h, f] = missileShape(); fixWinding(h, g => [0, 0, g[2]]); const a = scatter(h, 1300, r, true), b = scatter(f, 420, r), o = new Float32Array(a.length + b.length), k = Array.from({ length: 1720 }, (_, i) => i).sort((p, q) => Math.sin(p * 91.7) - Math.sin(q * 91.7)); k.forEach((q, i) => { for (let j = 0; j < 7; j++) o[i * 7 + j] = q < 1300 ? a[q * 7 + j] : b[(q - 1300) * 7 + j]; }); return o; }
  tints(pal) { const key = pal.join(); if (this.key === key) return this.tint; this.key = key; const mix = (S, l) => { const k = Math.min(2.999, l * 3), i = Math.floor(k), f = k - i; return 'rgb(' + [0, 1, 2].map(j => Math.round(255 * (S[i][j] + (S[i + 1][j] - S[i][j]) * f))).join() + ')'; }, P = [0, 3, 6, 9].map(i => pal.slice(i, i + 3)), F = [[.3, .02, 0], [1, .2, .03], [1, .55, .1], [1, .93, .6]], B = [[.03, .16, .3], [.2, .6, .85], [.45, .9, 1], [.95, 1, 1]]; return this.tint = [P, F, B].map(S => Array.from({ length: 8 }, (_, i) => mix(S, (i + .6) / 8))); }
  draw(dt, pal) { this.cards.forEach(c => this.run(c.show, c.w, dt)); const c = this.cards[this.turn = (this.turn + 1) % this.cards.length]; this.picture(c.pic, c.show, c.w, pal, false); if (this.stage.clientHeight > 90) this.picture(this.stage, this.cards[this.at].show, this.cards[this.at].w, pal, true); }
}
