// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// Free roam over the city, and what is hidden in St James' Park. Setting it off turns the picture to the blast: a wave runs out from the middle of town, and everything it passes comes apart into dots.
const TYNE_ZERO = [-150, 135, 60], TYNE_WAVE = 150; // where it goes off, and how fast the wave runs, in metres a second
const TYNE_BLAST = {
  // The same shaders the city is drawn with, taught what the wave does. Built once, when the free roam loads, and used only while the wave runs.
  build(r) {
    const R = r.R, warp = 'if(uWarp.x>0.){ vec2 wd=P.xz-uWarp.zw; float wD=length(wd), wa=uWarp.x*(.8*sin(wD*.011-uWarp.y*1.9)+.45*sin(wD*.027+uWarp.y*1.3)); P.xz=uWarp.zw+vec2(wd.x*cos(wa)-wd.y*sin(wa),wd.x*sin(wa)+wd.y*cos(wa)); P.y+=uWarp.x*(26.*sin(wD*.019-uWarp.y*2.6)*RR+150.*pow(RR,5.)); }', put = (s, a, b) => { if (!s.includes(a)) throw new Error('blast: ' + a.slice(0, 40)); return s.replace(a, () => b); }, U = 'uniform vec4 uNuke, uWarp; ', V = TYNE_WAVE.toFixed(1);
    let o = put(DV_OBJ, 'uniform vec4 uBreak;', 'uniform vec4 uBreak; ' + U); o = put(o, '  if(loose>.5){ own=0.;', `  float nk=0., nh=0.; if(uNuke.w>=0.){ vec2 nd=P.xz-uNuke.xz; float D=length(nd), a=uNuke.w-D/${V}-r*.3, q1=h1(r*13.7+P.x*.013), q2=h1(r*5.3+P.z*.017);
    if(a>0.){ vec2 way=nd/(D+.1); float k=1.-exp(-a*.95), pw=95.*exp(-D/900.)+22.; P.xz+=way*pw*k*(.25+q1)+vec2(way.y,-way.x)*(q2-.5)*34.*k; P.y+=(46.*exp(-D/900.)+12.)*q2*q2*k*2.2-a*a*1.2*(1.-q2); P.y=max(P.y,H(P.xz)+.3+q1*2.); loose=1.; nk=1.; nh=2.3*exp(-a*1.5)*(.45+q1)+.2*exp(-a*.22)*(.4+q2); } }
  ${warp.replaceAll('RR', 'r')}
  if(loose>.5){ own=0.;`); o = put(o, 'L.x+=hot;', `L.x+=hot; if(nk>0.) L=vec2(nh,nh>.34?4.:0.); else if(uNuke.w>=0.){ vec3 e=vec3(uNuke.x,uNuke.y+uNuke.w*26.,uNuke.z)-P; float d=length(e); L.x+=2.6*exp(-uNuke.w*.45)*max(dot(N,e/d),0.)*exp(-d/900.); }`);
    let g = put(DV_GROUND, 'uniform vec2 uAt[5];', 'uniform vec2 uAt[5]; ' + U); g = put(g, 'emit(X,L,e*mix(', `if(uNuke.w>=0.){ float D=distance(g,uNuke.xz), a=uNuke.w-D/${V}; if(a<0.) L.x+=1.1*exp(-uNuke.w*.5)*exp(-D/700.); else { L.x=1.7*exp(-a*1.2)*(.4+h1(floor(g.x*3.)+a.x*.0))+.13; L.y=L.x>.42?4.:0.; } } emit(X,L,e*mix(`).replace('+a.x*.0', '');
    let s = put(DV_SOLID, 'uniform mat4 uVP,uM;', 'uniform mat4 uVP,uM; ' + U); s = put(s, 'vW=w.xyz;', `if(uWarp.x>0.) w.y=min(w.y,-9.); if(uNuke.w>=0.){ float a=uNuke.w-distance(w.xz,uNuke.xz)/${V}; w.y=mix(w.y,min(w.y,-9.),smoothstep(0.,.3,a)); } vW=w.xyz;`);
    return { obj: R.prog(o, DFRAG), ground: R.prog(g, DFRAG), solid: R.prog(s, DF_SOLID), whole: R.prog(s, FS_DEPTH) };
  },
  // How far something that was at x, y, z has been carried t seconds in. Lights that move are sent through this, so nothing drives on through the wave.
  carry(put, t) { return (x, y, z, l, s, h) => { const dx = x - TYNE_ZERO[0], dz = z - TYNE_ZERO[2], d = Math.hypot(dx, dz), a = t - d / TYNE_WAVE; if (a <= 0) return put(x, y, z, l, s, h); if (a > 3) return; const k = (1 - Math.exp(-a)) * 60, q = Math.abs(Math.sin(x * 12.9 + z * 7.1)); put(x + dx / d * k * (.4 + q), y + 26 * q * k / 60, z + dz / d * k * (.4 + q), l * Math.exp(-a * 1.4), s, a < .8 ? 4 : h); }; },
  cloud(put, eye, t, c) {
    if (t < 0) return; const [X, Y0, Z] = TYNE_ZERO, S = Math.sin, C = Math.cos, e1 = 1 - Math.exp(-t * .17), H = Y0 + 470 * e1 + 20 * Math.min(1, t), b = 62 * (1 - Math.exp(-t * 2.6)) + 105 * (1 - Math.exp(-t * .2)), A = b * (.25 + .85 * (1 - Math.exp(-t * .5))), heat = Math.exp(-t * .13), roll = t * 1.1;
    for (let i = 0; i < 17000; i++) { // the cap, rolling over itself
      const a = i * 2.39996, p = ((i * .7548777) % 1) * 6.2832 - roll * .6, ca = C(a), sa = S(a), lump = 1 + .2 * S(a * 5 + p * 2) + .14 * S(a * 11 - p * 5 + t * .4) + .07 * S(i * 3.1), cp = C(p), sp = S(p), q = A + b * lump * cp; if (q < 0) continue; const x = X + ca * q, y = H + b * .78 * lump * sp, z = Z + sa * q; if (ca * cp * (eye[0] - x) + sp * (eye[1] - y) + sa * cp * (eye[2] - z) < 0) continue;
      const vein = .5 + .5 * S(a * 7 + p * 3 + t * .3) * S(p * 4 - a * 3), fire = heat * (1.05 + .9 * vein - .55 * sp), l = Math.max(fire * 1.25, .2 + .3 * (sp * .5 + .5) + .12 * vein); put(x, y, z, l, 1.7 + b * .006, fire > .33 ? 4 : 0); }
    const w0 = 26 + 16 * (1 - Math.exp(-t * .4)); if (t > .5) for (let i = 0; i < 5200; i++) { // the stem that feeds it
      const v = ((i * .7548777 + t * .09) % 1), y = v * (H - b * .5), a = i * 2.39996 + v * 5 - t * .5, w = w0 * (1 + 1.5 * Math.exp(-v * 7) + .9 * Math.max(0, v - .72) * 3) * (1 + .22 * S(v * 26 - t * 3 + i % 3) + .12 * S(i * 7.7)), ca = C(a), sa = S(a); if (ca * (eye[0] - X) + sa * (eye[2] - Z) < 0) continue; const fire = heat * (1.3 - .5 * v + .4 * S(v * 31 - t * 4 + a)); put(X + ca * w, y, Z + sa * w, Math.max(fire * 1.2, .26 + .12 * S(a * 3 + v * 20)), 2, fire > .36 ? 4 : 0); }
    const far = 75 + 300 * (1 - Math.exp(-t * .28)); for (let i = 0; i < 3000; i++) { // dust driven out along the ground
      const a = i * 2.39996, u = (i * .7548777) % 1, k = far * (.55 + .45 * u) * (1 + .08 * S(a * 9)), h = (18 + 34 * (1 - Math.exp(-t * .3))) * (1 - (u * 2 - 1) ** 2 * .8) * ((i * .5698) % 1) * (1 + .3 * S(a * 13 + t)), f = heat * (1.1 - u); put(X + C(a) * k, 1 + h, Z + S(a) * k, Math.max(f * 1.1, .3 * Math.exp(-t * .04)), 1.9, f > .4 ? 4 : 0); }
    if (t < 7) { const d = t * TYNE_WAVE, l = Math.exp(-t * .42); for (let i = 0; i < 1500; i++) { const a = i * 2.39996, v = (i * .7548777) % 1, up = v * v * .9, k = Math.sqrt(1 - up * up); put(X + C(a) * d * k, Math.max(2, up * d * .7), Z + S(a) * d * k, (v < .3 ? 1.5 : .75) * l, 1.4, v < .3 ? 4 : 5); } } // the wave itself, a shell of light
    if (t < .6) for (let i = 0; i < 900; i++) { const a = i * 2.39996, u = 1 - 2 * (i + .5) / 900, k = Math.sqrt(1 - u * u), d = 20 + t * 420; put(X + C(a) * k * d, Y0 + u * d, Z + S(a) * k * d, 2.4 * (1 - t / .6), 3.4, 0); }
  },
};
class TyneNuke {
  // Each shot: how long it lasts, the moment of the blast it starts at, how fast time runs in it, where the picture is taken from and what it looks at. Shots of one moment from different places may run back in time.
  constructor(W) {
    Object.assign(this, { W, name: '', title: 'Newcastle <br>is dust', real: 0, at: 0, n: 0, part: 0, on: false, over: false, crew: [], heat: 0, high: false, siren: true, t: -4 }); const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    this.shots = [
      { len: 2.6, t0: -7, rate: 1, cam: u => { const b = this.fall(this.t); return [[b[0] + 7 - u * 4, b[1] + 6 + u * 3, b[2] + 15 - u * 3], [b[0] - 1, b[1] - 6, b[2] - 6]]; } },
      { len: 2.2, t0: -1.9, rate: 1, cam: u => [[118 - u * 8, 15, -262 + u * 10], [-60, 74 + 20 * (1 - u), 20]] },
      { len: 3.6, t0: .02, rate: .85, cam: u => [[110 - u * 6, 15.5 + u * 3, -252 - u * 14], [-64, 80 + u * 60, 20]], bang: true },
      { len: 2.7, t0: .55, rate: .62, cam: u => [mix([74, 52, 96], [120, 60, 128], u), [-6, 40, 0]] },
      { len: 3.4, t0: 3.35, rate: .62, cam: u => [mix([-722, 57, 150], [-712, 62, 168], u), [-797, 64, 30]] },
      { len: 3, t0: 2.25, rate: .55, cam: u => [mix([52, 20, -330], [40, 23, -345], u), [168, 24, -205]] },
      { len: 2.8, t0: 3.0, rate: .62, cam: u => [mix([20, 26, -640], [16, 30, -668], u), [75, 34, -430]] },
      { len: 3, t0: 6.7, rate: .72, cam: u => [mix([-1440, 150, 560], [-1470, 168, 590], u), [-1240, 78, 380]] },
      { len: 8.5, t0: 2.6, rate: 1.35, last: true, cam: u => { const a = 2.15 + u * .5; return [[-150 + Math.sin(a) * (980 + u * 120), 250 + u * 70, 60 + Math.cos(a) * (980 + u * 120)], [-150, 210 + u * 120, 60]]; } },
    ];
  }
  fall(t) { const s = Math.max(0, t + 7); return [TYNE_ZERO[0] - 60 + 9 * s, 760 - 46 * s - 5 * s * s, TYNE_ZERO[2] + 40 - 6 * s]; } // the bomb on its way down
  get shot() { return this.shots[this.n]; }
  tap() { if (this.real < .5 || this.over) return; if (this.n < 2) this.go(2); else if (this.n < this.shots.length - 1) this.go(this.n + 1); else this.over = true; }
  go(n) { if (n >= this.shots.length) { this.over = true; this.hold = performance.now(); return; } this.n = n; this.at = 0; const s = this.shot; this.t = s.t0; if (s.last) this.part = 1; if (s.bang || !this.banged && s.t0 >= 0) { this.banged = true; this.W.sounds.push('strike', 'boom', 'slow'); } this.passed = false; }
  advance(dt) { if (this.over) return .3; const s = this.shot; this.real += dt; this.at += dt; this.t = s.t0 + this.at * s.rate; const W = this.W; if (this.t >= 0) { W.shake = Math.max(W.shake, .5 + 1.6 * Math.exp(-this.t)); if ((this.rum = (this.rum || 0) - dt) < 0) { this.rum = .28 + Math.random() * .3; W.sounds.push(['cook', 'boom', 'thud', 'crunch'][Math.floor(Math.random() * 4)]); } } else if ((this.wail = (this.wail || 0) - dt) < 0) { this.wail = 2.6; W.sounds.push('siren'); } if (this.at > s.len) this.go(this.n + 1); return .5; }
  step() { this.W.between = Math.max(this.W.between, .5); if (this.over) this.W.between = 0; }
  clear() { }
  camera() { if (this.over) { this.t += Math.min(.1, (performance.now() - (this.hold || performance.now())) / 1000); this.hold = performance.now(); } const s = this.shot, [eye, look] = s.cam(Math.min(1, this.at / s.len)); return { cut: true, eye, look }; }
  models(M, pose) { if (this.n) return []; const s = this.t + 7, b = this.fall(-7); return [[M.plane, pose(b[0] + 95 * s * .8, b[1] + 26, b[2] - 10 - 60 * s, 1, 0, 0), null, 1.4]]; }
  lamp() { return TYNE_ZERO; }
  draw(r, eye, c) { const put = r.put; if (this.t < 0) { const b = this.fall(this.t); if (this.n === 0) TYNE_PARK.drawBomb(r, b, 2.2, .3, -.5 - .25 * (this.t + 7), c); else for (let i = 0; i < 40; i++) { const q = this.fall(this.t - i * .02); put(q[0], TYNE_ZERO[1] + (q[1] - this.fall(0)[1]), q[2], 1.6 - i * .035, 2 - i * .03, i < 4 ? 0 : 1); } } else TYNE_BLAST.cloud(put, eye, this.t, c); }
}
MISSIONS.tyne3 = W => {
  TYNE.ground(); W.tyne = TYNE; W.tyneLook = 'street'; Object.assign(W.m, { x: 95, y: 78, z: 930, yaw: 0 }); W.range = 1e9; W.banked = true; W.rocketCount = 1e9; W.wide = 2.8; W.ruin = new TyneRuin(); W.vistaAt = [0, 34, 0];
  const home = { x: 95, y: 78, z: 930, yaw: 0 }; W.again = Object.assign(() => ({ x: W.again.x, z: W.again.z }), home); W.secret = new TyneSecret(W); W.cut = { a0: .3, a1: .1, d0: 260, d1: 240, h: 40 }; flockAt(W, 122, 560, 24); flockAt(W, -640, 60, 14);
  const show = W.show = new TyneShow(W, null); W.seek = () => { }; W.quiet = 0;
  show.roam = function (dt) { const m = W.m, r = Math.random, H = this.helis, go = (c, x, z, R, y, w) => { const a = this.t * w + x; this.fly(c, x + Math.cos(a) * R, y, z + Math.sin(a) * R, a + (w > 0 ? Math.PI : 0), dt); }; go(H.chase, 60, -300, 190, 92, .12); go(H.a, -640, 120, 170, 98, -.13); go(H.b, -1250, 390, 175, 135, .14); go(H.c, 90, 740, 160, 88, -.12); go(H.bend, -330, 250, 150, 105, .16);
    const yaw = yawOf(-60 - m.x, -40 - m.z); if (W.secret.on) return; this.sky = ['city', -60, 150, -40, Math.hypot(m.x + 60, m.z + 40) < 60 ? this.at?.[3] ?? 0 : yaw]; if ((this.next -= dt) < 0) { this.next = .5 + r() * 2.2; const [x, z] = [[57, -440], [0, 0], [-1250, 380], [112, 1000]][Math.floor(r() * 4)]; this.fire(x + (r() - .5) * 120, z + (r() - .5) * 120, 110 + r() * 60); } };
  TYNE_SPOT.fit(W); const step = W.step, say = W.say; W.say = t => { if (/rocket\. |Find the|There\. /.test(t || '') || W.secret.war && /lost you|Stay low|sees you|Losing/.test(t || '')) return; say.call(W, t); };
  W.step = function (dt, inp) {
    const m = this.m, was = this.off; if (!was) { const out = m.x < -1440 || m.x > 740 || Math.abs(m.z) > 1330; if (out) { const e = Math.atan2(Math.sin(yawOf(-250 - m.x, -m.z) - m.yaw), Math.cos(yawOf(-250 - m.x, -m.z) - m.yaw)); inp = { ...inp, x: Math.max(-1, Math.min(1, e * 2)) }; if (!this.turned) { this.turned = true; this.say('Turning back to the city.'); } } else this.turned = false; if (m.y > (this.secret.war ? 880 : 330)) m.pitch = Math.min(m.pitch, -.05); this.lull = (this.lull || 0) + dt; if (this.lull > 6 && this.boost < 3) { this.lull = 0; this.boost++; } }
    step.call(this, dt, inp); if (was && !this.off && !this.secret.war && this.spawn && this.fired > 1) TYNE_SPOT.place(this); if (!this.off) this.hurry = false; if (!this.off) { m.yaw += m.sx * .4 * dt; this.quiet = (this.quiet || 0) + dt; if (this.quiet > 1) { const a = this.again; if (!this.solid(m.x, m.y + 24, m.z)) { this.quiet = 0; Object.assign(a, { x: m.x, y: Math.max(m.y + 14, ground(m.x, m.z) + 40, Math.min(150, TYNE.roof(m.x, m.z) + 14)), z: m.z, yaw: m.yaw }); } } } // the next rocket starts where the last one was, higher up
    show.step(dt); this.ruin.step(dt, this); if (this.ruin.hits.length && !/caught|dust/.test(this.secret.phase)) TYNE_SPEC3.result = this.ruin.share > 0 ? `${this.ruin.status.replace(' destroyed', '')} of the city is down. It stays down until the bomb goes off.` : '';
    this.secret.step(dt);
  };
  TYNE_SPEC3.result = '';
};
{
  const draw = WorldRenderer.prototype.draw, level = WorldRenderer.prototype.setLevel, V = WorldView.prototype, scenery = V.scenery;
  WorldRenderer.prototype.setLevel = function (D) { if (this.calm_) this.p = this.calm_; level.call(this, D); if (D.roam && !this.wave) { try { this.wave = TYNE_BLAST.build(this); } catch (e) { console.warn(e); } } };
  WorldRenderer.prototype.draw = function (D, S) {
    const N = D.scene instanceof TyneNuke ? D.scene : null, Q = D.secret, w = Q?.warp || 0; if (Q?.war) Q.look(S); if (!N && !w || !this.wave) { if (this.calm_) { this.p = this.calm_; this.calm_ = null; } return draw.call(this, D, S); }
    if (!this.calm_) { this.calm_ = this.p; this.p = { ...this.p, ...this.wave }; } for (const k of ['obj', 'ground', 'solid', 'whole']) { const { p, u } = this.p[k]; this.gl.useProgram(p); this.gl.uniform4f(u.uNuke, ...TYNE_ZERO, !N || N.t < 0 ? -1 : N.t); this.gl.uniform4f(u.uWarp, w, D.clock, -60, 20); }
    if (N && N.t >= 0) { const k = N.n === 2 ? Math.exp(-N.t * 3.2) : .5 * Math.exp(-N.at * 5), g = Math.exp(-N.t * .35), P = S.pal = [...S.pal]; for (let i = 0; i < 3; i++) P[i] += ([1, .97, .9][i] - P[i]) * Math.min(1, k * 1.1) + [.16, .05, .01][i] * g; S.post = { ...S.post, pal: P, exp: S.post.exp * (1 + .8 * k) }; }
    draw.call(this, D, S);
  };
  V.scenery = function (D, eye, c) {
    if (!D.roam) return scenery.call(this, D, eye, c); const r = this.r, N = D.scene instanceof TyneNuke ? D.scene : null; if (N && N.t >= 0) { const put = r.put.bind(r); r.put = TYNE_BLAST.carry(put, N.t); try { scenery.call(this, D, eye, c); D.secret.draw(r, eye, c); } finally { delete r.put; } } else { scenery.call(this, D, eye, c); D.secret.draw(r, eye, c); if (!N && !D.secret.war) { if (!(D.intro > 0)) TYNE_SPOT.draw(D, r, eye, c); if (D.secret.phase !== 'open' && !D.secret.edit) return; const B = TYNE_PARK.bomb, d = Math.hypot(eye[0] - B[0], eye[1] - B[1], eye[2] - B[2]); if (d < 260) { TYNE_PARK.drawBomb(r, [B[0], B[1] + Math.sin(c * 1.5) * .2, B[2]], 2.4, c * .5, -.25, c); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283 + c; r.put(B[0] + Math.cos(a) * 5, B[1] + Math.sin(a * 3 + c * 2) * .6, B[2] + Math.sin(a) * 5, .9, .8, i % 6 < 3 ? 1 : 2); } } } }
  };
}
