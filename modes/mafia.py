"""Mafia, narrated by the Godfather. Phones keep the secrets, so nobody shuts their eyes."""

from collections import Counter

from .base import Mode, setting

LEFT_AFTER = 45.0        # a phone gone this long counts as skipping town

ROLES = {
    "mafia": ("Mafia", "Pick off the town at night. Lie about it all day."),
    "detective": ("Detective", "Each night, find out whether one person is Mafia."),
    "doctor": ("Doctor", "Each night, protect one person from the Mafia."),
    "jester": ("Jester", "Get yourself voted out. If the town falls for it, you win alone."),
    "villager": ("Villager", "No special power. Watch faces and vote out the Mafia."),
}

# ---- What the Godfather says. {a} and {b} are names, {n} a number. ----------------
SAY = {
    "deal": [
        "Welcome, my children. Sit down. Look at your phone, hold the card, and learn who you are. Show nobody. Not even your mother.",
        "Ah, the whole family is here. How touching. Hold the card on your phone to see who you are tonight. Then keep your mouth shut.",
        "Good evening. I made some pasta, and somebody at this table made a terrible decision. Hold your card, see your role, tell no one.",
    ],
    "night1": [
        "Night falls. Everybody, eyes on your own phone, and choose a name. Tonight the Mafia only sends a warning. Tomorrow night, they will not be so polite.",
        "The sun goes down. Everyone picks a name on their phone, so nobody can tell who is who. No one dies tonight. Consider it my gift.",
    ],
    "night": [
        "Night falls again. Eyes on your phones. Everybody choose a name. And stop breathing so loudly.",
        "Lights out, my children. Pick a name on your phone. One of you is not picking out flowers.",
        "It is late. Good people sleep. The rest of you, choose a name.",
    ],
    "fish": [
        "Good morning. {a} woke up next to a dead fish. In my business, that is not breakfast. That is a message.",
        "The sun is up. Somebody left a fish on {a}'s pillow. A cheap fish, too. No respect.",
    ],
    "nofish": [
        "Good morning. Somebody tried to deliver a fish last night, but the doctor was at the door. The doctor also had lunch.",
    ],
    "death": [
        "Good morning. Well. For most of you. {a} is no longer with us. {a} was the {b}. Send flowers. Nothing too expensive.",
        "I have sad news. {a} went for a long swim, in very heavy shoes. {a} was the {b}.",
        "Wake up, wake up. Everyone except {a}. {a} was the {b}. I liked {a}. I liked the watch more.",
    ],
    # These three are for when roles stay secret until the end.
    "death_secret": [
        "Good morning. Well. For most of you. {a} is no longer with us. Who was {a}, really? I know. You do not.",
        "I have sad news. {a} went for a long swim, in very heavy shoes. Whatever {a} was, {a} took it to the bottom.",
        "Wake up, wake up. Everyone except {a}. I would tell you who {a} was, but a secret is worth money.",
    ],
    "voted_secret": [
        "The family has spoken. {a}, get your coat. Were you right about {a}? I am not telling.",
        "Goodbye, {a}. Guilty? Innocent? Sleep on it. If you can.",
        "{a} is gone. Perhaps you are geniuses. Perhaps you are fools. We shall see in the morning.",
    ],
    "left_secret": ["{a} has skipped town, and told nobody why. Cowards run. Smart people run faster."],
    "saved": [
        "Good morning. The Mafia paid somebody a visit last night. But the doctor got there first. Everybody lives. How disappointing.",
        "A miracle! Somebody should be dead this morning, and is not. Thank your doctor.",
    ],
    "quiet": ["Good morning. Nothing happened last night. The Mafia could not make up its mind. Amateurs."],
    "suspect": [
        "And a little bird tells me somebody here does not trust {a}.",
        "Also, somebody lay awake last night thinking about {a}. Not in a nice way.",
        "By the way, {a}. Somebody at this table has been asking about you.",
    ],
    "talk": ["Now talk. Find me the traitor.", "So, who did it? Talk to each other.", "Now, look each other in the eye, and discuss."],
    "nudge": [
        "{a}, you are very quiet. Quiet people worry me.",
        "{a}. Tell us where you were last night. Slowly.",
        "I am watching {a}. I am not saying why.",
        "{a}, my child, why are you smiling?",
        "Somebody ask {a} a question. I want to see the hands.",
    ],
    "vote": [
        "Enough. Take your phone and vote. Who leaves the family?",
        "Basta! The talking is over. Vote on your phone.",
    ],
    "tie": [
        "You cannot agree. So nobody leaves. The Mafia thanks you for your hard work.",
        "No decision. My grandmother is more decisive, and she has been dead for thirty years.",
    ],
    "guilty": [
        "The family has spoken. {a}, get your coat. {a} was Mafia! I taught you better than this.",
        "Goodbye, {a}. And good work, everybody. {a} was Mafia.",
    ],
    "fool": [
        "The family has spoken. Goodbye, {a}. Wait. Why is {a} smiling? Oh no. {a} was the Jester!",
        "{a}, get your coat. Hm. {a} is dancing. {a} was the Jester, and you did exactly what the Jester wanted.",
    ],
    "innocent": [
        "The family has spoken. Goodbye, {a}. {a} was the {b}. Innocent! You should all be ashamed.",
        "{a} is gone. And {a} was only the {b}. You have made a terrible mistake. I am enjoying this very much.",
    ],
    "left": ["{a} has skipped town. {a} was the {b}. Cowards run. Smart people run faster."],
    "jester": [
        "It is over. {a} wins, alone. You were beaten by a clown. I have no words. And I always have words.",
        "The Jester wins. {a} begged to be thrown out, and you said yes. I am moving to another town.",
    ],
    "town": [
        "It is over. The Mafia is finished, and the town is safe. I need to find a new business. Perhaps olive oil.",
        "Congratulations. The town wins. You have cost me a great deal of money.",
    ],
    "mafia": [
        "It is over. The Mafia owns this town now. {a}, come here. Kiss the ring.",
        "The Mafia wins. {a} looked you all in the eye and lied. I have never been so proud.",
    ],
}


