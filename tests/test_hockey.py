"""Air Hockey: rules, physics, settings, people leaving and coming back.  Run: uv run tests/test_hockey.py"""

import json
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from game import Game
from modes import CARDS, Hub
from modes.hockey import PADDLE, PUCK, SPEED, Hockey

DT = 1 / 60


def start(n, bots=0, seed=1, **opts):
    room = Game(seed=seed)
    ps = [room.add_player(f"P{i}") for i in range(n)] + [room.add_bot() for _ in range(bots)]
    hub = Hub(room)
    hub.select("hockey")
    for k, v in opts.items():
        hub.set_option("hockey", k, v)
    hub.start()
    m = hub.active
    assert isinstance(m, Hockey) and all(m.opt[k] == v for k, v in opts.items())
    m.rng.seed(seed)
    return hub, m, ps


def sane(m):
    for k in m.pucks:
        assert math.isfinite(k.x + k.y + k.vx + k.vy)
        assert math.hypot(k.vx, k.vy) <= m.top + 1e-6 or k.ghost > 0 or k.hold > 0
        for w in m.walls:
            assert w.off(k.x, k.y)[0] > -1, "a puck got out"
    for pad in m.pads:
        for w in m.walls:
            assert w.off(pad.x, pad.y)[0] > PADDLE - 14, "a paddle got out"


def run(hub, m, secs, dt=DT, drive=None):
    """Steps and returns every event."""
    seen, t = [], 0.0
    while t < secs and not m.over:
        if drive:
            drive(t)
        hub.step(dt)
        sane(m)
        seen += hub.room.events
        hub.room.events.clear()
        t += dt
    return seen


def live(m, hub):
    run(hub, m, 3.2)
    assert m.phase == "play"
    m.pucks = m.pucks[:1]
    m.want = lambda: 1
    return m.pucks[0]


def shoot(m, k, seat, by=None, along=0.0, back=160.0, speed=700.0):
    """Put the puck in front of a goal, moving in."""
    w = m.pads[seat].wall
    k.hold = 0
    k.x, k.y = w.mx + w.nx * back + w.tx * along, w.my + w.ny * back + w.ty * along
    k.vx, k.vy = -w.nx * speed, -w.ny * speed
    k.by, k.shot, k.hit_t, k.shot_t = by, None, 0.1, 9.0


def aside(m, seat):
    """Move a paddle out of its goal's way."""
    pad = m.pads[seat]
    w = pad.wall
    pad.tx, pad.ty = pad.clamp(w.mx + w.nx * 260 + w.tx * 900, w.my + w.ny * 260 + w.ty * 900)
    pad.x, pad.y = pad.tx, pad.ty


def fair_tables():
    for n in range(2, 9):
        hub, m, _ = start(n)
        assert len(m.pads) == n and len({id(p.wall) for p in m.pads}) == n
        shape = {(round(p.wall.len), round(p.wall.half), round(math.hypot(p.wall.mx, p.wall.my)), len(p.planes)) for p in m.pads}
        assert len(shape) == 1, (n, shape)
        for a in m.pads:
            assert a.clamp(a.x, a.y) == (a.x, a.y)
            for s in (-1, 1):                       # can reach both ends of their own goal
                w = a.wall
                x, y = a.clamp(w.mx + w.nx * PADDLE + w.tx * s * w.half, w.my + w.ny * PADDLE + w.ty * s * w.half)
                assert math.dist((x, y), (w.mx + w.tx * s * w.half, w.my + w.ty * s * w.half)) < PADDLE + 2 * PUCK + 12, n
            for b in m.pads:                        # paddles can never meet
                if a is not b:
                    p, q = a.clamp(b.x, b.y), b.clamp(a.x, a.y)
                    assert math.dist(p, q) >= 2 * PADDLE - 1
    print("tables: identical seats for 2-8 players")


