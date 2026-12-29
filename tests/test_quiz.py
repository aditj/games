"""Plays Hot Seat start to finish with pretend people.  Run: uv run tests/test_quiz.py"""

import itertools
import json
import random
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game
from modes import Hub, quiz
from modes import quiz_prompts as Q
from modes.quiz import Round

DT = 1 / 20
TAG = [c * 4 for c in "abcdefghijklmnop"]      # letters, because wrong answers are made by changing numbers
SHELL = {"t", "mode", "over", "result", "need", "ps", "id", "name", "color", "in"}


def setup(n, seed=0, **opts):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    hub = Hub(room)
    hub.select("quiz")
    hub.chosen["quiz"] = {s["key"]: s["default"] for s in quiz.Quiz.SETTINGS} | opts
    hub.start()
    assert hub.active, hub.need()
    hub.active.rng.seed(seed)
    return hub, hub.active, ps


def answer(m, p, tag=""):
    """What this pretend person writes for the question they're on."""
    it = m.items[p.id][m.at[p.id]]
    k = it["kind"]
    return {"choice": lambda: random.randrange(4), "all": lambda: random.randrange(4), "number": lambda: random.randint(-9, 2000),
            "text": lambda: f"secret text {p.id}{tag}", "final": lambda: f"secret final {TAG[p.id]}",
            "own": lambda: {"q": f"What is thing {p.id}", "a": f"SECRET own {TAG[p.id]}!!", "w": [f"fake {p.id}", f"other {p.id}.", f"third {p.id}"][:random.randrange(4)]}}[k]()


def act(hub, m, p, skill=.5):
    """One sensible move for whoever's turn it is to do something."""
    s = hub.phone_state(p)
    ph = m.phase
    if ph == "write" and "item" in s:
        hub.on_msg(p, {"t": "ans", "k": s["item"]["k"], "v": answer(m, p)})
        assert not m.notes[p.id] or m.notes[p.id].startswith("Everyone"), m.notes[p.id]
    elif ph == "open" and s["lock"] is None and (not s["mine"] or s["kind"] in ("live", "who")):
        r, ids = m.cur, [o[0] for o in s["others"]]
        assert len(r.opts) in (0, 3, 4)
        if r.kind == "pair":
            v = random.sample(ids, 1 if s["twin"] else 2)
        elif r.kind == "who":
            v = random.choice(ids)
        elif r.kind in ("number", "count"):
            v = random.randint(r.lo, r.hi)
        else:
            v = random.randrange(len(r.opts))
        if r.right is not None and random.random() < skill and not s["mine"]:
            v = [i for i in r.right if i != p.id] if r.kind == "pair" else r.right
        hub.on_msg(p, {"t": "lock", "r": s["n"], "v": v})
        assert p.id in m.locks
    elif ph == "bet" and s["bet"] is None:
        hub.on_msg(p, {"t": "bet", "v": random.randrange(3)})
    elif ph == "match" and not s["lock"]:
        ids = random.sample([o[0] for o in s["others"]], len(s["cards"]))
        hub.on_msg(p, {"t": "match", "v": {str(c[0]): i for c, i in zip(s["cards"], ids)}})
        assert p.id in m.locks


def no_leaks(hub, m):
    """Before the reveal, no screen or phone may hold (or hint at) the answer."""
    r, screen = m.cur, hub.screen_state()
    assert not SHELL & set(m.screen())
    phones = {p.id: hub.phone_state(p) for p in m.ps}
    for p in m.ps:
        assert not SHELL & set(m.phone(p))
    json.dumps([screen, phones], allow_nan=False)
    if m.phase == "write":
        assert "secret" not in json.dumps(screen).lower()
        for p in m.ps:
            for q in m.ps:
                if p is not q:
                    assert f"own {TAG[q.id]}" not in json.dumps(phones[p.id]) and f"final {TAG[q.id]}" not in json.dumps(phones[p.id])
    if m.phase in ("ask", "open", "hush") and r:
        assert "res" not in screen and "truth" not in screen and "right" not in screen
        if r.kind == "who":
            assert screen["sub"] is None and screen["asker"] == ""
        for p in m.ps:
            s = phones[p.id]
            assert "res" not in s
            if p is not r.sub:
                assert "truth" not in s and not s["mine"]
                same = {k: v for k, v in s.items() if k in ("q", "quote", "opts", "kind", "lo", "hi", "unit", "asker")}
                assert same == {k: screen[k] for k in same}
        for e in hub.room.events:
            assert set(e) <= {"k", "id"}, e
    if m.phase == "match" or m.phase == "unmask":
        for i, c in enumerate(screen["line"]):
            assert (c["by"] is None) == (m.phase == "match" or i >= m.shown)
            assert c["by"] is not None or not c["hits"]
        assert ("res" in screen) == bool(m.res.get("hits"))


