// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// The middle of Newcastle and Gateshead, from the game's own city. Tap it and a rocket comes in. Whatever is hit stays down until the city is rebuilt.
{
  const box = document.getElementById('newcastle'), canvas = document.getElementById('town'), gl = canvas.getContext('webgl', { antialias: false }), tabs = [...box.querySelectorAll('[data-view]')], told = document.getElementById('fell');
  // Each view: where it looks, how far back the camera stands, which way it faces, how high, and how wide it sees.
  const VIEWS = { bridge: { at: [4, 30, 20], far: 250, turn: -.1, lift: .05, fov: 46, wide: 200 }, quay: { at: [52, 18, -420], far: 250, turn: -.3, lift: .09, fov: 46, wide: 170 }, town: { at: [-330, 50, 110], far: 360, turn: -.9, lift: .42, fov: 46, wide: 260 }, secret: { at: [-150, 30, 60], far: 720, turn: .55, lift: .5, fov: 46, wide: 560 } };
  const BOB = `attribute vec3 p; attribute vec2 q; attribute vec4 hit; uniform mat4 uV; uniform vec3 uEye; uniform vec4 uRing; uniform float uPx,uT,uFlip,uSize; varying vec3 c;
    float h(float n){ return fract(sin(n)*43758.5); }
    void main(){ vec3 w=p/40.; float l=q.x/255., r=q.y/255., r2=h(r*91.+w.x*.37+w.z*.71), hot=0.; 
      if(hit.w!=0.){ float t=uT-abs(hit.w); 
        if(hit.w>0.){ vec2 d=w.xz-hit.xy; float D=length(d)+.1; t-=D*.006; if(t>0.){ float k=(1.-exp(-1.3*t)); w.xz+=d/D*k*(8.+34.*r)+vec2(r2-.5,h(r2*7.)-.5)*16.*k; w.y=max(hit.z+r2*r2*1.6,w.y+(6.+30.*r2)*t-9.*t*t); hot=exp(-t*1.5); l=mix(l*.34+.05,1.,hot); } }
        else { t-=r*.3; if(t>0.){ vec2 d=w.xz-hit.xy; float tall=w.y-hit.z, fall=4.6*t*t*(.7+.6*r2), k=1.-exp(-1.1*t); float low=hit.z+r2*r2*4.5*min(1.,tall*.1); w.y=max(low,w.y-fall); w.xz+=(d*.28+vec2(r2-.5,h(r2*5.)-.5)*14.)*k; l=l*mix(.34,1.,exp(-t*.9))+.05+.16*exp(-t*1.2); } } }
      if(uFlip<0.) w.x+=sin(w.y*.9+uT*1.6+w.z*.25)*.5;
      float R=length(w.xz-uRing.xz)-uRing.y, band=uRing.w*exp(-R*R/1600.), dark=uRing.w*smoothstep(0.,-50.,R)*smoothstep(-420.,-140.,R); // a wave of light goes out over the roofs, and the lights go with it
      w.y*=uFlip; gl_Position=uV*vec4(w,1.); float far=gl_Position.w; l*=.93+.07*sin(uT*2.3+r*40.); l=min(1.,l*1.35+.02); l*=1.-.8*dark;
      vec3 lo=vec3(.03,.045,.12),mid=vec3(.30,.44,.86),hi=vec3(.95,.98,1.); c=(l<.45?mix(lo,mid,l/.45):mix(mid,hi,min(1.,(l-.45)/.5)));
      c=mix(c,l>.5?vec3(1.,.72,.28):vec3(1.,.36,.06),clamp(hot*1.3,0.,1.)); c+=band*vec3(1.,.55,.16)*(.5+1.2*l);
      c*=exp(-far*.00075); if(uFlip<0.) c*=.34*exp(w.y*.022);
      gl_PointSize=clamp(uSize*(.62+.55*l+hot*.5)*uPx/far,1.,6.5); }`;
  const DOT = `precision mediump float; varying vec3 c; void main(){ if(length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(c,1.); }`;
  const WALL = `attribute vec3 p; attribute vec2 drop; uniform mat4 uV; uniform float uT; void main(){ vec3 w=p; if(drop.y>0.){ float t=max(0.,uT-drop.y); w.y=max(min(w.y,drop.x-.5),w.y-3.6*t*t); } gl_Position=uV*vec4(w,1.); gl_Position.z+=.0004*gl_Position.w; }`;
  const DARK = `precision mediump float; void main(){ gl_FragColor=vec4(.014,.017,.036,1.); }`;
  const SPARK = `attribute vec3 p; attribute vec2 q; uniform mat4 uV; uniform float uPx; varying vec3 c; void main(){ gl_Position=uV*vec4(p,1.); float l=q.x; vec3 cold=mix(vec3(.2,.34,.8),vec3(.95,.98,1.),l),hot=l<.5?mix(vec3(.25,.05,.01),vec3(1.,.5,.1),l*2.):mix(vec3(1.,.5,.1),vec3(1.,.95,.75),l*2.-1.); c=(q.y>1.5?vec3(.2,.85,1.):q.y>.5?hot:cold)*min(1.,.2+l); gl_PointSize=q.y<-.5?1.6+1.3*l:clamp((.5+l*.6)*uPx/gl_Position.w,1.,7.); }`;
  const mix = (a, b, k) => a + (b - a) * k, norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let N = 0, groups, pts, raw, hits, drops, walls, mesh, B = {}, prog = {}, W, H, D, view = 'bridge', cam = null, drag = 0, spin = 0, T = 0, V = null, eye, rockets = [], sparks = [], ring = null, down = 0, whole = 0, M = 0, land, gone = !gl;
  const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u, a: n => gl.getAttribLocation(p, n) }; };
  const buffer = (d, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
  const feed = (P, n, b, size, type, step, off) => { const a = P.a(n); if (a < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, type, false, step, off); };
  const use = P => { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); gl.useProgram(P.p); return P.u; };
  function open(data) {
    const [n, s, g, w, h, x0, z0, cell] = new Int32Array(data, 0, 8), tab = new Int32Array(data, 32, g * 4); N = n; groups = []; let a = 0, b = 0;
    for (let i = 0; i < g; i++) { const [c, v, k, y] = tab.subarray(i * 4, i * 4 + 4); groups.push({ a, c, b, v, kind: k & 7, hp: k >> 3, y: y / 100, hurt: 0, down: false }); a += c; b += v; }
    let at = 32 + g * 16; raw = new Uint8Array(data, at, n * 8); pts = new Int16Array(data, at, n * 4); at += n * 8; const S = new Int16Array(data, at, s * 4); at += s * 8; const L = new Int16Array(data, at, w * h);
    land = (x, z) => { const i = Math.round((x - x0) / cell), j = Math.round((z - z0) / cell), v = i < 0 || j < 0 || i >= w || j >= h ? 0 : L[j * w + i] / 10; return v < -50 ? .4 : v; };
    const tri = []; for (let i = 0; i < s; i++) tri.push(S[i * 4] / 40, S[i * 4 + 1] / 40, S[i * 4 + 2] / 40); walls = s; const q = (i, j) => [x0 + i * cell, L[j * w + i] / 10 - .8, z0 + j * cell];
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const c = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; for (const t of [[0, 1, 2], [0, 2, 3]]) if (t.every(k => c[k][1] > -50)) for (const k of t) tri.push(...c[k]); } M = tri.length / 3;
    hits = new Float32Array(n * 4); drops = new Float32Array(M * 2); prog = { bob: program(BOB, DOT), wall: program(WALL, DARK), spark: program(SPARK, DOT) }; B = { p: buffer(raw), hit: buffer(hits, gl.DYNAMIC_DRAW), wall: buffer(new Float32Array(tri)), drop: buffer(drops, gl.DYNAMIC_DRAW), fx: gl.createBuffer() };
    for (const o of groups) { let x = 0, z = 0; o.lo = [1e9, 1e9]; o.hi = [-1e9, -1e9]; for (let i = o.a; i < o.a + o.c; i++) { const X = pts[i * 4] / 40, Z = pts[i * 4 + 2] / 40; x += X; z += Z; o.lo[0] = Math.min(o.lo[0], X); o.lo[1] = Math.min(o.lo[1], Z); o.hi[0] = Math.max(o.hi[0], X); o.hi[1] = Math.max(o.hi[1], Z); } o.mid = [x / (o.c || 1), z / (o.c || 1)]; } whole = groups.filter(o => o.kind).length; gl.enable(gl.DEPTH_TEST);
  }
  // ---- what a rocket does
  const fall = o => { if (o.down || !o.kind) return; o.down = true; down++; for (let i = o.a; i < o.a + o.c; i++) { if (hits[i * 4 + 3] > 0) continue; hits.set([...o.mid, o.y, -(T + .12)], i * 4); } for (let i = o.b; i < o.b + o.v; i++) drops.set([o.y, T + .12], i * 2); gl.bindBuffer(gl.ARRAY_BUFFER, B.drop); gl.bufferSubData(gl.ARRAY_BUFFER, o.b * 8, drops.subarray(o.b * 2, (o.b + o.v) * 2)); if (told) told.textContent = Math.max(1, Math.round(down / whole * 100)) + '% destroyed'; };
  function strike([x, y, z]) {
    const R = 24; for (const o of groups) { if (x < o.lo[0] - R || x > o.hi[0] + R || z < o.lo[1] - R || z > o.hi[1] + R) continue; let n = 0; for (let i = o.a; i < o.a + o.c; i++) { const a = pts[i * 4] / 40 - x, b = pts[i * 4 + 1] / 40 - y, c = pts[i * 4 + 2] / 40 - z; if (a * a + b * b + c * c < R * R * (.7 + .3 * raw[i * 8 + 7] / 255) && !hits[i * 4 + 3]) { hits[i * 4] = x; hits[i * 4 + 1] = z; hits[i * 4 + 2] = o.kind === 2 ? .3 : land(pts[i * 4] / 40, pts[i * 4 + 2] / 40); hits[i * 4 + 3] = T + .001; n++; } }
      if (n && o.kind) { o.hurt += n / o.c; if (o.kind === 2 ? o.hurt > .22 : o.hurt > .12 || ++o.hits > 1) fall(o); } gl.bindBuffer(gl.ARRAY_BUFFER, B.hit); if (n || o.down) gl.bufferSubData(gl.ARRAY_BUFFER, o.a * 16, hits.subarray(o.a * 4, (o.a + o.c) * 4)); }
    for (let i = 0; i < 260; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u), v = 10 + Math.random() * 46; sparks.push({ p: [x, y, z], v: [Math.cos(a) * s * v, Math.abs(u) * v * .9, Math.sin(a) * s * v], t: 0, l: .5 + Math.random() * 1.3, hot: 1 }); }
    dispatchEvent(new CustomEvent('crisis', { detail: { what: 'hit' } }));
  }
  const spot = (X, Y) => { // what is under the finger: the nearest dot to the camera, close to it on the screen
    let best = null, near = 1e9; const reach = (small ? 22 : 16) ** 2; for (let i = 0; i < N; i++) { if (hits[i * 4 + 3]) continue; const x = pts[i * 4] / 40, y = pts[i * 4 + 1] / 40, z = pts[i * 4 + 2] / 40, w = V[3] * x + V[7] * y + V[11] * z + V[15]; if (w < 5 || w >= near) continue; const a = ((V[0] * x + V[4] * y + V[8] * z + V[12]) / w * .5 + .5) * W - X, b = (.5 - (V[1] * x + V[5] * y + V[9] * z + V[13]) / w * .5) * H - Y; if (a * a + b * b < reach) { near = w; best = [x, y, z]; } } return best; };
  const fire = to => { if (!to || rockets.length > 5) return; const f = norm(to.map((v, i) => v - eye[i])), s = cross(f, [0, 1, 0]); rockets.push({ a: eye.map((v, i) => v + f[i] * 14 + s[i] * (Math.random() < .5 ? -7 : 7) - (i === 1 ? 5 : 0)), b: to, t: 0, T: Math.max(.5, Math.hypot(...to.map((v, i) => v - eye[i])) / 330) }); wake(); };
  // ---- the picture
  const sign = []; { const F = { N: '10001 11001 10101 10011 10001 10001 10001', E: '11111 10000 10000 11110 10000 10000 11111', W: '10001 10001 10001 10101 10101 11011 10001', C: '01111 10000 10000 10000 10000 10000 01111', A: '01110 10001 10001 11111 10001 10001 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', L: '10000 10000 10000 10000 10000 10000 11111' }; let u = 0; for (const k of 'NEWCASTLE') { F[k].split(' ').forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') sign.push([(u + i - 27) * 2.5, (3 - j) * 2.5], [(u + i - 26.5) * 2.5, (3 - j) * 2.5]); })); u += 6.2; } }
  const moon = Array.from({ length: small ? 900 : 1700 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt(i / (small ? 900 : 1700)); const j = k => (Math.sin(i * k) * 43758.5 % 1) * .03; return [Math.cos(a) * r + j(12.7), Math.sin(a) * r + j(78.2), .45 + .5 * Math.abs(Math.sin(i * 12.9898) * 43.7 % 1)]; });
  function look(dt) {
    const v = VIEWS[view], wide = W / H, t0 = Math.tan(v.fov * Math.PI / 360), far = Math.max(v.far, v.wide * .5 / (t0 * wide)) , goal = [...v.at, far, v.turn, v.lift]; if (!cam) cam = goal.slice(); const k = calm ? 1 : 1 - Math.exp(-dt * 1.9); cam = cam.map((c, i) => mix(c, goal[i], k)); spin += (drag - spin) * (calm ? 1 : Math.min(1, dt * 6));
    const a = cam[4] + spin + (calm ? 0 : .09 * Math.sin(T * .13)), b = cam[5], R = cam[3]; eye = [cam[0] + Math.sin(a) * Math.cos(b) * -R, cam[1] + Math.sin(b) * R, cam[2] - Math.cos(a) * Math.cos(b) * R]; const f = norm([cam[0] - eye[0], cam[1] - eye[1], cam[2] - eye[2]]), r = norm(cross(f, [0, 1, 0])), q = cross(r, f), sy = 1 / t0, sx = sy / wide, n = 4, F = 2600, zz = (F + n) / (n - F), zw = 2 * F * n / (n - F), lift = wide < .9 ? -.04 : -.12, e = [-dot(r, eye), -dot(q, eye), dot(f, eye)];
    V = new Float32Array([0, 1, 2].flatMap(j => [sx * r[j], sy * q[j] + lift * f[j], -zz * f[j], f[j]]).concat([sx * e[0], sy * e[1] - lift * e[2], zz * e[2] + zw, -e[2]])); return { r, q, f, px: H * D * .5 * sy };
  }
  function draw(dt) {
    if (gone || !N) return; T += dt; const { r, q, f, px } = look(dt); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(.02, .022, .045, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let u = use(prog.wall); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform1f(u.uT, T); feed(prog.wall, 'p', B.wall, 3, gl.FLOAT, 0, 0); feed(prog.wall, 'drop', B.drop, 2, gl.FLOAT, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, M);
    u = use(prog.bob); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform1f(u.uT, T); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uSize, small ? 1.15 : .95); let wave = [0, 0, 0, 0]; if (ring !== null) { const s = T - ring; if (s > 9) ring = view === 'secret' ? T + 2 : null; else if (s > 0) wave = [-150, s * 125 - 40, 60, Math.min(1, s * .8) * (1 - Math.max(0, (s - 6.5) / 2.5))]; } gl.uniform4f(u.uRing, ...wave);
    feed(prog.bob, 'p', B.p, 3, gl.SHORT, 8, 0); feed(prog.bob, 'q', B.p, 2, gl.UNSIGNED_BYTE, 8, 6); feed(prog.bob, 'hit', B.hit, 4, gl.FLOAT, 0, 0); for (const s of [1, -1]) { gl.uniform1f(u.uFlip, s); gl.drawArrays(gl.POINTS, 0, N); }
    const o = [], put = (p, l, hot) => o.push(p[0], p[1], p[2], l, hot);
    for (const m of moon) put([-250 + m[0] * 165, 150 + m[1] * 165, 1500], m[2] * .85, -1); { const k = 1 + .02 * Math.sin(T); for (let i = 0; i < sign.length; i++) { const s = sign[i], g = .72 + .28 * Math.sin(T * 1.3 + s[0] * .06); put([s[0] * -k + 20, (W > H ? 88 : 112) + s[1] * k + Math.sin(T * .8 + i) * .5, 40 + Math.sin(s[0] * .05 + T * .5) * 5], g, 2); } }
    for (const k of rockets) { k.t += dt / k.T; const e = k.t * k.t * .6 + k.t * .4, at = s => k.a.map((v, i) => mix(v, k.b[i], s) + (i === 1 ? Math.sin(s * 3.14) * 9 : 0)); for (let i = 0; i < 60; i++) { const s = e - i * .0045; if (s > 0) { const p = at(s); put(p.map(v => v + (Math.random() - .5) * i * .03), 1 - i / 60, i < 12 ? 0 : 1); } } if (k.t >= 1) strike(k.b); } rockets = rockets.filter(k => k.t < 1);
    for (const s of sparks) { s.t += dt; s.v[1] -= 22 * dt; for (let i = 0; i < 3; i++) { s.p[i] += s.v[i] * dt; s.v[i] *= Math.exp(-dt * .9); } if (s.p[1] > .2) put(s.p, Math.max(0, 1 - s.t / s.l), 1); } sparks = sparks.filter(s => s.t < s.l);
    u = use(prog.spark); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform1f(u.uPx, px); gl.bindBuffer(gl.ARRAY_BUFFER, B.fx); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), gl.DYNAMIC_DRAW); feed(prog.spark, 'p', B.fx, 3, gl.FLOAT, 20, 0); feed(prog.spark, 'q', B.fx, 2, gl.FLOAT, 20, 12); gl.drawArrays(gl.POINTS, 0, o.length / 5);
    if (calm && !rockets.length && !sparks.length) return false;
  }
  const size = () => { [W, H, D] = fit(canvas, small ? 1.7 : 1.5); wake(); }, still = () => { gone = true; box.classList.add('still'); };
  let wake = () => { };
  const choose = k => { view = k; drag = spin = 0; ring = k === 'secret' && !calm ? T + 1.2 : null; for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.view === k); for (const e of box.querySelectorAll('[data-for]')) e.hidden = e.dataset.for !== k; if (calm) cam = null; wake(); };
  for (const b of tabs) b.onclick = () => choose(b.dataset.view); choose('bridge');
  if (!gl) still();
  else {
    size(); addEventListener('resize', size); wake = whileSeen(canvas, draw);
    const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); fetch(small ? 'img/town-s.bin' : 'img/town-l.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { open(b); canvas.classList.add('lit'); wake(); }).catch(e => { console.warn(e); still(); }); }, { rootMargin: '130% 0px' }); near.observe(box);
    canvas.addEventListener('webglcontextlost', () => still());
    let from = null; canvas.addEventListener('pointerdown', e => { from = [e.clientX, drag]; }); addEventListener('pointerup', () => { from = null; }); addEventListener('pointercancel', () => { from = null; });
    canvas.addEventListener('pointermove', e => { if (from && Math.abs(e.clientX - from[0]) > 6) { drag = Math.max(-1.2, Math.min(1.2, from[1] - (e.clientX - from[0]) / W * 2)); from[2] = true; wake(); } });
    let held = false; canvas.addEventListener('pointerup', () => { held = !!from?.[2]; }); canvas.addEventListener('click', e => { if (held || !V) { held = false; return; } const b = canvas.getBoundingClientRect(); fire(spot(e.clientX - b.left, e.clientY - b.top)); });
    document.getElementById('rebuild').onclick = () => { if (!N) return; hits.fill(0); drops.fill(0); gl.bindBuffer(gl.ARRAY_BUFFER, B.hit); gl.bufferData(gl.ARRAY_BUFFER, hits, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, B.drop); gl.bufferData(gl.ARRAY_BUFFER, drops, gl.DYNAMIC_DRAW); for (const o of groups) { o.down = false; o.hurt = 0; } down = 0; told.textContent = ''; rockets = []; sparks = []; wake(); };
    window.town = { fire, spot, choose, get down() { return down; }, get ready() { return N > 0; }, get size() { return [W, H]; } };
  }
}
