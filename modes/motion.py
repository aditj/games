"""Camera games. The big screen with the camera plays them; the server keeps turns and scores."""

from .base import Mode, setting

DELAY = setting("delay", "Camera delay", ("auto", "short", "long"), "auto")


def together(most, usual):
    return setting("together", "Players at once", tuple(range(1, most + 1)), usual)


class Motion(Mode):
    bots_ok = False
    min_players = 1
    motion = True            # phones may go to sleep: nobody is holding one
    group = 1                # how many people play side by side
    rounds = 1
    rest = 6.0
    cap = 999                # most points one turn can score
    unit = ""
    redos = 2                # times a player's phone may restart one turn

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.group = self.opt.get("together", self.group)
        self.rounds = self.opt.get("rounds", self.rounds)
        self.rest = float(self.opt.get("rest", self.rest))
        ps, n = self.ps, self.group
        size = -(-len(ps) // n)                         # number of groups, kept even: 4 people -> 2 + 2
        groups = [ps[i * len(ps) // size:(i + 1) * len(ps) // size] for i in range(size)]
        self.turns = [(r + 1, g) for r in range(self.rounds) for g in groups]
        self.turn, self.cam, self.last = 0, None, {}
        self.seed = self.rng.randrange(1 << 30)         # everyone faces the same challenge
        self.phase, self.timer = "place", 0.0
        self.rev = 0            # goes up whenever a turn is set up afresh, so late messages can't start or end it
        self.redone = 0

    @property
    def up(self):
        return self.turns[self.turn][1]

    def step(self, dt):
        if self.phase == "rest":
            self.timer -= dt
            if self.timer <= 0:
                self.next_turn()

    def next_turn(self):
        self.turn += 1
        self.redone = 0
        self.dirty = True
        if self.turn >= len(self.turns):
            self.turn -= 1
            self.finish_by_score(self.unit)
        else:
            self.place()

    def place(self):
        """Get people into position (again)."""
        self.phase, self.dirty = "place", True
        self.rev += 1

    def leave(self, gone):
        """Take people out of the turn that is being set up. With nobody left, it's over."""
        left = [q for q in self.up if q not in gone]
        if left == self.up:
            return
        if left:
            self.turns[self.turn] = (self.turns[self.turn][0], left)
            self.place()
        else:
            self.end_turn({})

    def end_turn(self, scores):
        self.last = {p.id: min(self.cap, max(0, int(scores.get(str(p.id), 0)))) for p in self.up}
        for pid, s in self.last.items():
            self.scores[pid] += s
        self.phase, self.timer, self.dirty = "rest", self.rest, True

    # `who` is the big screen's number: only the one with the camera runs the game.
    def on_screen(self, who, d):
        k = d.get("k")
        if k == "cam":
            if self.cam != who:
                self.cam = who
                if self.phase in ("place", "play"):
                    self.place()
        elif who != self.cam:
            return
        elif k == "nocam":
            self.screen_gone(who)
        elif d.get("rev", self.rev) != self.rev:
            return
        elif k == "go" and self.phase == "place":
            self.phase = "play"
        elif k == "done" and self.phase == "play" and d.get("turn") == self.turn:
            self.end_turn(dict(d["scores"]))
        elif k == "skip" and self.phase in ("place", "play"):
            self.end_turn({})
        elif k == "again" and self.phase in ("place", "play"):
            self.place()
        elif k == "without" and self.phase == "place":
            ids = list(d["ids"])
            self.leave([q for q in self.up if q.id in ids])
        self.dirty = True

    def screen_gone(self, who):
        if who == self.cam:
            self.cam = None
            if self.phase == "play":
                self.place()
            self.dirty = True

    def on_msg(self, p, d):
        if p not in self.up or d.get("rev", self.rev) != self.rev:      # a tap meant for an earlier try
            return
        if d["t"] == "skip" and self.phase == "place":
            self.leave([p])
        elif d["t"] == "skip" and self.phase == "play" and len(self.up) == 1:
            self.end_turn({})
        elif d["t"] == "again" and self.phase == "play" and self.redone < self.redos:
            self.redone += 1
            self.place()

    def screen(self):
        rnd, up = self.turns[self.turn]
        nxt = self.turns[self.turn + 1][1] if self.turn + 1 < len(self.turns) else []
        return {"phase": self.phase, "turn": self.turn, "turns": len(self.turns), "round": rnd,
                "rounds": self.rounds, "up": [p.id for p in up], "next": [p.id for p in nxt],
                "cam": self.cam, "seed": self.seed, "last": self.last, "rev": self.rev, "opt": self.opt}

    def phone(self, p):
        up = self.up
        later = next((i - self.turn for i in range(self.turn + 1, len(self.turns)) if p in self.turns[i][1]), None)
        return {"phase": self.phase, "up": p in up, "who": [q.name for q in up], "later": later,
                "score": self.scores[p.id], "camera": self.cam is not None,
                "again": self.phase == "play" and self.redone < self.redos, "alone": len(up) == 1, "rev": self.rev}


class Bowl(Motion):
    order = 70
    id, icon, name, tag = "bowl", "🎳", "Bowling", "Camera. Swing to bowl"
    how = "Stand in front of the camera and swing your arm like you're rolling a real ball. Two balls a frame."
    rounds, cap = 3, 20
    SETTINGS = (setting("rounds", "Frames each", (1, 2, 3, 5), 3),
                setting("aim", "Aim help", ("none", "some", "bumpers"), "some"),
                setting("power", "Swing needed", ("gentle", "normal", "hard"), "normal"),
                setting("rest", "Break between turns", (3, 5, 10), 3, "s"))


class Hurdle(Motion):
    order = 71
    id, icon, name, tag = "hurdle", "🏃", "Hop & Duck", "Camera. Jump and duck"
    how = "Your body is the controller. Jump the hurdles, duck the signs. Run out of hearts and you're out."
    group = 3
    SETTINGS = (setting("lives", "Hearts", (1, 3, 5), 3),
                setting("speed", "Speed", ("slow", "normal", "fast"), "normal"),
                setting("moves", "Jump and duck", ("small", "normal", "big"), "normal"),
                together(3, 3), DELAY)


class Dance(Motion):
    order = 72
    id, icon, name, tag = "dance", "🕺", "Dance-off", "Camera. Copy the pose"
    how = "Fill the glowing shape with your body before the beat lands."
    group, cap = 3, 9999
    SETTINGS = (setting("poses", "Poses", (10, 15, 20, 30), 20),
                setting("tempo", "Music", ("slow", "normal", "fast"), "normal"),
                setting("judge", "Judge", ("kind", "normal", "strict"), "normal"),
                together(3, 3), DELAY)


class Fruit(Motion):
    order = 73
    id, icon, name, tag = "fruit", "🍉", "Fruit Fight", "Camera. Slice with your hands"
    how = "Your hands are swords. Slice the fruit, never the bombs."
    group = 2
    SETTINGS = (setting("secs", "Time", (30, 45, 60, 90), 45, "s"),
                setting("bombs", "Bombs", ("none", "some", "lots"), "some"),
                setting("speed", "Speed", ("slow", "normal", "fast"), "normal"),
                together(2, 2), DELAY)