def scoring():
    hub, m, _ = start(5)
    k = live(m, hub)
    a, b, c = (m.pads[i].p.id for i in range(3))
    aside(m, 0)

    def shot(**kw):
        m.clock = max(m.clock, 100)
        shoot(m, k, 0, **kw)
        return [e for e in run(hub, m, 0.5) if e["k"] == "goal"]
    g, = shot(by=b)
    assert (g["id"], g["by"], g["v"], g["lost"]) == (a, b, 2, 0) and m.scores[b] == 2 and m.scores[a] == 0, "never below 0"
    m.scores[a] = 5
    g, = shot(by=a)
    assert g["by"] is None and g["own"] and m.scores[a] == 4 and sum(m.scores.values()) == 6, "own goals credit nobody"
    g, = shot(by=None)
    assert g["by"] is None and not g["own"] and m.scores[a] == 3
    shoot(m, k, 0, by=a)
    k.shot, k.shot_t, k.hit_t = c, 1.0, 0.1
    g, = [e for e in run(hub, m, 0.5) if e["k"] == "goal"]
    assert g["by"] == c and m.scores[c] == 2, "a save that dribbles in is the shooter's"
    shoot(m, k, 0, by=a)
    k.shot, k.shot_t, k.hit_t = c, 3.0, 2.0
    g, = [e for e in run(hub, m, 0.5) if e["k"] == "goal"]
    assert g["own"] and m.scores[c] == 2
    m.clock = 29
    run(hub, m, 0.05)
    assert m.rushed
    before = m.scores[b]
    shoot(m, k, 0, by=b)
    run(hub, m, 0.5)
    assert m.scores[b] == before + 4, "double at the end"
    hub, m, _ = start(5, cost=False)
    k = live(m, hub)
    aside(m, 0)
    m.scores[m.pads[0].p.id] = 3
    shoot(m, k, 0, by=m.pads[1].p.id)
    run(hub, m, 0.5)
    assert m.scores[m.pads[0].p.id] == 3
    print("scoring: credit, own goals, saves, double time, never negative")


def nothing_tunnels():
    rng = random.Random(4)
    for n in (2, 3, 5, 8):
        for dt in (1 / 60, 1 / 30, 1 / 20):
            hub, m, _ = start(n, speed="fast", goals="small")
            k = live(m, hub)
            for _ in range(25):                     # full speed at a paddle standing in the goal
                pad = m.pads[0]
                w = pad.wall
                pad.tx, pad.ty = pad.x, pad.y = w.mx + w.nx * 60, w.my + w.ny * 60
                pad.vx = pad.vy = 0
                shoot(m, k, 0, along=rng.uniform(-20, 20), back=200, speed=SPEED["fast"])
                assert not [e for e in run(hub, m, 0.25, dt) if e["k"] == "goal"], "went through a paddle"
                m.clock = 80
            for _ in range(15):                     # a paddle swung as fast as it goes, through the puck
                pad = m.pads[0]
                w = pad.wall
                pad.x, pad.y = w.mx + w.nx * 60, w.my + w.ny * 60
                pad.tx, pad.ty = pad.clamp(w.mx + w.nx * 330, w.my + w.ny * 330)
                shoot(m, k, 0, back=150, speed=0)
                run(hub, m, 0.15, dt)
                assert k.by == pad.p.id and w.off(k.x, k.y)[0] > w.off(pad.x, pad.y)[0], "paddle passed through a puck"
    print("physics: nothing passes through paddles or walls, at any frame rate")


def never_stuck():
    for n in (2, 3, 5, 8):
        hub, m, ps = start(n, extra="lots", length=240)

        def squash(t):                              # everybody pins the puck against the nearest wall
            for pad in m.pads:
                k = min(m.pucks, key=lambda k: math.dist((k.x, k.y), (pad.x, pad.y)))
                hub.on_msg(pad.p, {"t": "m", "x": k.x, "y": k.y})
        run(hub, m, 3.1)
        still = {}

        def watch(t):
            squash(t)
            for k in m.pucks:
                x, y, since = still.get(k.no, (1e9, 0, 0))
                if math.dist((x, y), (k.x, k.y)) > 45:
                    still[k.no] = (k.x, k.y, t)
                else:
                    assert t - since < 4, ("stuck", n, t, since, vars(k), [(round(a.x), round(a.y)) for a in m.pads])
        run(hub, m, 90, drive=watch)
    crowded = []
    for n in (5, 6, 7, 8):                          # everyone crowds the middle: the puck still gets out
        hub, m, ps = start(n)

        def crowd(t):
            for pad in m.pads:
                k = min(m.pucks, key=lambda k: math.dist((k.x, k.y), (pad.x, pad.y)))
                hub.on_msg(pad.p, {"t": "m", "x": k.x, "y": k.y})
        goals = sum(e["k"] == "goal" for e in run(hub, m, 160, drive=crowd))
        crowded.append(goals)
    hub, m, _ = start(5)                            # holding it in your own zone: it gets taken away
    k = live(m, hub)
    pad = m.pads[0]
    for _ in range(int(7 / DT)):
        k.hold, k.x, k.y, k.vx, k.vy, k.slow, k.alone = 0, pad.wall.mx * .5, pad.wall.my * .5, 200, 0, 0, 0
        hub.step(DT)
        if k.hold > 0:
            break
    assert k.hold > 0 and k.x == k.y == 0
    assert min(crowded) >= 6, crowded               # (these paddles have perfect aim and no lag at all)
    print("stalemates: pinned and hogged pucks are freed; goals when everyone rushes the middle:", crowded)


