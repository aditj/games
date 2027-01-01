"""Find Fenwick: one man in a daft outfit, lost in a huge crowd. Everyone races to spot him on their own phone.

The crowd is a list of plain numbers, fetched once a round from /art/<scene id>. Nothing in it says who Fenwick is:
players have to match the picture, and the server checks every tap."""

from .base import Mode, setting

W, H = 1600, 1000                  # the scene
BODY_W, BODY_H, BUST = 42, 84, 64  # a person at size 1; BUST is the part nobody may ever stand in front of
TOP, BOTTOM = 225, 984             # where feet can be
LOOK, REVEAL, LAST = 6.0, 7.5, 15.0
AWAY = 4.0                         # a phone gone this long isn't waited for
IDLE = 2                           # rounds without a single tap before we call it a night

COLORS = ["red", "yellow", "blue", "green", "pink", "white", "black"]
HATS = ["no hat", "party hat", "top hat", "cap", "crown", "cowboy hat", "bunny ears"]
PATTERNS = ["plain", "stripy", "spotty", "star"]
ITEMS = ["", "a balloon", "an ice cream", "a rubber duck", "a baguette", "a fish"]
EYES = ["", "sunglasses", "yellow goggles"]
FEATURES = (len(HATS), len(COLORS), len(COLORS), len(PATTERNS), len(ITEMS), len(EYES))   # what tells people apart
HAT, HAT_C, SHIRT, PATTERN, ITEM, EYE = range(6)
RED, GREEN, STRIPY = 0, 3, 1
COUSINS = """Nesbit Barnaby Mortimer Cuthbert Reginald Humphrey Algernon Percival Rupert Bartholomew Clement Digby
Ignatius Montague Osbert Wilfred Archibald Egbert Horatio Lionel Thaddeus Quentin Ambrose Ferdinand Gilbert""".split()
SCENES = {                         # place: the big things people can stand in front of but never behind
    "beach": ("a day at the beach", ["umbrella", "umbrella", "towel", "towel", "castle", "duck", "cow"]),
    "market": ("market day", ["stall", "stall", "stall", "crates", "crates", "cow"]),
    "concert": ("a rock concert", ["speaker", "speaker", "loo", "loo", "banana", "burger"]),
    "snow": ("a ski trip", ["pine", "pine", "igloo", "snowman", "snowman", "tub", "cow"]),
    "fair": ("the funfair", ["tent", "tent", "burger", "duck", "banana", "crates"]),
}
PROPS = {"umbrella": (110, 112), "towel": (96, 40), "castle": (84, 62), "duck": (90, 80), "cow": (96, 66), "stall": (150, 120),
         "crates": (76, 60), "speaker": (76, 120), "loo": (56, 104), "banana": (64, 120), "burger": (120, 104), "pine": (92, 124),
         "igloo": (124, 76), "snowman": (58, 88), "tub": (120, 62), "tent": (150, 130)}
CROWD = {"cosy": ((90, 150), (1.15, 1.0)), "busy": ((150, 250), (1.05, .85)), "packed": ((210, 350), (.95, .72))}
KIN = {"few": (3, 6), "normal": (6, 13), "lots": (11, 22)}


def differ(a, b):
    """The features two people don't share."""
    return [i for i in range(6) if a[i] != b[i] and not (i == HAT_C and a[HAT] == 0 == b[HAT])]


def same_to_some(a, b):
    """Alike but for red against green, which some eyes can't tell apart."""
    return all(i in (HAT_C, SHIRT) and {a[i], b[i]} == {RED, GREEN} for i in differ(a, b))


def outfit(rng, hat=False):
    while True:
        f = [rng.randrange(n) for n in FEATURES]
        if rng.random() < .35:
            f[ITEM] = 0
        if not (f[SHIRT] == RED and f[PATTERN] == STRIPY) and (f[HAT] or not hat):
            return f


def cousin(rng, him, k):
    """Fenwick's outfit with k things changed."""
    while True:
        f = him[:]
        for i in rng.sample(range(6), k):
            f[i] = rng.choice([v for v in range(FEATURES[i]) if v != him[i] and (i != HAT or v)])
        if not (f[SHIRT] == RED and f[PATTERN] == STRIPY) and not same_to_some(f, him):
            return f


def words(f):
    shirt = {"plain": "Plain {} top", "stripy": "Stripy {} top", "spotty": "Spotty {} top", "star": "{} top with a star"}
    top = shirt[PATTERNS[f[PATTERN]]].format(COLORS[f[SHIRT]])
    ears = f"{COLORS[f[HAT_C]]} {HATS[f[HAT]]}"
    return [ears[0].upper() + ears[1:], top[0].upper() + top[1:],
            f"Holding {ITEMS[f[ITEM]]}" if f[ITEM] else "Empty hands",
            f"Wearing {EYES[f[EYE]]}" if f[EYE] else "No glasses"]


