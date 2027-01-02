// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The soundtrack: a dark analog synth sequencer that plays itself, one sixteenth note at a time, from what is happening in the game.
// Nothing is recorded. Every note is computed once, in plain arithmetic, and then kept: playing it again costs a phone almost nothing.
// (Live oscillators cost ten times as much, and starved the sound of a real phone until it broke up.)
// The game sets `want` (state, heat, low, focus, beep) as often as it likes; the music moves on the beat.
const TUNE = {
  // u: how urgent. half: half speed. brass: held chords. seq: a low sequencer. lead: the theme. The rest are named after what they are.
  title:    { u: 0, brass: .9, lead: .5, bass: .25 },
  brief:    { u: 0, brass: .7, bass: .55, blip: .8, tick: .5 },
  deploy:   { u: 2, brass: .6, bass: .7, seq: .4, kick: .8, tick: .4, build: 1 },
  calm:     { u: 0, brass: .55, bass: .7, blip: .6, kick: .6, hat: .15 },
  truce:    { u: 0, brass: .8, bass: .4, blip: .7, tick: .3 },
  seen:     { u: 1, brass: .55, bass: .9, seq: .5, lead: .5, kick: .85, snare: .7, hat: .35 },
  fire:     { u: 2, brass: .5, bass: 1, seq: .8, lead: .8, kick: 1, four: 1, snare: .9, hat: .5, tom: .5 },
  chase:    { u: 1, brass: .45, bass: 1, seq: .7, lead: .8, kick: .9, four: 1, snare: .6, hat: .35, tom: 1 },
  launched: { u: 3, brass: .6, bass: 1, seq: 1, lead: .9, arp: .7, stab: .8, kick: 1, four: 1, snare: 1, hat: .6, tom: .6, siren: 1 },
  near:     { u: 4, brass: .3, bass: 1, seq: 1, lead: .4, arp: 1, stab: 1, kick: 1, four: 1, snare: 1, hat: .75, tom: .8, siren: .5, alarm: 1 },
  final:    { u: 4, brass: .8, bass: .9, seq: 1, arp: .5, tick: .8, heart: 1, rise: 1 },
  rush:     { u: 2, brass: .35, bass: 1, seq: .9, lead: .8, arp: .6, kick: 1, four: 1, snare: .9, hat: .7, tom: .6, tick: 1.3 }, // against the clock: the theme over a ticking watch
  dash:     { u: 4, brass: .35, bass: 1, seq: 1, lead: .7, arp: 1, stab: .8, kick: 1, four: 1, snare: 1, hat: .8, tom: .8, tick: 1.3, siren: .3, rise: 1, alarm: 1 }, // the last of it
  war:      { u: 3, brass: 1, bass: 1, seq: .8, lead: .9, stab: .8, kick: 1, four: 1, snare: 1, hat: .5, tom: 1, siren: .5 }, // the battle
  doom:     { u: 4, brass: 1, bass: 1, seq: 1, lead: .8, arp: .7, stab: 1, kick: 1, four: 1, snare: 1, hat: .7, tom: 1, tick: 1.6, siren: .5, heart: 1, rise: 1, alarm: 1 }, // the last minute
  impact:   { u: 9, brass: .5 },
  hit:      { u: 9, brass: 1, bass: .8, seq: .4, lead: 1, kick: .8, snare: .7, hat: .2 },
  funk:     { u: 5, bass: 1, kick: 1, snare: 1, hat: 1, stab: 1, funk: 1 }, // the bonus stages of the endless run
  missed:   { u: 9, brass: .8, bass: .6, blip: .5, kick: .7, snare: .6, tick: .5, half: 1, fall: 1 },
  won:      { u: 9, brass: 1, bass: .6, lead: 1, blip: .5, kick: .5, snare: .4, half: 1 },
  lost:     { u: 9, brass: 1, lead: .6, bass: .5, half: 1, fall: 1 },
};
for (const k in TUNE) TUNE[k] = { brass: 0, bass: 0, seq: 0, lead: 0, arp: 0, stab: 0, kick: 0, snare: 0, hat: 0, tom: 0, blip: 0, tick: 0, ...TUNE[k] };
// The theme, the same in every level: [semitones above the key, beats]. Eight bars of long, low, minor notes.
const THEME = [[0, 6], [3, 2], [2, 4], [-2, 4], [-4, 6], [0, 2], [1, 4], [-5, 4]];
const SUNG = (() => { const m = {}; let s = 0; for (const [q, b] of THEME) { m[s] = [q, b]; s += b * 4; } return m; })();
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// One note, dry and at full level: one or two detuned waves, a moving low-pass filter and an envelope.
function mold(rate, f, len, o) {
  const N = Math.ceil((len + .01) * rate), out = new Float32Array(N), waves = o.spread ? [-o.spread, o.spread] : [0], kind = o.type || 'sine', glide = o.to ? Math.pow(o.to / f, 1 / ((o.slide || len) * rate)) : 1, stop = o.to ? Math.round((o.slide || len) * rate) : 0;
  const bl = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0; // rounds the corner of a jump, so high notes stay clean
  for (const c of waves) { let p = 0, d = f * Math.pow(2, c / 1200) / rate; for (let i = 0; i < N; i++) { let v;
    if (kind === 'sawtooth') { const q = p + .5 >= 1 ? p - .5 : p + .5; v = 2 * q - 1 - bl(q, d); } else if (kind === 'square' || kind === 'pulse') { const w = kind === 'pulse' ? .3 : .5, q = p >= w ? p - w : p + 1 - w; v = (p < w ? 1 : -1) + bl(p, d) - bl(q, d); if (kind === 'pulse') v = (v + .4) * .5; } else if (kind === 'triangle') { const q = p < .25 ? p : p < .75 ? .5 - p : p - 1; v = 4 * q; } else v = Math.sin(6.283185307 * p);
    out[i] += v; p += d; if (p >= 1) p -= 1; if (i < stop) d *= glide; } }
  if (o.cut) { const to = Math.max(40, o.cut2 || o.cut), Q = Math.pow(10, (o.q || 1) / 20); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, a1 = 0, a2 = 0; for (let i = 0; i < N; i++) { if (!(i & 31)) { const w = 6.283185307 * Math.min(rate * .45, o.cut * Math.pow(to / o.cut, Math.min(1, i / rate / len))) / rate, cs = Math.cos(w), al = Math.sin(w) / (2 * Q), n = 1 / (1 + al); b1 = (1 - cs) * n; b0 = b1 / 2; a1 = -2 * cs * n; a2 = (1 - al) * n; } const x = out[i], y = b0 * (x + x2) + b1 * x1 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; } }
  const at = o.attack || .003, from = o.hold ? Math.max(at, len - o.hold) : at, k = Math.pow(.0004 / Math.max(.002, o.v), 1 / Math.max(1, (len - from) * rate)); let e = 1;
  for (let i = 0; i < N; i++) { const t = i / rate; out[i] *= t < at ? t / at : t < from ? 1 : e *= k; } for (let i = 0, n = Math.min(N, 96); i < n; i++) out[N - 1 - i] *= i / n; return out;
}

