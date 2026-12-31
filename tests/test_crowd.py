"""Find Fenwick: the crowds, the rules, every setting, and people coming and going.  Run: uv run tests/test_crowd.py"""

import itertools
import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game
from modes import CARDS, Hub
from modes import crowd as cr

DT = 1 / 20
NAMES = ["Ann", "Bob", "Cleo", "Dev", "Eve", "Fay", "Gus", "Hal"]


def setup(n, opts=None, seed=1):
    g = Game(seed=seed)
    g.kicks = []
    ps = [g.add_player(x) for x in NAMES[:n]]
    hub = Hub(g)
    hub.select("crowd")
    hub.chosen["crowd"] = opts or {}
    hub.start()
    m = hub.active
    assert m and m.id == "crowd"
    return hub, m, ps


def views(hub, ps):
    """Everything the pages are sent, which must be plain JSON and must not give him away."""
    m, out = hub.active, [hub.screen_state(), *(hub.phone_state(p) for p in ps)]
    json.dumps(out)
    if not m.over:
        for v in out:
            assert ("spot" in v) == (m.phase == "reveal")
        hidden = {"answer", "kin", "i", "target"}
        assert not any(hidden & set(v) for v in out)
    return out


def to(hub, phase, limit=200):
    for _ in range(round(limit / DT)):
        if hub.active.over or hub.active.phase == phase:
            return
        hub.step(DT)
    raise AssertionError(f"never got to {phase}")


def tap(hub, p, i=None, **more):
    m = hub.active
    x, y = m.scene["folk"][m.answer["i"] if i is None else i][:2]
    hub.on_msg(p, {"t": "tap", "x": x, "y": y - round(42 * m.scene["size"]), "n": m.round, **more})


def stranger(m, kin=False):
    return next(i for i in range(len(m.scene["folk"])) if i != m.answer["i"] and (i in m.answer["kin"]) == kin)


def crowds():
    count, slow, near = 0, 0, []
    for (place, crowd, kin), level in itertools.product(itertools.product(cr.SCENES, cr.CROWD, cr.KIN), (0, .25, .5, .75, 1)):
        for seed in range(8):
            t = time.perf_counter()
            scene, answer = cr.build(random.Random(f"{place}{crowd}{kin}{level}{seed}"), place, level, crowd, kin)
            slow = max(slow, time.perf_counter() - t)
            count += 1
            folk, s, him = scene["folk"], scene["size"], scene["folk"][answer["i"]]
            f, w, tall = him[2:8], cr.BODY_W * s, cr.BODY_H * s
            assert f == answer["look"][:6] and him[8:13] == answer["look"][6:11] and f[0], "the poster matches him"
            # Only one of him, and nobody who differs just by red against green
            others = [p for p in folk if p is not him]
            assert not any(cr.same_to_some(p[2:8], f) for p in others)
            assert all(not (p[4] == cr.RED and p[5] == cr.STRIPY) for p in folk)
            # In view from hat to toes: nobody and nothing drawn after him touches him
            assert w / 2 < him[0] < cr.W - w / 2 and tall < him[1] < cr.H
            for p in others:
                assert not (p[1] >= him[1] and abs(p[0] - him[0]) < w and p[1] - tall < him[1]), "someone is in the way"
            for k, x, y in scene["props"]:
                pw, ph = cr.PROPS[k]
                assert not (y >= him[1] and abs(x - him[0]) < (pw + w) / 2 and y - ph < him[1]), f"a {k} is in the way"
            # Everyone else's face and chest are in view too, so nobody has to guess
            for p, q in itertools.combinations(folk, 2):
                assert abs(p[0] - q[0]) >= w or abs(p[1] - q[1]) >= cr.BUST * s
            # A tap anywhere on him counts; a tap on anyone else's middle is theirs
            for dx, dy in itertools.product((-.48, 0, .48), (.03, .5, .97)):
                assert cr.who(scene, him[0] + dx * w, him[1] - dy * tall) == answer["i"]
            assert all(cr.who(scene, p[0], p[1] - tall / 2) == i for i, p in enumerate(folk))
            low, high = cr.CROWD[crowd][0]
            assert len(folk) >= .85 * (low + (high - low) * level)
            cousins = [folk[i] for i in answer["kin"]]
            assert len(cousins) >= .8 * cr.KIN[kin][0] and answer["i"] not in answer["kin"]
            near.append((level, min(len(cr.differ(p[2:8], f)) for p in cousins)))
            # What's sent has no field for him, and he isn't at a special place in the list
            assert set(scene) == {"place", "size", "props", "folk"} and all(len(p) == 14 for p in folk)
            assert [p[1] for p in folk] == sorted(p[1] for p in folk)
            assert len(json.dumps(scene)) < 20000 and len(cr.words(f)) == 4 and all(cr.words(f))
    assert min(k for l, k in near if l == 0) == 2 and min(k for l, k in near if l == 1) == 1, "it gets harder"
    assert slow < .1, slow
    print(f"crowds: {count}, he's always unique and in full view, slowest took {slow * 1000:.0f} ms")


