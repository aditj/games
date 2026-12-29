"""Look at every phase of the visual games without playing them for real.

    uv run devtools/tour.py PORT OUT [game ...]       # the server on PORT only serves the files
    PLAYERS=8 uv run devtools/tour.py ...              # 2 to 8 players instead of 5
    CALM=1 uv run devtools/tour.py ...                 # with reduced motion
    MOST=1 uv run devtools/tour.py ...                 # every setting at its last choice
    uv run devtools/tour.py PORT OUT --perf [game ...]  # frame times at 1920x1080 instead of screenshots

Runs the real rules in this process and feeds their real messages to the real pages, so each shot is
exactly what players would see. Pages talk to a fake WebSocket; nothing touches the server's own game.
"""
import asyncio, json, math, os, random, sys
from pathlib import Path
sys.path[:0] = [str(Path(__file__).parent.parent), str(Path(__file__).parent)]
from shot import Browser, Page
from game import Game
from modes import CARDS, Hub

FAKE = """
window.WebSocket = class { constructor(u) { this.u = u; this.readyState = 1; window.__ws = this; setTimeout(() => this.onopen?.({}), 30); } send(m) { (window.__sent ??= []).push(m); } close() {} };
window.__push = m => window.__ws.onmessage?.({data: JSON.stringify(m)});
window.__art = {}; const _f = window.fetch; window.fetch = (u, o) => String(u).startsWith('/art/') ? Promise.resolve(new Response(JSON.stringify(window.__art[String(u).slice(5)] || []))) : _f(u, o);
"""
NAMES = ["Lena", "Maya", "Theo", "Priya", "Sam", "Alexandria", "Christopher", "Noor"][:int(os.environ.get("PLAYERS", 5))]


