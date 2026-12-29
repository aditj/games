import random
did = set()
def act(d, i):
    k = (i, d["round"], d["phase"])
    if k in did or random.random() > .06: return
    did.add(k)
    if d["phase"] == "confess": return [{"t": "answer", "v": random.choice(["yes", "yes", "no", "no", "skip"])}]
    if d["phase"] == "bet": return [{"t": "bet", "n": random.randrange(len(d["bets"])), "all": random.random() < .3}]
    if d["phase"] == "reveal" and random.random() < .2: return [{"t": "own"}]