def play(hub, m, drive, limit=2400):
    t, phases = 0, Counter()
    while not m.over:
        drive(t)
        hub.step(DT)
        if int(t / DT) % 5 == 0:
            no_leaks(hub, m)
        hub.room.events.clear()
        phases[m.phase] += DT
        t += DT
        assert t < limit, f"stuck in {m.phase}"
    assert hub.screen_state()["need"] == "" or len(m.here()) < 3
    assert all(s >= 0 and s % 10 == 0 for s in m.scores.values()), m.scores
    json.dumps(hub.screen_state())
    return t


def steady(hub, m, ps, pace=4.0, skill=.5):
    def drive(_):
        for p in ps:
            if p.connected and random.random() < DT / (pace if m.phase != "write" else pace * 2.5):
                act(hub, m, p, skill)
    return drive


def every_setting():
    keys = {s["key"]: s["choices"] for s in quiz.Quiz.SETTINGS}
    n = 0
    for per, own, bets in itertools.product(keys["per"], keys["own"], keys["bets"]):
        for people in range(3, 9):
            random.seed(n)
            hub, m, ps = setup(people, n, per=per, own=own, bets=bets, time=keys["time"][n % 4], write=keys["write"][n % 5])
            play(hub, m, steady(hub, m, ps, 2))
            n += 1
    lengths = []
    for seed in range(12):
        random.seed(seed)
        hub, m, ps = setup(5, seed)
        lengths.append(play(hub, m, steady(hub, m, ps)) / 60)
        assert m.n == m.total and m.awards and len(m.awards) >= 3, (m.n, m.total)
    print(f"settings: {n} games of every kind for 3-8 people; default game for five lasts {min(lengths):.1f}-{max(lengths):.1f} min")


def nobody_home():
    """No one ever answers, or everyone leaves: it still ends by itself, and nobody scores."""
    for n in (3, 5, 8):
        hub, m, ps = setup(n)
        play(hub, m, lambda t: None)
        assert not any(m.scores.values()) and m.result["title"] == "Everyone ties!"
        hub, m, ps = setup(n)
        for p in ps:
            p.connected = False
        play(hub, m, lambda t: None)
    print("silence: games with nobody answering, or nobody there, end by themselves")


def dropouts():
    seen = Counter()
    for seed in range(60):
        random.seed(seed)
        hub, m, ps = setup(3 + seed % 6, seed)
        base = steady(hub, m, ps, 3)

        def drive(t):
            base(t)
            for p in ps:
                if random.random() < DT / 12:
                    seen[m.phase, p.connected] += 1
                    p.connected = not p.connected
            if seed % 5 == 0 and t > 60 and ps[0].id in hub.room.players:
                hub.room.remove_player(ps[0].id)          # kicked: still marked connected
        play(hub, m, drive)
        assert m.n == m.total or m.n <= m.total
    for ph in ("write", "ask", "open", "hush", "reveal", "bet", "match", "unmask", "awards"):
        assert seen[ph, True] and seen[ph, False], ph
    hub, m, ps = setup(5)
    del hub.room.players[ps[4].id]                         # a kicked player must not hold the others up
    for _ in range(99):
        for p in ps[:4]:
            act(hub, m, p) if m.phase == "write" else None
    hub.step(DT)
    assert m.phase != "write"
    # Someone who has left for good is never put in the chair.
    hub, m, ps = setup(5, 3)
    ps[2].connected = False
    asked = set()

    def drive(t):
        steady(hub, m, ps, 2)(t)
        if m.phase == "ask" and m.cur.sub:
            asked.add(m.cur.sub.id)
    play(hub, m, drive)
    assert ps[2].id not in asked and len(asked) == 4 and m.n == m.total
    print("dropouts: leaving and coming back in every phase is fine")


