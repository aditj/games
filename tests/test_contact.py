"""Contact: rules, scores, matching, dropouts, junk and secrecy.  Run: uv run tests/test_contact.py"""

import json
import random
import re
import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from game import Game
from modes import CARDS, Hub, contact
from modes.fuse import COMMON, is_word

DT = 1 / 30


def make(n=4, seed=1, word=None, **opts):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    hub = Hub(room)
    hub.select("contact")
    for k, v in opts.items():
        hub.set_option("contact", k, v)
    hub.start()
    m = hub.active
    m.rng.seed(seed)
    if word:
        hub.on_msg(m.boss, {"t": "secret", "w": word})
        assert m.phase == "play" and m.word == word, m.notes
    return hub, m, [p for p in ps if p is not m.boss]


def run(hub, seconds):
    for _ in range(round(seconds / DT)):
        hub.step(DT)


def until(hub, *phases, limit=400):
    t = 0
    while hub.active.phase not in phases and not hub.active.over:
        hub.step(DT)
        t += DT
        assert t < limit, (hub.active.phase, phases)
    return t


def clue(hub, p, w, text="a clue"):
    hub.on_msg(p, {"t": "clue", "w": w, "c": text})
    return hub.active.clues[-1]["n"] if hub.active.clues else None


def call(hub, p, n, w):
    hub.on_msg(p, {"t": "contact", "n": n, "w": w})


def words():
    yes = """castle castles, cherry cherries, box boxes, castle castel, tomorrow tommorow, receive recieve, colour color,
        pineapple pineaple, organise organize, bus buses, cat cats, theatre theater, elephant elefant""".split(",")
    no = """horse house, cat car, plane planet, castle cattle, stare store, cape cap, canes can, princess prince, glass glad""".split(",")
    for pair in yes:
        a, b = pair.split()
        assert contact.same(a, b) and contact.same(b, a), pair
    for pair in no:
        a, b = pair.split()
        assert not contact.same(a, b) and not contact.same(b, a), pair
    assert contact.norm(" Café-Crème! ") == "cafecreme"
    for w, text in (("castle", "a big CASTLE"), ("castle", "sandcastles"), ("castle", "c a s t l e"), ("castle", "castel in spain"), ("cat", "two cats")):
        assert contact.gives_away(w, text), (w, text)
    for w, text in (("castle", "where a king lives"), ("cat", "good education"), ("cat", "says meow")):
        assert not contact.gives_away(w, text), (w, text)
    everything = contact.EASY + contact.MEDIUM + contact.HARD
    assert len(set(everything)) == len(everything) > 180
    for w in everything:
        assert is_word(w) and contact.MIN_SECRET <= len(w) <= contact.MAX_SECRET, w
        assert sum(c.startswith(w[:3]) for c in COMMON[:25000]) >= 4, f"{w}: too few words to give clues for"
    print(f"words: typos, plurals, giveaways, {len(everything)} secrets")


