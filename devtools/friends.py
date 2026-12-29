import asyncio, aiohttp, json, random, math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent)); sys.path.insert(0, str(Path(__file__).parent))
# uv run devtools/friends.py PORT [HOW_MANY]   scripted players who join and play whatever game is on
PORT = int(sys.argv[1]); COUNT = int(sys.argv[2]) if len(sys.argv) > 2 else 3
def extra(mode, d, i):
    """A new game adds devtools/players/<id>.py with act(d, i) -> list of messages to send."""
    try: act = __import__(f"players.{mode}", fromlist=["act"]).act
    except ModuleNotFoundError: return []
    return act(d, i) or []
NAMES=["Lena","Maya","Theo","Priya","Sam","Noor","Iris"]
JEST=[None]
orders={}   # shared "shouting"
async def one(s,i):
    async with s.ws_connect(f"http://127.0.0.1:{PORT}/ws/play") as ws:
        await ws.send_json({"t":"join","token":f"fr{i}","name":NAMES[i]}); key=None; did=set()
        async for m in ws:
            d=json.loads(m.data)
            if d.get("t")!="me" or not d.get("mode") or d.get("over") or not d.get("in"): continue
            mode=d["mode"]; send=ws.send_json
            for msg in extra(mode, d, i): await send(msg)
            if mode=="fuse" and d["mine"] and d["phase"]=="turn" and random.random()<.05:
                from modes.fuse import BOT_WORDS
                await send({"t":"word","w":random.choice([w for w in BOT_WORDS if d["syl"] in w] or ["x"])})
            if mode=="ship" and d["phase"]=="fly":
                orders[i]=d["order"]
                if d["brace"] and random.random()<.1: await send({"t":"brace"})
                for o in list(orders.values()):
                    for k,c in enumerate(d["ctl"]):
                        if o and c["name"] in o and random.random()<.05:
                            v=1 if " on " in o else 0 if " off " in o else int(o[-1]) if o[-1].isdigit() else 0
                            await send({"t":"ctl","i":k,"v":v})
            if mode=="gallery":
                k=(d["phase"],d["shown"])
                if k in did or random.random()>.05: continue
                did.add(k)
                if d["phase"]=="draw":
                    for n in range(9):
                        cx,cy,r=random.randint(200,800),random.randint(200,800),random.randint(40,220)
                        await send({"t":"stroke","c":random.choice(["#1f1a24","#e23b3b","#2f7de1","#2fa65a","#f59a23"]),"w":random.choice([8,22]),"p":[int(v) for a in range(0,13) for v in (cx+r*math.cos(a/2),cy+r*.7*math.sin(a/2))]})
                    await send({"t":"done"})
                if d["phase"]=="title" and not d["artist"]: await send({"t":"title","w":random.choice(["a goose filing its taxes","the saddest trampoline","my uncle as a lamp","a haunted parking ticket","soup with ambitions"])+random.choice([""," at night"," again"])})
                if d["phase"]=="vote" and not d["artist"]:
                    await send({"t":"vote","i":random.choice([j for j,o in enumerate(d["options"]) if not o["own"]])})
            if mode=="mafia" and d["role"]=="jester": JEST[0]=d["id"]
            if mode=="mafia" and random.random()<.08:
                if d["phase"] in ("deal","talk") and not d["ready"] and not d["dead"]: await send({"t":"ready"})
                if d.get("targets") and d["pick"] is None: await send({"t":"choose","id":JEST[0] if d["phase"]=="vote" and any(t["id"]==JEST[0] for t in d["targets"]) else random.choice(d["targets"])["id"]})
            if mode=="scribble":
                if d["mine"] and d["phase"]=="choose": await send({"t":"choose","i":0})
                elif d["mine"] and d["phase"]=="draw" and random.random()<.2:
                    cx,cy=random.randint(200,800),random.randint(200,800)
                    await send({"t":"ink","new":True,"c":"#e23b3b","w":22,"p":[int(v) for a in range(13) for v in (cx+150*math.cos(a/2),cy+120*math.sin(a/2))]})
                elif d["phase"]=="draw" and not d["got"] and random.random()<.02: await send({"t":"guess","w":random.choice(["banana","a sad goose","rocket","is it soup"])})
            if mode=="heist" and random.random()<.15:
                a=random.random()*6.28; r=random.choice([.5,1]); await send({"t":"i","x":r*math.cos(a),"y":r*math.sin(a)})
async def main():
    async with aiohttp.ClientSession() as s: await asyncio.gather(*(one(s,i) for i in range(COUNT)))
asyncio.run(main())
