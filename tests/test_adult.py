"""The two 18+ games: every setting, 3 to 8 players, and nothing private leaking.  Run: uv run tests/test_adult.py"""

import itertools
import json
import random
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game  # noqa: E402
from modes import CARDS, Hub, scandal, sinners  # noqa: E402
from modes.scandal import ENDINGS, STORIES, Scandal  # noqa: E402
from modes.sinners import DEVIL, HAVE_YOU_EVER, Sinners, bands  # noqa: E402

DT = 0.1
SHELL = {"t", "mode", "over", "result", "need", "ps", "id", "name", "color", "in"}


def make(cls, n, seed=0, **opts):
    cls.seen.clear()
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    room.opts = opts
    return cls(room, ps, seed=seed), ps


def step_to(m, *phases):
    while m.phase not in phases:
        m.step(DT)


def act(m, p, r):
    ph = m.phase
    if isinstance(m, Sinners):
        if ph == "confess":
            m.on_msg(p, {"t": "answer", "v": r.choice(["yes", "no", "skip"])})
        elif ph == "bet":
            m.on_msg(p, r.choice([{"t": "bet", "n": r.randrange(len(m.bands)), "all": r.random() < .5}, {"t": "pass"}]))
        else:
            m.on_msg(p, {"t": r.choice(["next", "own"])})
    elif ph == "cast":
        m.on_msg(p, {"t": "hide", "on": r.random() < .3})
        m.on_msg(p, r.choice([{"t": "cast", "who": r.choice(m.ps).id}, {"t": "pass"}]))
    elif ph == "write":
        m.on_msg(p, r.choice([{"t": "line", "w": f"line {r.random()}"}, {"t": "card", "n": r.randrange(4)}, {"t": "pass"}]))
    elif ph == "best":
        m.on_msg(p, r.choice([{"t": "best", "n": r.randrange(len(m.options))}, {"t": "pass"}]))
    elif ph == "reveal":
        m.on_msg(p, {"t": "next"})


def check(m):
    s = m.screen()
    json.dumps(s), json.dumps(m.roster())
    assert not SHELL & set(s)
    for p in m.ps:
        f = m.phone(p)
        json.dumps(f)
        assert not SHELL & set(f)


def run(m, ps, r, chance=.05, drop=0.0):
    t = 0
    while not m.over:
        for p in ps:
            if drop and r.random() < drop:
                p.connected = not p.connected
            if p.connected and r.random() < chance:
                act(m, p, r)
        m.step(DT)
        t += DT
        check(m)
        m.room.events.clear()
        assert t < 2400
    return t


def full_games():
    for cls in (Sinners, Scandal):
        keys = [s["key"] for s in cls.SETTINGS]
        assert 3 <= len(keys) <= 5
        for i, combo in enumerate(itertools.product(*(s["choices"] for s in cls.SETTINGS))):
            m, ps = make(cls, 3 + i % 6, i, **dict(zip(keys, combo)))
            run(m, ps, random.Random(i), .3)
        times = []
        for n in range(3, 9):
            m, ps = make(cls, n, n)
            times.append(run(m, ps, random.Random(n), .012))
            m, ps = make(cls, n, n)
            run(m, ps, random.Random(n), .05, drop=.01)
            m, ps = make(cls, n, n)              # nobody touches their phone
            assert run(m, ps, random.Random(n), 0) and m.result
            m, ps = make(cls, n, n)              # everybody leaves
            for p in ps:
                p.connected = False
            run(m, ps, random.Random(n), 0)
        print(f"{cls.name}: every setting, 3-8 players; default games {min(times)/60:.1f}-{max(times)/60:.1f} min")


