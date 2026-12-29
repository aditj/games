"""Bugs an outside review found, so they stay fixed."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game                       # noqa: E402
from modes import MODES                     # noqa: E402
from modes.judge import *                   # noqa: E402,F403
import modes.judge as judge                 # noqa: E402

DT = 1 / 30


def make(mode, n, **opts):
    room = Game(seed=1)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    room.opts = opts
    return MODES[mode](room, ps, seed=1), ps


def run(m, until, limit=400):
    t = 0
    while not until() and t < limit:
        m.step(DT)
        t += DT
    assert t < limit
    return t


# An own question whose answer only turns foul once it's tidied must be refused, not crash the game later.
m, ps = make("quiz", 5)
import modes.quiz as quiz                   # noqa: E402
real, quiz.full_own = quiz.full_own, lambda v, rng: None
assert isinstance(m.check({"kind": "own"}, {"q": "What is my pet?", "a": "cat", "w": []}), str)
quiz.full_own = real

# "Who said this?": the writer gets locked in like everybody else, so they never stand out.
seen = 0
for seed in range(12):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(5)]
    room.opts = {}
    m = MODES["quiz"](room, ps, seed=seed)
    for _ in range(60000):
        if m.over:
            break
        if m.phase == "write":
            for p in ps:
                if m.at[p.id] < len(m.items[p.id]):
                    it = m.items[p.id][m.at[p.id]]
                    v = {"choice": 0, "all": 0, "number": 5}.get(it["kind"], f"word {p.id} {m.at[p.id]}")
                    m.on_msg(p, {"t": "skip" if it["kind"] == "own" else "ans", "k": m.at[p.id], "v": v})
        elif m.phase == "open" and m.cur.kind == "who":
            for p in ps:
                if p is not m.cur.sub:
                    m.on_msg(p, {"t": "lock", "r": m.n, "v": next(q.id for q in ps if q is not p)})
        elif m.phase == "hush" and m.cur.kind == "who":
            assert len(m.screen()["locked"]) == 5, "the writer stands out"
            seen += 1
        m.step(DT)
assert seen, "no such round came up"

# Changing your mind in Sinners stops the early finish and keeps your first answer until you give another.
m, ps = make("sinners", 5)
for p in ps:
    m.on_msg(p, {"t": "answer", "v": "yes"})
m.step(DT)
m.on_msg(ps[0], {"t": "redo"})
for _ in range(90):
    m.step(DT)
assert m.phase == "confess" and len(m.answers) == 5

# Unlocking in Foul Play gives the time back.
m, ps = make("foulplay", 5)
run(m, lambda: m.phase == "hunt")
for p in ps:
    for k in ("s", "i", "r"):
        try:
            m.on_msg(p, {"t": "mark", "k": k, "v": 0})
        except (KeyError, ValueError):
            pass
    for k in __import__("modes.foulplay", fromlist=["KEYS"]).KEYS:
        m.on_msg(p, {"t": "mark", "k": k, "v": 0})
    m.on_msg(p, {"t": "lock"})
assert len(m.locked) == 5
m.step(DT)
m.on_msg(ps[0], {"t": "unlock"})
for _ in range(150):
    m.step(DT)
assert m.phase == "hunt" and m.timer > 100

# Bad Alibi: the verdict, the votes shown and the scores all use the same votes.
m, ps = make("alibi", 5)
run(m, lambda: m.phase == "last")
thief = m.by_id(m.thief)
good = [p for p in ps if p is not thief]
m.point = {good[0].id: thief.id, good[1].id: thief.id, good[2].id: thief.id, good[3].id: good[0].id, thief.id: good[0].id}
good[2].connected = False
m.accuse()
assert m.accused is None and good[2].id not in m.screen()["votes"] and len(m.final) == 4
run(m, lambda: m.phase == "truth")
assert m.gain[good[2].id] == 0
good[1].connected = good[2].connected = good[3].connected = False
run(m, lambda: m.over)          # two left: no pointless extra round

# The Name Judge: votes for someone who left can be cast again.
room = Game(seed=1)
ps = [room.add_player(f"P{i}") for i in range(5)]
cls = next(c for c in vars(judge).values() if isinstance(c, type) and hasattr(c, "decide"))
j = cls(room, __import__("random").Random(1))
for p in ps[:4]:
    j.vote(p, ps[4].id)
ps[4].connected = False
for _ in range(40):
    j.step(DT)
assert j.phase == "vote" and not j.votes
print("all good")
