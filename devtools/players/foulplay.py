"""Scripted detectives for Foul Play: they read their clues, pin one, and mostly get it right."""
import random


def act(d, i):
    if d["phase"] == "intro" and not d["ready"] and random.random() < .02:
        return [{"t": "ready"}]
    if d["phase"] != "hunt" or random.random() > .03:
        return []
    if d["pins"] and any(not c["up"] for c in d["clues"]):
        return [{"t": "pin", "v": next(c["i"] for c in d["clues"] if not c["up"])}]
    for k in ("who", "how", "where"):
        if k not in d["guess"]:
            return [{"t": "mark", "k": k, "v": random.randrange(len(d["suspects"]))}]
    return [] if d["lock"] or random.random() > .3 else [{"t": "lock"}]