def rules():
    hub, m, (a, b, c) = setup(3)
    assert m.phase == "look" and list(m.art) == [m.scene_id]
    tap(hub, a)
    assert not m.found, "no tapping before the off"
    to(hub, "hunt")
    m.room.events.clear()
    tap(hub, a, stranger(m, kin=True))
    assert "cousin" in m.notes[a.id] and a.id in m.locks and (a.id, "hit") in m.buzz
    assert [e["k"] for e in m.room.events] == ["miss"]
    tap(hub, a)
    assert not m.found, "locked out for a moment"
    tap(hub, b, stranger(m))
    assert "stranger" in m.notes[b.id]
    for _ in range(round(3.1 / DT)):
        hub.step(DT)
    assert not m.locks
    tap(hub, a, n=m.round + 1)
    assert not m.found, "a late tap from another round doesn't count"
    empty = next((x, y) for x in range(0, 1600, 20) for y in range(0, 1000, 20) if cr.who(m.scene, x, y) is None)
    hub.on_msg(a, {"t": "tap", "x": empty[0], "y": empty[1], "n": m.round})
    assert a.id not in m.locks and "Nobody" in m.notes[a.id], "missing everybody is free"
    m.room.events.clear()
    tap(hub, a)
    assert a.id in m.found and all(set(e) == {"k", "id", "first"} for e in m.room.events), "never say where"
    views(hub, [a, b, c])
    first = m.gain[a.id]
    for _ in range(round(10 / DT)):
        hub.step(DT)
    tap(hub, a)
    tap(hub, b)
    assert m.phase == "hunt" and 100 <= m.gain[b.id] < first - 100, "faster is better"
    hub.step(DT)
    assert m.timer <= cr.LAST and m.hurry, "the last one looking gets 15 seconds"
    tap(hub, c)
    assert m.gain[c.id] <= m.gain[b.id]
    hub.step(DT)
    assert m.phase == "reveal" and hub.phone_state(a)["spot"] == m.scene["folk"][m.answer["i"]][:2]
    assert m.scores == m.gain
    old = m.scene_id
    to(hub, "look")
    assert m.round == 2 and list(m.art) == [m.scene_id] != [old]
    print("rules: fine")


def junk():
    hub, m, ps = setup(2)
    for phase in ("look", "hunt", "reveal"):
        to(hub, phase)
        before = dict(m.found)
        for bad in (None, "x", [], {}, float("nan"), float("inf"), -5, 10 ** 30, True):
            for key in ("x", "y", "n"):
                try:                    # the server ignores just these errors
                    hub.on_msg(ps[0], {"t": "tap", "x": 0, "y": 0, "n": m.round, key: bad})
                except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                    pass
        for d in ({}, {"t": None}, {"t": []}, {"t": "tap"}, {"t": "d"}, {"t": "guess", "w": "x"}):
            try:
                hub.on_msg(ps[1], d)
            except (KeyError, TypeError, ValueError):
                pass
        hub.step(DT)
        views(hub, ps)
        assert m.found == before
    print("junk: ignored")