// Notes are worked out on another thread, so that a new piece of music never holds up a frame. Without one they are made here, as they are needed.
const POTTER = (() => { let id = 0, w = null; const wait = new Map(); try { w = new Worker(URL.createObjectURL(new Blob([mold.toString() + ';onmessage=e=>{const [i,r,f,l,o]=e.data,d=mold(r,f,l,o);postMessage([i,d],[d.buffer])}'], { type: 'text/javascript' }))); const quit = () => { w = null; for (const q of wait.values()) q(null); wait.clear(); }; w.onerror = quit; w.onmessageerror = quit; w.onmessage = e => { const q = wait.get(e.data[0]); wait.delete(e.data[0]); q?.(e.data[1]); }; } catch { w = null; }
  return { get on() { return !!w; }, get busy() { return wait.size; }, ask(rate, f, len, o, then) { wait.set(++id, then); w.postMessage([id, rate, f, len, o]); } }; })();

class Music {
  constructor(ctx, out) {
    this.x = ctx; const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.want = { state: 'title', heat: 0, low: 0, focus: 0, beep: 0, hush: 0 }; this.state = 'title'; this.s = 0; this.next = 0; this.pace = 1; this.since = 0; this.heat = 0; this.rush = 0; this.log = []; this.tune(1);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; { const thin = ctx.createBiquadFilter(); thin.type = 'highshelf'; thin.frequency.value = 500; thin.gain.value = 3; comp.connect(thin); const soft = ctx.createWaveShaper(), sc = new Float32Array(513); for (let i = 0; i < 513; i++) sc[i] = Math.tanh((i / 256 - 1) * 1.5) * .82; soft.curve = sc; thin.connect(G(.62, soft)); soft.connect(out); } // so that it still speaks through a phone
    this.vol = G(.62, comp); this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 16000; this.lp.Q.value = .8; this.lp.connect(this.vol);
    this.gate = G(1, this.lp); this.drum = G(.7, this.gate); this.duck = G(1, this.gate); // everything on `duck` makes room for the kick
    this.high = G(1, this.vol); // alarms, falls and heartbeats are never muffled
    const shape = ctx.createWaveShaper(), k = new Float32Array(257); for (let i = 0; i < 257; i++) k[i] = Math.tanh((i / 128 - 1) * 2.6) * .8; shape.curve = k; const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 900; mid.Q.value = .7; mid.gain.value = 9; shape.connect(mid); mid.connect(G(.85, this.duck)); this.dirt = G(1, shape);
    const step = ctx.createWaveShaper(), cs = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const v = Math.tanh((i / 512 - 1) * 1.6); cs[i] = v * .55 + .45 * Math.round(v * 14) / 14; } step.curve = cs; const cl = ctx.createBiquadFilter(); cl.type = 'lowpass'; cl.frequency.value = 6500; step.connect(cl); cl.connect(G(.62, this.duck)); this.chip = G(2.6, step); // a handful of steps, like an old sound chip
    this.quarter = 'pulse'; this.owed = new Map(); this.kept = new Map(); this.held = 0;
    { const mixr = G(1.25, this.duck), lfo = ctx.createOscillator(), dep = ctx.createGain(); lfo.frequency.value = .11; dep.gain.value = 520; lfo.connect(dep); let a = this.phase = G(1, mixr); for (const f of [420, 700, 1050, 1500]) { const q = ctx.createBiquadFilter(); q.type = 'allpass'; q.frequency.value = f; q.Q.value = .6; dep.connect(q.frequency); a.connect(q); a = q; } a.connect(mixr); lfo.start(); } // a slow phaser, for everything held
    const d = this.delay = ctx.createDelay(1.5), fb = G(.4, d), dl = ctx.createBiquadFilter(); dl.type = 'bandpass'; dl.frequency.value = 1700; dl.Q.value = .5; d.connect(dl); dl.connect(fb); G(.5, this.duck); dl.connect(G(.55, this.duck)); this.echo = G(1, d);
    const rate = ctx.sampleRate; { const into = this.room = G(1, G(0, this.duck)), out = G(.34, this.duck), mix = [1, 2, 3, 0]; const tanks = [.0437, .0591, .0733, .0971].map(T => { const q = ctx.createDelay(.2), f = ctx.createBiquadFilter(); q.delayTime.value = T; f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = -3; into.connect(q); q.connect(f); f.connect(out); return [q, f]; }); tanks.forEach(([, f], i) => { f.connect(G(.52, tanks[mix[i]][0])); f.connect(G(i % 2 ? -.3 : .3, tanks[i][0])); }); } // a room made of four echoes feeding each other: a tenth of the work of a recorded one
    const make = (len, f) => { const b = ctx.createBuffer(1, Math.ceil(rate * len), rate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = f(i / rate, i); const hold = Math.max(1, Math.round(rate / 13000)), bits = 22; for (let i = 0; i < a.length; i++) a[i] = i % hold ? a[i - 1] : a[i] * .35 + .65 * Math.round(a[i] * bits) / bits; const n = Math.min(200, a.length); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; return b; }, N = () => Math.random() * 2 - 1; let ph = 0, h1 = 0, h2 = 0;
    const hp = v => { h1 += (v - h1) * .55; h2 += (v - h1 - h2) * .3; return v - h1 - h2 * .5; };
    this.kit = {
      kick: make(.42, t => { ph += 6.2832 * (47 + 190 * Math.exp(-t * 42) + 60 * Math.exp(-t * 11)) / rate; return Math.tanh(Math.sin(ph) * 2.1) * Math.exp(-t * 8.5) * .95 + (t < .004 ? N() * .5 : 0); }),
      hat: make(.07, t => hp(N()) * Math.exp(-t * 85) * .8), open: make(.3, t => hp(N()) * Math.exp(-t * 14) * .7),
      clap: make(.32, t => { const p = t < .03 ? Math.exp(-(t % .01) * 260) : Math.exp(-(t - .03) * 19); h1 += (N() - h1) * .42; h2 += (h1 - h2) * .09; return (h1 - h2) * p * 1.6; }),
      snare: make(.27, t => { h1 += (N() - h1) * .5; return (h1 * 1.1 * (t < .02 ? 1 : .55) + Math.sin(t * 6.28 * 172) * .8 * Math.exp(-t * 20)) * (t < .2 ? 1 - t * 1.2 : Math.max(0, 1 - (t - .2) * 30) * .76); }), // a big room, cut off short
      tom: make(.42, t => { ph += 6.2832 * (74 + 80 * Math.exp(-t * 14)) / rate; h1 += (N() - h1) * .2; return (Math.sin(ph) * .95 + h1 * .5) * Math.exp(-t * 4) * (t < .3 ? 1 : Math.max(0, 1 - (t - .3) * 20)); }),
      crash: make(2.2, t => hp(N()) * Math.exp(-t * 2.2) * .55), noise: make(2, () => N() * .6),
    };
    this.tune(1);
  }
  // Each level has its own key, speed, bass line and beeps.
  level(n) { this.ask = n; } // taken up on the next bar line, or with the next change of scene, never in the middle of a note
  tune(n) {
    this.ask = n; if (this.n === n) return; this.n = n; let a = n * 7919 + 13; const r = () => (a = a * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r();
    this.root = [33, 31, 35, 30, 33, 28, 32, 34, 29, 31, 30][(n - 1) % 11]; this.bpm = [100, 102, 108, 110, 106, 100, 112, 114, 108, 112, 120][n > 11 ? 10 : n - 1];
    this.call = Array.from({ length: 4 }, () => [0, 7, 3, -5][Math.floor(r() * 4)]); this.walk = [[0, 0, -4, -2], [0, 0, -4, -5], [0, 0, 1, 0], [0, 0, 3, -2]][Math.floor(r() * 4)];

  }

  // ---- voices, all at an exact time
  hitDrum(k, t, v, rate = 1, bus = this.drum, pan = 0) { if (v < .02 || this.dry) return; const x = this.x, s = x.createBufferSource(), g = x.createGain(); s.buffer = this.kit[k]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus); s.start(t); }
  note(t, f, len, o) { // o: type, v, to (glide), cut, cut2, q, bus, send, wet, attack, spread
    const x = this.x, near = v => v && Math.pow(2, Math.round(Math.log2(v) * 3) / 3), p = { ...o, cut: near(o.cut), cut2: near(o.cut2), q: o.q && Math.round(o.q * 2) / 2, v: near(o.v) }, key = [f.toFixed(2), len.toFixed(3), p.type, p.to?.toFixed(1), p.slide, p.cut?.toFixed(0), p.cut2?.toFixed(0), p.q, p.spread, p.attack?.toFixed(3), p.hold?.toFixed(3), p.v.toFixed(4)].join();
    let b = this.kept.get(key); if (b) { this.kept.delete(key); this.kept.set(key, b); } else { const rate = Math.round(x.sampleRate / (f > 900 && !p.cut ? 1 : p.cut && Math.max(p.cut, p.cut2 || 0) < 2300 && len > .5 ? 4 : 2)), keep = d => { const n = x.createBuffer(1, d.length, rate); n.copyToChannel(d, 0); const old = this.kept.get(key); if (old) this.held -= old.length; this.kept.set(key, n); this.held += d.length; for (const [k, q] of this.kept) { if (this.held < 7e6) break; this.kept.delete(k); this.held -= q.length; } this.made = (this.made || 0) + 1; return n; };
      if (POTTER.on && !this.sync) { const list = this.owed.get(key), play = this.dry ? null : n => this.sing(n, t, o); if (list) { if (play) list.push(play); return; } const L = play ? [play] : []; this.owed.set(key, L); const { bus, send, wet, ...bare } = p; POTTER.ask(rate, f, len, bare, d => { this.owed.delete(key); const n = keep(d || mold(rate, f, len, bare)); for (const q of L) q(n); }); return; }
      b = keep(mold(rate, f, len, p)); }
    if (!this.dry) this.sing(b, t, o);
  }
  sing(b, t, o) { // a note that arrives late joins in where it should be by now
    const x = this.x, late = x.currentTime - t; if (late >= b.duration) return; const s = x.createBufferSource(), g = x.createGain(); s.buffer = b; g.gain.value = o.v; s.connect(g); if (late > .1) s.start(x.currentTime, late); else s.start(Math.max(0, t));
    g.connect(o.bus || this.duck); if (o.send) { const e = x.createGain(); e.gain.value = o.send; g.connect(e).connect(this.echo); } if (o.wet) { const e = x.createGain(); e.gain.value = o.wet; g.connect(e).connect(this.room); }
  }
  sweep(t, len, from, to, v, up) { if (this.dry) return; const x = this.x, s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.kit.noise; s.loop = true; q.type = 'bandpass'; q.Q.value = 1.6; q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(up ? .001 : v, t); g.gain.exponentialRampToValueAtTime(up ? v : .001, t + len); s.connect(q).connect(g).connect(this.high); s.start(t); s.stop(t + len + .02); }

