// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// Two jobs, done in the head of every page before anything is painted.
// 1. The page stays dark until its lettering is drawn, so nobody sees plain type turn into dots.
// 2. It shows the newest version by itself. When a page is opened or returned to, it asks which version is live, and reloads once if this one is older.
{
  const root = document.documentElement, mine = document.querySelector('meta[name=version]')?.content, home = new URL('.', document.currentScript.src), wait = ms => new Promise(r => setTimeout(r, ms));
  const style = document.createElement('style'); style.textContent = 'html{background:#0B0908}html.wait body{opacity:0!important;transition:none}body{transition:opacity .3s}html.wait::after{content:"";position:fixed;left:calc(50% - 4px);top:calc(50% - 4px);width:8px;height:8px;border-radius:50%;background:#FF781F;opacity:0;animation:wait .7s .5s infinite alternate}@keyframes wait{to{opacity:.9}}'; document.head.append(style); root.classList.add('wait');
  const busy = () => { const b = document.body; return !!b && ((b.dataset.screen && b.dataset.screen !== 'title') || !!document.querySelector('#sound[aria-pressed=true]')); }; // never in the middle of a flight
  let leaving = false, shown = false;
  const check = async opening => {
    if (!mine || leaving || busy()) return;
    try {
      const r = await fetch(new URL('version.txt?' + Date.now(), home), { cache: 'no-store' }), live = r.ok ? (await r.text()).trim() : ''; if (!/^\w{8}$/.test(live) || live === mine || sessionStorage.getItem('fresh') === live || busy() || (opening && shown)) return;
      sessionStorage.setItem('fresh', live); leaving = true; root.classList.add('wait'); await Promise.race([fetch(location.href, { cache: 'reload' }), wait(4000)]).catch(() => { }); location.reload();
    } catch { }
  };
  const drawn = new Promise(ok => { const look = () => { const c = document.body?.classList; if (c && (c.contains('dots') || c.contains('plain') || document.body.dataset.screen === 'broken')) { let n = 4; const next = () => n-- ? requestAnimationFrame(next) : ok(); next(); } else requestAnimationFrame(look); }; look(); });
  const type = new Promise(ok => addEventListener('DOMContentLoaded', () => document.fonts.load('900 expanded 40px Archivo').then(ok, ok)));
  Promise.all([Promise.race([check(true), wait(2500)]), Promise.race([type, wait(3000)]).then(() => Promise.race([drawn, wait(4000)]))]).then(() => { if (!leaving) { shown = true; root.classList.remove('wait'); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shown) check(); }); addEventListener('pageshow', e => { if (e.persisted) check(); });
}
