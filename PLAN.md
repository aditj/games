# Game Night: overnight plan

Feedback from the group, and what happens to each piece. One agent per piece, each on its own branch.

| # | Feedback | Branch | Port | Owns |
|---|---|---|---|---|
| 1 | Every game's timings and rules can be changed | settings | 8101 | `modes/{mafia,scribble,fuse,ship,gallery,heist}.py`, `game.py`, `web/settings.js`, ICE in `modes/__init__.py` |
| 2 | Much better visuals | visuals | 8102 | `web/lib.js`, new `web/fx.js`, `web/ice.js`, `web/games/{mafia,scribble,fuse,ship,gallery,heist}.js`, the "events" and "drawing" parts of `web/screen.html` |
| 3 | Camera games are buggy; better tracking, less battery, easier | camera | 8103 | `modes/motion.py`, `web/motion.js`, `web/games/{bowl,hurdle,dance,fruit}.js` |
| 4 | A couple of 18+ games | adult | 8104 | new files only |
| 5 | A couple of mystery games | mystery | 8105 | new files only |
| 6 | A personal quiz game | quiz | 8106 | new files only |
| 7 | Simpler overall; kick the worst name | simple | 8107 | `web/screen.html` (CSS, markup, side panels), `web/play.html`, `server.py`, `Hub` in `modes/__init__.py` |

Then: merge, full tests, GPT-6.3-Astra review through Codex, fixes, a browser play-through of every game, handover.

Not touched: the live server and its folder. Going live needs a restart, which changes the link, so that waits for a yes.
