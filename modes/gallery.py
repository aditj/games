"""Fraud Gallery: draw something absurd, invent fake titles, spot the real one."""

from .base import Mode, setting

MAX_POINTS = 30000
PROMPTS = """a haunted sandwich
the moon calling in sick
a snake wearing a turtleneck
two pigeons breaking up
a vampire at the dentist
a very confident potato
the world's worst parachute
grandma wins the space race
a crab running late for work
an octopus learning to knit
a ghost who is scared of people
the last slice of pizza's farewell
a cactus that needs a hug
a dragon with hay fever
a wizard stuck in traffic
a shark at a job interview
a sheep counting humans
a snowman on a beach holiday
a robot's first heartbreak
a pirate afraid of boats
a cow abducting aliens
an egg meeting its parents
a horse on a video call
a sock searching for its twin
a mermaid taking the stairs
the day gravity took a break
a banana with a secret
a duck running for president
a cloud with stage fright
a bear at a silent disco
a giraffe hiding badly
a toaster's revenge
a knight fighting a sprinkler
a frog that kissed everyone
an elephant in an elevator
a goldfish with a terrible memory of war
a spider opening a yarn shop
a lazy superhero
the tooth fairy getting caught
a penguin in a sauna
a dog walking its human
a mummy running out of paper
a very small king
a cat reading your messages
a sumo wrestler on a swing
a dinosaur hearing bad news
a chicken crossing the galaxy
a werewolf at the barber
a snail winning a race
a fish that cannot swim
an umbrella that hates rain
a zombie on a diet
a magician sawing the wrong box
a baby in charge of the bank
a camel who is thirsty at last
a bee allergic to flowers
a scarecrow making friends
a yeti at the hairdresser
a lighthouse afraid of the dark
an angry birthday cake""".splitlines()


def norm(s):
    words = "".join(c if c.isalnum() else " " for c in s.lower()).split()
    return " ".join(w for w in words if w not in ("a", "an", "the"))


