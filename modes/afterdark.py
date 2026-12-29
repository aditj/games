"""What the two 18+ games share: the heat setting, and choosing prompts that match it."""

from .base import setting

HEATS = ("Flirty", "Spicy", "Filthy-minded")
HEAT = setting("heat", "How hot", HEATS, "Spicy")
LEVELS = {"Flirty": (1,), "Spicy": (1, 2), "Filthy-minded": (2, 3)}


def lines(text):
    return [x.strip() for x in text.strip().splitlines() if x.strip()]


def deal(rng, by_level, heat, count, seen):
    """`count` prompts for this heat, mildest first. `seen` stops repeats when a group plays again."""
    levels = LEVELS[heat]
    mild = count // 3 if len(levels) > 1 else 0
    out = []
    for level, n in ((levels[0], mild), (levels[-1], count - mild)):
        fresh = [x for x in by_level[level] if x not in seen]
        if len(fresh) < n:
            seen.difference_update(by_level[level])
            fresh = list(by_level[level])
        got = rng.sample(fresh, n)
        seen.update(got)
        out += got
    return out
