"""Hot Fuse: type a word containing the letters before the bomb goes off."""

from collections import Counter
from pathlib import Path

from wordfreq import top_n_list

from .base import Mode, setting

# Seconds until the bang, hidden from players
FUSE = {"short": (8.0, 14.0), "normal": (13.0, 22.0), "long": (22.0, 36.0)}

COMMON = [w for w in top_n_list("en", 60000) if len(w) >= 3 and w.isascii() and w.isalpha()]
WORDS = set(COMMON)
try:                     # plus the Mac's old dictionary, for the show-offs
    WORDS |= {w for w in Path("/usr/share/dict/words").read_text().split()
              if len(w) >= 3 and w.isascii() and w.isalpha() and w.islower()}
except OSError:
    pass

_counts = Counter()      # how many everyday words contain each run of letters
for _w in COMMON[:25000]:
    _counts.update({_w[i:i + n] for n in (2, 3) for i in range(len(_w) - n + 1)})
EASY = sorted(s for s, c in _counts.items() if c >= 700)
HARD = sorted(s for s, c in _counts.items() if 120 <= c < 700 and len(s) == 3)
RUDE = ("fuck", "shit", "cunt", "nigg", "fag", "rape", "porn", "slut", "whore", "nazi", "cock", "dick", "tits")
BOT_WORDS = [w for w in COMMON[300:9000] if 4 <= len(w) <= 9 and not any(r in w for r in RUDE)]


def is_word(w):
    """Rarer words may be listed without their plurals or verb endings, so allow those too."""
    if w in WORDS:
        return True
    def stems():
        if w.endswith("s"):
            yield w[:-1]
        if w.endswith("es"):
            yield w[:-2]
        if w.endswith(("ies", "ied")):
            yield w[:-3] + "y"
        for end in ("ed", "ing", "er", "est"):
            if w.endswith(end):
                s = w[:-len(end)]
                yield s
                yield s + "e"
                if len(s) > 3 and s[-1] == s[-2]:
                    yield s[:-1]
    return any(len(s) >= 3 and s in WORDS for s in stems())


class Fuse(Mode):
    id, icon, name, tag = "fuse", "💣", "Hot Fuse", "Think fast, type faster"
    order = 30
    how = "The bomb is on your phone. Type a word containing its letters to pass it on before it blows."
    min_players = 2
    SETTINGS = (
        setting("lives", "Lives", (1, 2, 3, 5), 2),
        setting("fuse", "Fuse", ("short", "normal", "long"), "normal"),
        setting("least", "Shortest turn", (3, 5, 7), 5, "s"),            # you always get at least this long
        setting("letters", "Letters", ("easy", "normal", "hard"), "normal"),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.rng.shuffle(self.ps)
        self.lives = {p.id: self.opt["lives"] for p in self.ps}
        self.used, self.turns = set(), 0
        self.cur = self.ps[0]
        self.typed = self.note = ""
        self.last = None
        self.phase, self.timer = "intro", 4.0
        self.syl, self.fuse = "", 0.0

    def alive(self):
        return [p for p in self.ps if self.lives[p.id] > 0]

    def next_player(self):
        i = self.ps.index(self.cur)
        for k in range(1, len(self.ps) + 1):
            p = self.ps[(i + k) % len(self.ps)]
            if self.lives[p.id] > 0 and p.connected:
                return p
        return self.cur

    def begin(self, fresh):
        self.turns += 1
        # Normally the letters get harder as the game goes on.
        odds = {"easy": 0, "normal": min(0.6, self.turns / 40), "hard": 1}[self.opt["letters"]]
        hard = self.rng.random() < odds
        self.syl = self.rng.choice(HARD if hard else EASY)
        self.fuse = self.rng.uniform(*FUSE[self.opt["fuse"]]) if fresh else max(self.fuse, self.opt["least"])
        self.typed = self.note = ""
        self.phase, self.dirty = "turn", True
        self.bot_word = None
        if self.cur.bot:
            start = self.rng.randrange(len(BOT_WORDS) or 1)
            pool = BOT_WORDS[start:] + BOT_WORDS[:start]
            word = next((w for w in pool if self.syl in w and w not in self.used), None)
            self.bot_word = word if self.rng.random() > 0.14 else None
            self.bot_len = self.bot_t = self.rng.uniform(2.0, 4.8)

    def step(self, dt):
        if self.phase in ("intro", "boom"):
            self.timer -= dt
            if self.timer <= 0:
                left = self.alive()
                if len(left) <= 1:
                    for p in left:
                        self.scores[p.id] += 5
                    self.finish(f"{left[0].name} survives!" if left else "Boom!",
                                "Points: 1 per word, 5 for surviving")
                    return
                if self.phase == "boom" or not self.cur.connected:
                    self.cur = self.next_player()
                self.begin(fresh=True)
            return
        if not self.cur.connected:             # no penalty for a dropped phone
            nxt = self.next_player()
            if nxt is not self.cur:
                self.cur = nxt
                self.begin(fresh=False)
        self.fuse -= dt
        if self.cur.bot and self.bot_word:
            self.bot_t -= dt
            n = round(len(self.bot_word) * (1 - max(0, self.bot_t) / self.bot_len))
            if self.bot_word[:n] != self.typed:
                self.typed, self.dirty = self.bot_word[:n], True
            if self.bot_t <= 0:
                self.submit(self.bot_word)
                return
        if self.fuse <= 0:
            self.lives[self.cur.id] -= 1
            self.phase, self.timer = "boom", 2.6
            self.buzz.append((self.cur.id, "out"))
            self.event("boom", id=self.cur.id)

    def submit(self, word):
        w = word.strip().lower()
        if self.syl not in w:
            self.note = f"Needs “{self.syl.upper()}”"
        elif w in self.used:
            self.note = "Already used"
        elif len(w) < 3 or not w.isalpha() or not is_word(w):
            self.note = "Not in my dictionary"
        else:
            self.used.add(w)
            self.scores[self.cur.id] += 1
            self.last = {"id": self.cur.id, "w": w}
            self.event("pass", id=self.cur.id)
            self.cur = self.next_player()
            self.begin(fresh=False)
            return
        self.typed = ""
        self.event("nope", id=self.cur.id)

    def on_msg(self, p, d):
        if self.phase != "turn" or p is not self.cur:
            return
        if d["t"] == "type":
            self.typed, self.note, self.dirty = str(d["w"])[:24].lower(), "", True
        elif d["t"] == "word":
            self.submit(str(d["w"])[:30])

    def screen(self):
        # `heat` drives the shaking without giving the exact time away.
        return {"phase": self.phase, "cur": self.cur.id, "syl": self.syl, "typed": self.typed,
                "note": self.note, "last": self.last, "lives": self.lives,
                "max": self.opt["lives"], "heat": round(max(0, 1 - self.fuse / 12), 1)}

    def phone(self, p):
        return {"phase": self.phase, "mine": p is self.cur, "cur": self.cur.name, "syl": self.syl,
                "note": self.note if p is self.cur else "", "lives": self.lives[p.id],
                "turn": self.turns}
