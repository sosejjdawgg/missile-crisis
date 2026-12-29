// Shows the newest version by itself. When a page is opened or returned to, it asks which version is live, and reloads once if this one is older.
{
  const mine = document.querySelector('meta[name=version]')?.content, home = new URL('.', document.currentScript.src), body = document.body;
  const busy = () => (body.dataset.screen && body.dataset.screen !== 'title') || document.querySelector('#sound[aria-pressed=true]'); // never in the middle of a flight
  const check = async () => {
    if (!mine || busy()) return;
    try {
      const r = await fetch(new URL('version.txt?' + Date.now(), home), { cache: 'no-store' }), live = r.ok ? (await r.text()).trim() : ''; if (!/^\w{8}$/.test(live) || live === mine || sessionStorage.getItem('fresh') === live || busy()) return;
      sessionStorage.setItem('fresh', live); await fetch(location.href, { cache: 'reload' }); location.reload();
    } catch { }
  };
  check(); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('pageshow', e => { if (e.persisted) check(); });
}
