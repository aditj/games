"""Contact: give clues for words that share the secret word's first letters, and meet minds before the wordmaster does."""

import unicodedata

from wordfreq import zipf_frequency

from .base import Mode, setting
from .fuse import is_word

PICK, REVEAL, END = 20.0, 5.0, 8.0
GRACE = 1.5              # after the countdown says 0: words still on their way from a slow phone count
STUCK = 40.0             # nobody has called Contact for this long: a free letter
AWAY, FEW = 15.0, 20.0   # how long we wait for the wordmaster, and for a second guesser
MATCH, BLOCK, FOUND, HELD = 2, 2, 5, 3      # points
MIN_SECRET, MAX_SECRET, MAX_WORD, MAX_CLUE = 4, 12, 20, 60

EASY = """banana blanket bridge butter camera candle carrot castle cherry chicken circus cookie dinner doctor
dolphin dragon finger flower forest garden guitar hammer holiday island jacket kitchen ladder lemon market mirror
monkey monster orange palace parrot pencil penguin pepper picnic planet potato princess rabbit rocket
sandwich school shadow spider summer sweater teacher ticket tiger tomato tractor turtle winter""".split()
MEDIUM = """accident adventure airport ambulance astronaut backpack balloon bathroom battery blossom breakfast business
calendar champion chocolate cinema compass concert costume crocodile curtain deadline detective diamond dinosaur
elephant elevator engine festival fountain furniture hospital hurricane instrument internet language library lobster
magazine magician medicine microphone mountain mushroom neighbour notebook orchestra painting parachute passport
password pineapple playground president promise restaurant sausage scientist shampoo skeleton souvenir submarine
telescope thunder tornado trampoline treasure vacation vegetable volcano wedding""".split()
HARD = """alibi ambition appetite applause blackmail bargain boredom celebrity ceremony champagne chemistry coincidence
compliment confession conspiracy consequence courage curiosity democracy destiny disaster disguise embassy emergency
evidence evolution experiment fashion forecast fortune gossip gravity harmony horizon hypnosis imagination inspiration
investment jealousy justice laughter legend manager midnight miracle mischief mystery nightmare nostalgia obsession
opinion paradise paradox perfume permission personality philosophy prediction prejudice promotion prophecy publicity
rebellion reputation revenge rumour sarcasm scandal shortcut signature silence strategy superstition suspicion
sympathy temptation tradition traffic translation tribute ultimatum vengeance victory villain warranty wisdom""".split()
LEVELS = {"easy": EASY, "mixed": EASY + MEDIUM + HARD, "hard": HARD}


def norm(text):
    """Small plain letters only: "Café-Crème " is cafecreme."""
    flat = unicodedata.normalize("NFKD", text).lower()
    return "".join(c for c in flat if "a" <= c <= "z")


def tidy(text, most):
    if not isinstance(text, str):
        raise TypeError("not text")
    return " ".join("".join(c if c.isprintable() else " " for c in text[:most * 4]).split())[:most].strip()


def forms(w):
    """A word, its singular, and one spelling for British and American."""
    out = {w}
    if len(w) > 3 and w[-1] == "s" and w[-2] not in "su":
        out.add(w[:-1])
        if w.endswith("ies"):
            out.add(w[:-3] + "y")
        elif w.endswith(("ses", "xes", "zes", "ches", "shes", "oes")):
            out.add(w[:-2])
    for v in list(out):
        if len(v) > 4:
            v = v.replace("our", "or").replace("isation", "ization")
            for a, b in (("ise", "ize"), ("yse", "yze"), ("tre", "ter"), ("ogue", "og")):
                if v.endswith(a):
                    v = v[:-len(a)] + b
            out.add(v)
    return out


def slips(a, b):
    """How many letters were added, dropped, changed or swapped to get from a to b."""
    two, one = None, list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        row = [i]
        for j, y in enumerate(b, 1):
            row.append(min(one[j] + 1, row[-1] + 1, one[j - 1] + (x != y)))
            if i > 1 and j > 1 and x == b[j - 2] and a[i - 2] == y:
                row[j] = min(row[j], two[j - 2] + 1)
        two, one = one, row
    return one[-1]


def same(a, b):
    """The same word, give or take a plural or a typo. Two real words (horse, house) are never the same."""
    if forms(a) & forms(b):
        return True
    if min(len(a), len(b)) < 4 or slips(a, b) > (2 if max(len(a), len(b)) >= 8 else 1):
        return False
    return any(zipf_frequency(w, "en") < 3 for w in (a, b))      # one of them is rare enough to be a typo


def gives_away(word, clue):
    """Does the clue say the word itself?"""
    parts = [norm(p) for p in clue.split()]
    if any(p and (same(p, word) or (word in p if len(word) > 3 else p.startswith(word))) for p in parts):
        return True
    return len(word) > 4 and word in norm(clue)


