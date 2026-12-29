// Runs before the game. Test flights must not touch the player's own progress, and the editor needs to silence the sound.
{
  const set = Storage.prototype.setItem, get = Storage.prototype.getItem; Storage.prototype.setItem = function (k, v) { if (k !== 'cave-navigator') set.call(this, k, v); };
  Storage.prototype.getItem = function (k) { const v = get.call(this, k); if (k !== 'cave-navigator') return v; let s = {}; try { s = JSON.parse(v || '{}'); } catch { } return JSON.stringify({ v: 5, best: {}, mute: !!s.mute, quiet: !!s.quiet, open: 99 }); };
  const A = window.AudioContext || window.webkitAudioContext, all = window.__sounds = []; if (A) window.AudioContext = class extends A { constructor(o) { super(o); all.push(this); } };
}
