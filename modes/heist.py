"""Lights Out: one guard on the big screen, everyone else sneaking with a private map."""

import math
from collections import deque

from .base import Mode, setting

W, H = 26, 14
THIEF_SPEED, CARRY_SPEED, GUARD_SPEED = 4.0, 3.3, 4.2     # tiles a second
NOISY = 0.62              # push the stick further than this and you're heard
BEAM, BEAM_HALF = {"weak": 5.0, "normal": 7.0, "strong": 9.5}, math.radians(30)
CATCH_TIME = 0.55         # seconds in the light before you're nabbed
LOOT_SPOTS = [(2, 2), (6, 3), (12, 1), (13, 3), (20, 2), (23, 3),
              (2, 11), (6, 10), (11, 12), (14, 10), (19, 11), (23, 12)]
EXITS = [(1.5, 7.0), (24.5, 7.0)]
R = 0.32


def build():
    g = [[x in (0, W - 1) or y in (0, H - 1) for x in range(W)] for y in range(H)]
    for x in range(W):
        g[5][x] = g[5][x] or x not in (4, 5, 12, 13, 21, 22)
        g[8][x] = g[8][x] or x not in (3, 4, 12, 13, 20, 21)
    for x in (8, 17):
        for y in (1, 4, 9, 12):
            g[y][x] = True
    for x, y in ((4, 2), (13, 2), (21, 2), (4, 11), (12, 11), (21, 11), (9, 6), (16, 7)):
        g[y][x] = True
    return g


GRID = build()
ROWS = ["".join("#" if c else "." for c in row) for row in GRID]


def solid(x, y):
    return not (0 <= x < W and 0 <= y < H) or GRID[int(y)][int(x)]


def sees(ax, ay, bx, by):
    d = math.hypot(bx - ax, by - ay)
    n = int(d / 0.12) + 1
    return not any(solid(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n + 1))


def route(ax, ay, bx, by):
    """Next tile centre on the shortest path from a to b."""
    start, goal = (int(ax), int(ay)), (int(bx), int(by))
    if start == goal:
        return bx, by
    back, q = {goal: None}, deque([goal])
    while q:
        c = q.popleft()
        if c == start:
            n = back[c]
            return n[0] + 0.5, n[1] + 0.5
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (c[0] + dx, c[1] + dy)
            if n not in back and not solid(*n):
                back[n] = c
                q.append(n)
    return bx, by


class Body:
    def __init__(self, x, y):
        self.home = (x, y)
        self.reset()

    def reset(self):
        self.x, self.y = self.home
        self.f = 0.0
        self.carry = None
        self.exp = self.out = self.cd = self.step_t = self.lit_t = 0.0

    def walk(self, ix, iy, speed, dt):
        for axis, v in (("x", ix), ("y", iy)):
            old = getattr(self, axis)
            setattr(self, axis, old + v * speed * dt)
            if any(solid(self.x + sx * R, self.y + sy * R) for sx in (-1, 1) for sy in (-1, 1)):
                setattr(self, axis, old)


