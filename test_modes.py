"""Plays each party game start to finish with pretend people.  Run: uv run test_modes.py"""

import json
import random
import time
from collections import Counter, deque

from game import Game
from modes import CATALOG, MODES, Hub
from modes import fuse, heist

DT = 1 / 60


def setup(sel, humans, bots=0, seed=0):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(humans)]
    for _ in range(bots):
        room.add_bot()
    hub = Hub(room)
    hub.adult = True
    hub.select(sel)
    random.seed(seed)
    return hub, ps


def play(hub, drive, limit=1800):
    hub.start()
    assert hub.active, hub.need()
    t = 0
    while not hub.active.over:
        drive(hub.active, t)
        hub.step(DT)
        t += DT
        if int(t * 60) % 30 == 0:
            json.dumps(hub.screen_state())
            for p in list(hub.room.players.values()):
                json.dumps(hub.phone_state(p))
        hub.room.events.clear()
        assert t < limit, "never ended"
    # A game's own fields must not hide the hub's, or "Play again" breaks.
    shell = {"t", "mode", "over", "result", "need", "ps", "id", "name", "color", "in"}
    assert not shell & set(hub.active.screen()), shell & set(hub.active.screen())
    for p in hub.active.ps:
        assert not shell & set(hub.active.phone(p)), shell & set(hub.active.phone(p))
    assert hub.screen_state()["need"] == ""
    json.dumps(hub.screen_state())
    return t


def fuse_game():
    assert all(fuse.is_word(w) for w in "running cats boxes tries baked stopped email taco mom selfie women".split())
    assert not fuse.is_word("qzx")
    hub, _ = setup("fuse", 0, 5)
    ts = [play(hub, lambda m, t: None) for _ in range(5)]
    print(f"fuse: {len(fuse.EASY)} easy / {len(fuse.HARD)} hard letter sets; bot games {min(ts):.0f}-{max(ts):.0f}s")
    hub, (a, b) = setup("fuse", 2)
    hub.start()
    m = hub.active
    while m.phase != "turn":
        hub.step(DT)
    cur, other = m.cur, b if m.cur is a else a
    hub.on_msg(other, {"t": "word", "w": "x"})
    assert m.cur is cur and not m.note
    hub.on_msg(cur, {"t": "word", "w": "zzz"})
    assert m.note and m.cur is cur
    word = next(w for w in fuse.BOT_WORDS if m.syl in w)
    hub.on_msg(cur, {"t": "word", "w": word})
    assert m.cur is other and m.scores[cur.id] == 1
    other.connected = False
    hub.step(DT)
    assert m.cur is cur


def ship_game():
    for skill, name in ((0.9, "good"), (0.25, "slow")):
        hub, ps = setup("ship", 5, seed=3)

        def drive(m, t):
            if m.phase != "fly":
                return
            for o in list(m.orders.values()):
                if random.random() < skill * DT / 2.2:
                    p = next(p for p in ps if p.id == o["ctl"][0])
                    hub.on_msg(p, {"t": "ctl", "i": o["ctl"][1], "v": o["target"]})
            if m.brace:
                for p in ps:
                    if random.random() < DT:
                        hub.on_msg(p, {"t": "brace"})
        t = play(hub, drive)
        print(f"ship, {name} crew: {hub.active.result['title']} after {t:.0f}s")


def gallery_game():
    hub, ps = setup("gallery", 2)
    assert hub.need()
    hub, ps = setup("gallery", 5)

    def drive(m, t):
        for p in ps:
            if random.random() > DT * 2:
                continue
            if m.phase == "draw":
                if len(m.art[p.id]) < 3 and p is not ps[4]:
                    hub.on_msg(p, {"t": "stroke", "c": "#112233", "w": 8, "p": [1, 2, 3, 4]})
                else:
                    hub.on_msg(p, {"t": "done"})
            elif m.phase == "title" and p.id != m.now:
                hub.on_msg(p, {"t": "title", "w": m.prompt[m.now].upper()})
                assert p.id not in m.fakes or m.fakes[p.id].startswith("fake")
                hub.on_msg(p, {"t": "title", "w": f"fake {p.id}"})
            elif m.phase == "vote":
                hub.on_msg(p, {"t": "vote", "i": random.randrange(len(m.options))})
                if p.id in m.votes:
                    assert m.options[m.votes[p.id]]["by"] != p.id and p.id != m.now
    t = play(hub, drive)
    assert hub.active.shown == 4      # P4 drew nothing, so was skipped
    print(f"gallery: {hub.active.result['title']} after {t:.0f}s, scores {sorted(hub.active.scores.values())}")