def rules():
    hub, m, (a, b, c) = make(word="castle")
    boss = m.boss
    # Clues that can't be used say why, and only to the person who typed them.
    for w, text, why in (("dog", "woof", "start with C"), ("ca", "x", "3 letters"), ("camel", "a camel", "has the word"), ("12", "x", "3 letters")):
        clue(hub, a, w, text)
        assert not m.clues and why in m.phone(a)["note"]["text"] and not m.phone(b)["note"], w
    hub.on_msg(boss, {"t": "clue", "w": "camel", "c": "humps"})
    assert not m.clues, "the wordmaster gives no clues"
    n = clue(hub, a, "camel", "humps")
    clue(hub, a, "carrot", "a second one")
    assert len(m.clues) == 1 and m.phone(a)["mine"] == "camel" and not m.phone(a)["note"]
    call(hub, a, n, "camel")
    hub.step(DT)
    assert m.phase == "play", "you can't answer your own clue"
    hub.on_msg(boss, {"t": "block", "n": n, "w": "camel"})
    assert m.phase == "play", "no blocking before a contact"
    # A match, with somebody joining in, opens a letter.
    call(hub, b, n, "camels")
    hub.step(DT)
    assert m.phase == "count" and m.live["n"] == n
    call(hub, c, n, "cactus")
    hub.on_msg(a, {"t": "back"})
    assert m.clues and m.live, "too late to take it back"
    until(hub, "reveal")
    assert m.show["kind"] == "match" and m.n == 1
    assert m.scores[a.id] == m.scores[b.id] == contact.MATCH and m.scores[c.id] == 0
    until(hub, "play")
    assert m.prefix == "ca"
    clue(hub, a, "camel", "again")
    assert not m.clues and "already" in m.phone(a)["note"]["text"]
    # A block, on the last try.
    n = clue(hub, a, "candle", "wax")
    call(hub, b, n, "candle")
    hub.step(DT)
    for w in ("carrot", "carrot", "dog", "castle", "candy"):
        hub.on_msg(boss, {"t": "block", "n": n, "w": w})
    assert m.tries == ["carrot", "candy"], "repeats, wrong letters and your own word cost nothing"
    hub.on_msg(boss, {"t": "block", "n": n + 5, "w": "candle"})
    assert m.phase == "count", "a late answer to an older contact is ignored"
    hub.on_msg(boss, {"t": "block", "n": n, "w": "CANDEL"})
    assert m.phase == "reveal" and m.show["kind"] == "block" and m.scores[boss.id] == contact.BLOCK
    assert not m.show["locks"] and m.scores[a.id] == contact.MATCH
    until(hub, "play")
    assert m.prefix == "ca"
    # No tries left: a right answer no longer counts.
    n = clue(hub, a, "carpet", "on the floor")
    call(hub, b, n, "carpet")
    hub.step(DT)
    for w in ("cat", "can", "cab", "carpet"):
        hub.on_msg(boss, {"t": "block", "n": n, "w": w})
    assert m.phase == "count" and len(m.tries) == 3
    call(hub, c, n, "carpet")
    assert until(hub, "reveal") < 2, "nothing left to wait for"
    assert m.scores[c.id] == contact.MATCH
    # Another live clue that no longer fits goes away; one that fits stays.
    x, y = clue(hub, b, "cabbage", "green"), clue(hub, c, "cast", "the actors")
    until(hub, "play")
    assert m.prefix == "cas" and [q["n"] for q in m.clues] == [y] and "no longer fits" in m.phone(b)["note"]["text"] and x != y
    # A miss burns the clue.
    call(hub, b, y, "cash")
    until(hub, "reveal")
    assert m.show["kind"] == "miss" and m.show["locks"] == [{"id": b.id, "w": "cash", "ok": False}]
    until(hub, "play")
    assert not m.clues and m.prefix == "cas"
    # One guess at the secret per letter.
    hub.on_msg(b, {"t": "guess", "w": "casino"})
    hub.on_msg(b, {"t": "guess", "w": "castle"})
    assert m.phase == "play" and not m.phone(b)["guess"]
    before = m.scores[a.id]
    hub.on_msg(a, {"t": "guess", "w": "castel"})
    assert m.phase == "end" and m.why == "found" and m.scores[a.id] == before + contact.FOUND
    assert m.scores[boss.id] == contact.BLOCK, "nothing for holding out once it's found"
    print("rules: clues, matches, blocks, misses, joining in, guesses")