def prompts():
    for name, sets in (("sinners", HAVE_YOU_EVER), ("scandal", {k: [a for a, _ in v] for k, v in STORIES.items()}),
                       ("headlines", {k: [b for _, b in v] for k, v in STORIES.items()}), ("endings", ENDINGS)):
        flat = [re.sub(r"\W", "", x.lower()) for v in sets.values() for x in v]
        assert len(set(flat)) == len(flat) >= 120, name
        assert all(len(v) >= 40 for v in sets.values())
        for x in (x for v in sets.values() for x in v):
            assert x == x.strip() and len(x) <= 80
            assert not re.search(r"\b(school|teen\w*|kid|kids|child\w*|student|minor|girl|boy|she|he|her|his)\b", x.lower()), x
    assert all(b.count("@") == 1 for v in STORIES.values() for _, b in v)
    assert all(len(x) <= scandal.MAX_LINE for v in ENDINGS.values() for x in v)
    for heat, ok in (("Flirty", {1}), ("Spicy", {1, 2}), ("Filthy-minded", {2, 3})):
        for cls, level in ((Sinners, sinners.LEVEL), (Scandal, scandal.LEVEL)):
            m, _ = make(cls, 5, heat=heat)
            got = [level[q] for q in (m.qs if cls is Sinners else m.stories)]
            assert set(got) == ok and got == sorted(got), (heat, got)
            if cls is Scandal:
                allowed = {x for lv in ok for x in ENDINGS[lv]}
                assert all(m.draw_card() in allowed for _ in range(200))
    m1, ps = make(Sinners, 4)
    m2 = Sinners(m1.room, ps)
    assert not set(m1.qs) & set(m2.qs), "playing again brings new prompts"
    print("prompts: unique, right heat, mild ones first, no repeats on a second game")


def views(m, skip=()):
    """Everything the big screen and the other phones receive."""
    return json.dumps([m.screen(), m.roster(), m.room.events, [m.phone(p) for p in m.ps if p.id not in skip]])


def sinners_private():
    """Swap two people's answers (yes/no/skip): nobody else may see any difference, at any moment."""
    for n in range(3, 9):
        for seed in range(12):
            r = random.Random(seed)
            answers = [r.choice(["yes", "no", "skip"]) for _ in range(n)]
            logs = []
            for swap in (False, True):
                m, ps = make(Sinners, n, seed)
                a = answers[:]
                if swap:
                    a[0], a[1] = a[1], a[0]
                log = []
                for p, v in zip(ps, a):
                    m.on_msg(p, {"t": "answer", "v": v})
                    log.append(views(m))        # includes the answering phone: it never echoes the answer
                step_to(m, "bet")
                log.append(views(m))
                assert m.answers == {} and "hit" not in m.screen()
                for p in ps:
                    m.on_msg(p, {"t": "bet", "n": 0})
                step_to(m, "reveal")
                log.append(views(m))
                logs.append(log)
            assert logs[0] == logs[1]
    # Before the reveal, answers change nothing that anyone receives.
    seen = set()
    for v in ("yes", "no", "skip"):
        m, ps = make(Sinners, 3, 1)
        for p in ps:
            m.on_msg(p, {"t": "answer", "v": v})
        a = views(m)
        step_to(m, "bet")
        seen.add((a, views(m)))
    assert len(seen) == 1, "a skip looks exactly like an answer"
    # Knowing your own answer and the result, you can never be sure that everybody else said yes, or that nobody else did.
    for n in range(3, 9):
        for mine in (0, 1):
            for a, b in bands(n):
                possible = {y for y in range(n) for devil in range(DEVIL + 1) if a <= y + mine + devil <= b}
                assert possible not in ({n - 1}, {0}), (n, mine, a, b)
        assert [k for a, b in bands(n) for k in range(a, b + 1)] == list(range(n + DEVIL + 1))
    print("sinners: swapped answers look identical, skips are invisible, 'everyone' is never provable")


def sinners_scores():
    m, ps = make(Sinners, 5, last=False)
    step_to(m, "bet")
    m.secret = 1
    for p, bet in zip(ps, ((1, False), (0, False), (1, True), (2, True), None)):
        if bet:
            m.on_msg(p, {"t": "bet", "n": bet[0], "all": bet[1]})
    step_to(m, "reveal")
    assert [m.scores[p.id] for p in ps] == [2, 1, 3, 0, 0]
    assert m.screen()["hush"] and not {"hit", "gain"} & set(m.phone(ps[0])), "phones wait for the big screen"
    while m.hush:
        m.step(DT)
    assert m.phone(ps[0])["gain"] == 2 and m.screen()["right"] == [ps[0].id, ps[2].id] and m.screen()["owned"] == []
    m.on_msg(ps[4], {"t": "own"})
    assert m.screen()["owned"] == [ps[4].id] and m.scores[ps[4].id] == 0
    m, ps = make(Sinners, 3, own=False)
    step_to(m, "reveal")
    m.on_msg(ps[0], {"t": "own"})
    assert not m.screen()["owned"]


