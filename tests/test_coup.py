"""Pigeon Coup.  Run: uv run tests/test_coup.py"""

import itertools
import json
import random
import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from game import Game
from modes import CARDS, Hub, coup

DT = 1 / 10
SHELL = {"t", "mode", "over", "result", "need", "ps", "id", "name", "color", "in"}
SIDE = coup.SIDE


def new(n=5, seed=0, deal=True, **opts):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(n)]
    hub = Hub(room)
    hub.select("coup")
    for k, v in opts.items():
        hub.set_option("coup", k, v)
    random.seed(seed)
    hub.start()
    m = hub.active
    assert m and all(m.opt[k] == v for k, v in opts.items())
    hub.active = m = coup.Coup(room, ps, seed)
    if deal:
        for p in ps:
            hub.on_msg(p, {"t": "ready"})
        until(hub, "nominate")
    return hub, m, ps


def until(hub, *phases, limit=400):
    t = 0
    while hub.active.phase not in phases and not hub.active.over:
        hub.step(DT)
        t += DT
        assert t < limit, (hub.active.phase, phases)
    return hub.active


def elect(hub, m, deputy=None, yes=True):
    """Nominate and vote; stops once the votes are on show."""
    until(hub, "nominate")
    hub.on_msg(m.by_id(m.chair), {"t": "choose", "v": deputy or m.targets()[0]})
    assert m.phase == "vote", (m.phase, deputy, m.targets())
    for p in m.alive():
        hub.on_msg(p, {"t": "vote", "v": yes})
    until(hub, "tally")
    assert m.elected == yes


def rule(hub, m, card, deputy=None):
    """A whole round that passes `card`, up to the talking (or the end)."""
    elect(hub, m, deputy)
    m.deck[:3] = [card] * 3
    until(hub, "chair")
    hub.on_msg(m.by_id(m.chair), {"t": "card", "v": 0})
    hub.on_msg(m.by_id(m.deputy), {"t": "card", "v": 1})
    assert m.phase == "enact" and m.track[-1]["card"] == card
    until(hub, "talk", "end")


def skip(hub, m):
    for p in m.alive():
        hub.on_msg(p, {"t": "ready"})
    m.timer = min(m.timer, .4)
    hub.step(.5)


def safe(m):
    """Someone who may be deputy and isn't King Coo."""
    return next(i for i in m.targets() if i != m.king)


def wins():
    for n in range(5, 9):
        for length in ("short", "full"):
            for card, side in (("h", "people"), ("p", "pigeons")):
                hub, m, ps = new(n, n, length=length)
                while m.phase != "end":
                    until(hub, "nominate")
                    rule(hub, m, card, safe(m))
                    if m.phase == "talk":
                        skip(hub, m)
                        if m.phase == "power" and m.power == "evict":
                            hub.on_msg(m.by_id(m.chair), {"t": "choose", "v": safe(m)})
                        elif m.phase == "power":
                            m.timer = 0
                assert m.won == side and m.passed[card] == m.goal[card], (n, length, card, m.passed, m.won)
                until(hub, "over")
                assert m.over and all(m.scores[i] == (SIDE[r] == side) for i, r in m.role.items())
                assert {r["v"] for r in m.result["rows"]} == {"King Coo", "Pigeon", "Resident"}
    hub, m, _ = new(6, 3)                         # King Coo as deputy is harmless before three pigeon rules, fatal after
    for danger in (2, 3):
        until(hub, "nominate")
        if m.chair == m.king:
            m.chair = next(i for i in m.living if i != m.king)
        m.passed["p"], m.limits = danger, set()
        elect(hub, m, m.king)
        until(hub, "chair", "end")
        assert (m.phase == "end") == (danger == 3)
        if danger == 2:
            m.go("after", 0)
    assert m.won == "pigeons"
    hub, m, _ = new(6, 4)                         # anyone else is publicly cleared
    m.passed["p"] = 3
    who = safe(m)
    elect(hub, m, who)
    until(hub, "check")
    until(hub, "chair")
    assert m.cleared == {who} == set(m.screen()["cleared"])
    print("wins: both rule tracks at 5-8 players and both lengths, King Coo elected, King Coo thrown out (below)")


