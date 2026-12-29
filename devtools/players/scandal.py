import random
did = set()
OWN = ["a trifle and no spoon", "my cousin and the hovercraft", "one very smug fondue", "the entire tenor section"]
def act(d, i):
    k = (i, d["round"], d["phase"])
    if k in did or random.random() > .05: return
    did.add(k)
    if d["phase"] == "cast": return [{"t": "cast", "who": random.choice(d["who"])["id"]}]
    if d["phase"] == "write":
        return [{"t": "card", "n": random.randrange(4)} if d["cards"] and random.random() < .7 else {"t": "line", "w": random.choice(OWN)}]
    if d["phase"] == "best": return [{"t": "best", "n": random.choice([j for j, o in enumerate(d["options"]) if not o["own"]])}]
