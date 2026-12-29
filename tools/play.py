#!/usr/bin/env python3
"""Turns the game's own index.html (first argument) into play/index.html."""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent; g = pathlib.Path(sys.argv[1]).read_text()
d = 'Guide one rocket through the dark. A 3D missile game drawn entirely in dots of light, playable in the browser.'
g, n = re.subn(r'<meta name="claude:search".*?>', f'<meta name="description" content="{d}">\n<link rel="icon" href="../icon.svg" type="image/svg+xml">', g, count=1, flags=re.S); assert n == 1
g = g.replace('<title>', '<script src="../fresh.js"></script>\n<title>', 1); assert 'fresh.js' in g
extra = ''
if '?mission' not in (root / 'play/game.js').read_text() and "'mission'" not in (root / 'play/game.js').read_text():  # until the game reads the address itself
    extra += """<script>{ const n = +new URLSearchParams(location.search).get('mission'); let s = {}; try { s = JSON.parse(localStorage.getItem('cave-navigator')) || {}; } catch { } if (n && n <= 11 && n <= (s.open || 1)) try { caveNavigator.brief(n); } catch { } }</script>\n"""
i = g.rindex('<script src="game.js"></script>') + len('<script src="game.js"></script>'); (root / 'play/index.html').write_text(g[:i] + '\n' + extra + g[i:].lstrip('\n'))
