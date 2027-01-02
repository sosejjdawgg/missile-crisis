# Missile Crisis

A 3D missile guiding game drawn entirely in dots of light. Twelve missions, three missions over Newcastle, a jungle chase after a jaguar, then an endless run through worlds that are never the same twice.

**Open beta. © 2026 James Scott. All rights reserved. Except where credited, the game, code, artwork, music, characters and videos may not be copied, modified, redistributed or reused without written permission.**

**Play it: https://sosejjdawgg.github.io/missile-crisis/**

## What is here

| Path | What it is |
|---|---|
| `index.html`, `site.css`, `*.js`, `img/` | The website. The cave, the pilots, Newcastle, the jaguar and the music on it run on the game's own code. |
| `play/` | The game. |

There is no build step. Serve the folder with any static server, such as `python3 -m http.server`, and open it. The game needs WebGL 2.

## Controls

- **Steer:** drag anywhere, or use the arrows or W A S D
- **Focus:** hold the button, or Space
- **Boost:** tap the button, or Shift

## Publishing a change

Run `python3 tools/found.py`, then `python3 tools/stamp.py`, before each commit. The first keeps the mission list and site map that search engines read up to date. It gives every script and style sheet an address that changes with its content, so visitors never mix old and new files, and open pages refresh themselves.

## Copyright and licence

Missile Crisis is an open beta build. The game belongs to James Scott. The code is public so that the game can be played and tested, but it is not open source: see [LICENSE](LICENSE). Third-party material is listed in [NOTICE.md](NOTICE.md).

Contact: jamscoot22@gmail.com
