# Game Night

Sixteen party games for one room: a big screen everyone watches, and phones as the controllers. Made for about five people. Nothing to install on the phones.

| | Games |
|---|---|
| Action | Thin Ice, Hot Fuse, Ship Happens, Lights Out |
| Mind games | Mafia, Foul Play, Bad Alibi, Hot Seat |
| Drawing | Scribble, Fraud Gallery |
| Camera (move your body) | Bowling, Hop & Duck, Dance-off, Fruit Fight |
| 18+ (innuendo only, hidden until switched on) | Room Full of Sinners, Scandal Sheets |

## Run it

You need [uv](https://docs.astral.sh/uv/).

```bash
uv run server.py
```

Open http://localhost:8080 on the big screen. Phones on the same Wi-Fi scan the QR code.

If the phones can't reach the computer over Wi-Fi, `uv run server.py --tunnel` makes a temporary public link (needs `cloudflared`). Anyone with that link can join.

The camera games use a webcam on the big-screen computer. Tracking runs in the browser and the video never leaves that computer.

## Change it

Every game has settings in the lobby. To add a game, add `modes/<id>.py` and `web/games/<id>.js`; [CONTRACT.md](CONTRACT.md) explains how.

```bash
uv run test_modes.py
```

Body tracking is Google's [MediaPipe](https://github.com/google-ai-edge/mediapipe), included in `web/vendor/` under its own Apache 2.0 license.
