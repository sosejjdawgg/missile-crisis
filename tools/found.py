#!/usr/bin/env python3
# Missile Crisis. © 2026 James Scott. All rights reserved. Not open source: may not be copied, modified, redistributed or reused without written permission.
"""Keeps what search engines read in step with missions.js: the written mission list in index.html, and sitemap.xml. Run before tools/stamp.py."""
import datetime, html, json, pathlib, re, subprocess
root = pathlib.Path(__file__).resolve().parent.parent; site = 'https://sosejjdawgg.github.io/missile-crisis/'
src = (root / 'missions.js').read_text(); rows = re.search(r'const DATA = (\[.*?\n  \]), END', src, re.S)[1]
data = json.loads(subprocess.run(['node', '-e', f'console.log(JSON.stringify({rows}))'], capture_output=True, text=True, check=True).stdout)
page = root / 'index.html'; items = ''.join(f'<li>{html.escape(d[1])}. {html.escape(d[3])}</li>' for d in data)
s, n = re.subn(r'<ol id="list">.*?</ol>', lambda m: f'<ol id="list">{items}</ol>', page.read_text(), count=1, flags=re.S); assert n == 1
page.write_text(s)
day = datetime.date.today().isoformat()
(root / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{site}{p}</loc><lastmod>{day}</lastmod></url>\n' for p in ('', 'play/')) + '</urlset>\n')
