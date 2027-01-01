"""Plays Loose Threads start to finish with pretend people.  Run: uv run tests/test_links.py"""

import itertools
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game
from modes import CARDS, Hub, links
from modes.links import BOARDS, GRACE, HOLD, Links, parse

DT = 1 / 20


def start(n=4, seed=1, room=None, **opts):
    if not room:
        room = Game(seed=seed)
        room.kicks = []
        for i in range(n):
            room.add_player(f"P{i}")
    hub = Hub(room)
    hub.chosen["links"] = opts
    hub.select("links")
    hub.start()
    m = hub.active
    assert isinstance(m, Links) and all(m.opt[k] == v for k, v in opts.items())
    m.rng.seed(seed)
    return hub, m, m.ps


def to(hub, phase, limit=600):
    m, t = hub.active, 0
    while m.phase != phase and not m.over:
        hub.step(DT)
        t += DT
        assert t < limit, phase
    return t


def idx(m, g):
    return sorted(m.sets[g])


def tries(hub, p, w):
    hub.on_msg(p, {"t": "try", "n": hub.active.n, "w": w})


def near(m, g, h):
    """Three from g, one from h."""
    return idx(m, g)[:3] + idx(m, h)[:1]


def boards():
    assert len(BOARDS) >= 40
    keys, links_seen = set(), []
    for b in BOARDS:
        assert len(b) == 6 and b[0] in (1, 2, 3)
        groups = parse(b)
        words = [w for _, ws in groups for w in ws]
        assert [len(ws) for _, ws in groups] == [4] * 4 and len({w.lower() for w in words}) == 16, words
        for w in words:
            assert w == w.strip() and 1 <= len(w) <= 14 and all(len(x) <= 10 for x in w.split()), w
        for link, _ in groups:
            assert 3 <= len(link) <= 34, link
        links_seen += [link for link, _ in groups]
        keys.add(frozenset(words))
        # Every way of filling the four groups, counting the red herrings: only the real one may work.
        fits = {w: {g} for g, (_, ws) in enumerate(groups) for w in ws}
        for h in herrings(b[5], words):
            fits[h[0]].add(h[1])
        assert sum(len(f) - 1 for f in fits.values()) >= 1, ("no red herring", words)
        ways = 0
        for pick in itertools.product(*(sorted(f) for f in fits.values())):
            ways += all(pick.count(g) == 4 for g in range(4))
        assert ways == 1, (ways, words)
    assert len(keys) == len(BOARDS)
    levels = [sum(b[0] == n for b in BOARDS) for n in (1, 2, 3)]
    print(f"boards: {len(BOARDS)} ({'/'.join(map(str, levels))} gentle/middling/tricky), each with exactly one answer")


def herrings(text, words):
    out = []
    while text:
        w = next((w for w in words if text.startswith(w + ">")), None)
        assert w, ("a red herring that isn't on the board", text)
        out.append((w, int(text[len(w) + 1]) - 1))
        text = text[len(w) + 2:].strip()
    return out


def scoring():
    hub, m, (a, b, c, d) = start()
    tries(hub, a, [0, 1, 2, 3])
    assert m.phase == "ready" and not m.touched, "too early"
    to(hub, "play")
    for p, want in ((a, 250), (b, 190), (c, 150), (d, 125)):
        tries(hub, p, idx(m, 3))
        assert m.scores[p.id] == want, m.scores
    tries(hub, a, idx(m, 3))
    assert m.scores[a.id] == 250, "only once"
    tries(hub, a, idx(m, 0))
    tries(hub, a, idx(m, 1))                             # the last group comes free: 100 + 150 + 200, 100 first, 50 clean
    assert m.done == [a.id] and m.scores[a.id] == 250 + 450 + 150 and m.timer == links.RUSH
    me = m.phone(a)
    assert me["place"] == 1 and me["clean"] and {q["id"] for q in me["left"]} == {b.id, c.id, d.id}
    hub.on_msg(a, {"t": "call", "id": a.id})
    assert not m.calls
    hub.on_msg(a, {"t": "call", "id": b.id})
    hub.on_msg(a, {"t": "call", "id": c.id})             # no second thoughts
    hub.on_msg(b, {"t": "call", "id": c.id})             # not finished yet
    assert m.calls == {a.id: b.id}
    tries(hub, b, near(m, 0, 1))
    assert m.wrong[b.id] == 1 and m.ice[b.id] == 6 and "close" in m.phone(b)["note"]
    tries(hub, b, idx(m, 0))
    assert len(m.found[b.id]) == 1, "frozen"
    for _ in range(round(6 / DT)):
        hub.step(DT)
    tries(hub, b, near(m, 0, 1))
    assert "already" in m.phone(b)["note"] and m.wrong[b.id] == 1 and m.ice[b.id] < .01
    was = m.scores[a.id]
    tries(hub, b, idx(m, 0)), tries(hub, b, idx(m, 1))
    assert m.scores[a.id] == was + 50 and m.phone(a)["called"] is True
    assert m.scores[b.id] == 190 + 75 + 110 + 150, m.scores         # not first, not clean
    tries(hub, c, idx(m, 0)), tries(hub, c, idx(m, 1))
    tries(hub, d, idx(m, 0)), tries(hub, d, idx(m, 1))
    hub.step(DT)
    assert m.phase == "reveal", "nobody left, so don't wait for the clock"
    print("scoring: places, bonuses, freezes and the who's-next bet")


