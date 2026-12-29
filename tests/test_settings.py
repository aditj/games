"""Plays full games on every choice of every setting, and on random mixes.  Run: uv run tests/test_settings.py"""

import json
import random
import statistics
import sys
import tempfile
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from game import Game
from modes import CARDS, MODES, Hub
from modes import fuse, scribble

DT = 1 / 30
MINE = {"ice": (2, 8), "mafia": (4, 8), "scribble": (2, 8), "fuse": (2, 8), "ship": (1, 8), "gallery": (3, 8), "heist": (3, 8)}
BOTS = ("ice", "fuse", "heist")          # these have computer players; the others get the pretend people below


# ---- pretend people. `skill` 0 means nobody ever touches their phone. ----------------------------
def drive(hub, m, skill):
    if not skill or m is None:
        return
    say = hub.on_msg
    for p in m.ps:
        if random.random() > DT * skill:
            continue
        if m.id == "mafia":
            v = m.phone(p)
            if m.phase in ("deal", "talk"):
                say(p, {"t": "ready"})
            elif v.get("targets") and p.id not in m.picks:
                say(p, {"t": "choose", "id": random.choice(v["targets"])["id"]})
        elif m.id == "scribble":
            if p is m.cur:
                say(p, {"t": "choose", "i": random.randrange(3)})
            elif m.phase == "draw":
                say(p, {"t": "guess", "w": m.word if random.random() < .15 else "wrong"})
        elif m.id == "gallery":
            if m.phase == "draw":
                say(p, {"t": "done"} if m.art[p.id] else {"t": "stroke", "c": "#112233", "w": 8, "p": [1, 2, 3, 4]})
            elif m.phase == "title":
                say(p, {"t": "title", "w": f"fake {p.id}"})
            elif m.phase == "vote":
                say(p, {"t": "vote", "i": random.randrange(len(m.options))})
        elif m.id == "ship" and m.phase == "fly":
            if m.brace:
                say(p, {"t": "brace"})
            for o in list(m.orders.values()):
                if o["ctl"][0] == p.id:
                    say(p, {"t": "ctl", "i": o["ctl"][1], "v": o["target"]})
                    break


def play(game, n, opts=None, skill=1.0, seed=0, watch=None, limit=7200):
    """One whole game. Returns (seconds it took, the finished game). Fails if it doesn't end."""
    random.seed(seed)
    room = Game(seed=seed)
    for i in range(n):
        room.add_bot() if game in BOTS else room.add_player(f"P{i}")
    hub = Hub(room)
    hub.select(game)
    for k, v in (opts or {}).items():
        hub.set_option(game, k, v)
        assert next(c for c in hub.catalog() if c["id"] == game)["values"][k] == v
    hub.start()
    m = hub.active
    if m:
        m.rng.seed(seed)
        assert all(m.opt[k] == v for k, v in (opts or {}).items())
    t = ticks = 0
    while not (m.over if m else room.phase == "gameover"):
        drive(hub, m, skill)
        hub.step(DT)
        if watch:
            watch(m or room)
        t += DT
        ticks += 1
        if ticks % 90 == 0:
            json.dumps([hub.screen_state(), *(hub.phone_state(p) for p in room.players.values())], allow_nan=False)
        room.events.clear()
        assert t < limit, (game, n, opts, "never ended")
    return t, m or room


def average(game, n, opts, measure, runs=6, **kw):
    return statistics.mean(measure(*play(game, n, opts, seed=s, **kw)) for s in range(runs))


def rising(game, key, n, measure, runs=6, step=1.05, **kw):
    """`measure` must go up, by at least `step` times, with each choice of a setting."""
    got = [average(game, n, {key: c}, measure, runs, **kw) for c in choices(game, key)]
    print(f"  {game}.{key}: " + ", ".join(f"{c} -> {g:.1f}" for c, g in zip(choices(game, key), got)))
    assert all(b > a * step for a, b in zip(got, got[1:])), (game, key, got)


def choices(game, key):
    return next(s for s in CARDS[game]["settings"] if s["key"] == key)["choices"]


# ---- every choice, and random mixes -------------------------------------------------------------
# Nobody should be stuck in one game all evening, whatever they pick. Seconds, for people who do play.
LONGEST = {"ice": 1800, "mafia": 3600, "scribble": 5400, "fuse": 3600, "ship": 1500, "gallery": 2700, "heist": 2200}


