"""Scribble: one person draws, everyone else races to guess the word."""

from .base import Mode, setting

REVEAL = 6.5
MAX_POINTS = 40000
EASY = """apple banana pizza house tree car sun moon star fish cat dog snake spider flower boat plane train key
clock hat shoe sock cup spoon fork bed chair door window ladder book pencil balloon kite rainbow cloud snowman
umbrella candle guitar drum bell ball robot ghost crown heart egg carrot mushroom cactus duck penguin elephant
giraffe rabbit pig cow bee butterfly turtle whale shark octopus glasses tooth nose ear hand foot fire bridge
tent cake donut burger lollipop cheese ice cream camera television lamp rocket bus bicycle anchor""".split()
EASY = [w for w in EASY if w not in ("ice", "cream")] + ["ice cream"]
MEDIUM = """volcano|lighthouse|windmill|skateboard|helicopter|submarine|dinosaur|dragon|mermaid|pirate|wizard|vampire
zombie|astronaut|scarecrow|treasure map|haunted house|roller coaster|traffic light|washing machine|hot air balloon
birthday party|campfire|waterfall|sandcastle|parachute|trampoline|telescope|microscope|toilet paper|toothbrush
vacuum cleaner|shopping trolley|fire engine|police car|swimming pool|bow tie|high heels|sunglasses|headphones
selfie|popcorn|spaghetti|sushi|taco|pineapple|chef|barber|dentist|juggler|ballerina|magician|snorkel|igloo
pyramid|sphinx|eiffel tower|kangaroo|flamingo|hedgehog|chameleon|jellyfish|peacock|beehive|spider web|bird cage
tug of war|chess|bowling|golf|surfing|fishing|yoga|karate|sleepwalking|sneezing|snoring|earthquake|tornado""".replace("\n", "|").split("|")
HARD = """jet lag|hangover|plot twist|writer's block|bad hair day|awkward silence|wifi password|low battery|traffic jam
midlife crisis|stage fright|brain freeze|cold feet|couch potato|black hole|time travel|gravity|evolution|karma
blind date|first kiss|hide and seek|musical chairs|love triangle|double chin|personal trainer|speed dating
climate change|global warming|identity theft|insomnia|homesick|jealousy|nostalgia|revenge|gossip|deadline
procrastination|electricity|sunburn|hiccups|goosebumps|deja vu|daydream|hypnosis|allergy|gluten free|leap year
lost luggage|terms and conditions|elevator music|photobomb|autocorrect|spoiler alert|inside job|loan shark
elephant in the room|piece of cake|raining cats and dogs|third wheel|wild goose chase|bucket list|night owl""".replace("\n", "|").split("|")

LEVELS = {"Easy": EASY, "Medium": MEDIUM, "Hard": HARD}
MIX = {"easy": ("Easy",) * 3, "mixed": ("Easy", "Medium", "Hard"), "hard": ("Hard",) * 3}


def norm(s):
    return "".join(c for c in s.lower() if c.isalnum())


def close(a, b):
    """One slip apart: a letter added, missing, changed, or two swapped."""
    if a == b or abs(len(a) - len(b)) > 1 or len(b) < 4:
        return False
    i = 0
    while i < min(len(a), len(b)) and a[i] == b[i]:
        i += 1
    return (a[i + 1:] == b[i + 1:] or a[i:] == b[i + 1:] or a[i + 1:] == b[i:]
            or (a[i:i + 2] == b[i:i + 2][::-1] and a[i + 2:] == b[i + 2:]))


