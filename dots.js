// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// A small helper shared by the page: draws many round dots with WebGL, and runs a picture only while it is on screen.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = innerWidth < 820;
const tell = (what, n) => dispatchEvent(new CustomEvent('crisis', { detail: { what, n } })); // for the soundtrack
const DOT_FRAG = `precision mediump float; varying vec4 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.68,r)*c.a; gl_FragColor=vec4(c.rgb*a,a); }`;
// Ember, amber, cream: the colour of a dot follows how much light falls on it.
const DOT_WARM = `vec3 warm(float l){ vec3 c=mix(vec3(.043,.035,.031),vec3(.302,.051,.02),smoothstep(0.,.18,l)); c=mix(c,vec3(1.,.47,.122),smoothstep(.14,.55,l)); return mix(c,vec3(1.,.91,.702),smoothstep(.55,1.,l)); }`;

function dotPainter(canvas, vert, attrs, uniforms) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) return null;
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, DOT_FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(h)); return null; } gl.attachShader(p, h); }
  gl.linkProgram(p); gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const buf = {}; for (const [name, size] of Object.entries(attrs)) { const b = gl.createBuffer(), loc = gl.getAttribLocation(p, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); buf[name] = b; }
  const u = {}; for (const n of uniforms) u[n] = gl.getUniformLocation(p, n);
  return {
    gl, u, fill(name, data, use) { gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); },
    draw(n) { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, n); },
  };
}
function fit(canvas, most = 2) { const d = Math.min(most, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); return [w, h, d]; }
// step(dt, t) runs every frame while el is visible. Returning false puts it to sleep until wake() is called.
function whileSeen(el, step, first) {
  let on = false, busy = false, prev = 0, t = 0, seen = false;
  const loop = now => { if (!on) { busy = false; return; } const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; t += dt; if (step(dt, t) === false) { busy = false; return; } requestAnimationFrame(loop); };
  const wake = () => { if (on && !busy) { busy = true; prev = performance.now(); requestAnimationFrame(loop); } };
  const watch = new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on && !seen) { seen = true; first?.(); } wake(); }, { threshold: .01 }); watch.observe(el); return wake;
}
// Leaving for the game: give the graphics memory back, as the browser may keep this page alive behind it. Coming back to a kept page starts it afresh.
addEventListener('pagehide', () => { for (const c of document.querySelectorAll('canvas')) if (c.width > 1) (c.getContext('webgl2') || c.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext(); });
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