def everyone_away_from_phone():
    for n in range(2, 9):
        hub, m, _ = start(n)
        seen = run(hub, m, 170)
        assert m.over and m.result["rows"], n
        assert m.scores and (max(m.scores.values()) or m.result["title"] == "Everyone ties!")
        json.dumps(hub.screen_state(), allow_nan=False)
        hub.start()
        assert hub.active is not m and hub.active.phase == "ready", "play again"
    print("nobody touching a phone: still ends, 2-8 players")


def every_setting():
    picks = random.Random(3)
    settings = CARDS["hockey"]["settings"]
    assert 3 <= len(settings) <= 5
    mixes = [{s["key"]: v} for s in settings for v in s["choices"]] + [{s["key"]: picks.choice(s["choices"]) for s in settings} for _ in range(20)]
    goals = {}
    for i, mix in enumerate(mixes):
        n = 2 + i % 7
        hub, m, _ = start(0, n, seed=i, **mix)
        seen = run(hub, m, 260, 1 / 30)
        assert m.over, mix
        goals[i] = sum(e["k"] == "goal" for e in seen)
        assert min(m.scores.values()) >= 0
    assert sum(goals.values()) > 100
    rate = [sum(e["k"] == "goal" for s in range(3) for e in run(*(start(0, n, seed=s)[:2]), 170, 1 / 30)) / 3 for n in (5, 6, 7, 8)]
    assert all(12 < r < 90 for r in rate), rate
    print(f"settings: {len(mixes)} mixes finish; goals a game with 5-8 bots: {[round(r) for r in rate]}")


def dropping_out():
    for n in (3, 5, 8):
        hub, m, ps = start(n)
        k = live(m, hub)
        p = ps[0]
        seat = next(i for i, pad in enumerate(m.pads) if pad.p is p)
        aside(m, seat)
        p.connected = False
        hub.step(DT)
        assert m.pads[seat].closed and hub.screen_state()["seats"][seat]["shut"]
        for along in (-60, 0, 60):
            shoot(m, k, seat, by=ps[1].id, along=along)
            assert not [e for e in run(hub, m, 0.4) if e["k"] == "goal" and e["id"] == p.id], "goal should be walled off"
        for _ in range(40):
            assert m.next_seat() != seat
        run(hub, m, 20)
        assert p.id in hub.room.players, "remembered"
        p.connected = True
        run(hub, m, 1.0)
        assert m.pads[seat].closed, "a moment to get ready"
        run(hub, m, 1.0)
        assert not m.pads[seat].closed
        aside(m, seat)
        shoot(m, k, seat, by=ps[1].id)
        assert [e for e in run(hub, m, 0.5) if e["k"] == "goal" and e["id"] == p.id], "open again"
        assert hub.phone_state(p)["at"]
    hub, m, ps = start(2)
    live(m, hub)
    ps[0].connected = False
    clock = m.clock
    run(hub, m, 10)
    assert m.clock == clock and not m.over and hub.screen_state()["waiting"]
    ps[0].connected = True
    run(hub, m, 3)
    assert m.clock < clock and not m.over
    for p in ps:
        p.connected = False
    run(hub, m, 21)
    assert m.over, "everybody left"
    hub, m, ps = start(5)                           # phones flapping all game
    rng = random.Random(1)

    def flap(t):
        if rng.random() < DT:
            p = rng.choice(ps)
            p.connected = not p.connected
    run(hub, m, 400, drive=flap)
    print("dropouts: walled off, reopened, paused when alone")


def junk():
    hub, m, ps = start(5)
    bad = [None, "x", [], {}, 1e400, -1e400, float("nan"), 1e300, -99999, True, "12", 10 ** 400]
    rng = random.Random(2)

    def drive(t):
        msg = {"t": rng.choice(["m", "m", "m", "d", "zzz"])}
        for k in ("x", "y"):
            if rng.random() < .9:
                msg[k] = rng.choice(bad + [rng.uniform(-900, 900)])
        try:
            hub.on_msg(rng.choice(ps), msg)
        except (KeyError, TypeError, ValueError, IndexError, OverflowError):
            pass
        json.dumps(hub.screen_state(), allow_nan=False)
    run(hub, m, 30, drive=drive)
    pad = m.of[ps[0].id]
    hub.on_msg(ps[0], {"t": "m", "x": -4000, "y": 4000})
    assert pad.clamp(pad.tx, pad.ty) == (pad.tx, pad.ty), "can't leave your own zone"
    print("junk: ignored; payloads:", len(json.dumps(hub.screen_state())), "bytes to the TV,", len(json.dumps(hub.phone_state(ps[0]))), "to a phone")


fair_tables()
scoring()
nothing_tunnels()
never_stuck()
everyone_away_from_phone()
every_setting()
dropping_out()
junk()
print("\nAir Hockey OK")
