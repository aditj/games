"""Foul Play and Bad Alibi.  Run: uv run tests/test_mystery.py"""

import itertools
import json
import random
import re
import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game
from modes import CARDS, Hub, alibi, foulplay

DT = 1 / 20
SHELL = {"t", "mode", "over", "result", "need", "ps", "id", "name", "color", "in"}


# ---- an independent solver ------------------------------------------------------------
# It shares no code with the game: it reads the English on the cards and tries every possible world.
def read(text, case):
    S, R, I = case["suspects"], case["rooms"], case["items"]
    trait = lambda has, what: (lambda s: (what in case["traits"][s]) == has)
    def tr(words):
        m = re.fullmatch(r"(wears|has no) (?:a )?(hat|glasses|scarf)", words)
        return trait(m[1] == "wears", m[2])
    # rule(killer, rooms, items): rooms[s] is where suspect s was, items[s] what they held
    for pattern, rule in [
        (r"The killer (wears .+|has no .+)\.", lambda m: (lambda k, r, i, f=tr(m[1]): f(k))),
        (r"The murder was (upstairs|downstairs)\.", lambda m: (lambda k, r, i: case["up"][r[k]] == (m[1] == "upstairs"))),
        (r"The murder weapon was (heavy|light)\.", lambda m: (lambda k, r, i: case["heavy"][i[k]] == (m[1] == "heavy"))),
        (r"The murder was not in the (.+)\.", lambda m: (lambda k, r, i, x=R.index(m[1]): r[k] != x)),
        (r"The (.+) did not kill anyone\.", lambda m: (lambda k, r, i, x=I.index(m[1]): i[k] != x)),
        (r"Whoever was in the (.+?) (wears .+|has no .+)\.", lambda m: (lambda k, r, i, x=R.index(m[1]), f=tr(m[2]): f(r.index(x)))),
        (r"Whoever had the (.+?) (wears .+|has no .+)\.", lambda m: (lambda k, r, i, x=I.index(m[1]), f=tr(m[2]): f(i.index(x)))),
        (r"(.+) stayed (upstairs|downstairs)\.", lambda m: (lambda k, r, i, s=S.index(m[1]): case["up"][r[s]] == (m[2] == "upstairs"))),
        (r"(.+) never went in the (.+)\.", lambda m: (lambda k, r, i, s=S.index(m[1]), x=R.index(m[2]): r[s] != x)),
        (r"(.+) never touched the (.+)\.", lambda m: (lambda k, r, i, s=S.index(m[1]), x=I.index(m[2]): i[s] != x)),
        (r"The (.+) was never in the (.+)\.", lambda m: (lambda k, r, i, a=I.index(m[1]), x=R.index(m[2]): r[i.index(a)] != x)),
        (r"The (.+) was in the (.+)\.", lambda m: (lambda k, r, i, a=I.index(m[1]), x=R.index(m[2]): r[i.index(a)] == x)),
        (r"(.+) was in the (.+)\.", lambda m: (lambda k, r, i, s=S.index(m[1]), x=R.index(m[2]): r[s] == x)),
        (r"(.+) had the (.+)\.", lambda m: (lambda k, r, i, s=S.index(m[1]), x=I.index(m[2]): i[s] == x)),
    ]:
        m = re.fullmatch(pattern, text)
        try:
            if m:
                return rule(m)
        except ValueError:
            continue              # e.g. "The Great Kevin was in the..." is a person, not a weapon
    raise AssertionError(f"can't read: {text}")


def brute(case):
    """answers(subset of clue numbers) -> every (who, how, where) that fits them."""
    n, rules = case["n"], [read(c["text"], case) for c in case["clues"]]
    perms = list(itertools.permutations(range(n)))
    seen = set()
    for r in perms:
        for i in perms:
            for k in range(n):
                bits = 0
                for j, rule in enumerate(rules):
                    if rule(k, r, i):
                        bits |= 1 << j
                seen.add((bits, k, i[k], r[k]))
    def answers(clues):
        want = sum(1 << j for j in clues)
        return {(k, i, r) for bits, k, i, r in seen if bits & want == want}
    return answers


