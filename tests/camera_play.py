"""Play the camera games in headless Chrome, start to finish.   uv run tests/camera_play.py [game ...] [--video SCENE]

Scripted skeletons (devtools/fake.js) stand in for the camera. With --video, painted people from devtools/camvideo.py
go through a fake webcam and the real pose model instead. Never opens a real camera. Screenshots go to .shots/.
"""
import asyncio, json, socket, subprocess, sys, time
from pathlib import Path
import aiohttp

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "devtools"))
from shot import Browser

NAMES = ["Lena", "Maya", "Theo", "Priya", "Sam"]


async def friends(s, port, n):
    out = []
    for i in range(n):
        ws = await s.ws_connect(f"http://127.0.0.1:{port}/ws/play")
        await ws.send_json({"t": "join", "token": f"cam{i}", "name": NAMES[i]}); out.append(ws)
    async def drain(ws):
        async for _ in ws: pass
    return out, [asyncio.create_task(drain(w)) for w in out]


async def play(port, game, n, opts=None, shots=(), limit=400, speed=1, video=None, pre=""):
    async with aiohttp.ClientSession() as s, Browser(port, fake_video=video) as b:
        socks, tasks = await friends(s, port, n)
        tv = await b.page("/", 1600, 900)
        if not video:
            code = (ROOT / "devtools/fake.js").read_text().replace("from '/", f"from 'http://localhost:{port}/")
            await tv.js(f"await import(URL.createObjectURL(new Blob([{json.dumps(code)}], {{type: 'text/javascript'}})))")
        else:
            await tv.js(f"const op = JSON.parse; JSON.parse = (...a) => {{ const d = op(...a); if (d && d.t === 's') window.S = d; return d; }}; window.tracker = (await import('/motion.js')).tracker; {pre}")
        first = socks[0]
        await first.send_json({"t": "lobby"}); await asyncio.sleep(.3)
        await first.send_json({"t": "defaults", "game": game})
        for k, v in (opts or {}).items(): await first.send_json({"t": "option", "game": game, "key": k, "value": v})
        await first.send_json({"t": "pick", "id": game}); await asyncio.sleep(.3)
        await first.send_json({"t": "start"}); await asyncio.sleep(1)
        await tv.js("document.querySelector('.ask .go')?.click()")
        t0, log, left = time.time(), [], list(shots)
        while time.time() - t0 < limit:
            d = await tv.js("return {phase: S.phase, turn: S.turn, over: S.over, res: S.result, looks: tracker.looks, people: tracker.people.length, err: tracker.error, on: tracker.on, cost: tracker.cost}")
            log.append((time.time() - t0, d))
            if left and time.time() - t0 > left[0][0]: await tv.shot(ROOT / ".shots" / left.pop(0)[1])
            if d["over"]: break
            await asyncio.sleep(.2)
        await tv.shot(ROOT / ".shots" / f"{game}_end.png")
        await first.send_json({"t": "lobby"}); await asyncio.sleep(.3); await first.send_json({"t": "defaults", "game": game}); await asyncio.sleep(.2)
        for t in tasks: t.cancel()
        for w in socks: await w.close()
        return log, tv.errors


class Server:
    def __enter__(self):
        with socket.socket() as s: s.bind(("127.0.0.1", 0)); self.port = s.getsockname()[1]
        self.p = subprocess.Popen([sys.executable, str(ROOT / "server.py"), "--port", str(self.port)], cwd=ROOT, stdout=-3, stderr=-3); time.sleep(1.5); return self.port
    def __exit__(self, *_): self.p.terminate(); self.p.wait()


SHORT = {"bowl": {"rounds": 1}, "hurdle": {"lives": 3}, "dance": {"poses": 10, "tempo": "fast"}, "fruit": {"secs": 30}}

if __name__ == "__main__":
    with Server() as port:
        for g in [a for a in sys.argv[1:] if a in SHORT] or SHORT:
            log, errors = asyncio.run(play(port, g, 2, SHORT[g], [(1.5, f"{g}_place.png"), (5.5, f"{g}_count.png"), (15, f"{g}_1.png"), (19, f"{g}_2.png")]))
            d = log[-1][1]; print(g, f"{log[-1][0]:.0f}s", "over" if d["over"] else f"STUCK in {d['phase']}", d["res"] and [(r["n"], r["v"]) for r in d["res"]["rows"]], "errors:", errors, flush=True)
