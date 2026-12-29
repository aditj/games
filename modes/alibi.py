"""Bad Alibi: everyone was at the same secret place last night, except the thief. One lamp, one chair, and a closing net."""

from collections import Counter

from .base import Mode, setting

DEAL, FOLLOW, LAST, GUESS = 25.0, 6.0, 20.0, 25.0
LEFT_AFTER = 20.0       # a phone gone this long has fled
CLOSE_TO = 3            # places still on the list when the questions stop
MOST_TURNS = 16         # questions in one round, however many are playing

# Places come in families that are easy to mix up. A round's list draws equally from two or three
# families, so the list itself never hints at the answer.
PLACES = {
    "water": [("Aquarium", "🐠"), ("Swimming pool", "🏊"), ("Beach", "🏖️"), ("Cruise ship", "🛳️"), ("Water park", "🌊"), ("Fishing trip", "🎣"), ("Spa", "🧖"), ("Submarine", "🤿")],
    "food": [("Pizza place", "🍕"), ("Sushi bar", "🍣"), ("Supermarket", "🛒"), ("Farmers' market", "🥕"), ("Bakery", "🥐"), ("Ice cream shop", "🍦"), ("Food court", "🍟"), ("Cooking class", "👩‍🍳")],
    "night": [("Nightclub", "🪩"), ("Karaoke bar", "🎤"), ("Casino", "🎰"), ("Rooftop bar", "🍸"), ("Bowling alley", "🎳"), ("Comedy club", "🎙️"), ("House party", "🥳"), ("Pub quiz", "🍻")],
    "culture": [("Museum", "🏛️"), ("Opera", "🎭"), ("Cinema", "🍿"), ("Library", "📚"), ("Art gallery", "🖼️"), ("Theatre school", "🎬"), ("Magic show", "🎩"), ("Ballet", "🩰")],
    "outside": [("Camping site", "⛺"), ("Zoo", "🦒"), ("Farm", "🐄"), ("Ski slope", "⛷️"), ("Golf course", "⛳"), ("Botanical garden", "🌵"), ("Mountain hike", "🥾"), ("Desert safari", "🐪")],
    "travel": [("Airport", "✈️"), ("Night train", "🚂"), ("Petrol station", "⛽"), ("Hotel", "🛎️"), ("Road trip", "🚐"), ("Bus station", "🚌"), ("Space station", "🚀"), ("Hot-air balloon", "🎈")],
    "events": [("Wedding", "💒"), ("Funeral", "⚰️"), ("Music festival", "🎪"), ("Football match", "⚽"), ("School reunion", "🎓"), ("Baby shower", "🍼"), ("Auction", "🔨"), ("Fashion show", "👠")],
    "duty": [("Gym", "🏋️"), ("Dentist", "🦷"), ("Hospital", "🏥"), ("Hair salon", "💇"), ("Office party", "🖨️"), ("Courtroom", "⚖️"), ("Laundrette", "🧺"), ("Police station", "🚓")],
    "odd": [("Haunted house", "👻"), ("Circus", "🤡"), ("Escape room", "🗝️"), ("Medieval fair", "⚔️"), ("Theme park", "🎢"), ("Pottery class", "🏺"), ("Nudist beach", "🍑"), ("Cat café", "🐈")],
}
# Every question can be asked about every place. That is the police's job, so nobody freezes up.
QUESTIONS = [
    "What could you smell?", "What were you wearing?", "What did you spend money on?", "Who annoyed you the most?",
    "What was the first thing you saw?", "Why did you leave?", "What did you touch that you shouldn't have?",
    "How loud was it?", "What did you eat or drink?", "Who would you never take there?", "What was the floor like?",
    "What went wrong?", "How long did you queue?", "What did you take home with you?", "What was the light like?",
    "What rule did you break?", "Would you take your grandmother? Why?", "What did the staff look like?",
    "What did you complain about?", "What was the best part?", "What was everybody else doing?",
    "What did you do with your hands?", "What would a one-star review say?", "What did you overhear?",
    "What should you have brought with you?", "Was it a good place for a first date?", "What was the temperature?",
    "What did you take a photo of?", "What is the most dangerous thing there?", "What were your shoes like afterwards?",
    "How did you get there?", "What would you change about it?", "Who was in charge?", "What would a child love there?",
    "What were you scared of?", "What did you lie about while you were there?", "What was hanging on the walls?",
    "What was too expensive?", "Where did you sit?", "What do people do there on a Monday?",
    "What is the worst job there?", "What did you do for the first five minutes?", "What would you never do there?",
    "How did you feel the next morning?", "What did you nearly break?", "Describe a stranger you saw there.",
    "What would a dog do there?", "What sign was on the door?", "What did you have to wait for?", "What would you steal from there?",
]
SHOWS = [
    "Show us how you walked in.", "Do the face you made when you arrived.", "Make a sound you heard there.",
    "Show us how you stood.", "Act out the best moment. No words.", "Show us how you left.",
    "Say one thing you heard there, in the right voice.", "Show us how people greet each other there.",
    "Show us what your hands were doing.", "Dance the way people dance there.", "Whisper something you'd whisper there.",
    "Pose for the photo you took there.",
]
LOOT = ["The crown jewels are gone.", "Somebody has stolen the mayor's trousers.", "The big diamond is missing.",
        "Somebody has emptied the bank. Even the pens.", "The world's oldest cheese has been stolen.",
        "The Mona Lisa is gone. Again.", "A penguin is missing from the zoo.", "Somebody has stolen the moon rock."]
