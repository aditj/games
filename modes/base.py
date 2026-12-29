import random


def setting(key, label, choices, default, unit=""):
    """One thing a group can change. `choices` are numbers, words or True/False, in order."""
    assert default in choices
    return {"key": key, "label": label, "choices": list(choices), "default": default, "unit": unit}


def resolve(settings, chosen):
    """The value of every setting: what was chosen if it's still a valid choice, else the default."""
    out = {}
    for s in settings:
        v = chosen.get(s["key"], s["default"])
        out[s["key"]] = v if any(v == c and type(v) is type(c) for c in s["choices"]) else s["default"]
    return out


class Mode:
    """One game. Subclasses fill in step / on_msg / screen / phone."""

    id = icon = name = tag = how = ""
    min_players = 2
    bots_ok = True
    motion = False
    adult = False        # hidden until "18+ games" is switched on at the big screen
    order = 50           # place in the lobby, low first
    SETTINGS = ()        # what the group can change: see setting()
    screen_every = 6     # send to the big screen every N ticks (60 ticks a second)
    phone_every = 6

    def __init__(self, room, players, seed=None):
        self.room = room
        self.opt = resolve(self.SETTINGS, getattr(room, "opts", {}))
        self.ps = list(players)
        self.ids = {p.id for p in self.ps}
        self.rng = random.Random(seed)
        self.scores = {p.id: 0 for p in self.ps}
        self.over = False
        self.result = None
        self.dirty = True          # push an update on the next tick
        self.buzz = []             # (player id, "hit" | "out")

    @classmethod
    def card(cls):
        return {"id": cls.id, "icon": cls.icon, "name": cls.name, "tag": cls.tag,
                "how": cls.how, "min": cls.min_players, "adult": cls.adult,
                "camera": cls.motion, "settings": list(cls.SETTINGS)}

    def here(self):
        return [p for p in self.ps if p.connected]

    def event(self, k, **kw):
        self.room.events.append({"k": k, **kw})
        self.dirty = True

    def finish(self, title, sub="", unit=""):
        rows = sorted(self.ps, key=lambda p: -self.scores[p.id])
        self.over, self.dirty = True, True
        self.result = {"title": title, "sub": sub, "rows": [
            {"n": p.name, "c": p.color, "v": f"{self.scores[p.id]}{unit}"} for p in rows]}
        self.event("over")

    def finish_by_score(self, unit=""):
        best = max(self.scores.values())
        top = [p.name for p in self.ps if self.scores[p.id] == best]
        self.finish(f"{top[0]} wins!" if len(top) == 1 else f"{' and '.join(top)} tie!", unit=unit)

    def roster(self):
        return [{"id": p.id, "n": p.name, "c": p.color, "on": p.connected,
                 "s": self.scores[p.id]} for p in self.ps]

    def step(self, dt): ...
    def on_msg(self, p, data): ...
    def screen(self): return {}
    def phone(self, p): return {}