def everything_finishes():
    pick = random.Random(7)
    for game, (few, many) in MINE.items():
        settings, took, t0 = CARDS[game]["settings"], [], time.perf_counter()
        assert 3 <= len(settings) <= 5, game
        slow = game == "heist"                       # lots of path finding: play fewer of these
        for s in settings:
            for v in s["choices"]:
                for n in (few, many) if slow else (few, 5, many):
                    took.append(play(game, n, {s["key"]: v}, seed=pick.random())[0])
        for i in range(12 if slow else 30):
            mix = {s["key"]: pick.choice(s["choices"]) for s in settings}
            took.append(play(game, pick.randint(few, many), mix, seed=i)[0])
        assert max(took) < LONGEST[game], (game, max(took))
        print(f"{game}: {len(took)} games finished, {min(took):.0f}-{max(took):.0f}s (middle {statistics.median(took):.0f}s), "
              f"{time.perf_counter() - t0:.0f}s to test")


def nobody_touches_a_phone():
    """The clocks alone must carry a game to its end, in about the time they add up to."""
    for game in ("mafia", "scribble", "gallery", "ship"):
        for i in range(8):
            mix = {s["key"]: random.Random(i).choice(s["choices"]) for s in CARDS[game]["settings"]}
            if game == "mafia":                      # with no votes and no killings the town just keeps talking
                room = Game(seed=i)
                for k in range(5):
                    room.add_player(f"P{k}")
                hub = Hub(room)
                hub.select(game)
                for k, v in mix.items():
                    hub.set_option(game, k, v)
                hub.start()
                t, seen = 0, set()
                while hub.active.day < 2:
                    hub.step(DT)
                    t += DT
                    seen.add(hub.active.phase)
                clocks = 60 + mix["night"] + mix["talk"] + mix["vote"]
                assert {"night", "talk", "vote"} <= seen and clocks < t < clocks + 90, (mix, t, clocks)
                continue
            t, m = play(game, 5, mix, skill=0)
            if game == "scribble":
                clocks = m.turns * (mix["choose"] + mix["draw"] + scribble.REVEAL)
                assert abs(t - clocks) < 3, (mix, t, clocks)
            elif game == "gallery":
                assert abs(t - mix["draw"] - 1.5) < 1, (mix, t)      # nothing drawn, nothing to guess
            else:
                assert m.sector == 1 and t < 120, (mix, t)
    print("nobody touching a phone: the clocks still move every game along, on time")


# ---- each setting does what it says ---------------------------------------------------------------
def longest(phase):
    """Longest the clock shown for a phase ever read."""
    top = [0]

    def watch(m):
        if m.phase == phase:
            top[0] = max(top[0], m.screen()["clock"] if m.id == "mafia" else m.timer)
    return top, watch


def clock_is(game, key, phase, n=5, slack=1):
    for v in choices(game, key):
        top, watch = longest(phase)
        play(game, n, {key: v}, watch=watch)
        assert abs(top[0] - v) <= slack, (game, key, v, top[0])
    print(f"  {game}.{key}: the {phase} clock starts at {', '.join(map(str, choices(game, key)))}")


def ice_effects():
    seconds = lambda t, g: t
    rising("ice", "wins", 5, seconds)
    for v in choices("ice", "wins"):
        t, g = play("ice", 4, {"wins": v})
        assert g.wins_needed == v == g.players[g.champion].wins

    def dry(melt):                                   # seconds until the ice is gone
        g = Game()
        g.add_player("A"), g.add_player("B")
        g.opts = {"melt": melt}
        g.start_match()
        g.clock = 0.0
        while g.radius > 0 or g.clock == 0:
            g.clock += DT
            g.melt()
        return g.clock
    slow, normal, fast = map(dry, choices("ice", "melt"))
    print(f"  ice.melt: all gone after {slow:.0f}, {normal:.0f}, {fast:.0f}s")
    assert slow > normal * 1.4 and normal > fast * 1.4 and abs(normal - 56) < 1

    def slide(kind):                                 # how far one dash carries you
        g = Game()
        a, b = g.add_player("A"), g.add_player("B")
        g.opts = {"ice": kind}
        g.start_match()
        a.place(0, 0), b.place(400, 400)
        a.dash_req = .1
        for _ in range(90):
            g.move(DT)
        return abs(a.x) + abs(a.y)
    far = [slide(k) for k in choices("ice", "ice")]
    print("  ice.ice: a dash slides " + ", ".join(f"{d:.0f}" for d in far))
    assert far[1] > far[0] * 1.3 and far[2] > far[1] * 1.3

    def items(on):
        seen = [0]
        def watch(g):
            seen[0] = max(seen[0], len(g.items))
        play("ice", 3, {"items": on, "melt": "slow"}, watch=watch)
        return seen[0]
    assert items(True) and not items(False)
    # --wins is the default, unless the group picked something else.
    g = Game(wins_needed=4)
    hub = Hub(g)
    g.add_bot(), g.add_bot()
    card = hub.catalog()[0]
    assert card["values"]["wins"] == 4 and 4 in card["settings"][0]["choices"]
    hub.set_option("ice", "melt", "fast")
    hub.start()
    assert g.wins_needed == 4 and g.melt_pace < 1
    hub.to_lobby()
    hub.set_option("ice", "wins", 3)
    hub.start()
    assert g.wins_needed == 3
    hub.to_lobby()
    hub.reset_options("ice")
    hub.start()
    assert g.wins_needed == 4 and g.melt_pace == 1
    with tempfile.TemporaryDirectory() as tmp:       # an old save must not hide a new --wins
        f = Path(tmp) / "s.json"
        hub = Hub(Game(), f)
        hub.set_option("ice", "melt", "fast")
        hub.set_option("fuse", "lives", 3)
        Hub(Game(wins_needed=7), f).set_option("fuse", "lives", 1)
        values = Hub(Game(wins_needed=3), f).catalog()[0]["values"]
        assert values["wins"] == 3 and values["melt"] == "fast"
    Hub(Game())
    print("  ice.items and --wins: fine")


