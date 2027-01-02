// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// Lettering and controls, built from dense dots standing in space and lit by one moving lamp.
// The page keeps its real text and buttons for layout, touch and screen readers; this draws them.
const SIGN_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 k; // k: seed, brightness, size
uniform vec2 uRes, uEye; uniform vec4 uBox; uniform vec3 uLamp, uTurn; uniform float uPx, uIn, uPush, uT, uGain, uSweep; out float vL; out float vA;
void main(){ vec3 q=p, N=n; q.z-=uPush; float cx=cos(uTurn.x), sx=sin(uTurn.x), cy=cos(uTurn.y), sy=sin(uTurn.y); vec2 h=uBox.zw*.5; q.xy-=h;
  q=vec3(q.x,q.y*cx-q.z*sx,q.y*sx+q.z*cx); N=vec3(N.x,N.y*cx-N.z*sx,N.y*sx+N.z*cx); q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy); N=vec3(N.x*cy+N.z*sy,N.y,-N.x*sy+N.z*cy); q.xy+=h+uBox.xy;
  float go=smoothstep(k.x*.55,k.x*.55+.45,uIn); vec3 r=vec3(sin(k.x*91.),cos(k.x*57.),sin(k.x*33.)); q+=r*(1.-go)*vec3(46.,60.,160.);
  const float D=640.; vec3 E=vec3(uEye,D); float s=D/max(80.,D-q.z), face=dot(N,normalize(E-q)); vec2 P=(q.xy-uEye)*s+uEye;
  vec3 d=uLamp-q; float r2=length(d), dif=max(0.,dot(N,d/r2)), far=1./(1.+pow(r2/840.,2.));
  float sweep=exp(-pow((q.x+q.y*.6-uSweep)/38.,2.));
  float l=k.y*(.13+1.5*pow(dif,1.4)*far*1.25+sweep*.55*max(0.,N.z)); l*=.82+.36*fract(k.x*17.3); l*=uGain;
  vL=l; vA=smoothstep(-.04,.12,face)*go*smoothstep(.015,.12,l); gl_Position=vec4(P.x/uRes.x*2.-1.,1.-P.y/uRes.y*2.,0.,1.); gl_PointSize=k.z*s*uPx*(.78+.3*min(1.,l)); if(vA<.01) gl_Position=vec4(2.); }`;
const SIGN_FS = `#version 300 es
precision highp float; in float vL; in float vA; uniform vec3 uC[4]; uniform float uFade; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2., a=smoothstep(1.,.6,r)*vA*uFade; vec3 c=mix(uC[0],uC[1],smoothstep(0.,.14,vL)); c=mix(c,uC[2],smoothstep(.1,.42,vL)); c=mix(c,uC[3],smoothstep(.4,.95,vL)); o=vec4(c*a,a); }`;
const WARM = ['#0B0908', '#5A2A00', '#FFA51F', '#FFF0C4'];
const PINK = ['#0B0608', '#5A0640', '#FF35C4', '#FFE0F6'];
const ICE = ['#050A10', '#0A3350', '#4FD6FF', '#EFFFFF'];
const RED = ['#0B0908', '#5A0604', '#FF2B1C', '#FFD9CF'];
const PARTS = [ // what is drawn from dots, and how: depth in pixels, brightness
  ['h1 svg', { kind: 'logo', which: 0, deep: 12, step: 1.6, sway: .07 }], ['h1 svg path:last-child', { kind: 'logo', which: 1, deep: 12, step: 1.9, sway: .07 }], ['h2', { kind: 'text', deep: 15, sway: .035 }], ['#dfar', { kind: 'text', deep: 26, sway: .06, step: 2.4 }], ['#aim b,#gauges b,#clock b', { kind: 'count', deep: 2.6 }],
  ['.main', { kind: 'slab', deep: 14, letters: true, face: .3, cut: 14 }], ['nav button', { kind: 'slab', deep: 8, letters: true, face: .2 }], ['.row button,#done,.buy', { kind: 'slab', deep: 7, face: .2 }],
  ['#flare,#boost,#decoy,#markset,#markgo', { kind: 'ring', n: 620, tube: 1.7, lum: .72, disc: 1 }], ['#beads,#hull,#boost div,#decoy div,#ward,#wing,#spare,#soul', { kind: 'bars', deep: 2.5 }], ['#pause', { kind: 'pause', deep: 4 }], ['#ringed', { kind: 'ring', n: 760, tube: 1.8, lum: .6, ticks: 1 }], ['#knob', { kind: 'ball' }],
  ['#orders i,#tags span', { kind: 'slab', deep: 6, letters: true, face: .34 }],
];
class Sign {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) throw new Error('no webgl2'); this.canvas = canvas;
    const p = this.p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, SIGN_VS], [gl.FRAGMENT_SHADER, SIGN_FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); gl.useProgram(p);
    this.u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); this.u[n] = gl.getUniformLocation(p, n); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.pad = document.createElement('canvas'); this.ink = this.pad.getContext('2d', { willReadFrequently: true }); this.items = new Map(); this.glyphs = new Map(); this.t = 0; this.beat = 0; this.key = '';
  }
  // ---- shapes to dots
  mask(w, h, paint) { // paint in page pixels; read back at two samples a pixel
    const c = this.pad, W = Math.ceil(w * 2) + 24, H = Math.ceil(h * 2) + 24; if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); } const x = this.ink; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(2, 0, 0, 2, 12, 12); x.fillStyle = '#fff'; paint(x); const d = x.getImageData(0, 0, W, H).data;
    return (a, b) => { const i = Math.round(a * 2 + 12), j = Math.round(b * 2 + 12); return i < 0 || j < 0 || i >= W || j >= H ? 0 : d[(j * W + i) * 4 + 3] / 255; };
  }
  relief(out, m, w, h, o) { // a flat shape stood up: a face with rounded edges, and walls going back into the dark
    const st = o.step, z0 = o.z || 0, b = o.bevel || st * 1.7, R = Math.random, sides = [], lum = o.lum ?? 1, dirs = []; for (let i = 0; i < 12; i++) dirs.push([Math.cos(i * .5236), Math.sin(i * .5236)]);
    for (let j = 0, y = -2; y < h + 2; y += st * .87, j++) for (let x = -2 + (j % 2) * st / 2; x < w + 2; x += st) {
      if (m(x, y) < .5 || (o.clear && o.clear(x, y))) continue; let gx = 0, gy = 0, edge = 0; for (const [c, s] of dirs) { const q = 1 - m(x + c * b, y + s * b); gx += c * q; gy += s * q; if (q > .5 && m(x + c * st, y + s * st) < .5) edge = 1; }
      const l = Math.hypot(gx, gy), k = Math.min(1, l / 3.2), ux = l ? gx / l : 0, uy = l ? gy / l : 0, n = Math.hypot(k * 1.15, 1);
      out.push(x + (R() - .5) * st * .25, y + (R() - .5) * st * .25, z0 - k * st * .5, ux * k * 1.15 / n, uy * k * 1.15 / n, 1 / n, R(), lum * (1 + .5 * k), st * 1.12);
      if (edge && o.deep) for (let z = st * .7; z < o.deep; z += st * 1.05) sides.push(x + ux * st * .45, y + uy * st * .45, z0 - z, ux, uy, 0, R(), (o.wall ?? .85) * (1 - .55 * z / o.deep), st * 1.05);
    }
    return sides;
  }
  // The body of a letter cut from a thick block: solid sides joined to the face, all running back to one point on the centre line,
  // so the left letters show their right sides, the right letters their left sides, and the middle ones stand straight.
  // Only sides that can be seen are laid, from the back edge forward, so nearer ones cover those behind.
  block(m, w, h, o) {
    const st = o.step * .92, R = Math.random, rim = [], out = [], dirs = [], lean = 2.3 * o.deep / w; for (let i = 0; i < 16; i++) dirs.push([Math.cos(i * .3927), Math.sin(i * .3927)]);
    for (let y = -2; y < h + 2; y += st * .5) for (let x = -2; x < w + 2; x += st * .5) { if (m(x, y) < .5 || (m(x + 1, y) > .5 && m(x - 1, y) > .5 && m(x, y + 1) > .5 && m(x, y - 1) > .5)) continue; let gx = 0, gy = 0; for (const [c, s] of dirs) { const q = 1 - m(x + c * 3, y + s * 3); gx += c * q; gy += s * q; } const l = Math.hypot(gx, gy) || 1, X = (w / 2 - x) * lean, Y = o.deep, f = (gx * X + gy * Y) / l / Math.hypot(X, Y); if (f > -.12) rim.push([x, y, gx / l, gy / l, X, Y, f]); }
    const n = Math.ceil(o.deep * 1.25 / (st * .8)); for (let i = n; i > 0; i--) { const q = i / n, edge = i > n - 2 ? 1.5 : 1; for (const [x, y, u, v, X, Y] of rim) out.push(x + X * q + (R() - .5) * .5, y + Y * q + (R() - .5) * .5, o.z - q * o.deep * .3, u * .3, v * .3, .9, R(), o.lum * (.075 + .2 * Math.abs(u) + .06 * Math.max(0, v)) * (1.15 - .5 * q) * edge, st * 1.35); }
    for (const [x, y, u, v, , , f] of rim) if (f > .25 && R() < .6) out.push(x, y, o.z + .6, u * .3, v * .3, .9, R(), o.lum * 1.7 * f, st * .95); // the cut edge catches the light
    return out;
  }
  font(cs) { const s = parseFloat(cs.fontStretch) || 100, k = s > 112 ? 'expanded' : s < 80 ? 'condensed' : 'normal'; return `normal normal ${cs.fontWeight} ${k} ${cs.fontSize}/1 ${cs.fontFamily}`; }
  words(e, cs, box) { // where the page has set each word
    const f = this.font(cs), up = cs.textTransform === 'uppercase', list = []; this.ink.font = f; const M = this.ink.measureText('H'), asc = M.fontBoundingBoxAscent, desc = M.fontBoundingBoxDescent, walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t;
    while ((t = walk.nextNode())) { for (const q of t.data.matchAll(/[^\s-]+-?|-/g)) { const r = document.createRange(); r.setStart(t, q.index); r.setEnd(t, q.index + q[0].length); const c = r.getBoundingClientRect(); if (c.width) list.push([up ? q[0].toUpperCase() : q[0], c.left - box.left, c.top - box.top + (c.height - asc - desc) / 2 + asc, c.width]); } }
    return x => { x.font = f; x.textBaseline = 'alphabetic'; for (const [s, a, b, w] of list) { const m = x.measureText(s).width || 1; x.save(); x.translate(a, b); x.scale(w / m, 1); x.fillText(s, 0, 0); x.restore(); } };
  }
  build(it, box, cs) {
    const o = it.o, e = it.e, w = box.width, h = box.height, face = []; let walls = []; const fs = parseFloat(cs.fontSize), fine = Math.max(1.25, Math.min(2.1, fs / 15));
    if (o.kind === 'text') walls = this.relief(face, this.mask(w, h, this.words(e, cs, box)), w, h, { step: o.step || fine, deep: o.deep });
    else if (o.kind === 'logo') {
      const v = e.ownerSVGElement || e, B = v.viewBox.baseVal, r = v.getBoundingClientRect(), k = Math.min(r.width / B.width, r.height / B.height), ox = r.left - box.left + (r.width - B.width * k) / 2, oy = r.top - box.top + (r.height - B.height * k) / 2;
      const d = new Path2D(v.querySelectorAll('path')[o.which].getAttribute('d')), m = this.mask(w, h, x => { x.translate(ox, oy); x.scale(k, k); x.translate(-B.x, -B.y); x.fill(d, 'evenodd'); }), i = o.which, st = o.step * Math.max(.8, Math.min(1.15, k));
      this.relief(face, m, w, h, { step: st, lum: i ? 1.2 : .95, bevel: 2.6, z: i * 14 }); walls = this.block(m, w, h, { step: st, deep: o.deep * Math.min(1.5, k / .57), z: i * 14, lum: i ? 1 : .85 });
    } else if (o.kind === 'slab') {
      const cut = Math.min(o.cut || 5, h / 3), words = this.words(e, cs, box), t = this.mask(w, h, words), near = (x, y) => { for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) if (t(x + a, y + b) > .3) return true; return false; }; const letters = []; let lw = [];
      if (o.letters) lw = this.relief(letters, t, w, h, { step: fine * .95, deep: 4, z: 5, lum: 1.9, wall: .4 });
      const hole = o.letters ? near : (x, y) => { const q = 5; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (t(x + a * q, y + b * q) > .3) return true; return false; }, bars = o.hold && e.querySelector('div')?.getBoundingClientRect(), hid = bars ? (x, y) => hole(x, y) || (x > bars.left - box.left - 3 && x < bars.right - box.left + 3 && y > bars.top - box.top - 3 && y < bars.bottom - box.top + 3) : hole;
      walls = this.relief(face, this.mask(w, h, x => { x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h - cut); x.lineTo(w - cut, h); x.lineTo(0, h); x.fill(); }), w, h, { step: 2.5, deep: o.deep, lum: o.face, wall: .55, bevel: 4, clear: e.querySelector('.jw') && !e.disabled ? (x, y) => hid(x, y) || Math.abs(x - w + 11) / 10 + Math.abs(y - 11.5) / 12 < 1 : hid });
      for (let i = 0; i < face.length; i += 9) { const k = 1 - face[i + 5]; face[i + 7] *= 1 + k * (w < 70 ? 3 : 6); } for (const L of [lw, letters]) for (const q of L) face.push(q);
    } else if (o.kind === 'bars') { const n = e.children.length, g = 3, q = (w - g * (n - 1)) / n; [...e.children].forEach((c, i) => { const on = c.classList.contains('on'), f = []; const s = this.relief(f, (x, y) => x >= 0 && x <= q && y >= 0 && y <= h ? 1 : 0, q, h, { step: 1.9, deep: on ? 5 : 2, lum: on ? 1.15 : .2, wall: .5, z: on ? 2 : -3 }); for (const L of [f, s]) for (let j = 0; j < L.length; j += 9) L[j] += i * (q + g); for (const q of s) walls.push(q); for (const q of f) face.push(q); });
    } else if (o.kind === 'pause') walls = this.relief(face, (x, y) => y > 15 && y < 32 && ((x > 17 && x < 21.5) || (x > 26.5 && x < 31)) ? 1 : 0, w, h, { step: 1.8, deep: o.deep });
    else if (o.kind === 'ring') { const R = w / 2 - 3, a = Math.random; for (let i = 0; i < o.n; i++) { const t = i * 2.399963, v = a() * 6.283, r = o.tube, c = Math.cos(t), s = Math.sin(t), q = R + Math.cos(v) * r; face.push(w / 2 + c * q, h / 2 + s * q, Math.sin(v) * r, c * Math.cos(v), s * Math.cos(v), Math.sin(v), a(), o.lum, 1.7); } if (o.disc) for (let i = 0; i < 520; i++) { const q = (R - 3) * Math.sqrt(i / 520), t = i * 2.399963; if (Math.abs(Math.cos(t) * q) < 23 && Math.abs(Math.sin(t) * q) < 11) continue; face.push(w / 2 + Math.cos(t) * q, h / 2 + Math.sin(t) * q, -2, 0, 0, 1, a(), .1 + .12 * Math.pow(i / 520, 3), 1.6); } if (o.ticks) for (let i = 0; i < 4; i++) for (let j = 0; j < 10; j++) { const c = Math.cos(i * 1.5708), s = Math.sin(i * 1.5708), q = R - 6 - j * .5; face.push(w / 2 + c * q, h / 2 + s * q, 0, 0, 0, 1, a(), .5, 1.6); } }
    else if (o.kind === 'ball') { const R = w / 2, n = 520; for (let i = 0; i < n; i++) { const z = 1 - i / n * 1.15, q = Math.sqrt(Math.max(0, 1 - z * z)), t = i * 2.399963; face.push(R + Math.cos(t) * q * R, R + Math.sin(t) * q * R, z * R, Math.cos(t) * q, Math.sin(t) * q, z, Math.random(), .8, 1.8); } }
    return this.load(it, walls, face);
  }
  count(it, cs) { // numbers change many times a second, so each figure is cut once and kept
    const f = this.font(cs), fs = parseFloat(cs.fontSize), out = []; let x = 0; for (const c of it.e.textContent) { const key = c + f; let g = this.glyphs.get(key); if (!g) { this.ink.font = f; const m = this.ink.measureText(c), w = m.width, asc = m.fontBoundingBoxAscent, hh = asc + m.fontBoundingBoxDescent, face = [], wall = this.relief(face, this.mask(w, hh, q => { q.font = f; q.textBaseline = 'alphabetic'; q.fillText(c, 0, asc); }), w, hh, { step: Math.max(1.3, fs / 24), deep: it.o.deep, lum: 1.25, wall: .4 }); g = { w, h: hh, d: [...wall, ...face] }; this.glyphs.set(key, g); } for (let i = 0; i < g.d.length; i += 9) { out.push(g.d[i] + x, g.d[i + 1] + (it.h0 - g.h) / 2); for (let j = 2; j < 9; j++) out.push(g.d[i + j]); } x += g.w; }
    for (let i = 0; i < out.length; i += 9) out[i] += it.w0 - x; if (!it.right) for (let i = 0; i < out.length; i += 9) out[i] -= it.w0 - x; return this.load(it, [], out);
  }
  load(it, walls, face) {
    const gl = this.gl, a = new Float32Array(walls.length + face.length); a.set(walls); a.set(face, walls.length); if (!it.v) { it.v = gl.createVertexArray(); it.b = gl.createBuffer(); gl.bindVertexArray(it.v); gl.bindBuffer(gl.ARRAY_BUFFER, it.b); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, it.b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); it.n = a.length / 9;
  }
  // ---- every frame
  gather() { // which pieces are on the page now
    const seen = new Set(); for (const [sel, o] of PARTS) for (const e of document.querySelectorAll(sel)) { if (!e.getClientRects().length) continue; let op = 1; for (let q = e; q && q !== document.body; q = q.parentElement) { const c = getComputedStyle(q); if (c.visibility === 'hidden') op = 0; if (q.id !== 'intro') op *= +c.opacity; } if (op < .05) continue; seen.add(e); const it = this.items.get(e); if (!it) this.items.set(e, { e, o, born: this.t, key: '', op }); else it.op = op; }
    for (const [e, it] of this.items) if (!seen.has(e)) { if (it.v) { this.gl.deleteVertexArray(it.v); this.gl.deleteBuffer(it.b); } this.items.delete(e); }
  }
  draw(dt, W, H, dpr, pal, screen, calm, skip = 1) { // in flight the lettering is redrawn on every other picture: it hardly moves, and asking the page where it stands is slow
    this.owed = (this.owed || 0) + dt; if (screen === 'play' && this.was === screen && ++this.turn_ % (1 + skip)) return; this.was = screen; this.turn_ = 0; dt = this.owed; this.owed = 0;
    const gl = this.gl, c = this.canvas, u = this.u; this.t += Math.min(.05, dt); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.key = ''; }
    const key = screen + document.body.className; if (key !== this.key || ++this.beat > 9) { this.key = key; this.beat = 0; this.gather(); }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const t = this.t, still = calm ? 0 : 1; gl.useProgram(this.p); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uEye, W / 2, H * .5); gl.uniform1f(u.uPx, dpr);
    gl.uniform3f(u.uLamp, W * (.32 + .3 * Math.sin(t * .45) * still), H * .5 - 210 + 60 * Math.sin(t * .31) * still, 330); gl.uniform1f(u.uSweep, screen === 'play' ? -999 : ((t * 260) % 1500) - 200); const warm = this.warm ||= WARM.flatMap(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16) / 255)), P = Array.isArray(pal) ? pal : [...pal], red = this.red ||= RED.flatMap(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16) / 255)); let n = 0;
    const intro = document.getElementById('intro'), io = screen === 'play' ? +getComputedStyle(intro).opacity : 0;
    for (const it of this.items.values()) {
      const e = it.e, o = it.o, b = (o.kind === 'logo' && e.ownerSVGElement || e).getBoundingClientRect(); if (!b.width) continue; const inIntro = e.parentElement === intro; if (inIntro && io < .05) { it.born = t; continue; }
      const k = (o.kind === 'bars' ? e.querySelectorAll('.on').length : o.kind === 'ring' || o.kind === 'ball' ? '' : e.textContent) + '|' + b.width.toFixed(0) + '|' + b.height.toFixed(0) + (this.fresh || '') + (e.disabled ? 'x' : '');
      if (k !== it.key) { if (o.kind === 'count') { it.w0 = b.width; it.h0 = b.height; this.count(it, getComputedStyle(e)); } else { if (it.key && o.kind === 'text') it.born = t; this.build(it, b, getComputedStyle(e)); } it.key = k; }
      const cl = e.classList, isGold = e.matches('.primary i,#tags .primary'), isPink = e.matches('.hidden i,#tags .hidden') && !e.closest('.errand'), isIce = e.matches('#ward,#spare,#decoy div'), isRed = !isGold && e.matches('#over h2,#clock .late,.primary i,.secondary i,#tags .primary,#tags .secondary,#hull.weak'), hot = cl.contains('held') || e.matches(':active') || cl.contains('now'), dim = e.disabled ? .45 : cl.contains('dry') ? .4 : 1; it.hot = (it.hot || 0) + ((hot ? 1 : 0) - (it.hot || 0)) * Math.min(1, dt * 18);
      const lag = o.kind === 'text' || o.kind === 'logo' ? 1.1 : .55, go = calm || screen === 'play' && !inIntro && e.parentElement?.id !== 'down' ? 1 : Math.min(1, (t - it.born) / lag); gl.uniform4f(u.uBox, b.left, b.top, b.width, b.height); gl.uniform1f(u.uIn, go); gl.uniform1f(u.uPush, it.hot * (cl.contains('now') ? -3 : 7)); gl.uniform1f(u.uGain, dim * (1 + it.hot * 1.3)); gl.uniform1f(u.uFade, (it.op ?? 1) * (inIntro ? io : 1));
      const s = (o.sway || 0) * still; gl.uniform3f(u.uTurn, s * .7 * Math.sin(t * .6 + 1), s * Math.sin(t * .43), 0); gl.uniform3fv(u.uC, isRed ? red : isIce ? (this.ice ||= ICE.flatMap(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16) / 255))) : isPink ? (this.pink ||= PINK.flatMap(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16) / 255))) : isGold || e.matches('path,#dfar,.main,#done,.now,.hidden i,#tags .hidden,.held,#beads,#boost div,#clock .good,#wing,#soul,#alt.low') ? warm : P); gl.bindVertexArray(it.v); gl.drawArrays(gl.POINTS, 0, it.n); n += it.n;
    }
    this.n = n;
  }
}