  // The bonus stages: a slapped bass that answers itself, a clipped keyboard on the off beats, a lazy snare and a run of brass every fourth bar.
  funk(t, i, bar, b) {
    const R = this.root, sw = t + (i % 2 ? b * .035 : 0), q = b / 4, turn = bar % 4 === 3, lift = [0, 0, 3, 5][Math.floor(bar / 2) % 4];
    if ([0, 3, 6, 10].includes(i) || (turn && i === 13)) { this.hitDrum('kick', sw, .62, 1); if (!this.dry) { const d = this.duck.gain; d.setTargetAtTime(.55, sw, .01); d.setTargetAtTime(1, sw + .07, .06); } }
    if (i === 4 || i === 12) { this.hitDrum('snare', sw, .6, 1.08); this.hitDrum('clap', sw, .3); } else if (i === 7 || i === 9 || i === 15) this.hitDrum('snare', sw, .1, 1.2);
    this.hitDrum(i === 14 || i === 6 ? 'open' : 'hat', sw, i % 4 === 2 ? .3 : i % 2 ? .13 : .2, 1, this.drum, i % 2 ? .3 : -.3);
    const line = turn ? [0, , 12, , 10, 12, , 7, , 10, , 5, 6, 7, 10, 11] : bar % 2 ? [0, , , 12, , 10, , 0, , 3, , 5, , 12, 10, ] : [0, , 12, , , 0, 10, , 12, , , 7, , 10, , 12], n = line[i];
    if (n !== undefined) { const high = n >= 10; this.note(sw, hz(R + n + lift), q * (high ? .8 : 1.5), { type: 'sawtooth', v: high ? .46 : .6, cut: high ? 3600 : 1900, cut2: 170, q: high ? 9 : 6, bus: this.dirt }); this.note(sw, hz(R + n + lift), q * 1.4, { v: .52 }); }
    if ([2, 5, 10, 13].includes(i) && !(bar % 2 && i === 13)) for (const [k, c] of [[24, 0], [31, 1], [34, 2], [39, 3]]) this.note(sw + c * .003, hz(R + k + lift), q * .75, { type: 'pulse', v: .16, cut: 1100 + 420 * ((i * 5 + bar * 3) % 7), cut2: 500, q: 10, bus: this.chip, send: .15 });
    if (turn && i >= 8 && i % 2 === 0 || (bar % 4 === 0 && (i === 0 || i === 3))) for (const k of [24, 28, 31, 34]) this.note(sw, hz(R + k + (turn ? [0, 3, 5, 6][(i - 8) / 2] : 0)), q * 1.2, { type: 'sawtooth', v: .13, cut: 4200, cut2: 1300, q: 2, spread: 11, attack: .012, wet: .4 });
    if (bar % 4 === 0 && i === 0) this.hitDrum('crash', t, .32, 1);
  }

