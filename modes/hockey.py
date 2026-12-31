"""Air Hockey: everybody round one table, everybody guarding their own goal."""

import math

from .base import Mode, setting

PUCK, PADDLE = 25.0, 38.0
FLOOR = 170.0                   # a free puck never drifts slower than this, so it always gets somewhere
SPEED = {"relaxed": 600.0, "normal": 800.0, "fast": 1080.0}          # the most a puck can do
GOAL = {"small": 0.78, "normal": 1.0, "big": 1.22}
PADDLE_SPEED = 1700.0
READY, SERVE, WHISTLE, BACK = 3.0, 0.9, 2.2, 1.5
PINNED, LONELY, HOGGED = 1.0, 5.0, 6.0       # seconds before a puck is freed, or served again
RUSH = 30.0                     # goals are worth double for this long at the end
ALONE = 20.0                    # seconds we wait when fewer than two people are here


def table(n):
    """Corners of the table and, for each seat, which way it is from the middle. Same for every seat."""
    if n == 2:
        return [(660, -430), (660, 430), (-660, 430), (-660, -430)], [(1.0, 0.0), (-1.0, 0.0)]
    sides = n if n >= 5 else 2 * n             # three or four people: a plain wall between each pair
    first = math.pi / 2 if n % 2 else 0.0 if n % 4 == 2 else math.pi / n
    seats = [(math.cos(first + i * math.tau / n), math.sin(first + i * math.tau / n)) for i in range(n)]
    edge = first - math.pi / sides
    return [(500 * math.cos(edge + i * math.tau / sides), 500 * math.sin(edge + i * math.tau / sides))
            for i in range(sides)], seats


class Wall:
    def __init__(self, a, b, half):
        self.a, self.b = a, b
        self.len = math.dist(a, b)
        self.tx, self.ty = (b[0] - a[0]) / self.len, (b[1] - a[1]) / self.len
        self.mx, self.my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        self.nx, self.ny = -self.ty, self.tx                   # pointing in, towards the middle
        if self.nx * self.mx + self.ny * self.my > 0:
            self.nx, self.ny = -self.nx, -self.ny
        self.half, self.seat = half, None

    def off(self, x, y):
        """(how far in from the wall, how far along it from the centre)"""
        x, y = x - self.mx, y - self.my
        return x * self.nx + y * self.ny, x * self.tx + y * self.ty


class Paddle:
    def __init__(self, p, wall, planes):
        self.p, self.wall, self.planes = p, wall, planes       # planes: nx*x + ny*y >= c keeps it in its zone
        self.x, self.y = wall.mx + wall.nx * 95, wall.my + wall.ny * 95
        self.tx, self.ty = self.x, self.y
        self.vx = self.vy = 0.0
        self.closed, self.wait, self.think = False, 0.0, 0.0

    def clamp(self, x, y):
        for _ in range(12):
            ok = True
            for nx, ny, c in self.planes:
                gap = c - (nx * x + ny * y)
                if gap > 1e-6:
                    x, y, ok = x + nx * gap, y + ny * gap, False
            if ok:
                break
        return x, y


class Puck:
    def __init__(self, no, seat):
        self.no, self.x, self.y, self.vx, self.vy = no, 0.0, 0.0, 0.0, 0.0
        self.serve(seat)

    def serve(self, seat):
        self.x = self.y = self.vx = self.vy = 0.0
        self.to, self.hold = seat, SERVE       # who it goes to, and how long until it does
        self.by = self.shot = None             # last to hit it; the last one before a save
        self.hit_t = self.shot_t = 9.0         # seconds since each
        self.slow = self.alone = self.stay = self.ghost = self.quiet = 0.0
        self.zone, self.mark = None, (0.0, 0.0)