def junk():
    vals = [None, -5, 0, 1, 99, "x", "1", [], {}, [1, "a"], [1, 2], {"q": "x"}, {"q": 5, "a": [], "w": {}}, {"0": 1}, 1e400, True,
            float("nan"), "w" * 5000, "\u202e\u0000", {"q": "?", "a": "!", "w": [None, {}, 3]}]
    for seed in range(25):
        random.seed(seed)
        hub, m, ps = setup(3 + seed % 6, seed)
        base = steady(hub, m, ps, 3)

        def drive(t):
            base(t)
            for _ in range(2):
                msg = {"t": random.choice("ans draft swap skip back fill lock pass match part bet d nope".split())}
                if msg["t"] in ("skip", "pass", "back") and random.random() < .9:
                    continue
                for k in "k r v q a w".split():
                    if random.random() < .9:
                        msg[k] = m.at[ps[0].id] if k == "k" and random.random() < .7 else m.n if k == "r" and random.random() < .7 else random.choice(vals)
                try:
                    hub.on_msg(random.choice(ps), msg)
                except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                    pass
        play(hub, m, drive)
    print("junk: survived")


def to_round(m, r):
    """Put one specific question on stage, already open."""
    m.queue, m.locks, m.res = [r], {}, {}
    m.total = 1
    m.next_round()
    m.go("open", 20.0)


def scoring():
    hub, m, (a, b, c, d, e) = setup(5)
    lock = lambda p, v: hub.on_msg(p, {"t": "lock", "r": m.n, "v": v})
    row = Q.CHOICE[0]

    # Choice: 500 + speed, then a streak bonus. The person scores for being known: 600 * right / guessers.
    to_round(m, Round("choice", a, row=row, opts=row[2:], right=2))
    lock(b, 2)
    lock(b, 0)                      # locked in means locked in
    lock(a, 2)                      # no answering about yourself
    m.timer = 10.0
    lock(c, 2)
    m.timer = 5.0
    lock(d, 1)
    assert a.id not in m.locks and m.locks[b.id][0] == 2
    m.score()
    assert m.res["gain"] == {a.id: 300, b.id: 1000, c.id: 750, d.id: 0, e.id: 0}, m.res
    assert m.scores == {a.id: 300, b.id: 1000, c.id: 750, d.id: 0, e.id: 0}
    to_round(m, Round("choice", a, row=row, opts=row[2:], right=1))
    m.timer = 0.0001
    lock(b, 1)
    hub.on_msg(c, {"t": "lock", "r": m.n - 1, "v": 1})     # a late tap from the last question
    assert c.id not in m.locks
    m.score()
    assert m.res["gain"][b.id] == 600 and m.streak[b.id] == 2 and m.streak[c.id] == 0

    # Their own question pays for fooling people, but not for fooling everybody.
    for votes, want in (((0, 0, 1, 1), 300), ((1, 1, 1, 1), 0), ((0, 0, 0, 0), 0), ((0, 1, 2, 1), 450)):
        to_round(m, Round("own", a, q="Q?", opts=["x", "y", "z"], right=0))
        for p, v in zip((b, c, d, e), votes):
            lock(p, v)
        m.score()
        assert m.res["gain"][a.id] == want, (votes, m.res)

    # Closest number: 800, 400, 200 by distance, ties share, +200 for exactly right. Streaks survive.
    m.streak = dict.fromkeys(m.streak, 0)
    to_round(m, Round("number", a, row=Q.NUMBER[0], lo=0, hi=15, unit="", right=7))
    for p, v in zip((b, c, d, e), (7, 9, 5, 15)):
        lock(p, v)
    m.score()
    assert m.res["gain"] == {a.id: 150, b.id: 1000, c.id: 400, d.id: 400, e.id: 200}, m.res

    # Pairs: one right name is worth 250. Someone in the pair only has to find their twin.
    m.streak = dict.fromkeys(m.streak, 0)
    to_round(m, Round("pair", q="Q", quote="x", right=[a.id, b.id]))
    lock(a, [c.id, b.id])
    assert a.id not in m.locks
    lock(a, [b.id])
    lock(b, [c.id])
    lock(c, [b.id, a.id])
    lock(d, [d.id, a.id])
    assert d.id not in m.locks
    lock(d, [e.id, a.id])
    m.score()
    assert m.res["gain"] == {a.id: 1000, b.id: 0, c.id: 1000, d.id: 250, e.id: 0}, m.res

    # Who said it: you can't pick yourself. The writer may tap to look busy, which scores nothing by itself.
    m.streak = dict.fromkeys(m.streak, 0)
    to_round(m, Round("who", a, q="Q", quote="x", right=a.id))
    lock(b, b.id)
    assert b.id not in m.locks
    lock(a, c.id)
    lock(b, a.id)
    lock(c, d.id)
    m.score()
    assert m.res["gain"] == {a.id: 150, b.id: 1000, c.id: 0, d.id: 0, e.id: 0}, m.res
    assert a.id not in m.res["picks"]

    # Live: the person's own tap is the answer. Passing or staying quiet costs nobody anything.
    m.streak = dict.fromkeys(m.streak, 0)
    to_round(m, Round("live", a, row=row, opts=row[2:]))
    lock(b, 3)
    assert not m.everyone_in()
    lock(a, 3)
    m.score()
    assert m.res["gain"] == {a.id: 150, b.id: 1000, c.id: 0, d.id: 0, e.id: 0}
    for quiet in (True, False):
        before, streak = dict(m.scores), dict(m.streak)
        to_round(m, Round("live", a, row=row, opts=row[2:]))
        lock(b, 3)
        hub.on_msg(b, {"t": "pass", "r": m.n})
        assert m.phase == "open"
        hub.on_msg(a, {"t": "pass", "r": m.n}) if quiet else m.score()
        assert m.phase == "reveal" and m.res["void"] and m.scores == before and m.streak == streak

    # The final: 1000 shared over the answers, and bets are won with at least half right. Never below zero.
    m.line = [{"w": "one", "by": [a.id]}, {"w": "two", "by": [b.id]}, {"w": "three", "by": [c.id, d.id]}, {"w": "four", "by": [e.id]}]
    m.scores = {a.id: 5000, b.id: 5000, c.id: 500, d.id: 5000, e.id: 0}
    m.go("bet", 14)
    for p, v in zip((a, b, c, d), (2, 1, 2, 0)):
        hub.on_msg(p, {"t": "bet", "v": v})
    hub.on_msg(a, {"t": "bet", "v": 0})
    assert m.bets == {a.id: 2000, b.id: 1000, c.id: 2000, d.id: 0}
    m.open_final()
    hub.on_msg(a, {"t": "match", "v": {"1": b.id, "2": d.id, "3": e.id}})      # all right
    hub.on_msg(b, {"t": "match", "v": {"0": c.id, "2": a.id, "3": e.id}})      # one of three
    hub.on_msg(c, {"t": "match", "v": {"0": b.id, "1": a.id, "3": d.id}})      # none
    hub.on_msg(d, {"t": "part", "v": {"0": a.id, "1": a.id, "3": e.id}})       # ran out of time; same name twice counts once
    hub.on_msg(b, {"t": "match", "v": {"0": a.id, "2": c.id, "3": e.id}})      # too late to change
    assert set(m.locks) == {a.id, b.id, c.id}
    m.score_final()
    assert m.scores == {a.id: 8000, b.id: 5000 + 330 - 1000, c.id: 0, d.id: 5000 + 670, e.id: 0}, m.scores
    print("scoring: exact for every kind of question, the final and the bets")