def no_leaks():
    for seed in range(6):
        hub, m, ps = start(3, seed)
        checked = 0
        while not m.over and m.n < 3:
            screen = hub.screen_state()
            tv = json.dumps(screen)
            links_ = [g[0] for g in m.groups]
            if m.phase == "ready":
                assert not screen["words"] and all("words" not in m.phone(p) for p in ps)
            if m.phase in ("ready", "play"):
                for r in screen["rows"]:
                    assert set(r) == {"v", "by"}
                assert not any(json.dumps(x) in tv for x in links_)
                assert "close" not in tv
                for p in ps:
                    mine = {g for g, _ in m.found[p.id]}
                    view = json.dumps(hub.phone_state(p))
                    for g in range(4):
                        assert (json.dumps(links_[g]) in view) == (m.phase == "play" and g in mine)
                    if m.phase == "play":
                        assert {f["g"] for f in m.phone(p)["found"]} == mine
                    checked += 1
            if m.phase == "reveal":
                for k, r in enumerate(screen["rows"]):
                    assert ("w" in r) == (k < m.shown) and ("link" in r) == (k < m.named)
                assert all(len(m.phone(p)["rows"]) == m.named for p in ps)
            if m.phase == "play" and random.random() < .1:
                p = random.choice(ps)
                tries(hub, p, idx(m, random.randrange(4)) if random.random() < .3 else near(m, 0, 1))
            hub.step(.25)
        assert checked
    hub, m, ps = start(2, hint=False)
    to(hub, "play")
    tries(hub, ps[0], near(m, 0, 1))
    assert "close" not in m.phone(ps[0])["note"]
    print("leaks: nothing on the TV or on a phone that hasn't earned it")


def whole_games():
    pick, keys, times = random.Random(5), {s["key"]: s["choices"] for s in Links.SETTINGS}, []
    assert 3 <= len(keys) <= 5
    mixes = [{k: v} for k, vs in keys.items() for v in vs]
    mixes += [{k: pick.choice(vs) for k, vs in keys.items()} for _ in range(40)]
    for i, mix in enumerate(mixes):
        n = 2 + i % 7
        hub, m, ps = start(n, i, **mix)
        t = 0
        while not m.over:
            if m.phase == "play":
                for p in ps:
                    if pick.random() < DT / 14:
                        w = idx(m, pick.randrange(4)) if pick.random() < .5 else pick.sample(range(16), 4)
                        tries(hub, p, w)
                    if p.id in m.done and pick.random() < DT:
                        hub.on_msg(p, {"t": "call", "id": pick.choice(ps).id})
            hub.step(DT)
            t += DT
            if pick.random() < DT:
                json.dumps([hub.screen_state(), *(hub.phone_state(p) for p in ps)], allow_nan=False)
                assert m.clock() <= max(m.opt["time"], 6)
            hub.room.events.clear()
        assert t < m.opt["boards"] * (m.opt["time"] + 35), (mix, t)
        assert m.n == m.opt["boards"] and "win" in m.result["title"] or "tie" in m.result["title"]
        assert len(m.result["rows"]) == n
        times.append(t)
    print(f"games: {len(times)} finished with 2-8 players, {min(times):.0f}-{max(times):.0f}s")


