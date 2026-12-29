import asyncio, aiohttp
async def m():
    async with aiohttp.ClientSession() as s:
        url=""
        for _ in range(25):
            try:
                async with s.ws_connect("http://127.0.0.1:8080/ws/screen") as w:
                    h=await w.receive_json(); url=h["url"]
                    if "trycloudflare" in url: print(url,[g["name"] for g in h["games"]]); break
            except aiohttp.ClientError: pass
            await asyncio.sleep(1)
        else: return print("no tunnel", url)
        base=url.removesuffix("/play")
        for p in ["/play","/lib.js","/fx.js","/ice.js","/body.js","/party.js","/settings.js","/noir.js","/motion.js"]+[f"/games/{g['id']}.js" for g in h["games"] if g["id"]!="ice"]:
            for _ in range(25):
                try:
                    async with s.get(base+p) as r: print(p,r.status,r.content_type,len(await r.read())); break
                except aiohttp.ClientError as e: print(p,type(e).__name__); await asyncio.sleep(3)
        async with s.ws_connect(base+"/ws/play") as p: print("public phone socket opens")
        async with s.ws_connect("http://127.0.0.1:8080/ws/screen") as w:
            await w.receive_json(); d=await w.receive_json(); print(d.get("phase"),d.get("mode"),[x["n"] for x in d["ps"]])
asyncio.run(m())
