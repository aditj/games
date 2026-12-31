"""Game night server. Run with:  uv run server.py"""

import argparse
import asyncio
import json
import math
import re
import socket
import subprocess
import tempfile
import time
from pathlib import Path

import segno
from aiohttp import WSMsgType, web

from game import WINS_TO_TAKE_MATCH, Game
from modes import MODES, Hub

STATIC = Path(__file__).parent / "web"
TICK = 1 / 60


def lan_ip():
    """This machine's Wi-Fi address (checked first so a VPN doesn't win)."""
    for dev in ("en0", "en1"):
        try:
            ip = subprocess.run(["ipconfig", "getifaddr", dev], capture_output=True,
                                text=True, timeout=2).stdout.strip()
            if ip:
                return ip
        except (OSError, subprocess.SubprocessError):
            break
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))    # picks a route; sends nothing
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


# Built-in Mac voices for the Godfather; the big screen can switch between them.
VOICES = ["Daniel", "Rocko (English (US))", "Rocko (Italian (Italy))"]


async def speak(text, voice):
    """Render text with macOS `say`. Returns None where that isn't available."""
    text = text.replace("[[", " ").replace("]]", " ")      # [[...]] would be a speech command
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "line.wav"
        try:
            proc = await asyncio.create_subprocess_exec(
                "say", "-v", voice, "-r", "165", "-o", str(out), "--data-format=LEI16@22050", "-f", "-",
                stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.DEVNULL)
            await asyncio.wait_for(proc.communicate(text.encode()), 15)
            return out.read_bytes() if proc.returncode == 0 and out.exists() else None
        except (OSError, asyncio.TimeoutError):
            return None


class Client:
    """One websocket. A slow phone drops frames rather than stalling the game."""

    def __init__(self, ws):
        self.ws = ws
        self.queue = asyncio.Queue(maxsize=60)
        self.player = None
        self.task = asyncio.create_task(self.pump())

    async def pump(self):
        try:
            while True:
                await self.ws.send_str(await self.queue.get())
        except (ConnectionError, RuntimeError):
            pass

    def send(self, msg, droppable=False):
        if self.queue.full() or (droppable and self.queue.qsize() > 2):
            return
        self.queue.put_nowait(msg if isinstance(msg, str) else json.dumps(msg))


WIFI = None
URL_FILE = None


