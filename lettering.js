// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// Keeps the dot lettering over the page. The canvas is part of the page and scrolls with it, so letters never lag behind;
// each frame it is moved back over the window, with some room to spare above and below.
{
  const canvas = document.getElementById('sign'), body = document.body, MORE = 140; let S = null, tall = 0, wide = 0, prev = 0, slow = 16, most = 2;
  const rgb = a => a.flatMap(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16) / 255));
  try { S = new Sign(canvas); } catch (e) { console.warn('Plain lettering: this browser has no WebGL 2.', e); canvas.remove(); body.classList.add('plain'); }
  if (S) {
    S.lights = { warm: rgb(['#0B0908', '#4D0D05', '#FF781F', '#FFE8B3']), cold: rgb(['#070810', '#0D122B', '#6185DB', '#EDF7FF']), green: rgb(['#050A06', '#07331A', '#35B548', '#ECFFC9']) };
    const frame = now => {
      requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; slow += (dt * 1000 - slow) * .04; if (slow > 30 && most > 1.25) { most = 1.25; slow = 16; }
      const W = document.documentElement.clientWidth; if (W !== wide || innerHeight > tall) { wide = W; tall = innerHeight; canvas.style.height = tall + 2 * MORE + 'px'; }
      const H = tall + 2 * MORE, top = Math.min(scrollY - MORE, body.offsetHeight - H); canvas.style.transform = `translateY(${top}px)`; S.off = scrollY - top; S.view = innerHeight; S.draw(dt, W, H, Math.min(most, devicePixelRatio || 1), S.lights.warm, 'site', calm);
    };
    // Wait for the typeface, so that the first letters are cut from the right shapes.
    Promise.race([document.fonts.load('900 expanded 40px Archivo').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 2500))]).catch(() => { }).then(() => { body.classList.add('dots'); S.fresh = 1; requestAnimationFrame(frame); if (!document.fonts.check('900 expanded 40px Archivo')) document.fonts.load('900 expanded 40px Archivo').then(() => { S.fresh = 2; }); });
  }
}
