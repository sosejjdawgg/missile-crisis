// Missile Crisis. © 2026 James Scott. All rights reserved. This code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build.
// The Tyne in the running order. Only this small file loads with the game; the city itself comes when the mission is picked.
let tyneReady = false, tyneComing = null;
const TYNE_SPEC = { id: 70, bonus: true, free: true, label: 'Bonus 1', tune: 6, name: 'THE TYNE', card: 'S', mission: 'tyne', cold: true, speed: 62, land: [0, 1, 2, -1], who: 'The finish', brief: 'A time trial down the Tyne and back. Past the Tyne Bridge, round, and through it from end to end. Round the barge, behind the Baltic, and home by another way. Every gate you miss costs three seconds.', 
  get ready() { return tyneReady; }, fetch() { return tyneComing ||= tyneFetch().catch(e => { tyneComing = null; throw e; }); },
  get after() { return TYNE_SPEC.result || 'Down the river and back again.'; } };
// Two more in the same city. Each opens when the races named in `needs` have been won.
const tyneMore = o => { const q = { ...o, bonus: true, card: 'S', cold: true, land: [0, 1, 2, -1], get ready() { return tyneReady; }, fetch: TYNE_SPEC.fetch, get after() { return q.result || q.done; } }; return q; };
const TYNE_SPEC2 = tyneMore({ id: 71, needs: [14], label: 'Bonus 2', name: 'THE STREETS', tune: 6, mission: 'tyne2', speed: 40, done: 'Through the streets and back to the river.', brief: 'A tight race through the streets of Newcastle. Along the quay, through Central Station, round the Monument and down Grey Street to the river. Every gate you miss costs three seconds.' });
const TYNE_SPEC3 = tyneMore({ id: 72, needs: [14, 15], label: 'Bonus 3', name: 'FREE ROAM', tune: 6, mission: 'tyne3', roam: true, speed: 50, done: 'You left the city standing.', brief: 'The whole city is yours to fly. There is no clock and the rockets never run out. Whatever you knock down stays down.' });
const TYNE_ALL = [TYNE_SPEC, TYNE_SPEC2, TYNE_SPEC3];
async function tyneFetch() {
  const here = document.querySelector('script[src*="tyne.js"]'), at = here ? here.src.replace(/tyne\.js.*$/, '') : '', tag = here ? (here.src.match(/\?[^#]*/) || [''])[0] : ''; // the same version tag as this file, so old and new never mix
  await Promise.all(['data', 'bridges', 'hit', 'draw', 'marks', 'street', 'city', 'streets', 'park', 'show', 'level', 'nuke', 'wreck', 'marker', 'secret'].filter(f => !tyneFetch.got?.has(f)).map(f => new Promise((yes, no) => { const s = document.createElement('script'); s.async = false; s.src = at + 'tyne-' + f + '.js' + tag; s.onload = () => { (tyneFetch.got ||= new Set()).add(f); yes(); }; s.onerror = () => { s.remove(); no(new Error('tyne-' + f)); }; document.head.append(s); })));
  await TYNE.open(); tyneReady = true;
}
// The land grid has to reach St James' Park, so it is made wider than the map editor needs. The same corner is written into the shaders.
function tyneLand() { const S = SCULPT, was = `vec2(${S.x0}.,${S.z0}.)`; S.x0 = -1512; S.w = 211; const now = `vec2(${S.x0}.,${S.z0}.)`, prog = Renderer.prototype.prog; Renderer.prototype.prog = function (v, f) { const gl = this.gl, set = gl.shaderSource; gl.shaderSource = (s, t) => set.call(gl, s, t.replace(was, now)); try { return prog.call(this, v, f); } finally { delete gl.shaderSource; } }; }
