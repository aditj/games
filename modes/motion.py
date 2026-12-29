"""Camera games. The big screen with the camera plays them; the server keeps turns and scores."""

from .base import Mode


class Motion(Mode):
    bots_ok = False
    min_players = 1
    motion = True            # phones may go to sleep: nobody is holding one
    group = 1                # how many people play side by side
    rounds = 1
    rest = 6.0
    cap = 999                # most points one turn can score
    unit = ""

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        ps, n = self.ps, self.group
        size = -(-len(ps) // n)                         # number of groups, kept even: 4 people -> 2 + 2
        groups = [ps[i * len(ps) // size:(i + 1) * len(ps) // size] for i in range(size)]
        self.turns = [(r + 1, g) for r in range(self.rounds) for g in groups]
        self.turn, self.cam, self.last = 0, None, {}
        self.seed = self.rng.randrange(1 << 30)         # everyone faces the same challenge
        self.phase, self.timer = "place", 0.0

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
        self.dirty = True
        if self.turn >= len(self.turns):
            self.turn -= 1
            self.finish_by_score(self.unit)
        else:
            self.phase = "place"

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
                if self.phase == "play":
                    self.phase = "place"
        elif who != self.cam:
            return
        elif k == "nocam":
            self.screen_gone(who)
        elif k == "go" and self.phase == "place":
            self.phase = "play"
        elif k == "done" and self.phase == "play" and d.get("turn") == self.turn:
            self.end_turn(dict(d["scores"]))
        elif k == "skip" and self.phase in ("place", "play"):
            self.end_turn({})
        self.dirty = True

    def screen_gone(self, who):
        if who == self.cam:
            self.cam = None
            if self.phase == "play":
                self.phase = "place"
            self.dirty = True

    def on_msg(self, p, d):
        if d["t"] == "skip" and self.phase == "place" and p in self.up:
            if len(self.up) > 1:
                self.turns[self.turn] = (self.turns[self.turn][0], [q for q in self.up if q is not p])
                self.dirty = True
            else:
                self.end_turn({})

    def screen(self):
        rnd, up = self.turns[self.turn]
        nxt = self.turns[self.turn + 1][1] if self.turn + 1 < len(self.turns) else []
        return {"phase": self.phase, "turn": self.turn, "turns": len(self.turns), "round": rnd,
                "rounds": self.rounds, "up": [p.id for p in up], "next": [p.id for p in nxt],
                "cam": self.cam, "seed": self.seed, "last": self.last}

    def phone(self, p):
        up = self.up
        later = next((i - self.turn for i in range(self.turn + 1, len(self.turns)) if p in self.turns[i][1]), None)
        return {"phase": self.phase, "up": p in up, "who": [q.name for q in up], "later": later,
                "score": self.scores[p.id], "camera": self.cam is not None}


class Bowl(Motion):
    order = 70
    id, icon, name, tag = "bowl", "🎳", "Bowling", "Camera. Swing to bowl"
    how = "Stand in front of the camera and swing your arm like you're rolling a real ball. Three frames each."
    rounds, rest, cap = 3, 3.5, 20


class Hurdle(Motion):
    order = 71
    id, icon, name, tag = "hurdle", "🏃", "Hop & Duck", "Camera. Jump and duck"
    how = "Your body is the controller. Jump the hurdles, duck the signs. Three mistakes and you're out."
    group = 3


class Dance(Motion):
    order = 72
    id, icon, name, tag = "dance", "🕺", "Dance-off", "Camera. Copy the pose"
    how = "Fill the glowing shape with your body before the beat lands."
    group, cap = 3, 9999


class Fruit(Motion):
    order = 73
    id, icon, name, tag = "fruit", "🍉", "Fruit Fight", "Camera. Slice with your hands"
    how = "Your hands are swords. Slice the fruit, never the bombs."
    group = 2