def check_case(case, hands):
    fits, clues = brute(case), case["clues"]
    everything = set(range(len(clues)))
    assert fits(everything) == {case["answer"]}, "exactly one answer"
    assert case["heavy"][case["answer"][1]] in (True, False)
    for j in everything:
        assert len(fits(everything - {j})) > 1, "every clue is needed"
    for h in range(hands):
        own = {j for j, c in enumerate(clues) if c["hand"] == h}
        assert own, "everyone holds a clue"
        assert len({w for w, _, _ in fits(own)}) > 1, "nobody can name the killer alone"
        assert len(fits(everything - own)) > 1, "everyone is essential"
    sizes = Counter(c["hand"] for c in clues).values()
    assert max(sizes) - min(sizes) <= 1 and max(sizes) <= 4, sizes
    done = set()
    for step in case["proof"]:                     # what the big screen claims after each clue
        done.add(step["clue"])
        ways = fits(done)
        assert step["left"] == len(ways)
        for x, k in enumerate(("who", "how", "where")):
            assert step[k] == sorted({w[x] for w in ways})
    assert done == everything and case["proof"][-1]["left"] == 1
    assert all(len(c["text"].split()) <= 12 for c in clues), "short clues"


def cases():
    t, count, kinds, places = time.time(), 0, Counter(), set()
    for level, many in (("easy", 170), ("normal", 330), ("hard", 6)):
        for hands in range(2, 9):
            for seed in range(many):
                case = foulplay.make_case(random.Random(f"{level}{hands}{seed}"), hands, level)
                check_case(case, hands)
                count += 1
                kinds.update(c["k"] for c in case["clues"])
                places.add(case["place"])
    assert places == {p[0] for p in foulplay.PLACES} and len(kinds) == 14, kinds
    print(f"foul play: {count} cases proven by brute force from their English text ({time.time() - t:.0f}s)")


# ---- playing whole games ---------------------------------------------------------------
def room_with(game, n, seed=0, **opts):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    hub = Hub(room)
    hub.select(game)
    for k, v in opts.items():
        hub.set_option(game, k, v)
        assert hub.chosen.get(game, {}).get(k, next(s["default"] for s in CARDS[game]["settings"] if s["key"] == k)) == v
    hub.start()
    assert hub.active, hub.need()
    return hub, ps, hub.active


def look(hub):
    m = hub.active
    s = hub.screen_state()
    json.dumps(s, allow_nan=False)
    assert not SHELL & set(m.screen())
    for p in m.ps:
        json.dumps(hub.phone_state(p), allow_nan=False)
        assert not SHELL & set(m.phone(p)), SHELL & set(m.phone(p))


def run(hub, drive=lambda m: None, limit=4000, watch=None):
    t, n = 0.0, 0
    while not hub.active.over:
        drive(hub.active)
        hub.step(DT)
        t, n = t + DT, n + 1
        if n % 20 == 0:
            look(hub)
            if watch:
                watch(hub)
        hub.room.events.clear()
        assert t < limit, "never ended"
    look(hub)
    return t


def sleuth(m, rng, right=.8):
    if m.phase == "intro":
        for p in m.here():
            m.on_msg(p, {"t": "ready"})
    if m.phase == "hunt" and rng.random() < .02:
        p = rng.choice(m.ps)
        for k, a in zip(foulplay.KEYS, m.case["answer"]):
            m.on_msg(p, {"t": "mark", "k": k, "v": a if rng.random() < right else rng.randrange(m.case["n"])})
        for c in [j for j, c in enumerate(m.case["clues"]) if c["owner"] is p]:
            m.on_msg(p, {"t": "pin", "v": c})
        m.on_msg(p, {"t": "lock"})


def suspect(m, rng):
    if m.phase in ("deal", "last"):
        for p in m.here():
            m.on_msg(p, {"t": "ready"})
    if rng.random() > .03:
        return
    p = rng.choice(m.ps)
    m.on_msg(p, {"t": "point", "v": rng.choice(m.ps).id})
    m.on_msg(p, {"t": "answered"})
    if m.phase == "guess" or rng.random() < .02:
        m.on_msg(m.by_id(m.thief), {"t": "place", "v": rng.randrange(len(m.places))})