def special_cases():
    # The clue is for the secret word itself.
    hub, m, (a, b, c) = make(word="castle")
    n = clue(hub, a, "castle", "a king lives there")
    call(hub, b, n, "castle")
    hub.step(DT)
    hub.on_msg(m.boss, {"t": "block", "n": n, "w": "castle"})
    assert m.phase == "count" and not m.tries and "own secret" in m.phone(m.boss)["note"]["text"]
    until(hub, "reveal")
    assert m.show["kind"] == "found"
    until(hub, "end")
    assert m.why == "found" and m.scores[a.id] == m.scores[b.id] == contact.FOUND
    # Several contacts: one countdown at a time, in order, and a word can't score twice.
    hub, m, (a, b, c) = make(word="castle")
    x, y, z = clue(hub, a, "camel", "1"), clue(hub, b, "carrot", "2"), clue(hub, c, "camel", "3")
    call(hub, b, x, "camel")
    hub.step(DT)
    call(hub, c, y, "carrot")
    call(hub, a, z, "camel")
    assert m.live["n"] == x and len(m.calls) == 2
    until(hub, "reveal")
    until(hub, "count")
    assert m.live["n"] == y and [q["n"] for q in m.clues] == [y], "the second camel is gone"
    until(hub, "reveal")
    until(hub, "play")
    assert m.prefix == "cas"
    # A waiting answer that no longer fits is handed back, and its countdown doesn't happen.
    hub, m, (a, b, c) = make(word="castle")
    x, y = clue(hub, a, "camel", "1"), clue(hub, b, "cast", "2")
    call(hub, b, x, "camel")
    call(hub, c, y, "crew")
    until(hub, "reveal")
    until(hub, "play")
    run(hub, 1)
    assert m.phase == "play" and m.clues[0]["n"] == y and not m.clues[0]["locks"] and "no longer fits" in m.phone(c)["note"]["text"]
    # A word that arrives just after zero still counts; one that arrives long after doesn't.
    hub, m, (a, b, c) = make(word="castle")
    n = clue(hub, a, "camel", "x")
    call(hub, b, n, "cat")
    hub.step(DT)
    while m.timer > -contact.GRACE + .3:
        hub.step(DT)
    assert m.phase == "count" and m.screen()["timer"] == 0
    hub.on_msg(m.boss, {"t": "block", "n": n, "w": "camel"})
    assert m.show["kind"] == "block"
    # The last letter ends the word, and nobody gets the holding-out points.
    hub, m, (a, b, c) = make(word="cats", clock=240)
    for w in ("camel", "cable", "catalogue"):
        until(hub, "play")
        n = clue(hub, a, w, "x")
        call(hub, b, n, w)
        until(hub, "reveal")
    until(hub, "end")
    assert m.why == "out" and m.n == 4 and m.boss.id not in m.gain
    assert m.screen()["end"]["word"] == "cats"
    # Said out loud, taken back, and the wordmaster's own word.
    hub, m, (a, b, c) = make(word="castle")
    clue(hub, a, "camel", "   ")
    assert m.clues[0]["text"] == ""
    hub.on_msg(a, {"t": "back"})
    assert not m.clues and m.phone(a)["mine"] is None
    hub, m, _ = make()
    for w in ("cat", "zzzzqq", "", "a" * 30, "dog dog"):
        hub.on_msg(m.boss, {"t": "secret", "w": w})
        assert m.phase == "pick" and m.phone(m.boss)["note"]
    hub.on_msg(_[0], {"t": "choose", "i": 0})
    assert m.phase == "pick"
    hub.on_msg(m.boss, {"t": "choose", "i": 2})
    assert m.word == m.options[2]
    # Clues are clipped and cleaned.
    clue(hub, _[0], m.word[0] + "aaa", "x\n\t" + "y" * 500 + "\u202e")
    assert len(m.clues[0]["text"]) == contact.MAX_CLUE and "\n" not in m.clues[0]["text"]
    print("special cases: the secret as a clue, queues, late words, last letter, own words")


def nobody_responds():
    for n in (3, 5, 8):
        for clock in (90, 150, 240):
            hub, m, _ = make(n, clock=clock)
            t = until(hub, "never", limit=7200)
            assert abs(t - m.turns * (contact.PICK + clock + contact.END)) < 3, (n, clock, t)
            assert m.turns == (6 if n == 3 else n) and min(m.scores.values()) > contact.HELD
    print("nobody responds: free letters come, and every word still ends on time")


