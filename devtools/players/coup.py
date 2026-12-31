"""Scripted committee members for Pigeon Coup: they nominate, vote, pass rules and fib about it."""
import random


def act(d, i):
    ph, out = d["phase"], []
    if random.random() > .4:       # updates only come every two seconds
        return out
    if ph in ("deal", "talk") and not d["ready"]:
        out.append({"t": "ready"})
    if d.get("claim") and d["claim"]["v"] is None:
        out.append({"t": "claim", "v": random.randint(0, d["claim"]["of"])})
    if ph == "vote" and d["vote"] is None:
        out.append({"t": "vote", "v": random.random() < .7})
    if d["isChair"] and ph in ("nominate", "power"):
        out.append({"t": "ready"} if d["power"] == "peek" else {"t": "choose", "v": random.choice(d["people"])["id"]})
    if d.get("cards"):
        want = "h" if (d["role"] == "resident") == (ph == "deputy") else "p"
        out.append({"t": "card", "v": d["cards"].index(want) if want in d["cards"] else 0})
    if not d["alive"]:
        out.append({"t": "heckle", "v": random.randrange(4)})
    return out
