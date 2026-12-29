"""Foul Play: a fresh whodunnit every time. Each phone holds clues nobody else has, and every clue is needed."""

from functools import lru_cache
from itertools import permutations

from .base import Mode, setting

STEP, TRUTH, SCORES = 2.7, 7.0, 9.0
LEFT_AFTER = 15.0        # a phone gone this long: its clues go up on the board for everyone
BOARD = 10               # most clues players can pin up

SUSPECTS = [
    "Baron Crumb", "Dame Olive", "Chef Gaston", "DJ Mildew", "Auntie Vera", "Captain Plank", "Professor Moth",
    "Sister Bongo", "Count Backwards", "Lady Fidget", "Big Trevor", "Madame Zaza", "Doctor Spoon", "Colonel Biscuit",
    "Miss Pickle", "Uncle Gravy", "Nana Voltage", "Sir Loin", "Tina Trombone", "The Great Kevin",
]
COLORS = ["#e4572e", "#3fa7d6", "#59b36a", "#f2b632", "#b06fd8"]
TRAITS = {"hat": ("wears a hat", "has no hat"), "glasses": ("wears glasses", "has no glasses"),
          "scarf": ("wears a scarf", "has no scarf")}

# place, victim, six rooms, six weapons (True = heavy)
PLACES = [
    ("the Museum of Cheese", "Gerald the head taster", "🧀",
     [("cheese vault", "🧀"), ("gift shop", "🛍️"), ("fondue lab", "🫕"), ("cloakroom", "🧥"), ("mouse exhibit", "🐭"), ("cracker hall", "🥖")],
     [("frozen brie", "🧊", 1), ("cheese wire", "🧵", 0), ("parmesan wheel", "🛞", 1), ("fondue fork", "🍴", 0), ("marble bust", "🗿", 1), ("poison olive", "🫒", 0)]),
    ("a moon hotel", "Commander Dave", "🌙",
     [("airlock", "🚪"), ("zero-G spa", "🛁"), ("observatory", "🔭"), ("moon bar", "🍸"), ("rover garage", "🚙"), ("oxygen room", "🫧")],
     [("moon rock", "🪨", 1), ("laser pen", "🔦", 0), ("oxygen tank", "🧯", 1), ("freeze-dried pea", "🫛", 0), ("space boot", "🥾", 1), ("tube of soup", "🥫", 0)]),
    ("a cruise ship for cats", "Admiral Whiskers' butler", "🚢",
     [("paddling pool", "🏊"), ("yarn lounge", "🛋️"), ("engine room", "⚙️"), ("tuna buffet", "🍽️"), ("nap cabin", "🛏️"), ("casino", "🎰")],
     [("anchor", "⚓", 1), ("feather wand", "🪶", 0), ("frozen tuna", "🐟", 1), ("ball of wool", "🧶", 0), ("scratching post", "🪵", 1), ("tiny bell", "🔔", 0)]),
    ("a wedding in a bouncy castle", "the wedding planner", "🏰",
     [("bouncy chapel", "💒"), ("kids' corner", "🛝"), ("cake tent", "🧁"), ("photo booth", "📸"), ("ball pit", "🔴"), ("disco tent", "🕺")],
     [("ice swan", "🦢", 1), ("cake knife", "🔪", 0), ("wedding cake", "🎂", 1), ("hairpin", "📌", 0), ("disco ball", "🪩", 1), ("bow tie", "🎀", 0)]),
    ("a haunted karaoke bar", "Big Sandra", "🎤",
     [("dressing room", "💄"), ("VIP booth", "🛋️"), ("cellar", "🕯️"), ("toilets", "🚽"), ("back alley", "🗑️"), ("DJ box", "🎧")],
     [("speaker", "🔊", 1), ("mic cable", "🔌", 0), ("jukebox", "📻", 1), ("cocktail stick", "🍢", 0), ("keg", "🛢️", 1), ("bad tequila", "🥃", 0)]),
    ("an alpaca yoga retreat", "Guru Keith", "🦙",
     [("yoga barn", "🧘"), ("juice bar", "🥤"), ("sauna", "♨️"), ("hay loft", "🌾"), ("gong room", "🔔"), ("shearing shed", "✂️")],
     [("bronze gong", "🥁", 1), ("yoga strap", "🎗️", 0), ("kettlebell", "🏋️", 1), ("incense stick", "🪔", 0), ("salt lamp", "🧂", 1), ("kale smoothie", "🥬", 0)]),
    ("the World Gnome Congress", "the gnome chairman", "🍄",
     [("mushroom hall", "🍄"), ("pond", "🪷"), ("rockery", "🪨"), ("tool shed", "🧰"), ("greenhouse", "🌱"), ("tiny pub", "🍺")],
     [("concrete gnome", "🗿", 1), ("fishing line", "🎣", 0), ("lawn mower", "🚜", 1), ("garden fork", "🔱", 0), ("birdbath", "⛲", 1), ("slug pellets", "🐌", 0)]),
    ("a silent disco on a train", "the ticket inspector", "🚂",
     [("dining car", "🍽️"), ("sleeper cabin", "🛏️"), ("luggage van", "🧳"), ("DJ carriage", "💿"), ("driver's cab", "🚂"), ("tiny toilet", "🚽")],
     [("suitcase", "🧳", 1), ("ticket punch", "🎟️", 0), ("coal shovel", "⛏️", 1), ("aux cable", "🔌", 0), ("brass lamp", "🏮", 1), ("cold coffee", "☕", 0)]),
    ("an underwater ballet school", "Madame Splash", "🩰",
     [("mirror room", "🪞"), ("tutu store", "🩰"), ("submarine dock", "⚓"), ("jelly tank", "🪼"), ("piano hall", "🎼"), ("kelp bar", "🌿")],
     [("grand piano lid", "🎹", 1), ("ribbon", "🎀", 0), ("diving helmet", "🤿", 1), ("sea urchin", "🦔", 0), ("giant clam", "🐚", 1), ("hatpin", "📍", 0)]),
    ("the Sausage Olympics", "the head judge", "🌭",
     [("medal room", "🥇"), ("mustard pool", "🏊"), ("locker room", "🧦"), ("grill arena", "🔥"), ("press box", "🎙️"), ("bun warehouse", "🍞")],
     [("gold trophy", "🏆", 1), ("skewer", "🍢", 0), ("shot put", "⚫", 1), ("skipping rope", "🪢", 0), ("frozen salami", "🥩", 1), ("hot mustard", "🌶️", 0)]),
    ("a castle sold as a holiday let", "the host, Five-Star Steve", "🏚️",
     [("dungeon", "⛓️"), ("hot tub", "🛁"), ("armoury", "⚔️"), ("breakfast nook", "🥐"), ("bell tower", "🔔"), ("wine cellar", "🍷")],
     [("suit of armour", "🛡️", 1), ("toasting fork", "🍴", 0), ("cannonball", "💣", 1), ("curtain cord", "🪢", 0), ("candelabra", "🕎", 1), ("old yoghurt", "🥛", 0)]),
    ("a dinosaur petting zoo", "Ranger Colin", "🦕",
     [("egg nursery", "🐣"), ("raptor pen", "🦖"), ("swamp", "🐊"), ("snack hut", "🍿"), ("bone lab", "🔬"), ("ticket office", "🎟️")],
     [("fossil femur", "🦴", 1), ("tranquilliser", "💉", 0), ("giant egg", "🥚", 1), ("raptor claw", "🪝", 0), ("feed bucket", "🪣", 1), ("poison fern", "🌿", 0)]),
]
MOTIVES = [
    "All because of one bad review.", "The victim had been using the good towels.", "It was about the parking space.",
    "The victim never once replied-all correctly.", "Somebody had to stop that ukulele.",
    "The will said: everything to the budgie.", "The victim spoiled the last episode.",
    "It began with a borrowed lawnmower, never returned.", "The victim said the soup was fine. Just fine.",
    "Eleven years of loud chewing.", "The victim clapped when the plane landed.", "It was meant to be a surprise party.",
    "The victim split the bill by item.", "A bitter feud over a sourdough starter.",
]
INTRO = [
    "Good evening, detectives. {v} is dead, at {p}. I would act surprised, but I have met the guests.",
    "Welcome to {p}. The buffet is open. {v} is not. Somebody here did it.",
    "Terrible news from {p}. {v} has been murdered. Worse, the party is still going.",
]
HINT = ["A word from the police. It was not {s}. They checked. For once."]
LEVELS = {"easy": 4, "normal": 4, "hard": 5}
KEYS = ("who", "how", "where")


