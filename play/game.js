// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// Ties flight, picture, controls, sound and screens together.
{
  const $ = id => document.getElementById(id), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const PAL = { warm: ['#0B0908', '#4D0D05', '#FF781F', '#FFE8B3'], cold: ['#070810', '#0D122B', '#6185DB', '#EDF7FF'], green: ['#050A06', '#07331A', '#35B548', '#ECFFC9'],
    hell: ['#0C0403', '#6A0B02', '#FF4A0A', '#FFE27A'], violet: ['#08050E', '#2C0B52', '#A64BFF', '#FCE2FF'], teal: ['#030B0C', '#063A40', '#17C6B8', '#E2FFF6'], acid: ['#070A03', '#2B3A04', '#B4E61A', '#FBFFD6'], blood: ['#0B0304', '#4E0410', '#F0213F', '#FFDCD2'], gold: ['#0B0803', '#4A2B02', '#F2A71B', '#FFF4CF'], rose: ['#0C0409', '#55093A', '#FF4FA3', '#FFE6F1'], bone: ['#080808', '#2C2B29', '#A9A59C', '#FFFDF6'] };
  const COOL = { green: [.86, 1.1, .84], hell: [1.15, .8, .7], violet: [1, .85, 1.15], teal: [.8, 1.05, 1.05], acid: [1, 1.05, .75], blood: [1.15, .8, .85], gold: [1.05, .97, .8], rose: [1.1, .85, 1.02], bone: [1, 1, 1] };
  const HINTS = { 1: 'Drag anywhere to steer. Follow the light.', 2: 'Hold Focus to slow time. Tap Boost to surge.', 3: 'Skim the dunes and you are hidden.', 4: 'Once seen, the General runs for the plane. Beat the clock.', 5: 'In through the window, before it closes.', 6: 'Fly through the red alarm boxes.', 7: 'Hold Focus. The false lamps fade.', 8: 'Break the gun car and the missile car first.', 9: 'Keep them from the launch terminal.', 10: 'Blind it. Then break the door.', 77: 'Every ring is a boost. So is the eye of a stone. You have three rockets.' };
  const LOST = { wall: 'You touched the wall.', gate: 'You missed the opening.', spike: 'A tooth of rock.', column: 'A standing stone.', swing: 'The pendulum found you.', rotor: 'The mill turned.', boulder: 'A drifting stone.', lava: 'You touched the lava.', drip: 'A drop of lava.', fall: 'Straight into the lava fall.', jaw: 'The jaws closed.', missed: 'You reached the end, but not the target.', undone: 'The alarm was still awake.', roller: 'The stone rolled back.', trunk: 'An old tree.', log: 'A fallen tree.', vine: 'A hanging root.', away: 'The dark closed behind it.', frame: 'A carved post.', river: 'It crossed the river.', escaped: 'The red one got away.', lost: 'You left them all behind.', short: 'No rockets left.' };
  const DUCT = { wall: 'You touched the metal.', spike: 'A broken pipe.', column: 'A pipe across the way.', rotor: 'The fan turned.', gate: 'You missed the grille.', swing: 'A loose cable.' };
  // How a rocket ended, when it did not end on a target.
  const WASTED = { sand: 'Only sand.', rock: 'You struck the rock.', tent: 'An empty tent.', tower: 'You struck a watchtower.', other: 'Not the red one.', truck: 'The wrong truck.', shot: 'They shot you down.', flak: 'The big guns found you.', sam: 'The interceptor was faster.', laser: 'The laser cut you down.', double: 'A red lamp, and an empty car.', heli: 'You struck the helicopter.', train: 'The wrong carriage.', wall: 'You struck the wall.', door: 'The door held.', pillar: 'You struck a pillar.', fuel: 'Only fuel.', crate: 'Only a crate.', gun: 'One gun fewer.', mast: 'You clipped the mast.' };

  let save = { open: 1, best: {}, mute: false }; try { save = Object.assign(save, JSON.parse(localStorage.getItem('cave-navigator') || '{}')); } catch { }
  if (save.v === 3) { const b = {}; for (const [k, t] of Object.entries(save.best)) b[+k > 6 ? +k + 1 : k] = t; delete b[6]; save.best = b; save.open = save.open > 6 ? save.open + 1 : save.open === 6 ? 7 : save.open; save.v = 4; } // the jungle went in as level 7: move what was reached, and let anyone stuck in the vent go on
  else if (!(save.v >= 4)) { save.v = 5; save.best = {}; }
  if (save.v === 4) { const b = {}; for (const [k, t] of Object.entries(save.best)) if (+k !== 7) b[+k > 7 && +k < 12 ? k - 1 : k] = t; save.best = b; save.bonus = save.open > 6; if (save.open > 7 && save.open < 12) save.open--; save.v = 5; }
  if (save.v === 5) { const to = [0, 1, 2, 0, 3, 4, 5, 0, 6, 7, 8, 9], b = {}; for (const [k, t] of Object.entries(save.best)) if (to[k]) b[to[k]] = t; save.best = b; save.open = save.open > 11 ? LEVELS.length + 1 : save.open > 7 ? save.open - 2 : save.open > 3 ? save.open - 1 : save.open; save.v = 6; } // the desert and the three cars were taken out: everything after them moved up
  // the jungle moved to the end as a bonus: whoever could play it still can
  const isOpen = k => k <= save.open || !!(save.bonus && LEVELS[k - 1]?.bonus);
  const store = () => { try { localStorage.setItem('cave-navigator', JSON.stringify(save)); } catch { } };

  if (save.open > LEVELS.length + 1) save.open = LEVELS.length + 1; // past the last level lies the endless run
  let R; try { R = new Renderer($('view')); } catch (e) { console.error(e); body.dataset.screen = 'broken'; return0(); }
  // The page stays dark until the lettering can be drawn from dots in its own typeface, so nothing plainer is ever seen first.
  let signs = null; try { signs = new Sign($('sign')); } catch (e) { console.warn(e); body.classList.add('plain'); }
  { const show = () => { if (body.classList.contains('dots')) return; if (signs) { signs.glyphs.clear(); signs.key = ''; } body.classList.add('dots'); }, face = document.fonts?.load ? document.fonts.load('900 expanded 40px Archivo', 'MISSILE 0123') : Promise.resolve(); face.then(show, show); setTimeout(show, 2500); }
  function return0() { $('broken').hidden = false; throw new Error('This game needs WebGL 2.'); }

  let DV, map, D = null, inside = false, tries = 1, again = 0, L, f, n = Math.max(1, save.open), mode = 'title', endT = 0, shake = 0, clock = 0, pal = [], cam = { x: 0, y: 0, tx: 0, ty: 0 }, last = '', roll = 0, tilt = [0, 0], W = 1, H = 1;
  let run = null, base = [], other = null, flash = 0, spin = 0; // the endless run: which world, how far so far
  let fell = false; // the last flight ended in a loss, so the next one starts protected
  let saidT = 0; const input = { x: 0, y: 0, flare: false }, keys = new Set();

  const ducts = () => !D && L.duct;
  function load(k, spec) { const t = sound.hold(); build(k, spec); sound.held(t); }
  function build(k, spec) {
    if (!spec?.endless) { run = null; body.classList.remove('endless'); } n = k; const open = !spec && !!levelSpec(k).mission; body.classList.toggle('world', open); body.classList.toggle('gold', open && levelSpec(k).mission === 'train'); body.classList.remove('cut', 'shot', 'tell');
    if (open) { if (!DV) { DV = new WorldView(R); DV.r.q = TIERS[tier][1]; } D = L = f = new World(k, levelSpec(k)); DV.setLevel(D); } else { D = null; L = new Level(k, spec); R.setLevel(L); f = newFlight(L); rubble = new Debris(1500, 46, () => -1e3, caveWall, .62); shardN = 0; }
    $('said').textContent = ''; saidT = 0; last = ''; input.boost = false; tries = L.duct || L.chase ? 3 : 1; again = 0; list();
    body.classList.remove('free'); reset(); const c = PAL[L.tint || (L.cold ? 'cold' : 'warm')]; pal = c.flatMap(rgb); base = pal; other = L.drift ? PAL[L.drift].flatMap(rgb) : null; body.style.setProperty('--rule', c[2]); body.style.setProperty('--sig', c[3]); body.classList.toggle('cold', !!L.cold); body.classList.toggle('green', L.tint === 'green'); $('bg').content = c[0]; }
  function reset() { cat = null; coals.fresh = null; cam = { x: 0, y: .5, tx: 0, ty: 0 }; roll = 0; tilt = [0, 0]; parts.forEach(p => p.life = 0); endT = 0; shake = 0; }
  function screen(s) { mode = s; body.dataset.screen = s; hold(false); stick(null); }
  function start(k, spec) { inside = !!spec; if (again !== -1 || n !== k || spec) load(k, spec); again = 0; const retry = fell; if (fell) f.safe = SAFE; fell = false; screen('play'); body.classList.remove('spent'); $('hint').textContent = spec ? 'Three rockets. No one is speaking now.' : HINTS[L.id ?? k] || ''; $('lname').textContent = L.name; $('lname').style.fontSize = ''; body.classList.remove('intro'); if (spec || !lift(retry)) { void body.offsetWidth; body.classList.add('intro'); } sound.on(); }
  // The launch film comes before the flight: whole the first time, only the barrel and the blast when trying again.
  let film = null; function lift(retry) { if (window.__manual && !window.__film) return false; film ||= new Launch(R); film.begin(retry ? FILM.bore + .5 : 0); body.classList.add('film'); return true; }
  function lifted() { film.end(); // straight into flight, at the speed the barrel gave it: no pause, no second start
    f.safe = Math.max(f.safe || 0, 1.8); if (D) { D.intro = 0; Object.assign(D.m, { v: L.speed * 1.7, b: 1 }); D.burn = Math.max(D.burn, 1.1); } else { f.v = L.speed * 1.6; f.b = 1; f.burn = 1.1; if (f.prey && f.prey.wait > 0) { f.hot = true; f.prey.s = L.chase.lead + L.speed * 1.45 * WAIT; } } parts.forEach(p => { p.life = 0; p.wait = Math.random() * .08; }); shake = Math.max(shake, .7);
    body.classList.remove('film', 'intro'); void body.offsetWidth; body.classList.add('intro'); }
  // The title and the briefing are one screen: picking a mission puts its map and orders in place.
  const called = k => LEVELS[k - 1]?.bonus ? 'bonus mission' : 'mission ' + k, Called = k => { const s = called(k); return s[0].toUpperCase() + s.slice(1); };
  let pickEndless = false;
  function brief(k) {
    if (k > LEVELS.length) return endless();
    inside = false; load(k); map ||= new Briefing(R); map.build(L); panel(); screen('brief'); body.classList.remove('spent'); sound.level(0, 0); again = -1; // the world on the map is the one that will be flown
    const t = $('tags'); t.textContent = ''; for (const m of map.marks) { const s = document.createElement('span'); s.className = m.kind; s.textContent = m.text; t.append(s); }
  }
  function panel() { // the words and buttons under the picture, for the mission picked now
    pickEndless = false; $('where').textContent = Called(n) + ', ' + L.name; $('btext').textContent = L.brief || ''; const o = $('orders'); o.textContent = ''; o.className = D && D.aims.length > 4 ? 'long' : '';
    const row = (kind, num, text, why) => { const li = document.createElement('li'), a = document.createElement('i'), b = document.createElement('span'), c = document.createElement('small'); li.className = kind; a.textContent = num; b.textContent = text; c.textContent = { primary: 'Primary', secondary: 'Secondary', hidden: 'Bonus' }[kind]; if (why) { const e = document.createElement('em'); e.textContent = why; b.append(e); } li.append(a, c, b); o.append(li); };
    if (D) for (const a of D.aims) row(a.role, { primary: '1', secondary: '2', hidden: '?' }[a.role], a.role === 'hidden' ? a.clue : a.name, a.why);
    else if (L.chase) { row('primary', '1', 'The General’s jaguar'); row('hidden', '?', 'Among the leaves, off the path.'); } else if (L.nodes.length) { row('primary', '1', 'The Minister'); row('secondary', '2', 'Two alarm boxes'); row('hidden', '?', 'Only Focus will show it.'); } else { row('primary', '1', 'The light at the end'); if (L.gem) row('hidden', '?', 'Something shines by the wall.'); }
    const c = D ? D.rockets_ : L.chase ? 3 : tries; $('count').textContent = ['', 'One rocket', 'Two rockets', 'Three rockets', 'Four rockets', 'Five rockets', 'Six rockets'][c] + (saveBest() ? ', best time ' + save.best[n].toFixed(1) + ' s' : '');
    $('begin').textContent = L.bonus ? 'Play bonus' : 'Play mission ' + n; $('far').textContent = 'Play endless mode' + (save.far ? ', best ' + metres(save.far) : '');
    const g = $('levels'); if (!g.children.length) LEVELS.forEach((q, i) => { const b = document.createElement('button'); b.textContent = q.bonus ? 'Bonus' : i + 1; b.id = 'level-' + (i + 1); b.classList.toggle('bonus', !!q.bonus); b.onclick = () => { sound.on(); brief(i + 1); }; g.append(b); });
    [...g.children].forEach((b, i) => { const ok = isOpen(i + 1); b.disabled = !ok; b.classList.toggle('now', i + 1 === n); b.setAttribute('aria-pressed', i + 1 === n); b.setAttribute('aria-label', Called(i + 1) + ', ' + LEVELS[i].name + (ok ? '' : ', locked')); });
    $('pick').textContent = save.open >= LEVELS.length ? 'Choose a mission' : 'Choose a mission. Finish ' + called(Math.min(save.open, LEVELS.length)) + ' to open the next.';
  }
  const saveBest = () => save.best[n];
  function list() { // the objectives, kept in the corner while flying
    const q = D ? D.aims.map(a => [a.role, a.found || a.done ? (a.carry ? a.drop : a.name) : '?', a.done]) : L.gem ? [['primary', L.chase ? 'The jaguar' : 'The light', false], ['hidden', L.gem.got ? 'The jewel' : '?', L.gem.got]] : L.nodes?.length ? [['primary', 'The Minister', false], ['secondary', 'Alarms', L.nodes.filter(q => !q.hidden).every(q => q.hit)], ['hidden', '?', L.nodes.at(-1).hit]] : [], k = q.join('|'); if (list.k === k) return; list.k = k;
    const e = $('list'); e.textContent = ''; for (const [role, name, done] of q) { const p = document.createElement('p'); p.className = role + (done ? ' done' : ''); p.textContent = name; e.append(p); }
  }
  function title(k) { inside = false; load(k > 0 ? k : Math.max(1, Math.min(LEVELS.length, save.open))); body.classList.remove('spent'); panel(); screen('title'); }
  // ---- the endless run
  const metres = v => Math.floor(v).toLocaleString('en') + ' m';
  function endless() { inside = false; run = { i: 0, dist: 0, seed: Math.floor(Math.random() * 1e6), worlds: [], t: 0 }; if (window.__seed) run.seed = window.__seed; enter(null); sound.on(); }
  function enter(from) { // the next world. Speed, boosts and the line you were flying carry over.
    const keep = run, spec = endlessWorld(keep.i, keep.seed); load(LEVELS.length + 1, spec); run = keep; run.worlds.push(spec.name); body.classList.add('endless');
    if (from) { const g = from.f, c = from.c, k = Math.min(1, 1.6 / (Math.hypot(g.x - c[0], g.y - c[1]) || 1)); Object.assign(f, { t: g.t, v: g.v, boost: Math.min(3, g.boost + 1), burn: g.burn, b: g.b, fuel: Math.max(.5, g.fuel), flare: g.flare, vx: g.vx, vy: g.vy, x: (g.x - c[0]) * k, y: (g.y - c[1]) * k, s: 1 }); flash = 1; }
    const retry = fell; if (!from) { if (fell) f.safe = SAFE; fell = false; spin = 0; screen('play'); } body.classList.remove('spent'); $('lname').textContent = spec.name; { const long = Math.max(...spec.name.split(' ').map(q => q.length)); $('lname').style.fontSize = long > 9 ? `min(${(66 / long).toFixed(1)}vw, 54px)` : ''; } $('hint').textContent = run.i ? 'World ' + (run.i + 1) : 'One rocket. How far can you go?'; body.classList.remove('intro'); if (from || !lift(retry)) { void body.offsetWidth; body.classList.add('intro'); }
  }
  function wreckage() { // the card at the end, made to be kept and sent on
    const d = run.dist + Math.min(f.s, L.len), best = d > (save.far || 0), old = save.far || 0; if (best) save.far = Math.floor(d); save.total = Math.floor((save.total || 0) + d); save.runs = (save.runs || 0) + 1; store();
    $('dfar').textContent = Math.floor(d).toLocaleString('en'); $('dnew').textContent = best ? (old ? 'New record. The old one was ' + metres(old) + '.' : 'The first record.') : 'Record: ' + metres(save.far) + '.';
    $('dend').textContent = 'World ' + (run.i + 1) + ', ' + L.name + '. ' + ((L.duct && DUCT[f.end]) || LOST[f.end] || ''); $('dtotal').textContent = metres(save.total) + ' flown in ' + save.runs + (save.runs > 1 ? ' runs' : ' run');
  }
  function pause(p) { if (p && mode === 'play') { $('restart').textContent = run ? 'Restart run' : 'Restart mission'; screen('pause'); sound.level(0, 0); } else if (!p && mode === 'pause') screen('play'); }

  // ---- loose dots: flame, smoke, dust, target. Flame and smoke live in the missile's own frame.
  const N_FLAME = 620, N_SMOKE = 620, N_DUST = 330, parts = Array.from({ length: N_FLAME + N_SMOKE }, (_, i) => ({ smoke: i >= N_FLAME, life: 0, wait: Math.random() * .5, p: [0, 0, 0], v: [0, 0, 0] }));
  const dust = Array.from({ length: N_DUST }, () => [Math.random() * 9 - 4.5, Math.random() * 9 - 4.5, Math.random() * 26, Math.random()]);
  const ring = []; { const r = rngFrom(9); for (const [rad, k, w] of [[1, 250, .13], [.3, 110, 0]]) for (let i = 0; i < k; i++) { const t = r() * 6.283, q = w ? rad + (r() - .5) * w * 2 : rad * Math.sqrt(r()); ring.push([Math.cos(t) * q, Math.sin(t) * q, r()]); } for (let i = 0; i < 260; i++) { const t = r() * 6.283; ring.push([Math.cos(t) * (1.15 + r() * r() * 1.6), Math.sin(t) * (1.15 + r() * r() * 1.6), -r()]); } }
  const figure = []; { const r = rngFrom(21), part = (k, x, y, w, h) => { for (let i = 0; i < k; i++) { const a = r() * 6.283, u = r() * 2 - 1, q = Math.sqrt(1 - u * u); figure.push([x + Math.cos(a) * q * w, y + u * h, Math.sin(a) * q * w, .35 + .75 * r()]); } }; part(70, 0, .98, .2, .24); part(170, 0, .22, .36, .52); part(60, -.17, -.7, .14, .52); part(60, .17, -.7, .14, .52); part(40, -.46, .2, .1, .44); part(40, .46, .2, .1, .44); }
  // Wreckage in a cave falls to its own floor and is still there when the next rocket passes.
  let rubble = null, shards = new Float32Array((1500 + 46 * 26) * 6), shardN = 0;
  function wreck() {
    const x = f.x, y = f.y, z = -f.s, c = L.mid(f.s), q = Math.random; rubble.burst(x, y, z, 3.4, .5, null, 1); for (let i = 0; i < 22; i++) rubble.chunk(x, y, z, (q() - .5) * 13, (q() - .3) * 10, q() * 9 - 1, .08 + q() * q() * .3, .6 + q(), 1.2);
    const a = Math.atan2(y - c[1], x - c[0]), w = L.wall(f.s, a); L.scars.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, z - .8, .02]); if (L.scars.length > 6) L.scars.shift(); shake = 2.6;
  }
  const caveWall = (x, y, z) => { const c = L.mid(-z), dx = x - c[0], dy = y - c[1], d = Math.hypot(dx, dy), w = L.wall(-z, Math.atan2(dy, dx)) - .06; return d > w ? [-dx / d, -dy / d, 0, d - w] : null; };
  let nFree = 0, nGhost = 0;
  const put = (x, y, z, l, s) => { if (nFree >= N_FREE) return; const a = R.free, o = 5 * nFree++; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = l; a[o + 4] = s; };

  // The jaguar: its body, the coals it sheds, the earth its paws throw, and the torches beside every stone.
  let coals = [], cat = null, growl = 0, snarl = 0;
  function hunt(dt) {
    const c = f.prey, J = R.jag, won = mode === 'won', gap = c.s - f.s, q = Math.random, sl = L.slope(c.s), [mx, my] = L.mid(c.s), heading = Math.max(-.75, Math.min(.75, Math.atan2(c.vx * 1.15 + sl[0] * c.v * .9, Math.max(12, c.v))));
    if (cat === null && coals.fresh !== f) { coals = []; coals.fresh = f; J.reset(); snarl = 0; }
    if (!won) { if (gap < 26 && c.leap <= 0 && !c.jump && c.run > 3 && !(c.turn > 0) && q() < dt * .5) c.turn = .7; c.turn = Math.max(0, (c.turn || 0) - dt); c.glance = (c.glance || 0) + ((c.turn > 0 ? (f.x > c.x + mx ? 1.75 : -1.75) : 0) - (c.glance || 0)) * (1 - Math.exp(-dt * 13)); J.pose(c, [mx + c.x, my - FLOOR, -c.s], heading, sl[1], dt, clock); }
    const p = J.heart; cat = { p, F: [Math.sin(heading), 0, -Math.cos(heading)] };
    if (won) {
      if (!f.blown) { f.blown = true; shake = 3; rubble.burst(p[0], p[1], p[2], 5, .7, null, 1); for (let i = 0; i < 30; i++) rubble.chunk(p[0], p[1], p[2], (q() - .5) * 20, 3 + q() * 13, (q() - .7) * 18, .12 + q() * q() * .4, .8 + q(), 1.3); }
      if (endT < .9) for (let i = 0; i < 420; i++) { const a = i * 2.399, u = 1 - i / 210, k = Math.sqrt(1 - u * u), w = (1 + 5 * (1 - Math.exp(-endT * 6))) * (1 + .25 * Math.sin(a * 3 + u * 9)); put(p[0] + Math.cos(a) * k * w, Math.max(p[1] - .8, p[1] + u * w * .8 + endT * 2), p[2] + Math.sin(a) * k * w, 1.9 * Math.exp(-endT * (3 + i % 4)), 1.2); }
    } else {
      for (const b of J.beat) { const near = Math.max(0, 1 - gap / 70); if (near > 0) { sound.play('paw', near, b.fore ? 1.25 : 1); for (let i = 0; i < 9; i++) rubble.grit(b.p[0], b.p[1] + .05, b.p[2], (q() - .5) * 4 - c.vx * .25, 2 + q() * 5.5, 3 + q() * 11, .1, .35 + q() * .4, .8); } }
      if (dt > 0 && c.wait <= 0) for (let i = 0; i < (q() < .55 ? 1 : 0); i++) { const b = J.back[(q() * 6) | 0]; coals.push([b[0] + (q() - .5) * .5, b[1] + (q() - .5) * .3, b[2], c.vx * .3 + (q() - .5) * 1.4, .4 + q() * 1.4, -c.v * .35, 0, .5 + q() * .6]); }
      for (const e of J.eyes) { const see = V.dot(V.norm(J.face), V.norm(V.sub([cam.x, cam.y, 6 - f.s], e))); if (see > -.15) { const k = Math.min(1, see + .5) * (c.wait > 0 || c.turn > 0 ? 1.35 : 1), m = V.norm(V.sub([cam.x, cam.y, 6 - f.s], e)); for (let i = 0; i < 14; i++) { const a = i * 2.4, w = i ? .025 + .05 * Math.sqrt(i / 14) : 0; put(e[0] + m[0] * .1 + Math.cos(a) * w * 1.5, e[1] + m[1] * .1 + Math.sin(a) * w, e[2] + m[2] * .1, 10 + 1.7 * k * (1 - i / 22), .5 + .35 * Math.min(1, gap / 24)); } } }
      if (c.bolt) { c.bolt = false; sound.play('snarl', 1); shake = Math.max(shake, .3); } if (mode === 'play' && c.turn > .6 && (snarl -= dt) < 0) { snarl = 2.5; sound.play('snarl', Math.max(.3, 1 - gap / 40)); } snarl -= dt;
    }
    for (const e of coals) { e[6] += dt; e[0] += e[3] * dt; e[1] += e[4] * dt; e[2] += e[5] * dt; const k = 1 - e[6] / e[7]; if (k > 0) put(e[0], e[1], e[2], 10 + .8 * k * k * (won ? Math.max(0, 1 - endT) : 1), .5 + .3 * k); } while (coals.length && coals[0][6] > 1.2) coals.shift();
    for (const o of L.obs) if (o.kind === 'frame' && o.s > f.s - 3 && o.s < f.s + 105) { const lit = smooth(105, 88, o.s - f.s); for (const x of [o.px + o.x0, o.px + o.x1]) for (let i = 0; i < 80; i++) { const u = (i * .6180339 + clock * 1.5) % 1, a = i * 2.399 + clock * 2, w = (1 - u) * .42; put(x + Math.cos(a) * w, o.py + o.top + .1 + u * 2.1, -o.s + Math.sin(a) * w, (1.35 * (1 - u) + .2) * lit, .8 + Math.min(.7, (o.s - f.s) / 70)); } } // a torch on each post
  }
  // Seen faintly through whatever stands between: the line of its back.
  function trace() { if (!f.prey || !cat) return; const B = R.jag.back, gap = f.prey.s - f.s; for (let i = 0; i < 44; i++) { const u = i / 44 * 5, j = Math.floor(u), k = u - j, a = B[j], b = B[Math.min(5, j + 1)]; put(a[0] + (b[0] - a[0]) * k + Math.sin(i * 2.4) * .16, a[1] + (b[1] - a[1]) * k - (i % 3) * .1, a[2] + (b[2] - a[2]) * k, 10.55, .7 + Math.min(.7, gap / 60)); } }
  // Every round opening announces itself: its rim burns from far off, and dust streams through its middle to show the line.
  function openings() {
    let k = 0; for (const o of L.obs) { const d = o.s - f.s; if ((o.kind !== 'gate' && o.kind !== 'roller') || d < -2 || d > 88) continue; const eye = o.kind === 'roller';
      const [x, y] = L.pose(o, f.t), cx = x + (eye ? 0 : o.hx), cy = y + (eye ? 0 : o.hy), next = k++ === 0, on = smooth(88, 74, d) * (next ? 1 : .6), far = 1 + Math.min(1.5, d / 34), n = next ? 150 : 90;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, run = Math.pow(.5 + .5 * Math.cos(a * 3 - clock * 5), 6), w = o.h * (1.02 + .035 * (i % 3)); put(cx + Math.cos(a) * w, cy + Math.sin(a) * w, -o.s + .75, (.85 + .8 * run) * on, .75 * far); }
      if (next && d > 3) { const c0 = L.mid(f.s), dx = f.x - c0[0], dy = f.y - c0[1], c1 = L.mid(o.s), ox = cx - c1[0], oy = cy - c1[1], len = Math.min(d, 60); for (let i = 0; i < 100; i++) { const u = ((i / 100 + clock * .45) % 1), s = o.s - len * (1 - u), v = smooth(0, 1, 1 - (o.s - s) / d), c = L.mid(s), a = i * 2.399, w = .1 + (1 - u) * .22; if (s < f.s + 4) continue; put(c[0] + dx * (1 - v) + ox * v + Math.cos(a) * w, c[1] + dy * (1 - v) + oy * v + Math.sin(a) * w, -s, (.5 + .7 * u) * on, .55 + .9 * Math.min(1, (s - f.s) / 45)); } }
    }
  }
  // The way into the next world: a whirlpool of light across the whole tunnel.
  function portal() { const d = L.len - f.s; if (d > 95) return; const c = L.mid(L.len), on = smooth(95, 70, d), far = 1 + Math.min(1.4, d / 40); for (let i = 0; i < 900; i++) { const u = (i / 900 + clock * .12) % 1, q = 1 - u, a = i * 2.399 + q * 7 + clock * 2.2, w = L.r * 1.25 * q; put(c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, -L.len - 3 * u * u * 4, (.35 + 1.1 * u * u + .5 * Math.max(0, Math.sin(a * 3 - clock * 6))) * on, .7 * far); } }
  let sparks = []; function embers(dt) { const q = Math.random; if (sparks.length < 260 && q() < dt * 90) { const s = f.s + 4 + q() * 50, c = L.mid(s); sparks.push([c[0] + (q() - .5) * L.r * 1.6, c[1] - L.r * .7, -s, (q() - .5) * .8, 1 + q() * 2.6, 0, 1.4 + q() * 1.6]); } sparks = sparks.filter(e => (e[5] += dt) < e[6]); for (const e of sparks) { e[0] += (e[3] + Math.sin(clock * 3 + e[2]) * .5) * dt; e[1] += e[4] * dt; put(e[0], e[1], e[2], 1.1 * (1 - e[5] / e[6]), .55); }
    for (const o of L.obs) if (o.kind === 'drip') { const d = o.s - f.s; if (d < -2 || d > 70) continue; const p = L.pose(o, f.t); for (let i = 0; i < 16; i++) { const a = i * 2.4; put(p[0] + Math.cos(a) * .7, p[1] + Math.sin(a) * .7 + .1, -o.s + .6, .9, .7 + d / 60); } for (let i = 0; i < 12; i++) { const a = i * .5236; put(o.px + Math.cos(a) * .8, o.py - L.r * .72, -o.s + Math.sin(a) * .8, .95, .6 + d / 70); } } } // each drop carries its own glow, and a ring on the lake shows where it will land
  function loose(dt, tail, back, lit) {
    nFree = 0; const fl = f.b * 1.4, alive = mode !== 'over' && mode !== 'won' && !(again > 0);
    if (alive) { openings(); trace(); } nGhost = nFree;
    for (const p of parts) {
      if (p.life <= 0) {
        p.wait -= dt; if (p.wait > 0 || !alive) continue;
        const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * .13, q = p.smoke ? 1.1 : .55, sp = p.smoke ? 3.6 + Math.random() * 1.6 : 5 + Math.random() * 4 + fl * 4;
        p.p = [Math.cos(a) * r, Math.sin(a) * r, 0]; p.v = [back[0] * sp + (Math.random() - .5) * q, back[1] * sp + (Math.random() - .5) * q, back[2] * sp];
        p.max = p.life = p.smoke ? .55 + Math.random() * .55 : (.12 + Math.random() * Math.random() * .4) * (1 + fl * .4); p.wait = Math.random() * .06;
      }
      p.life -= dt; const k = 1 - p.life / p.max;
      p.p[0] += (p.v[0] - f.vx * .55) * dt; p.p[1] += (p.v[1] - f.vy * .55 + (p.smoke ? .5 : 0)) * dt; p.p[2] += p.v[2] * dt;
      if (p.smoke) { const w = 1 + k * 1.6; put(tail[0] + p.p[0] * w, tail[1] + p.p[1] * w, tail[2] + p.p[2], Math.max(0, .36 * (1 - k) * (1 - k) + .05) * Math.min(1, k * 6) * lit, .75); }
      else put(tail[0] + p.p[0] * (1 - k * .5), tail[1] + p.p[1] * (1 - k * .5), tail[2] + p.p[2], (1.25 - k * 1.05) * lit * wink(f.safe), .85 + fl * .3);
    }
    rubble.step(dt); for (const q of L.scars) q[3] += dt; if (rubble.dirty) { rubble.dirty = false; shardN = rubble.write(shards, [-.35, .8, .5]); } for (let i = 0; i < shardN; i++) { const o = i * 6, d = -shards[o + 2] - f.s; if (d > -7 && d < 70) put(shards[o], shards[o + 1], shards[o + 2], shards[o + 3], shards[o + 4]); }
    const w = L.windAt(f.t), c = L.mid(f.s), wrap = (v, m) => ((v % m) + m) % m;
    for (const d of dust) { d[0] += (w[0] * 1.6 + Math.sin(clock + d[3] * 40) * .08) * dt; d[1] += (w[1] * 1.6 + .05) * dt; const s = f.s - 4 + wrap(d[2] * 1 - f.s, 26); put(c[0] + wrap(d[0] + 4, 8) - 4, c[1] + wrap(d[1] + 4, 8) - 4, -s, -.5 - d[3] * .6, .5); }
    for (const q of L.boosts) { const d = q.s - f.s; if (d < -4 || d > 60) continue; if (q.got) { q.t += dt; if (q.t < .6) for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, w = 1.2 + q.t * 3; put(q.x + Math.cos(a) * w, q.y + Math.sin(a) * w, -q.s - q.t * 14, 1.2 * (1 - q.t / .6), .8); } continue; } for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283 + clock; put(q.x + Math.cos(a) * (1.1 + (i % 2) * .09), q.y + Math.sin(a) * (1.1 + (i % 2) * .09), -q.s, 1 + .3 * Math.sin(a * 3 - clock * 8), .8 + Math.min(.8, Math.max(0, d) / 45)); } for (let i = 0; i < 28; i++) { const u = (i % 7) / 7, k = Math.floor(i / 7), s = k % 2 ? 1 : -1; put(q.x + s * (1 - u) * .5, q.y - .42 + u * .42 + (k >> 1) * .42, -q.s, .7 + .5 * Math.sin(clock * 8 - (k >> 1) * 1.6), .7); } }
    if (L.endless) portal(); if (L.hell && dt > 0) embers(dt); const g = L.target(f.t), dist = L.len - f.s, near = Math.min(1, 30 / Math.max(dist, 1)), grow = mode === 'won' ? 1 + endT * 5 : 1;
    if (L.endless) ; else if (f.prey) hunt(dt); else if (L.red) { // a small red person at the end of the metal, and the boxes that would wake the guards
      const gone = mode === 'won' ? endT : 0, z = -L.len + 1.2; if (dist < 110) for (const [px, py, pz, l] of figure) { const e = gone * (4 + l * 9); put(g[0] + px * (1 + e), g[1] + py * (1 + e) + (gone ? 0 : Math.sin(clock * 3 + py) * .02), z + pz + e, 10 + l * (.75 + .25 * near) * Math.max(0, 1 - gone * .8), .7 + .3 * near); }
      if (L.gem) { const q = L.gem, d = q.s - f.s; if (d > -6 && d < 85) { if (!q.got) drawJewel(put, q.x, q.y, -q.s, .6, clock, [cam.x, cam.y, 6 - f.s], d < 30 ? .7 : .35, .8 + Math.max(0, d) / 50); else if ((q.t += dt) < 1) for (let i = 0; i < 160; i++) { const a = i * 2.399, u = 1 - i / 80, w = Math.sqrt(1 - u * u), e = .4 + q.t * (4 + i % 5); put(q.x + Math.cos(a) * w * e, q.y + u * e, -q.s - q.t * f.v * .7 + Math.sin(a) * w * e, 1.6 * (1 - q.t), .8); } } }
      for (const q of L.nodes) { const d = q.s - f.s; if (d < -6 || d > 80) continue; const show = q.hit ? 0 : q.hidden ? Math.max(.22 * smooth(48, 30, d), Math.max(0, f.flare - .15) * 1.2) : 1; if (show > .03 && q.hidden) drawJewel((x, y, z, l, s) => put(x, y, z, 10 + l * show, s), q.x, q.y, -q.s, .55, clock, [f.x, f.y, 6 - f.s], .5, .8 + Math.max(0, d) / 60); else if (show > .03) for (let i = 0; i < 90; i++) { const u = 1 - i / 45, a = i * 2.399 + clock, w = Math.sqrt(1 - u * u) * (.42 + .1 * Math.sin(clock * 6)); put(q.x + Math.cos(a) * w, q.y + u * .5, -q.s + Math.sin(a) * w, 10 + (.5 + .5 * (i % 3) / 2) * show, .8); } if (q.t !== undefined && (q.t += dt) < 1) for (let i = 0; i < 90; i++) { const a = i * 2.399, u = 1 - i / 45, w = Math.sqrt(1 - u * u), e = .4 + q.t * 5; put(q.x + Math.cos(a) * w * e, q.y + u * e - q.t * q.t * 3, -q.s + Math.sin(a) * w * e, 10 + 1.2 * (1 - q.t), .7); } }
    } else if (dist < 130) for (const q of ring) { const halo = q[2] < 0, b = halo ? .22 * (1 + q[2]) + .05 : .8 + q[2] * .3; put(g[0] + q[0] * L.goal * grow, g[1] + q[1] * L.goal * grow, -L.len + 1.2, b * (.75 + .25 * near) * (mode === 'won' ? Math.max(0, 1.4 - endT) : .9 + .1 * Math.sin(clock * 3)), .6 + .4 * near); }
  }

  // ---- one picture
  function look(e, at, r) {
    const F = V.norm(V.sub(at, e)), up = [Math.sin(r), Math.cos(r), 0], S = V.norm(V.cross(F, up)), U = V.cross(S, F);
    return new Float32Array([S[0], U[0], -F[0], 0, S[1], U[1], -F[1], 0, S[2], U[2], -F[2], 0, -V.dot(S, e), -V.dot(U, e), V.dot(F, e), 1]);
  }
  function draw(dt) {
    flash *= Math.exp(-dt * 3.2); if (other) { const k = .5 - .5 * Math.cos(f.s * .021); pal = base.map((v, i) => v + (other[i] - v) * k); }
    const asp = W / H, fov = ((asp < 1 ? (L.chase ? 68 : 80) : L.chase ? 54 : 62) + 15 * f.b - 12 * f.flare) * Math.PI / 180, t = 1 / Math.tan(fov / 2), zn = .3, zf = 140, lift = mode === 'title' ? (asp < 1 ? .3 : .12) : 0, P = new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, asp < 1 || !lift ? 0 : -.35, -lift, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]);
    const k = 1 - Math.exp(-dt * 7), over = mode === 'over' || again > 0, won = mode === 'won';
    tilt[0] += (f.vx / L.lat - tilt[0]) * k; tilt[1] += (f.vy / L.lat - tilt[1]) * k; roll += (-tilt[0] * .1 - roll) * k;
    const camS = f.s - (L.chase ? 6.6 : 5.4) - f.b * .5, cb = L.mid(camS), ca = L.mid(f.s + 15);
    let ex = f.x * .88 + cb[0] * .12 , ey = f.y * .88 + cb[1] * .12 + 1.45 * Math.cos(run ? spin : 0); if (run) ex -= 1.45 * Math.sin(spin); { const dx = ex - cb[0], dy = ey - cb[1], q = Math.hypot(dx, dy), m = L.wall(camS, Math.atan2(dy, dx)) - .7; if (q > m) { ex = cb[0] + dx / q * m; ey = cb[1] + dy / q * m; } }
    const e2 = 1 - Math.exp(-dt * 16); if (!cam.on) { cam.x = ex; cam.y = ey; cam.tx = ca[0]; cam.ty = ca[1]; cam.on = 1; } cam.x += (ex - cam.x) * e2; cam.y += (ey - cam.y) * e2; cam.tx += (ca[0] * .42 + f.x * .58 - cam.tx) * k; cam.ty += (ca[1] * .42 + f.y * .58 - cam.ty) * k;
    { // never let the missile drift out of the picture on hard bends
      const near = f.s - camS, far = near + 15, keep = (v, c0, p, lo, hi) => { const s = (p - c0) / near; return c0 + Math.max(s - hi, Math.min(s - lo, (v - c0) / far)) * far; };
      cam.tx = keep(cam.tx, cam.x, f.x, -.17, .17); cam.ty = keep(cam.ty, cam.y, f.y, -.42, .08);
    }
    shake *= Math.exp(-dt * 5); const j = calm ? 0 : shake, e = [cam.x + (Math.random() - .5) * j, cam.y + (Math.random() - .5) * j, -camS];
    if (!run) spin = 0; const vp = mul(P, look(e, [cam.tx, cam.ty + .1, -f.s - 15], roll - spin));
    const yaw = Math.atan2(f.vx, f.v * 1.5), pit = Math.atan2(f.vy, f.v * 1.5), a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pit), d = Math.sin(pit), fw = [b * c, d, -a * c], rt = [a, 0, b], up0 = V.cross(rt, fw), bank = -tilt[0] * .6, sc = .9;
    const cb2 = Math.cos(bank), sb2 = Math.sin(bank), up = up0.map((v, i) => v * cb2 - rt[i] * sb2); rt.forEach((v, i) => rt[i] = v * cb2 + up0[i] * sb2);
    const m = new Float32Array([...rt.map(x => x * sc), 0, ...up.map(x => x * sc), 0, ...fw.map(x => -x * sc), 0, f.x, f.y, -f.s, 1]), back = fw.map(x => -x), tail = [0, 1, 2].map(i => m[12 + i] + back[i] * 1.3 * sc);
    const flick = calm ? 1 : 1 + .05 * Math.sin(clock * 31) + .04 * Math.sin(clock * 47 + 1);
    let i1 = 1.05 * flick * (1 + .45 * f.flare); if (over) i1 = 5 * Math.exp(-endT * 6) + 2 * Math.exp(-endT * 1.7) + .25 * Math.exp(-endT * .4); const bang = won && f.prey; if (bang) i1 = 5 * Math.exp(-endT * 6) + 2.4 * Math.exp(-endT * 1.5) + .4 * Math.exp(-endT * .3); else if (won) i1 *= Math.exp(-endT * 5);
    loose(dt, tail, back, over || won ? Math.exp(-endT * 4) : 1);
    const g = L.target(f.t), S = {
      scars: new Float32Array(Array.from({ length: 6 }, (_, i) => L.scars[i] || [0, 0, 0, 0]).flat()), vp, cam: e, camS, s: f.s, t: f.t, px: Math.min(W, H * .62) / 430 * fine, l1: [tail[0] + back[0] * .35, tail[1] + back[1] * .35, tail[2] + back[2] * .35], l2: cat ? [cat.p[0] + cat.F[0] * 3.5, cat.p[1] + 1.2, cat.p[2] + cat.F[2] * 3.5] : [g[0], g[1], -L.len + 1.6], cat: cat ? Math.max(1, f.prey.s - camS) : 0, catBoom: cat && won ? Math.max(.001, endT) : 0, i1, i2: (cat ? 1.5 : L.red ? .4 : .85) * (won ? (1 + endT * 3) * Math.exp(-endT * .9) : 1),
      reach: L.reach * (1 + .3 * f.flare), fin: [fw[0], fw[1], over ? 0 : 1], pal, bg: pal.slice(0, 3), fade: 1, body: won ? null : m, boom: over ? Math.max(.001, endT) : 0,
      bodyLight: [0, 1, 2].map(i => tail[i] + back[i] * .9 - rt[i] * .9 + (i === 1 ? .55 : 0)), nFree, nGhost,
    };
    const ms = onScreen(vp, [f.x, f.y, -f.s]), ts = onScreen(vp, tail.map((v, i) => v + back[i] * 1.2)), fly = !over && !won && mode === 'play';
    S.post = { base: .98 * (1 + 2.6 * flash * (calm ? .3 : 1)), glow: L.hell || L.skin ? .5 : .34, pal, cold: !!L.cold, cool: COOL[L.tint], near: zn, far: zf, t: clock, dpr: fine, sun: sunAt(vp, S.l2, cat ? .3 : smooth(120, 45, L.len - f.s)), mid: ms[2] > 0 ? ms : [.5, .5], focus: fly ? f.flare : 0, smear: fly && !calm ? .8 * f.b * (1 - f.flare) : 0, heat: fly && !calm && ts[2] > .5 ? [ts[0], ts[1], .8 * t / 2 / ts[2], 1 + f.b] : null, ring: over && !calm && endT < 1 && ms[2] > .5 ? [ms[0], ms[1], Math.min(3, (.4 + endT * 14) * t / 2 / ms[2]), .045 * Math.exp(-endT * 3.5)] : null, exp: over ? 1 + .4 * Math.exp(-endT * 9) : 1 };
    if (bang) { const p = cat.p, q = onScreen(vp, p); S.l1 = [p[0], p[1] + 1.5, p[2] + .5]; if (!calm && endT < 1 && q[2] > .5) S.post.ring = [q[0], q[1], Math.min(3, (.4 + endT * 16) * t / 2 / q[2]), .05 * Math.exp(-endT * 3.5)]; S.post.exp = 1 + .4 * Math.exp(-endT * 8); }
    S.safe = f.safe; R.draw(S);
  }

  // ---- sound: a low burn whose brightness follows the flame
  const sound = (() => {
    let A, gain, filt, noise, bus, out, tune = null, ahead = .2, busy = [], last = {}, cost = .4;
    // Everything goes through one limiter, so a big blast over loud music gets dense instead of tearing.
    const make = () => { if (A) return; A = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); out = A.createGain(); out.gain.value = 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .22; const clip = A.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < .6 ? a : .6 + .34 * Math.tanh((a - .6) / .34)); } clip.curve = c; out.connect(lim).connect(clip).connect(A.destination); bus = A.createGain(); bus.gain.value = .75; bus.connect(out);
      const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * .97 + (Math.random() * 2 - 1) * .12; d[i] = q; } const s = A.createBufferSource(); s.buffer = noise = b; s.loop = true; filt = A.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 200; gain = A.createGain(); gain.gain.value = 0; s.connect(filt).connect(gain).connect(bus); s.start(); try { tune = new Music(A, out); } catch (e) { console.warn(e); } };
    const room = (len, must) => { const t = A.currentTime; busy = busy.filter(e => e > t); if (busy.length > (must ? 34 : 20)) return false; busy.push(t + len); return true; }, REST = { shot: .06, cannon: .07, dink: .04, patter: .08, cook: .12, thud: .08, cry: .12, flak: .06, spot: .1, crack: .06, sam: .1, ignite: .1, launch: .1, beep: .03, charge: .2, beam: .2, sizzle: .09, singe: .16 };
    const CUE = { pass: 'miss', whisk: 'miss', sam: 'launch', horn: 'seen', spot: 'seen', boost: 'boost', pick: 'gain', found: 'gain', dink: 'hurt', hit: 'hurt', flak: 'hurt' }; // sounds the music answers
    const tone = (fr, to, len, v, at = 0) => { if (!A || save.mute || A.state !== 'running' || !room(len + at, v > .2)) return; const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + .005 + at; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .01); };
    const burst = (len, v, f0, f1, at = 0, rise = .002) => { if (!A || save.mute || A.state !== 'running' || !room(len + at, v > .9)) return; const s = A.createBufferSource(), q = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime + .005 + at; s.buffer = noise; s.loop = true; q.type = 'lowpass'; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(q).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + len); };
    const play = (k, v = 1, r = 1) => { if (!A) return; if (REST[k]) { if (A.currentTime - (last[k] ?? -9) < REST[k]) return; last[k] = A.currentTime; } const loud = tune && !save.quiet && !save.mute; if (loud && CUE[k] && (k !== 'flak' || (D && D.flash > .4))) tune.hit(CUE[k], v); if (k === 'beep' && loud) return; if (k === 'paw') { tone(88 * r, 38, .1, .3 * v); burst(.05, .5 * v, 1500, 300); } if (k === 'charge') { for (const q of [1, 1.013, 2.02]) tone(150 * q, 1500 * q, 1.28, .09); burst(1.28, .5, 500, 7000, 0, 1.1); } if (k === 'beam') { burst(.12, 3, 9500, 2600); for (const q of [55, 56.3, 110.6, 221, 443, 447]) tone(q, q * .93, 2.05, q < 100 ? .4 : .11); burst(2, 1.5, 4200, 1300, 0, .02); tone(1800, 90, .35, .3); } if (k === 'sizzle') { burst(.16, 2, 9000, 3500); tone(900 + Math.random() * 1500, 240, .09, .14); try { calm || navigator.vibrate?.(30); } catch { } } if (k === 'singe') { burst(.22, .7, 6500, 2400, 0, .05); tone(170 + Math.random() * 40, 120, .2, .12); } if (k === 'jewel') [1319, 1760, 2217, 2637, 3520].forEach((q, i) => { tone(q, q, .7 - i * .06, .07, i * .06); tone(q * 2.76, q * 2.75, .3, .02, i * .06); }); if (k === 'hiss') { burst(.9, .5, 7200, 2600, 0, .04); tone(41, 47, 1, .16); } if (k === 'clamp') { burst(.04, 2.4, 5200, 900); burst(.3, 1.5, 700, 90); tone(74, 38, .35, .5); tone(410, 396, .5, .07); tone(977, 940, .3, .04, .02); burst(.5, .7, 8000, 3000, .04); } if (k === 'tear') { burst(.12, 2, 9500, 2200); for (let i = 0; i < 5; i++) burst(.025, 1.6 - i * .2, 8500, 3500, .05 + i * .045 + Math.random() * .02); tone(1900, 240, .16, .12); burst(.7, .5, 6000, 1800, .1); } if (k === 'ram') { burst(.34, 1.1, 500, 3400, 0, .2); tone(58, 132, .32, .3); } if (k === 'lock') { burst(.05, 2.8, 5200, 900); burst(.45, 1.7, 620, 60); tone(66, 31, .5, .65); tone(233, 226, .7, .1); tone(531, 520, .5, .05); burst(.05, 1.6, 4200, 900, .2); tone(150, 96, .2, .2, .2); burst(.04, 1.7, 6500, 1200, .28); } if (k === 'sear') { burst(.03, 1.8, 8000, 3000); tone(2100, 1900, .16, .08); tone(140, 120, .12, .12); } if (k === 'strike') { burst(.05, 3, 9500, 2200); burst(.16, 3, 2600, 300); tone(112, 22, .8, .95); tone(61, 19, 1.1, .8); for (const q of [311, 734, 1187, 1873, 2911]) tone(q, q * .985, 1.3 - q / 3600, .075); burst(.9, 1.8, 900, 60, .02); try { calm || navigator.vibrate?.([70]); } catch { } } if (k === 'cough') { burst(.05, 2.6, 6000, 900); burst(.2, 2.4, 900, 90); tone(96, 34, .22, .6); } if (k === 'roar') { burst(.08, 3, 8000, 1500); burst(1.5, 3, 340, 1500, 0, .04); burst(1.3, 1.6, 4200, 7000, .04, .1); tone(36, 61, 1.3, .8); tone(73, 118, 1.1, .3); try { calm || navigator.vibrate?.([30, 20, 40, 15, 60, 10, 90]); } catch { } } if (k === 'surge') { burst(1.6, 2.2, 420, 3000, 0, .06); tone(48, 128, 1.1, .5); } if (k === 'bore') { burst(1.5, 2, 260, 3800, 0, .9); tone(52, 176, 1.35, .4); burst(1.4, .8, 5200, 7600, 0, 1); } if (k === 'muzzle') { burst(.09, 3, 9000, 3000); burst(.9, 3, 2400, 80); burst(3.2, 2, 320, 36); tone(104, 24, .6, .9); tone(46, 19, 2, .8); burst(2.2, .8, 700, 3000, .5, .7); try { calm || navigator.vibrate?.([50, 30, 90]); } catch { } } if (k === 'snarl') { for (let i = 0; i < 9; i++) { burst(.07, 1.1 * v * (1 - i / 14), 1500 - i * 90, 420, i * .042); tone(128 - i * 6, 84 - i * 3, .07, .16 * v, i * .042); } } if (k === 'boom') { burst(.09, 3, 9000, 3000); burst(1, 3, 2600, 90); burst(5, 2, 340, 34); tone(120, 26, .5, .9); tone(48, 17, 2.4, .9); burst(3, .7, 900, 120, .35); try { calm || navigator.vibrate?.([60, 30, 120]); } catch { } } if (k === 'patter') { burst(.05, .22 + Math.random() * .2, 1400 + Math.random() * 3000, 500); } if (k === 'scrape') { burst(.12, .5, 5200, 1600); tone(310 + Math.random() * 120, 240, .1, .03); } if (k === 'whisk') burst(.3, .7, 3600, 500); if (k === 'shot') burst(.09, .5, 3800, 700); if (k === 'dink') { const b = 1700 + Math.random() * 1500; tone(b, b * .985, .34, .1); tone(b * 2.41, b * 2.38, .2, .06); tone(b * 4.07, b * 4, .09, .04); burst(.03, .5, 9000, 4000); try { calm || navigator.vibrate?.(9); } catch { } } if (k === 'boost') { burst(1.5, 1.7, 700, 5200); tone(70, 210, .9, .3); } if (k === 'pick') { tone(660, 660, .16, .08); tone(990, 1320, .4, .08, .08); } if (k === 'spot') { burst(.04, .5, 7000, 2500); tone(740, 1480, .07, .16); tone(1480, 1470, .5, .12); tone(1975, 1960, .42, .07); } if (k === 'crack') { burst(.5, 1.3, 2600, 160); tone(90, 40, .5, .2); } if (k === 'thud') { burst(.7, 1.4, 420, 50); tone(58, 24, .7, .35); } if (k === 'launch') { burst(1.1, .9, 900, 2600); tone(140, 420, .7, .05); } if (k === 'flak') { burst(.55, 1.2, 1500, 90); tone(96, 34, .4, .3); } if (k === 'cook') { burst(.06, 1.2, 6000, 1500); burst(1.1, 1.3, 1100, 60); tone(74, 26, .6, .35); } if (k === 'cannon') { burst(.05, 1.1, 5200, 1200); burst(.34, 1.5, 1300, 60); tone(84, 28, .26, .4); } if (k === 'ignite') { burst(.12, 2.2 * v, 7000, 1200); burst(.9, 1.6 * v, 240, 900, .05, .3); tone(31, 44, 1, .55 * v); } if (k === 'slow') { tone(150, 34, 2.2, .5); burst(2.4, .8, 1400, 90, .05, .2); } if (k === 'sam') { burst(.35, 2.6 * v, 5200, 700); burst(3.2, 2.1 * v, 700, 2600, 0, .12); burst(4.2, 1.5 * v, 210, 60, .1, .3); tone(44, 27, 2.6, .6 * v); tone(92, 210, 1.5, .12 * v); } if (k === 'pass') { burst(.9, 1.7, 5200, 180); tone(210, 62, .8, .2); } if (k === 'siren') for (let i = 0; i < 3; i++) { const w = .3 + i * 1.35; tone(196, 392, 1.25, .07, w); tone(198, 396, 1.25, .05, w); tone(98, 196, 1.25, .08, w); } if (k === 'lost') { tone(330, 220, .5, .06); tone(220, 147, .8, .06, .22); } if (k === 'beep') tone(1180, 1180, .06, .05); if (k === 'found') { tone(523, 523, .5, .08); tone(784, 784, .9, .07, .13); } if (k === 'band') [392, 392, 523, 523, 659, 523, 659, 784].forEach((q, i) => { tone(q, q * .985, .2, .07, i * .15); tone(q / 2, q / 2, .16, .06, i * .15); }); if (k === 'hit') { burst(.25, 1, 5000, 300); tone(620, 180, .2, .15); } if (k === 'horn') { tone(233, 226, 1.5, .1); tone(349, 340, 1.5, .07); } if (k === 'cry') { const b = 420 + Math.random() * 380; tone(b, b * (.6 + Math.random() * .3), .28, .035); } if (k === 'engine') tone(48, 96, 1.6, .22); if (k === 'wings') burst(.5, .4, 1800, 500); };
    const vox = []; let bark = 0; const words = (i = vox.length) => { if (vox[i] || !A || i >= BARKS.length) return; const w = utter(22050, i), b = A.createBuffer(1, w.data.length, w.rate); b.getChannelData(0).set(w.data); vox[i] = b; };
    return { play, make,
      music(w, n) { if (!tune || A.state !== 'running') return; Object.assign(tune.want, w); if (save.mute || save.quiet) { if (!tune.off) { tune.off = true; tune.vol.gain.cancelScheduledValues(0); tune.vol.gain.setTargetAtTime(0, A.currentTime, .05); } return; } tune.off = false; tune.level(n); try { tune.run(A.currentTime + ahead); } catch (e) { tune.next += .12; tune.s++; console.warn(e); } }, // a wrong note must never stop the game
      say(at = 0) { try { if (!A || save.mute || A.state !== 'running') return; const v = bark++ % BARKS.length; if (!vox[v]) words(v); const s = A.createBufferSource(), g = A.createGain(), t = A.currentTime + .01 + at; s.buffer = vox[v]; g.gain.value = .62; s.connect(g).connect(out); s.start(t); if (tune) { const q = tune.gate.gain; tune.hold(t); q.linearRampToValueAtTime(.28, t + .06); q.setValueAtTime(.28, t + vox[v].duration); q.linearRampToValueAtTime(1, t + vox[v].duration + .5); } } catch (e) { console.warn(e); } }, // the music steps back for two words
      hold() { if (A) words(); if (tune && A.state === 'running' && !tune.off) tune.run(A.currentTime + Math.min(1.4, cost * 1.4 + .25)); return performance.now(); }, // write the music ahead before the game stops to build a level
      held(t) { cost = Math.max(cost * .7, (performance.now() - t) / 1000); },
      pace(raw) { ahead += (Math.max(.18, Math.min(.55, raw * 2.6 / 1000 + .08)) - ahead) * (raw > 45 ? .6 : .01); }, // a slow phone gets its notes earlier
      warm(n, ms) { if (!tune || tune.off) return; for (const [k, s] of [[1, 'title'], [1, 'brief'], ...['deploy', 'calm', 'seen', 'fire', 'launched', 'near', 'final', 'hit', 'chase', 'missed'].map(s => [n, s])]) if (!tune.warm(k, s, ms)) return; },
      get tune() { return tune; }, on() { try { make(); if (A.state !== 'running') { A.resume(); } out.gain.setTargetAtTime(1, A.currentTime, .08); } catch { } }, sleep(v) { try { if (A) v ? A.suspend() : A.resume(); } catch { } },
      level(v, fl) { if (!A) return; gain.gain.setTargetAtTime(save.mute ? 0 : v, A.currentTime, .06); filt.frequency.setTargetAtTime(170 + 500 * fl, A.currentTime, .08); }, lost() { if (!D) tone(110, 28, 1.1, .5); }, won() { tone(392, 392, 1.6, .12); tone(588, 588, 2, .1, .16); } };
  })();

  // ---- what the music should feel: read from the game, many times a second
  let goals = 0, blasted = false;
  function mood(dt) {
    let state = 'calm', heat = .2, low = 0, beep = 0, hush = 0, focus = 0; const cap = v => Math.max(0, Math.min(1, v));
    if (mode === 'pause') { hush = .85; state = sound.tune?.want.state || 'calm'; }
    else if (mode === 'title' || mode === 'broken') state = 'title';
    else if (mode === 'brief') state = 'brief';
    else if (mode === 'won') state = D && endT < .8 ? 'impact' : 'won';
    else if (mode === 'over') state = 'lost';
    else if (D) {
      focus = D.off ? 0 : cap(D.flare); const left = D.todo().length;
      if (D.intro > 0) { state = 'deploy'; goals = left; blasted = false; }
      else if (D.off) { blasted = true; state = D.blast && D.blast.t < .7 ? 'impact' : left < goals || deeper > 0 ? 'hit' : 'missed'; } // a kill rings out; a miss falls away, then builds towards the next rocket
      else {
        if (blasted) { blasted = false; goals = left; }
        const near = D.warn, d = D.goalAim ? D.left() : 1e9, shots = D.bullets.length; low = cap((5 - D.hull) / 4); beep = cap(1 - near / 190); heat = .25 + .35 * cap(1 - d / 700) + .2 * (D.seen ? 1 : 0);
        if (near < 150) { state = 'near'; heat = .75 + .25 * beep; } else if (near < 1e6 || D.rockets.some(k => k.kind === 'sam')) { state = 'launched'; heat = Math.max(heat, .7); } else if (d < 150 && !(D.truce > 0)) { state = 'final'; heat = cap(1.1 - d / 170); }
        else if (D.truce > 0) state = 'truce'; else if (D.seen) state = shots > 3 || D.flash > .2 ? 'fire' : 'seen';
      }
    } else {
      focus = cap(f.flare); const left = L.len - f.s; if (tries === 1 && (L.duct || L.chase)) low = .35; // the last rocket
      if (again > 0) state = 'missed'; else if (f.t < (L.chase ? WAIT + .25 : 1.6) && f.s < 40) state = 'deploy';
      else if (run) { const deep = Math.min(1, run.i / 7); state = run.i === 0 ? (f.s < 90 ? 'calm' : 'seen') : run.i === 1 ? 'chase' : run.i === 2 ? 'launched' : ['fire', 'near', 'launched', 'chase'][run.i % 4]; heat = .35 + .5 * deep + .2 * f.b; }
      else if (L.chase) { const gap = f.prey.s - f.s; heat = cap(1.15 - gap / 60); state = gap < 13 ? 'launched' : 'chase'; if (L.len - f.prey.s < 260) { state = 'near'; beep = cap(1 - (L.len - f.prey.s) / 260); } }
      else { heat = .15 + .6 * f.s / L.len + .25 * f.b; state = left < 55 ? 'final' : L.obs.length && f.s > L.len * (L.duct ? .3 : .45) ? 'seen' : 'calm'; if (state === 'final') heat = cap(1.1 - left / 60); }
    }
    sound.music({ state, heat, low, beep, hush, focus }, mode === 'title' || mode === 'brief' ? 1 : run ? 1 + (run.i * 4) % 11 : Math.min(11, L.id ?? n));
  }

  // ---- the numbers
  const beads = Array.from({ length: 14 }, () => $('beads').appendChild(document.createElement('i')));
  const dents = Array.from({ length: 14 }, () => $('hull').appendChild(document.createElement('i')));
  const shells = [...$('boost').querySelectorAll('i')];
  function charges() { const k = f.boost + (f.burn > 0 ? 'b' : ''); if (charges.k === k) return; charges.k = k; shells.forEach((e, i) => e.className = i < f.boost ? 'on' : ''); $('boost').classList.toggle('held', f.burn > 0); $('boost').classList.toggle('dry', !f.boost && !(f.burn > 0)); $('boost').setAttribute('aria-label', 'Boost, ' + f.boost + ' left'); }
  function hud() {
    charges();
    if (D) {
      const T = D.goal(), a = D.goalAim, now = [Math.ceil(Math.hypot(T[0] - D.m.x, T[1] - D.m.y, T[2] - D.m.z)), Math.round(D.m.v), Math.max(0, Math.round(D.m.y - ground(D.m.x, D.m.z))), Math.ceil(D.fuel * 14), D.dry, D.seen, D.hull, D.fired, D.watched > 1, D.doubt > .12, D.warn < 260, D.full > 0, D.sear > .75, D.guns.some(g => g.kind === 'laser' && (g.heat || g.fire > 0)), D.truce > 0, a?.name, a?.carry].join('|'); if (now === last) return; last = now; list(); const q = now.split('|');
      $('goal').textContent = a ? (a.carry ? a.drop : a.name) : 'Search'; $('dist').textContent = q[0]; $('speed').textContent = q[1]; $('alt').textContent = q[2]; beads.forEach((b, i) => b.className = i < +q[3] ? 'on' : ''); $('flare').classList.toggle('dry', !!D.dry);
      const zap = D.off ? 0 : D.sear > .75 ? 2 : D.guns.some(g => g.kind === 'laser' && !g.dead && (g.heat || g.fire > 0)) ? 1 : 0, hot = zap || (D.warn < 260 && !D.off); $('sight').textContent = zap ? (zap > 1 ? 'Burning' : 'Laser') : hot ? 'Interceptor' : D.truce > 0 ? 'Ceasefire' : D.storm && D.storm.over === undefined ? 'Missile storm' : D.full > 0 ? 'Full alert' : D.seen ? (D.watched > 1 ? 'Losing them' : 'Seen') : D.doubt > .12 ? 'Noticed' : D.skim <= LOW + .5 ? 'Hidden' : 'In the open'; $('alt').className = D.skim <= LOW + .5 ? 'low' : ''; $('sight').className = hot || (D.seen && D.watched <= 1 && !(D.truce > 0)) ? 'red' : D.doubt > .12 && !D.seen ? 'warm' : ''; dents.forEach((b, i) => b.className = i < D.hull ? 'on' : ''); $('hull').classList.toggle('weak', D.hull <= 3); { const e = D.off ? null : D.flees(), t = e && Math.ceil(e.t); $('away').textContent = e ? (e.by === 'tunnel' ? 'Tunnel in ' : e.by === 'codes' ? 'Launch codes in ' : e.by[0].toUpperCase() + e.by.slice(1) + ' gone in ') + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : ''; $('away').className = t < 15 ? 'red' : ''; if (e && t <= 10 && t !== D.lastTick) { D.lastTick = t; D.sounds.push('lock'); } } $('rockets').textContent = 'Rocket ' + D.fired + ' of ' + D.rockets_; return;
    }
    list(); $('goal').textContent = run ? 'Distance' : L.red ? 'The way on' : 'Target'; if (L.nodes?.length && L.red) $('goal').textContent = 'The Minister'; if (f.prey) $('goal').textContent = 'The jaguar';
    const c = L.mid(f.s), dx = f.x - c[0]; let y = 0; for (let k = 0; k < 11; k += .15) { const yy = f.y - k - c[1]; if (Math.hypot(dx, yy) >= L.wall(f.s, Math.atan2(yy, dx))) { y = k; break; } }
    const now = [run ? Math.floor(run.dist + f.s) : Math.max(0, Math.ceil((f.prey ? f.prey.s : L.len) - f.s)), Math.round(f.v), y.toFixed(0), Math.ceil(f.fuel * 14), f.dry].join(); if (now === last) return; last = now; const q = now.split(',');
    $('alt').className = ''; $('dist').textContent = q[0]; $('speed').textContent = q[1]; $('alt').textContent = q[2]; beads.forEach((b, i) => b.className = i < +q[3] ? 'on' : ''); $('flare').classList.toggle('dry', f.dry === true);
  }

  // ---- controls
  let sid = null, ox = 0, oy = 0; const REACH = 52;
  function stick(p) { const s = $('stick'); if (!p) { sid = null; input.x = input.y = 0; s.style.transform = ''; $('knob').style.transform = ''; } else s.style.transform = `translate(${p[0]}px,${p[1]}px)`; }
  function hold(v) { input.flare = v; $('flare').classList.toggle('held', v); }
  $('pad').addEventListener('pointerdown', e => { if (mode !== 'play' || sid !== null) return; e.preventDefault(); if (D && D.intro > 0) { D.intro = Math.min(D.intro, .01); return; } sid = e.pointerId; try { $('pad').setPointerCapture(sid); } catch { } ox = e.clientX; oy = e.clientY; const s = $('stick'); s.style.transform = ''; const b = s.getBoundingClientRect(); stick([ox - b.left - b.width / 2, oy - b.top - b.height / 2]); });
  $('pad').addEventListener('pointermove', e => { if (e.pointerId !== sid) return; let x = (e.clientX - ox) / REACH, y = (e.clientY - oy) / REACH, m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; m = 1; } const k = m ? Math.pow(m, 1.25) / m : 0; input.x = x * k; input.y = -y * k; $('knob').style.transform = `translate(${x * 34}px,${y * 34}px)`; });
  for (const t of ['pointerup', 'pointercancel']) { $('pad').addEventListener(t, e => e.pointerId === sid && stick(null)); $('flare').addEventListener(t, () => hold(false)); }
  $('flare').addEventListener('pointerdown', e => { e.preventDefault(); try { $('flare').setPointerCapture(e.pointerId); } catch { } hold(true); });
  $('flare').addEventListener('contextmenu', e => e.preventDefault()); $('boost').addEventListener('contextmenu', e => e.preventDefault());
  const boost = () => { if (mode === 'play' && f.boost > 0) { input.boost = true; try { calm || navigator.vibrate?.(18); } catch { } } };
  $('boost').addEventListener('pointerdown', e => { e.preventDefault(); boost(); });
  const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
  const steer = () => { let x = 0, y = 0; for (const k of keys) if (DIR[k]) { x += DIR[k][0]; y += DIR[k][1]; } input.x = x; input.y = y; $('knob').style.transform = x || y ? `translate(${x * 28}px,${-y * 28}px)` : ''; };
  const skipShot = () => { if (mode === 'play' && film?.on) { lifted(); return true; } const s = mode === 'play' && D && D.scene; if (s && s.on && !s.over) { s.tap(); return true; } return false; };
  addEventListener('pointerdown', e => { if (!e.target.closest?.('#pause') && skipShot()) { e.preventDefault(); e.stopPropagation(); } }, { capture: true });
  addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && skipShot()) { e.preventDefault(); return; } if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause(mode === 'play'); return; } if (e.code === 'Enter' && (mode === 'brief' || mode === 'title') && document.activeElement?.tagName !== 'BUTTON') { start(n); return; } if (mode === 'play' && DIR[e.code]) { e.preventDefault(); keys.add(e.code); steer(); } else if (e.code === 'Space' && mode === 'play') { e.preventDefault(); hold(true); } else if ((e.key === 'Shift' || e.code === 'KeyB') && !e.repeat) boost(); });
  addEventListener('keyup', e => { if (keys.delete(e.code)) steer(); if (e.code === 'Space' && mode === 'play') { e.preventDefault(); hold(false); } });
  addEventListener('blur', () => { keys.clear(); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); sound.sleep(document.hidden); });
  $('begin').onclick = () => pickEndless ? endless() : start(n); $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('far').onclick = $('dagain').onclick = () => endless(); $('again').onclick = $('restart').onclick = () => run ? endless() : start(n, inside ? levelSpec(n).inside : undefined); $('next').onclick = () => brief(after()); $('replay').onclick = () => brief(n);
  document.querySelectorAll('.leave').forEach(b => b.onclick = () => title(run ? 0 : n));
  const mute = () => { $('mute').textContent = save.mute ? 'Sound: off' : 'Sound: on'; $('mute').setAttribute('aria-pressed', !save.mute); }; $('mute').onclick = () => { save.mute = !save.mute; mute(); store(); }; mute();
  const quiet = () => { $('music').textContent = save.quiet ? 'Music: off' : 'Music: on'; $('music').setAttribute('aria-pressed', !save.quiet); }; $('music').onclick = () => { save.quiet = !save.quiet; quiet(); store(); }; quiet();

  const after = () => isOpen(n + 1) || n >= LEVELS.length ? n + 1 : save.open;
  const unlock = () => { save.open = Math.max(save.open, n + 1); store(); };
  $('done').onclick = () => { if (D && mode === 'play') D.quit(); }; $('skip').onclick = () => brief(n + 1);
  function finish() {
    fell = f.end !== 'won';
    if (run) { endT = 0; wreck(); sound.lost(); sound.play('boom'); sound.level(0, 0); wreckage(); screen('over'); return; }
    endT = 0; sound.level(0, 0); body.classList.remove('spent');
    if (f.end === 'won' && D && levelSpec(n).inside) { deeper = 2.6; return; } // the door is down: fly in
    $('won').querySelector('h2').textContent = D ? (D.aims.length > 2 && D.fired === 1 ? 'One rocket was enough' : 'Mission complete') : inside ? 'The voice stops' : L.chase ? 'The tapes stop' : L.red ? 'The vent is quiet' : 'It found the light';
    if (f.end === 'won') { const t = f.t, b = save.best[n], fresh = !b || t < b; if (fresh) save.best[n] = +t.toFixed(2); unlock(); sound.won(); if (!D) sound.say(.4); if (L.red) sound.play('boom'); screen('won'); { const k = after(), last = k > LEVELS.length; $('nextl').textContent = last ? 'That was the last mission.' : 'Next: ' + called(k) + ', ' + LEVELS[k - 1].name; $('next').textContent = last ? 'Play endless' : LEVELS[k - 1].bonus ? 'Go to bonus' : 'Go to mission ' + k; $('replay').textContent = 'Play ' + called(n) + ' again'; } $('time').textContent = t.toFixed(1) + ' seconds' + (b ? (fresh ? ', your fastest yet' : ', best ' + b.toFixed(1)) : '');
      $('after').textContent = inside ? 'The last name on the list was mine. Nobody tells you where to go now.' : levelSpec(n).after || ''; const m = [], gem = D ? D.aims.find(a => a.jewel) : L.gem || L.nodes?.find(q => q.hidden); if (gem && (gem.done || gem.got || gem.hit)) { (save.jewels ||= {})[n] = 1; store(); } if (gem) m.push((gem.done || gem.got || gem.hit ? 'You have the jewel.' : save.jewels?.[n] ? 'You already have this jewel.' : 'The jewel is still hidden.') + ' ' + Object.keys(save.jewels || {}).length + ' of ' + LEVELS.length + ' found.'); if (D) for (const a of D.aims) if (a.errand) m.push(a.done ? 'Delivery made.' : 'One delivery was never made.'); if (D) { if (!D.spotted) m.push('Nobody saw you coming.'); if (D.notes.accident) m.push('It looked like an accident.'); if (!D.notes.hurt) m.push('Nobody else was hurt.'); if (D.dinks > 5) m.push(D.dinks + ' bullets bounced off.'); } $('marks').textContent = m.join(' '); }
    else { if (!D) wreck(); sound.lost(); screen('over'); $('skip').hidden = !isOpen(n + 1) || n >= LEVELS.length; $('skip').textContent = 'Go to ' + called(n + 1); const left = D ? D.todo().map(a => a.found ? (a.errand ? a.name + ', undelivered' : a.name) : a.jewel ? 'the jewel' : 'the hidden one') : []; $('why').textContent = D && f.end === 'short' && D.rockets_ - D.fired < 1 ? LOST.short : D ? (f.end === 'short' ? 'Too few rockets left.' : LOST[f.end]) : (L.duct && DUCT[f.end]) || LOST[f.end]; $('left').textContent = D ? (f.end === 'short' ? (WASTED[D.why] ? WASTED[D.why] + ' ' : '') : '') + 'Still out there: ' + left.join(', ') + '.' : f.end === 'missed' || f.end === 'undone' || f.end === 'river' ? '' : f.prey ? Math.ceil(f.prey.s - f.s) + ' m behind the jaguar' : Math.ceil(L.len - f.s) + ' m from the target'; }
  }
  // In the ducts a lost rocket is followed by the next. Alarm boxes already broken stay broken.
  // It starts again from the last alarm box that fell silent, not from the mouth of the vent.
  function relaunch() { tries--; const t = f.t, now = f.end, prey = f.prey; f = newFlight(L); f.t = t; f.safe = SAFE; if (prey) follow(L, f, prey); let from = 0; for (const q of [...L.nodes].sort((a, b) => a.s - b.s)) { if (!q.hit) break; from = q.s; } if (from) { f.s = from + 2; const c = L.mid(f.s); f.x = c[0]; f.y = c[1]; for (let i = 0; i < 9 && L.obs.some(o => o.s > f.s - 1 && o.s < f.s + 16); i++) f.s = Math.max(3, f.s - 2); } if (!prey) L.boosts.forEach(q => q.got = false); input.boost = false; reset(); again = 0; last = ''; body.classList.remove('spent'); $('said').textContent = ((L.duct && DUCT[now]) || LOST[now] || '') + (tries > 1 ? ' Two rockets left.' : ' Last rocket.'); saidT = 2.6; }
  const turned = { x: 0, y: 0 }; let deeper = 0, rasp = -1;
  let acc = 0;
  let hitAt = null, since = 0;
  const flag = (k, v) => { if (body.classList.contains(k) !== v) body.classList.toggle(k, v); };
  function outdoors(dt) {
    let w = dt; // world time
    if (mode === 'play') {
      if (D.intro > 0) { D.intro -= dt; if (D.intro <= 0) sound.on(); } else {
        const on = input.flare && D.fuel > 0 && !D.dry; D.fuel = on ? Math.max(0, D.fuel - dt / 3.2) : Math.min(1, D.fuel + dt / 8); if (!D.fuel) D.dry = true; else if (D.fuel > .2 || !input.flare) D.dry = false;
        D.flare += ((on ? 1 : 0) - D.flare) * Math.min(1, dt * 8); const close = D.left(), hush = D.near > close ? smooth(75, 35, close) : 0; D.near = close; w = dt * (1 - .68 * Math.max(D.flare, hush * .75)); // the last moments slow down by themselves
      }
    } else if (D.end) { D.flare *= Math.exp(-dt * 5); endT += dt; }
    if (D.off && D.blast && !D.blast.quiet && D.intro <= 0 && mode !== 'title') { if (hitAt !== D.blast) { hitAt = D.blast; since = 0; } since += dt; w = dt * (since < .11 ? .05 : D.slow ? .13 + .87 * smooth(1.9, 3, since) : .3 + .7 * smooth(.35, 1.5, since)); }
    const shot = mode === 'play' && D.scene && !D.end && !D.scene.over ? D.scene : null; if (shot) { if (!shot.on) { shot.on = true; $('whom').textContent = shot.name; sound.play('slow'); } const was = shot.part; w = dt * shot.advance(dt); if (!shot.spoken && (shot.real > .3 || shot.part > 0)) { shot.spoken = true; sound.say(.04); } if (shot.part === 1 && was === 1 && !shot.siren && shot.at > 1.5 && shot.crew.length) { shot.siren = true; sound.play('siren'); } }
    flag('shot', !!shot && !shot.over); flag('tell', !!shot && shot.part > 0); if (!shot && $('fate').textContent) $('fate').textContent = ''; // the world holds its breath as it hits else if (mode === 'title') D.intro = 9;
    for (let left = w; left > 1e-6 && mode !== 'pause';) { const h = Math.min(left, 1 / 60); D.step(h, input); left -= h; if (D.end && mode === 'play' && !(deeper > 0)) { finish(); break; } }
    D.debris.floor && (D.rich = DV.r.q); D.debris.step(Math.min(.034, w)); if (w > 0) animate(D, w, DV.eye); if (D.debris.landed > 2 && Math.random() < dt * 26) sound.play('patter');
    if (mode === 'play') { if (D.cleared && !D.banked && !shot) { D.banked = true; unlock(); if (D.todo().length && !levelSpec(n).inside) { D.say('Mission complete. The jewel is a bonus.'); sound.play('found'); } } flag('free', !!D.banked && !levelSpec(n).inside); flag('cut', D.intro > 0); hud(); sound.level(D.intro > 0 ? .1 : D.off ? 0 : .34, D.intro > 0 ? .05 : .5 - .4 * D.flare); }
    for (const s of D.said.splice(0)) if (mode === 'play' && D.scene && !D.end && !D.scene.over) $('fate').textContent = / is gone\.$|^They |^Full|running|seen you/.test(s) ? $('fate').textContent : s; else if (mode === 'play') { $('said').textContent = s; saidT = 2.8; } flag('spent', mode === 'play' && (D.between > 0 || !!D.end)); speak(dt);
    if (mode !== 'title') { const q = {}; for (const s of D.sounds.splice(0)) if ((q[s] = (q[s] || 0) + 1) < 3) sound.play(s); } else D.sounds.length = 0;
    DV.draw(dt, mode === 'pause' ? 0 : w, W, H, fine, mode, pal, calm); threats();
  }
  // A rocket in pursuit that is out of the picture leans in from the edge as a red wedge of dots:
  // from below when it is behind, wider and taller the closer it comes.
  const threat = $('threat'), ink = threat.getContext('2d'); let marked = false;
  function threats() {
    const on = D && mode === 'play' && !D.off && D.intro <= 0 && DV.axes ? D.rockets.filter(k => k.kind === 'sam') : []; if (!on.length && !marked) return 0; marked = on.length > 0;
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (threat.width !== w || threat.height !== h) { threat.width = w; threat.height = h; } ink.setTransform(dpr, 0, 0, dpr, 0, 0); ink.clearRect(0, 0, W, H); let n = 0;
    for (const k of on) {
      const [S, U, F, eye, vp] = DV.axes, v = [k.x - eye[0], k.y - eye[1], k.z - eye[2]], r = V.dot(v, S), u = V.dot(v, U), f = V.dot(v, F), q = onScreen(vp, [k.x, k.y, k.z]); if (q[2] > 0 && q[0] > .02 && q[0] < .98 && q[1] > .02 && q[1] < .98) continue; n++;
      const d = Math.hypot(k.x - D.m.x, k.y - D.m.y, k.z - D.m.z), near = 1 - Math.min(1, d / 320), beat = .62 + .38 * Math.sin(D.clock * (8 + 26 * near)); let x, y, a, tall = 34 + 120 * near * near, wide = 30 + 58 * near;
      if (f < 0) { x = W * (.5 + .44 * Math.max(-1, Math.min(1, r / (Math.hypot(r, f) + .01) * 1.35))); y = H; a = 0; } // behind: along the bottom edge
      else { const e = Math.hypot(r, u) || 1, X = r / e, Y = -u / e, s = Math.min(W / 2 / Math.abs(X || 1e-6), H / 2 / Math.abs(Y || 1e-6)); x = W / 2 + X * s; y = H / 2 + Y * s; a = Math.abs(x - W / 2) > W / 2 - 1 ? (X > 0 ? -Math.PI / 2 : Math.PI / 2) : Y > 0 ? 0 : Math.PI; }
      const c = Math.cos(a), s = Math.sin(a), P = (px, py) => ink.lineTo(x + px * c - py * s, y + px * s + py * c); if (f >= 0) { tall *= .6; wide *= .7; }
      ink.globalAlpha = .35 + .65 * beat; ink.fillStyle = '#FF2B1C'; ink.beginPath(); P(-wide / 2, 0); P(0, -tall); P(wide / 2, 0); ink.fill(); // a hard red wedge, taller the nearer it is
    }
    return n;
  }
  function speak(dt) { saidT -= dt; $('said').style.opacity = saidT > 0 && mode === 'play' ? 1 : 0; }
  function tick(dt) { step(dt); signs?.draw(dt, W, H, dpr, pal, body.dataset.screen, calm, window.__manual ? 0 : tier > 2 ? 2 : 1); }
  function step(dt) {
    mood(dt); if (mode === 'pause') dt = 0; clock += dt; const T = 1 / 120;
    if (film?.on) { if (mode === 'play' || mode === 'pause') { if (dt && !film.step(dt, k => sound.play(k))) lifted(); else { film.draw(dt, W, H, fine, pal, !!L.cold, COOL[L.tint], calm, Math.max(.45, DV ? DV.r.q : 1)); if (marked) threats(); $('said').style.opacity = 0; return; } } else { film.end(); body.classList.remove('film'); } }
    if (mode === 'brief') { const b = $('chart').getBoundingClientRect(), at = map.draw(dt, W, H, fine, pal, { x: b.left, y: b.top, w: b.width, h: b.height }, calm); [...$('tags').children].forEach((s, i) => { s.style.transform = `translate(${at[i][0].toFixed(1)}px,${at[i][1].toFixed(1)}px) translate(-50%,-50%)`; }); return; }
    if (deeper > 0) { deeper -= dt; if (deeper <= 0) { const t = D.t, best = levelSpec(n).inside; start(n, best); f.t = t; return; } }
    if (D) return outdoors(dt); if (marked) threats();
    speak(dt);
    if (mode === 'play' && again > 0) { endT += dt; if ((again -= dt) <= 0) relaunch(); }
    else if (mode === 'play') {
      acc += dt * (1 - .6 * f.flare); while (acc >= T && !f.end) { turned.flare = input.flare; turned.boost = input.boost; turned.x = input.x * Math.cos(spin) - input.y * Math.sin(spin); turned.y = input.x * Math.sin(spin) + input.y * Math.cos(spin); fly(L, f, turned, T); input.boost = turned.boost; acc -= T; if (f.end === 'through') { run.dist += L.len; run.i++; sound.play('pick'); sound.play('whisk'); enter({ f, c: L.mid(L.len) }); break; } } if (run) { run.t += dt; const want = L.turn ? L.turn * Math.sin(run.t * .5) : 0; spin += (want - spin) * (1 - Math.exp(-dt * .9)); } sound.level(.32 + .2 * f.b, .3 + .6 * f.b - .22 * f.flare); if (f.gem) { f.gem = false; sound.play('jewel'); $('said').textContent = 'The jewel is yours.'; saidT = 2.4; } if (f.fired) { f.fired = false; shake = .35; sound.play('boost'); } if (f.scrape) { const [a, b] = f.scrape; f.scrape = null; const c = L.mid(f.s), w = L.wall(f.s, Math.atan2(b, a)) - .05, q = Math.random; shake = Math.max(shake, .16); for (let i = 0; i < 3; i++) rubble.grit(c[0] + a * w, c[1] + b * w, -f.s - q(), -a * q() * 5 + (q() - .5) * 3, -b * q() * 5 + (q() - .5) * 3, 6 + q() * 10, 1.2, .35 + q() * .3, .5); if (!(clock - rasp < .13)) { rasp = clock; sound.play('scrape'); } } if (f.slipped) { f.slipped = false; sound.play('snarl', 1); sound.play('whisk'); shake = .8; $('said').textContent = 'It sprang away. Again.'; saidT = 1.8; } if (f.prey) { const d = f.prey.s - f.s; if (d > 58 && !f.warned) { f.warned = true; $('said').textContent = 'You are losing it.'; saidT = 2.2; } else if (d < 45) f.warned = false; } if (f.eye) { f.eye = false; sound.play('pick'); sound.play('whisk'); $('said').textContent = 'Through the eye. One more boost.'; saidT = 1.7; } if (f.whisk) { f.whisk = false; sound.play('whisk'); } for (const q of L.nodes) if (q.hidden && !q.hit && !q.told && q.s - f.s < 75 && q.s > f.s) { q.told = true; $('said').textContent = 'One is hidden close ahead. Hold Focus.'; saidT = 2.8; } if (f.picked) { f.picked = false; sound.play('pick'); } if (f.got) { const q = f.got; f.got = null; q.t = 0; sound.play('crack'); sound.play('found'); const left = L.nodes.filter(k => !k.hit && !k.hidden).length; $('said').textContent = left ? 'An alarm falls silent. ' + left + ' left.' : q.hidden ? 'The hidden alarm falls silent too.' : 'Every alarm is silent. Finish the job.'; saidT = 2.4; } hud();
      if (f.end && f.end !== 'won' && f.end !== 'river' && f.end !== 'away' && tries > 1) { again = 2.1; endT = 0; wreck(); sound.play('boom'); sound.level(0, 0); body.classList.add('spent'); } else if (f.end) finish();
    }
    else if (mode === 'title') { // drift along the middle of the cave, before any rock
      f.t += dt; const lim = Math.min(L.len - 40, L.obs.length ? 24 : 70); f.b = 0; f.s = 4 + (1 - Math.cos(f.t * .12)) / 2 * lim; const c = L.mid(f.s); f.x = c[0] + Math.sin(f.t * .5) * .35; f.y = c[1] - .3 + Math.sin(f.t * .7) * .2; f.vx = Math.cos(f.t * .5) * 1.4; f.vy = Math.cos(f.t * .7) * 1.2; f.fuel = 1;
    } else if (mode === 'over' || mode === 'won') { endT += dt; if (mode === 'won') f.t += dt; }
    draw(dt);
  }
  // How hard the picture may work the phone. Each step gives up what is missed least: first sharpness nobody can see at that size, then the finest dots, last the soft shading.
  const TIERS = [[2, 1, 2], [1.65, 1, 2], [1.4, .85, 2], [1.4, .75, 1], [1.2, .6, 1], [1, .5, 1], [1, .42, 0]]; let tier = Math.max(0, Math.min(5, save.pace | 0));
  let dpr = 1, fine = 1; function size() { dpr = Math.min(2, devicePixelRatio || 1); fine = Math.min(dpr, TIERS[tier][0]); W = innerWidth; H = innerHeight; const c = $('view'), w = Math.round(W * fine), h = Math.round(H * fine); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  function ease(t) { tier = t; const [, q, p] = TIERS[t]; if (DV) DV.r.q = q; if (R.post.p) R.post.level = p; size(); } addEventListener('resize', size); size();
  // The pace keeper. It looks at every second of flight, steps down at once when pictures come late, and remembers for next time.
  // If stepping down does not help, the phone itself is holding the rate (saving battery, say), so the good picture comes back.
  let prev = 0, sum = 0, seen = 0, rest = 0, calmFor = 0, before = null, capped = false, floor = 0;
  function keep(raw) {
    if (raw > 160) { rest = 12; return; } if (rest > 0) { rest--; return; } if (mode !== 'play' && !(film && film.on)) { sum = seen = 0; return; }
    sum += raw; if (++seen < 32) return; const avg = sum / seen; sum = seen = 0; if (capped) return;
    if (before && avg > before.avg * .94) { if (++before.vain >= 3) { capped = true; before = null; ease(floor); save.pace = floor; store(); return; } } else if (before && avg <= before.avg * .94) before = null;
    if (avg > 19.5 && tier < TIERS.length - 1) { if (!before) { before = { avg, vain: 0 }; floor = tier; } ease(tier + 1); rest = 6; calmFor = 0; save.pace = tier; store(); } // late: ease off
    else if (avg < 17.4) { before = null; if (tier > 0 && (calmFor += 32 * avg) > 40000 * (1 + (keep.tries || 0) * 2) && (keep.tries || 0) < 2) { keep.tries = (keep.tries || 0) + 1; calmFor = 0; ease(tier - 1); rest = 6; save.pace = tier; store(); } }
  }
  const loop = t => {
    const raw = t - prev, dt = Math.min(.05, raw / 1000 || 0); prev = t;
    sound.pace(raw); if (raw < 24) sound.warm(run ? 1 : n, mode === 'play' ? 1 : 3); keep(raw);
    tick(dt); requestAnimationFrame(loop); };
  window.claude?.hot?.snapshot(() => ({ n, playing: mode === 'play' || mode === 'pause' }));
  addEventListener('pointerdown', () => sound.on(), { once: true });
  const asked = () => { let q = null; try { q = new URLSearchParams(location.search).get('mission'); } catch { } if (q === 'endless') { $('where').textContent = 'Endless mode' + (save.far ? ', best ' + metres(save.far) : ''); $('orders').textContent = ''; $('begin').textContent = 'Play endless'; $('levels').querySelector('.now')?.classList.remove('now'); pickEndless = true; } else if (q && LEVELS[q - 1] && isOpen(+q)) brief(+q); }; // a link can name the mission to show
  const boot = d => { title(); if (!d?.playing) asked(); if (d?.playing) { start(d.n); pause(true); } if (!window.__manual) { requestAnimationFrame(loop); setTimeout(() => sound.make(), 500); setTimeout(() => { film ||= new Launch(R); }, 1100); } };
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
  window.caveNavigator = { tick, brief, start, title, input, load, get state() { return { n, mode, f, L, dots: R.count, music: sound.tune }; } };
}
