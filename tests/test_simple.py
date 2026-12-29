"""The lobby, how to play, results and the Name Judge.  Run: uv run tests/test_simple.py"""

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
import aiohttp
from aiohttp import web

from game import Game
from modes import CATALOG, MODES, Hub
from modes import judge
from server import make_app

DT = 1 / 60


def room(names, bots=0):
    g = Game(seed=1)
    g.kicks = []
    ps = [g.add_player(n) for n in names]
    for _ in range(bots):
        g.add_bot()
    return Hub(g), ps


def run(hub, seconds):
    for _ in range(round(seconds / DT)):
        hub.step(DT)
        json.dumps(hub.screen_state())


def to_verdict(hub):
    for _ in range(3000):
        hub.step(DT)
        if hub.trial.phase == "verdict":
            return
        views = json.dumps([hub.screen_state()["trial"], *(hub.phone_state(p)["trial"] for p in hub.room.players.values())])
        assert '"out": null' in views and '"out": {' not in views, "the loser is a secret until the verdict"
    raise AssertionError("no verdict")


def trials():
    names = ["Ann", "Bob", "Cleo", "Dev", "Eve", "Fay", "Gus", "Hal"]
    for n in range(3, 9):
        # Everybody picks the same person, who picks somebody else.
        hub, ps = room(names[:n])
        hub.start_trial()
        for p in ps:
            hub.trial.vote(p, p.id)                       # not yourself
            assert p.id not in hub.trial.votes
            assert all(q["id"] != p.id for q in hub.phone_state(p)["trial"]["people"])
            hub.trial.vote(p, ps[1].id if p is not ps[1] else ps[0].id)
        run(hub, 1)
        assert hub.trial.phase == "drum", "no waiting once everyone has voted"
        to_verdict(hub)
        assert hub.room.kicks == [(ps[1].id, hub.trial.out["line"])] and hub.trial.out["n"] == ps[1].name
        assert not hub.name_ok(ps[1].name)
        assert hub.trial.out["how"] == f"{n - 1} votes"
        # Nobody votes: exactly one goes, on time.
        hub, ps = room(names[:n])
        hub.start_trial()
        run(hub, judge.VOTE + judge.DRUM + 0.1)
        assert len(hub.room.kicks) == 1 and hub.trial.phase == "verdict" and "Nobody voted" in hub.trial.out["how"]
        run(hub, judge.VERDICT + 0.1)
        assert hub.trial is None
        # A tie goes to the worst offence among those tied.
        hub, ps = room(["Penguin", "R2D2"] + names[:n - 2])
        hub.start_trial()
        hub.trial.vote(ps[0], ps[1].id)
        hub.trial.vote(ps[1], ps[2].id)
        to_verdict(hub)
        assert hub.trial.out["n"] == "R2D2" and "tie" in hub.trial.out["how"], hub.trial.out
    print("trials: votes, silence and ties for 3-8 players")


def leavers():
    hub, ps = room(["Ann", "Bob", "Cleo", "Dev"])
    hub.start_trial()
    for p in ps[1:]:
        hub.trial.vote(p, ps[0].id)
    ps[0].connected = False                 # the favourite leaves during the vote
    to_verdict(hub)
    assert hub.trial.loser is not ps[0] and len(hub.room.kicks) == 1
    hub, ps = room(["Ann", "Bob", "Cleo", "Dev"])
    hub.start_trial()
    for p in ps[1:]:
        hub.trial.vote(p, ps[0].id)
    while hub.trial.phase == "vote":
        hub.step(DT)
    hub.room.remove_player(ps[0].id)        # ... or during the drum roll
    to_verdict(hub)
    assert hub.trial.loser in ps[1:]
    hub, ps = room(["Ann", "Bob", "Cleo"])
    hub.start_trial()
    for p in ps:
        p.connected = False
    to_verdict(hub)
    assert hub.trial.out is None and not hub.room.kicks and not hub.banned
    run(hub, judge.VERDICT + 0.1)
    assert hub.idle
    print("trials: people leaving halfway")


def limits():
    hub, ps = room(["Ann", "Bob"], bots=5)
    hub.start_trial()
    assert not hub.trial and hub.no_trial(), "bots don't make up the numbers"
    ps.append(hub.room.add_player("Cleo"))
    hub.start_trial()
    bot = next(p for p in hub.room.players.values() if p.bot)
    for junk in (bot.id, None, "x", [], {}, 1e400, True, -1):
        hub.trial.vote(ps[0], junk)
    assert not hub.trial.votes
    late = hub.room.add_player("Late")
    hub.trial.vote(late, ps[0].id)
    assert not hub.trial.votes and hub.phone_state(late)["trial"]["mine"] is False
    hub.start()
    hub.pick("mafia")
    assert hub.trial and not hub.active and hub.sel == "ice", "nothing else starts during a trial"
    run(hub, judge.VOTE + judge.DRUM + judge.VERDICT + 1)
    assert not any(pid == bot.id for pid, _ in hub.room.kicks)
    hub.start_trial()
    assert not hub.trial and hub.no_trial(), "the judge needs a break"
    run(hub, judge.REST)
    hub.start_trial()
    assert hub.trial
    hub.to_lobby()
    assert hub.trial is None and hub.idle
    hub.start()
    hub.start_trial()
    assert not hub.trial, "only in the lobby"

    assert judge.key(" bO b!") == judge.key("Bob") == judge.key("ＢＯＢ") != judge.key("Bobby")
    assert judge.key("😀") != judge.key("😎")
    lines = [x for group in judge.LINES.values() for x in group]
    assert len(lines) == len(set(lines)) >= 40 and set(judge.LINES) == {*judge.OFFENCES, "plain"}
    for name, bad in {"Penguin": "default", "R2D2": "digits", "SHOUT": "caps", "Zoooe": "repeat", "a": "tiny", "J-P O'Hara": None,
                      "José": None, "Wen": None, "李雷": None, "{0}": "digits", "<b>": "symbols", "Bartholomew!": "symbols"}.items():
        assert (judge.offences(name) or [None])[0] == bad, (name, judge.offences(name))
    print(f"judge: {len(lines)} verdicts, limits and junk votes")