class Server:
    def __init__(self, url, wins, tunnel_port=None, settings=None):
        self.url = url
        self.tunnel_port = tunnel_port
        self.game = Game(wins)      # the players, plus Thin Ice itself
        self.hub = Hub(self.game, settings)   # which game is on
        self.rev = 0
        self.spoken = {}    # (line, voice) -> audio
        self.screens = set()
        self.screen_count = 0
        self.phones = {}    # player id -> Client
        self.tokens = {}    # phone token -> player id
        self.colors = {}    # phone token -> the colour they had when they were kicked

    # ---- pages -------------------------------------------------------------
    # Pages are read once at startup, so editing files can't disturb a live game.
    def page(self, name):
        body = (STATIC / name).read_text("utf-8")

        async def handler(_):
            # Not FileResponse: its sendfile() path can lose the headers on Macs
            # with network filters (VPNs etc.), which breaks the page on phones.
            return web.Response(text=body,
                                content_type="text/html",
                                # Pages may only talk to this Mac. The body-tracking library would
                                # otherwise report usage metrics to Google.
                                headers={"Cache-Control": "no-store",
                                         "Content-Security-Policy": "connect-src 'self'"})
        return handler

    async def art(self, request):
        """One player's drawing from Fraud Gallery."""
        mode = self.hub.active
        strokes = getattr(mode, "art", {}).get(int(request.match_info["pid"]), [])
        return web.json_response(strokes, headers={"Cache-Control": "no-store"})

    async def voice(self, request):
        """The Godfather's current line as audio, spoken by this Mac."""
        mode, n = self.hub.active, int(request.match_info["n"])
        v = request.query.get("v", "0")
        who = VOICES[int(v) if v in ("0", "1", "2") else 0]
        text = getattr(mode, "lines", {}).get(n)
        if not text:
            raise web.HTTPNotFound()
        key = (text, who)
        if key not in self.spoken:
            while len(self.spoken) >= 60:
                self.spoken.pop(next(iter(self.spoken)))
            self.spoken[key] = asyncio.create_task(speak(text, who))
        audio = await asyncio.shield(self.spoken[key])
        if not audio:
            raise web.HTTPNotFound()
        return web.Response(body=audio, content_type="audio/wav", headers={"Cache-Control": "no-store"})

    def script(self, path):
        body = (STATIC / path).read_text("utf-8")

        async def handler(_):
            return web.Response(text=body,
                                content_type="text/javascript",
                                headers={"Cache-Control": "no-store"})
        return handler

    def asset(self, path, kind):
        body = (STATIC / path).read_bytes()

        async def handler(_):
            return web.Response(body=body, content_type=kind, headers={"Cache-Control": "max-age=86400"})
        return handler

    async def qr(self, _):
        svg = segno.make(self.url, error="m").svg_inline(
            scale=8, border=2, dark="#0b3a53", light="#ffffff", omitsize=True)
        svg = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1) \
            if "xmlns" not in svg else svg
        return web.Response(text=svg, content_type="image/svg+xml",
                            headers={"Cache-Control": "no-store"})

    async def wifi_qr(self, _):
        if not WIFI:
            raise web.HTTPNotFound()
        esc = lambda v: re.sub(r'([\\;,:"])', r'\\\1', v)
        svg = segno.make(f"WIFI:T:WPA;S:{esc(WIFI[0])};P:{esc(WIFI[1])};;", error="m").svg_inline(
            scale=8, border=2, dark="#0b3a53", light="#ffffff", omitsize=True)
        svg = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1) \
            if "xmlns" not in svg else svg
        return web.Response(text=svg, content_type="image/svg+xml",
                            headers={"Cache-Control": "no-store"})

    # ---- sockets -----------------------------------------------------------
    async def messages(self, ws):
        async for msg in ws:
            if msg.type != WSMsgType.TEXT:
                continue
            try:
                data = json.loads(msg.data)
            except ValueError:
                continue
            if isinstance(data, dict):
                yield data

    async def screen_ws(self, request):
        ws = web.WebSocketResponse(heartbeat=10, max_msg_size=4096)
        await ws.prepare(request)
        client = Client(ws)
        self.screens.add(client)
        self.screen_count += 1
        client.no = self.screen_count
        client.send({"t": "hello", "url": self.url, "games": self.hub.catalog(), "you": client.no, "adult": self.hub.adult})
        try:
            async for data in self.messages(ws):
                cmd = data.get("t")
                if cmd == "start":
                    self.hub.start()
                elif cmd == "pick":
                    self.hub.pick(data.get("id"), data.get("go") is True)
                elif cmd == "addbot":
                    self.game.add_bot()
                elif cmd == "rmbot":
                    self.game.remove_bot()
                elif cmd == "lobby":
                    self.hub.to_lobby()
                elif cmd == "trial":
                    self.hub.start_trial()
                elif cmd == "adult":
                    self.hub.set_adult(data.get("on") is True)
                elif self.options(cmd, data):
                    pass
                elif cmd == "motion":
                    try:
                        self.hub.on_screen(client.no, data)
                    except (KeyError, TypeError, ValueError, OverflowError):
                        pass
        finally:
            self.screens.discard(client)
            self.hub.screen_gone(client.no)
            client.task.cancel()
        return ws

    async def phone_ws(self, request):
        ws = web.WebSocketResponse(heartbeat=10, max_msg_size=65536)
        await ws.prepare(request)
        client = Client(ws)
        try:
            async for data in self.messages(ws):
                kind = data.get("t")
                if kind == "join":
                    await self.join(client, data)
                elif client.player is None:
                    continue
                elif kind == "i":
                    self.steer(client.player, data)
                elif kind == "d":
                    client.player.dash_req = 0.15
                    self.hub.on_msg(client.player, data)
                elif self.options(kind, data):
                    pass
                elif kind == "start":
                    self.hub.start()
                elif kind == "pick":
                    self.hub.pick(data.get("id"), data.get("go") is True)
                elif kind == "lobby":
                    if self.hub.finished or self.hub.intro is not None:
                        self.hub.to_lobby()
                elif kind == "trial" and not self.hub.active:
                    self.hub.start_trial()
                elif kind == "worst" and self.hub.trial:
                    self.hub.trial.vote(client.player, data.get("id"))
                else:
                    try:
                        self.hub.on_msg(client.player, data)
                    except (KeyError, TypeError, ValueError, IndexError, OverflowError):
                        pass          # malformed message: ignore it
        finally:
            client.task.cancel()
            p = client.player
            if p and self.phones.get(p.id) is client:
                del self.phones[p.id]
                p.connected, p.gone, p.ix, p.iy = False, 0.0, 0.0, 0.0
        return ws

    def options(self, kind, data):
        """Settings can be changed from the big screen or any phone, in the lobby."""
        if kind == "option":
            self.hub.set_option(str(data.get("game")), str(data.get("key")), data.get("value"))
        elif kind == "defaults":
            self.hub.reset_options(str(data.get("game")))
        return kind in ("option", "defaults")

    def kick(self, pid, why):
        """Send someone back to the join page. They can come straight back with a new name."""
        client = self.phones.pop(pid, None)
        if pid in self.game.players:
            self.colors.update({t: self.game.players[pid].color for t, i in self.tokens.items() if i == pid})
        self.tokens = {t: i for t, i in self.tokens.items() if i != pid}
        self.game.remove_player(pid)
        if client:
            client.player = None
            while not client.queue.empty():        # a slow phone must not miss this
                client.queue.get_nowait()
            client.send({"t": "kicked", "why": why})

    async def join(self, client, data):
        if client.player is not None:
            return
        token = str(data.get("token", ""))[:64]
        name = " ".join(str(data.get("name", "")).split())[:12] or "Penguin"
        if not token:
            return
        p = self.game.players.get(self.tokens.get(token))
        if not (self.hub.name_ok(name) or p and p.name == name):
            client.send({"t": "badname", "why": "The Name Judge has banned that one for tonight. Try another."})
            return
        if p is None:
            p = self.game.add_player(name)
            if p is None:
                client.send({"t": "full"})
                return
            self.tokens[token] = p.id
            old = self.colors.pop(token, None)
            if old and all(q.color != old for q in self.game.players.values()):
                p.color = old
        p.name, p.connected, p.gone = name, True, 0.0
        old = self.phones.get(p.id)
        self.phones[p.id] = client
        client.player = p
        client.send(self.hub.phone_state(p))
        client.send({"t": "games", "games": self.hub.catalog()})
        if old:
            old.player = None
            asyncio.create_task(old.ws.close(code=4001, message=b"opened elsewhere"))

    @staticmethod
    def steer(p, data):
        try:
            x, y = float(data.get("x", 0)), float(data.get("y", 0))
        except (TypeError, ValueError):
            return
        if not (math.isfinite(x) and math.isfinite(y)):
            return
        d = math.hypot(x, y)
        if d > 1:
            x, y = x / d, y / d
        p.ix, p.iy = x, y

    # ---- public link ---------------------------------------------------------
    async def tunnel(self, _app):
        proc = task = None
        if self.tunnel_port:
            try:
                proc = await asyncio.create_subprocess_exec(
                    "cloudflared", "tunnel", "--no-autoupdate",
                    "--url", f"http://127.0.0.1:{self.tunnel_port}",
                    stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
                task = asyncio.create_task(self.watch_tunnel(proc))
            except FileNotFoundError:
                print("  cloudflared isn't installed: brew install cloudflared", flush=True)
        yield
        if task:
            task.cancel()
        if proc and proc.returncode is None:
            proc.terminate()
            await proc.wait()

    async def watch_tunnel(self, proc):
        public, live = None, False
        async for raw in proc.stderr:
            line = raw.decode(errors="replace")
            if m := re.search(r"https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com", line):
                public = m[0]
            if " ERR " in line:
                print("  tunnel:", line.strip(), flush=True)
            if public and not live and "Registered tunnel connection" in line:
                live = True
                self.url = public + "/play"
                print(f"  Public link: {self.url}\n", flush=True)
                for s in self.screens:
                    s.send({"t": "hello", "url": self.url, "games": self.hub.catalog(), "you": s.no, "adult": self.hub.adult})
        print("  The public link has closed.", flush=True)

    async def watch_url_file(self, _app):
        async def poll():
            last = None
            while True:
                try:
                    url = Path(URL_FILE).read_text().strip()
                except OSError:
                    url = ""
                if url and url != last:
                    last = self.url = url
                    print(f"  Join link: {url}", flush=True)
                    for s in self.screens:
                        s.send({"t": "hello", "url": self.url, "games": self.hub.catalog(), "you": s.no, "adult": self.hub.adult})
                await asyncio.sleep(2)
        task = asyncio.create_task(poll()) if URL_FILE else None
        yield
        if task:
            task.cancel()

    # ---- loop ----------------------------------------------------------------
    async def loop(self, _app):
        task = asyncio.create_task(self.run())
        yield
        task.cancel()

    async def run(self):
        due = time.perf_counter()
        n, last_phase = 0, None
        while True:
            due += TICK
            now = time.perf_counter()
            if now - due > 0.25:      # laptop hiccup: don't fast-forward
                due = now
            await asyncio.sleep(max(0, due - now))
            try:
                self.hub.step(TICK)
                n += 1
                phase = (self.hub.active, self.game.phase, self.hub.sel, self.hub.intro is None,
                         self.hub.trial and self.hub.trial.phase)
                self.broadcast(n, phase != last_phase)
                last_phase = phase
            except Exception:         # keep the party going, but show the bug
                import traceback
                traceback.print_exc()
                if self.hub.active or self.hub.trial or self.hub.intro is not None:
                    self.hub.to_lobby()

    def broadcast(self, n, phase_changed):
        events, self.game.events = self.game.events, []
        mode, now = self.hub.active, phase_changed
        for pid, why in getattr(self.game, "kicks", []):
            self.kick(pid, why)
        self.game.kicks = []            # games ask for this with room.kicks.append((player id, reason))
        if self.hub.rev != self.rev:
            self.rev = self.hub.rev
            for c in [*self.screens, *self.phones.values()]:
                c.send({"t": "games", "games": self.hub.catalog(), "adult": self.hub.adult})
        if mode:
            now, mode.dirty = now or mode.dirty, False
            for pid, kind in mode.buzz:
                if pid in self.phones:
                    self.phones[pid].send({"t": "buzz", "k": kind})
            mode.buzz.clear()
        if self.screens and (not mode or now or events or n % mode.screen_every == 0):
            state = json.dumps(self.hub.screen_state())
            ev = json.dumps({"t": "ev", "ev": events}) if events else None
            for s in self.screens:
                s.send(state, droppable=True)
                if ev:
                    s.send(ev)
        fell = False
        for e in events:
            if e["k"] == "hit":
                for pid in (e["a"], e["b"]):
                    if pid in self.phones:
                        self.phones[pid].send({"t": "buzz", "k": "hit"})
            elif e["k"] == "splash":
                fell = True
                if e["id"] in self.phones:
                    self.phones[e["id"]].send({"t": "buzz", "k": "out"})
        if n % (mode.phone_every if mode else 6) == 0 or now or fell:
            for client in list(self.phones.values()):
                if client.player:
                    client.send(self.hub.phone_state(client.player),
                                droppable=not (now or fell))


def make_app(url, wins=WINS_TO_TAKE_MATCH, tunnel_port=None, settings=None, intro=0):
    srv = Server(url, wins, tunnel_port, settings)
    srv.hub.intro_time = intro
    app = web.Application()
    app["srv"] = srv
    app.router.add_get("/", srv.page("screen.html"))
    app.router.add_get("/play", srv.page("play.html"))
    app.router.add_get("/qr.svg", srv.qr)
    app.router.add_get("/wifi.svg", srv.wifi_qr)
    app.router.add_get(r"/voice/{n:\d{1,4}}", srv.voice)
    app.router.add_get(r"/art/{pid:\d{1,6}}", srv.art)
    for name, kind in (("vision_bundle.mjs", "text/javascript"),
                       ("vision_wasm_internal.js", "text/javascript"),
                       ("vision_wasm_internal.wasm", "application/wasm"),
                       ("pose_landmarker_full.task", "application/octet-stream")):
        app.router.add_get("/vendor/" + name, srv.asset("vendor/" + name, kind))
    for path in [f.name for f in STATIC.glob("*.js")] + [f"games/{m}.js" for m in MODES]:
        app.router.add_get("/" + path, srv.script(path))
    app.router.add_get("/ws/screen", srv.screen_ws)
    app.router.add_get("/ws/play", srv.phone_ws)
    app.cleanup_ctx.append(srv.loop)
    app.cleanup_ctx.append(srv.tunnel)
    app.cleanup_ctx.append(srv.watch_url_file)
    return app


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Thin Ice party game")
    ap.add_argument("--port", type=int, default=8080)
    ap.add_argument("--ip", help="address to put in the QR code (default: your Wi-Fi IP)")
    ap.add_argument("--wins", type=int, default=WINS_TO_TAKE_MATCH, help="rounds needed to win")
    ap.add_argument("--tunnel", action="store_true",
                    help="make a temporary public link with cloudflared")
    ap.add_argument("--intro", type=float, default=9, help="seconds of how to play before a new game (0 for none)")
    ap.add_argument("--wifi", nargs=2, metavar=("NAME", "PASSWORD"), help="show a QR that joins this Wi-Fi")
    ap.add_argument("--url-file", help="file holding the join link; the QR follows it when it changes")
    ap.add_argument("--url", help="full join link for the QR code")
    args = ap.parse_args()
    WIFI = tuple(args.wifi) if args.wifi else None
    URL_FILE = args.url_file
    url = args.url or f"http://{args.ip or lan_ip()}:{args.port}/play"
    print(f"\n  Big screen:  http://localhost:{args.port}\n  Phones:      {url}\n", flush=True)
    web.run_app(make_app(url, max(1, args.wins), args.port if args.tunnel else None,
                         Path(__file__).parent / "settings.json", max(0, args.intro)), host="0.0.0.0", port=args.port, print=None)