def words():
    assert quiz.tidy("  THE   Gym!!! ") == "The gym" and quiz.tidy("i think I'm late…") == "I think I'm late"
    assert quiz.tidy("pizza 🍕") == "Pizza" and quiz.tidy("🍕🍕") == "" and quiz.tidy("a\u202eb\u0000") == "Ab"
    assert quiz.key("The gym") == quiz.key("my GYM.") and quiz.key("two") == quiz.key("2") and quiz.key("it's") == quiz.key("its")
    assert quiz.key("The") == "the" and quiz.key("...") == ""
    assert quiz.tidy_question("  what   is love ") == "What is love?" and quiz.tidy_question("??") == ""
    rng = random.Random(1)
    for q, a in [("How many cats", "7 cats"), ("When was it", "1987"), ("What do I love", "cheese"), ("Did I cry", "yes"),
                 (Q.STARTERS[0][0], "clowns"), ("Who?", "my cousin"), ("Zzz", "0"), ("How far", "250 miles"), ("x", "tambourine")]:
        for _ in range(30):
            v = quiz.full_own({"q": q, "a": a, "w": ["", None]}, rng)
            opts = [v["a"], *v["w"]]
            assert len(opts) == 3 == len(set(map(quiz.key, opts))), opts
    assert quiz.full_own({"q": "What", "a": "the gym", "w": ["GYM", "Gym!", "pool"]}, rng)["w"][0] == "Pool"
    for n in range(4):                         # however many they wrote, 2 or 3 wrong answers come out
        v = quiz.full_own({"q": "What?", "a": "real", "w": ["one", "two", "three"][:n]}, rng)
        assert len(v["w"]) == max(2, n) and v["w"][:n] == ["One", "Two", "Three"][:n]
    assert quiz.full_own({"q": "What", "a": " "}, rng) is None and quiz.full_own(None, rng) is None
    assert quiz.foul("H1tler") and not quiz.foul("Grape") and not quiz.foul("Scunthorpe") and not quiz.foul("Dick")

    hub, m, ps = setup(5, 2)
    p = ps[0]
    own = next(it for it in m.items[p.id] if it["kind"] == "own")
    m.at[p.id] = own["k"]
    send = lambda v: hub.on_msg(p, {"t": "ans", "k": own["k"], "v": v})
    for bad, why in (({}, "question"), ({"q": "Hi"}, "true"), ({"q": "Hi", "a": "gym", "w": ["the GYM"]}, "same"),
                     ({"q": "Hi", "a": "nazi", "w": []}, "friendly")):
        send(bad)
        assert why in m.notes[p.id] and own["st"] == "", m.notes
    hub.on_msg(p, {"t": "fill", "k": own["k"], "q": Q.STARTERS[3][0], "a": "in a hedge", "w": ["At the cinema", "", ""]})
    f = hub.phone_state(p)["fill"]
    assert f["n"] == 1 and len(f["w"]) == 2 and "At the cinema" not in f["w"]
    # Drafts come back after a reload, and are used when time runs out.
    hub.on_msg(p, {"t": "draft", "k": own["k"], "v": {"q": "where did I sleep", "a": "A HEDGE.", "w": ["a bin"], "s": 2}})
    assert hub.phone_state(p)["item"]["draft"]["s"] == 2 and hub.phone_state(p)["item"]["draft"]["a"] == "A HEDGE."
    final = next(it for it in m.items[ps[1].id] if it["kind"] == "final")
    m.at[ps[1].id] = final["k"]
    hub.on_msg(ps[1], {"t": "draft", "k": final["k"], "v": "half typ"})
    hub.on_msg(ps[2], {"t": "skip", "k": 0})
    old = m.items[ps[3].id][0]["row"]
    hub.on_msg(ps[3], {"t": "swap", "k": 0})
    assert m.items[ps[3].id][0]["row"] is not old
    m.timer = 0
    hub.step(DT)
    r = next(r for r in [m.cur, *m.queue] if r.kind == "own")
    assert r.q == "Where did I sleep?" and r.opts[r.right] == "A hedge" and len(r.opts) == 3
    assert final["v"] == "Half typ"
    mine = [r for r in [m.cur, *m.queue] if r.sub is ps[2]]
    assert len(mine) == 2, "a skipped question isn't asked"
    # An unkind name isn't printed by the host.
    ps[0].name = "Hitler"
    assert m.label(ps[0]) == "The one in red"
    print(f"words: {Q.COUNT} prompts, tidy answers, fair wrong answers, drafts kept")


