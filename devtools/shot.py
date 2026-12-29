"""Drive the game in a private headless Chrome. No shared browser, no extra downloads.

    from shot import Browser
    async with Browser(port) as b:                       # fake_video="x.y4m" feeds a fake webcam
        tv = await b.page("/", 1600, 900)
        ph = await b.page("/play?new", 390, 844, phone=True)
        await ph.js("document.getElementById('name').value='Ann'; document.getElementById('join').requestSubmit()")
        await tv.shot(".shots/lobby.png")
        print(tv.errors)                                 # console errors and exceptions
"""
import asyncio, base64, json, shutil, tempfile
from pathlib import Path
import aiohttp

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


class Page:
    def __init__(self, b, sid):
        self.b, self.sid, self.errors = b, sid, []

    async def js(self, code):
        """Run code (await works). The value of the last `return` comes back."""
        r = await self.b.cmd("Runtime.evaluate", self.sid, expression=f"(async()=>{{{code}}})()", awaitPromise=True, returnByValue=True, userGesture=True)
        if "exceptionDetails" in r:
            raise RuntimeError(r["exceptionDetails"].get("exception", {}).get("description") or r["exceptionDetails"]["text"])
        return r["result"].get("value")

    async def shot(self, path):
        r = await self.b.cmd("Page.captureScreenshot", self.sid, format="png")
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        Path(path).write_bytes(base64.b64decode(r["data"]))


class Browser:
    def __init__(self, port, fake_video=None):
        self.port, self.video, self.n, self.wait, self.pages = port, fake_video, 0, {}, {}

    async def __aenter__(self):
        self.tmp = tempfile.mkdtemp()
        args = [CHROME, "--headless=new", "--remote-debugging-port=0", f"--user-data-dir={self.tmp}", "--no-first-run", "--mute-audio",
                "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
                "--disable-backgrounding-occluded-windows"]
        if self.video:
            args += ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", f"--use-file-for-fake-video-capture={Path(self.video).resolve()}"]
        self.proc = await asyncio.create_subprocess_exec(*args, "about:blank", stdout=-3, stderr=-3)
        f = Path(self.tmp) / "DevToolsActivePort"
        for _ in range(100):
            if f.exists() and len(f.read_text().split()) == 2: break
            await asyncio.sleep(.1)
        port, path = f.read_text().split()
        self.http = aiohttp.ClientSession()
        self.ws = await self.http.ws_connect(f"ws://127.0.0.1:{port}{path}", max_msg_size=0)
        self.reader = asyncio.create_task(self.read())
        return self

    async def __aexit__(self, *_):
        self.reader.cancel(); await self.ws.close(); await self.http.close()
        self.proc.terminate(); await self.proc.wait(); shutil.rmtree(self.tmp, ignore_errors=True)

    async def read(self):
        async for m in self.ws:
            d = json.loads(m.data)
            if d.get("id") in self.wait: self.wait.pop(d["id"]).set_result(d)
            elif (p := self.pages.get(d.get("sessionId"))):
                if d["method"] == "Runtime.exceptionThrown": p.errors.append(json.dumps(d["params"]["exceptionDetails"])[:400])
                if d["method"] == "Runtime.consoleAPICalled" and d["params"]["type"] == "error": p.errors.append(json.dumps(d["params"]["args"])[:400])

    async def cmd(self, method, sid=None, **params):
        self.n += 1; f = self.wait[self.n] = asyncio.get_running_loop().create_future()
        await self.ws.send_json({"id": self.n, "method": method, "params": params, **({"sessionId": sid} if sid else {})})
        r = await asyncio.wait_for(f, 90)
        if "error" in r: raise RuntimeError(f"{method}: {r['error']}")
        return r["result"]

    async def page(self, path, w, h, phone=False):
        t = await self.cmd("Target.createTarget", url="about:blank", newWindow=True)
        sid = (await self.cmd("Target.attachToTarget", targetId=t["targetId"], flatten=True))["sessionId"]
        p = self.pages[sid] = Page(self, sid)
        await self.cmd("Runtime.enable", sid); await self.cmd("Page.enable", sid)
        await self.cmd("Emulation.setDeviceMetricsOverride", sid, width=w, height=h, deviceScaleFactor=2 if phone else 1, mobile=phone)
        if phone: await self.cmd("Emulation.setTouchEmulationEnabled", sid, enabled=True)
        await self.cmd("Page.navigate", sid, url=f"http://localhost:{self.port}{path}")
        await asyncio.sleep(1.2)
        return p


async def demo(port):
    async with Browser(port) as b:
        tv = await b.page("/", 1600, 900); ph = await b.page("/play?new", 390, 844, phone=True)
        await ph.js("document.getElementById('name').value='Ann'; document.getElementById('join').requestSubmit()")
        await asyncio.sleep(1.5); await tv.shot(".shots/tv.png"); await ph.shot(".shots/phone.png"); print(tv.errors, ph.errors)

if __name__ == "__main__":
    import sys; asyncio.run(demo(int(sys.argv[1])))
