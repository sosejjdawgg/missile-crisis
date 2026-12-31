// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com
// Mission select. Each picture is a real frame of the game; between missions it breaks into dust and the next one gathers.
{
  const $ = id => document.getElementById(id), stage = $('missions'), img = $('shot'), canvas = $('morph');
  const DATA = [ // picture, name, light (0 warm, 1 cold, 2 green), brief, primary, secondary, bonus, what the picture shows, delivery
    ['first-light', 'VIRTUAL TRAINING 1', 0, 'Strike the light at the end of the tunnel. Avoid the rocks. The tunnel narrows as you go.', 'The light at the end', '', 'Jewel in a shaft in the roof.', 'A rocket in a cave of amber dots, about to fly through the hole in a rolling stone wheel'],
    ['teeth', 'VIRTUAL TRAINING 2', 0, 'Strike the light at the end of the cave. Avoid the rocks, lasers and heat-seeking missiles.', 'The light at the end', '', 'Jewel in a pit in the floor.', 'A rocket among great teeth of rock, with thin red lasers and small missiles crossing the cave ahead'],
    ['open-skies', 'OPENING HAND', 1, 'Strike the General at the airbase before the plane leaves. Fly low to avoid radar.', 'The General', 'The generator', 'Jewel in the open hangar.', 'A rocket low over an airbase, with one figure glowing gold among red guards', 'Pick up the cake. Drop it at the Morale Tent.'],
    ['home-comforts', 'ACE OF SPADES', 0, 'Chase and strike the Ace of Spades in the cave. Avoid the furniture and grenades.', 'The Ace of Spades', '', 'Jewel in the bath.', 'A rocket chasing a figure glowing gold through a cave, past two red gunmen and a bathtub with a pink jewel floating over it'],
    ['range', 'VIRTUAL TRAINING 3', 2, 'Fly in through the window of each tower, strike the target and fly out the other side.', 'Targets 1, 2 and 3', '', 'Jewel in a tower right of Target 2.', 'A rocket flying low over a green grid towards a tower with one lit window, with blocks drawn in green light on both sides'],
    ['forty-first-floor', 'JACK OF CLUBS', 0, 'Strike the Broker inside the tower. Enter through a window before the shutters close.', 'The Broker', 'The power house', 'Jewel behind an open window above the avenue.', 'A rocket heading for one lit window high in a tower'],
    ['party-crasher', 'QUEEN OF DIAMONDS', 1, 'Destroy the executive\u2019s gold car, or his plane before it gets away. Avoid traffic, guard cars and grenades.', 'The executive\u2019s car or plane', '', 'Jewel in the car park.', 'A rocket low over a city street at night, chasing a gold car, with a red guard car ahead and a red helicopter overhead.'],
    ['vent', 'VIRTUAL TRAINING 4', 1, 'Strike the training target at the end of the vent. Hit both alarm boxes on the way. Avoid the fans.', 'The training target', 'Two alarm boxes', 'Jewel. Hold Focus to see it.', 'A rocket inside a square metal duct, with a red alarm box ahead'],
    ['night-train', 'FULL HOUSE', 1, 'Strike the Witness in the train engine. Destroy the gun car, missile car and signal car first.', 'The Witness', 'The gun, missile and signal cars', 'Jewel hanging from a helicopter.', 'A rocket following a long armed train under the moon'],
    ['summit', 'KING OF HEARTS', 0, 'Strike the Chairman and the Treasurer before they reach the launch terminal.', 'The Chairman', 'The Treasurer', 'Jewel in the palace attic.', 'A rocket over a crowd in a palace court, with one figure glowing gold and one red'],
    ['last-name', 'JOKER', 1, 'Destroy the generator, then the bunker door. Fly in and strike the target inside.', 'The great door', 'The generator', 'Jewel inside the old mine.', 'A rocket facing a vast door in a mountain, with guards on every side', 'Pick up the boots. Drop them at the Quartermaster.'],
    ['last-light', 'HOUSE OF CARDS', 1, 'Drop from orbit. Avoid asteroids, jets and lasers. Enter the bunker and strike the reactor.', 'The reactor', 'Enter the bunker shaft', 'Jewel in the shaft wall, halfway down.', 'A rocket falling from space towards clouds, with red jets ahead, red lasers cutting past it and the moon over the edge of the world'],
    ['tyne', 'THE TYNE', 1, 'A race down the Tyne through all seven bridges, round the barge at the bend, and back by another way. Every gate you miss costs three seconds.', 'Round the barge and back', '', 'Jewel over the road on the Tyne Bridge.', 'A rocket racing low over a river at night towards a great arched bridge drawn in dots of light'],
    ['black-cat', 'BLACKJACK', 1, 'Chase the black jaguar through the jungle. Strike before it crosses the river.', 'The black jaguar', '', 'Jewel in a hollow beside the path.', 'A rocket flying through a jungle at night, straight at a great rolling stone wheel with a hole in its middle'],
    ['endless', 'Endless', 0, 'Fly as far as you can. You have one rocket, and the world keeps changing.', '', '', '', 'A rocket flying through a burning tunnel, with lava dripping from the roof'],
  ], END = DATA.length - 1, CAT = END - 1, RACE = CAT - 1, num = i => i === RACE ? CAT + 1 : i === CAT ? CAT : i + 1, // the race is shown before the jaguar, but the game counts it last
    BONUS = { [RACE]: 'Bonus 1', [CAT]: 'Bonus 2' }, TUNE_OF = [1, 2, 4, 11, 5, 5, 11, 6, 8, 9, 10, 12, 6, 11, 1]; // the music keeps its own numbers
  const GEM = '<svg class="gem" viewBox="0 0 9 12" aria-hidden="true"><path d="M4.5.7 8.4 6 4.5 11.3.6 6z"/></svg>'; // the same mark as in the game
  $('list').innerHTML = DATA.map((d, i) => `<li><button type="button" id="mission-${i === END ? 'endless' : num(i)}"><i>${i === END ? (small ? 'Endless' : '\u221e') : BONUS[i] ? (small ? BONUS[i] : 'B' + (i - RACE + 1)) : i + 1}</i><span>${d[1]}${BONUS[i] ? ', ' + BONUS[i].toLowerCase() : i === RACE - 1 ? ' (Finale)' : ''}</span>${i === END ? '' : GEM}</button></li>`).join('');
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
    reached = s => { const v = s.v || 0; let o = Math.max(1, s.open || 1); if (v < 6) o = o > 11 ? 10 : o > 7 ? o - 2 : o > 3 ? o - 1 : o; if (v < 7 && o > 3) o++; if (v < 8) o = Math.min(10, o); if (v < 9 && o > 4) o++; if (v < 10 && o === 5) o = 6; return v < 11 && o > 4 ? o + 1 : o; }, label = i => i === END ? 'endless' : DATA[i][1], link = i => 'play/?mission=' + (i === END ? 'endless' : num(i));
  const jewel = (s, i) => { const v = s.v || 0; let n = num(i); if (v < 11) { if (n === 5 || i === RACE) return false; if (n > 5) n--; } if (v < 10 && (n === 5 || n === 6)) n = 11 - n; if (i === END || (v < 9 && n === 5)) return false; if (v < 9 && n > 5) n--; if ((v < 8 && n === 10) || (v < 7 && n === 4)) return false; if (v < 8 && n === 11) n = 10; if (v < 7 && n > 4) n--; return !!s.jewels?.[n]; }; // counted from 1, and moved with the missions
  function offer() {
    const s = saved(), open = reached(s), next = open > CAT ? END : open === CAT ? CAT : open - 1, ready = i => i === END || i === RACE || num(i) <= open, on = ready(now), to = on ? now : next;
    buttons.forEach((b, i) => { b.classList.toggle('shut', !ready(i)); b.setAttribute('aria-label', `${i === END ? 'Endless mode' : (BONUS[i] ? BONUS[i] + ', ' : '') + DATA[i][1]}${!ready(i) ? ', locked' : i === END ? '' : jewel(s, i) ? ', jewel found' : ', jewel not found'}`); b.classList.toggle('found', jewel(s, i)); });
    $('jewels').textContent = `${DATA.filter((d, i) => jewel(s, i)).length} of ${END} jewels found`; $('jewels').classList.toggle('found', DATA.some((d, i) => jewel(s, i))); $('orders').classList.toggle('found', jewel(s, now));
    $('fly').textContent = to === END ? 'Play endless' : on ? 'Play' : 'Continue'; $('fly').setAttribute('aria-label', 'Play ' + label(to)); $('fly').href = link(to); $('lock').textContent = on ? '' : `${label(now)} is locked. ${now === CAT ? 'Complete every main mission' : 'Finish ' + label(now - 1)} to open it.`;
    $('next').hidden = !(open > 1 && next < END); $('next').textContent = 'Next: ' + label(next);
    for (const a of document.querySelectorAll('.go')) { a.textContent = next === END ? 'Play endless' : open > 1 ? 'Continue' : 'Play the game'; a.href = open > 1 ? link(next) : 'play/'; }
  }
  addEventListener('pageshow', offer); document.addEventListener('visibilitychange', () => { if (!document.hidden) offer(); });

  async function choose(i, still) {
    if (i === now) return; const from = now, mine = ++ask, d = DATA[i]; now = i;
    buttons.forEach((b, j) => j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); buttons.forEach((b, j) => b.firstChild.classList.toggle('now', j === i)); $('mname').textContent = d[1]; $('mbrief').textContent = (small && i === RACE - 1 ? 'Finale. ' : '') + d[3]; offer();
    $('orders').replaceChildren(...(i === END ? [['Goal', 'Fly as far as you can'], ['Your best', saved().far ? saved().far.toLocaleString('en') + ' metres' : 'No run yet']] : [['Primary', d[4]], ['Secondary', d[5]], ['Delivery', d[8]], ['Bonus', d[6]]]).filter(q => q[1]).map(([role, text]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); li.className = role.toLowerCase(); a.textContent = role; b.textContent = text; if (role === 'Bonus') b.insertAdjacentHTML('afterbegin', GEM); li.append(a, b); return li; }));
    let next, last; try { [next, last] = await Promise.all([grab(i), from >= 0 ? grab(from) : null]); } catch { return; } if (mine !== ask) return;
    stage.dataset.light = i === CAT ? 'green' : ['warm', 'cold', 'green'][d[2]]; if (paint && last && !still) { dim = fit(canvas, 1.5); load(0, last); load(1, next); k = 0; } img.src = next.src; img.alt = d[7]; if (!paint || !last || still) img.style.opacity = 1; wake(); grab((i + 1) % DATA.length).catch(() => { });
  }
  buttons.forEach((b, i) => b.onclick = () => { if (i !== now) tell('mission', TUNE_OF[i]); choose(i); });
  stage.addEventListener('keydown', e => { const s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const i = (now + s + DATA.length) % DATA.length; buttons[i].focus({ preventScroll: true }); tell('mission', TUNE_OF[i]); choose(i); });
  { const o = reached(saved()); choose(o > CAT ? END : o === CAT ? CAT : o - 1, true); }
}
