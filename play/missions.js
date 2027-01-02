// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The layout of each open-air mission. W is the World being built; see its building blocks in world.js.
const startAt = (W, x, z, up, yaw = 0) => Object.assign(W.m, { x, z, y: ground(x, z) + up, yaw });
const flockAt = (W, x, z, k) => { for (let i = 0; i < k; i++) { const a = x + W.R(-14, 14), b = z + W.R(-12, 12); W.birds.push({ x: a, z: b, y: ground(a, b) + .3, vx: 0, vy: 0, vz: 0, up: false, ph: W.R(0, 6), i }); } };
const MESAS = [[-430, -520, 170, 150], [380, -760, 230, 200], [-900, -300, 260, 230], [700, -200, 150, 120], [60, -1250, 420, 170], [560, 700, 140, 130], [-620, 620, 170, 160]];
const technical = (W, x, z, yaw, o = {}) => { const c = W.car('truck', x, z, yaw, { parked: true, ...o }); W.rider(c, 0, -1.4, 1.4, { long: 330, rate: .085, wild: .95, rest: .8 }); return c; };

const MISSIONS = {
  desert(W) {
    const R = W.R, thing = W.thing.bind(W); startAt(W, 0, 1300, 16); W.fire = [6, 4];
    MESAS.forEach(([x, z, r, h], i) => thing('mesa', x, z, r, h, 0, i));
    for (let i = 0; i < 26; i++) { const z = 1130 - i * 33, side = i % 3 === 0 ? 0 : i % 2 ? 1 : -1, x = side * R(38, 120) + R(-22, 22), r = R(4, 10); if (z > 590 && z < 665) continue; if (z < 330 && Math.abs(x) < 30) continue; thing('spire', x, z, r, R(24, 62), R(0, 6), i); }
    thing('spire', -31, 628, 11, 47, 0, 91); thing('spire', 31, 628, 12, 47, 0, 92); W.arch = { a: [-34, ground(-31, 628) + 40, 628], b: [34, ground(31, 628) + 40, 628], r: 6.5 };
    [[-24, -10, 7], [-34, 14, 6], [-12, -34, 9], [16, -30, 6], [30, -8, 7], [36, 18, 5], [-8, 30, 5], [20, 36, 6], [-44, -30, 6], [44, -34, 6], [-52, 2, 5]].forEach(([x, z, r], i) => thing('tent', x, z, r, r * .95, R(0, 3), i));
    [[-58, 44], [60, 40], [4, -66]].forEach(([x, z], i) => thing('tower', x, z, 2.6, 15, 0, i));
    for (let i = 0; i < 16; i++) { const a = R(0, 6.28), d = R(12, 52); thing('crate', Math.cos(a) * d, Math.sin(a) * d, 1.3, 1.6, a, i); }
    thing('fuel', 50, -63, 1.6, 3); thing('fuel', 41, -52, 1.6, 3, 0, 1); thing('fuel', 24, -34, 1.6, 3, 0, 2); thing('spire', -27, -27, 4.6, 37, 0, 5);
    const away = W.car('truck', 46, -58, 2.5); W.car('truck', 56, -52, 2.4); W.car('truck', -60, -48, -2.2); technical(W, -40, 52, .4); technical(W, 74, 6, -.6);
    W.route = [[90, -110], [150, -200], [170, -330], [120, -480], [140, -640], [200, -820], [260, -1100]];
    W.circle(6, 4, 3.6, 7, { sit: 1, act: 'sit' }); W.circle(-16, 20, 1.8, 4, { act: 'talk' }); W.circle(26, 8, 1.6, 3, { act: 'talk' }); W.circle(-32, -18, 1.8, 4, { act: 'talk' }); W.circle(6, 44, 1.6, 3, { act: 'talk' });
    W.wander(18, -50, 50, -45, 48); W.patrol(10, 0, 0, 72, 62);
    W.target = W.person(2, 0, -14, { act: 'walk', way: [[0, -14], [12, -10], [6, -20], [-6, -12]], leg: 0, size: 1.12, escape: { car: away } });
    for (let i = 0; i < 3; i++) W.person(1, 2, -16, { act: 'follow', off: [Math.cos(i * 2.1) * 3.4, Math.sin(i * 2.1) * 3.4], close: true, rank: i });
    for (let i = 0; i < 4; i++) W.person(1, 36 + i * 3, 590 + (i % 2) * 5, { act: i < 2 ? 'talk' : 'walk', way: [[36 + i * 3, 590], [14 - i * 6, 604]], leg: 0, post: true });
    for (let i = 0; i < 6; i++) { const w = [[-60 + i * 8, 850 + i * 1.5], [160 + i * 8, 838 + i * 1.5]]; W.person(3, w[0][0], w[0][1], { act: 'walk', way: w, leg: 1, far: true, slow: 1.7, size: 1.15 }); if (i % 2 === 0) W.person(0, w[0][0] + 2, w[0][1] - 3, { act: 'walk', way: w.map(q => [q[0] + 2, q[1] - 3]), leg: 1, far: true, slow: 1.7 }); }
    const pole = thing('mast', 58, 584, 2.6, 25, .3, 5), mast = [58, ground(58, 584) + 10, 584]; const hole = W.tunnel(-120, 560, 5, 58, .75, 2); W.again = { x: 0, z: 700 };
    W.aims = [W.aim('primary', 'The Courier', W.target), W.aim('secondary', 'The radio mast', mast, { r: 9, thing: pole, why: 'Calls for help.', then: w => w.mute('The radio is dead. Nobody can call for help.') }), W.jewel([hole.x, hole.y, hole.z], 'Deep in a hollow rock.')]; W.rocketCount = 4; W.spread = 1.7;
    for (let i = 0; i < 5; i++) W.person(3, -66 + (i % 3) * 5, 18 + i * 4, { act: 'stand', size: 1.1 });
    flockAt(W, 22, 392, 44);
  },

  // An airbase that is ready for you.
  airbase(W) {
    const R = W.R, thing = W.thing.bind(W); startAt(W, -40, 1500, 14); W.samMax = 1; W.reachWin = 5.5;
    MESAS.forEach(([x, z, r, h], i) => thing('mesa', x * 1.1, z - 60, r, h, 0, i));
    for (let i = 0; i < 20; i++) { const z = 1330 - i * 45, x = (i % 2 ? 1 : -1) * R(30, 150) + R(-20, 20); thing('spire', x, z, R(6, 13), R(22, 48), 0, i + 7); }
    for (let i = 0; i < 4; i++) if (i !== 2) W.box(-88, -60 + i * 34, 13, 12, 9, { style: 'hangar' }); // hangars
    const bay = ground(-88, 8); for (const s of [-1, 1]) W.box(-88, 8 + s * 10.5, 13, 1.5, 9, { y: bay, style: 'hangar' }); W.box(-88, 8, 13, 12, 2, { y: bay + 9, style: 'hangar' }); W.box(-88, 13.5, 1.2, 1.2, 9, { y: bay }); W.box(-94, 3.5, 1.2, 1.2, 9, { y: bay }); // one stands open at both ends
    const gen = [64, ground(64, -56) + 12, -46]; W.box(64, -56, 15, 9, 7, { style: 'office' }); W.box(-14, -50, 9, 7, 6, { style: 'office' }); W.shelter = [-14, -40]; W.box(64, -56, 4, 4, 22, { style: 'office' }); W.box(72, 10, 9, 12, 6, { style: 'office' });
    [[-66, 74], [70, 70], [0, -96]].forEach(([x, z], i) => thing('tower', x, z, 2.6, 15, 0, i));
    for (let i = 0; i < 18; i++) thing('crate', R(-60, 50), R(-60, 60), 1.3, 1.6, R(0, 6), i);
    W.gun('sam', -30, 96); W.gun('sam', 104, -10, { every: 7 }); W.gun('sam', -118, -8, { every: 8 }); W.gun('flak', 34, 88); W.gun('flak', -62, 40, { every: .5 }); W.gun('flak', 26, -84, { every: .5 });
    W.gun('light', -66, 74, { up: ground(-66, 74) + 13, face: 0, arc: 1 }); W.gun('light', 70, 70, { up: ground(70, 70) + 13, face: .1, arc: 1, pace: .4 }); W.gun('light', 30, 560, { face: 0, arc: 1.3, pace: .6 });
    const away = W.car('truck', -48, -84, 3); W.car('truck', -38, -92, 3); technical(W, 10, 74, 0); technical(W, 96, 44, .5); technical(W, -96, 66, -.5);
    const plane = W.car('plane', -30, 30, 2.09, { leaves: { name: 'plane', v: 40, pull: 6, lift: 33, rise: 9, time: 30 }, steps: { foot: [-8, 5.6], door: [-1.7, 5.6], up: 1.45, time: 2.6 } }), [rx, rz] = heading(2.09); /* it takes off towards you */ for (let i = 0; i < 13; i++) for (const s of [-1, 1]) W.box(-30 + rx * (i * 10 - 8) - rz * s * 9, 30 + rz * (i * 10 - 8) + rx * s * 9, .25, .25, .5, { style: 'post' }); // lamps along the runway
    W.things = W.things.filter(o => { const a = (o.x + 30) * rx + (o.z - 30) * rz, b = -(o.x + 30) * rz + (o.z - 30) * rx; return o.kind !== 'crate' || a < -14 || a > 135 || Math.abs(b) > 11; });
    W.route = [[-40, -170], [-20, -300], [60, -430], [60, -600], [-40, -800], [-80, -1100]];
    for (const [x, z] of [[-52, -74], [-46, -74], [-52, -68], [-46, -68], [-40, -71]]) thing('fuel', x, z, 2, 4.2);
    W.circle(20, 20, 2, 5, { act: 'talk' }); W.circle(-30, 10, 2, 4, { act: 'talk' }); W.wander(18, -60, 50, -50, 56); W.patrol(12, 0, 0, 92, 84); W.wander(6, -50, 40, -40, 40, { kind: 1 });
    W.target = W.person(2, 30, -20, { act: 'walk', way: [[30, -20], [14, -30], [2, -14], [20, -8]], leg: 0, size: 1.14, escape: { car: plane, load: 11 } });
    W.rocketCount = 4; W.spread = 1.7;
    W.aims = [W.aim('primary', 'The General', W.target), W.aim('secondary', 'The generator', gen, { r: 10, why: 'Powers the radar and the runway.', then: w => { w.guns.forEach(g => g.kind === 'light' && (g.dead = true)); w.target.escape.blocked = true; w.mute('No power. The launchers are blind and the plane is grounded.'); } }), W.errand('The cake', [96, 300], 'The Morale Tent', [-84, 168], { zone: [70, 320, 80], clue: 'Pick up the cake. Drop it at the Morale Tent.', got: 'You have the birthday cake. Take it to the Morale Tent.', thanks: 'Cake delivered. Enemies hold fire for seven seconds.', dropped: 'The cake can be picked up again.' }), W.jewel([-88, bay + 4.6, 8], 'Jewel in the open hangar.')]; thing('tent', -84, 180, 7, 7, 0, 3); thing('crate', 96, 300, 1.3, 1.6, 0, 1); W.again = { x: -20, z: 760 };
    for (let i = 0; i < 5; i++) { const [x, z] = W.beside(plane, [-5.8 + i * .85, 5.6]); W.box(x, z, .45, .45, .3 + i * .29, { style: 'post' }); } // the steps up to its door
    for (const [kind, side, on] of [['flak', -34, 210], ['sam', 40, 300], ['flak', 36, 430]]) { const [x, z] = W.beside(plane, [side, on]); W.gun(kind, x, z, { wakes: true, every: kind === 'sam' ? 6 : .5 }); } // under its way out, and asleep until he boards
    for (let i = 0; i < 4; i++) W.person(1, 30, -18, { act: 'follow', off: [Math.cos(i * 1.6) * 3.4, Math.sin(i * 1.6) * 3.4], close: true, rank: i });
    for (let i = 0; i < 4; i++) W.person(1, 26 + i * 3, 566 + (i % 2) * 5, { act: 'talk', post: true });
    W.lines = { radio: 'The whole base has seen you.' }; W.cut = { a0: -.9, a1: -1.5, d0: 24, d1: 13, h: 1.4 }; flockAt(W, -30, 760, 30);
  },

  // Forty-one floors up. The shutters start to close as soon as anyone sees you.
  highrise(W) {
    const R = W.R, B = (...a) => W.box(...a), F = 96, H = 7.5; startAt(W, 0, 1180, 52); W.spread = .9; W.reachWin = 7;
    for (let k = 0; k < 13; k++) for (const s of [-1, 1]) { // the avenue
      const z = 1010 - k * 78, w = R(17, 24); B(s * (33 + w), z, w, R(26, 33), R(50, 150), { style: 'glass' }); if (k % 2) B(s * (95 + R(0, 30)), z + R(-20, 20), 24, 28, R(70, 190), { style: 'glass' }); }
    [[-2, 930, 34, 2.4, 40, 7], [0, 790, 34, 2, 74, 6], [0, 640, 34, 2.4, 50, 8], [0, 500, 34, 2, 84, 6], [0, 380, 34, 2.4, 61, 7]].forEach(([x, z, w, d, y, h]) => B(x, z, w, d, h, { y, style: 'bridge' })); // walkways between the towers
    B(-18, 860, 9, 9, 58, { style: 'glass' }); B(-18, 860, 9, 9, 21, { y: 67, style: 'glass' }); for (const s of [-1, 1]) B(-18 + s * 7.4, 860, 1.6, 9, 9, { y: 58, style: 'wall' }); /* a storey with no walls in the way */ B(19, 710, 9, 10, 112, { style: 'glass' }); B(-19, 570, 9, 9, 104, { style: 'glass' }); B(18, 440, 9, 9, 92, { style: 'glass' }); B(-20, 300, 8, 9, 78, { style: 'glass' });
    for (const [x, z] of [[-80, -110], [76, -120], [0, -190], [130, 40], [-135, 20]]) B(x, z, 28, 28, R(90, 210), { style: 'glass' });
    B(0, 0, 17, 17, F, { style: 'glass' }); B(0, 0, 17, 17, 62, { y: F + H, style: 'glass' }); B(0, -12, 17, 5, H, { y: F }); B(-14, 5, 3, 12, H, { y: F }); B(14, 5, 3, 12, H, { y: F }); // the tower with one room left open
    W.door = { x: 0, z: 17, w: 11, y: F, h: H, k: 0, time: 26 };
    B(0, 3, 4, 1.3, 1.1, { y: F, style: 'desk' });
    const room = [-9.8, 9.8, -5.6, 14.5, F], inn = { room }; W.target = W.person(2, 0, 0, { ...inn, act: 'speech', yaw: 3.14, size: 1.1, escape: { at: [8.6, -5], wait: 30, lift: { at: [13, 6], room: [-15, 15, -15, 15, F + H + 62], pace: 5, load: 8, car: null } }, pace: 3 });
    B(-19, 566, 4, 3, 5, { y: 104, style: 'shed' }); B(20.5, 6, 3, 3, F + 24, { style: 'lift' });
    W.again = { x: 0, z: 1060, y: 84, yaw: 0 };
    W.shelter = [-6, -4.5]; 
    W.person(0, 22, 712, { room: [12, 26, 702, 718, 112], act: 'stand', yaw: 0, temper: 'cower' }); W.spread = 1.5;
    W.aims = [W.aim('primary', 'The Broker', W.target), W.aim('secondary', 'The power house', [-19, 107, 566], { r: 8, why: 'Powers the shutters, lift and launchers.', then: w => { w.door.stuck = true; w.target.escape.blocked = true; w.guns.forEach(g => g.dead = true); w.mute('No power. Shutters, lift and launchers stop.'); } }), W.jewel([-18, 62.5, 860], 'Jewel behind an open window above the avenue.')];
    for (let i = 0; i < 6; i++) W.person(0, -5 + i * 2, 5.6, { ...inn, act: i % 2 ? 'talk' : 'listen', yaw: 0 }); for (const x of [-7.5, 7.5]) W.person(1, x, -2, { ...inn, act: 'stand', yaw: 3.14, temper: 'stand' });
    for (const [x, z, h] of [[-18, 860, 88], [19, 710, 112], [-19, 570, 104], [18, 440, 92], [-20, 300, 78]]) for (let i = 0; i < 2; i++) W.person(1, x - 4 + i * 8, x === 19 ? z - 7 : z + 6, { room: [x - 7, x + 7, z - 7, z + 7, h], act: 'walk', way: x === 19 ? [[x - 6, z - 7], [x + 6, z - 7]] : [[x - 6, z + 6], [x + 6, z + 6]], leg: i, temper: i ? 'kneel' : 'stand' }); // rooftop guards
    W.car('heli', 60, 300, 0, { home: [0, 118, 150, 46] }); W.car('heli', -60, 620, 0, { home: [0, 104, 610, 26] });
    const roof = F + H + 62; W.target.escape.lift.car = W.car('heli', -4, -2, 3.14, { y: roof, leaves: { name: 'helicopter', yaw: 3.14, v: 25, high: roof - 8, floor: roof, near: 19, time: 27 } });
    W.samMax = .5; W.rocketCount = 4; W.gun('sam', -60, 830, { up: 152, floor: 118, every: 8 }); W.gun('sam', 62, 520, { up: 152, floor: 118, every: 8 }); W.gun('light', 18, 440, { up: 93, face: 0, arc: .7 }); W.gun('light', -19, 570, { up: 105, face: 0, arc: .7, pace: .7 });
    W.wander(16, -28, 28, 20, 420, { far: false }); W.traffic = [[-9, 1], [-14, 1], [9, -1], [14, -1]];
    W.lines = { seen: 'They have seen you. The shutters are closing.', bolt: W.who + ' is calling the lift.', radio: 'The whole tower has seen you.' }; W.cut = { a0: .3, a1: -.05, d0: 44, d1: 21, h: 1.5 }; W.range = 1500;
  },

  // A simulated range: three stands of blocks in a row on an open grid. Each has one tower with a window right through it and a target in the window.
  // The rocket goes in at one side and out at the other. Half of what guards the high-rise is here too.
  range(W) {
    const R = W.R, H = 8.5, B = (x, z, w, d, h, o) => W.box(x, z, w, d, h, { style: 'sim', ...o }); startAt(W, 0, 2900, 52); W.range = 3600; W.spread = 1.1; W.pierce = true; W.panes = []; W.hits = [];
    const guard = (x, z, h) => { B(x, z, 8, 8, h); W.person(1, x - 4, z + 5, { room: [x - 7, x + 7, z - 7, z + 7, h], act: 'walk', way: [[x - 6, z + 6], [x + 6, z + 6]], leg: 0, temper: 'stand' }); };
    const stand = (i, X, Z, Y, top) => {
      B(X, Z, 17, 17, Y); B(X, Z, 17, 17, top, { y: Y + H }); for (const s of [-1, 1]) B(X + s * 14, Z, 3, 17, H, { y: Y });
      for (let a = -4; a <= 4; a++) for (let b = -2; b <= 2; b++) { const x = X * .5 + a * 46 + R(-7, 7), z = Z + b * 46 + R(-7, 7), w = R(9, 15); if (Math.abs(x - X) < 36 + w || R(0, 1) < .3) continue; const h = Math.abs(x) < 40 ? R(16, Math.max(18, Y - 18)) : R(20, 135); B(x, z, w, w, h); }
      for (let k = 0; k < 9; k++) { const x = X + (k % 2 ? 1 : -1) * R(34, 170), z = Z + R(-120, 120), w = R(3, 6), y = R(70, 150); if (!W.inBox(x, y + w, z, w + 6)) B(x, z, w, w, w * 2, { y }); } // blocks that hang in the air
      const p = W.person(2, X, Z, { y: Y, room: [X - 10, X + 10, Z - 6, Z + 6, Y], act: 'stand', yaw: 3.14, size: 1.7, numb: true, gold: true }), door = { x: X, z: Z + 17.2, w: 11, y: Y, h: H, k: 0, time: 34 }, fr = { x: X, y: Y, z0: Z + 17, w: 11, h: H }; W.panes.push({ ...fr, z: Z + 16.4 }, { ...fr, z: Z - 16.8 });
      W.aims.push(W.aim('primary', 'Target ' + (i + 1), p, { num: i + 1, hole: { x: X, y: Y, z: Z, w: 11, h: H, d: 17 }, door, then: w => { if (w.aims.some(a => a.hole && !a.done)) w.say('Target ' + (i + 1) + ' destroyed.'); } }));
    };
    W.aims = []; stand(0, 0, 2130, 46, 44); stand(1, -72, 1180, 96, 60); stand(2, 58, 230, 70, 90);
    guard(44, 2230, 40); guard(-120, 1280, 88); guard(-28, 1285, 78); guard(12, 330, 58); guard(106, 325, 66);
    B(-28, 1100, 7, 7, 92); W.gun('light', -28, 1100, { up: 93, face: 0, arc: .7 }); B(112, 160, 8, 8, 104); W.gun('sam', 112, 160, { up: 104, floor: 50, every: 8 }); W.samMax = .5; W.car('heli', -40, 900, 0, { home: [-10, 108, 800, 46] });
    B(150, 1180, 9, 9, 58); B(150, 1180, 9, 9, 21, { y: 67 }); for (const s of [-1, 1]) B(150 + s * 7.4, 1180, 1.6, 9, 9, { y: 58 }); W.boxes = W.boxes.filter(b => (b.z === 1180 && Math.abs(b.x - 150) < 8) || Math.abs(b.x - 150) > 26 + b.w || Math.abs(b.z - 1180) > 120); W.aims.push(W.jewel([150, 62.5, 1180], 'Jewel in a tower right of Target 2.'));
    W.rocketCount = 3; const next = w => w.aims.find(a => a.hole && !a.done);
    W.script = w => {
      const a = next(w), m = w.m; if (!a) { if (w.cleared && !w.off && !w.shut_ && (w.wait_ = (w.wait_ ?? .7) - w.dt_) <= 0) { w.shut_ = true; w.finale_(); } return; }
      if (w.on_ !== w.fired) { w.on_ = w.fired; for (const q of w.aims) if (q.door && !q.door.broken) q.door.k = 0; } // each rocket finds the windows open again
      const h = a.hole; w.door = a.door; w.again = { x: h.x * .8, z: h.z + 640, y: h.y + 6, yaw: 0 }; const d = m.z - h.z;
      if (!w.off && d < 620 && d > 0 && !a.door.broken) { if (!a.door.told) { a.door.told = true; w.say('The window is closing.'); } a.door.k = Math.min(1, a.door.k + w.dt_ / a.door.time); }
    };
    W.lines = { seen: 'They have seen you.', radio: 'The launchers are armed.' }; W.cut = { a0: .5, a1: -.05, d0: 70, d1: 30, h: 2 };
  },

  // Three cars, three red lights. Only one is true.
  motorcade(W) {
    const R = W.R; startAt(W, roadX(1350), 1350, 13); W.range = 2300; W.reachWin = 4;
    for (let i = 0; i < 34; i++) { const z = 1220 - i * 92, s = i % 2 ? 1 : -1; W.thing('spire', roadX(z) + s * R(20, 62), z, R(5, 11), R(18, 52), 0, i); }
    for (let i = 0; i < 5; i++) { const z = 760 - i * 560, x = roadX(z); W.thing('spire', x - 21, z, 8, 30, 0, i); W.thing('spire', x + 21, z, 8, 30, 0, i + 5); W.box(x, z, 22, 3, 5, { y: ground(x, z) + 17, style: 'bridge' }); }
    const bx = roadX(200); W.box(bx + 9, 200, 4.5, 3, 9.6, { y: ground(bx, 200) + 7.6, style: 'bridge' }); // one side of the second bridge hangs low
    const way = []; for (let z = 700; z > -2700; z -= 60) way.push([roadX(z), z]); const car = (model, k, o) => W.car(model, roadX(820 - k * 15), 820 - k * 15, 0, { route: way, lane: 0, go: true, v: 24, vmax: 27, panic: 37, ...o });
    const lead = car('truck', 6, {}); W.rider(lead, 0, -1.4, 1.4, { long: 300, rate: .13 }); const a = car('car', 5, { double: true }), b = car('car', 3.6, {}), c = car('car', 2.2, { double: true }); const tail = car('truck', .6, {}); W.rider(tail, 0, -1.4, 1.4, { long: 300, rate: .13, face: 3.14 }); const tail2 = car('truck', -.7, {}); W.rider(tail2, 0, -1.4, 1.4, { long: 300, rate: .14, face: 3.14 });
    const order = [a, b, c], pick = Math.floor(Math.random() * 3); order.forEach((q, i) => q.double = i !== pick); W.doubles = order.filter(q => q.double);
    W.target = W.person(2, b.x, b.z, { state: 'ride', seat: order[pick], escape: { car: order[pick] } }); W.gone = q => q.z < -2450;
    W.car('heli', 0, 500, 0, { home: [0, 40, 0, 30] }); W.script = w => { const h = w.trucks.find(q => q.model === 'heli'), t = w.target.seat; h.home = [t.x, ground(t.x, t.z) + 36, t.z - 40, 26]; };
    for (let i = 0; i < 7; i++) { const z = 420 - i * 360, x = roadX(z) + (i % 2 ? 13 : -13); W.gun(i % 3 === 2 ? 'sam' : 'flak', x + (i % 2 ? 9 : -9), z - 12, { every: i % 3 === 2 ? 7 : .55 }); for (let k = 0; k < 4; k++) W.person(1, x + k * 1.6, z + k * 3, { act: 'talk', hold: true, temper: ['stand', 'rocket', 'kneel', 'stand'][k] }); if (i % 2) W.wander(5, x + 6, x + 20, z - 40, z - 10); }
    W.rocketCount = 4; W.spread = 2.5; W.again = w => { const t = w.goal(), z = t[2] + 380; return { x: roadX(z), z }; };
    W.aims = [W.aim('primary', 'The Judge', W.target), W.aim('secondary', 'The radio truck', lead, { why: 'Warns every launcher on the road.', then: w => { w.trucks.forEach(c => c.panic = 24); w.mute('The radio truck is gone. No launcher knows you are coming.'); } }), W.errand('Form 27', [roadX(150) + 16, 150], 'The Office of Forms', [roadX(-330) - 17, -330], { zone: [roadX(150) + 16, 150, 80], clue: 'A request for more request forms.', got: 'You have Form 27. Take it to the Office of Forms.', thanks: 'Form 27 delivered.', dropped: 'Form 27 can be picked up again.' }), W.jewel([bx + 8.5, ground(bx + 8.5, 200) + 3.7, 200], 'Under a bridge, in the low gap.')];
    W.lines = { seen: 'The motorcade has seen you.', radio: 'All cars are speeding up.' }; W.cut = { a0: -1.9, a1: -2.6, d0: 26, d1: 15, h: 2 };
  },

  // A train on its way to the border, and a tunnel at the end of the line.
  train(W) {
    const R = W.R; startAt(W, 26, 1500, 14); W.range = 2600;
    for (let i = 0; i < 46; i++) { const z = 1360 - i * 85, s = i % 2 ? 1 : -1; W.thing('spire', s * R(24, 74), z, R(5, 12), R(16, 56), 0, i); }
    for (let i = 0; i < 26; i++) { const z = 1300 - i * 150; for (const s of [-1, 1]) W.box(s * 6.4, z, .5, .5, 11, { style: 'post' }); W.box(0, z, 7, .6, 1, { y: ground(0, z) + 10.4, style: 'post' }); } // gantries over the line
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) W.box(s * 1.1, 1300 - i * 440, .12, 220, .25, { style: 'rail' });
    W.thing('mesa', 0, -2650, 330, 210, 0, 3); W.thing('mesa', -420, -1200, 200, 160, 0, 1); W.thing('mesa', 460, -300, 220, 190, 0, 2); W.thing('mesa', 420, -1900, 200, 150, 0, 5);
    const cars = []; for (let i = 0; i < 9; i++) cars.push(W.car('train', 0, 880 - i * 20.6, 0, { go: true, v: 27, vmax: 27, engine: i === 8, tank: i === 6, fuel: i === 6 }));
    const seat = cars[8]; W.gold = true; W.target = W.person(2, 0, 0, { state: 'ride', seat, escape: { car: seat } }); W.line = -2290; W.gone = c => c.z < W.line;
    cars.forEach((c, i) => { if (i < 7) for (let k = 0; k < (i % 2 ? 2 : 1); k++) W.rider(c, 0, -5 + k * 9, 4.2, { long: 230, rate: .16, wild: 1.3, face: 3.14 * k, temper: 'stand' }); });
    W.car('heli', 60, 700, 0, { home: [0, 40, 0, 30] }); W.script = w => { const h = w.trucks.find(q => q.model === 'heli'); h.home = [0, 34 + ground(0, seat.z), seat.z + 10, 48]; if (!gem.done) { gem.at = h.wreck ? [gem.at[0], Math.max(ground(gem.at[0], gem.at[2]) + 3.6, gem.at[1] - .2), gem.at[2]] : [h.x, h.y - 5.5, h.z]; gem.rope = !h.wreck; } };
    for (let i = 0; i < 7; i++) { const z = 560 - i * 420, s = i % 2 ? 1 : -1; W.gun(i % 2 ? 'sam' : 'flak', s * 22, z, { every: i % 2 ? 7 : .5 }); for (let k = 0; k < 3; k++) W.person(1, s * (16 + k * 2), z + 8, { act: 'talk', hold: true, temper: ['stand', 'rocket', 'kneel'][k] }); }
    W.laserMax = 1; for (let i = 0; i < 7; i++) W.laser((i % 2 ? -1 : 1) * 38, 760 - i * 420); // lasers along the line
    W.rider(cars[7], 0, 3, 4.2, { kind: 0, temper: 'cower' }); const gem = W.jewel([60, 40, 700], 'Jewel hanging from a helicopter.', { zone: [0, 740, 120], moves: true, r: 5 }); W.rocketCount = 6; W.flakErr = 30; W.guard(cars[3], seat, 'flak'); W.guard(cars[5], seat, 'sam'); W.spread = 2.5; W.again = w => ({ x: 20, z: Math.max(...w.trucks.filter(c => c.model === 'train').map(c => c.z)) + 330 });
    W.aims = [W.aim('primary', 'The Witness', W.target, { why: 'In the engine, at the front of the train.' }), W.aim('secondary', 'The gun car', cars[3], { why: 'Its cannon guard the engine.', then: w => w.say('The cannon are silent.') }), W.aim('secondary', 'The missile car', cars[5], { why: 'Its missiles guard the engine.', then: w => { for (const k of w.rockets) if (k.keen) k.lost = true; w.say('The missile car is gone.'); } }), W.aim('secondary', 'The signal car', cars[1], { why: 'Alerts the launchers along the line.', then: w => w.mute('The train can no longer call ahead. The launchers stay quiet.') }), gem];
    W.lines = { seen: 'The guards on the roof have seen you.', radio: 'The whole train is armed.' }; W.cut = { a0: -1.2, a1: -1.75, d0: 34, d1: 19, h: 1.5 }; W.hitLow = 1.1;
  },

  // Two on the stage, one in the crowd, three rockets.
  summit(W) {
    const R = W.R, B = (...a) => W.box(...a), P = (x, z, r = 1.3, h = 15) => W.thing('pillar', x, z, r, h); startAt(W, 0, 1450, 14);
    MESAS.forEach(([x, z, r, h], i) => W.thing('mesa', x * 1.15, z - 120, r, h, 0, i)); for (let i = 0; i < 22; i++) { const z = 1290 - i * 44, x = (i % 2 ? 1 : -1) * R(26, 120); W.thing('spire', x, z, R(5, 11), R(20, 52), 0, i); }
    B(0, -52, 62, 13, 24, { style: 'palace' }); const base = ground(0, -52); B(0, -52, 16, 16, 25, { style: 'palace' }); B(0, -52, 16, 16, 3, { y: base + 33, style: 'palace' }); for (const s of [-1, 1]) B(s * 11, -52, 5, 16, 8, { y: base + 25, style: 'wall' }); /* the tower has a room open to the wind */ B(-72, 0, 11, 48, 15, { style: 'palace' }); B(72, 0, 11, 48, 15, { style: 'palace' }); // the palace round the court
    for (let i = -5; i <= 5; i++) P(i * 7, -28); B(0, -33, 39, 6.5, 2.4, { y: ground(0, -33) + 15, style: 'slab' }); for (const s of [-1, 1]) { B(s * 40, 52, 20, 1.6, 7, { style: 'wall' }); P(s * 19, 52, 1.8, 13); for (let i = 0; i < 5; i++) P(s * 56, -24 + i * 14, 1, 11); }
    B(0, 52, 21, 2, 3, { y: ground(0, 52) + 13, style: 'slab' });
    for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) W.person(0, (i - 4) * 4.2 + R(-.8, .8), -4 + r * 5 + R(-.6, .6), { act: 'listen', yaw: R(-.12, .12) });
    const pad = [-42, 14], ride = W.car('heli', ...pad, 3.14, { leaves: { name: 'helicopter', yaw: 3.14, v: 25, high: ground(...pad) + 34, time: 27 } }); W.shelter = [-6, -35];
    const desk = [44, 15.6]; B(44, 13, 2.2, .7, 1.2, { style: 'desk' }); B(44, 12.6, 1.7, .25, 1.5, { y: ground(44, 13) + 1.2, style: 'desk' }); W.terminal = { x: 44, y: ground(44, 13) + 1.2, z: 13, box: W.boxes[W.boxes.length - 1], under: W.boxes[W.boxes.length - 2] }; W.rocketCount = 4;
    const s = [[-6, -46], [6, 46]].map(([x, to]) => W.person(2, x, -22, { act: 'speech', yaw: 3.14, size: 1.1, escape: { at: desk, wait: 9, codes: true, name: 'launch terminal', next: x < 0 ? { car: ride, load: 16 } : { at: [to, -35], wait: 110 } }, pace: 4.6 })), ghost = W.people.filter(p => p.act === 'listen')[31]; ghost.temper = 'run';
    W.target = s[0]; W.spread = 2.4; W.aims = [W.aim('primary', 'The Chairman', s[0], { why: 'Carries the launch codes.' }), W.aim('secondary', 'The Treasurer', s[1], { why: 'Also carries the launch codes.', then: w => { w.grounded = true; if (!w.target.escape.codes) w.target.escape.blocked = true; w.mute('Both targets are gone.'); } }), W.jewel([0, base + 29, -52], 'Jewel in the palace attic.', { zone: [0, -52, 90] })]; W.again = { x: 0, z: 640 }; W.boxes.filter(b => b.style === 'slab').forEach(b => { b.props = W.things.filter(o => o.kind === 'pillar' && Math.abs(o.z - b.z) < 6 && Math.abs(o.x - b.x) < b.w + 1); b.need = Math.min(3, b.props.length); });
    for (let i = 0; i < 4; i++) W.person(1, 0, -20, { act: 'follow', off: [(i - 1.5) * 2.6, 3], close: true, rank: i }); W.patrol(12, 0, 0, 96, 92); W.wander(8, -50, 50, 36, 48, { kind: 1 });
    for (const x of [-72, 72]) { W.gun('flak', x, -20, { up: 15.4, floor: 14 }); W.gun('sam', x, 26, { up: 15.4, floor: 14, every: 6.5 }); W.gun('light', x, 44, { up: 15.4, arc: .9, pace: x > 0 ? .45 : .6 }); } W.gun('sam', 0, -52, { up: 36.4, floor: 14 }); W.gun('light', 0, 640, { arc: 1.3, pace: .7 }); W.gun('flak', 40, 330);
    for (const [x, z] of [[-46, 880], [52, 500], [-58, 250], [46, 118], [-48, 84]]) W.laser(x, z);
    technical(W, -34, 74, 0); technical(W, 34, 74, 0); technical(W, 0, 96, 0); W.car('heli', 0, 100, 0, { home: [0, 46, 60, 60] }); for (let i = 0; i < 4; i++) W.person(1, 6 + i * 3, 646, { act: 'talk', post: true });
    W.samMax = 2; W.lines = { seen: 'They have seen you.', bolt: 'They are running for the launch terminal.', radio: 'They have seen you.' }; W.cut = { a0: .55, a1: .1, d0: 34, d1: 19, h: 2 }; flockAt(W, 0, 180, 40);
  },

  // The mountain. Blind it, break the great door, then go in.
  bunker(W) {
    const R = W.R, B = (...a) => W.box(...a); startAt(W, roadX(1650), 1650, 13); const X = roadX(0), G = ground(X, 0); W.again = { x: roadX(640), z: 640 };
    for (let i = 0; i < 38; i++) { const z = 1530 - i * 39, s = i % 2 ? 1 : -1; W.thing('spire', roadX(z) + s * R(15, 58), z, R(5, 12), R(20, 60), 0, i); }
    for (const z of [1240, 860, 430]) { const x = roadX(z); W.thing('spire', x - 20, z, 8, 28, 0, z); W.thing('spire', x + 20, z, 8, 28, 0, z + 1); B(x, z, 21, 3, 6, { y: ground(x, z) + 13, style: 'bridge' }); }
    W.thing('mesa', X, -402, 330, 230, 0, 4); W.thing('mesa', X - 330, -120, 220, 170, 0, 1); W.thing('mesa', X + 340, -100, 230, 190, 0, 2);
    B(X - 28, -8, 17, 14, 30, { y: G - 2, style: 'wall' }); B(X + 28, -8, 17, 14, 30, { y: G - 2, style: 'wall' }); B(X, -8, 11.5, 14, 17, { y: G + 11, style: 'wall' }); B(X, -21, 11, 1, 13, { y: G - 1 });
    W.door = { x: X, z: 6.5, w: 11, y: G, h: 11, k: 1 }; B(X - 62, 34, 7, 6, 8, { style: 'office' }); for (const [a, b] of [[-52, 46], [-46, 40], [30, 50]]) W.thing('fuel', X + a, b, 2, 4);
    W.box(roadX(330) - 44, 330, 6, 5, 6, { style: 'office' }); W.spread = 2.2; const pipe = W.tunnel(roadX(1010) - 74, 1010, 6.4, 56, .32, 5);
    W.aims = [W.aim('primary', 'The great door', [X, G + 5.5, 6.5], { r: 8, then: w => { w.door.broken ||= { x: X, y: G + 5, z: 8, t: 0 }; w.say('The door is open.'); } }), W.aim('secondary', 'The generator', [X - 62, ground(X - 62, 34) + 5, 38], { r: 9, why: 'Powers the radar.', then: w => { w.guns.forEach(g => g.kind === 'light' && (g.dead = true)); w.mute('The radar is off. The launchers are blind.'); } }), W.errand('Left boots', [roadX(900) + 34, 900], 'Quartermaster', [roadX(330) - 30, 330], { zone: [roadX(900) + 34, 900, 80], clue: 'Pick up the boots. Drop them at the Quartermaster.', got: 'You have the boots. Take them to the Quartermaster.', thanks: 'Boots delivered.', dropped: 'The boots can be picked up again.' }), W.jewel([pipe.x, pipe.y, pipe.z], 'Jewel inside the old mine.')];
    for (const s of [-1, 1]) { W.gun('sam', X + s * 28, -4, { up: G + 28.4, floor: 9, every: 6 }); W.gun('flak', X + s * 20, 44); W.gun('light', X + s * 36, 0, { up: G + 28.4, arc: .7, pace: s > 0 ? .5 : .7 }); technical(W, X + s * 13, 36, 0); technical(W, X + s * 24, 70, 0); }
    [[1060, 'flak'], [900, 'light'], [700, 'sam'], [560, 'flak'], [330, 'light'], [260, 'flak'], [210, 'sam']].forEach(([z, k], i) => { const x = roadX(z) + (i % 2 ? 17 : -17); W.gun(k, x, z, { arc: 1.3 }); for (let j = 0; j < 3; j++) W.person(1, x + j * 2, z + 6, { act: 'talk', hold: true, temper: ['stand', 'rocket', 'kneel'][j] }); });
    W.laserMax = 1; for (const [z, s] of [[1180, 1], [960, -1], [760, 1], [400, 1], [190, -1]]) W.laser(roadX(z) + s * 30, z, { every: 4.5 });
    W.wander(16, X - 26, X + 26, 14, 80, { kind: 1 }); W.wander(12, X - 20, X + 20, 12, 60); W.car('heli', X, 200, 0, { home: [X, G + 40, 150, 50] }); W.car('heli', X, 700, 0, { home: [roadX(720), G + 42, 720, 40] });
    W.fire = [X + 8, 24]; W.flakErr = 32; W.rocketCount = 5; W.samMax = 2; W.lines = { seen: 'They have seen you.', radio: 'Everyone is firing.' }; W.cut = { a0: .42, a1: .05, d0: 62, d1: 34, h: 9 };
  },
};