def mafia_effects():
    clock_is("mafia", "talk", "talk", slack=0)
    clock_is("mafia", "night", "night", slack=0)
    clock_is("mafia", "vote", "vote", slack=0)
    for on in (True, False):
        for n in (4, 5, 8):
            assert ("jester" in play("mafia", n, {"jester": on})[1].role.values()) == (on and n >= 5)
    titles = ("Mafia", "Detective", "Doctor", "Jester", "Villager")
    shown = Counter()
    for show in (True, False):
        for jester in (True, False):
            for seed in range(25):
                def watch(m):
                    s = m.screen()
                    if m.phase == "end" or m.fooled:
                        return
                    shown[show] += len(s["roles"])
                    text = s["line"]["text"]
                    if not show:
                        assert not s["roles"] and " was Mafia" not in text, text
                        assert not any(f"was the {r}" in text or f"only the {r}" in text for r in titles), text
                play("mafia", 5 + seed % 4, {"reveal": show, "jester": jester}, watch=watch, seed=seed)
    assert shown[True] and not shown[False]
    print("  mafia.reveal and mafia.jester: fine, and secret roles never leak on the big screen")


def scribble_effects():
    clock_is("scribble", "draw", "draw")
    clock_is("scribble", "choose", "choose")
    for v in choices("scribble", "turns"):
        for n in (2, 5, 6, 8):
            assert play("scribble", n, {"turns": v})[1].turns == n * (v if v != "auto" else 2 if n <= 5 else 1)
    for mix, want in (("easy", {"Easy"}), ("mixed", {"Easy", "Medium", "Hard"}), ("hard", {"Hard"})):
        def watch(m):
            assert len(set(m.options)) == 3 and set(m.levels) == want
            assert all(o in scribble.LEVELS[l] for o, l in zip(m.options, m.levels))
            if m.phase == "choose":
                assert len(m.phone(m.cur)["levels"]) == 3
        play("scribble", 8, {"words": mix, "turns": 3}, watch=watch)
    for on in (True, False):
        hints = [0]
        def watch(m):
            hints[0] = max(hints[0], len(m.shown))
        play("scribble", 5, {"hints": on, "words": "hard"}, skill=0, watch=watch)
        assert bool(hints[0]) == on
    # A perfect guess is worth the same however long the drawing time is.
    for v in choices("scribble", "draw"):
        room = Game()
        ps = [room.add_player(str(i)) for i in range(3)]
        room.opts = {"draw": v}
        m = MODES["scribble"](room, ps)
        m.begin(0)
        p = next(p for p in ps if p is not m.cur)
        m.on_msg(p, {"t": "guess", "w": m.word})
        assert m.gain[p.id] == 550
    print("  scribble.turns, words and hints: fine")