# ---- logic ---------------------------------------------------------------------------
# A "world" says who was in which room, who held which weapon, and who the killer is.
# A set of worlds is one big integer with a bit per world, so checking a clue is a single AND.
@lru_cache
def worlds(n):
    perms = list(permutations(range(n)))
    m = len(perms)
    ones = lambda size: (1 << size) - 1
    def rep(pattern, width, times):
        out = 0
        for i in range(times):
            out |= pattern << (i * width)
        return out
    def by(s, x):
        return sum(1 << i for i, q in enumerate(perms) if q[s] == x)
    # bit index = killer * m * m + rooms * m + weapons
    held = [[rep(by(s, i), m, m * n) for i in range(n)] for s in range(n)]
    inn = [[rep(sum(ones(m) << (a * m) for a, q in enumerate(perms) if q[s] == r), m * m, n) for r in range(n)] for s in range(n)]
    killer = [ones(m * m) << (s * m * m) for s in range(n)]
    return {"all": ones(m * m * n), "has": held, "in": inn, "kill": killer,
            "triple": {(s, i, r): killer[s] & held[s][i] & inn[s][r]
                       for s in range(n) for i in range(n) for r in range(n)}}


def union(sets):
    out = 0
    for s in sets:
        out |= s
    return out


def meaning(clue, case):
    """The set of worlds in which this clue is true."""
    n, w = case["n"], worlds(case["n"])
    k, a, b = clue["k"], clue["a"], clue.get("b")
    S = range(n)
    trait = lambda t, yes: [s for s in S if (t in case["traits"][s]) == yes]
    if k == "in":
        return w["in"][a][b]
    if k == "notin":
        return w["all"] ^ w["in"][a][b]
    if k == "has":
        return w["has"][a][b]
    if k == "nothas":
        return w["all"] ^ w["has"][a][b]
    if k in ("there", "notthere"):                      # weapon a in room b
        yes = union(w["has"][s][a] & w["in"][s][b] for s in S)
        return yes if k == "there" else w["all"] ^ yes
    if k == "floor":                                    # suspect a stayed up / down
        return union(w["in"][a][r] for r in S if case["up"][r] == b)
    if k == "roomtrait":                                # whoever was in room a has trait b
        return union(w["in"][s][a] for s in trait(*b))
    if k == "itemtrait":
        return union(w["has"][s][a] for s in trait(*b))
    if k == "ktrait":
        return union(w["kill"][s] for s in trait(*a))
    if k == "kfloor":
        return union(w["kill"][s] & w["in"][s][r] for s in S for r in S if case["up"][r] == a)
    if k == "kheavy":
        return union(w["kill"][s] & w["has"][s][i] for s in S for i in S if case["heavy"][i] == a)
    if k == "knotroom":
        return w["all"] ^ union(w["kill"][s] & w["in"][s][a] for s in S)
    if k == "knotitem":
        return w["all"] ^ union(w["kill"][s] & w["has"][s][a] for s in S)
    raise ValueError(k)


