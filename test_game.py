"""Checks the rules and plays over real sockets.  Run: uv run test_game.py"""

import asyncio
import math
import statistics
import time

import aiohttp
from aiohttp import web

from game import Game
from server import lan_ip, make_app


def bot_matches():
    lengths, champs, wins = [], 0, {}
    for seed in range(20):
        g = Game(wins_needed=3, seed=seed)
        for _ in range(5):
            g.add_bot()
        assert g.start_match()
        ticks = 0
        while g.phase != "gameover":
            was = g.phase
            g.step(1 / 60)
            ticks += 1
            for p in g.alive():
                assert math.isfinite(p.x) and math.isfinite(p.y)
            if was == "playing" and g.phase != "playing":
                lengths.append(g.clock)
            assert ticks < 60 * 60 * 20, "match never ended"
        champs += 1
        assert g.players[g.champion].wins == 3
        wins[g.players[g.champion].name] = wins.get(g.players[g.champion].name, 0) + 1
    print(f"bots: {champs} matches; round length median {statistics.median(lengths):.0f}s, "
          f"max {max(lengths):.0f}s; champions {wins}")
    assert max(lengths) < 57


def knockout_credit():
    g = Game(seed=1)
    a, b = g.add_player("A"), g.add_player("B")
    g.start_match()
    while g.phase == "countdown":
        g.step(1 / 60)
    a.x, a.y, b.x, b.y = 330, 0, 420, 0
    a.ix, a.dash_req = 1.0, 0.15
    for _ in range(60):
        if a.last_hit_t:
            a.ix = -1.0
        g.step(1 / 60)
    assert not b.alive and a.alive and a.kos == 1 and a.wins == 1
    print("dash knocks a rival off and gets the credit")


async def sockets():
    runner = web.AppRunner(make_app("http://test/play", wins=1))
    await runner.setup()
    site = web.TCPSite(runner, "0.0.0.0", 0)
    await site.start()
    base = f"http://{lan_ip()}:{runner.addresses[0][1]}"
    game = runner.app["srv"].game
    async with aiohttp.ClientSession() as s:
        for path in ("/", "/play", "/qr.svg"):
            async with s.get(base + path) as r:
                assert r.status == 200 and len(await r.read()) > 500, path
        screen = await s.ws_connect(base + "/ws/screen")
        phones = []
        for i in range(5):
            ws = await s.ws_connect(base + "/ws/play")
            await ws.send_json({"t": "join", "token": f"tok{i}", "name": f"P{i}"})
            assert (await ws.receive_json(timeout=2))["name"] == f"P{i}"
            phones.append(ws)
        # Junk must not hurt the server.
        await phones[0].send_str("not json")
        await phones[0].send_str('{"t":"i","x":NaN,"y":"zz"}')
        await phones[0].send_str("[1,2]")
        await phones[2].send_json({"t": "start"})
        await asyncio.sleep(3.3)
        assert game.phase == "playing"

        # Input to big screen, end to end.
        me = next(p for p in game.players.values() if p.name == "P1")
        while True:                      # empty the backlog
            try:
                await screen.receive(timeout=0.004)
            except asyncio.TimeoutError:
                break
        t0 = time.perf_counter()
        await phones[1].send_json({"t": "i", "x": -me.x, "y": -me.y})
        frames = 0
        while True:
            m = await screen.receive_json(timeout=2)
            if m["t"] == "s":
                frames += 1
                p = next(p for p in m["ps"] if p["id"] == me.id)
                if p["vx"] or p["vy"]:
                    break
        print(f"thumb to big screen: {(time.perf_counter() - t0) * 1000:.0f} ms")

        # Phone locks and comes back: same player.
        await phones[3].close()
        await asyncio.sleep(0.2)
        assert sum(p.connected for p in game.players.values()) == 4
        phones[3] = await s.ws_connect(base + "/ws/play")
        await phones[3].send_json({"t": "join", "token": "tok3", "name": "P3"})
        await phones[3].receive_json(timeout=2)
        assert len(game.players) == 5 and all(p.connected for p in game.players.values())

        # Frame rate while phones are not reading anything.
        n, t0 = 0, time.perf_counter()
        while time.perf_counter() - t0 < 2:
            n += (await screen.receive_json(timeout=2))["t"] == "s"
        print(f"big screen gets {n / 2:.0f} updates/s; reconnect keeps your player")
        assert n > 100
        for ws in phones:
            await ws.close()
        await screen.close()
    await runner.cleanup()


bot_matches()
knockout_credit()
asyncio.run(sockets())
print("all good")
