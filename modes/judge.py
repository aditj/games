"""The Name Judge: ten seconds of voting, a drum roll, and the worst name in the room has to go.

Verdicts are about the letters somebody typed, never about the person, where a name comes from or how it's said."""

import random
import unicodedata

VOTE, DRUM, VERDICT = 10.0, 3.0, 8.0
NEEDS = 3             # people, to hold a trial
REST = 45.0           # seconds before the judge will sit again

# What the judge looks for when the room can't decide, worst offence first.
DEFAULTS = {"penguin", "player", "guest", "user", "test", "name", "me", "asdf", "qwerty", "anon", "nobody", "idk"}
OFFENCES = ("default", "digits", "caps", "repeat", "symbols", "tiny", "long", "lower")

LINES = {
    "default": ["The court has seen more effort on a blank name tag.",
                "That isn't a name. That's what was left in the box.",
                "Even the free pens at the bank are better labelled.",
                "The judge asked for a name and was handed a placeholder."],
    "digits": ["Numbers belong on the scoreboard. That's where the points go.",
               "This is a name, not a Wi-Fi password.",
               "The judge counted the digits. There were too many.",
               "Sounds like a printer. Printers may not play."],
    "caps": ["The judge heard that name before reading it.",
             "Caps lock is a key, not a lifestyle.",
             "Indoor letters, please.",
             "That name set off a car alarm outside."],
    "repeat": ["The keyboard was stuck, and nobody helped it.",
               "One of each letter would have been plenty.",
               "The court ran out of ink writing that down."],
    "symbols": ["The judge tried to read it and swallowed a comma.",
                "That's punctuation wearing a hat.",
                "The court accepts letters. This was mostly confetti."],
    "tiny": ["One letter. The judge has written longer sneezes.",
             "The rest of the name appears to have missed the bus.",
             "The judge needed a magnifying glass and still wasn't impressed."],
    "long": ["It used every letter the box allows, and then wanted dessert.",
             "The scoreboard has asked for danger money.",
             "By the time the judge finished reading, the ice had melted."],
    "lower": ["The shift key is right there. It has been lonely.",
              "Such small letters. The judge had to get out of the chair.",
              "The name is lying down. The court asks names to stand."],
    "plain": ["The court finds it guilty of being a name.",
              "It was fine on paper. Then somebody put it on a television.",
              "Three seagulls were consulted. All three left.",
              "The judge has named goldfish with more care.",
              "A jury of penguins needed four seconds.",
              "The judge laughed, then stopped, then looked worried.",
              "It would make a decent name for a sandwich.",
              "That name has been sent to live on a farm.",
              "The judge tried it on a boat. The boat sank.",
              "It clashes with the curtains.",
              "The evidence was the name. The name was enough.",
              "The court has heard better from a kettle.",
              "Somewhere, a spare name is waiting for its big chance.",
              "The judge flipped a coin. The coin refused to land.",
              "It lost points for spelling, style and smell.",
              "The name pleaded not guilty. Nobody believed it.",
              "Good effort. Wrong planet.",
              "The judge would like those five seconds back.",
              "It has been recycled into two smaller names.",
              "The court artist drew it as a wet sock.",
              "The snacks had a vote too. It was unanimous.",
              "The name is free to go. In fact, it must.",
              "It was up against a very strong field. And a chair. The chair won.",
              "The judge has seen worse, but was asleep at the time."],
}


def key(name):
    """What makes two names "the same": case, spaces and punctuation don't count."""
    flat = unicodedata.normalize("NFKC", name).casefold()
    return "".join(c for c in flat if unicodedata.category(c)[0] in "LNM") or "".join(flat.split())


def offences(name):
    letters = [c for c in name if c.isalpha()]
    found = {
        "default": key(name) in DEFAULTS,
        "digits": any(c.isdigit() for c in name),
        "caps": len(letters) > 2 and name.isupper(),
        "repeat": any(a == b == c for a, b, c in zip(name.lower(), name.lower()[1:], name.lower()[2:])),
        "symbols": any(unicodedata.category(c)[0] in "PS" and c not in "'’-." for c in name),
        "tiny": len(name) == 1 and name.isascii(),
        "long": len(name) >= 12,
        "lower": name.isascii() and name.isalpha() and name.islower(),
    }
    return [o for o in OFFENCES if found[o]]


class Trial:
    def __init__(self, room, rng=None):
        self.room, self.rng = room, rng or random.Random()
        self.ids = [p.id for p in self.suspects(room)]
        self.votes = {}
        self.phase, self.left = "vote", VOTE
        self.loser, self.why, self.out, self.over = None, "", None, False

    @staticmethod
    def suspects(room):
        return [p for p in room.players.values() if p.connected and not p.bot]

    def here(self):
        return [p for p in self.suspects(self.room) if p.id in self.ids]

    def vote(self, p, pid):
        here = {q.id for q in self.here()}
        if self.phase == "vote" and type(pid) is int and p.id in here and pid in here and pid != p.id:
            self.votes[p.id] = pid

    def tally(self):
        here = {p.id for p in self.here()}
        count = dict.fromkeys(here, 0)
        for voter, pid in self.votes.items():
            if voter in here and pid in here:
                count[pid] += 1
        return count

    def decide(self):
        """The most votes loses. The judge settles ties and silence, by the worst offence."""
        here, count = self.here(), self.tally()
        if len(here) < 2:
            self.loser = None
            return
        most = max(count.values())
        worst = [p for p in here if count[p.id] == most]
        if len(worst) > 1:
            rank = lambda p: OFFENCES.index(offences(p.name)[0]) if offences(p.name) else 99
            low = min(map(rank, worst))
            worst = [p for p in worst if rank(p) == low]
            self.why = "It was a tie, so the judge decided" if most else "Nobody voted, so the judge decided"
        else:
            self.why = f"{most} vote{'s' if most > 1 else ''}"
        self.loser = self.rng.choice(worst)

    def step(self, dt):
        """Returns the loser on the tick the verdict lands."""
        self.left -= dt
        if self.phase == "vote":
            here = self.here()
            ids = {p.id for p in here}             # a vote for someone who has left can be cast again
            self.votes = {v: t for v, t in self.votes.items() if t in ids}
            if here and all(p.id in self.votes for p in here):
                self.left = min(self.left, 0.7)
            if self.left <= 0 or len(here) < 2:
                self.decide()
                self.phase, self.left = "drum", DRUM
        elif self.phase == "drum" and self.left <= 0:
            if self.loser not in self.here():      # they left before the verdict
                self.decide()
            self.phase, self.left = "verdict", VERDICT
            if self.loser:
                p, bad = self.loser, offences(self.loser.name)
                self.out = {"n": p.name, "c": p.color, "how": self.why,
                            "line": self.rng.choice(LINES[bad[0] if bad else "plain"])}
                return p
        elif self.phase == "verdict" and self.left <= 0:
            self.over = True
        return None

    # The loser stays secret until the verdict: neither view may give it away early.
    def screen(self):
        return {"phase": self.phase, "left": round(max(0, self.left), 1), "out": self.out,
                "people": [{"id": p.id, "n": p.name, "c": p.color, "v": p.id in self.votes} for p in self.here()]}

    def phone(self, p):
        mine = p.id in self.ids
        return {"phase": self.phase, "left": round(max(0, self.left), 1), "out": self.out,
                "pick": self.votes.get(p.id), "mine": mine,
                "people": [{"id": q.id, "n": q.name, "c": q.color} for q in self.here() if q is not p] if mine else []}