def power(n, count, name, seed=1, **opts):
    """A game where the chair is about to use the power given by pigeon rule `count`."""
    hub, m, ps = new(n, seed, **opts)
    m.passed["p"] = count - 1
    rule(hub, m, "p", safe(m))
    assert m.power == name, (n, count, m.power)
    assert m.screen()["power"] == name
    skip(hub, m)
    assert m.phase == "power", m.phase
    return hub, m, m.by_id(m.chair)


def powers():
    for n in range(5, 9):
        for length in ("short", "full"):
            m = new(n, length=length)[1]
            want = {5: ["peek", "special", "evict", "evict"], 7: ["peek", "inspect", "special", "evict", "evict"]}[5 if n < 7 else 7]
            got = [m.powers[k] for k in sorted(m.powers)]
            assert got == (want if length == "full" or n < 7 else want[1:]) and max(m.powers) == m.goal["p"] - 1, (n, length, m.powers)
    hub, m, chair = power(5, 2, "peek")
    note = m.phone(chair)["notes"][-1]
    assert note["cards"] == m.deck[:3] and not any(m.phone(p)["notes"] for p in m.ps if p is not chair)
    hub.on_msg(chair, {"t": "ready"})
    assert m.phase == "after"
    for want in ("people", "pigeons"):
        hub, m, chair = power(7, 2, "inspect", seed=2)
        who = next(i for i in m.targets() if SIDE[m.role[i]] == want)
        hub.on_msg(chair, {"t": "choose", "v": who})
        assert m.phone(chair)["notes"][-1]["side"] == want and m.phase == "after"
        assert not any(m.phone(p)["notes"] for p in m.ps if p is not chair)
        m.phase, m.power = "power", "inspect"
        assert who not in m.targets()               # not the same person twice
    hub, m, chair = power(6, 3, "special")
    seat, pick = m.seat, m.targets()[1]
    hub.on_msg(chair, {"t": "choose", "v": pick})
    until(hub, "nominate")
    assert m.chair == pick and m.seat == seat
    m.go("after", 0)
    hub.step(DT)
    assert m.chair == m.ps[(seat + 1) % 6].id        # then back to the usual order
    hub, m, chair = power(6, 4, "evict")
    who = safe(m)
    hub.on_msg(chair, {"t": "choose", "v": who})
    assert who not in m.living and m.phase == "after" and who in m.cleared and not m.screen()["roles"]
    dead = m.by_id(who)
    until(hub, "nominate")
    assert who not in m.targets()
    hub.on_msg(m.by_id(m.chair), {"t": "choose", "v": who})
    assert m.phase == "nominate"
    hub.on_msg(m.by_id(m.chair), {"t": "choose", "v": m.targets()[0]})
    hub.on_msg(dead, {"t": "vote", "v": True})
    assert dead.id not in m.votes
    hub.room.events.clear()
    for _ in range(5):
        hub.on_msg(dead, {"t": "heckle", "v": 1})
    hub.on_msg(chair, {"t": "heckle", "v": 1})
    assert [e["k"] for e in hub.room.events] == ["heckle"]    # one at a time, and only from outside
    seen = [new_chair(hub, m) for _ in range(8)]
    assert who not in seen and set(seen) == m.living
    hub, m, chair = power(6, 4, "evict", reveal=True)
    who = safe(m)
    hub.on_msg(chair, {"t": "choose", "v": who})
    assert m.screen()["roles"] == {who: SIDE[m.role[who]]}
    for seed in range(20):                         # King Coo thrown out
        hub, m, chair = power(6, 4, "evict", seed=seed)
        if chair.id != m.king:
            hub.on_msg(chair, {"t": "choose", "v": m.king})
            assert m.phase == "end" and m.won == "people"
            break
    else:
        raise AssertionError
    for n, count, name in ((5, 2, "peek"), (7, 2, "inspect"), (6, 3, "special"), (6, 4, "evict")):
        hub, m, chair = power(n, count, name)      # nobody does anything: nobody is thrown out
        until(hub, "after")
        assert len(m.living) == n
        until(hub, "nominate")
    print("powers: peek, inspect, special chair, throw out, all with timeouts; the thrown-out player can only heckle")


