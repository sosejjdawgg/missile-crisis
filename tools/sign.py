#!/usr/bin/env python3
# Missile Crisis. © 2026 James Scott. All rights reserved. Not open source: may not be copied, modified, redistributed or reused without written permission.
"""Makes the website's sign.js from the game's play/sign.js: the same lettering, with this page's parts, on a canvas that travels with the page."""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent; s = re.sub(r'^// Missile Crisis\. ©.*\n', '', (root / 'play/sign.js').read_text())
def sub(a, b):
    global s; assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
a = s.index('const PARTS = ['); b = s.index('];\n', a); logo = re.search(r"\['h1 svg', .*?\}\], \['h1 svg path:last-child', .*?\}\],", s[a:b])[0]
s = s[:a] + f"""const PARTS = [ // what is drawn from dots on this page, and how: depth in pixels, brightness
  {logo} ['h2', {{ kind: 'text', deep: 17, sway: .03 }}], ['dt,h3', {{ kind: 'text', deep: 8, sway: .02 }}],
  ['.main', {{ kind: 'slab', deep: 14, letters: true, face: .3, cut: 14 }}], ['#list i', {{ kind: 'slab', deep: 7, letters: true, face: .26 }}], ['#rebuild,.views>div button', {{ kind: 'slab', deep: 8, face: .24 }}],
""" + s[b:]
sub('{ step: o.step || fine, deep: o.deep });', '{ step: Math.max(1.1, Math.min(2, fs / 18)), deep: Math.min(o.deep, fs * .26), lum: fs < 34 ? 1.25 : 1.05 });')
sub('for (let i = 0; i < face.length; i += 9) { const k = 1 - face[i + 5];', 'if (w < 40) { face.length = 0; walls = []; } // too small for a block: the figure stands alone\n      for (let i = 0; i < face.length; i += 9) { const k = 1 - face[i + 5];')
sub('if (!b.width) continue; const inIntro', 'if (!b.width) continue; if (b.bottom < -40 || b.top > this.view + 40) { it.born = t; continue; } const inIntro')
sub('gl.uniform4f(u.uBox, b.left, b.top,', 'gl.uniform4f(u.uBox, b.left, b.top + this.off,')
sub(': P); gl.bindVertexArray', ": this.lights[e.closest('[data-light]')?.dataset.light || 'warm']); gl.bindVertexArray")
sub('dim = e.disabled ? .45', "dim = e.parentElement.classList.contains('shut') ? .5 : e.disabled ? .45")
(root / 'sign.js').write_text("// Missile Crisis. © 2026 James Scott. All rights reserved. May not be copied, modified, redistributed or reused without written permission. See LICENSE. Contact: jamscoot22@gmail.com\n// Made from the game's play/sign.js by tools/sign.py.\n" + s)