def wording(clue, case):
    k, a, b = clue["k"], clue["a"], clue.get("b")
    s, r, i = case["suspects"], case["rooms"], case["items"]
    has = lambda t: TRAITS[t[0]][0 if t[1] else 1]
    return {
        "in": lambda: ("CCTV", f"{s[a]} was in the {r[b]}."),
        "notin": lambda: ("CCTV", f"{s[a]} never went in the {r[b]}."),
        "has": lambda: ("Fingerprints", f"{s[a]} had the {i[b]}."),
        "nothas": lambda: ("Fingerprints", f"{s[a]} never touched the {i[b]}."),
        "there": lambda: ("Cleaner", f"The {i[a]} was in the {r[b]}."),
        "notthere": lambda: ("Cleaner", f"The {i[a]} was never in the {r[b]}."),
        "floor": lambda: ("Lift log", f"{s[a]} stayed {'upstairs' if b else 'downstairs'}."),
        "roomtrait": lambda: ("Waiter", f"Whoever was in the {r[a]} {has(b)}."),
        "itemtrait": lambda: ("Waiter", f"Whoever had the {i[a]} {has(b)}."),
        "ktrait": lambda: ("Witness", f"The killer {has(a)}."),
        "kfloor": lambda: ("Scream", f"The murder was {'upstairs' if a else 'downstairs'}."),
        "kheavy": lambda: ("Autopsy", f"The murder weapon was {'heavy' if a else 'light'}."),
        "knotroom": lambda: ("Forensics", f"The murder was not in the {r[a]}."),
        "knotitem": lambda: ("Autopsy", f"The {i[a]} did not kill anyone."),
    }[k]()


