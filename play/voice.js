// A dead radio that still says two words. The voice is worked out from scratch, once, in plain arithmetic:
// a buzzing throat and some hiss through four moving resonances. Then it is wrecked. Playing it costs one stored sound.
// Each row is a speech sound: seconds, three resonances (Hz), throat, breath, hiss, hiss pitch (Hz).
const WORDS = [
  [.045, 400, 1700, 2600, 0, 0, 0, 4200], [.02, 400, 1700, 2600, 0, .1, 1.5, 4200], [.04, 500, 1500, 2500, .1, .7, .25, 3600], // t
  [.15, 730, 1130, 2440, 1, 0, 0, 0], [.1, 480, 1250, 1650, .9, 0, 0, 0], // ar
  [.05, 230, 1800, 2100, .22, 0, 0, 0], [.022, 300, 1900, 2200, .3, .2, .8, 1900], // g
  [.095, 480, 1800, 2450, .95, 0, 0, 0], [.055, 320, 1800, 2600, 0, 0, 0, 0], [.025, 400, 1800, 2600, 0, .1, 1.4, 4200], [.13, 400, 1800, 2600, 0, 0, 0, 0], // et
  [.1, 390, 1990, 2550, 1, 0, 0, 0], [.08, 340, 1050, 2800, .7, 0, 0, 0], [.1, 400, 1950, 2550, 1, 0, 0, 0], // eli
  [.085, 250, 1050, 2200, .5, 0, 0, 0], [.07, 430, 1700, 2500, .9, 0, 0, 0], [.08, 250, 1500, 2550, .5, 0, 0, 0], // min
  [.1, 500, 1850, 2500, 1, 0, 0, 0], [.09, 330, 2250, 2850, 1, 0, 0, 0], [.05, 300, 1800, 2700, 0, 0, 0, 0], [.022, 400, 1800, 2700, 0, .1, 1.4, 4200], [.03, 420, 1800, 2600, .2, .5, .2, 3600], // ate
  [.12, 420, 1850, 2550, .95, 0, 0, 0], [.055, 220, 1700, 2600, .25, 0, 0, 0], [.02, 300, 1700, 2600, .3, .2, .9, 3600], [.05, 300, 1700, 2600, 0, 0, 0, 0], // ed
];
function utter(rate, wreck = 1, seed = 7) {
  let a = seed; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
  const sr = 16000, total = WORDS.reduce((s, w) => s + w[0], 0), N = Math.ceil(total * sr), raw = new Float32Array(N);
  const res = () => { let y1 = 0, y2 = 0; return (x, f, bw) => { const r = Math.exp(-Math.PI * bw / sr), c = 2 * r * Math.cos(6.283185307 * f / sr), y = (1 - c + r * r) * x + c * y1 - r * r * y2; y2 = y1; y1 = y; return y; }; };
  const F = [res(), res(), res(), res()], H = res(); let p = 0, k = 0, from = 0, hp = 0, h0 = 0;
  for (let i = 0; i < N; i++) {
    const t = i / sr; while (k < WORDS.length - 1 && t >= from + WORDS[k][0]) from += WORDS[k++][0];
    const w = WORDS[k], o = WORDS[Math.max(0, k - 1)], u = t - from, m = Math.min(1, u / Math.min(.045, w[0] * .6)), q = Math.min(1, u / .007), at = (j, e) => o[j] + (w[j] - o[j]) * e;
    p += (t < .72 ? 104 : 88) * (1 - .1 * t / total) / sr; if (p >= 1) p -= 1; const g = p / .6, open = g < 1 ? 2 * g - 3 * g * g : 0; // the throat snaps shut, which is where the buzz comes from; one flat pitch per word, like a machine
    const n = rnd() * 2 - 1; let x = open * at(4, q) + n * .35 * at(5, q);
    x = F[0](x, at(1, m), 75); x = F[1](x, at(2, m), 95); x = F[2](x, at(3, m), 130); x = F[3](x, 3500, 220); const h = H(n, w[7] || 4000, 900); const y = x - .86 * hp; hp = x; raw[i] = y + (h - h0) * .022 * at(6, q); h0 = h; // the lift lets the upper resonances through, and they carry the words
  }
  let top = 0; for (const v of raw) top = Math.max(top, Math.abs(v)); for (let i = 0; i < N; i++) raw[i] = Math.tanh(raw[i] / top * 2.2);
  if (!wreck) return { data: raw, rate: sr };
  // The wreck: a tiny radio, far too loud, sampled far too rarely, in far too few steps, with pieces that stick and pieces missing.
  const out = new Float32Array(Math.ceil((total + .24) * rate)), M = out.length, steps = 7, slow = 6800, tele = res(), stick = [[.215, .05, 2], [.86, .035, 2], [1.42, .04, 3]]; let held = 0, next = 0, x1 = 0, y1 = 0, z = 0;
  const src = t => { let back = 0; for (const [s, l, c] of stick) { if (t < s) break; if (t < s + l * c) { t = s + (t - s) % l; break; } back = l * (c - 1); t -= back; } const j = t * sr, i = Math.floor(j); return i < 0 || i >= N - 1 ? 0 : raw[i] + (raw[i + 1] - raw[i]) * (j - i); };
  for (let i = 0; i < M; i++) {
    const t = i / rate; if (t >= next) { next += (1 / slow) * (rnd() < .05 ? 3 : 1); let v = src(t); v = Math.tanh(v * 5.5); v *= 1 - .3 * (Math.sin(6.283185307 * 61 * t) > .3 ? 1 : 0); v += (rnd() - .5) * .07; held = Math.round(v * steps) / steps; }
    const h = .93 * (y1 + held - x1); x1 = held; y1 = h; z += (h - z) * .62; out[i] = Math.tanh((z + .5 * tele(z, 1700 * sr / rate, 900 * sr / rate)) * 1.3);
  }
  const f = Math.floor(rate * .01); for (let i = 0; i < f; i++) { out[i] *= i / f; out[M - 1 - i] *= i / f; } let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < M; i++) out[i] *= .9 / peak; return { data: out, rate };
}
