"""Play every game in one browser session with scripted friends:  uv run devtools/playall.py PORT [ids...]"""
import asyncio, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, str(Path(__file__).parent.parent))
from shot import Browser

PORT = int(sys.argv[1])
async def main():
    from modes import CARDS
    ids = sys.argv[2:] or list(CARDS)
    async with Browser(PORT) as b:
        # keep a hold on the page's socket so the script can talk to the server
        tv = await b.page("/", 1600, 900); ph = await b.page("/play?new", 390, 844, phone=True)
        ws = await b.http.ws_connect(f"http://localhost:{PORT}/ws/screen")
        last = {}
        async def listen():
            async for m in ws:
                d = m.json()
                if d.get("t") == "s": last.update(s=d)
        asyncio.create_task(listen())
        await ph.js("document.getElementById('name').value='Tester'; document.getElementById('join').requestSubmit()")
        await asyncio.sleep(1.5); await ws.send_json({"t": "adult", "on": True}); await asyncio.sleep(.5)
        await tv.shot(".shots/all/0-lobby-tv.png"); await ph.shot(".shots/all/0-lobby-ph.png")
        for g in ids:
            e0, e1 = len(tv.errors), len(ph.errors)
            await ws.send_json({"t": "pick", "id": g}); await asyncio.sleep(.4)
            await ws.send_json({"t": "start"}); seen = []
            for n in range(5):
                await asyncio.sleep(5)
                s = last.get("s", {}); seen.append(s.get("phase"))
                if n in (1, 4): await tv.shot(f".shots/all/{g}-{n}-tv.png"); await ph.shot(f".shots/all/{g}-{n}-ph.png")
            print(g, "mode", s.get("mode"), seen, "ERRORS" if tv.errors[e0:] + ph.errors[e1:] else "ok", tv.errors[e0:][:2], ph.errors[e1:][:2], flush=True)
            await ws.send_json({"t": "lobby"}); await asyncio.sleep(.6)
        await tv.shot(".shots/all/9-lobby-tv.png")
asyncio.run(main())
