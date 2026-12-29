// The opening: the game's own cave, rocket and light, flown by an autopilot until someone takes over.
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
{
  const $ = id => document.getElementById(id), hero = document.querySelector('.hero'), view = $('cave');
  const PAL = ['#0B0908', '#4D0D05', '#FF781F', '#FFE8B3'].flatMap(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  const pilot = { x: 0, y: 0, on: 0 }; // where the visitor is pulling
  $('steer').textContent = matchMedia('(hover: hover)').matches ? 'Move to steer' : 'Drag to steer';

  let R = null, L, f, W = 1, H = 1, dpr = 1; const size = () => { dpr = Math.min(small ? 1.75 : 2, devicePixelRatio || 1); W = hero.clientWidth; H = hero.clientHeight; view.width = Math.round(W * dpr); view.height = Math.round(H * dpr); };
  const begin = () => { L = new Level(1, { ...LEVELS[0], len: 1500, kinds: ['gate'], gap: 74, reach: 30 }); f = newFlight(L); f.s = 6; f.v = 15; R.setLevel(L); };
  try { R = new Renderer(view); size(); begin(); } catch (e) { console.warn('The live cave needs WebGL 2; showing a still instead.', e); R = null; }

  const N = 1240, parts = Array.from({ length: N }, (_, i) => ({ smoke: i >= 620, life: 0, wait: Math.random() * .5, p: [0, 0, 0], v: [0, 0, 0] }));
  let nFree = 0, clock = 0, roll = 0, slow = 16; const tilt = [0, 0], cam = { on: 0, x: 0, y: 0, tx: 0, ty: 0 };
  const put = (x, y, z, l, s) => { if (nFree < N_FREE) R.free.set([x, y, z, l, s], 5 * nFree++); };
  const near = (v, a, b) => Math.max(a, Math.min(b, v));

  function steer(dt) {
    const next = L.obs.find(o => o.s > f.s - .5), c = L.mid(f.s + 5), gate = next ? smooth(46, 7, next.s - f.s) : 0, r = L.r * .56;
    const free = [c[0] + pilot.x * r * pilot.on + Math.sin(clock * .5) * .5, c[1] - .2 + pilot.y * r * pilot.on + Math.sin(clock * .7) * .3];
    const hole = next ? [next.px + next.hx, next.py + next.hy] : free, want = [0, 1].map(i => free[i] + (hole[i] - free[i]) * gate);
    const e = Math.min(1, dt * 5); f.vx += (near((want[0] - f.x) * 3, -13, 13) - f.vx) * e; f.vy += (near((want[1] - f.y) * 3, -13, 13) - f.vy) * e;
    f.x += f.vx * dt; f.y += f.vy * dt; f.s += f.v * dt; f.t += dt;
    if (next && next.s - f.s < 2.5) { const k = Math.min(1, dt * 12); f.x += near(hole[0] - f.x, -9, 9) * k; f.y += near(hole[1] - f.y, -9, 9) * k; }
    if (f.s > L.len - 120) { f.s = 6; const m = L.mid(6); f.x = m[0]; f.y = m[1]; cam.on = 0; }
  }
  function loose(dt, tail, back) {
    nFree = 0; let k = 0;
    for (const o of L.obs) { // every opening shows a burning rim, and dust streams through it
      const d = o.s - f.s; if (d < -2 || d > 88) continue; const cx = o.px + o.hx, cy = o.py + o.hy, first = k++ === 0, on = smooth(88, 74, d) * (first ? 1 : .6), far = 1 + Math.min(1.5, d / 34), n = first ? 150 : 90;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, run = Math.pow(.5 + .5 * Math.cos(a * 3 - clock * 5), 6), w = o.h * (1.02 + .035 * (i % 3)); put(cx + Math.cos(a) * w, cy + Math.sin(a) * w, -o.s + .75, (.85 + .8 * run) * on, .75 * far); }
    }
    const ghosts = nFree;
    for (const p of parts) {
      if (p.life <= 0) { p.wait -= dt; if (p.wait > 0) continue; const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * .13, q = p.smoke ? 1.1 : .55, sp = p.smoke ? 3.6 + Math.random() * 1.6 : 5 + Math.random() * 4; p.p = [Math.cos(a) * r, Math.sin(a) * r, 0]; p.v = [back[0] * sp + (Math.random() - .5) * q, back[1] * sp + (Math.random() - .5) * q, back[2] * sp]; p.max = p.life = p.smoke ? .55 + Math.random() * .55 : .12 + Math.random() * Math.random() * .4; p.wait = Math.random() * .06; }
      p.life -= dt; const u = 1 - p.life / p.max; p.p[0] += (p.v[0] - f.vx * .55) * dt; p.p[1] += (p.v[1] - f.vy * .55 + (p.smoke ? .5 : 0)) * dt; p.p[2] += p.v[2] * dt;
      if (p.smoke) { const w = 1 + u * 1.6; put(tail[0] + p.p[0] * w, tail[1] + p.p[1] * w, tail[2] + p.p[2], (.36 * (1 - u) * (1 - u) + .05) * Math.min(1, u * 6), .75); } else put(tail[0] + p.p[0] * (1 - u * .5), tail[1] + p.p[1] * (1 - u * .5), tail[2] + p.p[2], 1.25 - u * 1.05, .85);
    }
    return ghosts;
  }
  function look(e, at, r) { const F = V.norm(V.sub(at, e)), up = [Math.sin(r), Math.cos(r), 0], S = V.norm(V.cross(F, up)), U = V.cross(S, F); return new Float32Array([S[0], U[0], -F[0], 0, S[1], U[1], -F[1], 0, S[2], U[2], -F[2], 0, -V.dot(S, e), -V.dot(U, e), V.dot(F, e), 1]); }
  function frame(dt) {
    clock += dt; steer(dt); const asp = W / H, wide = W >= 820, t = 1 / Math.tan((wide ? 58 : 78) * Math.PI / 360), zn = .3, zf = 140, P = new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, wide ? -.42 : 0, wide ? -.12 : .06, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]);
    const k = 1 - Math.exp(-dt * 7), e2 = 1 - Math.exp(-dt * 16); tilt[0] += (f.vx / L.lat - tilt[0]) * k; tilt[1] += (f.vy / L.lat - tilt[1]) * k; roll += (-tilt[0] * .1 - roll) * k;
    const camS = f.s - (W >= 820 ? 5.2 : 6.6), cb = L.mid(camS), ca = L.mid(f.s + 15); let ex = f.x * .88 + cb[0] * .12, ey = f.y * .88 + cb[1] * .12 + 1.45; { const dx = ex - cb[0], dy = ey - cb[1], q = Math.hypot(dx, dy), m = L.wall(camS, Math.atan2(dy, dx)) - .7; if (q > m) { ex = cb[0] + dx / q * m; ey = cb[1] + dy / q * m; } }
    if (!cam.on) Object.assign(cam, { on: 1, x: ex, y: ey, tx: ca[0], ty: ca[1] }); cam.x += (ex - cam.x) * e2; cam.y += (ey - cam.y) * e2; cam.tx += (ca[0] * .42 + f.x * .58 - cam.tx) * k; cam.ty += (ca[1] * .42 + f.y * .58 - cam.ty) * k;
    const e = [cam.x, cam.y, -camS], vp = mul(P, look(e, [cam.tx, cam.ty + .1, -f.s - 15], roll));
    const yaw = Math.atan2(f.vx, f.v * 1.5), pit = Math.atan2(f.vy, f.v * 1.5), a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pit), d = Math.sin(pit), fw = [b * c, d, -a * c], r0 = [a, 0, b], u0 = V.cross(r0, fw), bank = -tilt[0] * .8, cb2 = Math.cos(bank), sb2 = Math.sin(bank), up = u0.map((v, i) => v * cb2 - r0[i] * sb2), rt = r0.map((v, i) => v * cb2 + u0[i] * sb2), sc = .95;
    const m = new Float32Array([...rt.map(x => x * sc), 0, ...up.map(x => x * sc), 0, ...fw.map(x => -x * sc), 0, f.x, f.y, -f.s, 1]), back = fw.map(x => -x), tail = [0, 1, 2].map(i => m[12 + i] + back[i] * 1.3 * sc), ghosts = loose(dt, tail, back), flick = calm ? 1 : 1 + .05 * Math.sin(clock * 31) + .04 * Math.sin(clock * 47 + 1);
    const next = L.obs.find(o => o.s > f.s + 1), l2 = next ? [next.px + next.hx, next.py + next.hy, -next.s - 3] : [ca[0], ca[1], -f.s - 40], ts = onScreen(vp, tail.map((v, i) => v + back[i] * 1.2)), ms = onScreen(vp, [f.x, f.y, -f.s]);
    R.draw({ scars: new Float32Array(24), vp, cam: e, camS, s: f.s, t: f.t, px: Math.min(W, H * .62) / 430 * dpr, l1: tail.map((v, i) => v + back[i] * .35), l2, cat: null, catBoom: 0, i1: 1.15 * flick, i2: .9, reach: L.reach, fin: [fw[0], fw[1], 1], pal: PAL, bg: PAL.slice(0, 3), fade: 1, body: m, boom: 0, bodyLight: [0, 1, 2].map(i => tail[i] + back[i] * .9 - rt[i] * .9 + (i === 1 ? .55 : 0)), nFree, nGhost: ghosts,
      post: { base: 1.05, glow: .42, pal: PAL, cold: false, near: zn, far: zf, t: clock, dpr, sun: sunAt(vp, l2, .5), mid: [ms[0], ms[1]], focus: 0, smear: 0, heat: !calm && ts[2] > .5 ? [ts[0], ts[1], .8 * t / 2 / ts[2], 1] : null, ring: null, exp: 1 } });
  }
  if (R) {
    let held = 0, shown = 0; addEventListener('resize', () => { size(); if (calm) frame(0); });
    const pull = e => { const b = hero.getBoundingClientRect(); pilot.x = near((e.clientX - b.left) / b.width * 2 - 1, -1, 1); pilot.y = near(1 - (e.clientY - b.top) / b.height * 2, -1, 1); if (!pilot.on) setTimeout(() => document.body.classList.add('flown'), 1500); pilot.on = 1; };
    hero.addEventListener('pointermove', pull); hero.addEventListener('pointerleave', () => { pilot.x = pilot.y = 0; });
    if (calm) { for (let i = 0; i < 90; i++) steer(1 / 60); frame(1 / 60); frame(1 / 60); document.body.classList.add('live', 'flown'); }
    else whileSeen(hero, dt => { slow += (dt * 1000 - slow) * .05; if (++held > 45 && slow > 24 && R.post.level) { held = 0; R.post.level--; } frame(dt); if (++shown === 3) document.body.classList.add('live'); });
  } else $('steer').hidden = true;

  // The name of the game: dust that drifts together into letters, lit by the rocket's flame.
  const dust = $('dust'), title = $('title');
  const paint = dotPainter(dust, `attribute vec4 a; uniform vec2 uRes,uTo; uniform float uT,uD,uPull; varying vec4 c; ${DOT_WARM}
    void main(){ float k=clamp((uT-.2-a.w*.9-a.x/uRes.x*.5)/1.5,0.,1.); k=1.-pow(1.-k,4.); float an=a.w*91.; vec2 far=a.xy+vec2(cos(an)*uRes.x*.35+uRes.x*.25,sin(an*1.7)*uRes.y*.4), p=mix(far,a.xy,k);
      vec2 d=p-uTo; float r=length(d); p+=d/(r+1.)*uPull*26.*exp(-r*r/2600.)*(.5+a.w);
      p+=vec2(sin(uT*1.1+an),cos(uT*.9+an*1.3))*.35;
      float flame=.5+.5*sin(uT*1.4-a.x*.009+a.y*.006), l=.56+.36*flame+.2*(a.w-.5)+.05*sin(uT*23.+an*.1); l+=uPull*.5*exp(-r*r/9000.); l*=mix(.35,1.,k);
      gl_Position=vec4(p/uRes*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); gl_PointSize=a.z*(.72+.42*l)*uD; c=vec4(warm(min(l,1.05)),smoothstep(0.,.25,k)); }`, { a: 4 }, ['uRes', 'uTo', 'uT', 'uD', 'uPull']);
  let count = 0, dim = [1, 1, 1]; const to = { x: -999, y: -999, k: 0, on: 0 };
  function letters() {
    dim = fit(dust); const [w, h] = dim, S = 2, m = document.createElement('canvas'); m.width = w * S; m.height = h * S; const g = m.getContext('2d', { willReadFrequently: true }), box = hero.getBoundingClientRect(), st = getComputedStyle(title), px = parseFloat(st.fontSize);
    g.scale(S, S); g.font = `${px}px ${st.fontFamily}`; g.letterSpacing = st.letterSpacing; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.lineWidth = px * .012; g.strokeStyle = '#fff';
    for (const s of title.children) { const b = s.getBoundingClientRect(), q = g.measureText(s.textContent), y = b.top - box.top + b.height / 2 + (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2; g.fillText(s.textContent, b.left - box.left, y); g.strokeText(s.textContent, b.left - box.left, y); }
    const d = g.getImageData(0, 0, m.width, m.height).data, gap = Math.max(1.55, px / 72), out = []; let row = 0;
    for (let y = 0; y < h; y += gap * .866, row++) for (let x = (row % 2) * gap / 2; x < w; x += gap) { const v = d[((y * S | 0) * m.width + (x * S | 0)) * 4 + 3]; if (v > 110) out.push(x, y, gap * 1.16, Math.random()); }
    paint.fill('a', new Float32Array(out)); count = out.length / 4;
  }
  const word = t => { const g = paint.gl, u = paint.u; to.k += (to.on - to.k) * .08; g.uniform2f(u.uRes, dim[0], dim[1]); g.uniform2f(u.uTo, to.x, to.y); g.uniform1f(u.uT, t); g.uniform1f(u.uD, dim[2]); g.uniform1f(u.uPull, to.k); paint.draw(count); };
  if (paint) document.fonts.load('100px "IM Fell English"', 'Missile Crisis').catch(() => { }).then(() => {
    letters(); document.body.classList.add('dusty'); let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0 && small) return; w0 = innerWidth; letters(); if (calm) word(9); });
    hero.addEventListener('pointermove', e => { const b = hero.getBoundingClientRect(); to.x = e.clientX - b.left; to.y = e.clientY - b.top; to.on = 1; }); hero.addEventListener('pointerleave', () => to.on = 0);
    if (calm) word(9); else whileSeen(hero, (dt, t) => word(t));
  });
  const past = new IntersectionObserver(es => document.body.classList.toggle('past', !es[0].isIntersecting), { rootMargin: '-60% 0px 0px' }); past.observe(hero);
}