class Hockey(Mode):
    id, icon, name, tag = "hockey", "🏒", "Air Hockey", "One table, everyone's goals"
    order = 12
    group, best = "quick", (5, 8)
    how = "Everyone plays at once, each guarding their own goal. Knock the puck into anybody else's."
    steps = ["Drag your thumb to move your paddle", "Score in anyone else's goal for 2 points", "Guard yours: letting one in costs you 1"]
    screen_every = 1
    SETTINGS = (
        setting("length", "Game length", (90, 150, 240), 150, "s"),
        setting("speed", "Puck speed", ("relaxed", "normal", "fast"), "normal"),
        setting("goals", "Goal size", ("small", "normal", "big"), "normal"),
        setting("extra", "Extra pucks", ("none", "late", "lots"), "late"),
        setting("cost", "Letting one in costs a point", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        n = len(self.ps)
        self.corners, dirs = table(n)
        seats = self.ps[:]
        self.rng.shuffle(seats)
        self.walls = []
        for i, a in enumerate(self.corners):
            b = self.corners[(i + 1) % len(self.corners)]
            self.walls.append(Wall(a, b, min(300.0, 0.73 * math.dist(a, b)) * GOAL[self.opt["goals"]] / 2))
        self.dirs, self.pads = dirs, []
        for i, p in enumerate(seats):
            dx, dy = dirs[i]
            wall = max(self.walls, key=lambda w: -(w.nx * dx + w.ny * dy))
            wall.seat = i
            planes = [(w.nx, w.ny, w.nx * w.mx + w.ny * w.my + PADDLE) for w in self.walls]
            # Stay back from the middle, further the more of us there are, or a ring of paddles could cage the puck.
            planes.append((dx, dy, max(130.0, 105 / math.sin(math.pi / n))))
            for j in {(i - 1) % n, (i + 1) % n}:
                ex, ey = dx - dirs[j][0], dy - dirs[j][1]
                d = math.hypot(ex, ey)
                planes.append((ex / d, ey / d, PADDLE))        # never over the line, so paddles can't meet
            self.pads.append(Paddle(p, wall, planes))
        self.of = {pad.p.id: pad for pad in self.pads}
        self.top = SPEED[self.opt["speed"]]
        self.phase, self.timer, self.clock = "ready", READY, float(self.opt["length"])
        self.turns, self.pucks, self.made, self.alone, self.rushed = [], [], 0, 0.0, False
        for pad in self.pads:
            pad.closed = not pad.p.connected
        for _ in range(self.want()):
            self.add_puck()

    # ---- pucks ---------------------------------------------------------------
    def want(self):
        """How many pucks there should be by now."""
        kind, left = self.opt["extra"], self.clock / self.opt["length"]
        if kind == "none":
            return 1
        crowd = (len(self.ps) >= 5) + (len(self.ps) >= 7)      # one puck is a long wait when there are lots of you
        return 1 + crowd + (kind == "lots") + (left <= 0.5) + (left <= 0.2 and kind == "lots")

    def next_seat(self):
        """Serves go round everybody in turn, so nobody gets more than their share."""
        live = [i for i, pad in enumerate(self.pads) if not pad.closed]
        if not live:
            return 0
        self.turns = [i for i in self.turns if i in live]
        if not self.turns:
            self.turns = live
            self.rng.shuffle(self.turns)
        return self.turns.pop()

    def add_puck(self):
        self.made += 1
        self.pucks.append(Puck(self.made, self.next_seat()))

    def launch(self, k):
        if self.pads[k.to].closed:
            k.to = self.next_seat()
        dx, dy = self.dirs[k.to]
        a = math.atan2(dy, dx) + self.rng.uniform(-0.3, 0.3)
        v = self.top * 0.42
        k.vx, k.vy = math.cos(a) * v, math.sin(a) * v
        self.say("serve", x=0, y=0)

    def say(self, k, **kw):
        """Straight to the big screen: a hit shouldn't re-send everything to the phones."""
        self.room.events.append({"k": k, **kw})

    # ---- flow ------------------------------------------------------------------
    def step(self, dt):
        for pad in self.pads:
            if not pad.p.connected:
                if not pad.closed:
                    pad.closed, self.dirty = True, True
                    pad.vx = pad.vy = 0.0
                pad.wait = BACK
            elif pad.closed:
                pad.wait -= dt
                if pad.wait <= 0:                    # back again: a moment to find their feet, then it opens
                    pad.closed, self.dirty = False, True
                    self.say("open", id=pad.p.id)
        if self.phase == "end":
            self.timer -= dt
            self.move_paddles(dt)
            if self.timer <= 0:
                self.done()
            return
        if len(self.here()) < 2:                     # nobody to play against: wait a little, then call it
            self.alone += dt
            if self.alone >= ALONE:
                self.done()
            return
        self.alone = 0.0
        if self.phase == "ready":
            self.timer -= dt
            self.move_paddles(dt)
            if self.timer <= 0:
                self.phase = "play"
                self.event("go")
            return
        self.clock -= dt
        if self.clock <= 0:
            self.phase, self.timer, self.clock = "end", WHISTLE, 0.0
            self.event("whistle")
            return
        if not self.rushed and self.clock <= RUSH:
            self.rushed = True
            self.event("rush")
        if len(self.pucks) < self.want():
            self.add_puck()
            self.event("extra", n=len(self.pucks))
        n = max(1, math.ceil(dt * 240 - 1e-9))       # small steps, so nothing can pass through anything
        self.think(dt)
        for _ in range(n):
            self.move_paddles(dt / n)
            for k in self.pucks:
                self.move_puck(k, dt / n)

    def done(self):
        if len(set(self.scores.values())) == 1:
            self.finish("Everyone ties!")
        else:
            self.finish_by_score()

    def move_paddles(self, dt):
        k = 1 - math.exp(-24 * dt)
        for pad in self.pads:
            if pad.closed:
                continue
            dx, dy = (pad.tx - pad.x) * k, (pad.ty - pad.y) * k
            d, most = math.hypot(dx, dy), PADDLE_SPEED * dt
            if d > most:
                dx, dy = dx / d * most, dy / d * most
            pad.x, pad.y, pad.vx, pad.vy = pad.x + dx, pad.y + dy, dx / dt, dy / dt

    def move_puck(self, k, dt):
        if k.hold > 0:
            k.hold -= dt
            if k.hold <= 0:
                self.launch(k)
            return
        for t in ("hit_t", "shot_t", "alone"):
            setattr(k, t, getattr(k, t) + dt)
        k.ghost, k.quiet = max(0.0, k.ghost - dt), max(0.0, k.quiet - dt)
        k.x += k.vx * dt
        k.y += k.vy * dt
        touching = False
        if k.ghost <= 0:
            for pad in self.pads:
                touching = self.meet(k, pad) or touching
        for w in self.walls:
            if self.bounce(k, w):
                return
        if touching:                                 # squashed against a wall: the paddle gives way
            for pad in self.pads:
                dx, dy = pad.x - k.x, pad.y - k.y
                d = math.hypot(dx, dy)
                if not pad.closed and 0 < d < PUCK + PADDLE - 0.01:
                    gap = PUCK + PADDLE - d
                    pad.x, pad.y = pad.x + dx / d * gap, pad.y + dy / d * gap
        v = math.hypot(k.vx, k.vy)
        if v > self.top:
            k.vx, k.vy = k.vx / v * self.top, k.vy / v * self.top
        elif v < FLOOR and not touching:
            a = math.atan2(k.vy, k.vx) if v > 1 else self.rng.uniform(0, math.tau)
            k.vx, k.vy = math.cos(a) * FLOOR, math.sin(a) * FLOOR
        elif v > FLOOR * 1.6:
            drag = math.exp(-0.16 * dt)
            k.vx, k.vy = k.vx * drag, k.vy * drag
        self.unstick(k, dt)

    def unstick(self, k, dt):
        if math.hypot(k.x - k.mark[0], k.y - k.mark[1]) > 60:
            k.mark, k.slow = (k.x, k.y), 0.0
        k.slow += dt                                 # how long it has been rattling about in one spot
        zone = max(range(len(self.dirs)), key=lambda i: self.dirs[i][0] * k.x + self.dirs[i][1] * k.y)
        k.stay = k.stay + dt if zone == k.zone else 0.0
        k.zone = zone
        if k.stay > HOGGED or k.alone > LONELY:
            self.say("again", x=round(k.x), y=round(k.y))
            k.serve(self.next_seat())
        elif k.slow > PINNED:                        # pinned down: it slips out towards the middle
            a = math.atan2(-k.y, -k.x) + self.rng.uniform(-0.5, 0.5)
            k.vx, k.vy, k.slow, k.ghost = math.cos(a) * 380, math.sin(a) * 380, 0.0, 0.35
            self.say("slip", x=round(k.x), y=round(k.y))

    def meet(self, k, pad):
        dx, dy = k.x - pad.x, k.y - pad.y
        if pad.closed or abs(dx) > PUCK + PADDLE or abs(dy) > PUCK + PADDLE:
            return False
        d = math.hypot(dx, dy)
        if d >= PUCK + PADDLE:
            return False
        nx, ny = (dx / d, dy / d) if d > 1e-6 else (pad.wall.nx, pad.wall.ny)
        k.x, k.y = pad.x + nx * (PUCK + PADDLE), pad.y + ny * (PUCK + PADDLE)
        closing = (pad.vx - k.vx) * nx + (pad.vy - k.vy) * ny
        if closing > 0:
            k.vx += 1.85 * closing * nx
            k.vy += 1.85 * closing * ny
            away = k.vx * nx + k.vy * ny
            if away < 230:                           # even a paddle standing still sends it back with some life
                k.vx, k.vy = k.vx + (230 - away) * nx, k.vy + (230 - away) * ny
        me = pad.p.id
        if k.by != me:
            k.shot, k.shot_t = k.by, k.hit_t
        k.by, k.hit_t, k.alone = me, 0.0, 0.0
        if closing > 60 and k.quiet <= 0:
            k.quiet = 0.09
            self.say("knock", id=me, p=round(min(closing, 2000)), x=round(k.x - nx * PUCK), y=round(k.y - ny * PUCK))
        return True

    def bounce(self, k, w):
        """Off a wall or a goalpost. True if it went in."""
        far, along = w.off(k.x, k.y)
        if far >= PUCK:
            return False
        if w.seat is not None and not self.pads[w.seat].closed and abs(along) < w.half:
            if far <= 0:
                self.goal(k, w.seat)
                return True
            for s in (-w.half, w.half):
                d = math.hypot(far, along - s)
                if 1e-6 < d < PUCK:
                    a, b = far / d, (along - s) / d
                    self.reflect(k, w.nx * a + w.tx * b, w.ny * a + w.ty * b, PUCK - d)
            return False
        self.reflect(k, w.nx, w.ny, PUCK - far)
        return False

    def reflect(self, k, nx, ny, gap):
        k.x, k.y = k.x + nx * gap, k.y + ny * gap
        v = k.vx * nx + k.vy * ny
        if v < 0:
            k.vx, k.vy = k.vx - 1.96 * v * nx, k.vy - 1.96 * v * ny
            if v < -90 and k.quiet <= 0:
                k.quiet = 0.09
                self.say("wall", p=round(-v), x=round(k.x - nx * PUCK), y=round(k.y - ny * PUCK))

    def goal(self, k, seat):
        loser = self.pads[seat].p
        by = k.by
        if by == loser.id and k.hit_t < 0.8 and k.shot_t < 4:
            by = k.shot                              # a save that dribbled in is still the shooter's goal
        by = by if by != loser.id and by in self.scores else None
        worth = 4 if self.rushed else 2
        if by is not None:
            self.scores[by] += worth
            self.buzz.append((by, "hit"))
        lost = min(1 if self.opt["cost"] else 0, self.scores[loser.id])
        self.scores[loser.id] -= lost
        self.buzz.append((loser.id, "out"))
        self.event("goal", id=loser.id, by=by, own=by is None and k.by == loser.id, v=worth if by is not None else 0,
                   lost=lost, x=round(k.x), y=round(k.y))
        k.serve(self.next_seat())

    # ---- people and bots -------------------------------------------------------
    def on_msg(self, p, d):
        if d["t"] != "m":
            return
        x, y = float(d["x"]), float(d["y"])
        if not (math.isfinite(x) and math.isfinite(y)) or abs(x) > 5000 or abs(y) > 5000:
            return
        pad = self.of[p.id]
        pad.tx, pad.ty = pad.clamp(x, y)

    def think(self, dt):
        """Bots: stand in the way, and hit whatever comes near."""
        for i, pad in enumerate(self.pads):
            if not pad.p.bot:
                continue
            pad.think -= dt
            if pad.think > 0:
                continue
            pad.think = self.rng.uniform(0.12, 0.3)
            w, live = pad.wall, [k for k in self.pucks if k.hold <= 0]
            k = min(live, key=lambda k: w.off(k.x + k.vx * 0.3, k.y + k.vy * 0.3)[0], default=None)
            depth, along = 85.0, 0.0
            if k:
                far, side = w.off(k.x + k.vx * 0.12, k.y + k.vy * 0.12)
                if k.zone == i and w.off(pad.x, pad.y)[0] + 15 < far < 300:   # swing through it, at an angle
                    tx, ty = k.x + k.vx * 0.12, k.y + k.vy * 0.12
                    dx, dy = tx - pad.x, ty - pad.y
                    d = math.hypot(dx, dy) or 1.0
                    pad.tx, pad.ty = pad.clamp(pad.x + dx / d * min(d + 40, 130), pad.y + dy / d * min(d + 40, 130))
                    continue
                along = max(-w.half, min(w.half, side * min(1.0, 110 / max(far, 60)) + self.rng.uniform(-60, 60)))
            pad.tx, pad.ty = pad.clamp(w.mx + w.nx * depth + w.tx * along, w.my + w.ny * depth + w.ty * along)

    # ---- views -----------------------------------------------------------------
    def screen(self):
        return {"phase": self.phase, "timer": max(0, math.ceil(self.timer)), "clock": max(0, math.ceil(self.clock)),
                "rush": self.rushed, "waiting": math.ceil(ALONE - self.alone) if self.alone > 0.5 else 0,
                "table": [[round(x), round(y)] for x, y in self.corners],
                "seats": [{"id": a.p.id, "g": [round(v, 3) for v in (a.wall.mx, a.wall.my, a.wall.nx, a.wall.ny)],
                           "h": round(a.wall.half), "x": round(a.x, 1), "y": round(a.y, 1), "shut": a.closed} for a in self.pads],
                "pucks": [{"no": k.no, "x": round(k.x, 1), "y": round(k.y, 1), "vx": round(k.vx), "vy": round(k.vy),
                           "by": k.by, "hold": round(max(0, k.hold), 2), "to": k.to} for k in self.pucks]}

    def phone(self, p):
        a = self.of[p.id]
        best = max(self.scores.values())
        return {"phase": self.phase, "timer": max(0, math.ceil(self.timer)), "clock": max(0, math.ceil(self.clock)),
                "rush": self.rushed, "waiting": self.alone > 0.5, "score": self.scores[p.id], "shut": a.closed,
                "place": 1 + sum(v > self.scores[p.id] for v in self.scores.values()), "of": len(self.ps), "lead": best,
                "table": [[round(x), round(y)] for x, y in self.corners],
                "g": [round(v, 3) for v in (a.wall.mx, a.wall.my, a.wall.nx, a.wall.ny)], "h": round(a.wall.half),
                "zone": [[round(v, 4) for v in q] for q in a.planes], "at": [round(a.tx), round(a.ty)]}
