#!/usr/bin/env python3
# Packs the city of the Newcastle missions into img/town-l.bin and img/town-s.bin, for the demo on the home page. Takes a dump of the game's city.
import base64, json, pathlib, sys
import numpy as np
d = json.load(open(sys.argv[1])); root = pathlib.Path(__file__).resolve().parent.parent; rng = np.random.default_rng(7)
P = np.frombuffer(base64.b64decode(d['P']), 'f4').reshape(-1, 7); S = np.frombuffer(base64.b64decode(d['S']), 'f4').reshape(-1, 10); G = d['G']; K = 40.; X0, X1, Z0, Z1 = d['box']
g = P[:, 6].astype(int); N = P[:, 3:6]; L = np.linalg.norm(N, axis=1); own = L > 1.5; n = N / L[:, None]; sun = np.array([.3, .5, -.81])
light = np.where(own, np.clip((L - 2) * .78 + .05, 0, 1), .05 + .2 * np.clip(n @ sun, 0, 1)); kind = np.array([{'ground': 0, 'b': 1, 's': 2, 'm': 3}[x['k']] for x in G])
# solid walls and roofs, so that what stands behind is hidden
solid = [[] for _ in G]; base = np.zeros(len(G)); top = np.zeros(len(G))
for b in d['B']:
    p, y, h, s = b['p'], b['y'] - 2, b['h'] - .5, solid[b['g']]; base[b['g']] = b['y']; top[b['g']] = b['h']
    for i, a in enumerate(p): e = p[(i + 1) % len(p)]; A, B, C, D = (a[0], y, a[1]), (e[0], y, e[1]), (e[0], h, e[1]), (a[0], h, a[1]); s += [A, B, C, A, C, D]
    for t in b['e']: s += [(p[i][0], h, p[i][1]) for i in t]
for r in S:
    t = r[:9].reshape(3, 3); k = int(r[9]); area = np.linalg.norm(np.cross(t[1] - t[0], t[2] - t[0])) / 2
    if area > (9 if kind[k] == 2 else 1.5): solid[k] += [tuple(q) for q in t]
for k in range(len(G)):
    if kind[k] == 3: base[k] = P[g == k, 1].min() if (g == k).any() else 0
    if kind[k] == 2: base[k] = .4
def pack(name, total):
    dist = np.abs(P[:, 0] + 60); w = np.select([kind[g] == 2, kind[g] == 3, kind[g] == 0], [.75, 1.2, .5], .8) * np.where(own, 1, .35) * np.clip(1.25 - dist / 700, .3, 1) * np.where(P[:, 1] > 1, 1, .6)
    u = rng.random(len(P)) ** (1 / w); pick = np.argsort(-u)[:total]; pick = pick[np.lexsort((rng.random(total), g[pick]))]; q, gg = P[pick], g[pick]
    pts = np.zeros(total, dtype=[('p', '<i2', 3), ('l', 'u1'), ('r', 'u1')]); pts['p'] = np.round(q[:, :3] * K); pts['l'] = np.round(light[pick] * 255); pts['r'] = rng.integers(0, 256, total)
    tri = np.array([v for s in solid for v in s]); tri = np.round(np.clip(tri, -819, 819) * K).astype('<i2'); pad = np.zeros((len(tri), 4), '<i2'); pad[:, :3] = tri
    c = np.bincount(gg, minlength=len(G)); land = np.array(d['land']); W = int((X1 - X0 + 480) / 12) + 1
    head = np.array([total, len(pad), len(G), W, len(land) // W, X0 - 240, Z0 - 240, 12], '<i4'); tab = np.zeros((len(G), 4), '<i4')
    for k, x in enumerate(G): tab[k] = [c[k], len(solid[k]), kind[k] + 8 * x.get('hp', 2), round(base[k] * 100)]
    out = head.tobytes() + tab.tobytes() + pts.tobytes() + pad.tobytes() + np.round(land * 10).astype('<i2').tobytes(); (root / 'img' / name).write_bytes(out); print(name, len(out), 'solid', len(pad), 'by kind', [int(c[kind == j].sum()) for j in range(4)])
pack('town-l.bin', 230000); pack('town-s.bin', 105000)