def new_chair(hub, m):
    m.go("after", 0)
    hub.step(DT)
    return m.chair


def votes_and_limits():
    for n in range(5, 9):
        hub, m, ps = new(n, n)
        first, dep = m.chair, m.targets()[0]
        rule(hub, m, "h", dep)
        skip(hub, m)
        assert m.phase == "nominate" and m.limits == ({dep} if n == 5 else {first, dep})
        assert not m.limits & set(m.targets())
        hub.on_msg(m.by_id(m.chair), {"t": "choose", "v": dep})
        assert m.phase == "nominate" or dep == m.chair
        for k in range(1, 4):
            elect(hub, m, yes=False)
            assert m.failed == k == m.screen()["failed"]
            before, top = dict(m.passed), m.deck[0]
            until(hub, "nominate", "enact")
        assert m.phase == "enact" and m.passed[top] == before[top] + 1 and m.track[-1]["riot"]
        assert not m.limits and m.failed == 0
        until(hub, "talk")
        assert m.power is None                      # no power from a rule nobody chose
        assert "claim" not in m.phone(m.by_id(m.chair))
    hub, m, ps = new(6)                             # a tie fails, and changing your mind counts
    hub.on_msg(m.by_id(m.chair), {"t": "choose", "v": m.targets()[0]})
    for i, p in enumerate(ps):
        hub.on_msg(p, {"t": "vote", "v": True})
    for p in ps[:3]:
        hub.on_msg(p, {"t": "vote", "v": False})
    until(hub, "tally")
    assert not m.elected and len(m.votes) == 6
    print("votes: ties fail, three failures pass the top card, limits apply and are cleared")


def cards_and_deck():
    for n in range(5, 9):
        hub, m, ps = new(n, n)
        total, shuffles = Counter({"h": coup.DECK[n][0], "p": coup.DECK[n][1]}), 0
        for _ in range(40):
            until(hub, "nominate")
            m.passed, m.living, m.track[:] = {"h": 0, "p": 0}, set(m.ids), []
            keep, old = m.log[:], len(m.deck)
            elect(hub, m, safe(m))
            until(hub, "chair")
            assert len(m.hand) == 3
            a, b = m.by_id(m.chair), m.by_id(m.deputy)
            drew = m.hand[:]
            hub.on_msg(b, {"t": "card", "v": 0})
            hub.on_msg(a, {"t": "card", "v": 7})
            assert m.phase == "chair" and "cards" not in m.phone(b)
            hub.on_msg(a, {"t": "card", "v": 1})
            assert m.phase == "deputy" and m.log[-1] == {"riot": False, "drew": drew, "bin": drew[1], "got": [drew[0], drew[2]]}
            assert m.phone(b)["cards"] == [drew[0], drew[2]] and "cards" not in m.phone(a)
            hub.on_msg(b, {"t": "card", "v": 0})
            assert m.phase == "enact" and m.track[-1]["card"] == drew[0]
            # In the real game a passed rule leaves the deck; put it back here so the deck can run for ever.
            m.discard.append(drew[0])
            assert Counter(m.deck + m.discard) == total and len(m.deck) >= 3
            shuffles += len(m.deck) > old
            m.go("after", 0)
            hub.step(DT)
            assert len(m.log) == len(keep) + 1
        assert shuffles >= 5
    print("cards: draw 3, bin 1, pass 1; the deck reshuffles with nothing lost, 160 rounds")