def every_setting():
    rng = random.Random(1)
    for cls, drive in ((foulplay.FoulPlay, sleuth), (alibi.Alibi, suspect)):
        combos = list(itertools.product(*(s["choices"] for s in cls.SETTINGS)))
        keys = [s["key"] for s in cls.SETTINGS]
        games = 0
        for n in range(3, 9):
            for combo in rng.sample(combos, 40):
                hub, _, m = room_with(cls.id, n, games, **dict(zip(keys, combo)))
                assert m.opt == dict(zip(keys, combo))
                run(hub, lambda m: drive(m, rng))
                games += 1
        for s in cls.SETTINGS:                      # and each choice on its own, with nobody touching their phone
            for v in s["choices"]:
                hub, _, m = room_with(cls.id, 5, 3, **{s["key"]: v})
                run(hub)
        hub, _, m = room_with(cls.id, 5)
        idle = run(hub)
        print(f"{cls.id}: {games} games over random settings, {len(combos)} combinations exist; default game {idle / 60:.1f} min at the very longest")


def foul_rules():
    hub, ps, m = room_with("foulplay", 5, 2, cases=1)
    owner = {p.id: [j for j, c in enumerate(m.case["clues"]) if c["owner"] is p] for p in ps}
    assert sorted(sum(owner.values(), [])) == list(range(len(m.case["clues"]))) and all(owner.values())
    m.on_msg(ps[0], {"t": "lock"}), m.on_msg(ps[0], {"t": "mark", "k": "who", "v": 0})
    assert not m.locked and not m.guess[ps[0].id], "nothing counts before the clock starts"
    for p in ps:
        m.on_msg(p, {"t": "ready"})
    while m.phase == "intro":
        hub.step(DT)
    a, b = ps[0], ps[1]
    m.on_msg(a, {"t": "pin", "v": owner[b.id][0]})
    assert not m.board, "you can only pin your own clue"
    m.on_msg(a, {"t": "pin", "v": owner[a.id][0]})
    m.on_msg(a, {"t": "pin", "v": owner[a.id][-1]})
    assert m.board == [owner[a.id][0]], "one each"
    m.on_msg(a, {"t": "lock"})
    assert not m.locked, "an answer needs all three"
    for p in ps:
        for k, v in zip(foulplay.KEYS, m.case["answer"]):
            m.on_msg(p, {"t": "mark", "k": k, "v": v})
        m.on_msg(p, {"t": "lock"})
    m.on_msg(a, {"t": "mark", "k": "who", "v": 0}), m.on_msg(a, {"t": "unlock"})
    assert a.id not in m.locked and m.guess[a.id]["who"] == m.case["answer"][0]
    m.on_msg(a, {"t": "lock"})
    run(hub)
    assert m.perfect and m.scores[b.id] == 450 and m.scores[a.id] == 400, m.scores
    # The hint always clears somebody innocent.
    for seed in range(30):
        hub, ps, m = room_with("foulplay", 4, seed, time=120, cases=1)
        while m.phase in ("intro", "hunt"):
            hub.step(DT)
        assert m.cleared is not None and m.cleared != m.case["answer"][0]
    print("foul play: pins, locks, scoring and the police hint are right")


def foul_dropouts():
    for seed in range(40):
        rng = random.Random(seed)
        hub, ps, m = room_with("foulplay", rng.randint(3, 8), seed, pins=0)
        while m.phase == "intro":
            hub.step(DT)
        leaver = rng.choice(ps)
        if seed % 2:
            leaver.connected = False
        else:
            hub.room.remove_player(leaver.id)
        for _ in range(int((foulplay.LEFT_AFTER + 1) / DT)):
            hub.step(DT)
        theirs = {j for j, c in enumerate(m.case["clues"]) if c["owner"] is leaver}
        shown = {c["i"] for c in m.screen()["board"]}
        assert theirs and shown == theirs, "their clues go up, and nobody else's"
        # What the others hold plus what is on the board still solves it, by brute force.
        held = {c["i"] for p in m.here() for c in m.phone(p)["clues"]}
        assert brute(m.case)(held | shown) == {m.case["answer"]}
        no = m.no
        while m.no == no and not m.over:
            hub.step(DT)
        if not m.over:
            assert all(c["owner"] is not leaver for c in m.case["clues"]), "the next case is dealt to whoever is here"
            leaver.connected, leaver.gone = True, 0.0
        run(hub)
    # Everybody leaves, or only one stays: it still ends.
    for stay in (0, 1, 2):
        for game in ("foulplay", "alibi"):
            hub, ps, m = room_with(game, 5, stay)
            for p in ps[stay:]:
                p.connected = False
            run(hub)
    print("foul play: a leaver's clues are never lost, and an empty room still finishes")


