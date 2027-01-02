// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// Rubble. Every blast throws loose grit and tumbling chunks. They fall, bounce, roll, slide downhill, heap up on
// each other and stay where they come to rest until another blast throws them again.
const CHUNK_DOTS = 26;
const CHUNK_SHAPES = (() => { // six broken blocks: dots on the faces of rough, lopsided boxes
  const r = rngFrom(77); return Array.from({ length: 6 }, () => { const e = [.5 + r() * .55, .35 + r() * .4, .45 + r() * .6], q = []; for (let i = 0; i < CHUNK_DOTS; i++) { const f = i % 6, a = f >> 1, s = f & 1 ? 1 : -1, p = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], n = [0, 0, 0]; p[a] = s; n[a] = s; const cut = 1 - .28 * Math.max(0, Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) - 1.9); q.push(p[0] * e[0] * cut, p[1] * e[1] * cut, p[2] * e[2] * cut, ...n); } return new Float32Array(q); });
})();

class Debris {
  // floor(x, z): height of the ground. wall(x, y, z): null, or [nx, ny, nz, depth] when the point is inside something solid.
  constructor(grit, chunks, floor, wall, scale = 1) {
    Object.assign(this, { N: grit, M: chunks, floor, wall, scale }); this.a = new Float32Array(grit * 10); // x y z vx vy vz heat size light ground
    this.on = new Uint8Array(grit); this.next = 0; this.used = 0; this.chunks = []; this.turn = 0; this.piles = new Map(); this.landed = 0; this.awake = 0; this.dirty = true;
  }
  grit(x, y, z, vx, vy, vz, heat, size, light) { const i = this.next, o = i * 10, a = this.a; this.next = (i + 1) % this.N; this.used = Math.max(this.used, i + 1); a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = vx; a[o + 4] = vy; a[o + 5] = vz; a[o + 6] = heat; a[o + 7] = size; a[o + 8] = light; a[o + 9] = this.floor(x, z); this.on[i] = 1; }
  chunk(x, y, z, vx, vy, vz, r, heat, light = 1) {
    const q = Math.random, c = { x, y, z, vx, vy, vz, r, heat, light, shape: Math.floor(q() * 6), wx: (q() - .5) * 16, wy: (q() - .5) * 16, wz: (q() - .5) * 16, m: [1, 0, 0, 0, 1, 0, 0, 0, 1], sleep: false, still: 0 }; if (this.chunks.length >= this.M) { const k = this.chunks.findIndex(o => o.sleep), old = this.chunks.splice(Math.max(0, k), 1)[0]; if (old.cell) this.heap(old, -1); } this.chunks.push(c); return c;
  }
  key(x, z) { const s = 1.1 * this.scale; return Math.floor(x / s) * 73856 + Math.floor(z / s); }
  heap(c, s) { if (s > 0) c.cell = this.key(c.x, c.z); this.piles.set(c.cell, Math.max(0, (this.piles.get(c.cell) || 0) + s * c.r * .8)); if (s < 0) c.cell = 0; }
  top(x, z) { return this.floor(x, z) + (this.piles.size ? this.piles.get(this.key(x, z)) || 0 : 0); }
  // The dirt and stone a blast tears loose. dir: which way most of it flies, or null for all round.
  burst(x, y, z, R, k, dir, light = 1) {
    const q = Math.random, s = this.scale, g = this.floor(x, z), rays = Array.from({ length: 9 }, () => [q() * 6.283, .5 + q()]); this.shove(x, y, z, R * 2.2, 15 * s);
    for (let i = 0, n = 1500 * k; i < n; i++) { const ray = rays[i % 9], a = i % 3 ? ray[0] + (q() - .5) * .34 : q() * 6.283, e = .3 + q() * 1.1, v = (5 + 27 * Math.pow(q(), 1.7) * (i % 3 ? ray[1] : .8)) * Math.sqrt(R / 9) * s, w = R * .4 * Math.sqrt(q()); let vx = Math.cos(a) * Math.cos(e) * v, vy = Math.sin(e) * v, vz = Math.sin(a) * Math.cos(e) * v; if (dir) { vx = vx * .55 + dir[0] * v * .75; vy = vy * .6 + dir[1] * v * .75; vz = vz * .55 + dir[2] * v * .75; } this.grit(x + Math.cos(a) * w, Math.max(g + .1, y + (q() - .4) * R * .25), z + Math.sin(a) * w, vx, vy, vz, q() < .45 ? 1.1 + q() * .7 : .25 * q(), .5 + q() * q() * .75, light * (.9 + q() * 1.1)); }
    for (let i = 0, n = 84 * k; i < n; i++) { const a = q() * 6.283, e = .45 + q() * .9, v = (6 + q() * 15) * Math.sqrt(R / 9) * s, r = (.2 + Math.pow(q(), 2) * 1.15) * s; let vx = Math.cos(a) * Math.cos(e) * v, vy = Math.sin(e) * v, vz = Math.sin(a) * Math.cos(e) * v; if (dir) { vx = vx * .5 + dir[0] * v * .8; vy = vy * .6 + dir[1] * v * .8; vz = vz * .5 + dir[2] * v * .8; } this.chunk(x + Math.cos(a) * R * .3, Math.max(g + r, y), z + Math.sin(a) * R * .3, vx, vy, vz, r, .3 + q() * .9, light); }
  }
  // Something with a volume comes apart: half extents w, h, d round x, y, z.
  shatter(x, y, z, w, h, d, k, vx = 0, vz = 0, light = 1) { const q = Math.random, s = this.scale, u = () => q() * 2 - 1; for (let i = 0, n = 340 * k; i < n; i++) this.grit(x + u() * w, y + u() * h, z + u() * d, vx + u() * 5 * s, u() * 4 * s, vz + u() * 5 * s, q() * .3, .5 + q() * .7, light * (.6 + q() * .7)); for (let i = 0, n = 20 * k; i < n; i++) this.chunk(x + u() * w, y + u() * h, z + u() * d, vx + u() * 4 * s, u() * 3 * s, vz + u() * 4 * s, (.25 + q() * q() * .9) * s, q() * .3, light); }
  shove(x, y, z, R, f) { // a later blast moves what is already lying there
    const a = this.a; for (let i = 0; i < this.used; i++) { const o = i * 10, dx = a[o] - x, dy = a[o + 1] - y, dz = a[o + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < R && this.on[i]) { const k = f * (1 - d / R) / (d + .5) * (.5 + Math.random()); this.on[i] = 1; a[o + 3] += dx * k; a[o + 4] += f * (1 - d / R) * (.3 + Math.random() * .8); a[o + 5] += dz * k; } }
    for (const c of this.chunks) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, c.y - y, dz); if (d < R) { const k = f * (1 - d / R) * (.5 + Math.random() * .5) / (d + .5); if (c.cell) this.heap(c, -1); c.sleep = false; c.still = 0; c.vx += dx * k; c.vz += dz * k; c.vy += f * (1 - d / R) * .7; c.wx += dz * k; c.wz -= dx * k; } else if (c.sleep && c.y - c.r * .6 > this.floor(c.x, c.z) + .3) c.sleep = false; }
  }
  step(dt) {
    if (dt <= 0) return; const a = this.a, G = 20 * this.scale, air = Math.exp(-dt * .42), t = ++this.turn, q = Math.random; let awake = 0; this.landed = 0;
    for (let i = 0; i < this.used; i++) {
      const o = i * 10, st = this.on[i]; if (a[o + 6] > 0) { a[o + 6] = a[o + 6] < .004 ? 0 : a[o + 6] * (1 - dt * (st === 2 ? .55 : .95)); awake++; } if (st !== 1) continue; awake++;
      a[o + 4] -= G * dt; a[o + 3] *= air; a[o + 5] *= air; let x = a[o] + a[o + 3] * dt, y = a[o + 1] + a[o + 4] * dt, z = a[o + 2] + a[o + 5] * dt;
      if (y < a[o + 9] + 1.5 || (t + i) % 6 === 0) a[o + 9] = this.floor(x, z);
      if (this.wall && (t + i) % 2 === 0) { const h = this.wall(x, y, z); if (h) { x += h[0] * h[3]; y += h[1] * h[3]; z += h[2] * h[3]; const v = a[o + 3] * h[0] + a[o + 4] * h[1] + a[o + 5] * h[2]; if (v < 0) { a[o + 3] -= h[0] * v * 1.3; a[o + 4] -= h[1] * v * 1.3; a[o + 5] -= h[2] * v * 1.3; } if (h[1] > .5) { a[o + 3] *= .7; a[o + 5] *= .7; if (Math.abs(a[o + 4]) < .9 && Math.abs(a[o + 3]) + Math.abs(a[o + 5]) < .4) this.on[i] = 2; } } }
      const g = a[o + 9] + .06; if (y <= g) { // touch down
        y = g; const v = -a[o + 4]; if (v > 7) this.landed++; a[o + 4] = v > 1.6 ? v * (.18 + q() * .24) : 0; const e = .5, sx = this.floor(x + e, z) - a[o + 9], sz = this.floor(x, z + e) - a[o + 9]; a[o + 3] = a[o + 3] * .66 - sx * 2.2; a[o + 5] = a[o + 5] * .66 - sz * 2.2; if (v < 1.6 && Math.abs(a[o + 3]) + Math.abs(a[o + 5]) < .55 + q() * .5) this.on[i] = 2;
      }
      a[o] = x; a[o + 1] = y; a[o + 2] = z;
    }
    for (const c of this.chunks) {
      if (c.heat > 0) { c.heat = c.heat < .01 ? 0 : c.heat * (1 - dt * .5); awake++; } if (c.sleep) continue; awake++; c.vy -= G * dt; c.vx *= 1 - dt * .15; c.vz *= 1 - dt * .15; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const w = Math.hypot(c.wx, c.wy, c.wz); if (w > .01) this.spin(c, c.wx / w, c.wy / w, c.wz / w, w * dt);
      if (this.wall) { const h = this.wall(c.x, c.y, c.z); if (h) { c.x += h[0] * h[3]; c.y += h[1] * h[3]; c.z += h[2] * h[3]; const v = c.vx * h[0] + c.vy * h[1] + c.vz * h[2]; if (v < 0) { c.vx -= h[0] * v * 1.35; c.vy -= h[1] * v * 1.35; c.vz -= h[2] * v * 1.35; } if (h[1] > .5) this.rub(c, dt); } }
      const g = this.top(c.x, c.z), low = c.r * .55; if (c.y < g + low) { const v = -c.vy; c.y = g + low; if (v > 5) this.landed += 3; c.vy = v > 1.3 ? v * .3 : 0; const e = .7, sx = this.floor(c.x + e, c.z) - this.floor(c.x, c.z), sz = this.floor(c.x, c.z + e) - this.floor(c.x, c.z); c.vx -= sx * 7 * dt; c.vz -= sz * 7 * dt; this.rub(c, dt, v > 1.3); }
    }
    this.awake = awake; if (awake) this.dirty = true;
  }
  rub(c, dt, hit) { // friction turns sliding into rolling, and rolling into rest
    const k = hit ? .72 : Math.exp(-dt * 3.4); c.vx *= k; c.vz *= k; const f = hit ? .5 : Math.min(1, dt * 9); c.wx += (c.vz / c.r - c.wx) * f; c.wz += (-c.vx / c.r - c.wz) * f; c.wy *= k; const v = Math.hypot(c.vx, c.vz); if (v < .5 && Math.abs(c.vy) < .8) { c.still += dt; if (c.still > .15) { c.sleep = true; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = 0; this.heap(c, 1); } } else c.still = 0;
  }
  spin(c, x, y, z, a) { const s = Math.sin(a), k = Math.cos(a), u = 1 - k, r = [k + x * x * u, x * y * u - z * s, x * z * u + y * s, y * x * u + z * s, k + y * y * u, y * z * u - x * s, z * x * u - y * s, z * y * u + x * s, k + z * z * u], m = c.m, o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j]; c.m = o; }
  // Writes every dot as x, y, z, light, size, red. Light below zero means lit by the scene. Returns the number of dots.
  write(out, light) {
    let n = 0; const a = this.a, S = light || SUN; for (let i = 0; i < this.used; i++) { const o = i * 10, h = a[o + 6]; out[n] = a[o]; out[n + 1] = a[o + 1]; out[n + 2] = a[o + 2]; out[n + 3] = h > .12 ? h : -a[o + 8]; out[n + 4] = a[o + 7]; out[n + 5] = 0; n += 6; }
    for (const c of this.chunks) { const p = CHUNK_SHAPES[c.shape], m = c.m; for (let i = 0; i < CHUNK_DOTS; i++) { const k = i * 6, x = p[k], y = p[k + 1], z = p[k + 2], nx = p[k + 3], ny = p[k + 4], nz = p[k + 5], l = Math.max(0, (m[0] * nx + m[1] * ny + m[2] * nz) * S[0] + (m[3] * nx + m[4] * ny + m[5] * nz) * S[1] + (m[6] * nx + m[7] * ny + m[8] * nz) * S[2]); out[n] = c.x + (m[0] * x + m[1] * y + m[2] * z) * c.r; out[n + 1] = c.y + (m[3] * x + m[4] * y + m[5] * z) * c.r; out[n + 2] = c.z + (m[6] * x + m[7] * y + m[8] * z) * c.r; const b = (.35 + 2 * l) * c.light; out[n + 3] = c.heat > .15 && i % 3 === 0 ? c.heat : -b; out[n + 4] = .62 + .25 * Math.min(1, c.r); out[n + 5] = 0; n += 6; } }
    return n / 6;
  }
}
