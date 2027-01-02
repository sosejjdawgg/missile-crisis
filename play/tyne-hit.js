// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// What the missile touches on the Tyne: bridge steel bar by bar, bridge stone block by block, and the city by its scanned heights.
class TyneSolid {
  constructor(bridges, city, road) { this.road = road; // bridges: [{ key, x, z, yaw, K }], city(x, z): height of whatever is built there, or 0
    this.city = city; this.bridges = bridges.map(b => {
      const by = new Map(), add = (lo, hi, it) => { for (let k = Math.floor(lo / 8); k <= Math.floor(hi / 8); k++) { by.has(k) || by.set(k, []); by.get(k).push(it); } };
      for (const r of b.K.rods) add(Math.min(r[0], r[3]) - r[6] - 1, Math.max(r[0], r[3]) + r[6] + 1, r); for (const q of b.K.blocks) add(q[0] - 1, q[1] + 1, q);
      let far = 0, wide = 0, top = 0; for (const v of [...b.K.m.v, ...b.K.b.v]) { far = Math.max(far, Math.abs(v[0])); wide = Math.max(wide, Math.abs(v[2])); top = Math.max(top, v[1]); }
      return { ...b, by, far: far + 2, wide: wide + 2, top: top + 2, c: Math.cos(b.yaw), s: Math.sin(b.yaw) };
    });
  }
  at(x, y, z, e = .27) { // the name of the bridge, 'city', or null
    for (const b of this.bridges) {
      if (y > b.top) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, w = -dx * b.s + dz * b.c; if (Math.abs(u) > b.far || Math.abs(w) > b.wide) continue;
      for (const q of b.by.get(Math.floor(u / 8)) || []) {
        if (q.length === 6) { if (u > q[0] - e && u < q[1] + e && y > q[2] - e && y < q[3] + e && w > q[4] - e && w < q[5] + e) return b.key; continue; }
        const ax = q[3] - q[0], ay = q[4] - q[1], az = q[5] - q[2], t = Math.max(0, Math.min(1, ((u - q[0]) * ax + (y - q[1]) * ay + (w - q[2]) * az) / (ax * ax + ay * ay + az * az))), X = u - q[0] - ax * t, Y = y - q[1] - ay * t, Z = w - q[2] - az * t; if (X * X + Y * Y + Z * Z < (q[6] + e) ** 2) return b.key;
      }
    }
    if (this.city && y < this.city(x, z) + e) { const r = typeof TYNE_ROOMS === 'undefined' ? null : TYNE_ROOMS.at(x, z); if (!r || r.hit(x, y, z, e)) return 'city'; }
    return this.road?.(x, y, z, e) ? 'road' : null;
  }
}