class Gallery(Mode):
    id, icon, name, tag = "gallery", "🖼️", "Fraud Gallery", "Draw badly, lie well"
    order = 50
    how = "Everyone draws a secret, ridiculous title. Then invent fake titles for each picture and vote for the real one."
    min_players = 3
    bots_ok = False
    SETTINGS = (
        setting("draw", "Drawing time", (60, 80, 120, 180), 80, "s"),
        setting("title", "Time to write a fake", (30, 45, 75), 45, "s"),
        setting("vote", "Voting time", (20, 30, 45), 30, "s"),
        setting("reveal", "Time to see who lied", (7, 11, 16), 11, "s"),
        setting("least", "Titles to choose from, at least", (3, 4, 6), 3),   # the house adds fakes to get there
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        picks = self.rng.sample(PROMPTS, len(self.ps))
        self.prompt = {p.id: t for p, t in zip(self.ps, picks)}
        self.art = {p.id: [] for p in self.ps}
        self.done = set()
        self.queue, self.now, self.shown = [], None, 0
        self.fakes, self.votes, self.options, self.notes, self.gain = {}, {}, [], {}, {}
        self.go("draw", self.opt["draw"])

    def go(self, phase, seconds):
        self.phase, self.timer = phase, seconds
        self.event("phase", phase=phase)

    def writers(self):
        return [p for p in self.ps if p.id != self.now]

    def waiting(self):
        """Connected players we still need something from."""
        have = {"draw": self.done, "title": self.fakes, "vote": self.votes}.get(self.phase)
        if have is None:
            return []
        who = self.ps if self.phase == "draw" else self.writers()
        return [p for p in who if p.connected and p.id not in have]

    def step(self, dt):
        self.timer -= dt
        if self.phase in ("draw", "title", "vote") and self.timer > 1 and not self.waiting():
            self.timer = min(self.timer, 0.6)
        if self.timer > 0:
            return
        if self.phase == "draw":
            self.go("collect", 1.5)            # let half-finished strokes arrive
        elif self.phase == "collect":
            self.queue = [p.id for p in self.ps if self.art[p.id]]
            self.rng.shuffle(self.queue)
            self.total = len(self.queue)
            self.next_picture()
        elif self.phase == "title":
            self.open_vote()
        elif self.phase == "vote":
            self.tally()
        elif self.phase == "reveal":
            self.next_picture()

    def next_picture(self):
        if not self.queue:
            if any(self.scores.values()):
                self.finish_by_score()
            else:
                self.finish("An empty gallery", "Nobody fooled anybody")
            return
        self.now = self.queue.pop(0)
        self.shown += 1
        self.fakes, self.votes, self.options, self.notes, self.gain = {}, {}, [], {}, {}
        self.go("title", self.opt["title"])

    def open_vote(self):
        self.options = [{"text": self.prompt[self.now], "by": None}]
        self.options += [{"text": t, "by": pid} for pid, t in self.fakes.items()]
        used = {norm(o["text"]) for o in self.options}
        spare = [t for t in PROMPTS if norm(t) not in used and t not in self.prompt.values()]
        while len(self.options) < self.opt["least"]:    # quiet group: the house fills in
            self.options.append({"text": spare.pop(self.rng.randrange(len(spare))), "by": 0})
        self.rng.shuffle(self.options)
        self.go("vote", self.opt["vote"])

    def tally(self):
        self.gain = {p.id: 0 for p in self.ps}
        for pid, i in self.votes.items():
            by = self.options[i]["by"]
            if by is None:
                self.gain[pid] += 1000
                self.gain[self.now] += 500
            elif by:
                self.gain[by] += 500
        for pid, g in self.gain.items():
            self.scores[pid] += g
        self.go("reveal", self.opt["reveal"])

    def on_msg(self, p, d):
        kind, art = d["t"], self.art[p.id]
        if self.phase in ("draw", "collect"):
            if kind == "stroke":
                pts = [min(1000, max(0, int(v))) for v in d["p"][:1200]]
                color = str(d["c"])
                if len(pts) < 2 or len(pts) % 2 or not (len(color) == 7 and color[0] == "#" and color[1:].isalnum()):
                    return
                if sum(len(s["p"]) for s in art) + len(pts) <= MAX_POINTS:
                    art.append({"c": color, "w": min(80, max(2, int(d["w"]))), "p": pts})
            elif kind == "undo" and art:
                art.pop()
            elif kind == "clear":
                art.clear()
            elif kind == "done":
                self.done.add(p.id)
                self.dirty = True
            elif kind == "more":
                self.done.discard(p.id)
                self.dirty = True
        elif p.id == self.now:
            return
        elif self.phase == "title" and kind == "title":
            text = " ".join(str(d["w"]).lower().split())[:48]
            taken = {norm(t) for pid, t in self.fakes.items() if pid != p.id}
            self.dirty = True
            if not norm(text):
                self.notes[p.id] = "Write something first."
            elif norm(text) == norm(self.prompt[self.now]):
                self.notes[p.id] = "Too close to the real title! Try another."
            elif norm(text) in taken:
                self.notes[p.id] = "Someone already wrote that. Try another."
            else:
                self.fakes[p.id] = text
                self.notes.pop(p.id, None)
                self.event("tick")
        elif self.phase == "vote" and kind == "vote":
            i = int(d["i"])
            if 0 <= i < len(self.options) and self.options[i]["by"] != p.id:
                self.votes[p.id] = i
                self.event("tick")

    def screen(self):
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "wait": [p.id for p in self.waiting()],
               "now": self.now, "shown": self.shown, "total": getattr(self, "total", 0)}
        if self.phase in ("vote", "reveal"):
            out["options"] = [{"text": o["text"]} for o in self.options]
        if self.phase == "reveal":
            for i, o in enumerate(out["options"]):
                o["by"] = self.options[i]["by"]
                o["real"] = o["by"] is None
                o["votes"] = [pid for pid, v in self.votes.items() if v == i]
        return out

    def phone(self, p):
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "artist": p.id == self.now,
               "note": self.notes.get(p.id, ""), "shown": self.shown, "score": self.scores[p.id]}
        if self.phase in ("draw", "collect"):
            out.update(prompt=self.prompt[p.id], done=p.id in self.done)
        elif self.phase == "title":
            out["mine"] = self.fakes.get(p.id)
        elif self.phase == "vote":
            out["options"] = [{"text": o["text"], "own": o["by"] == p.id} for o in self.options]
            out["vote"] = self.votes.get(p.id)
        elif self.phase == "reveal":
            out.update(real=self.prompt[self.now], gain=self.gain.get(p.id, 0))
        return out