def secrets(m, hub, events):
    """Nothing anyone shouldn't know. Compares with a copy of the game where every secret is changed."""
    if m.phase == "end" or m.over:
        return
    tv = json.dumps([hub.screen_state(), events, m.lines])
    for word in ('"role"', '"king"', '"pigeon"', '"resident"', '"drew"', '"got"', '"hand"', '"mates"', '"notes"', '"bets"', '"nose"'):
        assert word not in tv, (word, m.phase)
    roles, hand, deck, notes, log, bets, nose, votes = m.role, m.hand, m.deck, m.notes, m.log, m.bets, m.nose, m.votes
    screen, phones = m.screen(), {p.id: m.phone(p) for p in m.ps}
    for p in m.ps:
        v = phones[p.id]
        if roles[p.id] == "resident" or roles[p.id] == "king" and not m.king_knows:
            assert "mates" not in v
        assert ("cards" in v) == (p.id == m.actor and m.phase in ("chair", "deputy"))
    try:
        ids = [p.id for p in m.ps]
        m.role = dict(zip(ids, [roles[i] for i in ids[1:] + ids[:1]]))
        flip = lambda cs: ["h" if c == "p" else "p" for c in cs]
        m.hand, m.deck, m.log = flip(hand), flip(deck), []
        m.notes, m.bets, m.nose = {i: [{"k": "peek", "round": 9, "cards": ["h"]}] for i in ids}, {}, {}
        if m.phase == "vote":
            m.votes = {i: not v for i, v in votes.items()}
        if not m.opt["reveal"]:
            assert m.screen() == screen, m.phase
        for p in m.ps:                             # everything about others that depends on a secret must be on this list
            now, mine = m.phone(p), {"role", "mates", "notes", "cards", "bet", "nose", "vote"}
            assert {k: v for k, v in now.items() if k not in mine} == {k: v for k, v in phones[p.id].items() if k not in mine}
        # and this phone must not change at all if only the others swap places
        m.role, m.hand, m.deck, m.log, m.notes, m.bets, m.nose, m.votes = roles, hand, deck, log, notes, bets, nose, votes
        blind = [p for p in m.ps if roles[p.id] == "resident"]
        for p in blind[:2]:
            others = [i for i in ids if i != p.id]
            m.role = {p.id: "resident", **dict(zip(others, [roles[i] for i in others[1:] + others[:1]]))}
            m.votes = {i: v if i == p.id else not v for i, v in votes.items()} if m.phase == "vote" else votes
            m.notes = {i: notes[i] if i == p.id else [] for i in ids}
            m.nose = {i: s for i, s in nose.items() if i == p.id}
            m.hand = hand if p.id == m.actor else flip(hand)
            assert m.phone(p) == phones[p.id], m.phase
    finally:
        m.role, m.hand, m.deck, m.log, m.notes, m.bets, m.nose, m.votes = roles, hand, deck, log, notes, bets, nose, votes