async def open_page(b, path, w, h, phone=False):
    t = await b.cmd("Target.createTarget", url="about:blank", newWindow=True)
    sid = (await b.cmd("Target.attachToTarget", targetId=t["targetId"], flatten=True))["sessionId"]
    p = b.pages[sid] = Page(b, sid)
    await b.cmd("Runtime.enable", sid); await b.cmd("Page.enable", sid)
    await b.cmd("Page.addScriptToEvaluateOnNewDocument", sid, source=FAKE)
    await b.cmd("Emulation.setDeviceMetricsOverride", sid, width=w, height=h, deviceScaleFactor=2 if phone else 1, mobile=phone)
    if os.environ.get("CALM"): await b.cmd("Emulation.setEmulatedMedia", sid, features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
    if phone: await b.cmd("Emulation.setTouchEmulationEnabled", sid, enabled=True)
    await b.cmd("Page.navigate", sid, url=f"http://localhost:{b.port}{path}"); await asyncio.sleep(1)
    return p


class Tour:
    def __init__(self, tv, phones, out):
        self.tv, self.phones, self.out = tv, phones, out
        self.room = Game(seed=5); self.hub = Hub(self.room)
        if os.environ.get("MOST"): self.hub.chosen = {c["id"]: {x["key"]: x["choices"][-1] for x in c["settings"]} for c in CARDS.values()}
        self.ps = [self.room.add_player(n) for n in NAMES]
        self.ink = {}

    async def push(self, page, m): await page.js(f"window.__push({json.dumps(m)})")

    async def hello(self):
        await self.push(self.tv, {"t": "hello", "url": "http://192.168.1.20:8080/play", "games": self.hub.catalog(), "you": 1, "adult": False})
        for i, ph in enumerate(self.phones):
            await ph.js("document.getElementById('name').value='x'; document.getElementById('join').requestSubmit()"); await asyncio.sleep(.15)
            await self.push(ph, {"t": "games", "games": self.hub.catalog()})
        await asyncio.sleep(.6)

    async def sync(self):
        a = self.hub.active; art = getattr(a, "art", None)
        ev, self.room.events = self.room.events, []
        if art is not None:
            for pg in [self.tv, *self.phones]: await pg.js(f"window.__art={json.dumps({str(k): v for k, v in art.items()})}")
        await self.push(self.tv, self.hub.screen_state())
        if ev: await self.push(self.tv, {"t": "ev", "ev": ev})
        for ph, p in zip(self.phones, self.who): await self.push(ph, self.hub.phone_state(p))
        if a: a.buzz = []

    async def run(self, secs, speed=1, drive=None):
        """Play `secs` of game time, showing it live."""
        n = max(1, round(secs * 10))
        for _ in range(n):
            for _ in range(6):
                if drive: drive()
                self.hub.step(1 / 60)
            await self.sync(); await asyncio.sleep(.1 / speed)

    def skip(self, test, limit=300, drive=None):
        for _ in range(int(limit * 60)):
            if test(): return
            if drive: drive()
            self.hub.step(1 / 60)
        raise RuntimeError("never got there")

    async def snap(self, name, wait=.9, phones=(0, 1)):
        await self.sync(); await asyncio.sleep(wait)
        await self.tv.shot(f"{self.out}/{name}-tv.png")
        for i in phones: await self.phones[i].shot(f"{self.out}/{name}-ph{i + 1}.png")

    def start(self, game, a=0, b=1):
        self.hub.sel = game; self.hub.to_lobby(); self.who = [self.ps[a], self.ps[b]]; self.hub.start()
        assert game == "ice" or self.hub.active, self.hub.need()

    def msg(self, who, **d): self.hub.on_msg(who, d)


def doodle(kind="snail"):
    """A drawing that looks like a person made it."""
    def ring(cx, cy, rx, ry, a0=0, a1=6.4, n=26): return [max(0, min(1000, int(v))) for i in range(n + 1) for v in (cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n))]
    spiral = [int(v) for i in range(70) for v in (560 + (30 + i * 2.6) * math.cos(i / 6), 440 + (30 + i * 2.6) * math.sin(i / 6))]
    return [{"c": "#2fa65a", "w": 55, "p": [60, 820, 300, 830, 600, 815, 940, 828]}, {"c": "#8a5a36", "w": 22, "p": spiral},
            {"c": "#f59a23", "w": 22, "p": [180, 700, 260, 745, 420, 740, 650, 745, 860, 740]}, {"c": "#f59a23", "w": 22, "p": [190, 705, 150, 600, 170, 500]},
            {"c": "#1b1b22", "w": 8, "p": ring(140, 470, 38, 40)}, {"c": "#1b1b22", "w": 8, "p": ring(215, 460, 38, 40)}, {"c": "#1b1b22", "w": 22, "p": [146, 474, 148, 476]}, {"c": "#1b1b22", "w": 22, "p": [220, 464, 222, 466]},
            {"c": "#e23b3b", "w": 8, "p": ring(185, 580, 40, 22, .2, 2.9)}, {"c": "#f7d13d", "w": 22, "p": ring(840, 170, 75, 75)}]


async def ice(t):
    t.hub.sel = "ice"; t.hub.to_lobby(); t.who = t.ps[:2]
    await t.snap("ice-lobby", 1.6)
    t.start("ice"); r = t.room
    for p in t.ps: p.bot = True                     # let the bots' brains move them
    await t.run(.5); await t.snap("ice-count", .5); t.skip(lambda: r.phase == "playing")
    await t.run(.8); await t.snap("ice-early", .1)
    r.items = [{"kind": "big", "x": -150, "y": 60}, {"kind": "blast", "x": 170, "y": -120}]
    t.ps[1].turbo_t = 9; t.ps[0].big_t = 9; await t.run(5.5); await t.snap("ice-play", .05)
    for _ in range(400):
        await t.run(.2, 3)
        if any(e.get("k") == "splash" for e in r.events) or len(r.alive()) < 5 or r.phase != "playing": break
    await t.snap("ice-splash", .1)
    for _ in range(300):
        if r.phase != "playing": break
        await t.run(.2, 4)
    await t.snap("ice-roundend", .8)
    w = t.ps[0]; w.wins = 5; w.alive = True; r.champion = w.id; r.phase = "gameover"; await t.snap("ice-win", 1.6)
    for p in t.ps: p.bot = False