def heist_game():
    free = {(x, y) for y in range(heist.H) for x in range(heist.W) if not heist.GRID[y][x]}
    seen, q = {(13, 6)}, deque([(13, 6)])
    while q:
        x, y = q.popleft()
        for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if n in free and n not in seen:
                seen.add(n)
                q.append(n)
    assert seen == free and set(heist.LOOT_SPOTS) <= free, "part of the museum is walled off"
    print(*heist.ROWS, sep="\n")
    stolen, caught = Counter(), Counter()
    slow = 0
    for seed in range(4):
        hub, _ = setup("heist", 0, 5, seed)

        def drive(m, t):
            for b in m.b.values():
                assert not heist.solid(b.x, b.y)
            if m.phase == "tally":
                stolen[seed, m.round], caught[seed, m.round] = m.stolen, m.caught
        t0 = time.perf_counter()
        t = play(hub, drive)
        slow = max(slow, (time.perf_counter() - t0) / (t * 60) * 1000)
    print(f"heist: per round stolen {sum(stolen.values()) / len(stolen):.1f}/8, "
          f"caught {sum(caught.values()) / len(caught):.1f}; {t:.0f}s a match; {slow:.2f} ms a tick")


def mafia_game():
    from collections import Counter as C
    won, times, days = C(), [], C()
    for n in (4, 5, 6, 7, 8):
        for seed in range(40):
            hub, ps = setup("mafia", n, seed=seed)
            names = {"Mafia", "Detective", "Doctor", "Jester", "Villager"}

            def drive(m, t):
                s = hub.screen_state()
                assert not set(s["roles"]) & m.living or m.phase == "end", "screen leaks a living role"
                if m.phase in ("night", "vote", "deal"):
                    assert not any(k in json.dumps({**s, "line": None, "roles": None, "mix": None}) for k in names)
                for p in ps:
                    if random.random() > DT:
                        continue
                    v = m.phone(p)
                    if m.phase in ("deal", "talk"):
                        hub.on_msg(p, {"t": "ready"})
                    elif v.get("targets") and p.id not in m.picks:
                        hub.on_msg(p, {"t": "choose", "id": random.choice(v["targets"])["id"]})
                    if v["role"] in ("villager", "jester") and not v["dead"]:
                        assert not {"mates", "known", "all"} & set(v)
            times.append(play(hub, drive))
            m = hub.active
            won[n, m.won] += 1
            days[m.day] += 1
            if n <= 6:
                assert m.day >= 2 or m.won in ("town", "jester")
                assert ("jester" in m.role.values()) == (m.opt["jester"] and n >= 5)
                if m.won == "jester":
                    assert next(p for p, r in m.role.items() if r == "jester") not in m.living
    print("mafia, everyone guessing at random:", {n: {w: f"{won[n, w] / 40:.0%}" for w in ("town", "mafia", "jester")} for n in (4, 5, 6, 7, 8)},
          f"longest {max(times):.0f}s, nights {dict(sorted(days.items()))}")

    # The Jester (off by default) wins if voted out, but not if killed at night.
    hub, ps = setup("mafia", 5, seed=2)
    hub.set_option("mafia", "jester", True)
    hub.start()
    m = hub.active
    clown = next(p for p in ps if m.role[p.id] == "jester")
    print("five players:", m.mix)
    while m.phase != "vote":
        hub.step(DT)
    for p in ps:
        hub.on_msg(p, {"t": "choose", "id": clown.id})
    while not m.over:
        hub.step(DT)
    assert m.result["title"] == "The Jester wins!" and clown.name in m.lines[m.line]
    hub.start()
    m = hub.active
    clown = next(p for p in ps if m.role[p.id] == "jester")
    m.day = 1
    m.start_night()
    hub.on_msg(next(p for p in ps if m.role[p.id] == "mafia"), {"t": "choose", "id": clown.id})
    while m.phase != "talk":
        hub.step(DT)
    assert clown.id not in m.living and m.winner() is None
    hub, ps = setup("mafia", 5)
    hub.start()
    print("dealt by default:", hub.active.mix)

    # Rules that matter: the doctor saves, the detective learns, ties spare everyone.
    hub, ps = setup("mafia", 7, seed=1)
    hub.start()
    m = hub.active
    who = lambda r: next(p for p in ps if m.role[p.id] == r)
    for p in ps:
        hub.on_msg(p, {"t": "ready"})
    while m.phase != "night":
        hub.step(DT)
    v = who("villager")
    for p in ps:
        if m.role[p.id] == "mafia":
            hub.on_msg(p, {"t": "choose", "id": v.id})
    hub.on_msg(who("doctor"), {"t": "choose", "id": v.id})
    hub.on_msg(who("detective"), {"t": "choose", "id": who("mafia").id})
    assert m.known == {who("mafia").id: True}
    while m.phase != "dawn":
        hub.step(DT)
    assert len(m.living) == 7 and m.out is None
    while m.phase != "vote":
        hub.step(DT)
    hub.on_msg(ps[0], {"t": "choose", "id": ps[1].id})
    hub.on_msg(ps[1], {"t": "choose", "id": ps[0].id})
    while m.phase != "verdict":
        hub.step(DT)
    assert len(m.living) == 7
    while m.phase != "night":
        hub.step(DT)
    assert v.id not in m.targets(who("doctor")), "doctor may not guard the same person twice running"
    v.connected = False
    while m.phase != "verdict":
        hub.step(DT)
    assert v.id not in m.living, "left town"