def menu():
    for c in CATALOG:
        assert 1 <= len(c["steps"]) <= 3 and all(len(s) <= 90 for s in c["steps"]), c
        assert c["group"] in ("quick", "mind", "draw", "move", "adult") and c["best"][0] >= 1
    for n in range(1, 9):
        hub, _ = room([f"N{i}" for i in range(n)])
        good = hub.good()
        assert 1 <= len(good) <= 6 and len(set(good)) == len(good)
        for _ in range(12):
            hub.pick("any")
            assert hub.sel in good
            assert n < 2 or not hub.need()
    print("menu: steps, groups and suggestions for 1-8 players")


def how_to_play():
    for game in ("ice", *(m for m in MODES if not MODES[m].adult)):
        hub, ps = room(["Ann", "Bob", "Cleo", "Dev", "Eve"])
        hub.intro_time = 9
        hub.select(game)
        hub.start()
        on = lambda: hub.active is not None or hub.room.phase != "lobby"
        assert hub.intro is not None and not on()
        hub.start()                          # two people tapping Start at once
        assert not on()
        run(hub, 1)
        hub.start()                          # anyone can skip
        assert on() and hub.intro is None, game
        hub.to_lobby()
        hub.start()
        assert on(), "everyone has seen it: straight in"
        hub.to_lobby()
        hub.room.add_player("New")
        hub.start()
        assert hub.intro is not None, "somebody new hasn't"
        run(hub, 9.1)                        # nobody touches anything
        assert on(), game
    hub, ps = room(["Ann", "Bob"])
    hub.intro_time = 9
    hub.start()
    ps[0].connected = False
    run(hub, 0.1)
    assert hub.idle, "too few left: back to the lobby"
    print("how to play: skippable, once each, and it never blocks a start")


async def sockets():
    app = make_app("http://test/play", intro=9)
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", 0).start()
    base, srv = f"http://127.0.0.1:{runner.addresses[0][1]}", app["srv"]
    async with aiohttp.ClientSession() as s:
        async def join(i, name):
            ws = await s.ws_connect(base + "/ws/play")
            await ws.send_json({"t": "join", "token": f"t{i}", "name": name})
            return ws, await ws.receive_json(timeout=2)

        async def until(ws, t):
            while True:
                m = await ws.receive_json(timeout=20)
                if m["t"] == t:
                    return m

        phones = [await join(i, n) for i, n in enumerate(["Ann", "Bob", "Cleo", "Dev"])]
        ws, ids = [w for w, _ in phones], [m["id"] for _, m in phones]
        await ws[0].send_json({"t": "adult", "on": True})
        await asyncio.sleep(0.2)
        assert srv.hub.adult is False, "phones can't turn on 18+ games"
        tv = await s.ws_connect(base + "/ws/screen")
        for bad in ("yes", 1, None):
            await tv.send_json({"t": "adult", "on": bad})
        await asyncio.sleep(0.2)
        assert srv.hub.adult is False
        await tv.send_json({"t": "adult", "on": True})
        await asyncio.sleep(0.2)
        assert srv.hub.adult is True

        await ws[1].send_json({"t": "trial"})
        await asyncio.sleep(0.2)
        assert srv.hub.trial
        for i in (0, 2, 3):
            await ws[i].send_json({"t": "worst", "id": ids[1]})
        await ws[1].send_json({"t": "worst", "id": ids[0]})
        kicked = await until(ws[1], "kicked")
        assert kicked["why"] and ids[1] not in srv.game.players
        for same in ("Bob", "bob", " B o b ", "BOB!"):
            w, m = await join(1, same)
            assert m["t"] == "badname", (same, m)
            await w.close()
        w, m = await join(1, "Robert")
        assert m["t"] == "me" and m["color"] == phones[1][1]["color"], "a new name, the old colour"
        w2, m = await join(9, "bob")
        assert m["t"] == "badname", "nobody else can have it either"
        await ws[0].close()
        w3, m = await join(0, "BOB")
        assert m["t"] == "badname", "nor by renaming"

        # From the lobby to a game, through the socket.
        srv.hub.to_lobby()
        await ws[2].send_json({"t": "pick", "id": "scribble"})
        await ws[2].send_json({"t": "start"})
        await asyncio.sleep(1.1)
        assert srv.hub.intro is not None and srv.hub.sel == "scribble"
        await ws[3].send_json({"t": "start"})
        await asyncio.sleep(0.2)
        assert srv.hub.active and srv.hub.active.id == "scribble"
        srv.hub.active.finish_by_score()
        await asyncio.sleep(0.2)
        following = srv.hub.result()["next"]
        assert following and following != "scribble"
        await ws[2].send_json({"t": "pick", "id": following, "go": True})
        await asyncio.sleep(0.2)
        assert srv.hub.sel == following and srv.hub.intro is not None
        for w in (*ws, w, w2, w3, tv):
            await w.close()
    await runner.cleanup()
    print("sockets: 18+ switch, kick, banned names, colours, next game")


trials()
leavers()
limits()
menu()
how_to_play()
asyncio.run(sockets())
print("all good")
