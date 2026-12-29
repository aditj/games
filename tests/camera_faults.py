"""Break the camera on purpose, in headless Chrome with a fake webcam:  uv run tests/camera_faults.py VIDEO.y4m   (one painted person)"""
import asyncio, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, str(Path(__file__).parent.parent / "devtools"))
import aiohttp
from camera_play import ROOT, Server, friends
from shot import Browser

async def until(tv, what, secs=20):
    for _ in range(int(secs * 5)):
        if await tv.js(f"return !!({what})"): return
        await asyncio.sleep(.2)
    raise AssertionError(f"never happened: {what}; " + str(await tv.js("return [S.phase, S.cam, tracker.on, tracker.error, document.querySelector('.ask')?.innerText]")))

async def main(port, video):
    async with aiohttp.ClientSession() as s, Browser(port, fake_video=video) as b:
        socks, tasks = await friends(s, port, 2); tv = await b.page("/", 1600, 900)
        await tv.js("const op = JSON.parse; JSON.parse = (...a) => { const d = op(...a); if (d && d.t === 's') window.S = d; return d; }; window.tracker = (await import('/motion.js')).tracker; const m = navigator.mediaDevices, get = m.getUserMedia.bind(m); m.getUserMedia = c => window.BAD ? Promise.reject(new DOMException('x', window.BAD)) : get(c)")
        await socks[0].send_json({"t": "pick", "id": "bowl"}); await asyncio.sleep(.3); await socks[0].send_json({"t": "start"}); await asyncio.sleep(1)
        go = "document.querySelector('.ask .go').click()"
        for name, words in (("NotAllowedError", "blocked"), ("NotReadableError", "Another app"), ("NotFoundError", "find a camera")):
            await tv.js(f"window.BAD = '{name}'; {go}"); await until(tv, f"document.querySelector('.ask').innerText.includes('{words}')")
        await tv.shot(ROOT / ".shots/fault_nocamera.png"); await tv.js(f"window.BAD = null; {go}"); await until(tv, "S.phase === 'play'", 30); print("clear messages, and Try again works")
        await tv.js("tracker.stream.getVideoTracks()[0].onended()"); await until(tv, "S.cam === null && S.phase === 'place' && document.querySelector('.ask').innerText.includes('disconnected')"); await tv.js(go); await until(tv, "S.phase === 'play'", 30); print("unplugged mid-turn: says so, and the turn starts again")
        await tv.js("window.detect = tracker.model.detectForVideo.bind(tracker.model); tracker.model.detectForVideo = () => ({landmarks: []})"); await asyncio.sleep(3); await tv.shot(ROOT / ".shots/fault_lost.png"); assert await tv.js("return S.phase") == "play"
        await tv.js("tracker.model.detectForVideo = detect"); await asyncio.sleep(2.5); assert await tv.js("return S.phase === 'play' && S.ps.every(p => p.s === 0)"); print("lost for 3 s: the game waits, then carries on")
        await tv.js("Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"); await asyncio.sleep(3.2); assert await tv.js("return tracker.stream === null && !tracker.on"); await tv.js("Object.defineProperty(document, 'hidden', {value: false}); document.dispatchEvent(new Event('visibilitychange'))"); await until(tv, "tracker.on && S.phase === 'play'", 30); print("hidden tab: camera off, and back on return")
        await tv.js("window.T0 = tracker.stream.getVideoTracks()[0]"); await socks[0].send_json({"t": "lobby"}); await tv.js("document.getElementById('lobby').click()"); await until(tv, "!S.mode && T0.readyState === 'ended'"); print("leaving the game lets go of the camera"); print("errors:", tv.errors)
        for t in tasks: t.cancel()

if __name__ == "__main__":
    with Server() as port: asyncio.run(main(port, sys.argv[1]))