def scribble_game():
    from modes import scribble as sc
    words = sc.EASY + sc.MEDIUM + sc.HARD
    assert len({sc.norm(w) for w in words}) == len(words) and all(sc.norm(w) and w == w.strip() for w in words)
    assert sc.close("volcno", "volcano") and sc.close("vulcano", "volcano") and sc.close("volcaon", "volcano")
    assert not sc.close("volcano", "volcano") and not sc.close("piano", "volcano")
    lens = []
    for n in range(2, 9):
        hub, ps = setup("scribble", n, seed=n)
        drew = Counter()

        def drive(m, t):
            if m.phase == "draw":
                raw = json.dumps(hub.screen_state())
                assert '"word": null' in raw
                for p in ps:
                    assert ("word" in m.phone(p)) == (p is m.cur), "only the artist knows the word"
                if len(m.word) > 5:
                    assert m.word not in m.mask()
            for p in ps:
                if random.random() > DT / 3:
                    continue
                if p is m.cur:
                    if m.phase == "choose":
                        drew[p.id] += 1
                        hub.on_msg(p, {"t": "choose", "i": random.randrange(3)})
                    else:
                        hub.on_msg(p, {"t": "ink", "new": True, "c": "#112233", "w": 8, "p": [1, 2, 3, 4]})
                        hub.on_msg(p, {"t": "guess", "w": m.word})
                        assert p.id not in m.got, "the artist can't guess"
                elif m.phase == "draw":
                    hub.on_msg(p, {"t": "guess", "w": m.word.upper() if random.random() < .3 else "wrong"})
        lens.append(play(hub, drive))
    # Exact scoring, near misses kept off the big screen, and an artist who vanishes.
    hub, ps = setup("scribble", 4)
    hub.start()
    m = hub.active
    hub.on_msg(next(p for p in ps if p is not m.cur), {"t": "choose", "i": 1})
    assert m.phase == "choose"
    hub.on_msg(m.cur, {"t": "choose", "i": 1})
    a, b, c = [p for p in ps if p is not m.cur]
    hub.on_msg(a, {"t": "guess", "w": m.word[:-1]})
    assert m.word[:-1] not in json.dumps(m.screen()) and "close" in m.phone(a)["note"]
    hub.on_msg(a, {"t": "guess", "w": m.word})
    hub.on_msg(a, {"t": "guess", "w": m.word})
    hub.on_msg(b, {"t": "guess", "w": m.word})
    assert m.gain == {a.id: 550, b.id: 500} and m.phase == "draw"
    hub.on_msg(c, {"t": "guess", "w": m.word})
    hub.step(DT)
    assert m.phase == "reveal" and m.gain[m.cur.id] == 400
    while m.phase == "reveal":
        hub.step(DT)
    m.cur.connected = False
    t = 0
    while m.phase == "choose":
        hub.step(DT)
        t += DT
    assert 7 < t < 9 and m.phase == "reveal"
    print(f"scribble: {len(words)} words, games {min(lens):.0f}-{max(lens):.0f}s")


