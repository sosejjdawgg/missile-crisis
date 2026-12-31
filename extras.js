// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// The printed rocket in the manual, and whatever is waiting in the jungle.
{
  const canvas = document.getElementById('print'), g = canvas.getContext('2d'), rnd = rngFrom(12), [hull, fins] = missileShape(); fixWinding(hull, q => [0, 0, q[2]]);
  const RAMP = ['#2A0A05', '#5E1807', '#9A330C', '#D65C16', '#FF781F', '#FF9A4A', '#FFBE7D', '#FFE8B3', '#FFF6DC'];
  const grain = Float32Array.from({ length: 4096 }, rnd); let W = 1, H = 1, d = 1; const size = () => [W, H, d] = fit(canvas);
  // A fixed screen of dots, each as bright and as large as the light that falls on it.
  function print(turn) {
    const k = Math.min(W / 4.1, H / 1.86), gap = Math.max(2.8, k / 72), cw = Math.ceil(W / gap) + 1, ch = Math.ceil(H / (gap * .866)) + 1, z = new Float32Array(cw * ch).fill(-9), ink = new Float32Array(cw * ch), c = Math.cos(turn), s = Math.sin(turn), tip = .1, ct = Math.cos(tip), st = Math.sin(tip);
    const put = v => { const x0 = -v[2] - .3, y0 = v[0] * s + v[1] * c, z0 = v[0] * c - v[1] * s; return [W * .53 + (x0 * ct + y0 * st) * k, H / 2 + (x0 * st - y0 * ct) * k * 1, z0]; };
    for (const [m, isFin] of [[hull, 0], [fins, 1]]) for (const t of m.t) {
      const [A, B, C] = t.map(i => put(m.v[i])), area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-3) continue; const raw = t.map(i => m.v[i]), n0 = V.norm(V.cross(V.sub(raw[1], raw[0]), V.sub(raw[2], raw[0]))), N = [-n0[2], n0[0] * s + n0[1] * c, n0[0] * c - n0[1] * s], face = N[2] < 0 ? -1 : 1;
      if (!isFin && N[2] < 0) continue; const light = Math.max(0, (N[0] * .2 + N[1] * .62 + N[2] * .78) * (isFin ? face : 1)), band = !isFin && ((-raw[0][2] > 1.42 && -raw[0][2] < 1.56) || (-raw[0][2] > -.62 && -raw[0][2] < -.5)) ? .35 : 1, v = Math.max(.035, Math.min(1, (Math.pow(light, 1.7) * .95 + Math.pow(1 - Math.min(1, Math.abs(N[2])), 3) * (N[1] < 0 ? .5 : .12)) * band * (isFin ? .35 + .65 * Math.min(1, Math.abs(raw[0][2] - 1.3) + Math.hypot(raw[0][0], raw[0][1]) * .5) : 1)));
      const x0 = Math.min(A[0], B[0], C[0]), x1 = Math.max(A[0], B[0], C[0]), y0 = Math.min(A[1], B[1], C[1]), y1 = Math.max(A[1], B[1], C[1]);
      for (let j = Math.max(0, Math.floor(y0 / (gap * .866))); j <= Math.min(ch - 1, Math.ceil(y1 / (gap * .866))); j++) for (let i = Math.max(0, Math.floor(x0 / gap) - 1); i <= Math.min(cw - 1, Math.ceil(x1 / gap)); i++) { const x = (i + (j % 2) / 2) * gap, y = j * gap * .866, u = ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0])) / area, w = ((x - A[0]) * (C[1] - A[1]) - (y - A[1]) * (C[0] - A[0])) / area; if (u < -.02 || w < -.02 || u + w > 1.02) continue; const q = A[2] + (B[2] - A[2]) * w + (C[2] - A[2]) * u; if (q > z[j * cw + i]) { z[j * cw + i] = q; ink[j * cw + i] = v * (.62 + .38 * grain[(j * 127 + i) & 4095]); } }
    }
    const t = turn * 2.2, tail = put([0, 0, 1.3]); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const x = (i + (j % 2) / 2) * gap, y = j * gap * .866, back = (tail[0] - x) * ct + (tail[1] - y) * st, off = Math.abs((tail[0] - x) * st - (tail[1] - y) * ct); if (z[j * cw + i] > -9 || back < 0) continue; const u = back / (k * 1.5), w = k * (.13 + u * .34 + .03 * Math.sin(u * 14 - t * 9)); if (off < w) ink[j * cw + i] = Math.max(0, (1 - off / w)) * Math.max(0, 1 - u * .85) * .95; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); for (let b = 0; b < RAMP.length; b++) { g.fillStyle = RAMP[b]; g.beginPath(); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const v = ink[j * cw + i]; if (v < .03 || Math.min(RAMP.length - 1, v * RAMP.length | 0) !== b) continue; const x = (i + (j % 2) / 2) * gap, y = j * gap * .866, r = gap * (.16 + .27 * Math.sqrt(v)); g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); } g.fill(); }
  }
  size(); print(.45); addEventListener('resize', () => { size(); print(.45); }); let skip = 0; if (!calm) whileSeen(canvas, (dt, t) => { if (skip++ % 2) return; print(.45 + t * .5); });

  // Two eyes. They follow you.
  const e = document.getElementById('eyes'), q = e.getContext('2d'), sect = e.parentElement, look = { x: 0, y: 0, tx: 0, ty: 0 }; let w = 1, h = 1, r = 1, shut = 0, next = 2.4;
  const mote = [], iris = []; for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, u = Math.sqrt(rnd()); iris.push([Math.cos(a) * u, Math.sin(a) * u, rnd()]); } for (let i = 0; i < 700; i++) mote.push([rnd(), rnd(), rnd(), rnd()]);
  const fitEyes = () => { [w, h, r] = fit(e); };
  // After a while it stops watching and runs. The body and the gallop are the game's own; only the camera is different.
  const lane = document.getElementById('run'), J = new Jaguar(rngFrom(77)), ROAD = 1500, M = J.n + ROAD, A = new Float32Array(M * 4), Bn = new Float32Array(M * 4), road = Array.from({ length: ROAD }, () => [rnd(), rnd() ** 1.6, rnd()]);
  const cat = calm ? null : dotPainter(lane, `attribute vec4 a,b; uniform vec2 uAt,uK; uniform float uD,uT,uS,uIn; varying vec4 c;
    void main(){ float p=1./(1.-a.z*.045); gl_Position=vec4((uAt+a.xy*uK*p)*vec2(1.,1.),0.,1.); float l,s=1.,red=0.;
      if(b.w<-.5){ l=b.x; s=b.y; } else { vec3 N=normalize(b.xyz); float f=N.z,rim=pow(1.-clamp(f,0.,1.),2.2),sky=max(0.,N.y*.8+N.x*.35+.12); l=(.15+.85*sky*sky+rim*(.38+1.1*max(0.,N.y+.25)))*smoothstep(-.1,.14,f)*mix(.45,1.,smoothstep(-.35,.1,a.z)); if(b.w>0.){ red=1.; l=(.25+.62*b.w*(.75+.25*sin(uT*7.+a.x*1.5)))*smoothstep(-.1,.14,f); } if(b.w>1.5){ l=1.; s=1.5; } }
      vec3 q=mix(vec3(.027,.2,.1),vec3(.208,.71,.282),smoothstep(0.,.45,l)); q=mix(q,vec3(.925,1.,.79),smoothstep(.45,1.,l)); q=mix(q,mix(vec3(.5,.02,.02),vec3(1.,.2,.15),smoothstep(.1,.8,l)),red);
      float x=gl_Position.x; gl_PointSize=uS*uD*s*p*(.55+.9*pow(l,.6)); c=vec4(q,smoothstep(.02,.16,l)*smoothstep(1.02,.85,abs(x))*uIn); }`, { a: 4, b: 4 }, ['uAt', 'uK', 'uD', 'uT', 'uS', 'uIn']);
  let hidden = 0, awake = 1, stare = 0, dash = null, dims = [1, 1, 1]; const HOLD = 4.6, RUN = 4.2, prey = { wait: 0, v: 39, ax: 0, jump: null, s: 0 };
  if (cat) dims = fit(lane); addEventListener('resize', () => { if (cat) dims = fit(lane); }); sect.addEventListener('pointerdown', () => { if (!hidden && stare > 1) stare = HOLD; });
  function sprint(dt, t) {
    awake += dt; if (!hidden) { stare += dt; if (stare < HOLD) return; hidden = 1; dash = 0; tell('run'); prey.jump = null; prey.s = 0; J.reset(); J.go = 1; J.yaw = 1.45; } dash += dt; hidden = 1 + dash; const u = (dash - .35) / RUN; if (u > 1) { hidden = 0; stare = 0; awake = 0; next = 2.4; const g = cat.gl; g.clear(g.COLOR_BUFFER_BIT); return; } if (u < 0) return;
    const slow = dt * .5, [w, h, r] = dims, K = w < 820 ? w / 4.6 : Math.min(w / 8.4, h / 5.2); prey.s += prey.v * slow; if (!prey.jump && u > .47 && !prey.leapt) { prey.jump = { a: prey.s, b: prey.s + 17, h: .62 }; prey.leapt = 1; } if (prey.jump && prey.s > prey.jump.b) prey.jump = null; if (u < .1) prey.leapt = 0;
    J.pose(prey, [0, 0, 0], 1.45, 0, slow, t); const D = J.dots; let k = 0; for (let i = 0; i < J.n; i++, k += 4) { const o = i * 8; A[k] = D[o]; A[k + 1] = D[o + 1]; A[k + 2] = D[o + 2]; Bn[k] = D[o + 3]; Bn[k + 1] = D[o + 4]; Bn[k + 2] = D[o + 5]; Bn[k + 3] = D[o + 7] > 0 && D[o + 6] < .75 ? D[o + 7] : 0; }
    const span = w / K + 4, shift = (u - .5) * (w / K + 5); J.eyes.forEach((q, i) => { for (let j = 0; j < 6; j++) { const m = (i * 6 + j) * 4; A[m] = q[0] + Math.cos(j) * .02; A[m + 1] = q[1] + Math.sin(j) * .02; A[m + 2] = q[2] + .1; Bn.set([0, 0, 1, 2], m); } });
    for (const q of road) { const x = ((q[0] * span - prey.s) % span + span) % span - span / 2 - shift, z = 2.6 - q[1] * 9; A[k] = x; A[k + 1] = -.05 + (z - 2.6) * -.02; A[k + 2] = z; const near = Math.exp(-(x * x) / 7); Bn[k] = .1 + .16 * q[2] + .34 * near * q[2]; Bn[k + 1] = .8; Bn[k + 2] = 0; Bn[k + 3] = -1; k += 4; }
    const g = cat.gl, v = cat.u; g.uniform2f(v.uAt, shift * K / w * 2, w < 820 ? .02 : -.12); g.uniform2f(v.uK, K / w * 2, K / h * 2); g.uniform1f(v.uD, r); g.uniform1f(v.uT, t); g.uniform1f(v.uS, Math.max(1.9, K / 52)); g.uniform1f(v.uIn, Math.min(1, u * 9, (1 - u) * 9)); cat.fill('a', A, g.DYNAMIC_DRAW); cat.fill('b', Bn, g.DYNAMIC_DRAW); cat.draw(M);
  }
  function eyes(dt, t) {
    if (cat) sprint(dt, t);
    look.x += (look.tx - look.x) * Math.min(1, dt * 4); look.y += (look.ty - look.y) * Math.min(1, dt * 4); if ((next -= dt) < 0) { next = 2 + Math.random() * 4; shut = 1; } shut = Math.max(0, shut - dt * 4.5); const open = hidden ? Math.max(0, 1 - (hidden - 1) * 5) * (hidden < 9 ? 1 : 0) : (1 - Math.sin(shut * 3.1416) * .97) * Math.min(1, awake * 3), S = Math.min(w * .085, h * .1, 84), cx = w * (w < 820 ? .5 : .62) + look.x * 22, cy = h * .36 + look.y * 14;
    q.setTransform(r, 0, 0, r, 0, 0); q.clearRect(0, 0, w, h); const dot = (x, y, s, c) => { q.fillStyle = c; q.beginPath(); q.arc(x, y, s, 0, 6.2832); q.fill(); };
    for (const m of mote) { const x = m[0] * w, y = m[1] * h, d = Math.hypot(x - cx, (y - cy) * 1.2) / (S * 5), l = Math.exp(-d * 1.6) * .8 * m[2] * open + .06 * m[3]; if (l > .03) dot(x + Math.sin(t * .4 + m[3] * 9) * 5, y + Math.cos(t * .3 + m[2] * 9) * 5, .6 + m[3] * 1.1, `rgba(53,181,72,${l.toFixed(2)})`); }
    if (open > .02) for (const s of [-1, 1]) for (const p of iris) { // an almond, tilted, with a slit for a pupil
      const px = p[0] * 1.15, edge = Math.sqrt(Math.max(0, 1 - Math.abs(p[0]) ** 1.7)), py = p[1] * .72 * open; if (Math.abs(p[1]) > edge) continue; const slit = Math.hypot((p[0] - look.x * .22) * 4.6, (p[1] - look.y * .15) * 1.15); if (slit < .8) continue; const x = cx + s * S * 1.75 + (px * Math.cos(.22) - s * -py * Math.sin(.22)) * S, y = cy + (py + s * -px * Math.sin(.22)) * S, l = Math.min(1, .35 + .75 * (1 - Math.hypot(p[0], p[1])) + .35 * p[2] * (.7 + .3 * Math.sin(t * 2 + p[2] * 40))); dot(x, y, (.7 + 1.35 * l) * Math.max(.75, S / 62), l > .84 ? '#FFB3A0' : l > .52 ? '#FF4636' : '#A5140F'); }
  }
  fitEyes(); addEventListener('resize', () => { fitEyes(); if (calm) eyes(.001, 0); }); sect.addEventListener('pointermove', v => { const b = sect.getBoundingClientRect(); look.tx = (v.clientX - b.left) / b.width * 2 - 1; look.ty = (v.clientY - b.top) / b.height * 2 - 1; });
  if (calm) eyes(.001, 0); else whileSeen(sect, eyes);
}
