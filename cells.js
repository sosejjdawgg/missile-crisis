// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// The wall of pilots from the trailer. One cell, with its pilot, is a cloud of lit points; the wall is that cell drawn again and again.
// Scrolling moves the camera from one visor out to the whole wall.
{
  const box = document.getElementById('pilots'), canvas = document.getElementById('cells'), gl = calm ? null : canvas.getContext('webgl', { antialias: false });
  const FULL = [41222, 39939, 50735, 20733, 4490, 388], SPACE = [.0023, .0050, .0090, .021, .0022, .008]; // how many points of each kind a whole cell has, and how far apart they sit: head, body, machine, cell, visor, lamp
  const VERT = `attribute vec3 p; attribute vec2 q; uniform mat4 uV; uniform vec4 uAt,uLife; uniform float uPx,uT,uS[6]; varying vec3 c; varying float e;
    float h(float n){ return fract(sin(n)*43758.5); }
    void main(){ float cls=mod(q.y,8.),rim=floor(q.y/8.)/31.,t=q.x/255.; vec3 w=p/8000.;
      float m=smoothstep(1.27,1.36,w.y)*(1.-smoothstep(1.6,1.95,w.y))*smoothstep(-.16,-.10,w.z)*(1.-smoothstep(.13,.17,abs(w.x))); // the head turns, and the cables give a little
      float a=m*uLife.y,b=m*uLife.x; vec3 o=vec3(0.,1.29,-.04),v=w-o; v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz; v.xz=mat2(cos(b),-sin(b),sin(b),cos(b))*v.xz; vec3 W=v+o;
      float C=cos(uAt.w),S=sin(uAt.w); vec3 g=vec3(C*W.x-S*W.z,W.y,S*W.x+C*W.z)+uAt.xyz; gl_Position=uV*vec4(g,1.); float far=gl_Position.w,off=smoothstep(2.6,9.,far),part=step(1.5,cls); // far away each dot stands for many, so the machine calms down and the bodies stand out
      t*=mix(1.,cls>2.5?.55:cls>1.5?.5:1.,max(off,step(2.5,cls)*.8)); rim*=cls>2.5?.22:mix(1.,cls>1.5?.18:.55,off);
      vec3 lo=vec3(.05,.07,.17),mid=vec3(.31,.48,.88),hi=vec3(.94,.97,1.); c=(t<.5?mix(lo,mid,t*2.):mix(mid,hi,t*2.-1.))*(.20+.95*t); c=mix(c,vec3(1.,.17,.12),rim*.85); c*=.84+.32*h(w.x*71.+w.y*133.+w.z*57.); 
      if(cls>4.5) c=vec3(1.,.2,.13)*mix(.35,.8+.2*sin(uT*3.+uLife.z*9.),uLife.w);
      else if(cls>3.5){ // the flight, seen in the visor: light streaming out from a point ahead
        vec2 d=vec2(atan(w.x,max(w.z,.01))*1.5,(w.y-1.462)*16.)-vec2(.12*sin(uT*.7+uLife.z*6.),.05); float r=length(d)+.02,k=floor(atan(d.y,d.x)*7.),f=fract(log(r)*.8-uT*(.55+.3*h(k+uLife.z))+h(k*3.1+uLife.z*7.));
        float s=smoothstep(.62,.98,f)*smoothstep(.03,.3,r)+.9*exp(-r*r*26.); c=mix(mix(vec3(.34,.06,.02),vec3(1.,.45,.1),smoothstep(0.,.55,s)),vec3(1.,.93,.75),smoothstep(.5,1.,s))*mix(1.25,.07,uLife.w); }
      c=mix(c,vec3(.03,.045,.13),(1.-exp(-far*.021))*(cls>3.5?.25:1.));
      e=cls>1.5&&cls<3.5?.86:.66;
      float s=uS[0]; if(cls>4.5)s=uS[5]; else if(cls>3.5)s=uS[4]*(1.+off*1.1); else if(cls>2.5)s=uS[3]; else if(cls>1.5)s=uS[2]; else if(cls>.5)s=uS[1];
      gl_PointSize=max(1.,s*uPx/far*(.86+.28*h(w.x*91.+w.y*37.))); }`;
  const FRAG = `precision mediump float; varying vec3 c; varying float e; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(c*mix(1.04,e,smoothstep(.5,1.,r)),1.); }`;
  const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // where the camera is as the page scrolls: at the visor, by the chair, out of the cell, in front of the wall
  const PATH = [[0, [.17, 1.40, .66], [.01, 1.43, .03], 25, .2], [.16, [.20, 1.40, .80], [.01, 1.41, .03], 30, .24], [.42, [.42, 1.28, 2.1], [0, 1.22, 0], 48, 1.1], [.62, [.5, 1.5, 5.2], [0, 1.3, 0], 52, 3.4], [1, [0, 1.9, 14.5], [0, 1.32, 0], 52, 9]];
  let gone = !gl, u, n = 0, prefix, W = 1, H = 1, d = 1, at = -1, px = 0, py = 0, tx = 0, ty = 0;
  const cells = []; for (let r = -5; r <= 5; r++) for (let k = -13; k <= 13; k++) { const a = k * .1105; cells.push({ x: Math.sin(a) * 12, y: r * 2.48, z: 12 - Math.cos(a) * 12, a: -a, id: (r + 5) * 27 + k + 13, mid: !r && !k }); }
  function make(data) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s_ = gl.createShader(t); gl.shaderSource(s_, s); gl.compileShader(s_); if (!gl.getShaderParameter(s_, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s_)); gl.attachShader(p, s_); }
    gl.linkProgram(p); gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.clearColor(.02, .022, .045, 1); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'), b = gl.getAttribLocation(p, 'q'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.SHORT, false, 8, 0); gl.enableVertexAttribArray(b); gl.vertexAttribPointer(b, 2, gl.UNSIGNED_BYTE, false, 8, 6);
    u = {}; for (const k of ['uV', 'uAt', 'uLife', 'uPx', 'uT', 'uS']) u[k] = gl.getUniformLocation(p, k);
    n = data.byteLength >> 3; const bytes = new Uint8Array(data), sum = [0, 0, 0, 0, 0, 0]; prefix = []; for (let i = 0; i < n; i++) { if (i % 256 === 0) prefix.push(sum.slice()); sum[bytes[i * 8 + 7] & 7]++; } prefix.push(sum);
  }
  // the words belong to the picture: one line for the visor, one for the chair, one for the wall
  const pin = canvas.parentNode, SAYS = [[-1, .17], [.27, .56], [.76, 2]], says = [...box.querySelectorAll('.say')];
  const speak = k => says.forEach((e, i) => { const [a, b] = SAYS[i], o = Math.min(smooth(a - .05, a, k), 1 - smooth(b, b + .05, k)); e.style.opacity = o.toFixed(2); e.style.visibility = o < .02 ? 'hidden' : ''; });
  const progress = () => { const b = box.getBoundingClientRect(); return Math.max(0, Math.min(1, -b.top / Math.max(1, b.height - pin.offsetHeight))); };
  function draw(dt, t) {
    const goal = progress(); if (!gone) speak(goal); if (!n) return; at = at < 0 ? goal : at + (goal - at) * Math.min(1, dt * 7); px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
    let i = 1; while (i < PATH.length - 1 && at > PATH[i][0]) i++; const A = PATH[i - 1], B = PATH[i], k = smooth(A[0], B[0], at), wide = W / H, eye = mix3(A[1], B[1], k), aim = mix3(A[2], B[2], k), fov = mix(A[3], B[3], k), room = mix(A[4], B[4], k); eye[0] += px * .09 * eye[2]; eye[1] -= py * .05 * eye[2];
    const dist = Math.hypot(eye[0] - aim[0], eye[1] - aim[1], eye[2] - aim[2]), tan = Math.max(Math.tan(fov * Math.PI / 360), Math.min(1, room / 2 / dist / wide)), f = norm(aim.map((v, j) => v - eye[j])), r = norm(cross(f, [0, 1, 0])), q = cross(r, f), near = .08, far = 60;
    // wide screens keep the pilot clear of the words
    const push = wide > 1.1 ? .34 * (1 - smooth(.45, .8, at)) : 0, lift = wide < .9 ? .3 * (1 - smooth(.12, .4, at)) : 0, sx = 1 / (tan * wide), sy = 1 / tan, zz = (far + near) / (near - far), zw = 2 * far * near / (near - far), e = [-dot(r, eye), -dot(q, eye), dot(f, eye)];
    const V = new Float32Array([0, 1, 2].flatMap(j => [sx * r[j] + push * f[j], sy * q[j] + lift * f[j], -zz * f[j], f[j]]).concat([sx * e[0] - push * e[2], sy * e[1] - lift * e[2], zz * e[2] + zw, -e[2]]));
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform1f(u.uPx, canvas.height / 2 / tan); gl.uniform1f(u.uT, t);
    const seen = []; for (const c of cells) { const v = [c.x - eye[0], c.y + 1.15 - eye[1], c.z - eye[2]], z = dot(v, f); if (z < -.6) continue; const zc = Math.max(.3, z), x = Math.abs(dot(v, r) * sx + push * zc) , y = Math.abs(dot(v, q)) * sy; if (x > zc + 1.0 * sx || y > zc + 1.5 * sy) continue; seen.push([Math.hypot(...v), c]); }
    seen.sort((a, b) => a[0] - b[0]); let total = 0;
    for (const [z, c] of seen) {
      const m = c.mid ? Math.min(n, n * (2.3 / Math.max(.1, z)) ** 1.5) : Math.min(n * .4, n * (small ? 1.7 : 1.5) * (1 / z) ** 1.5), j = Math.max(3, Math.min(prefix.length - 1, Math.round(m / 256))), some = prefix[j], count = Math.min(n, j * 256); total += count;
      const s = hash(c.id), turn = (t / (21 + 16 * s) + hash(c.id + 50)) % 1, out = c.mid ? 0 : smooth(.80, .815, turn) * (1 - smooth(.985, 1, turn)); // now and then one burns out, and another takes the seat
      gl.uniform4f(u.uAt, c.x, c.y, c.z, c.a); gl.uniform4f(u.uLife, (.10 * Math.sin(t * .9 + s * 40) + (c.mid ? px * .25 : 0)) * (1 - out), .035 * Math.sin(t * 1.7 + s * 20) * (1 - out) + .62 * out, s, out);
      gl.uniform1fv(u.uS, SPACE.map((v, q) => v * Math.sqrt(FULL[q] / Math.max(1, some[q])) * (q === 3 ? 1.35 : 1.55))); gl.drawArrays(gl.POINTS, 0, count);
    }
    window.crisisCells = { at, total, cells: seen.length };
  }
  const still = () => { box.classList.add('still'); for (const e of says) e.style.opacity = e.style.visibility = ''; };
  const size = () => { [W, H, d] = fit(canvas, small ? 1.6 : 1.5); };
  if (!gl) still();
  else {
    size(); addEventListener('resize', size); box.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
    const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); fetch(small ? 'img/cell-s.bin' : 'img/cell-l.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { make(b); canvas.classList.add('lit'); }).catch(e => { console.warn(e); gone = true; still(); }); }, { rootMargin: '120% 0px' }); near.observe(box);
    canvas.addEventListener('webglcontextlost', e => { n = 0; gone = true; still(); });
    whileSeen(box, draw);
  }
}