class Contact(Mode):
    id, icon, name, tag = "contact", "🤝", "Contact", "Two minds, one word"
    order = 45
    how = "One player hides a word and shows its first letter. Swap clues, think of the same word and win the next letter."
    min_players = 3
    bots_ok = False
    group, best = "mind", (3, 8)
    steps = ["Give a clue for any word with those first letters", "Know someone's word? Call Contact!",
             "Match before the wordmaster names it to win a letter"]
    SETTINGS = (
        setting("clock", "Time for each word", (90, 150, 240), 150, "s"),
        setting("count", "Contact countdown", (6, 9, 12), 9, "s"),
        setting("tries", "Wordmaster's tries to block", (1, 2, 3, 5), 3),
        setting("words", "Secret words", ("easy", "mixed", "hard"), "mixed"),
        setting("turns", "Turns as wordmaster", ("auto", 1, 2), "auto"),       # auto: 2 with three players, else 1
    )
    screen_every = 12        # both kinds of screen run their own clocks between updates
    phone_every = 60

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        order = self.ps[:]
        self.rng.shuffle(order)
        self.rounds = self.opt["turns"] if self.opt["turns"] != "auto" else 2 if len(order) == 3 else 1
        self.queue = order * self.rounds
        self.turns, self.turn = len(self.queue), 0
        self.late = set()           # wordmasters who were away and get one more chance at the end
        self.seen = set()           # secrets already offered
        self.serial = self.said = 0
        self.why = ""
        self.next_turn()

    # ---- turns -----------------------------------------------------------------
    def next_turn(self):
        if self.why == "few" and len(self.here()) < 3:
            self.finish_by_score()
            self.result["sub"] = "Not enough players left to carry on"
            return
        while self.queue and not self.queue[0].connected:
            p = self.queue.pop(0)
            if p.id in self.late:
                self.turn += 1
            else:
                self.late.add(p.id)
                self.queue.append(p)
        if not self.queue:
            self.finish_by_score()
            return
        self.boss = self.queue.pop(0)
        self.turn += 1
        self.word, self.n = "", 0
        self.clues, self.calls, self.live = [], [], None
        self.used, self.tries, self.wrong = [], [], []
        self.guessed, self.notes, self.gain = set(), {}, {}
        self.show, self.why, self.log = None, "", None
        self.gone = self.few = 0.0
        pool = LEVELS[self.opt["words"]]
        self.options = []
        for _ in range(4):
            firsts = {o[0] for o in self.options}
            left = [w for w in pool if w[0] not in firsts]
            self.options.append(self.rng.choice([w for w in left if w not in self.seen] or left))
        self.seen.update(self.options)
        self.phase, self.timer = "pick", PICK
        self.event("turn")

    def begin(self, word):
        self.word, self.n = word, 1
        self.clock, self.stuck = float(self.opt["clock"]), STUCK
        self.phase, self.timer = "play", 0.0
        self.notes.clear()
        self.event("go")

    def end(self, why):
        """why: found, out (every letter shown), time, left (wordmaster), few (guessers)."""
        self.why = why
        if why == "time":
            self.score(self.boss.id, HELD + len(self.word) - self.n)
        self.live, self.show, self.clues, self.calls = None, None, [], []
        self.phase, self.timer = "end", END if self.word else 3.0
        self.event("end", why=why)

    def score(self, pid, n):
        self.scores[pid] += n
        self.gain[pid] = self.gain.get(pid, 0) + n

    def guessers(self):
        return [p for p in self.ps if p is not self.boss and p.connected]

    @property
    def prefix(self):
        return self.word[:self.n]

    def tell(self, p, text, ok=False):
        self.said += 1
        self.notes[p.id] = {"k": self.said, "text": text, "ok": ok}
        self.dirty = True

    # ---- the clock -------------------------------------------------------------
    def step(self, dt):
        self.timer -= dt
        if self.phase == "end":
            if self.timer <= 0:
                self.next_turn()
            return
        self.gone = 0.0 if self.boss.connected else self.gone + dt
        self.few = 0.0 if len(self.guessers()) > 1 else self.few + dt
        if self.phase == "pick":
            if self.gone > 8:
                if self.boss.id not in self.late:       # their phone is away: try them again at the end
                    self.late.add(self.boss.id)
                    self.queue.append(self.boss)
                    self.turn -= 1
                self.end("left")
            elif self.timer <= 0:
                self.begin(self.options[0])
        elif self.phase == "play":
            self.clock -= dt
            self.stuck -= dt
            if self.gone > AWAY:
                self.end("left")
            elif self.few > FEW:
                self.end("few")
            elif self.calls:
                self.start_count(self.calls.pop(0))
            elif self.clock <= 0:
                self.end("time")
            elif self.stuck <= 0:
                self.stuck = STUCK
                if len(self.word) - self.n > 2:
                    self.open_letter()
                    self.event("free")
        elif self.phase == "count":
            if len(self.tries) >= self.opt["tries"] and all(p.id in self.live["locks"] or p.id == self.live["by"] for p in self.guessers()):
                self.timer = min(self.timer, 0.8 - GRACE)       # nobody has anything left to do
            if self.timer <= -GRACE:
                self.resolve()
        elif self.phase == "reveal" and self.timer <= 0:
            self.after_reveal()

    def start_count(self, clue):
        self.live, self.tries = clue, []
        self.phase, self.timer = "count", float(self.opt["count"])
        self.notes.pop(self.boss.id, None)
        self.buzz += [(self.boss.id, "hit"), (clue["by"], "hit")]
        self.event("contact")

    def resolve(self, blocked=False):
        c = self.live
        right = [pid for pid in c["locks"] if same(c["locks"][pid], c["word"])]
        if blocked:
            kind = "block"
            self.score(self.boss.id, BLOCK)
        elif not right:
            kind = "miss"
        else:
            kind = "found" if same(c["word"], self.word) else "match"
            for pid in [c["by"], *right]:
                self.score(pid, FOUND if kind == "found" else MATCH)
        self.show = {"kind": kind, "text": c["text"], "by": c["by"], "word": c["word"],
                     # A blocked caller keeps their word to themselves.
                     "locks": [] if blocked else [{"id": i, "w": w, "ok": i in right} for i, w in c["locks"].items()]}
        self.used.append(c["word"])
        self.clues.remove(c)
        self.live, self.stuck = None, STUCK
        self.phase, self.timer = "reveal", REVEAL
        self.event(kind)

    def after_reveal(self):
        kind, word = self.show["kind"], self.show["word"]
        self.show = None
        if kind == "found":
            self.end("found")
            return
        for c in [c for c in self.clues if same(c["word"], word)]:
            self.remove(c, "Somebody else just used your word. Think of another.")
        self.phase = "play"
        if kind == "match":
            self.open_letter()
        self.dirty = True

    def open_letter(self):
        self.n += 1
        self.guessed.clear()
        if self.n >= len(self.word):
            self.end("out")
            return
        for c in [c for c in self.clues if not c["word"].startswith(self.prefix)]:
            self.remove(c, f"The letters are now {self.prefix.upper()}, so your word no longer fits.")
        for c in self.clues:                # calls that were waiting their turn have to fit too
            for pid in [i for i, w in c["locks"].items() if not w.startswith(self.prefix)]:
                del c["locks"][pid]
                self.tell(next(p for p in self.ps if p.id == pid), f"The letters are now {self.prefix.upper()}, so your answer no longer fits.")
        self.calls = [c for c in self.calls if c["locks"]]
        self.event("letter")

    def remove(self, clue, note):
        self.clues.remove(clue)
        self.calls = [c for c in self.calls if c is not clue]
        self.tell(next(p for p in self.ps if p.id == clue["by"]), note)

    # ---- phones ----------------------------------------------------------------
    def on_msg(self, p, d):
        kind = d["t"]
        if p is self.boss:
            if self.phase == "pick" and kind == "choose":
                i = d["i"]
                if type(i) is int and 0 <= i < len(self.options):
                    self.begin(self.options[i])
            elif self.phase == "pick" and kind == "secret":
                self.own_secret(p, norm(tidy(d["w"], MAX_WORD)))
            elif self.phase == "count" and kind == "block" and d.get("n") == self.live["n"]:
                self.block(p, norm(tidy(d["w"], MAX_WORD)))
        elif self.phase in ("play", "count", "reveal"):
            if kind == "clue":
                self.give(p, norm(tidy(d["w"], MAX_WORD)), tidy(d.get("c", ""), MAX_CLUE))
            elif kind == "contact":
                self.contact(p, d["n"], norm(tidy(d["w"], MAX_WORD)))
            elif kind == "back":
                for c in self.clues:
                    if c["by"] == p.id and not c["locks"]:
                        self.clues.remove(c)
                        self.notes.pop(p.id, None)
                        self.dirty = True
                        break
            elif kind == "guess":
                self.guess(p, norm(tidy(d["w"], MAX_WORD)))

    def own_secret(self, p, w):
        if not MIN_SECRET <= len(w) <= MAX_SECRET:
            self.tell(p, f"Use {MIN_SECRET} to {MAX_SECRET} letters")
        elif not is_word(w):
            self.tell(p, "Not in my dictionary. Try another.")
        else:
            self.begin(w)

    def fits(self, p, w):
        """Is it a word people may use right now? Tells them why not."""
        if len(w) < 3:
            self.tell(p, "Type a word of 3 letters or more")
        elif not w.startswith(self.prefix):
            self.tell(p, f"It has to start with {self.prefix.upper()}")
        else:
            return True
        return False

    def give(self, p, w, text):
        if any(c["by"] == p.id for c in self.clues) or not self.fits(p, w):
            return
        if any(same(w, u) for u in self.used):
            self.tell(p, f"{w.upper()} has already been used")
        elif text and gives_away(w, text):
            self.tell(p, "Your clue has the word in it")
        else:
            self.serial += 1
            self.clues.append({"n": self.serial, "by": p.id, "text": text, "word": w, "locks": {}})
            self.notes.pop(p.id, None)
            self.event("clue", id=p.id)

    def contact(self, p, n, w):
        c = next((c for c in self.clues if c["n"] == n), None)
        if c is None:
            self.tell(p, "Too late, that clue has gone")
        elif c["by"] != p.id and p.id not in c["locks"] and self.fits(p, w):
            c["locks"][p.id] = w
            self.notes.pop(p.id, None)
            if c is self.live:
                self.event("join", id=p.id)
            elif c not in self.calls:
                self.calls.append(c)        # one countdown at a time: this one is next
            self.dirty = True

    def block(self, p, w):
        if len(self.tries) >= self.opt["tries"] or not self.fits(p, w):
            return
        if same(w, self.word):              # says nothing about whether it was right
            self.tell(p, "That's your own secret word! You can't say it.")
        elif w in self.tries:
            self.tell(p, "You've tried that one")
        elif same(w, self.live["word"]):
            self.resolve(blocked=True)
        else:
            self.tries.append(w)
            self.notes.pop(p.id, None)
            self.event("nope")

    def guess(self, p, w):
        if self.phase != "play":
            self.tell(p, "Hold on until this contact is over")
        elif p.id in self.guessed:
            self.tell(p, "One guess per letter. Wait for the next one.")
        elif w in self.wrong:
            self.tell(p, f"Somebody already tried {w.upper()}")
        elif self.fits(p, w):
            self.guessed.add(p.id)
            if same(w, self.word):
                self.score(p.id, FOUND)
                self.log = {"id": p.id, "w": self.word}
                self.end("found")
            else:
                self.wrong.append(w)
                self.tell(p, f"Not {w.upper()}. You get another guess after the next letter.")
                self.event("wrong", id=p.id, w=w)

    # ---- what everyone sees ----------------------------------------------------
    def clocks(self):
        left = 0 if self.phase == "play" else max(0, self.timer)
        return {"phase": self.phase, "turn": self.turn, "timer": round(left, 1),
                "clock": max(0, round(self.clock, 1)) if self.phase in ("play", "count", "reveal") else None}

    def face(self, c):
        return {"n": c["n"], "by": c["by"], "text": c["text"], "locks": list(c["locks"])}

    def finale(self):
        return {"why": self.why, "word": self.word, "gain": self.gain} if self.phase == "end" else None

    def screen(self):
        return {**self.clocks(), "boss": self.boss.id, "turns": self.turns, "prefix": self.prefix,
                "clues": [self.face(c) for c in self.clues], "live": self.live and self.live["n"],
                "tries": self.tries if self.live else [], "max": self.opt["tries"],
                "count": self.opt["count"], "show": self.show, "end": self.finale(), "log": self.log if self.phase == "end" else None}

    def phone(self, p):
        boss = p is self.boss
        names = {q.id: q.name for q in self.ps}
        out = {**self.clocks(), "boss": boss, "who": self.boss.name, "prefix": self.prefix,
               "clues": [{"n": c["n"], "who": names[c["by"]], "text": c["text"], "mine": c["by"] == p.id,
                          "called": bool(c["locks"]), "locked": p.id in c["locks"]} for c in self.clues],
               "live": self.live and self.live["n"], "note": self.notes.get(p.id), "score": self.scores[p.id],
               "show": self.show and self.show["kind"], "end": self.finale() and {**self.finale(), "gain": self.gain.get(p.id, 0)}}
        if boss:
            out["word"] = self.word
            out["tries"], out["max"] = len(self.tries), self.opt["tries"]
            if self.phase == "pick":
                out["options"] = self.options
        else:
            out["guess"] = p.id not in self.guessed
            mine = next((c for c in self.clues if c["by"] == p.id), None)
            out["mine"] = mine and mine["word"]
            # Your own locked words, so a refreshed phone still knows them.
            out["locks"] = {str(c["n"]): c["locks"][p.id] for c in self.clues if p.id in c["locks"]}
        return out