def left(mask, n):
    """Every (who, how, where) still possible."""
    return [t for t, m in worlds(n)["triple"].items() if mask & m]


def true_clues(case):
    n, S = case["n"], range(case["n"])
    room, item, (ks, ki, kr) = case["room"], case["item"], case["answer"]
    out = []
    for s in S:
        out += [{"k": "in", "a": s, "b": room[s]}, {"k": "has", "a": s, "b": item[s]},
                {"k": "there", "a": item[s], "b": room[s]}, {"k": "floor", "a": s, "b": case["up"][room[s]]}]
        out += [{"k": "notin", "a": s, "b": r} for r in S if r != room[s]]
        out += [{"k": "nothas", "a": s, "b": i} for i in S if i != item[s]]
        out += [{"k": "notthere", "a": item[s], "b": r} for r in S if r != room[s]]
        for t in case["shown"]:
            out += [{"k": "roomtrait", "a": room[s], "b": [t, t in case["traits"][s]]},
                    {"k": "itemtrait", "a": item[s], "b": [t, t in case["traits"][s]]}]
    out += [{"k": "ktrait", "a": [t, t in case["traits"][ks]]} for t in case["shown"]]
    out += [{"k": "kfloor", "a": case["up"][kr]}, {"k": "kheavy", "a": case["heavy"][ki]}]
    out += [{"k": "knotroom", "a": r} for r in S if r != kr] + [{"k": "knotitem", "a": i} for i in S if i != ki]
    return out


# How likely each kind of clue is to be used, by level.
WEIGHT = {
    "easy": {"in": 6, "has": 6, "there": 6, "floor": 3, "ktrait": 9, "kfloor": 5, "kheavy": 5, "roomtrait": 1, "itemtrait": 1,
             "notin": .6, "nothas": .6, "notthere": .3, "knotroom": 1, "knotitem": 1},
    "normal": {"in": 2, "has": 2, "there": 3, "floor": 3, "ktrait": 9, "kfloor": 6, "kheavy": 6, "roomtrait": 3, "itemtrait": 3,
               "notin": 1, "nothas": 1, "notthere": .7, "knotroom": 1, "knotitem": 1},
    "hard": {"in": 1.5, "has": 1.5, "there": 2.5, "floor": 3, "ktrait": 9, "kfloor": 6, "kheavy": 6, "roomtrait": 4, "itemtrait": 4,
             "notin": .8, "nothas": .8, "notthere": .6, "knotroom": 1, "knotitem": 1},
}


def solve(masks, n):
    m = worlds(n)["all"]
    for x in masks:
        m &= x
    return left(m, n)