def move(hub, m, p, trust, smart):
    """One tap from one player, read from their own phone only."""
    v, say, r = m.phone(p), lambda **k: hub.on_msg(p, k), random.random
    ph, bad = v["phase"], v["role"] != "resident"
    mates = {x["n"] for x in v.get("mates", [])}
    liked = lambda q: trust[p.id][q["id"]] + r() * .5
    if ph in ("deal", "talk", "end") and not v["ready"]:
        if "claim" in v and v["claim"]["v"] is None:
            real = m.log[-1]["drew" if v["isChair"] else "got"].count("p")
            say(t="claim", v=min(v["claim"]["of"], real + (bad and r() < .7)) if smart else random.randint(0, v["claim"]["of"]))
        say(t="ready")
    elif not v["alive"]:
        say(t="heckle", v=random.randrange(4))
    elif ph == "vote" and v["vote"] is None:
        if not smart:
            return say(t="vote", v=r() < .6)
        a, b = m.chair, m.deputy
        if bad:
            say(t="vote", v=bool({v["chair"], v["deputy"], p.name} & (mates | {p.name})) or r() < .4)
        else:
            say(t="vote", v=sum(trust[p.id][i] for i in (a, b) if i != p.id) > -.8 + r() * .4 or m.failed == 2)
    elif v["isChair"] and ph in ("nominate", "power"):
        if v["power"] == "peek":
            return say(t="ready")
        ps = v["people"]
        if not smart:
            return say(t="choose", v=random.choice(ps)["id"])
        king = [q for q in ps if any(x["king"] and x["n"] == q["n"] for x in v.get("mates", []))]
        if v["power"] == "evict":
            pool = [q for q in ps if q["n"] not in mates] if bad else ps
            q = min(pool or ps, key=liked)
        elif king and v["danger"]:
            q = king[0]
        else:
            q = max(ps, key=liked)
        say(t="choose", v=q["id"])
        if v["power"] == "inspect":
            trust[p.id][q["id"]] = 9 if m.phone(p)["notes"][-1]["side"] == "people" else -9
    elif v.get("cards"):
        c = v["cards"]
        want = random.choice("hp") if not smart else "p" if (ph == "chair") != bad else "h"
        if smart and bad and m.passed["p"] == 0 and r() < .5:
            want = "h" if ph == "deputy" else "p"      # lie low at first
        say(t="card", v=c.index(want) if want in c else 0)
    elif ph in ("chair", "deputy"):
        say(t="bet", v=random.choice("hp"))
    elif ph in ("nominate", "power"):
        say(t="nose", v=random.choice(v["people"])["id"])


def game(n, seed, smart=False, check=None, chance=.5, **opts):
    hub, m, ps = new(n, seed, deal=False, **opts)
    trust = {p.id: {q.id: 0.0 for q in ps} for p in ps}
    t, tracked, step = 0, 0, .5
    while not m.over:
        for p in ps:
            if random.random() < chance:
                move(hub, m, p, trust, smart)
        if len(m.track) > tracked:                  # everyone blames, or thanks, the pair in charge
            tracked, x = len(m.track), m.track[-1]
            for p in ps:
                for who, much in ((x["a"], .5), (x["b"], .7)):
                    if who:
                        trust[p.id][who] += much if x["card"] == "h" else -much
        if check:
            check(m, hub, hub.room.events)
        hub.room.events.clear()
        hub.step(step)
        t += step
        assert t < 3600, "never ended"
    assert not SHELL & (set(m.screen()) | set(m.phone(ps[0])))
    assert len(m.track) == len(m.log) == sum(m.passed.values())
    json.dumps([hub.screen_state(), *(hub.phone_state(p) for p in ps)], allow_nan=False)
    return m, t


def many():
    for smart, runs in ((False, 150), (True, 300)):
        for length in ("full", "short"):
            out = []
            for n in range(5, 9):
                done = [game(n, s, smart, length=length)[0] for s in range(runs)]
                won = sum(m.won == "people" for m in done) / runs
                how = Counter("king elected" if "elected" in m.why else "king out" if "threw" in m.why else m.won + " rules" for m in done)
                out.append(f"{n}p {won:.0%} residents, {sum(m.round for m in done) / runs:.0f} rounds {dict((k, f'{v / runs:.0%}') for k, v in how.most_common())}")
            print(f"{'thoughtful' if smart else 'random'} players, {length}:\n  " + "\n  ".join(out))


def settings():
    keys = {s["key"]: s["choices"] for s in coup.Coup.SETTINGS}
    assert 3 <= len(keys) <= 5
    combos = [dict(zip(keys, c)) for c in itertools.product(*keys.values())]
    for i, o in enumerate(combos):
        m, _ = game(5 + i % 4, i, check=secrets if i % 4 == 0 else None, **o)
        knows = o["king"] == "always" or o["king"] == "5-6 players" and len(m.ps) < 7
        assert m.king_knows == knows
    for p_k, v in (("talk", 45), ("talk", 240)):
        hub, m, _ = new(5, **{p_k: v})
        rule(hub, m, "h", safe(m))
        assert m.screen()["clock"] == v
    print(f"settings: all {len(combos)} combinations play to the end")


