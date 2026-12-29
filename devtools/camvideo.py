"""Make fake webcam videos of painted people for Browser(port, fake_video=...). Never touches a real camera.

    uv run devtools/camvideo.py PORT SCENE OUT.y4m [HEIGHT] [FPS]      # needs ffmpeg and a server on PORT

Scenes are in SCENES below: [who, script] pairs from tests/bodies.mjs. The video loops for ever in Chrome.
"""
import asyncio, base64, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from shot import Browser

ROOT = Path(__file__).parent.parent
SCENES = {
    # one person bowling: right hand, left hand, both speeds, with a scratch of the head that must not throw
    "bowl": (30, "[[{x:0,z:3,tall:1.75}, [[4,M.bowl('r',.38)],[8,M.bowl('l',.42)],[12,M.scratch('r')],[16,M.bowl('r',.32,8)],[20,M.bowl('r',.5)],[24,M.bowl('l',.35)]]]]"),
    # two people: hops, ducks and one tiptoe
    "hop": (24, "[[{x:-.6,z:3.1,tall:1.8}, [[3,M.jump(.3)],[6,M.squat()],[9,M.jump(.2)],[12,M.bend()],[15,M.tiptoe()],[18,M.jump(.25)],[21,M.squat()]]],"
                "[{x:.6,z:3.1,tall:1.6}, [[4,M.jump(.25)],[7,M.squat()],[10,M.jump(.18)],[13,M.tiptoe()],[16,M.bend()],[19,M.jump(.3)]]]]"),
    # two people slashing
    "fruit": (12, "[[{x:-.65,z:3,tall:1.75}, [0,1,2,3,4,5,6,7,8,9,10,11].map(i => [i, M.slash(i % 2 ? 'l' : 'r', i % 4 < 2 ? 1 : -1)])],"
                  "[{x:.65,z:3,tall:1.65}, [0,1,2,3,4,5,6,7,8,9,10,11].map(i => [i + .4, M.slash(i % 2 ? 'r' : 'l', 1)])]]"),
    # three people standing, arms moving through dance poses
    "dance": (16, "[[{x:-1,z:3.6,tall:1.75}, 0],[{x:0,z:3.6,tall:1.65}, 1],[{x:1,z:3.6,tall:1.8}, 2]].map(([w, n]) => [w, [0,1,2,3,4,5,6,7].map(i => [i * 2 + .3, M.hold([[180,180,0,0],[105,90,75,90],[180,90,0,90],[135,135,45,45],[165,60,15,120],[120,60,60,120],[180,270,0,90],[180,180,60,90]][i], 1.5)])])"),
    # two players, and somebody walks along behind them
    "behind": (16, "[[{x:-.6,z:3,tall:1.75}, []],[{x:.6,z:3,tall:1.65}, []],[{x:-2.4,z:4.6,tall:1.8}, [[3,M.go(4.8,0,5)],[10,M.go(-4.8,0,5)]]]]"),
    "cross": (12, "[[{x:-.7,z:3,tall:1.75}, [[3,M.go(1.4,.35,1.6)],[8,M.go(-1.4,-.35,1.6)]]],[{x:.7,z:3.2,tall:1.65}, [[3,M.go(-1.4,0,1.6)],[8,M.go(1.4,0,1.6)]]]]"),
    "empty": (4, "[]"),
}


async def make(port, scene, out, height=720, fps=30, light=1.0):
    secs, script = SCENES[scene]
    width = height * 16 // 9
    js = (ROOT / "tests/bodies.mjs").read_text().replace("export ", "") + (ROOT / "devtools/paint.js").read_text()
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(fps), "-i", "-",
                           "-pix_fmt", "yuv420p", "-r", str(fps), str(out)], stdin=subprocess.PIPE)
    async with Browser(port) as b:
        p = await b.page("/qr.svg", 640, 360)
        await p.js("window.V = (() => {" + js + f"""
          const c = new OffscreenCanvas({width}, {height}), g = c.getContext('2d'), cast = {script};
          return async t => {{ paintRoom(g, {width}, {height}); const ps = cast.map(([w, s], i) => [w, perform(w, s, t), i]).sort((a, b) => (b[0].z || 3) - (a[0].z || 3));
            for (const [, q, i] of ps) paintPerson(g, {width}, {height}, q, i); paintNoise(g, {width}, {height}, {light});
            const u = new Uint8Array(await (await c.convertToBlob({{type: 'image/jpeg', quality: .93}})).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }}; }})()""")
        total = secs * fps
        for k in range(0, total, 30):
            for f in await p.js(f"const o = []; for (let i = {k}; i < {min(total, k + 30)}; i++) o.push(await V(i / {fps})); return o"):
                ff.stdin.write(base64.b64decode(f))
    ff.stdin.close(); ff.wait()
    return out

if __name__ == "__main__":
    a = sys.argv
    asyncio.run(make(int(a[1]), a[2], a[3], *(int(v) for v in a[4:6])))