async def mafia(t):
    t.start("mafia"); a = t.hub.active; t.who = [next(p for p in t.ps if a.role[p.id] == r) for r in ("mafia", "detective")]
    await t.run(1); await t.snap("mafia-deal", 1)
    for ph in t.phones[:1]:
        await ph.js("const b=document.querySelector('.peek.big');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}))"); await asyncio.sleep(.6); await ph.shot(f"{t.out}/mafia-role-ph1.png")
        await ph.js("const b=document.querySelector('.peek.big');b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))")
    ready = lambda: [t.msg(p, t="ready") for p in t.ps]
    ready(); t.skip(lambda: a.phase == "night"); await t.run(.5); await t.snap("mafia-night", 2)
    bad = t.who[0]; det = t.who[1]
    def pick():
        for p in a.alive():
            if p.id not in a.picks and a.targets(p):
                opts = [x for x in a.targets(p) if x not in (bad.id, det.id)] or a.targets(p); t.msg(p, t="choose", id=opts[0] if p is not det else bad.id)
    pick(); await t.run(.4); await t.snap("mafia-chosen", .6)
    t.skip(lambda: a.phase == "dawn"); await t.run(.4); await t.snap("mafia-dawn", 2.2)
    t.skip(lambda: a.phase == "talk"); await t.run(.3); await t.snap("mafia-talk", 1.5)
    ready(); t.skip(lambda: a.phase == "vote"); await t.run(.3); await t.snap("mafia-vote", 1.2)
    town = [p for p in a.alive() if p not in (bad, det)]
    for p in a.alive(): t.msg(p, t="choose", id=0)
    t.skip(lambda: a.phase == "night"); pick(); a.picks = {**a.picks}
    for p in a.alive():
        if a.role[p.id] == "doctor": a.picks[p.id] = p.id
        if a.role[p.id] == "mafia": a.picks[p.id] = next(q.id for q in town if a.role[q.id] == "villager")
    await t.run(.3); t.skip(lambda: a.phase == "dawn"); await t.run(.3); await t.snap("mafia-death", 2.6)
    t.skip(lambda: a.phase == "talk"); await t.sync(); ready(); t.skip(lambda: a.phase == "vote"); await t.sync()
    for p in a.alive(): t.msg(p, t="choose", id=bad.id if p is not bad else town[0].id)
    t.skip(lambda: a.phase == "verdict"); await t.run(.3); await t.snap("mafia-verdict", 3)
    t.skip(lambda: a.phase == "end"); await t.run(.3); await t.snap("mafia-end", 1.5)
    t.skip(lambda: a.over); await t.sync(); await t.snap("mafia-result", 1.4)


async def scribble(t):
    t.start("scribble"); a = t.hub.active; t.who = [a.cur, next(p for p in t.ps if p is not a.cur)]
    await t.run(.5); await t.snap("scribble-choose", 1); a.options[1] = "ice cream truck"; t.msg(a.cur, t="choose", i=1); a.word = "ice cream truck"; await t.run(.4)
    for s in doodle(): t.msg(a.cur, t="ink", new=True, c=s["c"], w=s["w"], p=s["p"])
    others = [p for p in t.ps if p is not a.cur]
    for p, w in zip(others, ["a snail", "slow post", "lawnmower"]): t.msg(p, t="guess", w=w)
    a.timer = 28; await t.run(.4); await t.snap("scribble-draw", .8); t.msg(others[0], t="guess", w=a.word); await t.run(.2); await t.snap("scribble-got", .5)
    a.timer = 6.5; await t.run(1); await t.snap("scribble-hurry", .1); t.msg(others[2], t="guess", w=a.word); a.timer = .1; await t.run(.4); await t.snap("scribble-reveal", 1.8)