  // ---- things that happen at once, in key and as close to the beat as they can be
  hit(kind, v = 1, at = 0) {
    const t = Math.max(this.x.currentTime + .015, at), b = 60 / this.bpm, R = this.root; if (!this.next) return; this.log.push('!' + kind);
    if (kind === 'miss') { // a near miss: the air tears past, the track ducks under it, then comes back harder for two bars
      if (t < (this.quiet || 0)) return; this.quiet = t + b * 2; this.rush = 32; this.sweep(t, .5, 5200, 300, .9); this.note(t, hz(R + 36), .7, { type: 'sawtooth', to: hz(R + 17), v: .16, cut: 3800, cut2: 500, q: 4, spread: 14, bus: this.high, wet: .8 });
      const n = Math.max(t, this.next - b), g = this.gate.gain; this.hold(t); g.linearRampToValueAtTime(.3, t + .05); g.setValueAtTime(.3, n + b * .8); g.linearRampToValueAtTime(1, n + b); this.hitDrum('crash', n + b, .4, .7); this.hitDrum('tom', n + b, .8, .8);
    }
    const often = this.told ||= {}; if ((kind === 'launch' || kind === 'seen') && t < (often[kind] || 0)) return; often[kind] = t + b * (kind === 'seen' ? 8 : 3);
    if (kind === 'launch') { this.note(t, hz(R + 12), b * 2, { type: 'sawtooth', v: .3, cut: 2600, cut2: 120, q: 6, spread: 18, bus: this.high, wet: .7 }); this.note(t, hz(R + 13), b * 2, { type: 'sawtooth', v: .2, cut: 2000, cut2: 120, q: 6, spread: 12, bus: this.high }); this.hitDrum('crash', t, .4, .7); }
    if (kind === 'seen') { for (const q of [0, 1, 12]) this.note(t, hz(R + 12 + q), b * 2, { type: 'sawtooth', v: .15, cut: 2600, cut2: 300, q: 3, spread: 9, send: .7, wet: .5 }); }
    if (kind === 'boost') { this.sweep(t, 1.1, 300, 7000, .4, true); this.rush = Math.max(this.rush, 16); }
    if (kind === 'gain') [0, 7, 12].forEach((q, i) => this.note(t + i * b / 4, hz(R + 24 + q), .3, { type: 'sawtooth', cut: 1800, cut2: 400, v: .12, send: .5, bus: this.high }));
    if (kind === 'hurt' && t > (this.sore || 0)) { this.sore = t + b; this.note(t, hz(R + 25), .3, { type: 'square', v: .12 * v, to: hz(R + 18), cut: 1800, cut2: 200, q: 8, bus: this.high }); }
    if (kind === 'fall') { // the tape stops: the whole chord sinks away
      for (const q of [12, 19, 24, 27]) this.note(t, hz(R + q), 1.5, { type: 'sawtooth', to: hz(R + q - 26), v: .1, cut: 3000, cut2: 90, q: 3, spread: 10, bus: this.high, wet: .5 }); this.sweep(t, 1.4, 3000, 90, .35); const g = this.gate.gain; this.hold(t); g.setTargetAtTime(.0001, t, .09); g.setValueAtTime(.0001, t + 1.15); g.linearRampToValueAtTime(1, t + 1.5);
    }
    if (kind === 'blast') { const g = this.gate.gain; this.hold(t); g.setTargetAtTime(.0001, t, .02); g.setValueAtTime(.0001, t + .8); g.linearRampToValueAtTime(1, t + 1.6); this.note(t, hz(R), 2.6, { v: .5, to: hz(R - 9), bus: this.high }); this.note(t + .06, hz(R + 60), 2.8, { v: .035, bus: this.high, wet: .8 }); } // silence, a floor of bass, and ringing ears
  }

