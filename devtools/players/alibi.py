"""Scripted suspects for Bad Alibi: they answer, point fingers and now and then make a run for it."""
import random

THIEF = [None]      # these friends gossip, so the thief is often caught


def act(d, i):
    if not d.get("seated"):
        return []
    if d["phase"] in ("deal", "last") and not d["ready"] and random.random() < .03:
        return [{"t": "ready"}]
    out = []
    if d["liar"]:
        THIEF[0] = d["id"]
    if d["phase"] == "lamp" and d["cur"] == d["id"] and not d["answered"] and random.random() < .02:
        out.append({"t": "answered"})
    if d["phase"] in ("lamp", "last") and random.random() < .015:
        out.append({"t": "point", "v": THIEF[0] if THIEF[0] != d["id"] and random.random() < .85
                    else random.choice(d["people"])["id"]})
    left = [n for n in range(len(d["places"])) if n not in d["struck"]]
    if d["liar"] and (d["phase"] == "guess" and random.random() < .03 or len(left) < 5 and random.random() < .001):
        out.append({"t": "place", "v": random.choice(left)})
    return out
