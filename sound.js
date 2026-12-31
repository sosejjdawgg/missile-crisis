// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// The game's own soundtrack, off until asked for. What it plays depends on where you are on the page and what you do there.
{
  const button = document.getElementById('sound'), PLACES = [['.hero', 'title'], ['.stage', 'brief'], ['.city', 'calm'], ['.manual', 'truce'], ['.errands', 'truce'], ['.cat', 'seen'], ['footer', 'won']].map(([q, s]) => [document.querySelector(q), s]);
  let A = null, tune = null, on = false, level = 1, until = 0, mood = ''; const now = () => performance.now() / 1000;
  const run = () => {
    if (!on || !tune || A.state !== 'running') return; const mid = innerHeight / 2, at = PLACES.find(([e]) => { const b = e.getBoundingClientRect(); return b.top <= mid && b.bottom > mid; }), away = now() > until, state = away ? at?.[1] || tune.want.state : mood;
    Object.assign(tune.want, { state, heat: { launched: .8, fire: .6, chase: .7, seen: .3 }[state] || .15 }); tune.level(at?.[1] === 'brief' ? level : at?.[1] === 'seen' ? 11 : 1); tune.run(A.currentTime + .22);
  };
  const feel = (state, seconds) => { mood = state; until = now() + seconds; };
  setInterval(run, 60);
  const show = () => { button.setAttribute('aria-pressed', on); button.textContent = on ? 'Music on' : 'Music off'; };
  button.onclick = async () => {
    try { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); tune = new Music(A, A.destination); } on = !on; show(); on ? await A.resume() : await A.suspend(); } catch (e) { console.warn(e); on = false; show(); }
  };
  document.addEventListener('visibilitychange', () => { if (A && on) document.hidden ? A.suspend() : A.resume(); });
  // The page tells the music what just happened.
  addEventListener('crisis', e => { const { what, n } = e.detail; if (what === 'mission') level = n; if (what === 'launch') feel('launched', 1.2); if (what === 'blast') feel('fire', 7); if (what === 'run') feel('chase', 5); if (!on || !tune) return; const cue = { mission: 'gain', launch: 'launch', blast: 'blast', run: 'seen' }[what]; if (cue) tune.hit(cue); });
  window.crisisSound = { get tune() { return tune; } };
}
