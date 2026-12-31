"""Pigeon Coup: some of the residents' committee are pigeons in coats, and one of them is King Coo.

Each round a chair picks a deputy, everyone votes on the pair, and the pair passes one house rule from cards only
they see. What they were really dealt stays in `log` and leaves the server only on their own phones, or at the end."""

from math import ceil

from .base import Mode, setting

AWAY = 8.0              # a phone gone this long is passed over, and nobody waits for it
DANGER = 3              # pigeon rules after which electing King Coo as deputy ends the game
PATIENCE = 3            # failed votes in a row before a rule passes by itself
FLOCK = {5: 1, 6: 1, 7: 2, 8: 2}                                    # pigeons besides King Coo
DECK = {5: (6, 11), 6: (6, 12), 7: (6, 10), 8: (6, 11)}             # (people rules, pigeon rules)
# What the chair gets to do after the nth pigeon rule. A short game starts one step further along.
SMALL = {2: "peek", 3: "special", 4: "evict", 5: "evict"}
LARGE = {1: "peek", 2: "inspect", 3: "special", 4: "evict", 5: "evict"}
SIDE = {"resident": "people", "pigeon": "pigeons", "king": "pigeons"}
ROLES = {"king": "King Coo", "pigeon": "Pigeon", "resident": "Resident"}
CARD = {"h": "people rule", "p": "pigeon rule"}
RULES = {
    "h": ["Fix the lift", "Quiet after eleven", "New bins", "A bike shed roof", "Hot water on Sundays", "Label your milk",
          "Sweep the stairs", "Mend the front door", "New light bulbs"],
    "p": ["Bread on every ledge", "All cats must move out", "Windows stay open", "A statue in every flat", "The roof is now a nest",
          "Crumbs are not litter", "No sudden movements", "Coats need wing holes", "Pay your rent in seeds", "Chimneys are bedrooms"],
}
HECKLES = ("🍞", "👀", "😂", "😱")
SAY = {
    "deal": ["Welcome to the residents' committee. Some of you are pigeons in coats. Hold the card on your phone to find out who you are.",
             "Order, please. I have found feathers in the lift again. Hold the card on your phone, and tell nobody what it says."],
    "nominate": ["{a} is in the chair. {a}, choose a deputy.", "The chair goes to {a}. Pick your deputy, {a}. Choose wisely.",
                 "{a}, you are the chair. Who do you trust?"],
    "vote": ["{a} wants {b} as deputy. Talk about it, then vote.", "{a} and {b}, together. Yes or no?", "Would you trust {a} and {b} with this building? Vote now."],
    "yes": ["The vote passes.", "Fine. They are elected."],
    "no": ["The vote fails. The neighbours are losing patience.", "Rejected. Next chair, please."],
    "riot": ["The neighbours have had enough. The top card becomes a rule, and nobody chose it.",
             "Too many failed votes. A rule has passed all by itself."],
    "check": ["One moment. Is {b} King Coo?"],
    "clear": ["{b} is not King Coo. Carry on."],
    "chair": ["{a} is looking at three cards, and will throw one away.", "Three cards for {a}. One goes in the bin."],
    "deputy": ["Two cards left. {b} decides which becomes a rule.", "Now {b} has two cards. One of them becomes law."],
    "h": ["A people rule. {r}.", "Good news for humans. {r}."],
    "p": ["A pigeon rule. {r}. Coo.", "Oh dear. {r}. Somebody likes bread."],
    "talk": ["So, {a} and {b}. What cards did you get?", "Explain yourselves, {a} and {b}."],
    "talk_riot": ["Nobody to blame but yourselves. Talk."],
    "peek": ["{a} may look at the next three cards."],
    "inspect": ["{a} may check one person for feathers."],
    "special": ["{a} chooses who takes the chair next."],
    "evict": ["{a} must throw somebody out of the building."],
    "peek_done": ["{a} has seen the next three cards. Ask about them."],
    "inspect_done": ["{a} checked {c} for feathers. {a}, what did you find?"],
    "special_done": ["{c} takes the chair next."],
    "evict_done": ["{c} has been thrown out. {c} was not King Coo."],
    "skipped": ["{a} did nothing at all. Typical committee."],
    "people": ["The building is safe. The residents win.", "It is over. The humans keep their homes. The residents win."],
    "pigeons": ["Coo. Coo. Coo. The pigeons own the building now. {k} is King Coo.", "The pigeons win. All hail {k}, King Coo."],
}