def levels_and_repeats():
    for level, want in (("gentle", [1, 1, 1]), ("mixed", [1, 2, 3]), ("tricky", [3, 3, 3])):
        hub, m, _ = start(3, boards=3, level=level)
        got = []
        for _ in range(3):
            got.append(BOARDS[m.which][0])
            to(hub, "scores")
            m.touched, m.quiet = True, 0
            to(hub, "ready")
        assert got == want, (level, got)
    room, played = None, []
    for game in range(len(BOARDS) // 5):
        hub, m, _ = start(3, game, room, boards=5, level="tricky")
        room = hub.room
        while not m.over:
            if not played or played[-1] != m.which:
                played.append(m.which)
            m.quiet = 0
            m.timer = min(m.timer, .01)
            hub.step(DT)
    assert len(played) == len(set(played)) == len(BOARDS) // 5 * 5, "a board came up twice in one evening"
    for game in range(4):                                # and after all of them, it still works
        hub, m, _ = start(3, game, room, boards=5)
        now = {m.which}
        while not m.over:
            now.add(m.which)
            m.quiet, m.timer = 0, min(m.timer, .01)
            hub.step(DT)
        assert len(now) == 5
    print("boards: right difficulty, and no repeats across rematches until all have been played")


def nobody_plays():
    hub, m, ps = start(5, boards=5, time=90)
    t = 0
    while not m.over:
        hub.step(DT)
        t += DT
        assert t < 300
    assert m.n == 2 and m.result["title"] == "Nobody found a thread!"
    print(f"nobody responding: ends by itself after two boards, {t:.0f}s")


def dropouts():
    hub, m, (a, b, c) = start(3)
    to(hub, "play")
    tries(hub, c, idx(m, 2)), tries(hub, c, near(m, 0, 1))
    c.connected = False
    for p in (a, b):
        for g in range(3):
            tries(hub, p, idx(m, g))
    hub.step(DT)
    assert m.phase == "play", "c has only just dropped"
    c.connected = True                                    # back again, with everything still there
    hub.step(DT)
    me = m.phone(c)
    assert [f["g"] for f in me["found"]] == [2] and me["ice"] > 0 and len(me["words"]) == 16 and me["rush"]
    c.connected = False
    for _ in range(round((GRACE + 1) / DT)):
        hub.step(DT)
    assert m.phase == "reveal", "gone for good: don't wait"
    c.connected = True
    to(hub, "ready")
    assert c.id in m.found and m.phone(c)["phase"] == "ready"
    # Every phone drops (the tunnel): the clock holds, then carries on.
    to(hub, "play")
    for p in (a, b, c):
        p.connected = False
    left = m.timer
    for _ in range(round(30 / DT)):
        hub.step(DT)
    assert m.timer == left and m.screen()["held"] and not m.over
    a.connected = True
    hub.step(DT)
    assert not m.screen()["held"] and m.timer < left and m.phase == "play"
    a.connected = False
    for _ in range(round((HOLD + 1) / DT)):
        hub.step(DT)
    assert m.over and m.result
    # Somebody kicked out of the room isn't waited for either.
    hub, m, (a, b, c) = start(3)
    to(hub, "play")
    del hub.room.players[c.id]
    for _ in range(round((GRACE + 1) / DT)):
        hub.step(DT)
    for p in (a, b):
        for g in range(3):
            tries(hub, p, idx(m, g))
    hub.step(DT)
    assert m.phase == "reveal"
    print("dropouts: short drops, long drops, kicked, and everyone at once")


def junk():
    hub, m, ps = start(3)
    r = random.Random(3)
    bits = [None, True, -1, 0, 3, 16, 1e9, 1.5, "", "x", [], {}, [1, 2, 3], [0, 0, 0, 0], [True, 1, 2, 3], [1, 2, 3, 99], [[1], 2, 3, 4],
            ["1", "2", "3", "4"], float("nan"), {"w": 1}]
    for _ in range(4000):
        d = {"t": r.choice(["try", "call", "x", None, 5]), "n": r.choice([m.n, *bits]), "w": r.choice(bits), "id": r.choice(bits)}
        for k in r.sample(["n", "w", "id"], r.randrange(3)):
            del d[k]
        hub.on_msg(r.choice(ps), d)
        if r.random() < .3:
            hub.step(DT)
    assert not any(m.scores.values()) and not any(m.wrong.values()) and not m.over
    to(hub, "play")
    hub.on_msg(ps[0], {"t": "try", "n": m.n - 1, "w": idx(m, 0)})
    assert not m.touched, "a guess meant for the last board"
    print("junk: ignored")


def card():
    c = CARDS["links"]
    assert len(c["tag"].split()) <= 5 and c["group"] == "mind" and len(c["steps"]) == 3 and c["min"] == 2 and not c["bots"]
    hub, m, ps = start(8)
    to(hub, "play")
    for p in ps[:4]:
        tries(hub, p, idx(m, 0))
    size = max(len(json.dumps(hub.phone_state(p))) for p in ps)
    assert size < 1500 and m.phone_every >= 60
    print(f"card: fine; a phone gets about {size} bytes a second")


for check in (boards, card, scoring, no_leaks, whole_games, levels_and_repeats, nobody_plays, dropouts, junk):
    check()
print("all good")
