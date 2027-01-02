// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// Free roam's marker. Set it anywhere in the air, and every rocket after that starts there, facing the same way. One tap goes back to it at any time, even while the last rocket is still burning.
const TYNE_SPOT = {
  key: 'missile-crisis-tyne-marker', read() { try { const a = JSON.parse(localStorage.getItem(this.key)); return Array.isArray(a) && a.length === 5 && a.every(Number.isFinite) ? a : null; } catch { return null; } },
  write(a) { if (typeof DEV !== 'undefined' && DEV.on) return; try { a ? localStorage.setItem(this.key, JSON.stringify(a)) : localStorage.removeItem(this.key); } catch { } },
  fit(W) { W.spawn = this.read(); W.setMarker = () => this.set(W); W.clearMarker = () => { if (!W.spawn) return false; W.spawn = null; this.write(null); W.say('Marker removed.'); W.sounds.push('pick'); return true; }; W.toMarker = () => this.go(W); },
  set(W) { const m = W.m; if (W.off || W.scene) return false; W.spawn = [m.x, m.y, m.z, m.yaw, m.pitch].map(v => +v.toFixed(3)); this.write(W.spawn); W.popAt = { t: 0 }; W.say('Marker set. Hold to remove.'); W.sounds.push('found'); return true; },
  go(W) { if (!W.spawn || W.scene || W.end || W.intro > 0 || W.lift) return false; if (W.off) { W.between = 1e-4; W.hurry = true; } else this.place(W, true); return true; }, // a rocket already spent is not waited for
  place(W, fresh) { const [x, y, z, yaw, pitch] = W.spawn, was = W.again.y; if (fresh) { Object.assign(W.m, { x, y, z, yaw }); W.again.y = y; W.again.yaw = yaw; W.reenter(); W.again.y = was; W.hull = HULL; W.fuel = 1; W.boost = Math.max(2, W.boost); W.near = Infinity; W.slow = 0; } Object.assign(W.m, { x, y, z, yaw, pitch, v: 44, roll: 0, sx: 0, sy: 0 }); W.launched = true; W.popAt = { t: 0 }; W.quiet = 0; W.sounds.push('whisk'); },
  draw(W, r, eye, c) { // a tall beam with a ring at the height you start from, and an arrow for the way you face
    if (!W.spawn) return; const [x, y, z, yaw] = W.spawn, d = Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z), [hx, hz] = heading(yaw), g = Math.max(.2, ground(x, z)), s = Math.max(1, Math.min(5, d / 130)), pop = W.popAt ? Math.max(0, 1 - (c - (W.popAt.c ??= c)) / .7) : 0, dim = Math.min(1, Math.max(.15, (d - 6) / 40));
    for (let i = 0; i < 150; i++) { const q = ((i + c * 2.2) % 150) / 150, h = g + (y + 130 - g) * q; r.put(x, h, z, (1.15 - .8 * q) * dim + .2 * (i % 5 === 0), s * .8, 2); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283 + c * (k ? -.5 : .5), w = 5 + k * 1.6 + pop * 26, lift = Math.sin(c * 2 + k) * .4; if (k && i % 6 > 3) continue; r.put(x + Math.cos(a) * w, y + lift, z + Math.sin(a) * w, 1.2 * dim + pop, s, 2); }
    for (let i = 0; i < 27; i++) { const u = i % 9, side = Math.floor(i / 9) - 1, f = side ? 11 - u * .42 : 6.5 + u * .5, w = side * u * .36; r.put(x + hx * f - hz * w, y, z + hz * f + hx * w, 1.3 * dim, s, 2); }
  },
};