def walk(state, path=""):
    """Every value in a state, with where it was."""
    if isinstance(state, dict):
        for k, v in state.items():
            yield from walk(v, f"{path}/{k}")
    elif isinstance(state, (list, tuple)):
        for v in state:
            yield from walk(v, path + "/*")
    else:
        yield path, state


def secrets():
    # Foul Play: before the proof, a clue is only ever on its owner's phone or pinned up. The answer is nowhere.
    for seed in range(25):
        rng = random.Random(seed)
        hub, ps, m = room_with("foulplay", rng.randint(3, 8), seed, cases=1, level=rng.choice(["easy", "normal", "hard"]))
        while m.phase in ("intro", "hunt"):
            sleuth(m, rng) if m.phase == "intro" or rng.random() < .3 else None
            hub.step(DT)
            if m.phase not in ("intro", "hunt") or rng.random() > .05:
                continue
            up = {m.case["clues"][j]["text"] for j in m.board}
            views = [(None, hub.screen_state())] + [(p, hub.phone_state(p)) for p in ps]
            for p, view in views:
                text = [v for _, v in walk(view) if isinstance(v, str)]
                for c in m.case["clues"]:
                    if c["text"] in text:
                        assert c["text"] in up or c["owner"] is p, "somebody else can see this clue"
                assert not {"answer", "motive", "proof", "marks", "right"} & set(view), set(view)
                assert m.case["motive"] not in " ".join(text)
            for p, view in views[1:]:
                assert "guess" not in view or view["guess"] is m.guess[p.id]
            assert "guess" not in views[0][1]
        spoken = " ".join(m.lines.values())
        assert m.case["suspects"][m.case["answer"][0]] not in spoken
    # Bad Alibi: until it is over, swapping the thief and the place must change nothing anyone else can see.
    for seed in range(60):
        rng = random.Random(seed)
        hub, ps, m = room_with("alibi", rng.randint(3, 8), seed, rounds=1, heat=bool(seed % 2))
        for _ in range(100000):
            suspect(m, rng) if m.phase != "guess" else None
            hub.step(DT)
            if m.phase in ("truth", "guess") or m.over:
                break
            if rng.random() > .02:
                continue
            thief, truth = m.thief, m.truth
            before, phones = json.dumps(hub.screen_state()), {p.id: json.dumps(hub.phone_state(p)) for p in ps}
            assert hub.screen_state()["thief"] is None and hub.screen_state()["truth"] is None
            other = rng.choice([p.id for p in ps if p.id != thief])
            m.thief = other
            assert json.dumps(hub.screen_state()) == before, "the big screen gives the thief away"
            for p in ps:
                if p.id not in (thief, other):
                    assert json.dumps(hub.phone_state(p)) == phones[p.id], "a phone gives the thief away"
            m.thief = thief
            m.truth = rng.choice([i for i in range(len(m.places)) if i not in m.struck])
            assert json.dumps(hub.screen_state()) == before, "the big screen gives the place away"
            assert json.dumps(hub.phone_state(m.by_id(thief))) == phones[thief], "the thief's phone gives the place away"
            m.truth = truth
            assert "secret" not in m.phone(m.by_id(thief)) and all(m.phone(p)["secret"] == truth for p in ps if p.id != thief)
            assert not any(m.places[truth][0] in line for line in m.lines.values())
    print("secrets: nothing leaks to the big screen, the voice or anyone else's phone")