def play(n, opts, seed, skill=.02):
    hub, m, ps = setup(n, opts, seed)
    rng, seconds, places = random.Random(seed), 0, []
    while not m.over:
        hub.step(DT)
        seconds += DT
        assert seconds < 1200
        if m.phase == "look" and len(places) < m.round:
            places.append(m.scene["place"])
        if m.phase == "hunt":
            for p in ps:
                if rng.random() < skill:
                    tap(hub, p, None if rng.random() < .4 else rng.randrange(len(m.scene["folk"])))
        if rng.random() < .02 or m.dirty and rng.random() < .1:
            views(hub, ps)
        m.dirty = False
        m.room.events.clear()
        m.buzz.clear()
    views(hub, ps)
    return m, seconds, places


def settings():
    card = CARDS["crowd"]
    assert card["group"] == "quick" and card["best"] == [2, 8] and len(card["steps"]) == 3
    assert len(card["tag"].split()) <= 5 and 3 <= len(card["settings"]) <= 5
    keys, n = [s["key"] for s in card["settings"]], 0
    for combo in itertools.product(*(s["choices"] for s in card["settings"])):
        opts, n = dict(zip(keys, combo)), n + 1
        m, seconds, places = play(2 + n % 7, opts, n, .05)
        assert m.opt == opts and m.round == opts["rounds"]
        assert seconds < opts["rounds"] * (cr.LOOK + opts["time"] + cr.REVEAL + 1)
        assert len(set(places[:5])) == min(5, len(places)), "a new place every round"
        assert sum(m.scores.values()) > 0 and "Fenwick" not in m.result["title"]
    print(f"settings: all {n} combinations play to the end")
    for lock in (2, 3, 5):
        hub, m, ps = setup(2, {"lock": lock})
        to(hub, "hunt")
        tap(hub, ps[0], stranger(m))
        assert hub.phone_state(ps[0])["lock"] == lock


def sizes():
    for n in range(2, 9):
        times = [play(n, {}, seed, .004)[1] for seed in range(3)]
        print(f"  {n} players: {min(times):.0f}-{max(times):.0f}s")


def people():
    # Nobody touches their phone: two rounds, then it gives up.
    hub, m, ps = setup(4)
    seconds = 0
    while not m.over:
        hub.step(DT)
        seconds += DT
    assert m.round == 2 and "got away" in m.result["title"] and seconds < 160
    # The only one still looking drops out: a blip is forgiven, then we stop waiting.
    hub, m, (a, b) = setup(2)
    to(hub, "hunt")
    tap(hub, a)
    b.connected = False
    for _ in range(round(2 / DT)):
        hub.step(DT)
    assert m.phase == "hunt"
    b.connected = True
    hub.step(DT)
    v = hub.phone_state(b)
    assert v["in"] and v["got"] is None and v["scene"] == m.scene_id and m.scene_id in m.art, "back in the same hunt"
    b.connected = False
    for _ in range(round(4.2 / DT)):
        hub.step(DT)
    assert m.phase == "reveal"
    # Someone who found him, left and came back still has their find.
    b.connected = True
    to(hub, "look")
    to(hub, "hunt")
    tap(hub, b)
    b.connected = False
    hub.step(DT)
    b.connected = True
    assert hub.phone_state(b)["got"] is not None and m.gain[b.id] > 0
    # Everybody's gone: it still ends by itself.
    a.connected = b.connected = False
    for _ in range(round(400 / DT)):
        if m.over:
            break
        hub.step(DT)
    assert m.over and len(m.result["rows"]) == 2
    # A wait after a wrong tap is still there after a refresh.
    hub, m, (a, b) = setup(2)
    to(hub, "hunt")
    tap(hub, a, stranger(m))
    a.connected = False
    hub.step(DT)
    a.connected = True
    assert hub.phone_state(a)["lock"] > 2
    # Someone new turns up in the middle: they watch, and can't touch it.
    new = m.room.add_player("Zed")
    assert hub.phone_state(new)["in"] is False
    tap(hub, new)
    assert not m.found
    print("dropouts, rejoining, nobody there: fine")


if __name__ == "__main__":
    t = time.time()
    crowds()
    rules()
    junk()
    settings()
    sizes()
    people()
    print(f"\nFind Fenwick is fine ({time.time() - t:.0f}s)")