def scene(rng, level, used=()):
    """Who, what, where and the truth, before any clues."""
    n = LEVELS[level]
    place, victim, icon, rooms, items = rng.choice([p for p in PLACES if p[0] not in used] or PLACES)
    rooms = rng.sample(rooms, n)
    heavy = [i for i in items if i[2]]
    light = [i for i in items if not i[2]]
    h = n // 2 + (n % 2 and rng.random() < .5)
    items = rng.sample(heavy, h) + rng.sample(light, n - h)
    rng.shuffle(items)
    shown = rng.sample(list(TRAITS), 2)
    traits = [[] for _ in range(n)]
    for t in TRAITS:
        # A trait that clues mention always splits the suspects.
        for s in rng.sample(range(n), rng.choice([n // 2, (n + 1) // 2]) if t in shown else rng.randint(0, 1)):
            traits[s].append(t)
    ks = rng.randrange(n)
    room, item = rng.sample(range(n), n), rng.sample(range(n), n)
    return {"n": n, "level": level, "place": place, "victim": victim, "icon": icon, "motive": rng.choice(MOTIVES),
            "suspects": rng.sample(SUSPECTS, n), "traits": traits, "shown": shown,
            "rooms": [r[0] for r in rooms], "roomicons": [r[1] for r in rooms], "up": [r < n // 2 for r in range(n)],
            "items": [i[0] for i in items], "itemicons": [i[1] for i in items], "heavy": [bool(i[2]) for i in items],
            "room": room, "item": item, "answer": (ks, item[ks], room[ks])}


def make_case(rng, hands, level="normal", used=()):
    """A case for this many players. Proven here, and again by brute force in the tests:
    all the clues together leave exactly one answer; take away any one clue and they don't;
    and nobody can name the killer from their own clues alone."""
    want = {2: 8, 3: 9, 4: 8, 5: 10, 6: 9, 7: 9}.get(hands, 9)
    best = None
    for attempt in range(400):
        case = scene(rng, level, used)
        n, weight = case["n"], WEIGHT[level]
        pool = sorted(true_clues(case), key=lambda c: rng.random() ** (1 / weight[c["k"]]), reverse=True)
        mask, chosen = worlds(n)["all"], []
        for c in pool:
            m = meaning(c, case)
            if mask & m != mask:
                mask &= m
                chosen.append((c, m))
                if len(left(mask, n)) == 1:
                    break
        # Drop every clue the others already cover, so each one left is needed.
        for c in rng.sample(chosen, len(chosen)):
            rest = [x for x in chosen if x is not c]
            if len(solve([m for _, m in rest], n)) == 1:
                chosen = rest
        if len(chosen) < hands or len(chosen) > max(3 * hands, 8):
            continue
        for _ in range(12):
            rng.shuffle(chosen)
            deal = [[m for j, (_, m) in enumerate(chosen) if j % hands == h] for h in range(hands)]
            if all(len({t[0] for t in solve(d, n)}) > 1 for d in deal):
                break
        else:
            continue
        off = abs(len(chosen) - want)
        if best is None or off < best[0]:
            best = (off, case, list(chosen))
        if off == 0 or (attempt > 25 and off <= 1) or attempt > 60:
            break
    _, case, chosen = best
    case["clues"] = []
    for j, (c, m) in enumerate(chosen):
        source, text = wording(c, case)
        case["clues"].append({**c, "hand": j % hands, "from": source, "text": text})
    case["proof"] = proof(case)
    return case


def proof(case):
    """The clues in an order that tells the story, with what is still possible after each."""
    n, todo = case["n"], list(range(len(case["clues"])))
    masks = [meaning(c, case) for c in case["clues"]]
    now, out = worlds(n)["all"], []
    while todo:
        # Fewest answers left first; on a tie, whatever rules out the most.
        j = min(todo, key=lambda j: (len(left(now & masks[j], n)), (now & masks[j]).bit_count()))
        todo.remove(j)
        now &= masks[j]
        ways = left(now, n)
        out.append({"clue": j, "left": len(ways), **{k: sorted({w[x] for w in ways}) for x, k in enumerate(KEYS)}})
    return out


class FoulPlay(Mode):
    id, icon, name, tag = "foulplay", "🔪", "Foul Play", "Solve a murder together"
    order = 12
    how = "Everyone's phone holds clues nobody else has. Say them out loud and work out who did it, with what, and where."
    group, best = "mind", (4, 6)
    steps = ["Read your secret clues out loud", "Cross off what can't be true", "Lock in who, how and where"]
    min_players = 3
    bots_ok = False
    SETTINGS = (
        setting("cases", "Murders to solve", (1, 2, 3, 4), 2),
        setting("time", "Time per murder", (120, 180, 240, 300, 420), 240, "s"),
        setting("level", "Difficulty", ("easy", "normal", "hard"), "normal"),
        setting("pins", "Clues each player can pin up", (0, 1, 2), 1),
        setting("hint", "Police hint near the end", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.lines, self.line = {}, None
        self.no, self.used, self.used_intro = 0, [], []
        self.next_case()

    def here(self):
        return [p for p in self.ps if p.connected and p.id in self.room.players]

    # ---- flow ------------------------------------------------------------------------
    def speak(self, text):
        n = len(self.lines) + 1
        self.lines[n], self.line = text, n
        self.event("line", id=n, text=text)
        return len(text) / 12 + 1.5

    def go(self, phase, seconds):
        self.phase, self.timer = phase, seconds
        self.closing = None
        self.event("phase", phase=phase)

    def next_case(self):
        self.no += 1
        dealt = self.here()
        dealt = list(dealt if len(dealt) >= 2 else self.ps)
        self.rng.shuffle(dealt)
        self.case = make_case(self.rng, max(2, len(dealt)), self.opt["level"], self.used)
        self.used.append(self.case["place"])
        for c in self.case["clues"]:
            c["owner"] = dealt[c["hand"] % len(dealt)]
        self.board = []                 # clue numbers everybody can see
        self.found = set()              # those put up because their owner left
        self.guess = {p.id: {} for p in self.ps}
        self.locked, self.ready, self.gain = [], set(), {}
        self.cleared, self.step_no = None, 0
        intro = self.rng.choice([i for i in INTRO if i not in self.used_intro] or INTRO)
        self.used_intro.append(intro)
        v, p = self.case["victim"], self.case["place"]
        text = intro.format(v=v[0].upper() + v[1:], p=p)
        self.go("intro", 0)
        self.timer = max(14.0, self.speak(text) + 2)

    def step(self, dt):
        self.timer -= dt
        here = self.here()
        if self.phase == "intro":
            if here and all(p.id in self.ready for p in here):
                self.timer = min(self.timer, .6)
        elif self.phase == "hunt":
            self.rescue()
            if here and all(p.id in self.locked for p in here):
                self.closing = (2.5 if self.closing is None else self.closing) - dt
                if self.closing <= 0:
                    self.timer = 0
            else:
                self.closing = None                # someone unlocked: the clock carries on where it was
            if self.closing is None and self.opt["hint"] and self.cleared is None and self.timer < self.opt["time"] * .35:
                self.cleared = self.rng.choice([s for s in range(self.case["n"]) if s != self.case["answer"][0]])
                self.speak(self.rng.choice(HINT).format(s=self.case["suspects"][self.cleared]))
        if self.timer > 0:
            return
        if self.phase == "intro":
            self.go("hunt", float(self.opt["time"]))
        elif self.phase == "hunt":
            self.mark()
            self.step_no = 1
            self.go("proof", STEP + 1)
        elif self.phase == "proof":
            if self.step_no < len(self.case["proof"]):
                self.step_no += 1
                self.timer = STEP
                self.event("clue", no=self.step_no)
            else:
                s, i, r = self.case["answer"]
                self.go("truth", 0)
                self.timer = max(TRUTH, 2.5 + self.speak(
                    f"It was {self.case['suspects'][s]}. In the {self.case['rooms'][r]}. With the {self.case['items'][i]}. {self.case['motive']}"))
        elif self.phase == "truth":
            self.go("scores", SCORES)
        elif self.no < self.opt["cases"] and here:
            self.next_case()
        else:
            self.wrap()

    def rescue(self):
        """If someone has gone, their clues go on the board: the case needs them."""
        for j, c in enumerate(self.case["clues"]):
            p = c["owner"]
            gone = p.id not in self.room.players or (not p.connected and p.gone > LEFT_AFTER)
            if gone and j not in self.board:
                self.board.append(j)
                self.found.add(j)
                self.event("pin", clue=j)

    def right(self, pid):
        return [self.guess[pid].get(k) == a for k, a in zip(KEYS, self.case["answer"])]

    def mark(self):
        solved = {p.id for p in self.ps if all(self.right(p.id))}
        first = next((pid for pid in self.locked if pid in solved), None)
        playing = [p for p in self.ps if p.connected or self.guess[p.id]]
        self.perfect = bool(playing) and all(p.id in solved for p in playing)
        for p in self.ps:
            got = 100 * sum(self.right(p.id))
            if p.id == first:
                got += 50
            if self.perfect and p.id in solved:
                got += 100
            self.gain[p.id] = got
            self.scores[p.id] += got
        self.first = first

    def wrap(self):
        best = max(self.scores.values())
        top = [p.name for p in self.ps if self.scores[p.id] == best]
        if best == 0:
            self.finish("The killer got away!", "Nobody scored. Lock your doors tonight.")
        elif len(top) > 3:
            self.finish("Brilliant detectives!", f"{len(top)} of you tie at the top.")
        else:
            self.finish_by_score()

    # ---- phones ----------------------------------------------------------------------
    def on_msg(self, p, d):
        kind = d["t"]
        if kind == "ready" and self.phase == "intro":
            self.ready.add(p.id)
            self.dirty = True
        elif self.phase != "hunt":
            return
        elif kind == "mark":
            k, v = d["k"], int(d["v"])
            if k in KEYS and 0 <= v < self.case["n"] and p.id not in self.locked:
                self.guess[p.id][k] = v
                self.dirty = True
        elif kind == "lock":
            if p.id not in self.locked and len(self.guess[p.id]) == 3:
                self.locked.append(p.id)
                self.event("lock", id=p.id)
        elif kind == "unlock" and p.id in self.locked:
            self.locked.remove(p.id)
            self.dirty = True
        elif kind == "pin":
            j = int(d["v"])
            if (0 <= j < len(self.case["clues"]) and self.case["clues"][j]["owner"] is p and j not in self.board
                    and self.pins_left(p) > 0):
                self.board.append(j)
                self.event("pin", clue=j)

    def pins_left(self, p):
        mine = sum(self.case["clues"][j]["owner"] is p for j in self.board if j not in self.found)
        room = BOARD - sum(j not in self.found for j in self.board)
        return max(0, min(self.opt["pins"] - mine, room))

    def public(self):
        """What the whole room may know."""
        c = self.case
        return {"phase": self.phase, "no": self.no, "cases": self.opt["cases"], "place": c["place"], "victim": c["victim"],
                "icon": c["icon"], "suspects": [{"n": s, "c": COLORS[i], "has": c["traits"][i]} for i, s in enumerate(c["suspects"])],
                "rooms": [{"n": r, "i": c["roomicons"][i], "up": c["up"][i]} for i, r in enumerate(c["rooms"])],
                "items": [{"n": r, "i": c["itemicons"][i], "heavy": c["heavy"][i]} for i, r in enumerate(c["items"])],
                "clock": max(0, int(self.timer) + 1) if self.phase == "hunt" and self.timer > 0 else None,
                "cleared": self.cleared, "locked": list(self.locked)}

    def note(self, j):
        c = self.case["clues"][j]
        return {"i": j, "text": c["text"], "from": c["from"], "by": c["owner"].id, "found": j in self.found}

    def screen(self):
        out = {**self.public(), "board": [self.note(j) for j in self.board], "ready": len(self.ready), "of": len(self.here()),
               "line": self.line and {"id": self.line, "text": self.lines[self.line]}, "total": len(self.case["clues"])}
        if self.phase in ("proof", "truth", "scores"):
            steps = self.case["proof"][:self.step_no]
            out["proof"] = {"no": self.step_no, "of": len(self.case["proof"]), **steps[-1], "clue": self.note(steps[-1]["clue"]),
                            "ways": self.case["n"] ** 3}
        if self.phase in ("truth", "scores"):
            out["answer"] = list(self.case["answer"])
            out["motive"] = self.case["motive"]
        if self.phase == "scores":
            out["marks"] = {p.id: self.right(p.id) for p in self.ps}
            out["gain"], out["first"], out["perfect"] = self.gain, self.first, self.perfect
        return out

    def phone(self, p):
        out = {**self.public(), "ready": p.id in self.ready, "score": self.scores[p.id]}
        if self.phase == "hunt":
            out["clues"] = [{**self.note(j), "up": j in self.board} for j, c in enumerate(self.case["clues"]) if c["owner"] is p]
            out["guess"], out["pins"], out["lock"] = self.guess[p.id], self.pins_left(p), p.id in self.locked
        if self.phase in ("truth", "scores"):
            out["answer"] = list(self.case["answer"])
            out["right"], out["gain"] = self.right(p.id), self.gain.get(p.id, 0)
        return out