def dropouts():
    # The wordmaster leaves while choosing: skipped, then asked again at the end.
    hub, m, rest = make(4)
    first = m.boss
    first.connected = False
    run(hub, 12)
    assert m.boss is not first and m.queue[-1] is first and m.turn == 1
    first.connected = True
    turns = Counter([m.boss.id])
    while not m.over:
        turns[m.boss.id] += m.phase == "pick" and m.timer > contact.PICK - DT / 2
        hub.step(DT)
    assert set(turns.values()) == {1} and len(turns) == 4, turns
    # The wordmaster leaves mid-word: we wait a bit, then move on. A quick return changes nothing.
    hub, m, (a, b, c) = make(word="castle")
    boss = m.boss
    boss.connected = False
    run(hub, 10)
    boss.connected = True
    run(hub, 1)
    assert m.phase == "play" and m.phone(boss)["word"] == "castle" and m.gone == 0
    boss.connected = False
    run(hub, contact.AWAY + 1)
    assert m.phase == "end" and m.why == "left"
    # A guesser's clue still works while they are away, and is theirs when they come back.
    hub, m, (a, b, c) = make(word="castle")
    n = clue(hub, a, "camel", "x")
    a.connected = False
    run(hub, 2)
    call(hub, b, n, "camel")
    hub.step(DT)
    a.connected = True
    assert m.phone(a)["mine"] == "camel" and m.phone(b)["locks"] == {str(n): "camel"}
    until(hub, "reveal")
    assert m.scores[a.id] == contact.MATCH
    # Too few guessers, for too long: the game ends rather than dragging on.
    hub, m, (a, b, c) = make(word="castle")
    a.connected = b.connected = False
    run(hub, contact.FEW + contact.END + 2)
    assert m.over and m.result["sub"]
    # Everyone leaves, at any moment.
    for seed in range(6):
        hub, m, rest = make(5, seed=seed)
        run(hub, seed * 9)
        for p in m.ps:
            p.connected = False
        until(hub, "never", limit=300)
        assert m.over
    print("dropouts: wordmaster, guessers, everybody; rejoining keeps your place")


def shown(v):
    """All the text in a view, without the names of its fields."""
    if isinstance(v, dict):
        return " ".join(shown(x) for k, x in v.items() if k not in ("phase", "kind", "why") and x not in ("match", "found", "miss", "block"))
    return " ".join(map(shown, v)) if isinstance(v, (list, tuple)) else str(v).lower() if isinstance(v, str) else ""


def leaks(m):
    """No screen or phone may show a word its owner hasn't revealed."""
    hidden = {}
    for c in m.clues:
        hidden.setdefault(c["word"], set()).add(c["by"])
        for pid, w in c["locks"].items():
            hidden.setdefault(w, set()).add(pid)
    if m.word and m.phase != "end":
        hidden.setdefault(m.word, set()).add(m.boss.id)
    # Words already said in public (or that are just the letters on show) give nothing away.
    public = {*m.used, *m.tries, *m.wrong, m.prefix}
    if m.show:
        public |= {m.show["word"], *(x["w"] for x in m.show["locks"])}
    views = {None: m.screen(), **{p.id: m.phone(p) for p in m.ps}}
    for who, view in views.items():
        note = (view.get("note") or {}).get("text", "")
        # Notes put players' words in capitals; "already" ones only repeat what that player just typed.
        view["note"] = "" if "already" in note else " ".join(re.findall(r"\b[A-Z]{2,}\b", note))
        text = shown(view)
        for w, owners in hidden.items():
            if w not in public and who not in owners and not m.prefix.startswith(w):
                assert not re.search(rf"\b{w}\b", text), (who, w, m.phase, view)


WORDS_BY = {}
for w in COMMON[:20000]:
    if len(w) > 3:
        for k in range(1, 13):
            WORDS_BY.setdefault(w[:k], []).append(w)


def friends(hub, rng, skill=.5):
    """Pretend people: they give clues, sometimes know what's meant, and sometimes block it."""
    m = hub.active
    p = rng.choice(m.ps)
    if m.phase == "pick" and p is m.boss:
        hub.on_msg(p, {"t": "choose", "i": rng.randrange(4)})
    elif m.phase == "count" and p is m.boss:
        right = rng.random() < skill * .4
        hub.on_msg(p, {"t": "block", "n": m.live["n"], "w": m.live["word"] if right else rng.choice(WORDS_BY.get(m.prefix, ["x"]))})
    elif p is not m.boss and m.phase in ("play", "count", "reveal"):
        others = [c for c in m.clues if c["by"] != p.id and p.id not in c["locks"]]
        if others and rng.random() < .5:
            c = rng.choice(others)
            w = c["word"] if rng.random() < skill else rng.choice(WORDS_BY.get(m.prefix, ["x"]))
            hub.on_msg(p, {"t": "contact", "n": c["n"], "w": w})
        elif rng.random() < .05:
            w = m.word if rng.random() < .1 * m.n else rng.choice(WORDS_BY.get(m.prefix, ["x"]))
            hub.on_msg(p, {"t": "guess", "w": w})
        else:
            hub.on_msg(p, {"t": "clue", "w": rng.choice(WORDS_BY.get(m.prefix, ["x"])), "c": f"clue {rng.randrange(99)}"})


