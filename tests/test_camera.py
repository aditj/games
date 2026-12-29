"""Camera games: body tracking on pretend people, setup rules and turns.   uv run tests/test_camera.py [--browser]

--browser also plays all four games in headless Chrome (about 4 minutes). No real camera is ever used.
"""
import itertools, json, os, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))
from game import Game
from modes import MODES, Hub

CAMERA = ("bowl", "hurdle", "dance", "fruit")


def tracking():
    node = shutil.which("node")
    if not node:
        return print("node isn't installed: tracking tests skipped")
    print(subprocess.run([node, "tests/camera_checks.mjs"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip())
    out = subprocess.run([node, "tests/camera_eval.mjs"], cwd=ROOT, env={**os.environ, "JSON": "1"}, check=True, capture_output=True, text=True).stdout
    for name, nights in json.loads(out)["new"].items():
        caught, real, fake = (sum(v[i] for v in nights.values()) for i in range(3)) if "jitter" not in name else (0, 0, 0)
        if real:
            assert caught / real > .9, (name, nights)
        most = {"bowl: other arm moves": 25, "hop: walking, seen as ducks": 16, "fruit: slashes": 20}.get(name, 6)
        assert fake <= most, (name, nights)
    print("tracking: moves caught, others ignored, people kept apart, at 15 and 30 fps")


def start(mode, n, **opts):
    room = Game(seed=1)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    for p in ps:
        p.connected = True
    hub = Hub(room)
    for k, v in opts.items():
        hub.set_option(mode, k, v)
    hub.select(mode)
    hub.start()
    hub.on_screen(1, {"k": "cam"})
    return hub, hub.active, ps


def turns():
    for mode in CAMERA:
        settings = MODES[mode].SETTINGS
        assert 3 <= len(settings) <= 5
        for values in itertools.product(*(s["choices"] for s in settings)):
            opts = {s["key"]: v for s, v in zip(settings, values)}
            hub, m, ps = start(mode, 5, **opts)
            assert m.opt == opts and m.screen()["opt"] == opts
            seen = []
            while not m.over:
                assert 1 <= len(m.up) <= opts.get("together", 1)
                seen += m.up
                hub.on_screen(1, {"k": "go", "rev": m.rev})
                hub.on_screen(1, {"k": "done", "rev": m.rev, "turn": m.turn, "scores": {str(p.id): 3 for p in m.up}})
                while m.phase == "rest" and not m.over:
                    hub.step(.5)
            assert len(seen) == 5 * opts.get("rounds", 1)
    hub, m, ps = start("fruit", 2)
    old = m.rev
    hub.on_msg(m.up[0], {"t": "skip"})
    hub.on_screen(1, {"k": "go", "rev": old})
    assert m.phase == "place" and len(m.up) == 1, "a start meant for the old line-up is ignored"
    hub.on_screen(1, {"k": "go", "rev": m.rev})
    for want in ("place", "place", "play"):             # the phone may restart a turn twice
        hub.on_msg(m.up[0], {"t": "again"})
        assert m.phase == want
        hub.on_screen(1, {"k": "go", "rev": m.rev})
    hub.on_screen(1, {"k": "again", "rev": m.rev})
    assert m.phase == "place" and not any(m.scores.values())
    hub, m, ps = start("dance", 3)
    hub.on_screen(1, {"k": "without", "rev": m.rev, "ids": [m.up[0].id, "x", None]})
    assert len(m.up) == 2 and m.phase == "place"
    hub.on_screen(1, {"k": "without", "rev": m.rev, "ids": [p.id for p in m.up]})
    assert m.phase == "rest", "nobody left: on to the next turn"
    hub, m, ps = start("bowl", 2)
    hub.on_screen(1, {"k": "go", "rev": m.rev})
    hub.on_msg(m.up[0], {"t": "skip"})
    assert m.phase == "rest", "a bowler can skip mid-turn from their phone"
    print("turns: every setting, late messages, restarts and leaving people out")


if __name__ == "__main__":
    turns()
    tracking()
    if "--browser" in sys.argv:
        subprocess.run([sys.executable, "tests/camera_play.py"], cwd=ROOT, check=True)
    print("all good")
