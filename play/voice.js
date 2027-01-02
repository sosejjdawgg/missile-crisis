// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// A dead radio barking in a language nobody speaks. Nothing is recorded: a buzzing throat and some hiss go through
// four moving resonances, once, in plain arithmetic, and then the result is wrecked. Playing it costs one stored sound.
// The words are invented. Each sound is: seconds, three resonances (Hz), throat, breath, hiss, hiss pitch (Hz).
const SAID = {
  a: [.07, 760, 1180, 2500, 1, 0, 0, 0], o: [.07, 480, 850, 2450, 1, 0, 0, 0], u: [.06, 330, 780, 2300, 1, 0, 0, 0], e: [.06, 520, 1800, 2500, 1, 0, 0, 0], i: [.055, 310, 2250, 2900, 1, 0, 0, 0],
  r: [.022, 420, 1250, 1700, .3, 0, 0, 0], R: [.022, 450, 1300, 1800, .95, 0, 0, 0], n: [.04, 260, 1500, 2500, .55, 0, 0, 0], m: [.045, 250, 1000, 2200, .55, 0, 0, 0], v: [.04, 280, 1000, 2200, .5, .3, .4, 2600], z: [.045, 300, 1700, 2600, .45, .1, 1, 4600],
  j: [.05, 300, 1800, 2500, .4, .4, 1.1, 2700], s: [.05, 300, 1700, 2600, 0, 0, 1.3, 5200], x: [.055, 500, 1400, 2400, 0, 1, .9, 1700], _: [.028, 350, 1500, 2500, 0, 0, 0, 0], k: [.02, 400, 1700, 2300, 0, .5, 1.5, 1900], t: [.018, 400, 1700, 2600, 0, .2, 1.6, 4300], g: [.022, 280, 1700, 2200, .5, .2, .9, 1700], d: [.02, 280, 1700, 2600, .5, .2, .9, 3500], b: [.02, 260, 900, 2200, .5, .2, .7, 900],
};
const BARKS = ['gRrRo_tx_vazum_kax', '_dRrRax_uz_tojeg_', 'zuk_tarRrRo_bix', '_goRrRen_xa_dRuz_', 'vaj_ox_tRrRum_ek'];
function utter(rate, which = 0, wreck = 1) {
  let a = 7 + which * 31; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
  const rows = [...BARKS[which % BARKS.length]].map(c => SAID[c]), sr = 16000, total = rows.reduce((s, w) => s + w[0], 0), N = Math.ceil(total * sr), raw = new Float32Array(N);
  const res = () => { let y1 = 0, y2 = 0; return (x, f, bw) => { const r = Math.exp(-Math.PI * bw / sr), c = 2 * r * Math.cos(6.283185307 * f / sr), y = (1 - c + r * r) * x + c * y1 - r * r * y2; y2 = y1; y1 = y; return y; }; };
  const F = [res(), res(), res(), res()], H = res(); let p = 0, k = 0, from = 0, hp = 0, h0 = 0, tone = 118;
  for (let i = 0; i < N; i++) {
    const t = i / sr; while (k < rows.length - 1 && t >= from + rows[k][0]) { from += rows[k++][0]; if (rows[k][4] === 1) tone = 92 + rnd() * 58; } // every syllable is barked on a pitch of its own
    const w = rows[k], o = rows[Math.max(0, k - 1)], u = t - from, m = Math.min(1, u / Math.min(.024, w[0] * .6)), q = Math.min(1, u / .005), at = (j, e) => o[j] + (w[j] - o[j]) * e;
    p += tone * (1 - .22 * t / total) / sr; if (p >= 1) p -= 1; const g = p / .6, open = g < 1 ? 2 * g - 3 * g * g : 0; // the throat snaps shut, which is where the buzz comes from
    const n = rnd() * 2 - 1; let x = open * at(4, q) + n * .35 * at(5, q);
    x = F[0](x, at(1, m), 85); x = F[1](x, at(2, m), 105); x = F[2](x, at(3, m), 140); x = F[3](x, 3500, 220); const h = H(n, w[7] || 4000, 900), y = x - .86 * hp; hp = x; raw[i] = y + (h - h0) * .022 * at(6, q); h0 = h;
  }
  let top = 0; for (const v of raw) top = Math.max(top, Math.abs(v)); for (let i = 0; i < N; i++) raw[i] = Math.tanh(raw[i] / top * 2.6); if (!wreck) return { data: raw, rate: sr };
  // The wreck: far too loud, sampled far too rarely, in four or five steps, chopped by its own power supply, with pieces that stick, drop out and tear.
  const s1 = total * (.2 + rnd() * .15), s2 = total * (.66 + rnd() * .14), stick = [[s1, .024, 3], [s2, .018, 4]], out = new Float32Array(Math.ceil((total + .13) * rate)), M = out.length, steps = 4, tele = res(); let held = 0, next = 0, x1 = 0, y1 = 0, z = 0, slow = 5200, gap = 0;
  const src = t => { let back = 0; for (const [s, l, c] of stick) { if (t < s) break; if (t < s + l * c) { t = s + (t - s) % l; break; } back = l * (c - 1); t -= back; } const j = t * sr, i = Math.floor(j); return i < 0 || i >= N - 1 ? 0 : raw[i] + (raw[i + 1] - raw[i]) * (j - i); };
  for (let i = 0; i < M; i++) {
    const t = i / rate; if (t >= next) { if (rnd() < .012) slow = 2600 + rnd() * 4200; if (rnd() < .003) gap = t + .008 + rnd() * .014; next += (1 / slow) * (rnd() < .09 ? 3 : 1); let v = src(t); v = Math.tanh(v * 9); v *= 1 - .55 * (Math.sin(6.283185307 * 73 * t) > .2 ? 1 : 0); v += (rnd() - .5) * .08; held = t < gap ? 0 : Math.round(v * steps) / steps; }
    const h = .93 * (y1 + held - x1); x1 = held; y1 = h; z += (h - z) * Math.min(1, .62 * 44100 / rate); out[i] = Math.tanh((z + .6 * tele(z, 1700 * sr / rate, 900 * sr / rate)) * 1.6);
  }
  const f = Math.floor(rate * .006); for (let i = 0; i < f; i++) { out[i] *= i / f; out[M - 1 - i] *= i / f; } let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < M; i++) out[i] *= .9 / peak; return { data: out, rate };
}