def motion_games():
    for mode in ("bowl", "hurdle", "dance", "fruit"):
        for n in range(1, 9):
            hub, ps = setup(mode, n)
            hub.start()
            m = hub.active
            up = Counter()
            assert m.phase == "place"
            hub.on_screen(1, {"k": "go"})
            assert m.phase == "place", "only the camera's screen may start a turn"
            hub.on_screen(1, {"k": "cam"})
            while not m.over:
                json.dumps(hub.screen_state(), allow_nan=False)
                for p in ps:
                    json.dumps(hub.phone_state(p))
                assert 1 <= len(m.up) <= m.group
                hub.on_screen(1, {"k": "go"})
                assert m.phase == "play"
                hub.on_screen(2, {"k": "done", "turn": m.turn, "scores": {}})
                hub.on_screen(1, {"k": "done", "turn": m.turn - 1, "scores": {}})
                assert m.phase == "play", "stale or foreign results ignored"
                for p in m.up:
                    up[p.id] += 1
                hub.on_screen(1, {"k": "done", "turn": m.turn, "scores": {str(p.id): 5 for p in m.up} | {"999": 9}})
                while m.phase == "rest" and not m.over:
                    hub.step(DT)
            assert set(up.values()) == {m.rounds} and len(up) == n
            assert set(m.scores.values()) == {5 * m.rounds} and set(m.scores) == m.ids
    # Phones asleep in pockets don't cost anyone their place in the rematch.
    for p in ps:
        p.connected = False
    hub.start()
    assert hub.active is not m and len(hub.active.ps) == 8
    m = hub.active
    hub.on_screen(3, {"k": "cam"})
    hub.on_screen(3, {"k": "go"})
    hub.screen_gone(3)
    assert m.phase == "place" and m.cam is None, "closing the camera's screen restarts the turn"
    first = m.up[0]
    hub.on_msg(first, {"t": "skip"})
    assert first not in m.up and m.phase == "place"
    print("camera games: turns, scores, rematch and skipping all work for 1-8 players")


def settings_and_hub():
    import tempfile
    from pathlib import Path
    from modes import CARDS
    for c in CATALOG:
        for s in c["settings"]:
            assert s["default"] in s["choices"] and len(s["choices"]) > 1 and s["label"], (c["id"], s)
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "s.json"
        hub = Hub(Game(seed=0), f)
        assert not any(c["adult"] for c in hub.catalog()), "18+ games start hidden"
        for c in CATALOG:
            for s in c["settings"]:
                for v in s["choices"]:
                    hub.set_option(c["id"], s["key"], v)
                    got = next(x for x in Hub(Game(seed=0), f).catalog() + [{"id": 0}] if x["id"] in (c["id"], 0))
                    assert c["adult"] or got["values"][s["key"]] == v
                hub.set_option(c["id"], s["key"], {"junk": 1})
            hub.reset_options(c["id"])
        for m in CARDS:
            if CARDS[m]["adult"]:
                hub.select(m)
                assert hub.sel != m
        f.write_text("nonsense")
        Hub(Game(seed=0), f)
    print("settings: every choice of every game saves, loads and survives junk")


def style_clashes():
    """Every game's styles load together, so two games must not style the same root class."""
    import re
    from pathlib import Path
    seen = {}
    for f in [*Path("web/games").glob("*.js"), *Path("web").glob("*.js")]:
        for css in re.findall(r"css\([^`]*`(.*?)`", f.read_text(), re.S):
            for c in set(re.findall(r"(?:^|[}\n,]) *\.([a-zA-Z][\w-]*)", css)):
                assert seen.setdefault(c, f.name) == f.name, f".{c} is styled by {seen[c]} and {f.name}"
    print("styles: no two games share a root class")


def junk():
    for mode in MODES:
        hub, ps = setup(mode, 5)
        hub.start()
        for _ in range(4000):
            hub.step(DT)
            msg = {"t": random.choice("type word ctl brace stroke undo clear done more title vote d nope ready choose ink guess".split())}
            for k in random.sample(["w", "i", "v", "p", "c", "id"], 4):
                msg[k] = random.choice([None, -5, 99, "x", [], {}, [1, "a"], 1e400])
            try:
                hub.on_msg(random.choice(ps), msg)
            except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                pass
            if hub.active.over:
                hub.start()
            json.dumps(hub.screen_state(), allow_nan=False)
        hub.to_lobby()
        assert hub.idle
    print("junk messages: survived by all", len(CATALOG) - 1)


fuse_game()
ship_game()
gallery_game()
heist_game()
mafia_game()
scribble_game()
motion_games()
settings_and_hub()
style_clashes()
junk()
print("all good")
