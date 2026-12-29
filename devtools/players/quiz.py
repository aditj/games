"""Scripted Hot Seat players for devtools/friends.py. They write, guess, bet and match like slightly slow humans."""
import random

LINES = ["geese at eye level", "MY MUM'S LASAGNE!!", "wet socks on carpet", "a tiny haunted spoon", "singing in lifts",
         "soup, but angry", "Being perceived.", "two left shoes", "an unpaid parking fine", "the good scissors"]
OWN = [("What did I once get stuck in?", "a baby swing", ["A lift", "A hedge", "a wetsuit"]),
       ("How many times have I failed my driving test?", "4 times", []),
       ("Where did I lose my trousers?", "on a ferry", ["At the gym", "in paris"]),
       ("What was my first pet called?", "Admiral Crumbs", ["Biscuit", "gerald", "Speedy"]),
       ("Who do I text when I'm sad?", "my old landlord", [])]
_done = {}


def once(i, key, chance):
    """True the first time a dice roll comes up for this key."""
    if _done.get(i) == key or random.random() > chance:
        return False
    _done[i] = key
    return True


def act(d, i):
    ph = d["phase"]
    if ph == "write" and "item" in d:
        it = d["item"]
        if not once(i, ("w", d["step"], it["q"]), .3):
            return []
        q, a, w = OWN[i % len(OWN)]
        v = {"choice": random.randrange(4), "all": random.randrange(3), "text": random.choice(LINES),
             "final": LINES[i], "own": {"q": q, "a": a, "w": w},
             "number": random.randint(it.get("lo", 0), it.get("hi", 1))}[it["kind"]]
        return [{"t": "ans", "k": it["k"], "v": v}]
    if ph == "open" and d["lock"] is None and (not d["mine"] or d["kind"] in ("live", "who")):
        if not once(i, ("o", d["n"]), .06):
            return []
        ids = [o[0] for o in d["others"]]
        k = d["kind"]
        v = (random.choice(ids) if k == "who" else random.sample(ids, 1 if d["twin"] else 2) if k == "pair"
             else random.randint(d["lo"], d["hi"]) if k in ("number", "count") else random.randrange(len(d["opts"])))
        return [{"t": "lock", "r": d["n"], "v": v}]
    if ph == "bet" and d["bet"] is None and once(i, "bet", .1):
        return [{"t": "bet", "v": random.randrange(3)}]
    if ph == "match" and not d["lock"] and once(i, "match", .04):
        ids = random.sample([o[0] for o in d["others"]], len(d["cards"]))
        return [{"t": "match", "v": {str(c[0]): p for c, p in zip(d["cards"], ids)}}]
    return []