def prompts():
    seen = Counter(r[0] for bank in (Q.CHOICE, Q.NUMBER, Q.TEXT, Q.ALL, Q.FINAL, Q.STARTERS) for r in bank)
    assert Q.COUNT >= 150 and max(seen.values()) == 1
    for r in Q.CHOICE + Q.ALL:
        assert len(set(map(quiz.key, r[-4:]))) == 4 and all(len(o) <= 40 for o in r[-4:]), r
    for r in Q.CHOICE + Q.NUMBER:
        assert "{x}" in r[1] and "{x}" not in r[0]
    for r in Q.CHOICE:                     # options must read right for the person and for everyone else
        assert r[0].endswith("What do you do?") == r[1].endswith("do?") or "What do you do at" in r[0], r
        assert not any(o.startswith("They") for o in r[2:]), r
    assert all(int(r[2]) < int(r[3]) for r in Q.NUMBER)
    room = Game(seed=1)                    # a rematch asks different things
    for i in range(5):
        room.add_player(f"P{i}")
    hub = Hub(room)
    hub.select("quiz")
    rows = []
    for _ in range(3):
        hub.start()
        rows += [it["row"][0] for mine in hub.active.items.values() for it in mine if it["kind"] in ("choice", "number", "text")]
        hub.to_lobby()
    assert max(Counter(rows).values()) == 1


if __name__ == "__main__":
    prompts()
    words()
    scoring()
    every_setting()
    nobody_home()
    dropouts()
    junk()
    print("all good")