class Scribble(Mode):
    id, icon, name, tag = "scribble", "✏️", "Scribble", "Draw it, guess it fast"
    order = 20
    how = "One person draws on their phone, live on the big screen. Everyone else races to type the word."
    min_players = 2
    bots_ok = False
    SETTINGS = (
        setting("draw", "Drawing time", (45, 75, 120, 180), 75, "s"),
        setting("choose", "Time to pick a word", (8, 14, 25), 14, "s"),
        setting("turns", "Turns each", ("auto", 1, 2, 3), "auto"),       # auto: 2 for up to five players, else 1
        setting("words", "Words", ("easy", "mixed", "hard"), "mixed"),
        setting("hints", "Letter hints", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        order = self.ps[:]
        self.rng.shuffle(order)
        self.rounds = self.opt["turns"] if self.opt["turns"] != "auto" else 2 if len(order) <= 5 else 1
        self.queue = order * self.rounds
        self.turns, self.turn = len(self.queue), 0
        self.used = set()
        self.art = {}
        self.next_turn()

    def next_turn(self):
        while self.queue and not self.queue[0].connected:
            self.queue.pop(0)                       # their phone is away: skip them this time
            self.turn += 1
        if not self.queue:
            self.finish_by_score()
            return
        self.cur = self.queue.pop(0)
        self.turn += 1
        self.word, self.shown = "", set()
        self.got, self.gain, self.notes, self.feed = [], {}, {}, []
        self.art = {self.cur.id: []}
        self.points, self.gone = 0, 0.0
        self.levels, self.options = MIX[self.opt["words"]], []
        for level in self.levels:
            words = [w for w in LEVELS[level] if w not in self.options]
            self.options.append(self.rng.choice([w for w in words if w not in self.used] or words))
        self.phase, self.timer = "choose", self.opt["choose"]
        self.event("turn")

    def begin(self, i):
        self.word = self.options[i]
        self.used.add(self.word)
        self.phase, self.timer = "draw", self.opt["draw"]
        self.event("go")

    def end(self):
        if self.word:
            guessers = max(1, len(self.ps) - 1)
            self.gain[self.cur.id] = round(400 * len(self.got) / guessers / 10) * 10
        for pid, g in self.gain.items():
            self.scores[pid] += g
        self.phase, self.timer = "reveal", REVEAL
        self.event("reveal", ok=bool(self.got))

    def waiting(self):
        return [p for p in self.ps if p.connected and p is not self.cur and p.id not in self.got]

    def step(self, dt):
        self.timer -= dt
        if self.phase == "reveal":
            if self.timer <= 0:
                self.next_turn()
            return
        self.gone = 0.0 if self.cur.connected else self.gone + dt
        if self.gone > 8:
            self.end()
        elif self.phase == "choose":
            if self.timer <= 0:
                self.begin(0)
        elif self.timer <= 0 or (self.got and not self.waiting()):
            self.end()
        elif self.opt["hints"]:
            letters = [i for i, c in enumerate(self.word) if c.isalnum()]
            due = sum(self.timer < self.opt["draw"] * f for f in (0.6, 0.4, 0.22))
            if len(self.shown) < min(due, len(letters) // 3):
                self.shown.add(self.rng.choice([i for i in letters if i not in self.shown]))
                self.dirty = True

    def on_msg(self, p, d):
        kind = d["t"]
        if p is self.cur:
            if self.phase == "choose" and kind == "choose":
                i = int(d["i"])
                if 0 <= i < 3:
                    self.begin(i)
            elif self.phase == "draw":
                self.ink(kind, d)
        elif self.phase == "draw" and kind == "guess" and p.id not in self.got:
            self.guess(p, " ".join(str(d["w"]).split())[:32])

    def ink(self, kind, d):
        art = self.art[self.cur.id]
        # Straight to the event list: a line being drawn shouldn't re-send everything to the phones.
        if kind == "ink":
            pts = [min(1000, max(0, int(v))) for v in d["p"][:400]]
            color, new = str(d["c"]), bool(d.get("new"))
            if len(pts) < 2 or len(pts) % 2 or self.points + len(pts) > MAX_POINTS:
                return
            if not (len(color) == 7 and color[0] == "#" and color[1:].isalnum()):
                return
            if new or not art:
                new = True
                art.append({"c": color, "w": min(80, max(2, int(d["w"]))), "p": []})
            art[-1]["p"] += pts
            self.points += len(pts)
            self.room.events.append({"k": "ink", "new": new, "c": art[-1]["c"], "w": art[-1]["w"], "p": pts})
        elif kind == "undo" and art:
            art.pop()
            self.room.events.append({"k": "undo"})
        elif kind == "clear":
            art.clear()
            self.room.events.append({"k": "clear"})

    def guess(self, p, text):
        g, w = norm(text), norm(self.word)
        if not g:
            return
        if g == w:
            self.gain[p.id] = 100 + round(400 * max(0, self.timer) / self.opt["draw"] / 10) * 10 + (50 if not self.got else 0)
            self.got.append(p.id)
            self.notes[p.id] = ""
            self.feed.append({"id": p.id, "ok": True, "w": ""})
            self.event("got", id=p.id)
        else:
            near = close(g, w)
            self.notes[p.id] = f"“{text}” is so close!" if near else f"Not “{text}”"
            # Don't put a near miss on the big screen: it would give the word away.
            self.feed.append({"id": p.id, "ok": False, "w": "…so close!" if near or w in g else text})
            self.event("nope")
        self.feed = self.feed[-8:]

    def mask(self):
        return "".join(c if not c.isalnum() or i in self.shown else "_" for i, c in enumerate(self.word))

    def screen(self):
        return {"phase": self.phase, "timer": max(0, round(self.timer)), "cur": self.cur.id, "turn": self.turn,
                "turns": self.turns, "mask": self.mask(), "got": self.got, "feed": self.feed,
                "word": self.word if self.phase == "reveal" else None,
                "gain": self.gain if self.phase == "reveal" else {}}

    def phone(self, p):
        mine = p is self.cur
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "mine": mine, "who": self.cur.name,
               "turn": self.turn, "mask": self.mask(), "got": p.id in self.got, "note": self.notes.get(p.id, ""),
               "score": self.scores[p.id], "gain": self.gain.get(p.id, 0)}
        if mine and self.phase == "choose":
            out["options"], out["levels"] = self.options, self.levels
        if mine or self.phase == "reveal":
            out["word"] = self.word
        if mine:
            out["found"] = len(self.got)
        return out
