// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// A city of dots. Whatever loses its footing falls, and lands, and stays there.
{
  const canvas = document.getElementById('blast'), FREE = 1, DOWN = 2;
  const paint = dotPainter(canvas, `attribute vec2 a; attribute vec2 b; uniform vec2 uRes; uniform float uD,uG; varying vec4 c; ${DOT_WARM}
    void main(){ gl_Position=vec4(a/uRes*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); gl_PointSize=max(1.,uG*uD*b.y*(.45+.75*pow(min(b.x,1.),.7))); c=vec4(warm(min(b.x,1.05)),smoothstep(.02,.12,b.x)); }`, { a: 2, b: 2 }, ['uRes', 'uD', 'uG']);
  if (paint) {
    let W, H, D, G, cols, rows, n = 0, cell, X, Y, VX, VY, HX, HY, base, heat, state, size, pile, P, B, floor, rockets = [], trail = [], flash = [], still = 0, mend = 0, wake = () => { };
    const EXTRA = 3400, moon = [], rand = Math.random;
    // The skyline is drawn small, in greys, and each pixel that is not black becomes one dot.
    function plan() {
      const m = document.createElement('canvas'); m.width = cols; m.height = rows; const g = m.getContext('2d', { willReadFrequently: true }); let seed = 4; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, grey = v => g.fillStyle = `rgb(${v},${v},${v})`;
      let x = Math.round(cols * .03); const tall = rows * (small ? .74 : .92), mid = cols * .6; while (x < cols * .97) {
        const near = 1 - Math.min(1, Math.abs(x - mid) / (cols * .6)), w = Math.round(14 + r() * 17), h = Math.round(tall * (.16 + .2 * r() + .64 * near * near * (.5 + .5 * r()))), y = rows - h; if (x + w > cols * .98) break;
        grey(52 + r() * 16 | 0); g.fillRect(x, y, w, h); grey(120); g.fillRect(x + w - 2, y, 2, h); grey(150); g.fillRect(x, y, w, 1); // the lamp stands to the right
        for (let j = y + 3; j < rows - 4; j += 4) for (let i = x + 2; i < x + w - 3; i += 3) { const lit = r(); grey(lit > .8 ? 250 : lit > .62 ? 165 : 14); g.fillRect(i, j, 2, 2); }
        if (r() > .55) { grey(110); const t = x + (w >> 1); g.fillRect(t, y - Math.round(5 + r() * 10), 1, 16); grey(255); } else if (r() > .4) { grey(95); g.fillRect(x + 3, y - 4, 6, 3); g.fillRect(x + 4, y - 1, 1, 1); g.fillRect(x + 7, y - 1, 1, 1); }
        x += w + Math.round(r() * 5);
      }
      return g.getImageData(0, 0, cols, rows).data;
    }
    function build() {
      [W, H, D] = fit(canvas); G = Math.max(3.1, Math.sqrt(W * H / (small ? 24000 : 46000))); cols = Math.floor(W / G); floor = H - Math.max(26, H * .07); rows = Math.floor(floor / G); const px = plan(), pts = []; cell = new Int32Array(cols * rows).fill(-1);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const v = px[(j * cols + i) * 4] / 255; if (v > .02) { cell[j * cols + i] = pts.length; pts.push([(i + .5) * G, floor - (rows - j - .5) * G, v]); } }
      n = pts.length; [X, Y, VX, VY, HX, HY, base, heat, size] = Array.from({ length: 9 }, () => new Float32Array(n)); state = new Uint8Array(n); pts.forEach(([x, y, v], i) => { X[i] = HX[i] = x; Y[i] = HY[i] = y; base[i] = v * v * .86 + .1; size[i] = 1; });
      pile = new Float32Array(cols); P = new Float32Array((n + EXTRA) * 2); B = new Float32Array((n + EXTRA) * 2); moon.length = 0; { const R = Math.min(W, H) * (small ? .19 : .17), mx = W * (small ? .3 : .19), my = H * (small ? .6 : .5); for (let i = 0; i < 1500; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * R; moon.push([mx + Math.cos(a) * d, my + Math.sin(a) * d, .5 + .5 * rand() + .25 * Math.cos(a + .6) * d / R, .5 + rand() * .55]); } for (let i = 0; i < 300; i++) { const a = rand() * 6.283, d = R * (1.05 + rand() * rand() * 2); moon.push([mx + Math.cos(a) * d, my + Math.sin(a) * d, .1 + .12 * rand(), .5]); } }
      rockets = []; trail = []; flash = []; still = 0; mend = 0; draw();
    }
    const at = (x, y) => [Math.floor(x / G), rows - 1 - Math.floor((floor - y) / G)];
    function hit(x, y) {
      const R = Math.min(W, 900) * (.05 + .018 * rand()) + 14; flash.push({ x, y, t: 0 });
      for (let i = 0; i < n; i++) { const dx = X[i] - x, dy = Y[i] - y, d = Math.hypot(dx, dy) * (1 + .22 * Math.sin(Math.atan2(dy, dx) * 5 + x)); if (d > R * 1.25) { heat[i] = Math.max(heat[i], .35 * Math.exp(-(d - R) / (R * .7))); continue; }
        if (state[i] === 0 && d > R) { heat[i] = 1; continue; } const f = (1 - d / (R * 1.4)) * (260 + rand() * 520), k = Math.hypot(dx, dy) + 2; if (state[i] === 0) loosen(i); if (state[i] === DOWN) { state[i] = FREE; const c = Math.max(0, Math.min(cols - 1, X[i] / G | 0)); pile[c] = Math.max(0, pile[c] - G * .55); } VX[i] += dx / k * f + (rand() - .5) * 90; VY[i] += dy / k * f - 130 * rand(); heat[i] = 1.2; }
      stand();
    }
    function loosen(i) { state[i] = FREE; const [a, b] = at(HX[i], HY[i]); if (cell[b * cols + a] === i) cell[b * cols + a] = -1; }
    // Anything no longer joined to the ground comes down.
    function stand() {
      const ok = new Uint8Array(cols * rows), q = []; for (let i = 0; i < cols; i++) { const k = (rows - 1) * cols + i; if (cell[k] >= 0) { ok[k] = 1; q.push(k); } }
      while (q.length) { const k = q.pop(), i = k % cols, j = k / cols | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= cols || y >= rows) continue; const m = y * cols + x; if (cell[m] >= 0 && !ok[m]) { ok[m] = 1; q.push(m); } } }
      for (let k = 0; k < cell.length; k++) if (cell[k] >= 0 && !ok[k]) { const i = cell[k]; cell[k] = -1; state[i] = FREE; const lean = Math.sin((k % cols) * .11) * 16; VX[i] = lean + (rand() - .5) * 14; VY[i] = rand() * 20; }
    }
    function fire(x, y) { const left = x > W / 2, sx = left ? -20 : W + 20, sy = Math.max(10, y - H * .3 - rand() * H * .15); rockets.push({ x: sx, y: sy, sx, sy, tx: x, ty: y, t: 0 }); still = 0; mend = 0; tell('launch'); wake(); }
    function step(dt) {
      let moving = rockets.length + flash.length + trail.length > 0;
      if (mend > 0) { mend -= dt; const k = 1 - Math.exp(-dt * 5.5); for (let i = 0; i < n; i++) { X[i] += (HX[i] - X[i]) * k; Y[i] += (HY[i] - Y[i]) * k; heat[i] *= .95; } if (mend <= 0) { build(); return false; } draw(); return; }
      for (const r of rockets) { r.t += dt / .62; const u = Math.min(1, r.t), e = u * u, px = r.x, py = r.y; r.x = r.sx + (r.tx - r.sx) * e; r.y = r.sy + (r.ty - r.sy) * e + Math.sin(u * 3.14) * 18; const m = Math.min(16, 3 + Math.hypot(r.x - px, r.y - py) / 5 | 0); for (let i = 0; i < m; i++) { const v = i / m; trail.push({ x: px + (r.x - px) * v + (rand() - .5) * 4, y: py + (r.y - py) * v + (rand() - .5) * 4, t: 0, l: .5 + rand() * .7, r: rand() - .5 }); } if (u >= 1) { r.done = 1; hit(r.tx, r.ty); tell('blast'); } }
      rockets = rockets.filter(r => !r.done); for (const p of trail) { p.t += dt; p.x += p.r * 26 * dt; p.y += p.r * 20 * dt; } trail = trail.filter(p => p.t < p.l).slice(-700); for (const q of flash) q.t += dt; flash = flash.filter(q => q.t < .5);
      const g = 900 * dt; for (let i = 0; i < n; i++) {
        if (heat[i] > .01) { heat[i] *= Math.exp(-dt * (state[i] ? .75 : 1.3)); moving = true; } if (state[i] !== FREE) continue; moving = true; VY[i] += g; VX[i] *= .995; X[i] += VX[i] * dt; Y[i] += VY[i] * dt; if (X[i] < 2) { X[i] = 2; VX[i] *= -.4; } if (X[i] > W - 2) { X[i] = W - 2; VX[i] *= -.4; }
        let c = Math.max(0, Math.min(cols - 1, X[i] / G | 0)); const top = floor - pile[c]; if (Y[i] < top) continue; Y[i] = top;
        if (VY[i] > 90) { VY[i] *= -(.18 + rand() * .16); VX[i] = VX[i] * .55 + (rand() - .5) * VY[i] * -.8; continue; }
        const l = c > 0 ? pile[c - 1] : 1e9, r = c < cols - 1 ? pile[c + 1] : 1e9, low = Math.min(l, r); if (pile[c] - low > G * 1.1) { X[i] += (l < r ? -1 : 1) * G; VY[i] = 20; continue; } // slides off a steep heap
        state[i] = DOWN; Y[i] = top - G * .3; pile[c] += G * .55; base[i] = Math.min(.5, base[i] * .7 + .05);
      }
      draw(); still = moving ? 0 : still + 1; if (still > 3) return false;
    }
    function draw() {
      let k = 0; const more = (x, y, l, s) => { if (k < n + EXTRA) { P[k * 2] = x; P[k * 2 + 1] = y; B[k * 2] = l; B[k++ * 2 + 1] = s; } };
      for (const m of moon) { const c = Math.floor(m[0] / G), r = rows - 1 - Math.floor((floor - m[1]) / G); if (cell[r * cols + c] >= 0 || cell[r * cols + c + 1] >= 0) continue; more(...m); } // the moon stands behind the city
      for (let i = 0; i < n; i++) more(X[i], Y[i], base[i] + heat[i] * .85, size[i]);
      for (const p of trail) more(p.x, p.y, (1 - p.t / p.l) * (p.t < .12 ? 1.1 : .42), .7 + p.t); for (const r of rockets) for (let i = 0; i < 14; i++) { const dx = r.tx - r.sx, dy = r.ty - r.sy, d = Math.hypot(dx, dy); more(r.x + dx / d * i * 1.6, r.y + dy / d * i * 1.6, 1.1, 1.5 - i * .06); }
      for (const q of flash) for (let i = 0; i < 90; i++) { const a = i * 2.4, w = (12 + q.t * 520) * (.86 + .14 * Math.sin(i * 7)); more(q.x + Math.cos(a) * w, q.y + Math.sin(a) * w, 1.1 * (1 - q.t * 2), 1.1); }
      const g = paint.gl, u = paint.u; g.uniform2f(u.uRes, W, H); g.uniform1f(u.uD, D); g.uniform1f(u.uG, G); paint.fill('a', P.subarray(0, k * 2), g.DYNAMIC_DRAW); paint.fill('b', B.subarray(0, k * 2), g.DYNAMIC_DRAW); paint.draw(k);
    }
    build(); let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; build(); } });
    canvas.addEventListener('click', e => { const b = canvas.getBoundingClientRect(); fire(e.clientX - b.left, Math.min(floor - 8, e.clientY - b.top)); });
    document.getElementById('rebuild').onclick = () => { rockets = []; trail = []; flash = []; if (calm) return build(); mend = 1.1; wake(); };
    wake = whileSeen(canvas, step); if (!calm) { let shown = false; const once = new IntersectionObserver(es => { if (es[0].isIntersecting && !shown) { shown = true; once.disconnect(); setTimeout(() => fire(W * (small ? .62 : .575), H * .7), 500); } }, { threshold: .55 }); once.observe(canvas); }
    window.city = { fire, get size() { return [W, H, n]; } };
  }
}