def fuse_effects():
    seconds = lambda t, m: t
    rising("fuse", "lives", 5, seconds, runs=10)

    def first_fuse(key, v):
        out = []
        for seed in range(40):
            room = Game(seed=seed)
            room.opts = {key: v}
            m = MODES["fuse"](room, [room.add_bot(), room.add_bot()], seed)
            m.begin(True)
            out.append(m.fuse)
        return out
    got = [first_fuse("fuse", v) for v in choices("fuse", "fuse")]
    assert max(got[0]) < statistics.mean(got[1]) < min(got[2])
    print("  fuse.fuse: bang after " + ", ".join(f"{min(g):.0f}-{max(g):.0f}s" for g in got))
    for v in choices("fuse", "least"):
        room = Game()
        room.opts = {"least": v}
        m = MODES["fuse"](room, [room.add_bot(), room.add_bot()], 1)
        m.fuse = 0.5
        m.begin(False)
        assert m.fuse == v
    share = []
    for v in choices("fuse", "letters"):
        seen, last = [], [0]
        def watch(m):
            if m.turns != last[0]:
                last[0] = m.turns
                seen.append(m.syl in fuse.HARD)
        for seed in range(4):
            last[0] = 0
            play("fuse", 5, {"letters": v}, watch=watch, seed=seed)
        share.append(statistics.mean(seen))
    print("  fuse.letters: hard letters " + ", ".join(f"{s:.0%}" for s in share))
    assert share[0] == 0 and 0.05 < share[1] < 0.95 and share[2] == 1


def ship_effects():
    done = lambda t, m: t
    rising("ship", "sectors", 5, done, skill=2.5)
    left = {k: [average("ship", 5, {k: v}, lambda t, m: m.hull if "home" in m.result["title"] else m.sector - 7, 12, skill=.45)
                for v in choices("ship", k)] for k in ("pace", "hull", "rocks")}
    print("  ship, how well a middling crew does (hull left, or minus the sectors missed): "
          + "; ".join(f"{k} " + ", ".join(f"{c} {v:.1f}" for c, v in zip(choices("ship", k), vs)) for k, vs in left.items()))
    assert left["pace"][0] > left["pace"][1] > left["pace"][2]
    assert left["hull"][0] > left["hull"][1] > left["hull"][2]
    for on in (True, False):
        seen = [False]
        def watch(m):
            seen[0] = seen[0] or m.brace is not None
        play("ship", 4, {"rocks": on}, watch=watch)
        assert seen[0] == on
    clock_is("ship", "rest", "warp", slack=.1)


def gallery_effects():
    for key, phase in (("draw", "draw"), ("title", "title"), ("vote", "vote"), ("reveal", "reveal")):
        clock_is("gallery", key, phase)
    for v in choices("gallery", "least"):
        for n in (3, 8):
            few = [99]
            def watch(m):
                if m.phase == "vote":
                    few[0] = min(few[0], len(m.options))
                    assert len({o["text"] for o in m.options}) == len(m.options)
            play("gallery", n, {"least": v}, watch=watch)
            assert few[0] == max(v, n) if n == 3 else few[0] >= v, (v, n, few)
    print("  gallery.least: fine")


def heist_effects():
    clock_is("heist", "night", "play")
    for v in choices("heist", "turns"):
        guards, last = Counter(), [0]
        def watch(m):
            if m.round != last[0]:
                last[0] = m.round
                guards[m.guard.id] += 1
        play("heist", 4, {"turns": v}, watch=watch)
        assert len(guards) == 4 and set(guards.values()) == {v}, guards
    for v in choices("heist", "loot"):
        assert len(play("heist", 4, {"loot": v})[1].loot) == v

    total = [0]

    def count(m):
        if m.phase == "tally" and m.timer > 5 - DT * 1.5:
            total[0] += m.caught

    def nabbed(opts):
        total[0] = 0
        for seed in range(4):
            play("heist", 5, {"loot": 12, **opts}, watch=count, seed=seed)
        return total[0]
    torch = [nabbed({"torch": v}) for v in choices("heist", "torch")]
    print("  heist.torch: thieves caught", torch)
    assert torch[0] < torch[1] < torch[2]
    for v in choices("heist", "jail"):
        worst = [0]
        def watch(m):
            worst[0] = max(worst[0], *(b.out for b in m.b.values()))
        play("heist", 5, {"jail": v}, watch=watch)
        assert abs(worst[0] - v) < .1
    print("  heist.turns, loot and jail: fine")


if __name__ == "__main__":
    t0 = time.perf_counter()
    print("What each setting does:")
    for check in (ice_effects, mafia_effects, scribble_effects, fuse_effects, ship_effects, gallery_effects, heist_effects):
        check()
    nobody_touches_a_phone()
    everything_finishes()
    print(f"all good, in {time.perf_counter() - t0:.0f}s")
