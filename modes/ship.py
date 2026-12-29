"""Ship Happens: co-op panic. Your orders are for somebody else's controls."""

from .base import Mode, setting

PACE = {"relaxed": 1.5, "normal": 1.0, "frantic": 0.7}       # how long each order waits
HARM = {"tough": 0.5, "normal": 1.0, "fragile": 1.6}         # how much each mistake hurts
WHAT_A = ("Turbo Quantum Plasma Cosmic Hyper Emergency Lunar Atomic Wobbly Backup Sonic Forbidden "
          "Inverted Moist Tactical Vintage Magnetic Suspicious Gravity Haunted").split()
WHAT_B = ("Kettle Toaster Flange Trombone Sprocket Hamster Waffler Teapot Gizmo Bagpipes Noodle Antenna "
          "Doorbell Pickle Manifold Beacon Whisk Capacitor Hatch Blender").split()
VERBS = ("Punch", "Engage", "Jab", "Poke", "Smash")


class Ship(Mode):
    id, icon, name, tag = "ship", "🚀", "Ship Happens", "Shout orders, together"
    order = 40
    how = "One crew, one falling-apart ship. Orders on your phone are usually for someone else's controls, so shout!"
    min_players = 1
    bots_ok = False
    SETTINGS = (
        setting("sectors", "Sectors to get home", (3, 6, 9), 6),
        setting("pace", "Orders", ("relaxed", "normal", "frantic"), "normal"),
        setting("hull", "Ship", ("tough", "normal", "fragile"), "normal"),
        setting("rest", "Break between sectors", (3, 4.5, 8), 4.5, "s"),
        setting("rocks", "Asteroids", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.hull, self.sector, self.done_total = 100.0, 0, 0
        self.next_sector()

    # ---- setup ---------------------------------------------------------------
    def next_sector(self):
        self.sector += 1
        self.phase, self.timer = "warp", self.opt["rest"]
        self.progress, self.goal = 0, 6 + 3 * len(self.ps)
        self.orders, self.gap = {}, {p.id: self.rng.uniform(0, 1.2) for p in self.ps}
        self.brace, self.braced = None, False
        names = set()
        while len(names) < 4 * len(self.ps):
            names.add(f"{self.rng.choice(WHAT_A)} {self.rng.choice(WHAT_B)}")
        names = sorted(names)
        self.rng.shuffle(names)
        self.controls = {}
        for p in self.ps:
            kinds = ["button", "switch", "dial", self.rng.choice(["button", "switch", "dial"])]
            self.rng.shuffle(kinds)
            self.controls[p.id] = [
                {"kind": k, "name": names.pop(),
                 "v": self.rng.randrange(5) if k == "dial" else self.rng.randrange(2) if k == "switch" else 0}
                for k in kinds]
        self.dirty = True

    def patience(self):
        return max(6.0, 13.5 - 1.4 * self.sector) * PACE[self.opt["pace"]]

    def new_order(self, p):
        busy = {o["ctl"] for o in self.orders.values()}
        here = {q.id for q in self.here()}
        free = [(pid, i) for pid in here for i in range(4) if (pid, i) not in busy]
        others = [c for c in free if c[0] != p.id]
        if others and self.rng.random() < 0.8:
            free = others
        if not free:
            return
        ctl = self.rng.choice(sorted(free))
        c = self.controls[ctl[0]][ctl[1]]
        target = None
        if c["kind"] == "button":
            text = f"{self.rng.choice(VERBS)} the {c['name']}"
        elif c["kind"] == "switch":
            target = 1 - c["v"]
            text = f"Turn {'on' if target else 'off'} the {c['name']}"
        else:
            target = self.rng.choice([v for v in range(5) if v != c["v"]])
            text = f"Set the {c['name']} to {target}"
        t = self.patience()
        self.orders[p.id] = {"ctl": ctl, "target": target, "text": text, "t": t, "max": t}
        self.dirty = True

    # ---- play ------------------------------------------------------------------
    def hurt(self, amount):
        self.hull = max(0.0, self.hull - amount * HARM[self.opt["hull"]])

    def step(self, dt):
        if self.phase == "warp":
            self.timer -= dt
            if self.timer <= 0:
                self.phase, self.dirty = "fly", True
                self.event("fly")
            return
        here = {p.id for p in self.here()}
        for pid, o in list(self.orders.items()):
            if pid not in here or o["ctl"][0] not in here:
                del self.orders[pid]           # someone's phone dropped: cancel quietly
                continue
            o["t"] -= dt
            if o["t"] <= 0:
                del self.orders[pid]
                self.gap[pid] = 0.8
                self.hurt(9)
                self.buzz.append((pid, "hit"))
                self.event("miss", text=o["text"])
        for p in self.here():
            if p.id not in self.orders:
                self.gap[p.id] -= dt
                if self.gap[p.id] <= 0:
                    self.new_order(p)
        if self.brace:
            self.brace["left"] &= here
            self.brace["t"] -= dt
            if not self.brace["left"]:
                self.brace = None
                self.event("dodged")
            elif self.brace["t"] <= 0:
                self.brace = None
                self.hurt(15)
                self.buzz += [(pid, "out") for pid in here]
                self.event("crash")
        elif self.opt["rocks"] and not self.braced and self.progress >= self.goal // 2 and here:
            self.braced = True
            self.brace = {"t": 5.0, "left": set(here)}
            self.event("asteroid")
        if self.hull <= 0:
            self.finish(f"Lost in sector {self.sector}", f"The crew followed {self.done_total} orders",
                        " orders")
        elif self.progress >= self.goal:
            if self.sector >= self.opt["sectors"]:
                self.finish("You made it home!", f"{round(self.hull)}% of the ship made it too", " orders")
                return
            self.hull = min(100.0, self.hull + 18)
            self.next_sector()
            self.event("warp")

    def on_msg(self, p, d):
        if self.phase != "fly":
            return
        if d["t"] == "brace" and self.brace:
            self.brace["left"].discard(p.id)
            self.dirty = True
        elif d["t"] == "ctl":
            i = int(d["i"])
            if not 0 <= i < 4:
                return
            c = self.controls[p.id][i]
            if c["kind"] != "button":
                c["v"] = min(4 if c["kind"] == "dial" else 1, max(0, int(d["v"])))
            hit = next((pid for pid, o in self.orders.items() if o["ctl"] == (p.id, i)
                        and (o["target"] is None or o["target"] == c["v"])), None)
            if hit is not None:
                del self.orders[hit]
                self.gap[hit] = 0.5
                self.progress += 1
                self.done_total += 1
                self.scores[p.id] += 1
                self.event("done", id=p.id)
            elif c["kind"] == "button":
                self.hurt(1)                   # no mashing
            self.dirty = True

    def screen(self):
        return {"phase": self.phase, "sector": self.sector, "sectors": self.opt["sectors"], "hull": round(self.hull),
                "p": self.progress / self.goal, "timer": round(self.timer, 1),
                "brace": self.brace and {"t": round(self.brace["t"], 1),
                                         "left": sorted(self.brace["left"])}}

    def phone(self, p):
        o = self.orders.get(p.id)
        return {"phase": self.phase, "sector": self.sector, "hull": round(self.hull),
                "order": o and o["text"], "f": o and round(o["t"] / o["max"], 3),
                "ctl": self.controls[p.id],
                "brace": bool(self.brace), "braced": bool(self.brace) and p.id not in self.brace["left"]}