def alibi_rules():
    def to(hub, phase):
        while hub.active.phase != phase:
            hub.step(DT)
    ends = Counter()
    for seed in range(80):
        rng = random.Random(seed)
        n = 3 + seed % 6
        hub, ps, m = room_with("alibi", n, seed, rounds=1, places=(6, 8, 12)[seed % 3])
        thief = m.by_id(m.thief)
        good = [p for p in ps if p is not thief]
        fams = Counter(f for name, _ in m.places for f, ps_ in alibi.PLACES.items() if name in [x[0] for x in ps_])
        assert len(set(fams.values())) == 1, "the list never hints at the answer"
        assert set(m.queue) == m.ids, "everyone gets questioned"
        to(hub, "lamp")
        how = ("caught", "stole", "ran", "tripped", "escaped", "fled")[(seed + seed // 6) % 6]
        m.on_msg(good[0], {"t": "place", "v": m.truth})
        assert m.phase == "lamp", "only the thief can run"
        wrong = lambda: next(i for i in range(len(m.places)) if i != m.truth and i not in m.struck)
        early, late = good[0], good[1]
        m.on_msg(early, {"t": "point", "v": thief.id})
        if how == "fled":
            thief.connected = False
            to(hub, "truth")
        elif how in ("ran", "tripped"):
            m.on_msg(thief, {"t": "place", "v": m.truth if how == "ran" else wrong()})
        else:
            to(hub, "last")
            assert len(m.places) - len(m.struck) == alibi.CLOSE_TO and m.truth not in m.struck
            m.on_msg(thief, {"t": "place", "v": m.struck[0]})
            assert m.phase == "last", "crossed-off places can't be named"
            for p in good[1:]:
                m.on_msg(p, {"t": "point", "v": thief.id if how != "escaped" else early.id})
            to(hub, "lineup")
            m.on_msg(thief, {"t": "place", "v": m.truth})
            assert m.phase == "lineup"
            if how != "escaped":
                to(hub, "guess")
                m.on_msg(thief, {"t": "place", "v": m.truth if how == "stole" else wrong()})
            else:
                to(hub, "truth")
        assert m.phase == "truth" and m.how_end == how, (m.how_end, how, n)
        ends[how] += 1
        g = m.gain
        if how == "caught":
            assert g[thief.id] == 0 and g[early.id] > g[late.id] >= 200, g
        if how == "stole":
            assert g[thief.id] == 200 and g[late.id] >= 100
        if how == "ran":
            assert g[thief.id] > 300 and g[early.id] > 100
        if how == "tripped":
            assert g[thief.id] == 0 and min(g[p.id] for p in good) >= 100
        if how == "escaped":
            assert g[thief.id] == 300 and g[late.id] == 0
        run(hub)
    # The truth and the thief are fair draws.
    spots, thieves = Counter(), Counter()
    for seed in range(1500):
        room = Game(seed=0)
        m = alibi.Alibi(room, [room.add_player(f"P{i}") for i in range(5)], seed=seed)
        spots[m.truth] += 1
        thieves[m.thief] += 1
    assert min(spots.values()) > 130 and min(thieves.values()) > 230, (spots, thieves)
    assert len({p[0] for f in alibi.PLACES.values() for p in f}) == 72
    print("bad alibi: all six endings score correctly:", dict(ends))


def junk():
    rng = random.Random(5)
    words = "ready mark lock unlock pin point answered place choose x".split()
    values = [None, -5, 0, 1, 2, 3, 99, "x", "1", [], {}, [1, "a"], 1e400, float("nan"), True, "who", "how"]
    for game in ("foulplay", "alibi"):
        for seed in range(12):
            hub, ps, m = room_with(game, 3 + seed % 6, seed, **({"time": 15} if game == "alibi" else {"time": 120}))
            def drive(m):
                for _ in range(3):
                    msg = {"t": rng.choice(words)}
                    for k in ("k", "v", "id", "w"):
                        if rng.random() < .8:
                            msg[k] = rng.choice(values)
                    try:
                        hub.on_msg(rng.choice(ps), msg)
                    except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                        pass            # the server ignores these
                if rng.random() < .002:
                    p = rng.choice(ps)
                    p.connected = not p.connected
                    p.gone = 0.0
            run(hub, drive)
    print("junk: both games shrug it off, even with phones coming and going")


t0 = time.time()
foul_rules()
foul_dropouts()
alibi_rules()
secrets()
junk()
every_setting()
cases()
print(f"all good ({time.time() - t0:.0f}s)")
