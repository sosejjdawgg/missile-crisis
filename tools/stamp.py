#!/usr/bin/env python3
# Missile Crisis. © 2026 James Scott. All rights reserved. Not open source: may not be copied, modified, redistributed or reused without written permission.
"""Run before every commit. Gives each script and style sheet an address that changes with its content, and writes version.txt."""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
sha = lambda b: hashlib.sha256(b).hexdigest()[:8]
mark = lambda f: sha(b''.join(g.read_bytes() for g in [f, *(sorted(f.parent.glob(f.stem + '-*.js')) if f.name in ('tyne.js', 'pilot.js') else [])]))  # these two pass their address on to the files named after them, so it changes when any of those does
pages = [root / 'index.html', root / 'legal.html', root / 'play/index.html']
clean = {p: re.sub(r'\n<meta name="version"[^>]*>', '', re.sub(r'\?v=\w{8}"', '"', p.read_text())) for p in pages}
files = sorted(f for d in ('.', 'play', 'img') for f in (root / d).glob('*') if f.suffix in ('.js', '.css', '.webp', '.svg', '.jpg'))
version = sha(b''.join(f.read_bytes() for f in files) + ''.join(clean.values()).encode())
for p, s in clean.items():
    s = re.sub(r'(<script src|<link rel="stylesheet" href|<img[^>]*? src)="(?!https?:)([^"]+)"', lambda m: f'{m[1]}="{m[2]}?v={mark(p.parent / m[2])}"', s)
    s = re.sub(r'(<meta charset="?utf-8"?>)', rf'\1\n<meta name="version" content="{version}">', s, count=1, flags=re.I); assert 'name="version"' in s
    p.write_text(s)
(root / 'version.txt').write_text(version + '\n'); print(version)
