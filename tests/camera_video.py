"""The whole chain on painted people: fake webcam -> real pose model -> moves.  uv run tests/camera_video.py VIDEO.y4m PLAYERS SECONDS"""
import asyncio, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, str(Path(__file__).parent.parent / "devtools"))
from camera_play import Server
from shot import Browser

async def main(port, video, n, secs):
    async with Browser(port, fake_video=video) as b:
        p = await b.page("/", 1280, 720)
        print(await p.js(f"""const {{tracker}} = await import('/motion.js'), B = await import('/body.js'), n = {n}; tracker.n = n; await tracker.open(); if (!tracker.on) return tracker.error;
          const ss = [...Array(n)].map((_, i) => new B.Slot({{id: i, n: 'p' + i, c: '#fff'}})), sw = ss.map(() => new B.Swing()), bl = ss.map(() => [new B.Blade('l'), new B.Blade('r')]), log = [], vis = [], size = [], t0 = performance.now() / 1000; let was = ss.map(() => ''), cutAt = ss.map(() => 0), looks = 0, set = false;
          while (performance.now() / 1000 - t0 < {secs}) {{ await new Promise(r => requestAnimationFrame(r)); const T = performance.now() / 1000; if (!tracker.tick(T, 30)) continue; looks++; const t = tracker.t; if (!set) {{ B.seat(ss, tracker.people, t, tracker.aspect); if (T - t0 > 1.2 && ss.every(s => s.hist.length > 8)) {{ ss.forEach(s => s.calibrate()); set = true; }} continue; }}
            B.follow(ss, tracker.people, t); ss.forEach((s, i) => {{ if (s.seen !== t) return; vis.push(s.p.lw.v, s.p.rw.v); const now = s.air ? 'jump' : s.ducking ? 'duck' : ''; if (now && now !== was[i]) log.push([+(t - t0).toFixed(1), s.name, now, +(now === 'jump' ? s.rise() : s.drop()).toFixed(2)]); was[i] = now; const r = sw[i].see(s); if (r) log.push([+(t - t0).toFixed(1), s.name, r.hint || `swing ${{r.hand}} ${{r.v.toFixed(1)}} m/s aim ${{r.ang.toFixed(2)}}`]); for (const q of bl[i]) {{ const c = q.see(s); if (c && c.v > 2.4 && t - cutAt[i] > .4) {{ cutAt[i] = t; log.push([+(t - t0).toFixed(1), s.name, 'slash']); }} }} }}); }}
          vis.sort((a, b) => a - b); const cam = tracker.stream.getVideoTracks()[0].getSettings(); return JSON.stringify({{looks: +(looks / {secs}).toFixed(1), cost: +tracker.cost.toFixed(1), cam: [cam.width, cam.height, cam.frameRate], behind: +tracker.behind.toFixed(3), wristSeen: [.05, .25, .5].map(f => +vis[vis.length * f | 0].toFixed(2)), log}})"""), p.errors)

if __name__ == "__main__":
    with Server() as port: asyncio.run(main(port, sys.argv[1], int(sys.argv[2]), int(sys.argv[3])))
