// Runs before the game. Test flights must not touch the player's own progress, and the editor needs to silence the sound.
{
  const P = Storage.prototype, set = P.setItem, get = P.getItem, drop = P.removeItem, mine = k => k === 'mc-editor'; // the editor writes its own drafts and nothing else: no times, no ruins, no ghosts
  P.setItem = function (k, v) { if (mine(k)) set.call(this, k, v); }; P.removeItem = function (k) { if (mine(k)) drop.call(this, k); };
  P.getItem = function (k) { if (/^missile-crisis-tyne|^missile-crisis-streets/.test(k)) return null; const v = get.call(this, k); if (k !== 'cave-navigator') return v; let s = {}; try { s = JSON.parse(v || '{}'); } catch { } return JSON.stringify({ v: 99, best: {}, mute: !!s.mute, quiet: !!s.quiet, open: 99, bonus: true }); }; // version 99: nothing in it is old, so the game rewrites nothing
  const A = window.AudioContext || window.webkitAudioContext, all = window.__sounds = []; if (A) window.AudioContext = class extends A { constructor(o) { super(o); all.push(this); } };
}