  hold(t) { const g = this.gate.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); } } // stop where it is: a jump here would be heard as a click
  // Work out the notes a scene will need before it is played. Does a little at a time; returns true when nothing is left.
  warm(n, scene, ms = 4) {
    const id = n + scene; if ((this.done ||= new Set()).has(id)) return true; const J = this.job?.id === id ? this.job : this.job = { id, s: 0 }, end = performance.now() + ms, was = { n: this.n, ask: this.ask, s: this.s, state: this.state, since: this.since, heat: this.heat, rush: this.rush, want: this.want, now: this.now, log: this.log, told: this.told };
    this.dry = true; this.log = []; this.tune(n); this.state = scene; this.rush = 0; try { while (J.s < 192 && performance.now() < end && POTTER.busy < 10) { this.since = J.s; this.s = J.s % 64; this.heat = [.3, .55, .8][Math.floor(J.s / 64)]; this.want = { state: scene, heat: this.heat, low: 0, focus: 0, beep: .5, hush: 0 }; this.step(this.x.currentTime); J.s++; } } finally { this.dry = false; this.tune(was.n); Object.assign(this, was); } if (J.s >= 192) this.done.add(id); return J.s >= 192;
  }
  // Schedule every step that falls before `until`.
  run(until, sync) {
    this.sync = sync; // before the game stops for a moment, the notes have to be ready at once
    const now = this.x.currentTime; const gap = 15 / (this.bpm * this.pace); if (!this.next) this.next = now + .06; if (this.next < now + .012) { const k = Math.ceil((now + .012 - this.next) / gap); this.late = (this.late || 0) + 1; this.next += k * gap; this.s += k; } // after a hold-up, rejoin on the beat rather than play notes late
    while (this.next < until) { if (this.s % 16 === 0) this.pace = this.want.pace || 1; this.step(this.next); this.next += 15 / (this.bpm * this.pace); this.s++; } this.sync = false;
  }
  step(t) {
    const W = this.want, s = this.s, i = s % 16, bar = Math.floor(s / 16), b = 60 / this.bpm, R0 = this.root, R = this.rnd ||= Math.random; this.now = t; this.since++; if (this.ask !== this.n && (i === 0 || W.state !== this.state || !this.root)) this.tune(this.ask);
    // Danger is answered on the next beat. Calm has to wait for the bar, and for the last state to have had its say.
    if (W.state !== this.state) { const up = TUNE[W.state].u >= TUNE[this.state].u; if (TUNE[W.state].u === 9 || TUNE[this.state].u === 9 && this.since > 3 && i % 4 === 0 || (up ? i % 4 === 0 : i === 0 && this.since >= 16)) {
      const was = this.state; this.state = W.state; this.since = 0; this.log.push(W.state); const T = TUNE[W.state]; if (T.fall && !TUNE[was].fall) this.hit('fall', 1, t); else if (W.state === 'impact') this.hit('blast', 1, t); else if (up && T.u > 0 && T.u < 9 && was !== 'deploy') this.hitDrum('crash', t, .25 + .08 * T.u, .7); if (was === 'deploy' || (was === 'missed' && T.u < 9)) { this.hitDrum('crash', t, .6, .7); this.s = 0; return this.step(t); } } }
    const T = TUNE[this.state], heat = this.heat += (W.heat - this.heat) * .16, push = this.rush > 0 ? 1 : 0; if (this.rush > 0) this.rush--;
    if (!this.dry) { this.delay.delayTime.setTargetAtTime(b * .75 / this.pace, t, .05); this.lp.frequency.setTargetAtTime(Math.max(240, (4200 + 6500 * this.heat) * Math.pow(.022, Math.max(W.focus * .95, W.hush)) * Math.pow(.16, W.low * .7)), t, .06); this.vol.gain.setTargetAtTime(.62 * (1 - .55 * W.hush), t, .1); }
    const root = R0 + (T.u >= 3 && T.u < 9 ? (bar % 2 && i >= 8 ? 1 : 0) : this.walk[Math.floor(bar / 2) % 4]);
    if (T.funk) return this.funk(t, i, bar, b);
    // drums
    const beat = i % 4 === 0, kick = T.half ? i === 0 : T.build ? (this.since < 32 ? i % 8 === 0 : beat) : T.four ? beat : i % 8 === 0;
    if (kick && T.kick) { this.hitDrum('kick', t, T.kick * .55, .94); const d = this.duck.gain; if (!this.dry) { d.setTargetAtTime(.5, t, .012); d.setTargetAtTime(1, t + .08, .08 / this.pace); } }
    if (T.half ? i === 8 : i === 4 || i === 12) this.hitDrum('snare', t, Math.max(T.snare, push * .7) * .5, .9);
    if (T.hat && i % 2 === 0) this.hitDrum('hat', t, T.hat * (beat ? .3 : .42), .82);
    const fill = T.u > 0 && T.u < 9 && (bar % 4 === 3 || T.tom > .7 && bar % 2) && i >= 10; if (fill && i % 2 === 0 || T.tom > .9 && (i === 6 || i === 14)) this.hitDrum('tom', t, .75 * Math.max(T.tom, .6), [1.3, 1.3, 1.1, .92, .78][Math.max(0, (i - 8) / 2)] || 1, this.drum, (i - 12) / 8);
    if (this.state === 'near' && W.beep > .6 && i > 11) this.hitDrum('snare', t, .14 + .03 * (i - 11), .9);
    if (T.build) { const n = this.since; if (n === 0) this.sweep(t, b * 12, 200, 6500, .3, true); if (n > 24 || (n > 12 && n % 2 === 0)) this.hitDrum('snare', t, Math.min(.42, .08 + n * .007), .85); }
    if (this.state === 'missed' && this.since > 26) this.hitDrum('tom', t, Math.min(.6, (this.since - 24) * .05), 1.3 - ((this.since - 24) % 8) * .07); // the next rocket is coming
    if (T.tick && i % 2 === 0) this.note(t, i % 8 === 0 ? 1050 : 790, .03, { type: 'square', v: .05 * T.tick, bus: this.high });
    // bass: one note, straight, never swinging. Eighths when it is quiet, sixteenths when it is not. Its filter opens with danger.
    if (T.bass && (T.half ? i % 4 === 0 : T.u > 0 && T.u < 9 || i % 2 === 0)) { const v = T.bass * (beat ? 1 : i % 2 ? .62 : .8), len = b * (T.half ? .9 : T.u > 0 && T.u < 9 ? .22 : .42), cut = 380 + 900 * T.bass + 2100 * heat;
      this.note(t, hz(root + 12), len, { type: 'sawtooth', v: .3 * v, cut: cut * (beat ? 1.5 : 1), cut2: 170, q: 4 + 3 * heat, spread: 8, bus: this.dirt }); if (i % 2 === 0) this.note(t, hz(root), len * 1.5, { type: 'triangle', v: .16 * v, hold: .04 }); }
    // the low sequencer: a figure that leans on one note and then sinks to the next
    const sq = Math.max(T.seq, push * .7); if (sq) { const q = [0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 2, 2, 2, 2][i]; this.note(t, hz(root + 24 + q), b * .2, { type: 'sawtooth', v: .26 * sq * (beat ? 1.2 : i % 2 ? .6 : .85), cut: 900 + 2600 * heat, cut2: 360, q: 3, spread: 11, bus: this.phase, wet: .2 }); }
    // the theme, on a heavy brass synth with a crushed shadow an octave under it
    const sung = T.lead && (T.half || T.u === 0 ? s % 2 === 0 && SUNG[(s % 256) / 2] : SUNG[s % 128]); if (sung) { const len = sung[1] * b * (T.half || T.u === 0 ? 2 : 1), f = hz(R0 + 24 + sung[0]), at = T.u ? .06 : .3;
      this.note(t, f * 2, len * .98, { type: 'sawtooth', v: .1 * T.lead, cut: 700, cut2: 2000 + 1500 * heat, q: 2, spread: 13, attack: at, hold: len * .35, bus: this.phase, send: .25, wet: .7 }); this.note(t, f, len * .98, { type: this.quarter, v: .1 * T.lead, spread: 7, attack: at, hold: len * .4, bus: T.u ? this.chip : this.phase, wet: .4 }); }
    if (T.stab && i === 0) for (const q of [0, 7, 12, 13]) this.note(t, hz(root + 12 + q), b * 1.4, { type: 'sawtooth', v: .12 * T.stab, cut: 3000, cut2: 160, q: 3, spread: 17, bus: this.dirt, wet: .5 });
    const arp = Math.max(T.arp * (.5 + .5 * heat), push * .3); if (arp > .05) this.note(t, hz(root + 36 + [0, 7, 12, 15, 14, 12, 7, 3][s % 8]), b * .2, { type: 'sawtooth', v: .1 * arp, cut: 1200 + 2600 * heat, cut2: 500, q: 5, spread: 6, bus: this.phase, send: .4 });
    // one lonely call every two bars, with a long echo
    if (T.blip && s % 32 === 6) this.note(t, hz(R0 + 48 + this.call[Math.floor(s / 32) % 4]), b * .9, { type: 'triangle', v: .13 * T.blip, send: 1, wet: .6 });
    if (T.siren && i % 8 === 0) this.note(t, hz(root + 24), b * 1.9, { type: 'sawtooth', to: hz(root + 30), v: .08 * T.siren, cut: 1500, cut2: 3200, q: 3, spread: 11, wet: .5, attack: .1, bus: this.high });
    if (T.alarm && (this.state !== 'dash' || W.beep > 0)) { const k = W.beep > .78 ? 1 : W.beep > .45 ? 2 : 4; if (i % k === 0) { const f = hz(R0 + 48 + (i % (k * 2) ? 0 : 1)); this.note(t, f, .055, { type: 'square', v: .06 + .05 * W.beep, bus: this.high }); if (W.beep > .9) this.note(t + b / 8, f, .04, { type: 'square', v: .09, bus: this.high }); } }
    // brass: a slow swell of open fifths with the minor third buried in it. Under fire it turns sour.
    if (T.brass && i === 0) for (const q of [0, 7, 12, T.u >= 3 && T.u < 9 ? 13 : 15]) this.note(t, hz(root + 12 + q), b * 4.5, { type: 'sawtooth', v: .075 * T.brass, cut: 260, cut2: 800 + 1300 * heat, q: 1.5, spread: 12, attack: b * .8, hold: b * 1.3, bus: this.phase, wet: .5 });
    // the last seconds before the target: two heartbeats a bar and a rising floor
    if (T.rise && i === 0) this.sweep(t, b * 4, 250 + 900 * heat, 1400 + 5200 * heat, .22 + .2 * heat, true);
    const heart = Math.max(T.heart ? .8 : 0, W.low); if (heart > .1 && (i % 8 === 0 || i % 8 === 2)) this.note(t, i % 8 ? 62 : 74, .2, { v: .75 * heart * (i % 8 ? .7 : 1), to: 38, bus: this.high });
    if (W.low > .3 && i % 8 === 6) this.note(t, hz(R0 + 49), b * .4, { type: 'square', v: .05 * W.low, cut: 1600, q: 6, bus: this.high }); // the warning lamp
  }
}
if (typeof module !== 'undefined') module.exports = { Music, TUNE };
