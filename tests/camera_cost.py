"""What the camera games cost: looks a second, time per look and main-thread load in each phase.

    uv run tests/camera_cost.py GAME VIDEO.y4m [folder of another version] [players]      # videos: devtools/camvideo.py
"""
import asyncio, collections, json, socket, subprocess, sys, time
from pathlib import Path
import aiohttp

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent / "devtools"))
from camera_play import friends
from shot import Browser

HOOK = """const op = JSON.parse; JSON.parse = (...a) => { const d = op(...a); if (d && d.t === 's') window.S = d; return d; }; const tk = window.tracker = (await import('/motion.js')).tracker;
 window.N = 0; window.MS = 0; window.FR = 0; window.HITCH = 0; let last = 0; let real = null; Object.defineProperty(tk, 'model', {get: () => real, set: m => { if (m && !m.wrapped) { const d = m.detectForVideo.bind(m); m.detectForVideo = (...a) => { const t = performance.now(), r = d(...a); N++; MS += performance.now() - t; return r; }; m.wrapped = true; } real = m; }});
 const f = t => { FR++; if (last && t - last > 40) HITCH++; last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);"""


async def run(root, game, video, n, secs=50):
    with socket.socket() as k: k.bind(("127.0.0.1", 0)); port = k.getsockname()[1]
    srv = subprocess.Popen([sys.executable, str(root / "server.py"), "--port", str(port)], cwd=root, stdout=-3, stderr=-3); await asyncio.sleep(1.5)
    out, events = collections.defaultdict(lambda: [0.0] * 6), []
    try:
        async with aiohttp.ClientSession() as s, Browser(port, fake_video=video) as b:
            socks, tasks = await friends(s, port, n); tv = await b.page("/", 1920, 1080); await tv.js(HOOK); await b.cmd("Performance.enable", tv.sid)
            await socks[0].send_json({"t": "pick", "id": game}); await asyncio.sleep(.3); await socks[0].send_json({"t": "start"}); await asyncio.sleep(1)
            await tv.js("document.querySelector('.ask button')?.click()")
            async def look():
                d = await tv.js("return [S.over ? 'result' : tracker.on ? S.phase : 'starting', N, MS, FR, HITCH, S.turn, S.ps.map(p => p.s)]"); m = {x["name"]: x["value"] for x in (await b.cmd("Performance.getMetrics", tv.sid))["metrics"]}; return d, m["TaskDuration"], time.time()
            a, t0, shot = await look(), time.time(), None
            while time.time() - t0 < secs:
                await asyncio.sleep(.25); c = await look(); (p, *x), (q, *y) = a[0], c[0]
                if p == q:
                    for i, v in enumerate((c[2] - a[2], y[0] - x[0], y[1] - x[1], c[1] - a[1], y[2] - x[2], y[3] - x[3])): out[p][i] += v
                else: events.append((round(time.time() - t0, 1), q, y[4], y[5]))
                a = c
                if q == "play" and not shot and "--shots" in sys.argv: shot = 1; await asyncio.sleep(3); await tv.shot(HERE.parent / ".shots" / f"video_{game}.png")
                if q == "place" and shot is None and tv and "--shots" in sys.argv and time.time() - t0 > 4: shot = 0; await tv.shot(HERE.parent / ".shots" / f"video_{game}_place.png")
                if q == "result": break
            errors = tv.errors
            for t in tasks: t.cancel()
    finally:
        srv.terminate(); srv.wait()
    for p, (sec, looks, ms, busy, frames, hitch) in out.items():
        if sec > 1: print(f"  {p:9} {sec:5.0f}s  {looks / sec:5.1f} looks/s  {ms / max(1, looks):5.1f} ms a look  main thread {busy / sec * 100:4.0f}%  {frames / sec:4.0f} frames/s  {hitch:3.0f} hitches over 40 ms")
    print("  ", events[:12], "errors:", errors)

if __name__ == "__main__":
    a = sys.argv; root = Path(a[3]).resolve() if len(a) > 3 and a[3] != "." else HERE.parent
    print(root.name if len(a) > 3 else "now", a[1]); asyncio.run(run(root, a[1], a[2], int(a[4]) if len(a) > 4 else 2))