class Spots:
    """Finds standing room. Everyone's head and chest stay in view; `clear` people are in view to their toes."""

    def __init__(self, rng, size, props):
        self.rng, self.size, self.props = rng, size, props
        self.w, self.h, self.bust = BODY_W * size, BODY_H * size, BUST * size
        self.grid = {}

    def place(self, clear, tries=60):
        for _ in range(tries):
            x = self.rng.randint(34, W - 34)
            y = self.rng.randint(TOP, BOTTOM)
            if self.free(x, y, clear):
                self.grid.setdefault((int(x // self.w), int(y // self.h)), []).append((x, y, clear))
                return x, y
        return None

    def free(self, x, y, clear):
        for kind, px, py in self.props:
            w, h = PROPS[kind]
            if y <= py and abs(x - px) < (w + self.w) / 2 and y > py - h:
                return False
        cx, cy = int(x // self.w), int(y // self.h)
        for i in (cx - 1, cx, cx + 1):
            for j in (cy - 1, cy, cy + 1):
                for ox, oy, oclear in self.grid.get((i, j), ()):
                    if abs(x - ox) < self.w:
                        behind = clear if y < oy else oclear if oy < y else True
                        if abs(y - oy) < (self.h if behind else self.bust):
                            return False
        return True


def build(rng, place, level, crowd="busy", kin="normal"):
    """One crowd. `level` runs from 0 (first round) to 1 (last). Returns (scene, answer): only the scene is ever sent."""
    at = lambda pair: pair[0] + (pair[1] - pair[0]) * level
    people, sizes = CROWD[crowd]
    size, total, family = round(at(sizes), 2), round(at(people)), round(at(KIN[kin]))
    changes = (3, 3, 2) if level < .3 else (2, 2, 1) if level < .7 else (1, 1, 2)
    props = []
    for kind in SCENES[place][1]:
        w, h = PROPS[kind]
        for _ in range(40):
            x, y = rng.randint(w // 2 + 10, W - w // 2 - 10), rng.randint(TOP + h // 2, BOTTOM - 20)
            if all(abs(x - q) > (w + PROPS[k][0]) / 2 + 20 or abs(y - r) > max(h, PROPS[k][1]) + 20 for k, q, r in props):
                props.append((kind, x, y))
                break
    him = outfit(rng, hat=True)
    base = [rng.randrange(5), 0, 0, 1, rng.randrange(4)]       # skin, hair, hair colour, moustache, trousers: the family look
    spots, folk = Spots(rng, size, props), []
    for i in range(total):
        relative = i <= family
        f = him if i == 0 else cousin(rng, him, rng.choice(changes)) if relative else outfit(rng)
        while not relative and len(differ(f, him)) < 3:
            f = outfit(rng)
        look = base if relative else [rng.randrange(5), rng.randrange(4), rng.randrange(5), rng.choice((0, 0, 0, 1, 2)), rng.randrange(4)]
        spot = spots.place(relative or i % 4 == 0, 4000 if i == 0 else 60)
        if spot:
            folk.append([*spot, *f, *look, 0 if relative else rng.randrange(3)])   # the family stands like the poster
    target = folk[0]
    kin_ids = {id(p) for p in folk[1:] if p[8:13] == base and len(differ(p[2:8], him)) <= max(changes)}
    folk.sort(key=lambda p: (p[1], p[0]))                       # drawn back to front, which also hides who came first
    i = next(i for i, p in enumerate(folk) if p is target)
    scene = {"place": place, "size": size, "props": [list(p) for p in props], "folk": folk}
    return scene, {"i": i, "look": [*him, *base, 0], "kin": {j for j, p in enumerate(folk) if id(p) in kin_ids}}


def who(scene, x, y):
    """The person under a tap, or None. In front beats behind, and a tap just beside somebody counts as them."""
    s, best = scene["size"], None
    for i, p in enumerate(scene["folk"]):
        dx, dy = abs(x - p[0]) / (BODY_W * s / 2), abs(y - (p[1] - BODY_H * s / 2)) / (BODY_H * s / 2)
        if dx < 1.35 and dy < 1.15:
            best = min(best or (9,), (max(1, dx, dy), -p[1], i))
    return best and best[2]


class Crowd(Mode):
    id, icon, name, tag = "crowd", "🔎", "Find Fenwick", "Spot him in the crowd"
    order = 15
    how = "Fenwick is lost in a huge crowd, and his cousins dress just like him. Be the first to find him on your phone."
    group, best = "quick", (2, 8)
    steps = ["Study Fenwick's outfit", "Drag and pinch the crowd on your phone", "Tap him first, but not his cousins"]
    min_players = 2
    bots_ok = False
    phone_every = 15                # small updates, four a second; taps are answered at once
    SETTINGS = (
        setting("rounds", "Rounds", (3, 5, 7), 5),
        setting("time", "Time to search", (30, 45, 60, 90), 60, "s"),
        setting("crowd", "Crowd", ("cosy", "busy", "packed"), "busy"),
        setting("kin", "Lookalike cousins", ("few", "normal", "lots"), "normal"),
        setting("lock", "Wait after a wrong tap", (2, 3, 5), 3, "s"),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.round, self.rounds, self.idle = 0, self.opt["rounds"], 0
        self.places, self.art = [], {}
        self.away = {p.id: 0.0 for p in self.ps}
        self.next_round()

    def next_round(self):
        if self.round >= self.rounds or self.idle >= IDLE:
            if max(self.scores.values()) == 0:
                self.finish("Fenwick got away!", "Nobody found him. He's probably fine.")
            else:
                self.finish_by_score()
            return
        self.round += 1
        if not self.places:
            self.places = list(SCENES)
            self.rng.shuffle(self.places)
        place = self.places.pop()
        self.scene, self.answer = build(self.rng, place, (self.round - 1) / (self.rounds - 1), self.opt["crowd"], self.opt["kin"])
        self.scene_id = self.rng.randint(100000, 999999)
        self.art = {self.scene_id: self.scene}          # served once to each page by /art/<id>
        self.found, self.gain, self.taps, self.locks, self.notes = {}, {}, {}, {}, {}
        self.cousins = self.rng.sample(COUSINS, len(COUSINS))
        self.known = {}                                 # a cousin keeps his name all round
        self.spent, self.hurry = 0.0, False
        self.phase, self.timer = "look", LOOK
        self.event("look")

    def looking(self):
        return [p for p in self.ps if p.id not in self.found and self.away[p.id] < AWAY]

    def end(self):
        for pid, g in self.gain.items():
            self.scores[pid] += g
        self.idle = 0 if self.taps else self.idle + 1
        self.phase, self.timer = "reveal", REVEAL
        self.event("reveal", ok=bool(self.found))

    def step(self, dt):
        for p in self.ps:
            self.away[p.id] = 0.0 if p.connected else self.away[p.id] + dt
        self.timer -= dt
        if self.phase == "look":
            if self.timer <= 0:
                self.phase, self.timer = "hunt", self.opt["time"]
                self.event("go")
        elif self.phase == "reveal":
            if self.timer <= 0:
                self.next_round()
        else:
            self.spent += dt
            for pid in [i for i, left in self.locks.items() if left <= dt]:
                del self.locks[pid]
                self.dirty = True
            self.locks = {i: left - dt for i, left in self.locks.items()}
            left = self.looking()
            if self.timer <= 0 or (self.found and not left):
                self.end()
            elif self.found and len(left) == 1 and not self.hurry:
                self.hurry = True
                if self.timer > LAST:
                    self.timer = LAST
                    self.event("hurry", id=left[0].id)

    def on_msg(self, p, d):
        if d.get("t") != "tap" or self.phase != "hunt" or p.id in self.found or p.id in self.locks:
            return
        x, y, n = int(d["x"]), int(d["y"]), d["n"]
        if n != self.round or not (0 <= x <= W and 0 <= y <= H):
            return
        self.taps[p.id] = self.taps.get(p.id, 0) + 1
        self.dirty = True
        i = who(self.scene, x, y)
        if i is None:
            self.notes[p.id] = "Nobody there. Tap right on him."
        elif i == self.answer["i"]:
            first = not self.found
            self.found[p.id] = round(self.spent, 1)
            left = max(0, 1 - self.spent / self.opt["time"])
            self.gain[p.id] = 100 + round(400 * left / 10) * 10 + (100 if first else 0)
            self.notes[p.id] = ""
            self.event("found", id=p.id, first=first)       # never where
        else:
            self.locks[p.id] = float(self.opt["lock"])
            if i in self.answer["kin"]:
                name = self.known.setdefault(i, self.cousins[len(self.known) % len(self.cousins)])
                self.notes[p.id] = f"That's his cousin {name}!"
            else:
                self.notes[p.id] = "That's a total stranger!"
            self.buzz.append((p.id, "hit"))
            self.event("miss", id=p.id, x=x, y=y)

    def common(self):
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "round": self.round, "rounds": self.rounds,
               "scene": self.scene_id, "place": SCENES[self.scene["place"]][0], "look": self.answer["look"],
               "words": words(self.answer["look"])}
        if self.phase == "reveal":
            out["spot"] = self.scene["folk"][self.answer["i"]][:2]
        return out

    def screen(self):
        return {**self.common(), "found": self.found, "locked": list(self.locks),
                "gain": self.gain if self.phase == "reveal" else {}}

    def phone(self, p):
        return {**self.common(), "got": self.found.get(p.id), "rank": list(self.found).index(p.id) + 1 if p.id in self.found else 0,
                "gain": self.gain.get(p.id, 0), "score": self.scores[p.id], "taps": self.taps.get(p.id, 0),
                "lock": round(self.locks.get(p.id, 0), 1), "note": self.notes.get(p.id, ""),
                "left": len(self.looking())}
