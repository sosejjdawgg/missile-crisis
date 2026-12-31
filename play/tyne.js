// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// The Tyne in the running order. Only this small file loads with the game; the city itself comes when the mission is picked.
let tyneReady = false, tyneComing = null;
const TYNE_SPEC = { id: 70, bonus: true, free: true, tune: 6, name: 'THE TYNE', card: 'S', mission: 'tyne', cold: true, speed: 62, land: [0, 1, 2, -1], who: 'The finish', brief: 'A race down the Tyne through all seven bridges, round the barge at the bend, and back by another way. Every gate you miss costs three seconds.', 
  get ready() { return tyneReady; }, fetch() { return tyneComing ||= tyneFetch().catch(e => { tyneComing = null; throw e; }); },
  get after() { return TYNE_SPEC.result || 'Down the river and back again.'; } };
async function tyneFetch() {
  const here = document.querySelector('script[src*="tyne.js"]'), at = here ? here.src.replace(/tyne\.js.*$/, '') : '', tag = here ? (here.src.match(/\?[^#]*/) || [''])[0] : ''; // the same version tag as this file, so old and new never mix
  await Promise.all(['data', 'bridges', 'hit', 'draw', 'marks', 'street', 'city', 'show', 'level'].filter(f => !tyneFetch.got?.has(f)).map(f => new Promise((yes, no) => { const s = document.createElement('script'); s.async = false; s.src = at + 'tyne-' + f + '.js' + tag; s.onload = () => { (tyneFetch.got ||= new Set()).add(f); yes(); }; s.onerror = () => { s.remove(); no(new Error('tyne-' + f)); }; document.head.append(s); })));
  await TYNE.open(); tyneReady = true;
}
// The land grid has to reach St James' Park, so it is made wider than the map editor needs. The same corner is written into the shaders.
function tyneLand() { const S = SCULPT, was = `vec2(${S.x0}.,${S.z0}.)`; S.x0 = -1512; S.w = 211; const now = `vec2(${S.x0}.,${S.z0}.)`, prog = Renderer.prototype.prog; Renderer.prototype.prog = function (v, f) { const gl = this.gl, set = gl.shaderSource; gl.shaderSource = (s, t) => set.call(gl, s, t.replace(was, now)); try { return prog.call(this, v, f); } finally { delete gl.shaderSource; } }; }
