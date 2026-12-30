// Missile Crisis. © 2026 James Scott. All rights reserved. Open beta build. Contact: jamscoot22@gmail.com
// Mission select. Each picture is a real frame of the game; between missions it breaks into dust and the next one gathers.
{
  const $ = id => document.getElementById(id), stage = $('missions'), img = $('shot'), canvas = $('morph');
  const DATA = [ // picture, name, cold, brief, primary, secondary, bonus, what the picture shows
    ['first-light', 'VIRTUAL TRAINING 1', 0, 'A test flight. Follow the light, and get used to my voice. It gets tighter as it goes.', 'The light at the end', '', 'Up a chimney in the roof.', 'A rocket in a cave of amber dots, about to fly through the hole in a rolling stone wheel'],
    ['teeth', 'VIRTUAL TRAINING 2', 0, 'Again, through the rock this time. Further in, the cave opens out, and things in there will shoot at you. They start slow. They do not stay slow.', 'The light at the end', '', 'Down in a hole, where a tooth is missing.', 'A rocket among great teeth of rock, with thin red lasers and small missiles crossing the cave ahead'],
    ['open-skies', 'OP. GIFTS & TREATS', 1, 'There is a list of names, and the General is first. The base has been told to expect you. We do not know by whom.', 'The General', 'The generator', 'The General turns sixty today.', 'A rocket low over an airbase, with one figure glowing gold among red guards'],
    ['home-comforts', 'OP. BIRTHDAY BOY', 0, 'The Lodger is wanted in nine countries, and by one furniture shop. He is somewhere in this cave, with armed friends and a sofa he never paid for.', 'The Lodger', '', 'In the bath.', 'A rocket chasing a figure glowing gold through a cave, past two red gunmen and a bathtub with a pink jewel floating over it'],
    ['forty-first-floor', 'OP. SURPRISE PARTY', 0, 'The Broker paid for the war twice, once on each side.', 'The Broker', 'The power house', 'Behind an open window, above the avenue.', 'A rocket heading for one lit window high in a tower'],
    ['vent', 'VIRTUAL TRAINING 3', 1, 'The Minister has locked every door in the building. Nobody has locked the air.', 'The Minister', 'Two alarm boxes', 'Only Focus will show it.', 'A rocket inside a square metal duct, with a red alarm box ahead'],
    ['night-train', 'OP. DECK OF CARDS', 1, 'The Witness rides in the engine with a story for the border. Nobody gets near it while the train can still fight.', 'The Witness', 'The gun, missile and signal cars', 'Hangs from a helicopter.', 'A rocket following a long armed train under the moon'],
    ['summit', 'OP. KING AND QUEEN', 0, 'Tonight they will name the voice that guides you. They must not finish the sentence.', 'The Chairman', 'The Treasurer', 'In the palace attic.', 'A rocket over a crowd in a palace court, with one figure glowing gold and one red'],
    ['last-name', 'OP. JOKER', 1, 'One name is left on the list. You have been listening to it.', 'The great door', 'The generator', 'Four hundred boots. All of them left.', 'A rocket facing a vast door in a mountain, with guards on every side'],
    ['last-light', 'OP. ACE OF SPADES', 1, 'Every name is crossed out, and still the war goes on. A machine under the mountain gives the orders now, and nobody left alive knows how to ask it to stop.', 'The reactor', 'Get down the hole', 'In a niche, halfway down the bore hole.', 'A rocket falling from space towards clouds, with red jets ahead, red lasers cutting past it and the moon over the edge of the world'],
    ['black-cat', 'The black cat', 1, 'Take every ring of light. If you dare, go through the eye of the stone.', 'The General\u2019s jaguar', '', 'In a hollow among the leaves, beside the path.', 'A rocket flying through a jungle at night, straight at a great rolling stone wheel with a hole in its middle'],
    ['endless', 'Endless', 0, 'One rocket and no last page. A cave, the jungle, hell, and then worlds nobody planned.', '', '', '', 'A rocket flying through a burning tunnel, with lava dripping from the roof'],
  ], END = DATA.length - 1, CAT = END - 1, TUNE_OF = [1, 2, 4, 11, 5, 6, 8, 9, 10, 12, 11, 1]; // the music keeps its own numbers
  const GEM = '<svg class="gem" viewBox="0 0 9 12" aria-hidden="true"><path d="M4.5.7 8.4 6 4.5 11.3.6 6z"/></svg>'; // the same mark as in the game
  $('list').innerHTML = DATA.map((d, i) => `<li><button type="button" id="mission-${i + 1}"><i>${i === END ? (small ? 'Endless' : '\u221e') : i === CAT && small ? 'Bonus' : i + 1}</i><span>${d[1]}${i === CAT ? ', bonus' : i === CAT - 1 ? ' (Finale)' : ''}</span>${i === END ? '' : GEM}</button></li>`).join('');
  const buttons = [...$('list').querySelectorAll('button')], cache = {};
  const grab = i => cache[i] ||= new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = `img/${DATA[i][0]}.webp`; });

  const GX = small ? 150 : 280, GY = small ? 150 : 175, N = GX * GY;
  const paint = calm ? null : dotPainter(canvas, `attribute vec4 a; uniform sampler2D uA,uB; uniform vec2 uRes,uSa,uSb; uniform float uK,uD,uGap; varying vec4 c;
    vec2 cover(vec2 p,vec2 s){ return (p-.5)*s+.5; }
    void main(){ float k=clamp(uK*1.7-a.z*.35-length(a.xy-.5)*.5,0.,1.), out_=sin(k*3.1416); vec3 A=texture2D(uA,cover(a.xy,uSa)).rgb,B=texture2D(uB,cover(a.xy,uSb)).rgb,q=mix(A,B,smoothstep(.35,.65,k)); float l=max(q.r,max(q.g,q.b));
      float an=a.w*6.283; vec2 d=normalize(a.xy-vec2(.5,.62)+.001), p=a.xy; p+=(d*(.1+.34*a.z)+vec2(cos(an),sin(an))*.07)*out_*step(k,.5)+(vec2(cos(an+k*2.),sin(an*1.3+k))*(.05+.12*a.z)+vec2(0.,-.06))*out_*step(.5,k);
      gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); float near=1.+out_*a.z*a.z*2.6; gl_PointSize=uGap*uD*near*(.35+1.1*pow(l,.6)); c=vec4(min(q*(1.25+.8*out_)+vec3(.0),1.),smoothstep(.05,.2,l)); }`, { a: 4 }, ['uA', 'uB', 'uRes', 'uSa', 'uSb', 'uK', 'uD', 'uGap']);
  let tex = [], sizes = [[1, 1], [1, 1]], k = 1, now = -1, dim = [1, 1, 1], ask = 0;
  if (paint) {
    const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) a.set([(i % GX + .5 * (Math.floor(i / GX) % 2) + .25) / GX, (Math.floor(i / GX) + .5) / GY, Math.random(), Math.random()], i * 4); paint.fill('a', a); const g = paint.gl;
    tex = [0, 1].map(i => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); for (const [p, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, p, v); return t; }); g.uniform1i(paint.u.uA, 0); g.uniform1i(paint.u.uB, 1);
  }
  const small_ = document.createElement('canvas'); small_.width = 512; small_.height = 320; const sg = small_.getContext('2d'); // averaged down, so that every dot carries the light around it
  const load = (i, m) => { const g = paint.gl; sg.drawImage(m, 0, 0, 512, 320); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tex[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, small_); const box = canvas.clientWidth / canvas.clientHeight, r = m.width / m.height; sizes[i] = box > r ? [1, r / box] : [box / r, 1]; };
  const wake = paint ? whileSeen(stage.querySelector('.screen'), dt => {
    if (k >= 1) { canvas.style.opacity = 0; return false; } k = Math.min(1, k + dt / 1.5); const g = paint.gl, u = paint.u; g.uniform2f(u.uSa, ...sizes[0]); g.uniform2f(u.uSb, ...sizes[1]); g.uniform1f(u.uK, k); g.uniform1f(u.uD, dim[2]); g.uniform1f(u.uGap, Math.max(dim[0] / GX, dim[1] / GY)); paint.draw(N);
    const e = Math.min(1, k * 9, (1 - k) * 7); canvas.style.opacity = e; img.style.opacity = k < .5 ? 1 - Math.min(1, k * 9) : 1 - Math.min(1, (1 - k) * 7);
  }) : () => { };

  // The game keeps its progress in this browser, so the page can say what is open and what comes next.
  const saved = () => { try { return JSON.parse(localStorage.getItem('cave-navigator')) || {}; } catch { return {}; } }, // missions have come and gone: progress saved before that is counted the way the game will count it
    reached = s => { const v = s.v || 0; let o = Math.max(1, s.open || 1); if (v < 6) o = o > 11 ? 10 : o > 7 ? o - 2 : o > 3 ? o - 1 : o; if (v < 7 && o > 3) o++; return v < 8 ? Math.min(10, o) : o; }, cat = s => s.bonus || ((s.v || 0) < 8 && ((s.v || 0) < 7 ? reached(s) > 9 : s.open > 9)), label = i => i === END ? 'endless' : DATA[i][1], link = i => 'play/?mission=' + (i === END ? 'endless' : i + 1);
  const jewel = (s, i) => { const v = s.v || 0; let n = i + 1; if (i === END || (v < 8 && n === 10) || (v < 7 && n === 4)) return false; if (v < 8 && n === 11) n = 10; if (v < 7 && n > 4) n--; return !!s.jewels?.[n]; }; // counted from 1, and moved with the missions
  function offer() {
    const s = saved(), open = reached(s), next = Math.min(open, DATA.length) - 1, ready = i => i < open || i === END || (i === CAT && cat(s)), on = ready(now), to = on ? now : next;
    buttons.forEach((b, i) => { b.classList.toggle('shut', !ready(i)); b.setAttribute('aria-label', `${i === END ? 'Endless mode' : (i === CAT ? 'Bonus, ' : '') + DATA[i][1]}${!ready(i) ? ', locked' : i === END ? '' : jewel(s, i) ? ', jewel found' : ', jewel not found'}`); b.classList.toggle('found', jewel(s, i)); });
    $('jewels').textContent = `${DATA.filter((d, i) => jewel(s, i)).length} of ${END} jewels found`; $('jewels').classList.toggle('found', DATA.some((d, i) => jewel(s, i))); $('orders').classList.toggle('found', jewel(s, now));
    $('fly').textContent = to === END ? 'Play endless' : on ? 'Play' : 'Continue'; $('fly').setAttribute('aria-label', 'Play ' + label(to)); $('fly').href = link(to); $('lock').textContent = on ? '' : `${label(now)} is locked. Finish ${label(now - 1)} to open it.`;
    $('next').hidden = !(open > 1 && next < END); $('next').textContent = 'Next: ' + label(next);
    for (const a of document.querySelectorAll('.go')) { a.textContent = next === END ? 'Play endless' : open > 1 ? 'Continue' : 'Play the game'; a.href = open > 1 ? link(next) : 'play/'; }
  }
  addEventListener('pageshow', offer); document.addEventListener('visibilitychange', () => { if (!document.hidden) offer(); });

  async function choose(i, still) {
    if (i === now) return; const from = now, mine = ++ask, d = DATA[i]; now = i;
    buttons.forEach((b, j) => j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); buttons.forEach((b, j) => b.firstChild.classList.toggle('now', j === i)); $('mname').textContent = d[1]; $('mbrief').textContent = (small && i === CAT - 1 ? 'Finale. ' : '') + d[3]; offer();
    $('orders').replaceChildren(...(i === END ? [['Goal', 'Fly as far as you can'], ['Your best', saved().far ? saved().far.toLocaleString('en') + ' metres' : 'No run yet']] : [['Primary', d[4]], ['Secondary', d[5]], ['Bonus', d[6]]]).filter(q => q[1]).map(([role, text]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); li.className = role.toLowerCase(); a.textContent = role; b.textContent = text; if (role === 'Bonus') b.insertAdjacentHTML('afterbegin', GEM); li.append(a, b); return li; }));
    let next, last; try { [next, last] = await Promise.all([grab(i), from >= 0 ? grab(from) : null]); } catch { return; } if (mine !== ask) return;
    stage.dataset.light = i === CAT ? 'green' : d[2] ? 'cold' : 'warm'; if (paint && last && !still) { dim = fit(canvas, 1.5); load(0, last); load(1, next); k = 0; } img.src = next.src; img.alt = d[7]; if (!paint || !last || still) img.style.opacity = 1; wake(); grab((i + 1) % DATA.length).catch(() => { });
  }
  buttons.forEach((b, i) => b.onclick = () => { if (i !== now) tell('mission', TUNE_OF[i]); choose(i); });
  stage.addEventListener('keydown', e => { const s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const i = (now + s + DATA.length) % DATA.length; buttons[i].focus({ preventScroll: true }); tell('mission', TUNE_OF[i]); choose(i); });
  choose(Math.min(DATA.length, reached(saved())) - 1, true);
}