OPEN = "{l} You all say you were together last night. One of you is lying."


class Alibi(Mode):
    id, icon, name, tag = "alibi", "🔦", "Bad Alibi", "One of you wasn't there"
    order = 14
    how = "You were all at the same secret place last night, except the thief. Answer the police out loud and point out the liar before the net closes."
    group, best = "mind", (4, 7)
    steps = ["Peek at the secret place on your phone", "Answer the police out loud", "Point at the liar in secret"]
    min_players = 3
    bots_ok = False
    SETTINGS = (
        setting("rounds", "Rounds", (1, 2, 3, 4, 5), 3),
        setting("each", "Questions each", (1, 2, 3), 2),
        setting("time", "Time under the lamp", (15, 20, 30, 45), 20, "s"),
        setting("places", "Places on the list", (6, 8, 12), 8),
        setting("heat", "Show who is under suspicion", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.lines, self.line = {}, None
        self.no, self.used, self.asked = 0, set(), set()
        self.loot = self.rng.sample(LOOT, len(LOOT))
        self.next_round()

    def here(self):
        return [p for p in self.ps if p.connected and p.id in self.room.players]

    def fled(self, p):
        return p.id not in self.room.players or (not p.connected and p.gone > LEFT_AFTER)

    def by_id(self, pid):
        return next(p for p in self.ps if p.id == pid)

    # ---- flow ------------------------------------------------------------------------
    def speak(self, text):
        n = len(self.lines) + 1
        self.lines[n], self.line = text, n
        self.event("line", id=n, text=text)
        return len(text) / 12 + 1.5

    def go(self, phase, seconds):
        self.phase, self.timer = phase, seconds
        self.event("phase", phase=phase)

    def pick_places(self):
        count = self.opt["places"]
        fams = self.rng.sample(list(PLACES), 3 if count == 12 else 2)
        each = count // len(fams)
        # The truth is decided first, by an even draw, so nothing about the list gives it away.
        fresh = {f: [p for p in PLACES[f] if p[0] not in self.used] for f in fams}
        sets = {f: self.rng.sample(fresh[f] if len(fresh[f]) >= each else PLACES[f], each) for f in fams}
        self.places = [p for f in fams for p in sets[f]]
        self.rng.shuffle(self.places)
        self.truth = self.rng.randrange(count)
        self.used.add(self.places[self.truth][0])

    def next_round(self):
        self.no += 1
        players = self.here()
        self.playing = [p.id for p in (players if len(players) >= 2 else self.ps)]
        self.thief = self.rng.choice(self.playing)
        self.pick_places()
        self.struck = []
        n = len(self.playing)
        laps = self.opt["each"]
        while laps > 1 and laps * n > MOST_TURNS:
            laps -= 1
        self.queue, prev = [], None
        for _ in range(laps):
            lap = self.rng.sample(self.playing, n)
            if lap[0] == prev:
                lap.append(lap.pop(0))
            self.queue += lap
            prev = lap[-1]
        self.turns, self.turn = len(self.queue), 0
        self.cur, self.question, self.answered = None, "", False
        self.ready, self.point, self.since = set(), {}, {}
        self.elapsed = 0.0
        self.accused, self.how_end, self.pick, self.gain = None, None, None, {}
        self.final = None          # who pointed at whom, fixed once when the pointing stops
        self.go("deal", DEAL)
        self.timer = max(DEAL, self.speak(OPEN.format(l=self.loot[(self.no - 1) % len(self.loot)])) + 4)

    def next_turn(self):
        while self.queue and not self.by_id(self.queue[0]).connected:
            self.queue.pop(0)
            self.turn += 1
        if not self.queue:
            self.cur = None
            self.close_net()
            self.ready = set()
            self.go("last", LAST)
            return
        self.cur = self.queue.pop(0)
        self.turn += 1
        fresh = lambda qs: [q for q in qs if q not in self.asked]
        pool = SHOWS if self.rng.random() < .2 else QUESTIONS
        if not fresh(pool):
            self.asked -= set(pool)
        self.question = self.rng.choice(fresh(pool))
        self.asked.add(self.question)
        self.answered = False
        self.go("lamp", float(self.opt["time"]))

    def close_net(self):
        """Cross wrong places off the list. The more questions, the less room to hide."""
        keep = len(self.places) - (len(self.places) - CLOSE_TO) * min(1, self.turn / max(1, self.turns))
        while len(self.places) - len(self.struck) > max(CLOSE_TO, round(keep)):
            wrong = [i for i in range(len(self.places)) if i != self.truth and i not in self.struck]
            self.struck.append(self.rng.choice(wrong))
            self.event("strike", i=self.struck[-1])

    def step(self, dt):
        self.timer -= dt
        here = [p for p in self.here() if p.id in self.playing]
        if self.phase in ("deal", "lamp", "last"):
            if self.phase != "deal":
                self.elapsed += dt
            if self.fled(self.by_id(self.thief)):
                self.settle("fled")
                return
        if self.phase == "deal" and here and all(p.id in self.ready for p in here):
            self.timer = min(self.timer, .8)
        if self.phase == "lamp" and not self.by_id(self.cur).connected:
            self.timer = min(self.timer, 3.0)
        if self.phase == "last" and here and all(p.id in self.ready for p in here):
            self.timer = min(self.timer, .8)
        if self.phase == "guess" and not self.by_id(self.thief).connected:
            self.timer = min(self.timer, 5.0)
        if self.timer > 0:
            return
        if self.phase == "deal":
            self.next_turn()
        elif self.phase == "lamp":
            self.close_net()
            self.next_turn()
        elif self.phase == "last":
            self.accuse()
        elif self.phase == "lineup":
            if self.accused == self.thief:
                self.go("guess", GUESS)
            else:
                self.settle("escaped")
        elif self.phase == "guess":
            self.settle("caught")
        elif self.phase == "truth":
            if self.no < self.opt["rounds"] and len(self.here()) >= self.min_players:
                self.next_round()
            else:
                self.finish_by_score()

    def votes(self):
        return {pid: t for pid, t in self.point.items() if self.by_id(pid).connected}

    def heat(self):
        return Counter(self.votes().values())

    def accuse(self):
        self.final = self.votes()
        top = Counter(self.final.values()).most_common(2)
        tied = not top or (len(top) > 1 and top[0][1] == top[1][1])
        self.accused = None if tied else top[0][0]
        self.go("lineup", 6.5)
        if self.accused is not None:
            self.buzz.append((self.accused, "hit"))

    def settle(self, how):
        """escaped, caught, stole (caught, then named the place), ran (named it early), tripped (ran, got it wrong), fled."""
        self.how_end = how
        if self.final is None:
            self.final = self.votes()
        good = [pid for pid in self.playing if pid != self.thief]
        self.gain = {pid: 0 for pid in self.playing}
        if how != "fled":
            for pid in good:
                if self.final.get(pid) == self.thief:
                    # Spotting the liar early and sticking with it is worth up to twice as much.
                    held = 1 - self.since.get(pid, 0) / max(1.0, self.elapsed)
                    self.gain[pid] += 100 + round(100 * max(0, min(1, held)) / 10) * 10
        if how in ("caught", "tripped"):
            for pid in good:
                self.gain[pid] += 100
        spare = len(self.places) - len(self.struck) - CLOSE_TO
        self.gain[self.thief] = {"escaped": 300, "ran": 300 + 25 * max(0, spare), "stole": 200}.get(how, 0)
        for pid, g in self.gain.items():
            self.scores[pid] += g
        name, place = self.by_id(self.thief).name, self.places[self.truth][0]
        text = {
            "escaped": f"Wrong. It was {name}. And {name} is already on a plane. You were all at the {place}, by the way.",
            "caught": f"Got you, {name}. Everyone else was at the {place}. You were not.",
            "stole": f"The {place}. Correct. {name} had an alibi after all. We have to let them go.",
            "ran": f"The {place}. Correct. {name} walks out of the front door, and nobody stops them.",
            "tripped": f"Wrong place, {name}. It was the {place}. You ran straight into a policeman.",
            "fled": f"{name} has vanished. That is as good as a confession.",
        }[how]
        self.go("truth", 0)
        self.timer = max(11.0, self.speak(text) + 5)

    # ---- phones ----------------------------------------------------------------------
    def on_msg(self, p, d):
        kind = d["t"]
        if p.id not in self.playing:
            return
        if kind == "ready" and self.phase in ("deal", "last"):
            self.ready.add(p.id)
            self.dirty = True
        elif kind == "point" and self.phase in ("lamp", "last"):
            pid = int(d["v"])
            if pid == p.id or pid not in self.playing or self.point.get(p.id) == pid:
                return
            self.point[p.id], self.since[p.id] = pid, self.elapsed
            self.event("point")
        elif kind == "answered" and self.phase == "lamp" and p.id == self.cur and not self.answered:
            self.answered = True
            self.timer = min(self.timer, FOLLOW)
            self.dirty = True
        elif kind == "place" and p.id == self.thief and self.phase in ("lamp", "last", "guess"):
            i = int(d["v"])
            if not 0 <= i < len(self.places) or i in self.struck:
                return
            self.pick = i
            ok = i == self.truth
            self.settle(("stole" if ok else "caught") if self.phase == "guess" else ("ran" if ok else "tripped"))

    def public(self):
        live = self.phase in ("lamp", "last") and self.timer > 0
        after = self.phase == "truth"
        return {"phase": self.phase, "no": self.no, "rounds": self.opt["rounds"], "turn": self.turn, "turns": self.turns,
                "cur": self.cur, "question": self.question if self.phase == "lamp" else "", "answered": self.answered,
                "clock": max(0, int(self.timer) + 1) if live or self.phase == "guess" else None,
                "places": [{"n": n, "i": i} for n, i in self.places], "struck": self.struck, "playing": self.playing,
                "accused": self.accused, "caught": self.phase == "guess" or None,
                "thief": self.thief if after or self.phase == "guess" else None, "truth": self.truth if after else None,
                "ending": self.how_end if after else None, "pick": self.pick if after else None}

    def screen(self):
        out = {**self.public(), "ready": len(self.ready), "of": len([p for p in self.here() if p.id in self.playing]),
               "line": self.line and {"id": self.line, "text": self.lines[self.line]},
               "heat": dict(self.heat()) if self.opt["heat"] and self.phase in ("lamp", "last") else None}
        if self.phase in ("lineup", "guess", "truth"):
            out["votes"] = self.final
        if self.phase == "truth":
            out["gain"] = self.gain
        return out

    def phone(self, p):
        out = {**self.public(), "seated": p.id in self.playing, "score": self.scores[p.id]}
        if p.id not in self.playing:
            return out
        liar = p.id == self.thief
        out.update(liar=liar, ready=p.id in self.ready, point=self.point.get(p.id),
                   people=[{"id": q.id, "n": q.name, "c": q.color} for q in self.ps if q.id in self.playing and q is not p])
        if not liar:
            out["secret"] = self.truth
        if self.phase == "truth":
            out["gain"] = self.gain.get(p.id, 0)
        return out