async def fuse(t):
    t.start("fuse"); a = t.hub.active; t.who = [a.cur, a.ps[1]]; await t.run(.5); await t.snap("fuse-intro", .8)
    t.skip(lambda: a.phase == "turn"); a.syl = "ing"; a.fuse = 14
    def cur(w=None):
        if w: t.msg(a.cur, t="word", w=w)
    await t.run(.4); t.msg(a.cur, t="type", w="king"); await t.sync(); await t.snap("fuse-turn", .7)
    cur("king"); a.syl = "ate"; await t.run(.35); t.who = [a.cur, a.ps[0]]; cur("zzate"); a.fuse = 3; a.timer = 0; await t.run(.3); await t.snap("fuse-hot", .5)
    a.fuse = .05; await t.run(.2); await t.snap("fuse-boom", .12); await t.snap("fuse-boom2", 1.2, ())
    t.skip(lambda: a.phase == "turn"); a.lives[a.ps[2].id] = 0; await t.run(.4); await t.snap("fuse-out", .5)
    a.lives = {p.id: 0 for p in a.ps}; a.lives[a.ps[0].id] = 1; a.scores = {p.id: 12 - i * 2 for i, p in enumerate(a.ps)}; a.phase, a.timer = "boom", .05; await t.run(.3); await t.snap("fuse-result", 1.5)


async def ship(t):
    t.start("ship"); a = t.hub.active; await t.run(.6); await t.snap("ship-warp", .8); t.skip(lambda: a.phase == "fly"); await t.run(1.8); await t.snap("ship-fly", .5)
    def do():
        for pid, o in list(a.orders.items()): t.msg(next(p for p in t.ps if p.id == o["ctl"][0]), t="ctl", i=o["ctl"][1], v=o["target"] or 0)
    do(); await t.run(.2); await t.snap("ship-done", .2)
    for o in a.orders.values(): o["t"] = .05
    a.hull = 46; await t.run(.25); await t.snap("ship-miss", .3)
    a.progress = a.goal // 2; await t.run(1.6); a.hull = 30; t.msg(t.ps[0], t="brace"); await t.snap("ship-asteroid", .4); a.brace and a.brace.update(t=.05); await t.run(.2); await t.snap("ship-crash", .15)
    a.hull = .5; [o.update(t=.01) for o in a.orders.values()]; await t.run(.3); await t.snap("ship-result", 1.3)


async def gallery(t):
    t.start("gallery"); a = t.hub.active; await t.run(.5); await t.snap("gallery-draw", .8)
    for p in t.ps: a.art[p.id] = doodle()
    t.msg(t.ps[2], t="done"); t.msg(t.ps[3], t="done"); await t.run(.3); await t.snap("gallery-done", .6)
    a.queue = []; [t.msg(p, t="done") for p in t.ps]; t.skip(lambda: a.phase == "title"); t.who = [next(p for p in t.ps if p.id == a.now), next(p for p in t.ps if p.id != a.now)]; await t.run(.3); await t.snap("gallery-title", 1.2)
    a.prompt[a.now] = "a snail winning a race"; w = a.writers()
    for p, x in zip(w, ["the slowest getaway driver in town", "my uncle on holiday", "a cinnamon roll with ambitions", "soup, but angry"]): t.msg(p, t="title", w=x)
    t.skip(lambda: a.phase == "vote"); await t.run(.3); await t.snap("gallery-vote", 1.4)
    for i, p in enumerate(w):
        ok = [j for j, o in enumerate(a.options) if o["by"] != p.id]; real = next(j for j, o in enumerate(a.options) if o["by"] is None); t.msg(p, t="vote", i=real if i < 2 else ok[0])
    t.skip(lambda: a.phase == "reveal"); await t.run(1.2); await t.snap("gallery-reveal1", .1, ()); await t.run(3.5); await t.snap("gallery-reveal2", .8)
    a.scores = {p.id: 3500 - i * 500 for i, p in enumerate(t.ps)}; a.queue = []; t.skip(lambda: a.over); await t.sync(); await t.snap("gallery-result", 1.4)