def leaks():
    for n in range(5, 9):
        for seed in range(6):
            game(n, seed, smart=seed % 2 == 0, check=secrets, reveal=seed == 3, king=("5-6 players", "always", "never")[seed % 3])
    print("secrets: none on the big screen, in events, in spoken lines or on another phone")


def away():
    longest = 0
    for n in range(5, 9):
        for o in ({}, {"talk": 240, "act": 75}):     # nobody ever touches a phone
            m, t = game(n, n, chance=0, **o)
            longest = max(longest, t) if not o else longest
    hub, m, ps = new(6, 5)
    for p in ps:
        p.connected, p.gone = False, 0.0              # everyone's phone goes
    t = 0
    while not m.over:
        hub.step(.5)
        t += .5
        assert t < 3600
    for seed in range(40):                            # people come and go all game
        hub, m, ps = new(5 + seed % 4, seed, deal=False)
        trust, t = {p.id: {q.id: 0.0 for q in ps} for p in ps}, 0
        while not m.over:
            for p in ps:
                if random.random() < .02:
                    p.connected, p.gone = not p.connected, 0.0
                if p.connected and random.random() < .5:
                    move(hub, m, p, trust, False)
            hub.step(.5)
            t += .5
            assert t < 3600
    hub, m, ps = new(5, 1)                            # an absent chair is moved past quickly, and comes back to the same role
    p = m.by_id(m.chair)
    role = m.phone(p)["role"]
    p.connected, p.gone = False, 0.0
    t = 0
    while m.phase == "nominate":
        hub.step(DT)
        t += DT
    assert 7 < t < 10
    for q in ps:
        hub.on_msg(q, {"t": "vote", "v": True}) if q is not p else None
    hub.step(.1)
    hub.step(1.3)
    assert m.phase == "tally"                         # nobody waits for the missing vote
    until(hub, "deputy", "nominate")
    assert p.id not in {new_chair(hub, m) for _ in range(6)}
    until(hub, "nominate")
    assert p.id not in m.targets()
    p.connected, p.gone = True, 0.0
    assert m.phone(p)["role"] == role and p.id in {new_chair(hub, m) for _ in range(6)}
    print(f"away: silent games end (longest {longest / 60:.0f} min), everyone gone, people coming and going, rejoining")


def junk():
    bad = [None, True, -1, 99, 1.5, "1", "h", [], {}, [1], {"a": 1}, float("inf"), 10 ** 30, "x" * 500]
    for seed in range(12):
        hub, m, ps = new(5 + seed % 4, seed, deal=False)
        trust, t = {p.id: {q.id: 0.0 for q in ps} for p in ps}, 0
        while not m.over:
            for p in ps:
                for kind in ("ready", "vote", "choose", "card", "claim", "bet", "nose", "heckle", "d", None, 7):
                    if kind != "ready" and random.random() < .3:
                        hub.on_msg(p, random.choice([{"t": kind}, {"t": kind, "v": random.choice(bad)}, {"t": kind, "id": 3}]))
                move(hub, m, p, trust, False)
            json.dumps([hub.screen_state(), *(hub.phone_state(p) for p in ps)], allow_nan=False)
            hub.step(.5)
            t += .5
            assert t < 3600
    print("junk: ignored without an exception")


t0 = time.time()
card = CARDS["coup"]
assert card["group"] == "mind" and card["best"] == [5, 8] and len(card["steps"]) == 3 and len(card["tag"].split()) <= 5
for n in range(5, 9):
    m = new(n)[1]
    c = Counter(m.role.values())
    assert c["king"] == 1 and c["pigeon"] == (1 if n < 7 else 2) and c["resident"] > n / 2
for check in (wins, powers, votes_and_limits, cards_and_deck, leaks, settings, away, junk, many):
    check()
print(f"All good in {time.time() - t0:.0f} s.")