def full_games():
    rng = random.Random(5)
    settings, took, whys, boss_pts, guess_pts = CARDS["contact"]["settings"], [], Counter(), [], []
    assert 3 <= len(settings) <= 5
    plans = [(n, {s["key"]: v}) for s in settings for v in s["choices"] for n in (3, 8)]
    plans += [(rng.randint(3, 8), {s["key"]: rng.choice(s["choices"]) for s in settings}) for _ in range(30)]
    plans += [(n, {}) for n in range(3, 9)]
    shell = {"t", "mode", "over", "result", "need", "ps", "id", "name", "color", "in"}
    for seed, (n, opts) in enumerate(plans):
        hub, m, _ = make(n, seed=seed, **opts)
        assert all(m.opt[k] == v for k, v in opts.items())
        turns, t, tick = Counter(), 0, 0
        while not m.over:
            fresh = m.phase == "pick" and m.timer == contact.PICK
            turns[m.boss.id] += fresh
            if rng.random() < DT * n / 6:
                friends(hub, rng)
            if tick % 60 == 0:
                leaks(m)
                assert not shell & set(m.screen()) and not shell & set(m.phone(m.ps[0]))
            if m.phase == "count":
                assert len(m.tries) <= m.opt["tries"] and m.timer <= m.opt["count"]
            was = m.phase
            hub.step(DT)
            if m.phase == "end" != was:
                whys[m.why] += 1
                boss_pts.append(m.gain.get(m.boss.id, 0))
                guess_pts.append(sum(v for k, v in m.gain.items() if k != m.boss.id) / (n - 1))
            t, tick = t + DT, tick + 1
            assert t < 7200, (n, opts)
        want = {"auto": 2 if n == 3 else 1}.get(m.opt["turns"], m.opt["turns"])
        assert set(turns.values()) == {want} and len(turns) == n, (turns, n, opts)
        took.append(t / 60)
    assert {"found", "time"} <= set(whys)
    print(f"full games: {len(plans)} finished with 3-8 players and every setting, {min(took):.0f}-{max(took):.0f} min; ends {dict(whys)}; "
          f"a word is worth {sum(boss_pts) / len(boss_pts):.1f} to the wordmaster, {sum(guess_pts) / len(guess_pts):.1f} to each guesser")


def junk():
    rng = random.Random(3)
    values = [None, -5, 0, 1, 99, "x", "", "castle", "camel", [], {}, [1, "a"], float("inf"), float("nan"), True, "🙂" * 90, "<img src=x onerror=alert(1)>", "\x00"]
    for seed in range(6):
        hub, m, _ = make(5, seed=seed)
        for i in range(15000):
            msg = {"t": rng.choice("choose secret clue contact block back guess type word".split())}
            for k in rng.sample(["w", "i", "n", "c"], rng.randint(0, 4)):
                msg[k] = rng.choice(values)
            try:
                hub.on_msg(rng.choice(m.ps), msg)
            except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                pass
            hub.step(DT)
            if i % 20 == 0:
                json.dumps([hub.screen_state(), *(hub.phone_state(p) for p in m.ps)], allow_nan=False)
            if m.over:
                break
        assert m.over or m.turn > 1
    print("junk messages: survived")


if __name__ == "__main__":
    t0 = time.perf_counter()
    for check in (words, rules, special_cases, nobody_responds, dropouts, full_games, junk):
        check()
    print(f"all good, in {time.perf_counter() - t0:.0f}s")
