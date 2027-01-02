// Missile Crisis. © 2026 James Scott. All rights reserved.
// Runs after the maps, before the game: the editor's unsaved drafts take the place of the saved maps.
const DRAFTS = (() => { try { return JSON.parse(localStorage.getItem('mc-editor') || '{}'); } catch { return {}; } })(); DRAFTS.maps ||= {};
for (const q of DRAFTS.maps.airbase?.add || []) if (q.seed === 630 && q.x === 24.87 && q.z === 67.19) { q.x = 43.2; q.z = 35; } // this spire was moved off the runway after the draft was saved
{ const s = DRAFTS.maps.tyne3?.set; if (s?.['aims/0']) { const { name, ...at } = s['aims/0']; s.bomb ||= at; delete s['aims/0']; } } // the bomb used to be kept as the first goal
MAPKIT.source = name => DRAFTS.maps[name] || MAPS[name];
document.body.classList.add('editing');
// The main menu fills the picture with a controller. While editing, the map has to show instead.
if (typeof Pilot !== 'undefined') { const P = Pilot.prototype, ready = P.ready; P.ready = function (k) { return !document.body.classList.contains('editing') && ready.call(this, k); }; let w = false; Object.defineProperty(P, 'waiting', { get: () => w && !document.body.classList.contains('editing'), set: v => { w = v; } }); }