def scandal_private():
    for seed in range(200):                      # opting out is always respected, and never announced
        m, ps = make(Scandal, 3 + seed % 6, seed)
        before = views(m, {ps[0].id})
        m.on_msg(ps[0], {"t": "hide", "on": True})
        assert views(m, {ps[0].id}) == before
        for p in ps:
            m.on_msg(p, {"t": "cast", "who": ps[0].id})
            assert "vote" not in m.screen() and "cast" not in m.screen()
        step_to(m, "star")
        assert m.star["id"] != ps[0].id
        assert m.cast == {}
    a = []
    for flip in (0, 1):                          # who voted for whom never shows
        m, ps = make(Scandal, 4, 5)
        for i, p in enumerate(ps):
            m.on_msg(p, {"t": "cast", "who": ps[(i + flip) % 2].id})
        step_to(m, "star")
        a.append(json.dumps([m.screen(), [m.phone(p) for p in ps]]))
    assert a[0] == a[1]
    for bow in (True, False):
        for n in range(3, 9):
            m, ps = make(Scandal, n, n, bow=bow)
            step_to(m, "write")
            for p in ps[1:]:
                m.on_msg(p, {"t": "line", "w": f"secret of {p.id}"})
                assert "secret of" not in views(m, {q.id for q in ps[1:]})
            m.on_msg(ps[0], {"t": "pass"})
            assert not m.screen()["wait"], "a skip counts as finished"
            step_to(m, "best")
            assert len(m.options) == n + (n < 6), "the house covers for a skip"
            assert all(set(o) == {"text"} for o in m.screen()["options"])
            for p in ps:
                assert sum(o["own"] for o in m.phone(p)["options"]) == (p is not ps[0])
            want = next(i for i, o in enumerate(m.options) if o["by"] == ps[1].id)
            m.on_msg(ps[1], {"t": "best", "n": want})
            assert ps[1].id not in m.votes, "no voting for yourself"
            for p in (ps[0], ps[2]):
                m.on_msg(p, {"t": "best", "n": want})
            step_to(m, "reveal")
            s = m.screen()
            assert all(set(o) == {"text", "votes"} for o in s["options"]) and s["top"] == [want]
            assert s.get("by") == (["P1"] if bow else None)
            assert all(r["s"] == "" for r in m.roster()), "running scores would unmask writers"
            assert m.scores[ps[1].id] == 4
    m, ps = make(Scandal, 3, 3)                  # a three-way tie still names only one writer
    step_to(m, "write")
    for p in ps:
        m.on_msg(p, {"t": "line", "w": f"tie {p.id}"})
    step_to(m, "best")
    for a, b in zip(ps, ps[1:] + ps[:1]):
        m.on_msg(a, {"t": "best", "n": next(i for i, o in enumerate(m.options) if o["by"] == b.id)})
    step_to(m, "reveal")
    assert m.screen()["tied"] and len(m.screen()["top"]) == len(m.screen()["by"]) == 1
    assert sorted(m.scores.values()) == [1, 1, 3]
    m, ps = make(Scandal, 4, 2)
    last = None
    while not m.over:
        step_to(m, "star")
        assert m.star["id"] is None or m.star["id"] != last, "nobody stars twice running"
        last = m.star["id"]
        while m.phase == "star":
            m.step(DT)
        while not m.over and m.phase != "cast":
            m.step(DT)
    print("scandal: opt-outs, skips, votes and losing writers all stay secret")


def junk():
    r = random.Random(1)
    kinds = "answer redo bet pass own next hide cast line card best type word x".split()
    values = [None, -5, 99, 0, 1, True, "x", "yes", [], {}, [1], 1e400, "<b>hi</b>" * 200]
    for cls in (Sinners, Scandal):
        m, ps = make(cls, 5, rounds=8)
        for _ in range(40000):
            msg = {"t": r.choice(kinds), **{k: r.choice(values) for k in r.sample(["v", "n", "w", "who", "on", "all"], 4)}}
            try:
                m.on_msg(r.choice(ps), msg)
            except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                pass                             # the server swallows exactly these
            m.step(.02)
            check(m)
            json.dumps(m.screen(), allow_nan=False)
            if m.over:
                m, ps = make(cls, 5, rounds=8)
    print("junk: survived")


def hidden():
    hub = Hub(Game(seed=0))
    for i in ("sinners", "scandal"):
        assert CARDS[i]["adult"] and i not in [c["id"] for c in hub.catalog()]
        hub.select(i)
        assert hub.sel != i
        assert len(CARDS[i]["tag"].split()) <= 5


if __name__ == "__main__":
    prompts()
    sinners_private()
    sinners_scores()
    scandal_private()
    full_games()
    junk()
    hidden()
    print("all good")