class Heist(Mode):
    id, icon, name, tag = "heist", "🔦", "Lights Out", "One guard, many thieves"
    order = 60
    how = "The guard watches the big screen. Thieves are invisible up there and sneak by the map on their phone."
    min_players = 3
    screen_every = 2
    phone_every = 3
    SETTINGS = (
        setting("night", "Night length", (45, 75, 120), 75, "s"),
        setting("turns", "Turns as guard, each", (1, 2), 1),
        setting("loot", "Jewels", (5, 8, 12), 8),
        setting("torch", "Guard's torch", ("weak", "normal", "strong"), "normal"),
        setting("jail", "Time out when caught", (3, 5, 10), 5, "s"),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.guards = list(self.ps)
        self.rng.shuffle(self.guards)
        self.guards *= self.opt["turns"]
        self.beam = BEAM[self.opt["torch"]]
        self.round = 0
        self.plan = {}
        self.next_round()

    def next_round(self):
        while self.round < len(self.guards) and not self.guards[self.round].connected:
            self.round += 1
        if self.round >= len(self.guards) or len(self.here()) < 2:
            self.finish_by_score()
            return
        self.guard = self.guards[self.round]
        self.round += 1
        self.phase, self.timer = "brief", 6.0
        self.b = {}
        thieves = [p for p in self.ps if p is not self.guard]
        for i, p in enumerate(thieves):
            ex, ey = EXITS[i % 2]
            self.b[p.id] = Body(ex, ey - 0.5 + (i // 2 % 2))
        self.b[self.guard.id] = Body(13.0, 6.5)
        self.loot = [{"x": x + 0.5, "y": y + 0.5, "s": "here"}
                     for x, y in self.rng.sample(LOOT_SPOTS, self.opt["loot"])]
        self.lights = 0.0
        self.noise = None
        self.stolen = self.caught = 0
        self.event("brief")

    def thieves(self):
        return [p for p in self.ps if p is not self.guard]

    def ping(self, x, y):
        self.noise = (x, y)
        self.event("ping", x=round(x, 1), y=round(y, 1))

    def step(self, dt):
        if self.phase != "play":
            self.timer -= dt
            if self.timer <= 0:
                if self.phase == "brief":
                    self.phase, self.timer = "play", self.opt["night"]
                    self.event("go")
                else:
                    self.next_round()
            return
        self.timer -= dt
        self.lights = max(0, self.lights - dt)
        for p in self.ps:
            if p.bot:
                self.think(p, dt)
        g = self.b[self.guard.id]
        g.cd = max(0, g.cd - dt)
        if self.guard.ix or self.guard.iy:
            g.f = math.atan2(self.guard.iy, self.guard.ix)
        g.walk(self.guard.ix, self.guard.iy, GUARD_SPEED, dt)
        for p in self.thieves():
            self.sneak(p, self.b[p.id], g, dt)
        if self.timer <= 0 or all(l["s"] == "gone" for l in self.loot) or not self.guard.connected:
            self.phase, self.timer = "tally", 5.0
            self.event("tally")

    def sneak(self, p, t, g, dt):
        t.cd = max(0, t.cd - dt)
        if t.out > 0:
            t.out -= dt
            if t.out <= 0:
                t.x, t.y = t.home
            return
        if not p.connected:
            return
        mag = math.hypot(p.ix, p.iy)
        t.walk(p.ix, p.iy, THIEF_SPEED if t.carry is None else CARRY_SPEED, dt)
        t.step_t -= dt
        if mag > NOISY and t.step_t <= 0:
            t.step_t = 0.45
            self.ping(t.x, t.y)
        # loot and getaway
        if t.carry is None:
            for i, l in enumerate(self.loot):
                if l["s"] == "here" and math.hypot(l["x"] - t.x, l["y"] - t.y) < 0.75:
                    t.carry, l["s"] = i, "held"
                    self.buzz.append((p.id, "hit"))
                    self.event("grab")
                    break
        elif any(math.hypot(ex - t.x, ey - t.y) < 1.1 for ex, ey in EXITS):
            self.loot[t.carry]["s"] = "gone"
            t.carry = None
            self.stolen += 1
            self.scores[p.id] += 150
            self.buzz.append((p.id, "hit"))
            self.event("stolen", id=p.id)
        # torch
        d = math.hypot(t.x - g.x, t.y - g.y)
        off = abs((math.atan2(t.y - g.y, t.x - g.x) - g.f + math.pi) % math.tau - math.pi)
        lit = d < self.beam and (off < BEAM_HALF or d < 0.9) and sees(g.x, g.y, t.x, t.y)
        t.lit_t = 0.25 if lit else max(0, t.lit_t - dt)
        t.exp = t.exp + dt if lit else max(0, t.exp - dt * 0.7)
        if t.exp >= CATCH_TIME or (d < 0.75 and lit):
            if t.carry is not None:
                self.loot[t.carry]["s"] = "here"
            self.event("caught", id=p.id, x=round(t.x, 1), y=round(t.y, 1))
            self.buzz.append((p.id, "out"))
            self.scores[self.guard.id] += 50
            self.caught += 1
            t.carry, t.exp, t.lit_t, t.out = None, 0.0, 0.0, self.opt["jail"]

    def act(self, p):
        b = self.b[p.id]
        if self.phase != "play" or b.cd > 0 or b.out > 0:
            return
        if p is self.guard:
            b.cd, self.lights = 18.0, 1.6
            self.event("lights")
        else:                                  # throw a coin: a fake footstep elsewhere
            b.cd = 9.0
            spots = [(x + 0.5, y + 0.5) for y in range(1, H - 1) for x in range(1, W - 1)
                     if not GRID[y][x] and 5 < math.hypot(x - b.x, y - b.y) < 10]
            if spots:
                self.ping(*self.rng.choice(spots))
                self.event("coin")

    def on_msg(self, p, d):
        if d["t"] == "d":
            self.act(p)

    # ---- bots ------------------------------------------------------------------
    def think(self, p, dt):
        b, plan = self.b[p.id], self.plan.setdefault(p.id, {"t": 0, "goal": None})
        plan["t"] -= dt
        g = self.b[self.guard.id]
        if p is self.guard:
            seen = [self.b[t.id] for t in self.thieves()
                    if self.b[t.id].lit_t > 0 or (self.lights > 0 and self.b[t.id].out <= 0)]
            if seen:
                s = min(seen, key=lambda s: math.hypot(s.x - b.x, s.y - b.y))
                plan.update(goal=(s.x, s.y), t=2.5)
            elif self.noise and self.rng.random() < 0.02:
                plan.update(goal=self.noise, t=4)
            elif plan["goal"] is None or plan["t"] <= 0 or math.dist(plan["goal"], (b.x, b.y)) < 0.8:
                l = self.rng.choice(self.loot)
                plan.update(goal=(l["x"], l["y"]), t=7)
            if self.rng.random() < 0.002:
                self.act(p)
            speed = 0.8
        else:
            here = [l for l in self.loot if l["s"] == "here"]
            if b.carry is not None or not here:
                plan["goal"] = min(EXITS, key=lambda e: math.dist(e, (b.x, b.y)))
            elif plan["t"] <= 0 or plan["goal"] in EXITS:
                l = self.rng.choice(sorted(here, key=lambda l: math.dist((l["x"], l["y"]), (b.x, b.y)))[:3])
                plan.update(goal=(l["x"], l["y"]), t=9)
            far = math.hypot(g.x - b.x, g.y - b.y)
            speed = 0.55 if far < 9 else 0.8
        tx, ty = route(b.x, b.y, *plan["goal"])
        dx, dy = tx - b.x, ty - b.y
        d = math.hypot(dx, dy)
        p.ix, p.iy = (dx / d * speed, dy / d * speed) if d > 0.08 else (0.0, 0.0)

    # ---- views -----------------------------------------------------------------
    def screen(self):
        g = self.b[self.guard.id]
        spot = lambda p: self.b[p.id]
        return {"phase": self.phase, "timer": round(max(0, self.timer), 1), "round": self.round,
                "rounds": len(self.guards), "map": ROWS, "exits": EXITS, "guard": self.guard.id,
                "g": [round(g.x, 2), round(g.y, 2), round(g.f, 2)], "beam": [self.beam, BEAM_HALF],
                "lights": self.lights > 0, "loot": self.loot,
                "stolen": self.stolen, "caught": self.caught,
                "seen": [{"id": p.id, "c": p.color, "n": p.name, "x": round(spot(p).x, 2),
                          "y": round(spot(p).y, 2), "carry": spot(p).carry is not None}
                         for p in self.thieves()
                         if p.connected and spot(p).out <= 0 and (spot(p).lit_t > 0 or self.lights > 0)]}

    def phone(self, p):
        b, guard = self.b[p.id], p is self.guard
        out = {"phase": self.phase, "timer": round(max(0, self.timer)), "guard": guard,
               "gn": self.guard.name, "cd": round(b.cd, 1), "cdMax": 18.0 if guard else 9.0,
               "score": self.scores[p.id], "stolen": self.stolen, "caught": self.caught}
        if not guard:
            out.update(map=ROWS, exits=EXITS, x=round(b.x, 2), y=round(b.y, 2), out=round(max(0, b.out), 1),
                       lit=b.lit_t > 0, carry=b.carry is not None,
                       loud=math.hypot(p.ix, p.iy) > NOISY,
                       loot=[[l["x"], l["y"]] for l in self.loot if l["s"] == "here"],
                       mates=[[round(self.b[q.id].x, 1), round(self.b[q.id].y, 1), q.color]
                              for q in self.thieves() if q is not p and self.b[q.id].out <= 0])
        return out