class Mafia(Mode):
    id, icon, name, tag = "mafia", "🎩", "Mafia", "Lie to your friends"
    order = 10
    how = "Somebody here is Mafia. The Godfather runs the show out loud, and your phone tells you exactly what to do."
    min_players = 4
    bots_ok = False
    SETTINGS = (
        setting("talk", "Talking time", (60, 110, 180, 300), 110, "s"),
        setting("night", "Night time", (25, 45, 75), 45, "s"),
        setting("vote", "Voting time", (20, 40, 60), 40, "s"),
        setting("reveal", "Reveal dead roles", (True, False), True),
        setting("jester", "Jester (5+ players)", (True, False), False),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        n = len(self.ps)
        deck = ["mafia"] * (1 if n <= 6 else 2) + ["detective", "doctor"] + ["jester"] * (self.opt["jester"] and n >= 5)
        deck += ["villager"] * (n - len(deck))
        # Which roles are in play is public; who has them is not.
        self.mix = ", ".join(f"{deck.count(r)} {ROLES[r][0]}{'s' if deck.count(r) > 1 and r != 'mafia' else ''}"
                             for r in ROLES if r in deck)
        self.fooled = False                   # the town voted out the Jester
        self.rng.shuffle(deck)
        self.role = {p.id: r for p, r in zip(self.ps, deck)}
        self.living = set(self.ids)
        self.day = 0
        self.lines, self.line = {}, None      # line id -> text, for the voice
        self.said = {}
        self.picks, self.ready = {}, set()
        self.known = {}                       # detective's findings: player id -> is mafia
        self.guarded = None
        self.out = self.votes_shown = None
        self.go("deal", 60, self.pick_line("deal"))

    # ---- narration ----------------------------------------------------------------
    def pick_line(self, key, **names):
        """A line we haven't used yet this game, where possible."""
        used = self.said.setdefault(key, set())
        if len(used) == len(SAY[key]):
            used.clear()
        i = self.rng.choice([i for i in range(len(SAY[key])) if i not in used])
        used.add(i)
        return SAY[key][i].format(**names)

    def speak(self, text):
        n = len(self.lines) + 1
        self.lines[n], self.line = text, n
        self.event("line", id=n, text=text)
        return len(text) / 12 + 1.5            # roughly how long it takes to say

    def go(self, phase, seconds, text):
        """Start a phase. seconds=None lasts as long as the speech."""
        self.phase = phase
        self.hold = self.speak(text)           # never cut the Godfather off
        self.timer = self.hold + (seconds if seconds is not None else 1.5)
        self.length = seconds
        self.event("phase", phase=phase)

    # ---- helpers --------------------------------------------------------------------
    def by_id(self, pid):
        return next(p for p in self.ps if p.id == pid)

    def fate(self, key, pid):
        """Announce that someone is out, saying what they were unless that stays secret."""
        return self.pick_line(key if self.opt["reveal"] else "voted_secret" if key in ("guilty", "innocent") else key + "_secret",
                              a=self.by_id(pid).name, b=self.label(pid))

    def label(self, pid):
        return ROLES[self.role[pid]][0]

    def alive(self):
        return [p for p in self.ps if p.id in self.living]

    def bad(self):
        return [p for p in self.alive() if self.role[p.id] == "mafia"]

    def waiting(self):
        if self.phase == "deal":
            return [p for p in self.here() if p.id not in self.ready]
        if self.phase in ("night", "vote"):
            return [p for p in self.alive() if p.connected and p.id not in self.picks
                    and self.targets(p)]
        return []

    def targets(self, p):
        """Who this player may choose right now."""
        if self.phase == "vote":
            return [q.id for q in self.alive() if q is not p]
        role = self.role[p.id]
        if role == "mafia":
            return [q.id for q in self.alive() if self.role[q.id] != "mafia"]
        if role == "doctor":
            return [q.id for q in self.alive() if q.id != self.guarded]
        if role == "detective":
            return [q.id for q in self.alive() if q is not p and q.id not in self.known]
        return [q.id for q in self.alive() if q is not p]

    # ---- flow -------------------------------------------------------------------------
    def step(self, dt):
        self.timer -= dt
        self.hold -= dt
        for p in self.alive():
            if not p.connected and p.gone > LEFT_AFTER and self.phase in ("night", "talk", "vote"):
                self.living.discard(p.id)
                self.picks.pop(p.id, None)
                self.out = p.id
                self.votes_shown = None
                self.go("verdict", None, self.fate("left", p.id))
                return
        if self.phase in ("deal", "night", "vote") and self.hold <= 0 and not self.waiting():
            self.timer = min(self.timer, 1.2)
        if self.phase == "talk":
            if self.hold <= 0 and len(self.ready & self.living) >= self.need:
                self.timer = min(self.timer, 0.5)
            if self.nudge and self.timer < self.opt["talk"] * 0.55:
                self.nudge = False
                self.speak(self.pick_line("nudge", a=self.rng.choice(self.alive()).name))
        if self.timer > 0:
            return
        {"deal": self.start_night, "night": self.dawn, "dawn": self.after_dawn, "talk": self.start_vote,
         "vote": self.verdict, "verdict": self.after_verdict, "end": self.wrap}[self.phase]()

    @property
    def need(self):
        """How many people must be ready before the vote opens."""
        return len([p for p in self.alive() if p.connected]) // 2 + 1

    @property
    def gentle(self):
        """In a small group the first night is only a warning, so nobody sits out from the start."""
        return self.day == 1 and len(self.ps) <= 6

    def start_night(self):
        self.day += 1
        self.picks, self.ready = {}, set()
        self.out = self.votes_shown = None
        self.go("night", self.opt["night"], self.pick_line("night1" if self.gentle else "night"))

    def dawn(self):
        choice = {r: [self.picks[p.id] for p in self.alive() if self.role[p.id] == r and p.id in self.picks]
                  for r in ROLES}
        target = self.rng.choice(choice["mafia"]) if choice["mafia"] else None
        self.guarded = choice["doctor"][0] if choice["doctor"] else None
        saved = target is not None and target == self.guarded
        self.out = None
        if target is None:
            text = self.pick_line("quiet")
        elif self.gentle:
            text = self.pick_line("nofish") if saved else self.pick_line("fish", a=self.by_id(target).name)
        elif saved:
            text = self.pick_line("saved")
        else:
            self.living.discard(target)
            self.out = target
            self.buzz.append((target, "out"))
            text = self.fate("death", target)
        hunch = Counter(t for t in choice["villager"] + choice["jester"] if t in self.living)
        if hunch and not self.winner():
            text += " " + self.pick_line("suspect", a=self.by_id(hunch.most_common(1)[0][0]).name)
        self.picks = {}
        self.go("dawn", None, text)

    def after_dawn(self):
        if self.ending():
            return
        self.ready = set()
        self.nudge = True
        self.out = None
        self.go("talk", self.opt["talk"], self.pick_line("talk"))

    def start_vote(self):
        self.picks = {}
        self.go("vote", self.opt["vote"], self.pick_line("vote"))

    def verdict(self):
        self.votes_shown = dict(self.picks)
        top = Counter(self.picks.values()).most_common(2)
        tied = not top or (len(top) > 1 and top[0][1] == top[1][1])
        self.picks = {}
        if tied or top[0][0] == 0:
            self.out = None
            text = self.pick_line("tie")
        else:
            self.out = top[0][0]
            self.living.discard(self.out)
            self.buzz.append((self.out, "out"))
            role = self.role[self.out]
            self.fooled = role == "jester"
            if self.fooled:                    # the game is over, so there's nothing left to hide
                text = self.pick_line("fool", a=self.by_id(self.out).name)
            else:
                text = self.fate("guilty" if role == "mafia" else "innocent", self.out)
        self.go("verdict", 3.0, text)

    def after_verdict(self):
        if not self.ending():
            self.start_night()

    def winner(self):
        if self.fooled:
            return "jester"
        bad = len(self.bad())
        if not bad:
            return "town"
        return "mafia" if bad * 2 >= len(self.living) else None

    def ending(self):
        won = self.winner()
        if not won:
            return False
        self.won, self.out = won, None
        star = "jester" if won == "jester" else "mafia"
        bad = [p.name for p in self.ps if self.role[p.id] == star]
        self.go("end", None, self.pick_line(won, a=" and ".join(bad)))
        return True

    def wrap(self):
        self.finish({"town": "The town wins!", "mafia": "The Mafia wins!", "jester": "The Jester wins!"}[self.won])
        rank = {"mafia": 0, "detective": 1, "doctor": 2, "jester": 3, "villager": 4}
        self.result["rows"] = [{"n": p.name, "c": p.color, "v": self.label(p.id)}
                               for p in sorted(self.ps, key=lambda p: rank[self.role[p.id]])]
        self.result["sub"] = "Here's who everybody really was"

    # ---- phones ----------------------------------------------------------------------
    def on_msg(self, p, d):
        kind = d["t"]
        if kind == "ready" and self.phase in ("deal", "talk") and p.id in self.living:
            self.ready.add(p.id)
            self.dirty = True
        elif kind == "choose" and self.phase in ("night", "vote") and p.id in self.living:
            pid = int(d["id"])
            if pid not in self.targets(p) and not (pid == 0 and self.phase == "vote"):
                return
            if self.phase == "night" and self.role[p.id] == "detective":
                if p.id in self.picks:
                    return                      # one investigation a night
                self.known[pid] = self.role[pid] == "mafia"
            self.picks[p.id] = pid
            self.event("picked")

    def screen(self):
        # Anyone could be looking: only public facts here, never a living player's role.
        shown = {pid: self.label(pid) for pid in self.ids
                 if self.phase == "end" or pid not in self.living and (self.opt["reveal"] or self.fooled and pid == self.out)}
        clock = self.phase in ("night", "talk", "vote")
        return {"phase": self.phase, "day": self.day, "living": sorted(self.living), "roles": shown, "mix": self.mix,
                "clock": min(int(self.length), max(0, int(self.timer) + 1)) if clock else None,
                "wait": len(self.waiting()), "of": len(self.ps) if self.phase == "deal" else len(self.living),
                "ready": len(self.ready & self.living), "quorum": self.need,
                "out": self.out, "votes": self.votes_shown if self.phase == "verdict" else None,
                "line": self.line and {"id": self.line, "text": self.lines[self.line]}}

    def phone(self, p):
        role, dead = self.role[p.id], p.id not in self.living
        out = {"phase": self.phase, "day": self.day, "role": role, "roleName": ROLES[role][0], "job": ROLES[role][1],
               "dead": dead, "gentle": self.gentle, "ready": p.id in self.ready, "pick": self.picks.get(p.id),
               "nready": len(self.ready & self.living), "quorum": self.need}
        if role == "mafia":
            out["mates"] = [{"n": q.name, "pick": self.picks.get(q.id) if self.phase == "night" else None}
                            for q in self.ps if q is not p and self.role[q.id] == "mafia"]
        if role == "detective":
            out["known"] = [{"id": pid, "n": self.by_id(pid).name, "bad": bad} for pid, bad in self.known.items()]
        if dead:
            out["all"] = [{"n": q.name, "c": q.color, "role": self.label(q.id), "alive": q.id in self.living}
                          for q in self.ps]
        elif self.phase in ("night", "vote"):
            out["targets"] = [{"id": pid, "n": self.by_id(pid).name, "c": self.by_id(pid).color,
                               "me": pid == p.id} for pid in self.targets(p)]
        return out
