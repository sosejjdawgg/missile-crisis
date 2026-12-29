// The map editor. Runs on top of the real game and changes nothing in it: every edit is a line in a draft that mapkit.js lays over the mission.
// Delete the edit folder to remove it.
{
  const N = window.caveNavigator, BG = '#0B0908', HOT = '#FF781F', PALE = '#FFE8B3', RED = '#FF3B2A', body = document.body;
  const css = document.createElement('style'); css.textContent = `
body.editing>:not(#view):not(#ed){display:none!important}body:not(.editing)>#ed{display:none}#edback{position:fixed;z-index:60;left:14px;top:34%;background:#0B0908d0;color:${PALE};border:1px solid ${HOT};border-radius:22px;font:600 14px Archivo,sans-serif;padding:11px 18px;visibility:visible!important}body.editing>#edback{display:none!important}
#ed{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;font:500 15px/1.35 Archivo,system-ui,sans-serif;color:${PALE};user-select:none;-webkit-user-select:none;visibility:visible!important;pointer-events:none}
#ed *{box-sizing:border-box;visibility:visible}#ed>canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;pointer-events:auto}
#ed button,#ed select{font:600 14px Archivo,system-ui,sans-serif;color:${PALE};background:#241A12;border:0;border-radius:10px;min-height:44px;padding:0 13px;touch-action:manipulation;letter-spacing:0;text-transform:none;text-align:center}#ed button:disabled{opacity:.35}#ed button.on{background:${HOT};color:#140B04}#ed button.bad{color:#FF8A78}#ed :focus-visible{outline:2px solid ${PALE};outline-offset:2px}
#ed .top,#ed .low{position:relative;background:#0B0908f0;pointer-events:auto}#ed .top{display:flex;gap:6px;padding:max(8px,env(safe-area-inset-top)) 8px 8px}#ed .top select{flex:1;min-width:0}#ed .top button{width:44px;padding:0;font-size:20px}#ed .gapper{flex:1;position:relative}
#ed [hidden]{display:none!important}#ed .float{position:absolute;right:8px;bottom:10px;display:flex;flex-direction:column;gap:8px;pointer-events:auto}#ed .float button{min-width:58px;background:#241A12e8}#ed .note{position:absolute;left:8px;right:84px;bottom:12px;color:${PALE};text-shadow:0 0 6px #000,0 0 3px #000;font-size:14px}
#ed .low{padding:0 10px max(8px,env(safe-area-inset-bottom));display:flex;flex-direction:column}#ed .panel{max-height:36vh;overflow:auto;padding:10px 0;overscroll-behavior:contain}#ed .tabs{display:grid;grid-template-columns:repeat(5,1fr) 1.25fr;gap:6px}#ed .tabs button{padding:0 4px}#ed .tabs .fly{background:${PALE};color:#140B04}
#ed h3{margin:0;font:700 17px Archivo,sans-serif;letter-spacing:0;text-transform:none;color:${PALE}}#ed p{margin:4px 0 8px;color:#CDB78D;font-size:14px;max-width:none}#ed .row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0}#ed .row button{flex:1 1 auto}#ed .head{display:flex;align-items:center;gap:10px}#ed .head h3{flex:1;min-width:0}
#ed label{display:grid;grid-template-columns:104px 1fr 54px;align-items:center;gap:8px;min-height:40px;font-size:14px}#ed label output{text-align:right;font-variant-numeric:tabular-nums}#ed input[type=range]{width:100%;height:36px;accent-color:${HOT};touch-action:pan-y}
#ed .cat{margin:10px 0 4px;color:${HOT};font-weight:700;font-size:14px}#ed .cat:first-child{margin-top:0}#ed .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#ed .grid button{font-size:14px;line-height:1.15;padding:6px}
#ed .sheet{position:absolute;inset:0;background:#0B0908f8;pointer-events:auto;padding:max(16px,env(safe-area-inset-top)) 16px 16px;overflow:auto;z-index:3}#ed .sheet .row button{flex:1 1 100%}#ed textarea{width:100%;height:30vh;margin-top:10px;background:#17110C;color:${PALE};border:1px solid #4a3522;border-radius:10px;padding:10px;font:13px ui-monospace,monospace;user-select:text;-webkit-user-select:text}#ed ul{margin:8px 0;padding-left:20px}#ed li{margin:4px 0}
#ed .tray{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin:2px 0 6px}#ed .tray button{padding:0;min-height:58px;background:none;touch-action:none}#ed .tray svg{width:100%;height:52px;display:block;pointer-events:none}#ed .key{pointer-events:none;position:absolute;left:0;right:0;top:0;background:#0B0908e0;padding:7px 10px;font:600 13px/1.4 Archivo,sans-serif}#ed .key b{color:${PALE};font-size:15px}#ed .key div{display:flex;gap:7px;align-items:baseline}#ed .key i{font-style:normal;font-weight:800;color:#140B04;border-radius:4px;min-width:20px;text-align:center;flex:none}#ed .key span{color:#CDB78D}
#ed .pad{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}#ed .pad button{touch-action:none}
@media(min-aspect-ratio:1/1){#ed .low{width:380px;align-self:flex-end;border-radius:12px 0 0 0}#ed .float{right:390px}#ed .panel{max-height:52vh}}`; document.head.append(css);
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  const btn = (text, fn, cls = '') => el('button', { textContent: text, onclick: fn, className: cls });
  const root = el('div', { id: 'ed' }), cv = el('canvas'), g2 = cv.getContext('2d'), panel = el('div', { className: 'panel' }), note = el('div', { className: 'note' }), key = el('div', { className: 'key', hidden: true }), pick = el('select'), undoB = btn('↶', () => step(-1)), redoB = btn('↷', () => step(1)), viewB = btn('3D', () => view(!solid)), tabs = {};
  pick.setAttribute('aria-label', 'Mission'); undoB.setAttribute('aria-label', 'Undo'); redoB.setAttribute('aria-label', 'Redo');
  const menuB = btn('⋯', menu); menuB.setAttribute('aria-label', 'Save, send and load');
  const zoom = k => { cam.d = Math.max(30, Math.min(solid ? 900 : 4200, cam.d * k)); dirty = true; };
  const zi = btn('+', () => zoom(.7)), zo = btn('−', () => zoom(1 / .7)); zi.setAttribute('aria-label', 'Zoom in'); zo.setAttribute('aria-label', 'Zoom out');
  const flyB = btn('Test fly', () => fly()); flyB.className = 'fly';
  for (const [k, name] of [['move', 'Select'], ['land', 'Land'], ['add', 'Add'], ['flags', 'Flags'], ['rules', 'Rules']]) tabs[k] = btn(name, () => { tab = k; sel = null; show(); });
  root.append(cv, el('div', { className: 'top' }, pick, undoB, redoB, menuB), el('div', { className: 'gapper' }, key, note, el('div', { className: 'float' }, viewB, zi, zo)), el('div', { className: 'low' }, panel, el('div', { className: 'tabs' }, ...Object.values(tabs), flyB)));
  body.append(root, Object.assign(btn('Back to editor', () => back()), { id: 'edback' }));

  // ---- state
  let n = 3, W = null, name = 'desert', open = true, tab = 'move', sel = null, solid = false, dirty = true, stale = true, items = [], filter = 'all', brush = 'raise', bsize = 80, bpower = 12, view3 = null, frozen = null, msgT = 0;
  const cam = { x: 0, z: 0, d: 700, a: 0, p: .75 }, hist = {};
  const E = () => DRAFTS.maps[name] ||= structuredClone(MAPS[name] || {});
  const kept = () => { const e = DRAFTS.maps[name], q = e || MAPS[name] || {}; return q; };
  const store = () => { DRAFTS.at = name; try { localStorage.setItem('mc-editor', JSON.stringify(DRAFTS)); } catch { say('This browser will not save drafts. Copy your changes before you leave.'); } };
  const H = () => hist[name] ||= { list: [JSON.stringify(kept())], at: 0 };
  const say = t => { note.textContent = t; msgT = performance.now() + 4500; };
  function commit(soft) { const h = H(), s = JSON.stringify(E()); if (s !== h.list[h.at]) { h.list.splice(h.at + 1); h.list.push(s); if (h.list.length > 80) h.list.shift(); h.at = h.list.length - 1; store(); } build(); show(); }
  function step(d) { const h = H(), at = h.at + d; if (!h.list[at]) return; h.at = at; DRAFTS.maps[name] = JSON.parse(h.list[at]); store(); const id = sel; build(); sel = items.some(i => i.id === id) ? id : null; show(); }
  const marks = () => { const h = H(); undoB.disabled = !h.at; redoB.disabled = h.at >= h.list.length - 1; dirty = true; };

  // ---- the mission, rebuilt from its own code and the draft every time something changes
  function build() {
    const s = LEVELS[n - 1]; open = !!s.mission; name = s.mission || MAPKIT.cave(s); MAPKIT.from = null;
    if (!open) { W = null; items = []; N.load(n); stale = false; dirty = true; return; }
    if (solid) { N.load(n); W = N.state.L; W.step = () => { }; W.intro = 2; animate(W, .016, null); stale = false; } else { W = new World(n, levelSpec(n)); stale = true; }
    gather(); dirty = true; if (MAPKIT.missed) say(MAPKIT.missed + ' earlier changes no longer fit this mission and were left out.');
  }
  const NAMES = { spire: 'Rock spire', mesa: 'Mesa', tent: 'Tent', tower: 'Watchtower', mast: 'Radio mast', pillar: 'Pillar', fuel: 'Fuel tank', crate: 'Crate', flak: 'Flak gun', sam: 'Missile launcher', light: 'Searchlight', truck: 'Truck', car: 'Car', heli: 'Helicopter', train: 'Train carriage', p0: 'Bystander', p1: 'Guard', p2: 'Important person', p3: 'Camel', glass: 'Glass tower', bridge: 'Bridge', office: 'Building', hangar: 'Hangar', palace: 'Palace block', wall: 'Wall', slab: 'Roof slab', post: 'Post', shed: 'Shed', lift: 'Lift shaft', desk: 'Desk' };
  const GROUP = { things: 'land', boxes: 'build', people: 'enemy', trucks: 'enemy', guns: 'enemy' };
  function gather() {
    items = []; const e = kept();
    for (const list of MAPKIT.kinds) for (const o of W[list]) {
      if (!o._k || o.on || o.state === 'ride' || o.style === 'rail') continue; const a = W.aims.find(a => a.who === o || a.car === o), kind = MAPKIT.kindOf(list, o);
      items.push({ id: o._k, list, kind, o, x: o.x, z: o.z, up: MAPKIT.up(list, o), name: a ? a.name : o === W.target ? W.who : (NAMES[kind] || 'Block'), aim: a, group: a ? 'goal' : GROUP[list], fixed: !!o.go, r: list === 'things' ? o.r : list === 'trucks' ? 3 : 1.6 });
    }
    (e.add || []).forEach((q, i) => { const p = MAPKIT.parts[q.t]; if (p) items.push({ id: 'add/' + i, list: 'add', kind: q.t, part: p, o: { ...p.size, ...q }, x: q.x, z: q.z, up: q.up ?? p.up ?? 0, name: q.t.startsWith('box-') ? NAMES[q.t.slice(4)] || 'Block' : p.name, group: p.group, r: q.r ?? p.size?.r ?? 2 }); });
    W.aims.forEach((a, i) => { const p = a.item || a.at; if (p) items.push({ id: 'aims/' + i, list: 'aims', kind: a.jewel ? 'jewel' : 'aim', o: a, aim: a, x: p[0], z: p[2], up: MAPKIT.aimUp(p), name: a.jewel ? 'Hidden jewel' : a.name, group: 'goal', r: 3 }); if (a.to) items.push({ id: 'aims/' + i + '/to', list: 'aims', kind: 'drop', o: a, aim: a, x: a.to[0], z: a.to[2], up: 6, name: a.drop, group: 'goal', r: 7 }); });
    items.push({ id: 'start', list: 'start', kind: 'start', o: W.home, x: W.home.x, z: W.home.z, up: W.home.y - ground(W.home.x, W.home.z), name: 'Start', group: 'goal', r: 6 });
    if (W.again && typeof W.again === 'object') items.push({ id: 'again', list: 'start', kind: 'start', o: W.again, x: W.again.x, z: W.again.z, up: W.again.y !== undefined ? W.again.y - ground(W.again.x, W.again.z) : 16, name: 'Next rocket starts here', group: 'goal', r: 6 });
    if (W.fire) items.push({ id: 'fire', list: 'start', kind: 'fire', o: {}, x: W.fire[0], z: W.fire[1], up: 0, name: 'Campfire', group: 'land', r: 2 });
    W.boosts.forEach((b, i) => items.push({ id: 'ring/' + i, list: 'ring', kind: 'ring', o: b, x: b.x, z: b.z, up: b.y - ground(b.x, b.z), name: 'Boost ring', group: 'goal', r: 4 }));
    flagList().forEach(f => items.push({ id: 'flag/' + f.c, list: 'flag', kind: 'flag', flag: f, o: f, x: f.x, z: f.z, up: f.up || 0, name: FLAGS[f.c][0] + ' flag', group: 'flag', r: 1 })); settle();
  }
  const settle = () => { for (const i of items) { i.x0 = i.x; i.z0 = i.z; i.y0 = ground(i.x, i.z) + i.up; } };
  const cur = () => items.find(i => i.id === sel);
  const R1 = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
  function put(it, patch) { // write a change into the draft
    const e = E(); for (const k in patch) patch[k] = R1(patch[k]);
    if (it.flag) { Object.assign(it.flag, patch); store(); return; }
    if (it.list === 'add') Object.assign(e.add[+it.id.split('/')[1]], patch);
    else if (it.list === 'ring') { e.rings ||= W.boosts.map(b => [R1(b.x), R1(b.y - ground(b.x, b.z)), R1(b.z)]); const q = e.rings[+it.id.split('/')[1]]; if (patch.x !== undefined) q[0] = patch.x; if (patch.up !== undefined) q[1] = patch.up; if (patch.z !== undefined) q[2] = patch.z; }
    else { e.set ||= {}; const c = e.set[it.id] ||= it.o._w ? { was: it.o._w } : it.list === 'aims' && it.kind !== 'drop' ? { name: it.o.name } : {}; Object.assign(c, patch); if (it.list === 'start' || it.kind === 'drop') { c.x ??= R1(it.x); c.z ??= R1(it.z); if (it.kind === 'start') c.up ??= R1(it.up); } }
  }
  function remove(it) {
    if (it.flag) { DRAFTS.flags[name] = flagList().filter(f => f !== it.flag); store(); sel = null; gather(); return show(); }
    if (it.list === 'aims' || it.list === 'start' || (it.o._k && MAPKIT.needed(W, it.list, it.o))) return say('The mission needs this one. Move it instead.');
    if (it.list === 'add') E().add.splice(+it.id.split('/')[1], 1); else if (it.list === 'ring') { put(it, {}); E().rings.splice(+it.id.split('/')[1], 1); } else { const e = E(); e.set ||= {}; e.set[it.id] = { was: it.o._w, gone: 1 }; } sel = null; commit();
  }
  const COPY = { p0: 'people', p3: 'camel', truck: 'truck', car: 'truck', heli: 'heli' };
  function twin(it) { // a copy, as a new part
    const o = it.o, e = E(); let q = null, d = Math.max(8, it.r * 1.6);
    if (it.list === 'add') q = { ...e.add[+it.id.split('/')[1]] }; else if (it.list === 'things') q = { t: it.kind, r: R1(o.r), h: R1(o.h), yaw: R1(o.yaw || 0), seed: o.seed }; else if (it.list === 'boxes') { q = { t: 'box-' + (MAPKIT.parts['box-' + it.kind] ? it.kind : 'plain'), w: R1(o.w), d: R1(o.d), h: R1(o.h), up: R1(it.up) }; d = o.w * 2 + 4; }
    else if (it.kind === 'p1') q = { t: { rocket: 'rocket', charge: 'charger' }[o.temper] || 'guard', up: R1(it.up), yaw: R1(o.yaw) }; else if (it.list === 'guns') q = { t: it.kind, up: R1(Math.max(0, it.up)) }; else if (COPY[it.kind]) q = { t: COPY[it.kind] }; else if (it.kind === 'ring') { put(it, {}); e.rings.push([R1(it.x + 10), R1(it.up), R1(it.z)]); commit(); sel = 'ring/' + (e.rings.length - 1); return show(); }
    if (!q) return say('This one cannot be copied.'); q.x = R1(it.x + d); q.z = R1(it.z); (e.add ||= []).push(q); sel = 'add/' + (e.add.length - 1); commit();
  }
  function crowd() { const c = W.people.length; if (c > 148) say('This mission is full of people (' + c + '). Remove some first.'); return c > 148; }

  // ---- the two views. Flat: the land from straight above, as dots. 3D: the real game picture with a free camera.
  let vw = 1, vh = 1, dpr = 1; const size = () => { dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; dirty = true; }; addEventListener('resize', size); size();
  const mid = () => vw > vh ? [vw / 2 - 150, vh / 2] : [vw / 2, (60 + (root.lastChild.getBoundingClientRect().top || vh)) / 2], scale = () => Math.min(vw, vh) / cam.d;
  const paint = WorldView.prototype.draw; WorldView.prototype.draw = function (dt, wdt, w, h, d, mode, pal, calm) {
    if (!body.classList.contains('editing')) return paint.call(this, dt, wdt, w, h, d, mode, pal, calm); if (!solid || !open) return; SCULPT.upload(this.r); view3 = this;
    const D = this.D, FAKE = { done: true, found: true, role: 'x', name: '' }, y = ground(cam.x, cam.z), P = Object.create(D), sink = vw > vh ? 0 : cam.d * .16 / Math.max(.5, Math.cos(cam.p)); // the game's own opening shot, with our camera in it
    P.aims = [FAKE, ...D.aims]; P.spot = a => a === FAKE ? [cam.x, y - sink, cam.z] : D.spot(a); P.intro = 2; P.cut = { a0: cam.a, a1: cam.a, d0: cam.d * Math.cos(cam.p), d1: cam.d * Math.cos(cam.p), h: cam.d * Math.sin(cam.p) + sink };
    const r = this.r, real = r.draw; r.draw = (Q, S) => { const l = Math.hypot(S.fwd[0], S.fwd[2]) || 1; r.draw = real; return real.call(r, Q, { ...S, fwd: [S.fwd[0] / l, 0, S.fwd[2] / l], span: Math.max(60, Math.min(260, cam.d * .8)), fade: 1, post: { ...S.post, exp: 1.5 }, fl: [cam.x + Math.sin(cam.a + .7) * cam.d * .8, y + cam.d * .8 + 20, cam.z + Math.cos(cam.a + .7) * cam.d * .8], i: .62, flr: cam.d * 2 + 60 }); }; // a lamp over the scene, so that nothing hides in the dark while editing
    D.clock += dt; this.D = P; try { paint.call(this, dt, 0, w, h, d, 'pause', pal, true); } finally { r.draw = real; this.D = D; } dirty = true;
  };
  function proj(x, y, z) { if (!solid) { const s = scale(), [a, b] = mid(); return [(x - cam.x) * s + a, (z - cam.z) * s + b, 1]; } if (!view3?.axes) return [0, 0, -1]; const q = onScreen(view3.axes[4], [x, y, z]); return [q[0] * vw, (1 - q[1]) * vh, q[2]]; }
  function pointAt(sx, sy) { // the spot of land under a finger
    if (!solid) { const s = scale(), [a, b] = mid(); return [(sx - a) / s + cam.x, (sy - b) / s + cam.z]; } if (!view3?.axes) return null;
    const [S, U, F, eye] = view3.axes, t = 1 / Math.tan(view3.fov * Math.PI / 360), a = (sx / vw * 2 - 1) * (vw / vh) / t, b = (1 - sy / vh * 2) / t, d = V.norm([0, 1, 2].map(i => F[i] + S[i] * a + U[i] * b)); let k = 0, last = 0;
    for (; k < 3000; last = k, k += 2 + k * .02) if (eye[1] + d[1] * k < ground(eye[0] + d[0] * k, eye[2] + d[2] * k)) { for (let i = 0; i < 12; i++) { const m = (last + k) / 2; if (eye[1] + d[1] * m < ground(eye[0] + d[0] * m, eye[2] + d[2] * m)) k = m; else last = m; } return [eye[0] + d[0] * k, eye[2] + d[2] * k]; } return null;
  }
  function relief() { // dots on a lattice fixed to the world, lit from the game's own sun
    const s = scale(), st = Math.pow(2, Math.ceil(Math.log2(5.2 / s))), [x0, z0] = pointAt(0, 0), nx = Math.ceil(vw / s / st) + 3, nz = Math.ceil(vh / s / st) + 3, i0 = Math.floor(x0 / st), j0 = Math.floor(z0 / st), h = new Float32Array(nx * nz), [a, b] = mid(), bins = Array.from({ length: 12 }, () => []);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = ground((i0 + i) * st, (j0 + j) * st);
    const hand = Array.from({ length: 12 }, () => []), step8 = st > 24 ? 20 : 8; // hand-made land is drawn in blue; a pale line runs along every 8 metres of height
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = h[j * nx + i], r = h[j * nx + i + 1], d = h[(j + 1) * nx + i], dx = q - r, dz = q - d, l = Math.max(0, (dx * SUN[0] + st * SUN[1] + dz * SUN[2]) / Math.hypot(dx, st, dz)), k = Math.floor(q / step8), line = k !== Math.floor(r / step8) || k !== Math.floor(d / step8), X = (i0 + i) * st, Z = (j0 + j) * st; (SCULPT.on && Math.abs(SCULPT.at(X, Z)) > .7 ? hand : bins)[Math.max(0, Math.min(11, Math.floor((.05 + l * .8 + q * .004 + (line ? .3 : 0)) * 10)))].push((X - cam.x) * s + a, (Z - cam.z) * s + b); }
    [bins, hand].forEach((set, t) => set.forEach((l, k) => { const v = k / 11, w = 1.2 + v * 3; g2.fillStyle = t ? `rgb(${30 + 150 * v * v | 0},${70 + 170 * v | 0},${110 + 145 * v | 0})` : `rgb(${60 + 195 * v | 0},${26 + 130 * v * v + 40 * v | 0},${14 + 80 * v * v | 0})`; for (let i = 0; i < l.length; i += 2) g2.fillRect(l[i] - w / 2, l[i + 1] - w / 2, w, w); }));
    if (LAND[3] >= 0 && LAND[0]) { g2.strokeStyle = '#FFE8B340'; g2.lineWidth = Math.max(1, 7 * s); g2.beginPath(); for (let y = -10; y < vh + 20; y += 12) { const z = (y - b) / s + cam.z; g2.lineTo((roadX(z) - cam.x) * s + a, y); } g2.stroke(); }
  }
  const COLOR = { land: '#D9A066', build: '#A9C7E8', enemy: '#FF8A5C', goal: '#FFF3D0' };
  function poly(pts, close = true) { let ok = false; g2.beginPath(); for (const p of pts) { const q = proj(...p); if (q[2] < 1 && solid) return false; g2.lineTo(q[0], q[1]); ok = true; } if (close) g2.closePath(); return ok; }
  const circle = (x, z, r, y) => Array.from({ length: 28 }, (_, i) => { const X = x + Math.cos(i * .2244) * r, Z = z + Math.sin(i * .2244) * r; return [X, y ?? ground(X, Z), Z]; });
  const rect = (x, y, z, w, d) => [[x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d]];
  const boxesOf = it => it.list === 'boxes' ? [it.o] : it.list === 'add' && it.group === 'build' ? W.boxes.filter(b => b._a === +it.id.split('/')[1]) : [];
  function overlay(){ shapes(); if (open) { legend(); drawFlags(g2); } if (grab && solid) { const f = grab; grab = null; f(); } }
  function shapes() {
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, vw, vh); if (!open) return; if (!solid) { g2.fillStyle = BG; g2.fillRect(0, 0, vw, vh); relief(); }
    const s = solid ? 1 : scale(), usable = it => filter === 'all' || it.group === filter; g2.lineJoin = 'round'; g2.textAlign = 'center';
    if (!solid) for (const q of W.guns) if (q._k === undefined && q._a === undefined) { const [x, y] = proj(q.x, 0, q.z); g2.fillStyle = '#FF8A5C70'; g2.fillRect(x - 2, y - 2, 4, 4); }
    for (const it of items) { // the shapes
      if (it.flag) continue;
      const on = it.id === sel, faint = !on && (!usable(it) || tab === 'land'), y0 = ground(it.x, it.z), y = y0 + it.up; if (solid && !on && it.group !== 'goal') { const p = proj(it.x, y, it.z); if (p[2] < 1 || p[2] > 520) continue; }
      g2.globalAlpha = faint ? .22 : 1; const col = on ? HOT : COLOR[it.group]; g2.strokeStyle = g2.fillStyle = col; g2.lineWidth = on ? 3 : 1.4;
      if (on || !solid) { for (const b of boxesOf(it)) if (poly(rect(b.x, b.y, b.z, b.w, b.d))) { g2.stroke(); if (solid && poly(rect(b.x, b.y + b.h, b.z, b.w, b.d))) g2.stroke(); if (!solid) { g2.globalAlpha *= .16; g2.fill(); g2.globalAlpha = faint ? .22 : 1; } }
        if (['things', 'ring'].includes(it.list) || (it.list === 'add' && it.group !== 'build' && it.r > 1) || it.kind === 'drop') if (it.r * s > 2 && poly(circle(it.x, it.z, it.r))) g2.stroke();
        if (it.aim?.zone && it.aim.role === 'hidden' && it.kind !== 'drop') { g2.setLineDash([4, 6]); if (poly(circle(...it.aim.zone))) g2.stroke(); g2.setLineDash([]); } }
      const [x, yy, w] = proj(it.x, y, it.z); if (solid && w < 1) continue; if (x < -30 || x > vw + 30 || yy < -30 || yy > vh + 30) continue;
      const k = on ? 8 : it.group === 'goal' && it.kind !== 'ring' ? 7 : it.group === 'enemy' ? (it.list === 'people' ? 3 : 5) : 3; g2.beginPath();
      if (it.kind === 'jewel') { g2.fillStyle = '#7FF3FF'; g2.moveTo(x, yy - k * 1.5); g2.lineTo(x + k, yy); g2.lineTo(x, yy + k * 1.5); g2.lineTo(x - k, yy); }
      else if (it.kind === 'start') { const a = (it.o.yaw || 0) - (solid ? -cam.a : 0), c = Math.sin(a), d = -Math.cos(a); g2.moveTo(x + c * 13, yy + d * 13); g2.lineTo(x - c * 8 - d * 8, yy - d * 8 + c * 8); g2.lineTo(x - c * 8 + d * 8, yy - d * 8 - c * 8); }
      else if (it.list === 'guns' || ['flak', 'sam', 'light'].includes(it.kind)) { g2.moveTo(x, yy - k - 2); g2.lineTo(x + k + 1, yy + k); g2.lineTo(x - k - 1, yy + k); } else { if (it.aim) g2.fillStyle = on ? HOT : RED; g2.arc(x, yy, k, 0, 7); } g2.fill();
      if (on && solid && it.up > 1.5) { const f = proj(it.x, y0, it.z); g2.setLineDash([3, 4]); g2.beginPath(); g2.moveTo(x, yy); g2.lineTo(f[0], f[1]); g2.stroke(); g2.setLineDash([]); }
      if (on || (it.group === 'goal' && it.kind !== 'ring' && !faint)) { g2.font = '600 13px Archivo,sans-serif'; g2.lineWidth = 4; g2.strokeStyle = '#0B0908D0'; const ly = yy - k - 9; g2.strokeText(it.name, x, ly); g2.fillStyle = on ? HOT : PALE; g2.fillText(it.name, x, ly); }
    }
    g2.globalAlpha = 1; if (tab === 'land' && finger) { g2.strokeStyle = PALE; g2.lineWidth = 2; const p = pointAt(...finger); if (p && poly(circle(p[0], p[1], bsize))) g2.stroke(); }
  }

  // ---- fingers. One finger: select, move the selected thing, paint land, or slide the view. Two fingers: zoom, turn and tilt.
  const fingers = new Map(); let act = null, finger = null, two = null, stroke = null;
  function hits(sx, sy) {
    const l = []; for (const it of items) { if (filter !== 'all' && !it.flag && it.group !== filter) continue; const p = proj(it.x, ground(it.x, it.z) + it.up, it.z); if (p[2] < 1 && solid) continue; let d = Math.hypot(p[0] - sx, p[1] - sy); if (it.flag && sx > p[0] - 14 && sx < p[0] + 48 && sy > p[1] - 70 && sy < p[1] + 12) d = -10; if (solid && p[2] > 520 && it.group !== 'goal') continue;
      if (d > 26) { const q = solid ? null : pointAt(sx, sy); if (q && (it.list === 'things' ? Math.hypot(q[0] - it.x, q[1] - it.z) < it.r : boxesOf(it).some(b => Math.abs(q[0] - b.x) < b.w && Math.abs(q[1] - b.z) < b.d))) d = 26 + it.r * .01; else continue; } l.push([d - (it.group === 'goal' && it.kind !== 'ring' ? 6 : 0), it]); }
    return l.sort((a, b) => a[0] - b[0]).map(q => q[1]);
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (!open) return;
    if (fingers.size === 2) { if (act?.kind === 'drag') { build(); show(); } if (stroke) { DRAFTS.maps[name] = JSON.parse(H().list[H().at]); stroke = null; build(); } act = null; finger = null; const [a, b] = [...fingers.values()]; two = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; return; } if (fingers.size > 2) return;
    const s = [e.clientX, e.clientY]; if (tab !== 'land') { const top = hits(...s)[0]; if (top?.flag && top.id !== sel) { sel = top.id; if (tab !== 'flags') tab = 'move'; } } const it = cur(); if (e.button === 2) { act = { kind: 'turn', s }; return; }
    if (tab === 'land') { finger = s; stroke = { last: null }; dab(s); return; }
    if (it && !it.fixed) { const p = proj(it.x, ground(it.x, it.z) + it.up, it.z), f = proj(it.x, ground(it.x, it.z), it.z); if (Math.min(Math.hypot(p[0] - s[0], p[1] - s[1]), Math.hypot(f[0] - s[0], f[1] - s[1])) < 34 || (it.flag && s[0] > p[0] - 14 && s[0] < p[0] + 48 && s[1] > p[1] - 70 && s[1] < p[1] + 12)) { act = { kind: 'drag', s, off: [f[0] - s[0], f[1] - s[1]], it, moved: false }; return; } }
    act = { kind: 'pan', s, from: s, at: pointAt(...s), moved: false };
  });
  cv.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return; const s = [e.clientX, e.clientY]; fingers.set(e.pointerId, s);
    if (two && fingers.size === 2) { const [a, b] = [...fingers.values()], q = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; zoom(two.d / Math.max(20, q.d)); if (solid) { cam.a -= Math.atan2(Math.sin(q.a - two.a), Math.cos(q.a - two.a)); cam.p = Math.max(.06, Math.min(1.15, cam.p + (q.y - two.y) * .004)); cam.a -= (q.x - two.x) * .003; } else slide(q.x - two.x, q.y - two.y); two = q; return; }
    if (stroke) { finger = s; dab(s); return; } if (!act) return; const dx = s[0] - act.s[0], dy = s[1] - act.s[1];
    if (act.kind === 'turn') { cam.a -= dx * .006; cam.p = Math.max(.06, Math.min(1.15, cam.p + dy * .005)); act.s = s; dirty = true; return; }
    if (act.kind === 'pan') { if (!act.moved && Math.hypot(s[0] - act.from[0], s[1] - act.from[1]) < 8) return; act.moved = true; slide(dx, dy); act.s = s; return; }
    if (!act.moved && Math.hypot(dx, dy) < 6) return; const p = pointAt(s[0] + act.off[0], s[1] + act.off[1]); if (!p) return; act.moved = true; act.it.x = Math.max(-980, Math.min(980, p[0])); act.it.z = Math.max(-2960, Math.min(1780, p[1])); follow(act.it); if (act.it.flag) legend(); dirty = true;
  });
  const slide = (dx, dy) => { if (solid) { const k = cam.d / vh * 1.25, c = Math.cos(cam.a), s = Math.sin(cam.a), f = dy * k / Math.max(.45, Math.sin(cam.p)); cam.x -= dx * k * c + f * s; cam.z -= -dx * k * s + f * c; } else { cam.x -= dx / scale(); cam.z -= dy / scale(); } cam.x = Math.max(-1000, Math.min(1000, cam.x)); cam.z = Math.max(-2950, Math.min(1750, cam.z)); dirty = true; };
  const lift = e => {
    if (!fingers.delete(e.pointerId)) return; if (two) { if (!fingers.size) two = null; return; } finger = null; dirty = true;
    if (stroke) { stroke = null; commit(true); return; } const a = act; act = null; if (!a || e.type === 'pointercancel') { if (a?.moved && a.kind === 'drag') { build(); } return; }
    if (a.kind === 'drag' && a.moved) { put(a.it, { x: a.it.x, z: a.it.z }); if (a.it.flag) { gather(); show(); } else commit(true); return; }
    if (a.kind === 'drag' && a.it.flag) { if (tab !== 'flags') tab = 'move'; show(); return; }
    if ((a.kind === 'pan' && !a.moved) || (a.kind === 'drag' && !a.moved)) { const l = hits(e.clientX, e.clientY), i = l.findIndex(q => q.id === sel); sel = l.length ? l[(i + 1) % l.length].id : null; tab = 'move'; show(); if (l.length > 1) say('Tap again for what lies next to it.'); }
  };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  // The game listens for keys everywhere. While editing, it must not hear them.
  for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (!body.classList.contains('editing')) return; e.stopImmediatePropagation(); if (t === 'keydown' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); step(e.shiftKey ? 1 : -1); } if (t === 'keydown' && e.key === 'Delete' && cur()) remove(cur()); }, { capture: true });

  // ---- flags: large coloured markers for talking about a place. They are notes, never part of the map that is sent to the game.
  const FLAGS = [['Red', '#FF3B30'], ['Orange', '#FF9500'], ['Yellow', '#FFE100'], ['Green', '#34E065'], ['Cyan', '#28D7F5'], ['Blue', '#5B8CFF'], ['Purple', '#C77DFF'], ['Pink', '#FF7AC8']];
  const flagList = () => (DRAFTS.flags ||= {})[name] ||= [];
  const nearest = f => { let b = null, d = 1e9; for (const i of items) { if (i.list === 'flag' || i.kind === 'ring' || i.kind === 'again') continue; const q = Math.hypot(i.x - f.x, i.z - f.z) - (i.list === 'things' ? i.r : 0); if (q < d) { d = q; b = i; } } return b && d < 150 ? (d < 6 ? 'at ' : Math.round(d) + ' m from ') + b.name : 'open land'; };
  const keyLines = () => [...flagList()].sort((a, b) => a.c - b.c).map(f => { const y = ground(f.x, f.z) + (f.up || 0); return [f.c, `x ${Math.round(f.x)}, z ${Math.round(f.z)}, y ${Math.round(y)}` + (f.up ? ` (${Math.round(f.up)} up)` : ''), nearest(f)]; });
  const heading1 = () => `Mission ${n}: ${LEVELS[n - 1].name} (${name})`;
  function legend() { const l = open ? keyLines() : []; key.hidden = !l.length || (tab !== 'flags' && !cur()?.flag); if (key.hidden) return; key.textContent = ''; key.append(el('b', { textContent: heading1() })); for (const [c, at, by] of l) { const i = el('i', { textContent: c + 1 }); i.style.background = FLAGS[c][1]; key.append(el('div', {}, i, at, el('span', { textContent: by }))); } }
  function flagShape(g, x, y, k, c, on) { // the foot of the pole is the exact spot
    g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, 7); g.strokeStyle = '#000'; g.lineWidth = 5; g.stroke(); g.strokeStyle = FLAGS[c][1]; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -66); g.strokeStyle = '#000'; g.lineWidth = 7; g.stroke(); g.strokeStyle = on ? HOT : '#fff'; g.lineWidth = 3.4; g.stroke();
    g.beginPath(); g.moveTo(1, -67); g.lineTo(46, -67); g.lineTo(37, -51); g.lineTo(46, -35); g.lineTo(1, -35); g.closePath(); g.strokeStyle = on ? '#fff' : '#000'; g.lineWidth = 4; g.stroke(); g.fillStyle = FLAGS[c][1]; g.fill(); g.fillStyle = '#140B04'; g.font = '800 25px Archivo,sans-serif'; g.textAlign = 'center'; g.fillText(c + 1, 18, -42); g.restore(); }
  function drawFlags(g) { for (const it of items) if (it.flag) { const p = proj(it.x, ground(it.x, it.z) + it.up, it.z); if (p[2] < 1 && solid) continue; if (it.up > 1.5 && solid) { const q = proj(it.x, ground(it.x, it.z), it.z); g.strokeStyle = FLAGS[it.flag.c][1]; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); } flagShape(g, p[0], p[1], 1, it.flag.c, it.id === sel); } }
  const plant = (c, x, z) => { const l = flagList(), f = l.find(q => q.c === c); if (f) Object.assign(f, { x: R1(x), z: R1(z) }); else l.push({ c, x: R1(x), z: R1(z), up: 0 }); store(); gather(); };
  function flags() {
    panel.append(el('p', { textContent: 'Drag a flag onto the map. Its foot marks the spot. Then take a screenshot, or save the picture.' })); const tray = el('div', { className: 'tray' });
    FLAGS.forEach(([t, col], c) => { const b = btn('', () => { if (!b.dragged) { plant(c, cam.x, cam.z); show(); say(t + ' flag is in the middle.'); } }); b.setAttribute('aria-label', t + ' flag'); b.innerHTML = `<svg viewBox="-6 -72 56 76"><path d="M0 0V-66" stroke="#fff" stroke-width="4"/><path d="M1-67H46L37-51 46-35H1Z" fill="${col}"/><text x="18" y="-42" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="25" fill="#140B04">${c + 1}</text></svg>`; b.style.opacity = flagList().some(f => f.c === c) ? .4 : 1;
      let from = null; b.onpointerdown = e => { from = [e.clientX, e.clientY]; b.dragged = false; b.setPointerCapture(e.pointerId); }; b.onpointermove = e => { if (!from || (!b.dragged && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8)) return; b.dragged = true; const p = pointAt(e.clientX, e.clientY - 44); if (!p || e.clientY > root.lastChild.getBoundingClientRect().top + 20 && !sheetE) return; plant(c, ...p); legend(); dirty = true; }; b.onpointerup = b.onpointercancel = () => { from = null; if (b.dragged) { setTimeout(() => show(), 30); } }; tray.append(b); });
    const row = el('div', { className: 'row' }), any = flagList().length, sv = btn('Save picture', picture, 'on'), cp = btn('Copy positions', async () => { const t = heading1() + '\n' + keyLines().map(([c, at, by]) => `Flag ${c + 1} ${FLAGS[c][0].toLowerCase()}: ${at}, ${by}`).join('\n'); try { await navigator.clipboard.writeText(t); say('Copied.'); } catch { sheet('Flag positions', el('textarea', { value: t })); } }), cl = btn('Remove all', () => { DRAFTS.flags[name] = []; store(); sel = null; gather(); show(); }, 'bad'); for (const b of [sv, cp, cl]) b.disabled = !any; row.append(sv, cp, cl); panel.append(tray, row);
  }
  function picture() { // the view, the flags and the key in one image, without the buttons
    const l = keyLines(), top = 14 + 41 + l.length * 20 + 8, c = el('canvas'), g = c.getContext('2d'), snap = () => {
      c.width = vw * dpr; c.height = (vh + top) * dpr; g.fillStyle = BG; g.fillRect(0, 0, c.width, c.height); if (solid) g.drawImage(document.getElementById('view'), 0, top * dpr, vw * dpr, vh * dpr); const was = sel; sel = null; overlay(); g.drawImage(cv, 0, top * dpr); sel = was; dirty = true;
      g.scale(dpr, dpr); g.textAlign = 'left'; g.fillStyle = PALE; g.font = '700 16px Archivo,sans-serif'; g.fillText(heading1(), 12, 26); g.font = '500 13px Archivo,sans-serif'; g.fillText(solid ? '3D view' : 'From above. You fly from the bottom to the top (z gets smaller).', 12, 45); l.forEach(([k, at, by], i) => { const y = 65 + i * 20; g.fillStyle = FLAGS[k][1]; g.fillRect(12, y - 13, 20, 17); g.fillStyle = '#140B04'; g.font = '800 13px Archivo,sans-serif'; g.fillText(k + 1, 18, y); g.fillStyle = PALE; g.font = '600 13px Archivo,sans-serif'; g.fillText(at + '   ' + by, 40, y); });
      c.toBlob(async b => { const f = new File([b], `missile-crisis-mission-${n}-flags.png`, { type: 'image/png' }), u = URL.createObjectURL(b), im = el('img', { src: u, alt: 'The map with its flags' }); im.style.cssText = 'width:100%;margin-top:12px;border-radius:8px;user-select:auto;-webkit-user-select:auto'; const row = el('div', { className: 'row' }, btn('Download', () => el('a', { href: u, download: f.name }).click(), 'on')); if (navigator.canShare?.({ files: [f] })) row.prepend(btn('Share', () => navigator.share({ files: [f] }).catch(() => { }), 'on')); sheet('Your picture', row, im); });
    }; if (solid) grab = snap; else snap(); // a 3D picture can only be read in the moment it is drawn
  }
  let grab = null;

  // ---- moving the real object while the finger is still down, so placing feels direct
  function follow(it) {
    if (!solid || it.flag) return; const y = ground(it.x, it.z) + it.up, w = it.was3 ||= { x: it.x0, y: it.y0, z: it.z0 }, dx = it.x - w.x, dy = y - w.y, dz = it.z - w.z, a = it.list === 'add' ? +it.id.split('/')[1] : -1, mine = o => o === it.o || (a >= 0 && o._a === a) || (it.aim?.thing && o === it.aim.thing);
    for (const o of view3?.r.objs || []) if (o.src && mine(o.src)) { o.p0 ||= [o.x, o.y, o.z]; o.x = o.p0[0] + dx; o.y = o.p0[1] + dy; o.z = o.p0[2] + dz; o.M[12] = o.x; o.M[13] = o.y; o.M[14] = o.z; }
    for (const list of ['people', 'trucks', 'guns']) for (const o of W[list]) if (mine(o) || (o.on && mine(o.on))) { const p = o.p0 ||= [o.x, o.y, o.z]; o.x = p[0] + dx; o.y = p[1] + dy; o.z = p[2] + dz; }
    if (it.list === 'aims') { const p = [it.x, y, it.z]; if (it.kind === 'drop') it.o.to = p; else if (it.o.item) it.o.item = p; else it.o.at = p; } if (it.kind === 'ring') Object.assign(it.o, { x: it.x, y, z: it.z });
  }
  function nudger(it) { // fine steps, along the view: hold to glide
    const pad = el('div', { className: 'pad' }); for (const [t, l, r, f] of [['←', 'Left', -1, 0], ['→', 'Right', 1, 0], ['↑', 'Away', 0, 1], ['↓', 'Closer', 0, -1]]) { const b = btn(t, null); b.setAttribute('aria-label', 'Nudge ' + l.toLowerCase()); let on = 0;
      const stop = () => { if (!on) return; on = 0; put(it, { x: it.x, z: it.z }); commit(true); }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); const t0 = on = performance.now(); let last = t0; const c = Math.cos(cam.a), s = Math.sin(cam.a), move = d => { it.x += (r * c - f * s) * d; it.z += (-r * s - f * c) * d; follow(it); if (it.flag) legend(); dirty = true; }; move(.25); const go = now => { if (on !== t0) return; const held = now - t0; if (held > 260) move(Math.min(.05, (now - last) / 1000) * Math.min(30, 3 + (held - 260) / 90)); last = now; requestAnimationFrame(go); }; requestAnimationFrame(go); }; b.onpointerup = b.onpointercancel = stop; pad.append(b); } return pad;
  }

  // ---- shaping the land
  function dab(s) {
    const p = pointAt(...s); if (!p) return; const e = E(), h = e.hills ||= [], [x, z] = p.map(Math.round), l = stroke.last; if (l && Math.hypot(x - l[0], z - l[1]) < bsize * .3) return;
    if (brush === 'wipe') { const near = h.filter(q => Math.hypot(q[0] - x, q[1] - z) < bsize); near.forEach(q => { if (q[4]) q[2] *= .5; else q[3] *= .4; }); e.hills = h.filter(q => q[4] ? q[2] > 8 : Math.abs(q[3]) > .8); }
    else if (brush === 'flat') { stroke.level ??= ground(x, z); h.push([x, z, bsize, R1(stroke.level), 1]); } else h.push([x, z, bsize, R1(brush === 'raise' ? bpower : -bpower)]);
    if (h.length > 600) { h.splice(0, h.length - 600); say('That is as much sculpting as one map can hold. The oldest strokes are fading.'); } stroke.last = [x, z]; SCULPT.set(e.hills); dirty = true;
  }

  // ---- the panel below
  const slider = (text, min, max, st, v, fn, fmt = v => v) => { const o = el('output', { textContent: fmt(v) }), i = el('input', { type: 'range', min, max, step: st, value: v }); i.oninput = () => { o.textContent = fmt(+i.value); fn(+i.value, false); }; i.onchange = () => fn(+i.value, true); return el('label', {}, text, i, o); };
  const m = v => Math.round(v) + ' m', live = (it, k, conv = v => v) => (v, done) => { if (k === 'up') { it.up = v; follow(it); dirty = true; } if (!done) return; put(it, { [k]: conv(v) }); commit(true); };
  const DIMS = { r: ['Radius', 1, 400, 1], h: ['Height', 1, 260, 1], w: ['Half width', 1, 90, .5], d: ['Half length', .5, 160, .5], n: ['How many', 1, 12, 1], sill: ['Window from', 0, 160, 1], gap: ['Window tall', 4, 30, 1] };
  function show() {
    if (!open) tab = 'rules'; viewB.parentNode.hidden = !open;
    for (const k in tabs) tabs[k].classList.toggle('on', k === tab); viewB.textContent = solid ? 'Map' : '3D'; viewB.disabled = !open; for (const k of ['move', 'land', 'add', 'flags']) tabs[k].disabled = !open; const keep = panel.scrollTop; panel.textContent = ''; if (!open) tab = 'rules'; tabs.rules.classList.toggle('on', tab === 'rules');
    ({ move: sel && cur() ? thing : choose, land, add, flags, rules })[tab](); panel.scrollTop = tab === show.t ? keep : 0; show.t = tab; marks();
  }
  function choose() {
    const row = el('div', { className: 'row' }); row.style.marginTop = 0; for (const [k, t] of [['all', 'All'], ['goal', 'Goals'], ['enemy', 'Enemies'], ['build', 'Buildings'], ['land', 'Rocks']]) row.append(btn(t, () => { filter = k; show(); }, filter === k ? 'on' : ''));
    panel.append(row, el('p', { textContent: 'Tap something to select it, then drag it. ' + (solid ? 'Two fingers zoom, turn and tilt.' : 'Two fingers zoom.') })); const list = el('div', { className: 'grid' }); for (const it of items.filter(i => i.group === 'goal' && i.kind !== 'ring')) list.append(btn(it.name, () => { goto(it); sel = it.id; show(); })); panel.append(el('div', { className: 'cat', textContent: 'Go to' }), list);
  }
  function goto(it) { cam.x = it.x; cam.z = it.z; cam.d = solid ? Math.min(cam.d, 130) : Math.min(cam.d, 420); dirty = true; }
  function thing() {
    const it = cur(), o = it.o; panel.append(el('div', { className: 'head' }, el('h3', { textContent: it.name }), btn('Done', () => { sel = null; show(); })));
    if (it.fixed) { panel.append(el('p', { textContent: 'This one drives its own route, so it stays with the mission.' })); } else {
      if (it.part?.hint) panel.append(el('p', { textContent: it.part.hint })); if (it.kind === 'sam' || it.kind === 'flak') panel.append(el('p', { textContent: 'The game gives every gun a twin beside it.' }));
      const lifts = ['boxes', 'guns', 'ring', 'flag'].includes(it.list) || (it.list === 'people' && it.kind !== 'p3') || (it.list === 'aims' && it.kind !== 'drop' && !it.o.thing) || it.kind === 'start' || it.kind === 'heli' || it.part?.lift; if (lifts) panel.append(slider('Off ground', it.kind === 'start' ? 4 : 0, 200, .5, Math.max(0, R1(it.up)), live(it, 'up'), v => v.toFixed(1)));
      const dims = it.list === 'things' ? ['r', 'h'] : it.list === 'boxes' ? ['w', 'd', 'h'] : it.list === 'add' ? Object.keys(it.part.size || {}) : []; if (!['tower', 'crate'].includes(it.kind)) for (const k of dims) { if (it.kind === 'mast' && k === 'r') continue; const [t, a, b, s] = DIMS[k]; panel.append(slider(it.kind === 'patrol' && k === 'r' ? 'Circle' : t, a, Math.max(b, Math.ceil(o[k])), s, R1(o[k]), live(it, k), k === 'n' ? undefined : v => v + ' m')); }
      if (it.list === 'things' || (it.part?.spin) || it.id === 'start' || it.list === 'trucks' || (it.list === 'people' && !it.aim)) { const deg = ((Math.round((o.yaw || 0) * 57.3) % 360) + 360) % 360; panel.append(slider('Facing', 0, 360, 5, deg, live(it, 'yaw', v => v / 57.3), v => v + '°')); }
      if (it.kind === 'p1') { const row = el('div', { className: 'row' }); for (const [k, t] of [['stand', 'Stands'], ['kneel', 'Kneels'], ['charge', 'Charges'], ['rocket', 'Rockets']]) row.append(btn(t, () => { put(it, { temper: k }); commit(); }, o.temper === k ? 'on' : '')); panel.append(row); }
    }
    if (!it.fixed) panel.append(nudger(it));
    const row = el('div', { className: 'row' }); if (it.part?.turn) row.append(btn('Turn', () => { put(it, { turn: o.turn ? 0 : 1 }); commit(); })); if (it.list === 'boxes' && !it.fixed) row.append(btn('Turn', () => { put(it, { w: o.d, d: o.w }); commit(); })); if (!it.fixed && it.list !== 'aims' && it.list !== 'start' && it.kind !== 'p2' && !it.flag) row.append(btn('Copy', () => twin(it)));
    if (it.flag) row.append(btn('All flags', () => { sel = null; tab = 'flags'; show(); }));
    row.append(btn('Fly at it', () => fly(it))); const c = kept().set?.[it.id]; if (c) row.append(btn('Put back', () => { delete E().set[it.id]; commit(); })); if (it.list !== 'aims' && it.list !== 'start' && !it.fixed) row.append(btn('Delete', () => remove(it), 'bad')); panel.append(row);
  }
  function land() {
    const row = el('div', { className: 'row' }); row.style.marginTop = 0; for (const [k, t] of [['raise', 'Raise'], ['lower', 'Lower'], ['flat', 'Flatten'], ['wipe', 'Undo hills']]) row.append(btn(t, () => { brush = k; show(); }, brush === k ? 'on' : ''));
    panel.append(row, slider('Brush size', 25, 300, 5, bsize, v => { bsize = v; }, m), slider('Strength', 1, 40, 1, bpower, v => { bpower = v; }, m)); const L = kept().land || [...LAND], set = (i, f = v => v) => (v, done) => { const q = [...(kept().land || LAND)]; q[i] = f(v); if (i === 1 && q[2] < v + 10) q[2] = v + 10; LAND = q; dirty = true; if (done) { E().land = q; commit(true); } };
    panel.append(el('div', { className: 'cat', textContent: 'Whole map' }), slider('Dunes', 0, 4, .1, L[0], set(0), v => v.toFixed(1)), slider(L[3] < 0 ? 'Flat centre' : 'Road valley', 1, 300, 1, L[1], set(1), m), slider('Dunes full at', 10, 600, 5, L[2], set(2), m)); if (L[3] >= 0) panel.append(slider('Road bend', 0, 120, 1, L[3], set(3), m));
  }
  function add() {
    for (const [k, t] of [['enemy', 'Enemies and people'], ['build', 'Buildings and passages'], ['land', 'Rocks and objects']]) { const gr = el('div', { className: 'grid' }); for (const [id, p] of Object.entries(MAPKIT.parts)) if (p.group === k && !p.hide) gr.append(btn(p.name, () => { if (k === 'enemy' && crowd()) return; const e = E(); (e.add ||= []).push({ t: id, x: Math.round(cam.x), z: Math.round(cam.z) }); sel = 'add/' + (e.add.length - 1); tab = 'move'; commit(); say('Added in the middle. Drag it into place.'); })); panel.append(el('div', { className: 'cat', textContent: t }), gr); }
    panel.append(el('div', { className: 'cat', textContent: 'Boost' }), el('div', { className: 'grid' }, btn('Boost ring', () => { const e = E(); e.rings ||= W.boosts.map(b => [R1(b.x), R1(b.y - ground(b.x, b.z)), R1(b.z)]); e.rings.push([Math.round(cam.x), 8, Math.round(cam.z)]); sel = 'ring/' + (e.rings.length - 1); tab = 'move'; commit(); })));
  }
  function rules() {
    const e = kept(), s = LEVELS[n - 1], set = k => (v, done) => { if (done) { E()[k] = v; commit(true); } }, lights = open ? ['warm', 'cold', 'gold', 'rose', 'blood', 'violet', 'teal', 'green', 'acid', 'bone', 'hell'] : [];
    if (open) {
      const now = W.tint || (W.cold ? 'cold' : 'warm'), gr = el('div', { className: 'row' }); for (const l of lights) gr.append(btn(l[0].toUpperCase() + l.slice(1), () => { E().light = l; commit(); if (!solid) say('Switch to 3D to see the light.'); }, l === now ? 'on' : '')); gr.querySelectorAll('button').forEach(b => b.style.flex = '0 0 auto');
      panel.append(el('div', { className: 'cat', textContent: 'Light' }), gr, el('div', { className: 'cat', textContent: 'Difficulty' }), slider('Your speed', 30, 100, 1, W.speed, set('speed'), v => v + ' m/s'), slider('Your rockets', 1, 6, 1, W.rockets_, set('rockets')), slider('Launches', 1, 6, 1, Math.max(1, Math.round((W.samMax || 2) / 2)), set('sams')), slider('Enemy misses', .4, 4, .1, W.spread || 1, set('spread'), v => v.toFixed(1)));
    } else { panel.append(el('p', { textContent: 'This level is a tunnel. It is shaped by these numbers, and Test fly shows the result.' })); const q = { ...s, ...e }; for (const [k, t, a, b, st] of [['len', 'Length', 100, 2400, 10], ['r', 'Width', 2.4, 9, .1], ['bend', 'Bends', 0, .7, .01], ['speed', 'Speed', 10, 60, 1], ['gap', 'Space between', 14, 70, 1], ['sway', 'Movement', 0, 2, .1], ['wind', 'Wind', 0, 3, .1], ['jewel', 'Jewel at', .1, .95, .01]]) if ((k !== 'gap' || q.kinds?.length) && (k !== 'jewel' || q.jewel)) panel.append(slider(t, a, b, st, q[k] ?? 0, set(k))); }
    const row = el('div', { className: 'row' }); if (open) row.append(btn('Check this map', check)); row.append(btn('Reset this mission', () => { DRAFTS.maps[name] = {}; sel = null; commit(); say('Back to the original. Undo brings your changes back.'); }, 'bad')); panel.append(row);
  }

  // ---- does it still play?
  function check() {
    const bad = [], w = W, free = (x, y, z, a, b, c, l) => { for (let q = 1.5; q < l; q += 1.5) if (w.solid(x + a * q, y + b * q, z + c * q)) return false; return true; };
    const ways = (x, y, z) => { let k = 0; for (let i = 0; i < 24; i++) for (const e of [-.35, 0, .35]) { const a = i * .2618, c = Math.cos(e); if (free(x, y, z, Math.cos(a) * c, Math.sin(e), Math.sin(a) * c, 45)) k++; } return k; };
    for (const a of w.aims) { if (a.item || a.jewel) for (const [p, t] of [[a.item || a.at, a.jewel ? 'The hidden jewel' : a.name], ...(a.to ? [[a.to, a.drop]] : [])]) { const [x, y, z] = p; if (w.solid(x, y, z)) bad.push(t + ' is stuck inside something.'); else { const k = ways(x, y, z); if (!k) bad.push(t + ' has no straight way in.'); else if (a.jewel) bad.push('The hidden jewel can be reached, ' + (k < 4 ? 'but only just.' : k < 16 ? 'and it is hard.' : 'and it is easy.')); } } }
    const h = w.home; if (w.solid(h.x, h.y, h.z)) bad.unshift('The start is inside something.'); else { const [a, c] = heading(h.yaw); if (!free(h.x, h.y, h.z, a, .05, c, 90)) bad.unshift('Something stands right in front of the start.'); }
    if (w.people.length > 150) bad.push('Too many people: ' + w.people.length + '. The game can draw 150.'); sheet('Map check', bad.length ? el('ul', {}, ...bad.map(t => el('li', { textContent: t }))) : el('p', { textContent: 'Nothing is blocked.' }), el('p', { textContent: 'This looks for blocked starts and goals. Only a test flight tells you how it feels.' }));
  }

  // ---- sending the work on
  let sheetE = null; function sheet(title, ...kids) { sheetE?.remove(); sheetE = el('div', { className: 'sheet' }, el('div', { className: 'head' }, el('h3', { textContent: title }), btn('Close', () => { sheetE.remove(); sheetE = null; })), ...kids); root.append(sheetE); }
  const changed = () => Object.fromEntries(Object.entries(DRAFTS.maps).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(MAPS[k] || {})));
  function menu() {
    const out = changed(), names = Object.keys(out), text = 'Missile Crisis map changes\n' + JSON.stringify(out), box = el('textarea', { placeholder: 'Paste map changes here' }), info = el('p');
    info.textContent = names.length ? 'Changed: ' + names.map(k => (LEVELS.find(s => (s.mission || MAPKIT.cave(s)) === k) || { name: k }).name).join(', ') + '.' : 'Nothing has been changed yet.';
    const copy = btn('Copy my changes', async () => { try { await navigator.clipboard.writeText(text); info.textContent = 'Copied. Paste it to Claude in the project, and the maps go into the real game.'; } catch { box.value = text; box.focus(); box.select(); info.textContent = 'Copy the text below, then paste it to Claude in the project.'; } }), file = btn('Save as a file', () => { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: 'missile-crisis-maps.txt' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); copy.disabled = file.disabled = !names.length; copy.className = 'on';
    const load = btn('Load pasted changes', () => { try { const q = JSON.parse(box.value.slice(box.value.indexOf('{'))); if (!q || typeof q !== 'object' || Array.isArray(q)) throw 0; const known = new Set(LEVELS.map(s => s.mission || MAPKIT.cave(s))), good = Object.entries(q).filter(([k, v]) => known.has(k) && v && typeof v === 'object'); if (!good.length) throw 0; const old = name; for (const [k, v] of good) { name = k; H(); DRAFTS.maps[k] = v; const h = H(); h.list.splice(h.at + 1); h.list.push(JSON.stringify(v)); h.at = h.list.length - 1; } name = old; store(); sel = null; build(); show(); sheetE.remove(); sheetE = null; say('Loaded.'); } catch { info.textContent = 'That text does not hold any map changes.'; } });
    sheet('Your maps', el('p', { textContent: 'Your edits are saved in this browser as you go. Players see them only after they are added to the game.' }), info, el('div', { className: 'row' }, copy, file), box, el('div', { className: 'row' }, load));
  }

  // ---- flying it
  const hush = v => { for (const a of window.__sounds || []) try { v ? a.suspend() : a.resume(); } catch { } };
  function fly(it) {
    MAPKIT.from = null; if (it) { let a = solid ? cam.a : 0, far = 330; const x = it.x + Math.sin(a) * far, z = it.z + Math.cos(a) * far; let y = Math.max(ground(x, z) + 14, ground(it.x, it.z) + Math.min(it.up, 60) + 4); for (let i = 0; i < 20 && W.solid(x, y, z); i++) y += 6; MAPKIT.from = { x, z, y, yaw: yawOf(it.x - x, it.z - z) }; }
    body.classList.remove('editing'); hush(false); N.load(n); N.start(n); if (it && N.state.L.intro) N.state.L.intro = .05;
  }
  function back() { MAPKIT.from = null; body.classList.add('editing'); hush(true); N.title(n); build(); show(); }
  function view(v) { solid = v; if (v) { cam.d = Math.min(cam.d, 420); if (stale) build(); } else { cam.d = Math.max(cam.d, 420); cam.a = 0; } show(); }
  function go(k) { n = k; sel = null; filter = 'all'; tab = 'move'; build(); if (open) { const t = W.spot(W.aims[0]); cam.x = t[0]; cam.z = t[2]; cam.d = solid ? 260 : 700; cam.a = 0; } show(); store(); }
  LEVELS.forEach((s, i) => pick.append(el('option', { value: i + 1, textContent: (s.bonus ? 'Bonus' : i + 1) + '  ' + s.name }))); pick.onchange = () => go(+pick.value);
  addEventListener('pointerdown', () => { if (body.classList.contains('editing')) setTimeout(() => hush(body.classList.contains('editing')), 60); }, { capture: true });
  setInterval(() => { if (body.classList.contains('editing')) hush(true); }, 1500);
  const frame = () => { requestAnimationFrame(frame); if (!body.classList.contains('editing')) return; if (msgT && performance.now() > msgT) { note.textContent = ''; msgT = 0; } if (dirty) { dirty = false; overlay(); } };
  const first = LEVELS.some(s => (s.mission || MAPKIT.cave(s)) === DRAFTS.at) ? LEVELS.findIndex(s => (s.mission || MAPKIT.cave(s)) === DRAFTS.at) + 1 : LEVELS.findIndex(s => s.mission) + 1; pick.value = first; go(first); frame(); document.fonts?.ready.then(() => dirty = true);
  window.mapEditor = { get items() { return items; }, get W() { return W; }, cam, go, view, fly, back, get solid() { return solid; }, proj };
}
