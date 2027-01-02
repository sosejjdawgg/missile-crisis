// Missile Crisis. © 2026 James Scott. All rights reserved. Except where credited, this code, artwork, music, characters and design may not be copied, modified, redistributed or reused without written permission. Open beta build. Contact: jamscoot22@gmail.com
// The test menu, opened from the bottom right corner of the main menu. While any of it is on, nothing that happens is written to the save.
const DEV = {
  key: 'missile-crisis-dev', open: false, safe: false, kit: '', fps: false, real: null,
  get on() { return this.open || this.safe || !!this.kit; },
  load(save) { try { const o = JSON.parse(localStorage.getItem(this.key) || '{}'); for (const k of ['open', 'safe', 'fps']) this[k] = !!o[k]; if (WARES.some(w => w.id === o.kit)) this.kit = o.kit; } catch { } this.save = save; if (this.on) this.real = JSON.stringify(save); },
  set(k, v) { if (!this.on) this.real = JSON.stringify(this.save); this[k] = v; if (!this.on && this.real) { for (const q of Object.keys(this.save)) delete this.save[q]; Object.assign(this.save, JSON.parse(this.real)); this.real = null; } this.write(); },
  write() { try { const { open, safe, kit, fps } = this; open || safe || kit || fps ? localStorage.setItem(this.key, JSON.stringify({ open, safe, kit, fps })) : localStorage.removeItem(this.key); } catch { } },
  worn(kit) { return this.kit ? { own: { [this.kit]: 1 + WARES.find(w => w.id === this.kit).ups.length }, on: [this.kit] } : kit || {}; },
  lock: 2085808745, size: 4, typed: '', sum: s => [...s].reduce((h, c) => (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0, 5381),
  get known() { if (!this.lock) return true; try { return +localStorage.getItem(this.key + '-code') === this.lock; } catch { return this.let_; } },
  ask(o) {
    const box = document.getElementById('devrows'), note = document.getElementById('devnote'); box.textContent = ''; box.className = 'row keys'; this.typed = ''; note.textContent = 'Enter the code.'; document.getElementById('devback').onclick = o.back;
    for (const k of '1234567890') { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { this.typed += k; note.textContent = '● '.repeat(this.typed.length); if (this.typed.length < this.size) return; if (this.sum(this.typed) === this.lock) { this.let_ = true; try { localStorage.setItem(this.key + '-code', this.lock); } catch { } this.show(o); } else { this.typed = ''; note.textContent = 'Wrong code.'; } }; box.append(b); }
  },
  // go(k, inside) starts a mission or the second part of it; back() returns to the main menu
  show({ go, back, off }) {
    if (!this.known && !this.let_) return this.ask({ go, back, off }); document.getElementById('devrows').className = 'row';
    const box = document.getElementById('devrows'), yes = b => b ? 'on' : 'off', redo = () => this.show({ go, back, off }); box.textContent = '';
    const add = (text, f) => { const b = document.createElement('button'); b.textContent = text; b.onclick = f; box.append(b); }, flip = (k, text) => add(text + ': ' + yes(this[k]), () => { this.set(k, !this[k]); redo(); });
    flip('open', 'All missions open'); flip('safe', 'No damage'); const ids = ['', ...WARES.map(w => w.id)]; add('Upgrade: ' + (WARES.find(w => w.id === this.kit)?.name || 'your own'), () => { this.set('kit', ids[(ids.indexOf(this.kit) + 1) % ids.length]); redo(); }); flip('fps', 'Frame rate');
    LEVELS.forEach((q, i) => { if (q.inside) add(q.name + ', ' + q.inside.name.toLowerCase(), () => go(i + 1, q.inside)); });
    let hurt = false; try { hurt = !!localStorage.getItem('missile-crisis-tyne-ruins'); } catch { } if (hurt) add('Repair free roam city', () => { localStorage.removeItem('missile-crisis-tyne-ruins'); off(); redo(); });
    add('Turn everything off', () => { for (const k of ['open', 'safe', 'fps']) this.set(k, false); this.set('kit', ''); off(); redo(); }); document.getElementById('devback').onclick = back; document.getElementById('devnote').textContent = this.on ? 'Test mode is on. Nothing you do is saved.' : 'Your save is not changed by anything here.';
  },
};
