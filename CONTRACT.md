# How this code fits together

Five friends in one room, one big screen (a laptop browser on a TV or projector), phones as controllers.

- Server: `server.py` (aiohttp, 60 Hz loop), `game.py` (Thin Ice), `modes/` (every other game). The server is the only authority.
- **Adding a game = adding files.** `modes/<id>.py` with a `Mode` subclass (found automatically) and `web/games/<id>.js`
  exporting `screen(root, api)` and `phone(root, api)`, each returning `{update(state), event(e), stop()}`. Read `modes/scribble.py`
  and `web/games/scribble.js` first: they are the best example.
- `Mode` attributes: `id icon name tag how min_players bots_ok motion adult order SETTINGS`. `tag` is 5 words or fewer, `how` 2 short sentences.
- Settings: `SETTINGS = (setting("draw", "Drawing time", (45, 75, 120), 75, "s"), ...)`, read as `self.opt["draw"]`. Changeable in the
  lobby, saved to `settings.json`. 3 to 5 per game, plain labels, defaults that make a good game for five people. Every combination must work.
- `screen()` goes to the big screen that EVERYONE sees; `phone(p)` goes to one player. Secrets go only in `phone(p)`.
- Never use these keys in `screen()` or `phone()`: `t mode over result need ps id name color in`.
- Phone message types taken by the server: `join i d start pick lobby option defaults`. Bad messages must never crash a game.
- End with `self.finish_by_score(unit)` or `self.finish(title, sub, unit)`. Handle players dropping out, rejoining, 2 to 8 players, and nobody responding.
- Player names and typed text are untrusted: build DOM with `h()`/`textContent`, never `innerHTML`.
- Pages may only talk to this Mac (CSP `connect-src 'self'`). No CDNs, no web fonts, no remote images, no new downloads or dependencies.
- Kick someone back to the join page: `self.room.kicks.append((player_id, "reason shown to them"))`.
- Phones: 360 to 430 px wide, thumb-sized buttons, readable at arm's length. Big screen: readable from 3 m, so 1.4vw text at the very least.
- Copy: short, plain, sentence case. Say what to do now. No jargon.

## Working here
- `uv run ...` only, never pip or python directly. Stay in your worktree and commit to your branch. Edit only the files your row in PLAN.md owns;
  if you truly need another file changed, keep it tiny and say so in your report.
- Tests: `uv run test_modes.py` and `uv run test_game.py` must pass. Put new tests in your own `tests/test_<branch>.py`, runnable with `uv run`.
- Run your copy with `uv run server.py --port <your port>`. NEVER touch port 8080 or run `--tunnel`: that is the live game. Kill only processes you started, by PID.
- See it for real: `devtools/shot.py` (private headless Chrome; read its docstring) and `uv run devtools/friends.py PORT N` (scripted players;
  add `devtools/players/<id>.py` for a new game). Look at your screenshots with Read and fix what looks wrong. Save them in `.shots/`.
  Don't use the Browser pane or Claude in Chrome tools: they are shared.
- Commit messages end with: `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
