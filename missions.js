// Mission select. Each picture is a real frame of the game; between missions it breaks into dust and the next one gathers.
{
  const $ = id => document.getElementById(id), stage = $('missions'), img = $('shot'), canvas = $('morph');
  const DATA = [ // name, cold, brief, primary, secondary, hidden, what the picture shows
    ['First light', 0, 'A test flight. Follow the light, and get used to my voice.', 'The light at the end', '', '', 'A rocket in a cave of amber dots, close to a ring of light'],
    ['Teeth', 0, 'Again, through the rock this time. Then we begin.', 'The light at the end', '', '', 'A rocket slipping past a great tooth of rock'],
    ['The red one', 0, 'The Courier carries a list of nine names. We would like it back.', 'The Courier', 'The radio mast', 'Walks with the camels.', 'A desert camp at night, with one figure glowing red among the tents'],
    ['Open skies', 1, 'The General signed the first order. The base has been told to expect you. We do not know by whom.', 'The General', 'The generator', 'The General turns sixty today.', 'A rocket low over an airbase, with guards raising the alarm'],
    ['The forty-first floor', 0, 'The Broker paid for the war twice, once on each side.', 'The Broker', 'The power house', 'Watches from a rooftop.', 'A rocket heading for one lit window high in a tower'],
    ['The vent', 1, 'The Minister has locked every door in the building. Nobody has locked the air.', 'The Minister', 'Two alarm boxes', 'One more, which only Focus will show.', 'A rocket inside a square metal duct, with a red alarm box ahead'],
    ['Three red cars', 0, 'The Judge has ruled that none of this happened. One red car holds the Judge. Two hold red lamps.', 'The Judge', 'The radio truck', 'A request for more request forms.', 'A rocket chasing a line of red cars under a huge moon'],
    ['The night train', 1, 'The Witness is taking a story to the border. Do not ask what the story is.', 'The Witness', 'The signal car', 'Rides on the roof, near the engine.', 'A rocket following a train across blue hills under the moon'],
    ['The summit', 0, 'Tonight they will name the voice that guides you. They must not finish the sentence.', 'The Chairman', 'The Treasurer', 'Sits among the guests.', 'A rocket over a crowd in a palace court, with three figures glowing red'],
    ['The last name', 1, 'One name is left on the list. You have been listening to it.', 'The great door', 'The generator', 'Four hundred boots. All of them left.', 'A rocket facing a vast door in a mountain, with guards on every side'],
    ['The black cat', 1, 'Take every ring of light. If you dare, go through the eye of the stone.', 'The General\u2019s jaguar', '', '', 'A rocket flying through a jungle at night, straight at a great rolling stone wheel with a hole in its middle'],
    ['Endless', 0, 'One rocket and no last page. A cave, the jungle, hell, and then worlds nobody planned.', '', '', '', 'A rocket flying through a burning tunnel, with lava dripping from the roof'],
  ];
  $('list').innerHTML = DATA.map((d, i) => `<li><button type="button" id="mission-${i + 1}"><i>${i === 11 ? (small ? 'Endless' : '\u221e') : i === 10 && small ? 'Bonus' : i + 1}</i><span>${d[0]}${i === 10 ? ', bonus' : ''}</span></button></li>`).join('');
  const buttons = [...$('list').querySelectorAll('button')], cache = {};
  const grab = i => cache[i] ||= new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = `img/${i + 1}.webp`; });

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
  const saved = () => { try { return JSON.parse(localStorage.getItem('cave-navigator')) || {}; } catch { return {}; } }, label = i => i === 11 ? 'endless' : i === 10 ? 'the bonus' : 'mission ' + (i + 1), link = i => 'play/?mission=' + (i === 11 ? 'endless' : i + 1);
  function offer() {
    const s = saved(), open = Math.max(1, s.open || 1), next = Math.min(open, 12) - 1, ready = i => i < open || i === 11 || (i === 10 && s.bonus), on = ready(now), to = on ? now : next;
    buttons.forEach((b, i) => { b.classList.toggle('shut', !ready(i)); b.setAttribute('aria-label', `${i === 11 ? 'Endless mode' : (i === 10 ? 'Bonus' : 'Mission ' + (i + 1)) + ', ' + DATA[i][0]}${ready(i) ? '' : ', locked'}`); });
    $('fly').textContent = 'Play ' + label(to); $('fly').href = link(to); $('lock').textContent = on ? '' : `${now === 10 ? 'The bonus' : 'Mission ' + (now + 1)} is locked. Finish ${label(now - 1)} to open it.`;
    for (const a of document.querySelectorAll('.go')) { a.textContent = next === 11 ? 'Play endless' : open > 1 ? 'Continue ' + label(next) : 'Play the game'; a.href = open > 1 ? link(next) : 'play/'; }
  }
  addEventListener('pageshow', offer); document.addEventListener('visibilitychange', () => { if (!document.hidden) offer(); });

  async function choose(i, still) {
    if (i === now) return; const from = now, mine = ++ask, d = DATA[i]; now = i;
    buttons.forEach((b, j) => j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); buttons.forEach((b, j) => b.firstChild.classList.toggle('now', j === i)); $('mname').textContent = d[0]; $('mbrief').textContent = d[2]; offer();
    $('orders').replaceChildren(...(i === 11 ? [['Goal', 'Fly as far as you can'], ['Your best', saved().far ? saved().far.toLocaleString('en') + ' metres' : 'No run yet']] : [['Primary', d[3]], ['Secondary', d[4]], ['Hidden', d[5]]]).filter(q => q[1]).map(([role, text]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); li.className = role.toLowerCase(); a.textContent = role; b.textContent = text; li.append(a, b); return li; }));
    let next, last; try { [next, last] = await Promise.all([grab(i), from >= 0 ? grab(from) : null]); } catch { return; } if (mine !== ask) return;
    stage.dataset.light = i === 10 ? 'green' : d[1] ? 'cold' : 'warm'; if (paint && last && !still) { dim = fit(canvas, 1.5); load(0, last); load(1, next); k = 0; } img.src = next.src; img.alt = d[6]; if (!paint || !last || still) img.style.opacity = 1; wake(); grab((i + 1) % DATA.length).catch(() => { });
  }
  buttons.forEach((b, i) => b.onclick = () => { if (i !== now) tell('mission', i + 1); choose(i); });
  stage.addEventListener('keydown', e => { const s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const i = (now + s + DATA.length) % DATA.length; buttons[i].focus({ preventScroll: true }); tell('mission', i + 1); choose(i); });
  choose(Math.min(12, Math.max(1, saved().open || 1)) - 1, true);
}