class Coup(Mode):
    id, icon, name, tag = "coup", "🐦", "Pigeon Coup", "Spot the secret pigeons"
    order = 12
    how = "Some of your committee are pigeons in coats. Elect people you trust, or King Coo takes the building."
    group, best = "mind", (5, 8)
    steps = ["Keep your phone secret: you may be a pigeon", "Vote on who runs each round", "Pass people rules and find King Coo"]
    min_players = 5
    bots_ok = False
    screen_every, phone_every = 12, 120        # phones only need a push when something changes
    SETTINGS = (
        setting("talk", "Talking time", (45, 90, 150, 240), 90, "s"),
        setting("act", "Choosing time", (30, 45, 75), 45, "s"),
        setting("length", "Game length", ("short", "full"), "full"),
        setting("king", "King Coo knows the pigeons", ("5-6 players", "always", "never"), "5-6 players"),
        setting("reveal", "Show side when thrown out", (True, False), False),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        n = min(8, max(5, len(self.ps)))
        full = self.opt["length"] == "full"
        self.goal = {"h": 5 if full else 4, "p": 6 if full else 5}
        table = SMALL if n <= 6 else LARGE
        self.powers = {i: table[i + (not full)] for i in range(1, self.goal["p"]) if i + (not full) in table}
        roles = ["king"] + ["pigeon"] * FLOCK[n]
        roles += ["resident"] * (len(self.ps) - len(roles))
        self.mix = f"{roles.count('resident')} residents, {FLOCK[n]} pigeon{'s' if FLOCK[n] > 1 else ''} and King Coo"
        self.rng.shuffle(roles)
        self.role = {p.id: r for p, r in zip(self.ps, roles)}
        self.king_knows = self.opt["king"] == "always" or self.opt["king"] == "5-6 players" and n <= 6
        h, p = DECK[n]
        self.deck, self.discard = ["h"] * h + ["p"] * p, []
        self.rng.shuffle(self.deck)
        self.passed = {"h": 0, "p": 0}
        self.living, self.cleared = set(self.ids), set()
        self.seat = self.rng.randrange(len(self.ps)) - 1
        self.special = None                     # chosen by a chair to go next
        self.round = self.failed = 0
        self.limits = set()                     # the last pair elected
        self.chair = self.deputy = None
        self.hand, self.votes, self.ready = [], {}, set()
        self.log = []                           # every rule passed, with everything that was really dealt
        self.track = []                         # the same, but only what everyone saw
        self.notes = {p.id: [] for p in self.ps}    # what a chair privately learned
        self.bets, self.bet_score = {}, {p.id: [0, 0] for p in self.ps}
        self.nose = {}                          # who each player suspects, and since which round
        self.heckled = {}
        self.power = self.target = self.won = None
        self.why = ""
        self.lines, self.line, self.said = {}, None, {}
        self.clock_t = 0.0
        self.go("deal", 60, "deal")

    # ---- helpers ------------------------------------------------------------------
    def by_id(self, pid):
        return next((p for p in self.ps if p.id == pid), None)

    def called(self, pid):
        p = self.by_id(pid)
        return p.name if p else ""

    def alive(self):
        return [p for p in self.ps if p.id in self.living]

    @staticmethod
    def away(p):
        return not p.connected and p.gone > AWAY

    @property
    def king(self):
        return next(pid for pid, r in self.role.items() if r == "king")

    @property
    def crowd(self):
        """Whose taps count towards moving on."""
        return [p for p in (self.ps if self.phase == "end" else self.alive()) if p.connected]

    @property
    def quorum(self):
        return len(self.crowd) // 2 + 1

    @property
    def nready(self):
        return sum(p.id in self.ready for p in self.crowd)

    @property
    def actor(self):
        """The one person everybody is waiting for, if there is one."""
        return self.deputy if self.phase == "deputy" else self.chair if self.phase in ("nominate", "chair", "power") else None

    def speak(self, key):
        used = self.said.setdefault(key, set())
        if len(used) == len(SAY[key]):
            used.clear()
        i = self.rng.choice([i for i in range(len(SAY[key])) if i not in used])
        used.add(i)
        rule = self.track[-1]["rule"] if self.track else ""
        self.line = len(self.lines) + 1
        self.lines[self.line] = SAY[key][i].format(a=self.called(self.chair), b=self.called(self.deputy), c=self.called(self.target),
                                                   k=self.called(self.king) if self.won else "", r=rule)

    def go(self, phase, seconds, line=None):
        self.phase, self.timer, self.ready = phase, float(seconds), set()
        if line:
            self.speak(line)
        self.event("phase", phase=phase)

    def targets(self):
        """Who the chair may choose right now. People whose phone has gone are only offered if nobody else is left."""
        others = [p for p in self.alive() if p.id != self.chair]
        if self.phase == "nominate":
            free = [p for p in others if p.id not in self.limits]
            others = [p for p in free if not self.away(p)] or [p for p in others if not self.away(p)] or free or others
        elif self.power == "special":
            others = [p for p in others if not self.away(p)] or others
        elif self.power == "inspect":
            seen = {x["who"] for x in self.notes[self.chair] if x["k"] == "inspect"}
            others = [p for p in others if p.id not in seen]
        return [p.id for p in others]

    # ---- flow ---------------------------------------------------------------------
    def step(self, dt):
        self.timer -= dt
        self.clock_t += dt
        if self.phase == "deal" and all(p.id in self.ready for p in self.crowd) and self.crowd:
            self.timer = min(self.timer, 1.0)
        elif self.phase == "vote" and self.crowd and all(p.id in self.votes for p in self.crowd):
            self.timer = min(self.timer, 1.2)          # long enough to change your mind
        elif self.phase in ("talk", "end") and self.nready >= self.quorum:
            self.timer = min(self.timer, 0.4)
        elif self.actor and self.away(self.by_id(self.actor)):
            self.timer = min(self.timer, 0.4)
        if self.timer <= 0:
            getattr(self, "end_" + self.phase)()

    def next_round(self):
        self.round += 1
        n = len(self.ps)
        pick = self.by_id(self.special)
        self.special = None
        if pick and pick.id in self.living and not self.away(pick):
            self.chair = pick.id                        # afterwards the chair goes back to its usual order
        else:
            order = [(self.seat + k) % n for k in range(1, n + 1)]
            order = [i for i in order if self.ps[i].id in self.living]
            self.seat = next((i for i in order if not self.away(self.ps[i])), order[0])
            self.chair = self.ps[self.seat].id
        self.deputy = self.target = self.power = None
        self.votes = {}
        self.go("nominate", self.opt["act"], "nominate")

    def end_deal(self):
        self.next_round()

    def end_nominate(self):
        self.nominate(self.rng.choice(self.targets()))

    def nominate(self, pid):
        self.deputy = pid
        self.go("vote", self.opt["act"] + 15, "vote")

    @property
    def elected(self):
        yes = sum(self.votes.values())
        return yes > len(self.votes) - yes

    def end_vote(self):
        if self.elected:
            self.failed = 0
            self.limits = {self.deputy} if len(self.living) <= 5 else {self.chair, self.deputy}
        else:
            # A room where nobody votes at all shouldn't take three rounds to get anywhere.
            self.failed = self.failed + 1 if self.votes else PATIENCE
        self.go("tally", 5, "yes" if self.elected else "no")

    def end_tally(self):
        if not self.elected:
            if self.failed < PATIENCE:
                self.next_round()
                return
            self.failed, self.limits = 0, set()
            self.log.append({"riot": True, "drew": [], "bin": None, "got": []})
            self.enact(self.deck.pop(0))
        elif self.passed["p"] >= DANGER and self.deputy not in self.cleared:
            self.go("check", 4.5, "check")
        else:
            self.start_chair()

    def end_check(self):
        if self.role[self.deputy] == "king":
            self.win("pigeons", f"King Coo was elected deputy after {self.passed['p']} pigeon rules.")
            return
        self.cleared.add(self.deputy)
        self.event("clear", who=self.deputy)
        self.start_chair("clear")

    def start_chair(self, line="chair"):
        self.hand, self.deck = self.deck[:3], self.deck[3:]
        self.log.append({"riot": False, "drew": self.hand[:], "bin": None, "got": []})
        self.bets = {}
        self.go("chair", self.opt["act"], line)

    def end_chair(self):
        self.throw(self.rng.randrange(3))

    def throw(self, i):
        gone = self.hand.pop(i)
        self.discard.append(gone)
        self.log[-1].update(bin=gone, got=self.hand[:])
        self.go("deputy", self.opt["act"], "deputy")

    def end_deputy(self):
        self.play(self.rng.randrange(2))

    def play(self, i):
        card = self.hand.pop(i)
        self.discard += self.hand
        self.hand = []
        for pid, v in self.bets.items():
            self.bet_score[pid][0] += v == card
            self.bet_score[pid][1] += 1
        self.enact(card)

    def enact(self, card):
        riot = self.log[-1]["riot"]
        self.passed[card] += 1
        used = {x["rule"] for x in self.track}
        rule = self.rng.choice([r for r in RULES[card] if r not in used] or RULES[card])
        self.track.append({"card": card, "rule": rule, "riot": riot, "no": self.passed[card],
                           "a": None if riot else self.chair, "b": None if riot else self.deputy, "ca": None, "cb": None})
        self.log[-1]["card"] = card
        if len(self.deck) < 3:
            self.deck += self.discard
            self.discard = []
            self.rng.shuffle(self.deck)
            self.event("shuffle")
        if riot:
            self.speak("riot")
        self.go("enact", 7, None if riot else card)

    def end_enact(self):
        last = self.track[-1]
        if self.passed["h"] >= self.goal["h"]:
            self.win("people", f"{self.goal['h']} people rules passed.")
        elif self.passed["p"] >= self.goal["p"]:
            self.win("pigeons", f"{self.goal['p']} pigeon rules passed.")
        else:
            self.power = self.powers.get(last["no"]) if last["card"] == "p" and not last["riot"] else None
            # If nobody even voted, there is nobody here to talk either.
            self.go("talk", self.opt["talk"] if self.votes else 20, "talk_riot" if last["riot"] else "talk")

    def end_talk(self):
        if not self.power or self.chair not in self.living:
            self.next_round()
            return
        self.phase = "power"
        if self.power != "peek" and not self.targets():
            self.next_round()
            return
        if self.power == "peek":
            self.notes[self.chair].append({"k": "peek", "round": self.round, "cards": self.deck[:3]})
        self.go("power", self.opt["act"], self.power)

    def end_power(self):
        """Out of time. Nobody is thrown out by accident."""
        self.go("after", 5, "peek_done" if self.power == "peek" else "skipped")

    def use(self, pid):
        self.target = pid
        if self.power == "inspect":
            self.notes[self.chair].append({"k": "inspect", "round": self.round, "who": pid, "side": SIDE[self.role[pid]]})
        elif self.power == "special":
            self.special = pid
        elif self.power == "evict":
            self.living.discard(pid)
            self.buzz.append((pid, "out"))
            self.event("evict", who=pid)
            if self.role[pid] == "king":
                self.win("people", f"{self.called(self.chair)} threw out King Coo.")
                return
            self.cleared.add(pid)
        self.go("after", 6, self.power + "_done")

    def end_after(self):
        self.next_round()

    def win(self, side, why):
        self.won, self.why = side, why
        self.go("end", 60, side)

    def awards(self):
        out = []
        good = [(s["since"], pid) for pid, s in self.nose.items() if s["id"] == self.king and self.role[pid] == "resident"]
        if good:
            since, pid = min(good)
            out.append(f"{self.called(pid)} suspected King Coo from round {since}.")
        hits = max(v[0] for v in self.bet_score.values())
        if hits > 1:
            top = [self.called(pid) for pid, v in self.bet_score.items() if v[0] == hits]
            out.append(f"{' and '.join(top[:2])} guessed the most rules right: {hits}.")
        return out

    def end_end(self):
        for pid, r in self.role.items():
            self.scores[pid] = int(SIDE[r] == self.won)
        self.finish("The residents win!" if self.won == "people" else "The pigeons win!")
        rank = {r: i for i, r in enumerate(ROLES)}
        self.result["rows"] = [{"n": p.name, "c": p.color, "v": ROLES[self.role[p.id]]}
                               for p in sorted(self.ps, key=lambda p: rank[self.role[p.id]])]
        self.result["sub"] = self.why

    # ---- phones -------------------------------------------------------------------
    def on_msg(self, p, d):
        kind, phase, alive = d.get("t"), self.phase, p.id in self.living
        num = lambda k: d[k] if type(d.get(k)) is int else None
        if kind == "ready":
            if phase == "end" or alive and phase in ("deal", "talk"):
                self.ready.add(p.id)
            elif phase == "power" and self.power == "peek" and p.id == self.chair:
                self.go("after", 5, "peek_done")
        elif kind == "vote" and phase == "vote" and alive and type(d.get("v")) is bool:
            if p.id not in self.votes:
                self.room.events.append({"k": "voted"})     # a sound on the big screen; phones needn't hear about it
            self.votes[p.id] = d["v"]
        elif kind == "choose" and p.id == self.chair and phase in ("nominate", "power") and self.power != "peek":
            if num("v") in self.targets():
                self.nominate(d["v"]) if phase == "nominate" else self.use(d["v"])
        elif kind == "card" and p.id == self.actor and phase in ("chair", "deputy"):
            if num("v") in range(len(self.hand)):
                self.throw(d["v"]) if phase == "chair" else self.play(d["v"])
        elif kind == "claim" and phase == "talk" and not self.track[-1]["riot"] and num("v") is not None:
            last = self.track[-1]
            for key, who, top in (("ca", last["a"], 3), ("cb", last["b"], 2)):
                if p.id == who and 0 <= d["v"] <= top and last[key] != d["v"]:
                    last[key] = d["v"]
                    self.room.events.append({"k": "claim"})
        elif kind == "bet" and phase in ("chair", "deputy") and p.id not in (self.chair, self.deputy):
            if d.get("v") in ("h", "p"):
                self.bets[p.id] = d["v"]
        elif kind == "nose" and num("v") in self.ids and d["v"] != p.id and phase != "end":
            if self.nose.get(p.id, {}).get("id") != d["v"]:
                self.nose[p.id] = {"id": d["v"], "since": max(1, self.round)}
        elif kind == "heckle" and not alive and phase != "end" and num("v") in range(len(HECKLES)):
            if self.clock_t - self.heckled.get(p.id, -99) >= 3:
                self.heckled[p.id] = self.clock_t
                self.room.events.append({"k": "heckle", "who": p.id, "face": HECKLES[d["v"]]})

    def screen(self):
        # Everyone can see this, so it holds only what the whole table knows until the game is won.
        end = self.phase == "end"
        timed = self.phase in ("nominate", "vote", "chair", "deputy", "talk", "power")
        out = {"phase": self.phase, "round": self.round, "mix": self.mix, "goal": self.goal, "passed": self.passed,
               "powers": self.powers, "danger": self.passed["p"] >= DANGER, "failed": self.failed, "patience": PATIENCE,
               "clock": max(0, ceil(self.timer)) if timed else None, "deck": len(self.deck), "bin": len(self.discard),
               "living": sorted(self.living), "cleared": sorted(self.cleared), "limits": sorted(self.limits & self.living),
               "chair": self.chair, "deputy": self.deputy, "power": self.power, "target": self.target, "track": self.track,
               "voted": sorted(self.votes) if self.phase == "vote" else [],
               "votes": self.votes if self.phase in ("tally", "check") else None, "elected": self.elected if self.phase in ("tally", "check") else None,
               "wait": sum(p.id not in self.ready for p in self.crowd) if self.phase == "deal" else 0,
               "ready": self.nready, "quorum": self.quorum, "roles": {}, "line": {"id": self.line, "text": self.lines[self.line]}}
        if self.opt["reveal"]:
            out["roles"] = {pid: SIDE[self.role[pid]] for pid in self.ids - self.living}
        if end:
            out.update(roles=self.role, won=self.won, why=self.why, awards=self.awards(), history=[{**t, **x} for t, x in zip(self.track, self.log)])
        return out

    def phone(self, p):
        role, alive, phase = self.role[p.id], p.id in self.living, self.phase
        face = lambda q: {"id": q.id, "n": q.name, "c": q.color}
        out = {"phase": phase, "round": self.round, "role": role, "alive": alive, "chair": self.called(self.chair), "deputy": self.called(self.deputy),
               "isChair": p.id == self.chair, "isDeputy": p.id == self.deputy, "power": self.power if phase in ("power", "after", "talk") else None,
               "danger": self.passed["p"] >= DANGER, "ready": p.id in self.ready, "nready": self.nready, "quorum": self.quorum,
               "goal": self.goal, "notes": [{**x, **({"n": self.called(x["who"])} if "who" in x else {})} for x in self.notes[p.id]]}
        if role == "pigeon" or role == "king" and self.king_knows:
            out["mates"] = [{"n": q.name, "king": self.role[q.id] == "king"} for q in self.ps if q is not p and self.role[q.id] != "resident"]
        if phase in ("nominate", "power"):
            mine = p.id == self.chair and self.power != "peek"
            out["people"] = [face(self.by_id(i)) for i in self.targets()] if mine else [face(q) for q in self.alive() if q is not p]
            out["nose"] = self.nose.get(p.id, {}).get("id")
        if phase == "vote":
            out["vote"] = self.votes.get(p.id)
        if phase in ("chair", "deputy"):
            if p.id == self.actor:
                out["cards"] = self.hand
            out["bet"] = self.bets.get(p.id)
        if phase in ("tally", "enact"):
            out["elected"], out["card"] = self.elected, self.track[-1]["card"] if phase == "enact" else None
        if phase == "talk" and not self.track[-1]["riot"] and p.id in (self.track[-1]["a"], self.track[-1]["b"]):
            first = p.id == self.track[-1]["a"]
            out["claim"] = {"of": 3 if first else 2, "v": self.track[-1]["ca" if first else "cb"]}
        if phase == "end":
            out["won"], out["why"] = self.won == SIDE[role], self.why
            out["all"] = [{**face(q), "role": self.role[q.id]} for q in self.ps]
        return out