async def heist(t):
    t.start("heist"); a = t.hub.active; t.who = [a.guard, a.thieves()[0]]; await t.run(.5); await t.snap("heist-brief", .9); t.skip(lambda: a.phase == "play")
    for p in t.ps: p.bot = True
    await t.run(4); th = a.b[a.thieves()[0].id]; th.x, th.y, th.out = 8.5, 6.5, 0; a.loot[0]["s"] = "held"; th.carry = 0; g = a.b[a.guard.id]; g.x, g.y, g.f = 13, 6.5, math.pi
    for p in t.ps: p.bot = False; p.ix = p.iy = 0
    await t.run(.2); await t.snap("heist-seen", .15); await t.run(.7); await t.snap("heist-caught", .25)
    for p in t.ps: p.bot = True
    await t.run(1); g.cd = 0; a.act(a.guard); await t.run(.3); await t.snap("heist-lights", .3); a.lights = 0
    await t.run(5, 1); await t.snap("heist-dark", .1); a.timer = .05; await t.run(.3); await t.snap("heist-tally", .8)
    for p in t.ps: p.bot = False; p.ix = p.iy = 0


GAMES = dict(ice=ice, mafia=mafia, scribble=scribble, fuse=fuse, ship=ship, gallery=gallery, heist=heist)
METER = """window.__ft=[];window.__wk=[];const R=window.requestAnimationFrame.bind(window);let p=0,busy=0,mark=0;
window.requestAnimationFrame=f=>R(n=>{if(n!==mark){if(mark)window.__wk.push(busy);mark=n;busy=0}const a=performance.now();f(n);busy+=performance.now()-a});
R(function t(n){if(p)window.__ft.push(n-p);p=n;R(t)});"""


async def main():
    args = [a for a in sys.argv[1:] if a != "--perf"]; perf = "--perf" in sys.argv; port, out = int(args[0]), args[1]; names = args[2:] or list(GAMES)
    random.seed(4)
    async with Browser(port) as b:
        for n in names:
            tv = await open_page(b, "/", *((1920, 1080) if perf else (1600, 900))); phones = [await open_page(b, "/play?new", 390, 844, True) for _ in range(2)]
            if perf: await tv.js(METER)
            t = Tour(tv, phones, out)
            if perf:
                async def snap(name, wait=.9, ph=(), t=t):
                    await t.sync(); await asyncio.sleep(.35); await t.tv.js("window.__ft.length=0;window.__wk.length=0"); await asyncio.sleep(2)
                    r = json.loads(await t.tv.js("const q=(a,k)=>{a=[...a].sort((x,y)=>x-y);return +(a[Math.min(a.length-1,Math.floor(a.length*k))]||0).toFixed(1)};return JSON.stringify([window.__ft.length,q(window.__ft,.5),q(window.__ft,.95),q(window.__ft,1),q(window.__wk,.5),q(window.__wk,.95)])"))
                    print(f"{name:20} frames {r[0]:4}  frame ms p50 {r[1]:5} p95 {r[2]:5} max {r[3]:5}   js ms p50 {r[4]} p95 {r[5]}", flush=True)
                t.snap = snap
            await t.hello()
            try: await GAMES[n](t)
            finally:
                print(n, "tv errors:", tv.errors, "phone errors:", [e for p in phones for e in p.errors], flush=True)
                for p in [tv, *phones]:
                    try: await p.js("window.close()")
                    except Exception: pass

if __name__ == "__main__": asyncio.run(main())
