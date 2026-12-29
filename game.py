"""Thin Ice: game rules and physics. No networking in here."""

import math
import random

# ---- Tuning knobs -------------------------------------------------------
WINS_TO_TAKE_MATCH = 5
MAX_PLAYERS = 8
START_RADIUS = 500.0      # size of the ice floe
MID_RADIUS = 120.0        # size once the main melt is over
MELT_DELAY = 4.0          # seconds before the ice starts melting
MELT_TIME = 38.0          # seconds from START_RADIUS to MID_RADIUS
FINAL_MELT_TIME = 14.0    # seconds from MID_RADIUS to nothing
MELT_PACE = {"slow": 1.7, "normal": 1.0, "fast": 0.55}     # stretches both melt times
PLAYER_RADIUS = 36.0
ACCEL = 1350.0
DRAG = {"grippy": 3.4, "normal": 2.1, "slippery": 1.4}     # lower = more slippery
DASH_SPEED = 720.0
DASH_COOLDOWN = 1.5
DASH_PUNCH = 330.0        # extra shove when you hit someone mid-dash
ITEM_EVERY = 6.0
MAX_ITEMS = 2
COUNTDOWN = 3.0
ROUND_END_PAUSE = 3.5
FORGET_AFTER = 12.0       # seconds before a disconnected player is dropped
# -------------------------------------------------------------------------

COLORS = ["#ff4d4d", "#ffc21a", "#8a5cff", "#20b15a", "#ff7ac8",
          "#ff8a1f", "#2457d6", "#7a4a2b"]
BOT_NAMES = ["Waddles", "Pebble", "Slushy", "Frostbite", "Flipper", "Kipper", "Blubber"]
ITEM_KINDS = ["big", "turbo", "blast"]


class Player:
    def __init__(self, pid, name, color, bot=False):
        self.id, self.name, self.color, self.bot = pid, name, color, bot
        self.connected = True
        self.gone = 0.0
        self.wins = self.kos = 0
        self.ix = self.iy = 0.0
        self.dash_req = 0.0
        self.in_round = self.alive = False
        self.place(0, 0)

    def place(self, x, y):
        self.x, self.y, self.vx, self.vy = x, y, 0.0, 0.0
        self.facing = math.atan2(-y, -x) if (x or y) else 0.0
        self.dash_cd = self.dash_t = self.big_t = self.turbo_t = self.dash_req = 0.0
        self.last_hit_by, self.last_hit_t = None, 0.0

    @property
    def r(self):
        return PLAYER_RADIUS * (1.55 if self.big_t > 0 else 1.0)

    @property
    def mass(self):
        return 2.6 if self.big_t > 0 else 1.0


class Game:
    def __init__(self, wins_needed=WINS_TO_TAKE_MATCH, seed=None):
        self.rng = random.Random(seed)
        self.wins_needed = self.wins_default = wins_needed
        self.opts = {}          # what the group changed in the lobby; the hub fills this in
        self.drag, self.melt_pace, self.power_ups = DRAG["normal"], 1.0, True
        self.players = {}
        self.next_id = 1
        self.phase = "lobby"
        self.timer = 0.0
        self.clock = 0.0
        self.radius = START_RADIUS
        self.items = []
        self.item_timer = ITEM_EVERY
        self.round = 0
        self.winner = None      # winner of the last round
        self.champion = None    # winner of the match
        self.events = []

    # ---- roster ----------------------------------------------------------
    def add_player(self, name, bot=False):
        if len(self.players) >= MAX_PLAYERS:
            if bot:
                return None
            spare = next((p for p in self.players.values() if p.bot), None)
            if spare is None:
                return None
            self.remove_player(spare.id)   # real people take a bot's seat
        used = {p.color for p in self.players.values()}
        color = next(c for c in COLORS if c not in used)
        p = Player(self.next_id, name, color, bot)
        self.next_id += 1
        self.players[p.id] = p
        self.events.append({"k": "join", "id": p.id})
        return p

    def add_bot(self):
        used = {p.name for p in self.players.values()}
        name = next((n for n in BOT_NAMES if n not in used), "Bot")
        return self.add_player(name, bot=True)

    def remove_bot(self):
        bots = [p for p in self.players.values() if p.bot]
        if bots:
            self.remove_player(bots[-1].id)

    def remove_player(self, pid):
        self.players.pop(pid, None)

    def ready_players(self):
        return [p for p in self.players.values() if p.connected]

    def alive(self):
        return [p for p in self.players.values() if p.alive]

    # ---- flow --------------------------------------------------------------
    def start_match(self):
        if self.phase not in ("lobby", "gameover") or len(self.ready_players()) < 2:
            return False
        for p in self.players.values():
            p.wins = p.kos = 0
        self.wins_needed = self.opts.get("wins", self.wins_default)
        self.drag = DRAG[self.opts.get("ice", "normal")]
        self.melt_pace = MELT_PACE[self.opts.get("melt", "normal")]
        self.power_ups = self.opts.get("items", True)
        self.round = 0
        self.champion = None
        self.start_round()
        return True

    def to_lobby(self):
        self.phase = "lobby"
        self.radius = START_RADIUS
        self.items = []
        self.winner = self.champion = None
        for p in self.players.values():
            p.alive = p.in_round = False
            p.wins = p.kos = 0

    def start_round(self):
        ready = self.ready_players()
        if len(ready) < 2:
            self.to_lobby()
            return
        for p in self.players.values():
            p.in_round = p.alive = False
        self.rng.shuffle(ready)
        spin = self.rng.random() * math.tau
        for i, p in enumerate(ready):
            a = spin + i * math.tau / len(ready)
            p.place(math.cos(a) * 310, math.sin(a) * 310)
            p.in_round = p.alive = True
        self.round += 1
        self.radius = START_RADIUS
        self.items, self.item_timer = [], ITEM_EVERY
        self.winner = None
        self.clock = 0.0
        self.phase, self.timer = "countdown", COUNTDOWN
        self.events.append({"k": "count"})

    def end_round(self, winner):
        self.winner = winner.id if winner else None
        if winner:
            winner.wins += 1
        self.events.append({"k": "roundend", "id": self.winner})
        if winner and winner.wins >= self.wins_needed:
            self.champion = winner.id
            self.phase = "gameover"
        else:
            self.phase, self.timer = "roundend", ROUND_END_PAUSE

    # ---- simulation ----------------------------------------------------------
    def forget(self, dt, keep=()):
        """Drop players whose phone has been away too long."""
        for p in list(self.players.values()):
            if p.bot or p.connected:
                continue
            p.gone += dt
            p.ix = p.iy = 0.0
            if p.gone > FORGET_AFTER and not p.alive and p.id not in keep:
                self.remove_player(p.id)

    def step(self, dt):
        self.forget(dt)
        if self.phase == "countdown":
            self.timer -= dt
            for p in self.alive():
                if p.ix or p.iy:
                    p.facing = math.atan2(p.iy, p.ix)
            if self.timer <= 0:
                self.phase = "playing"
                self.events.append({"k": "go"})
        elif self.phase == "playing":
            self.clock += dt
            self.melt()
            self.spawn_items(dt)
            self.move(dt)
            self.pick_up_items()
            self.check_falls()
            alive = self.alive()
            if len(alive) <= 1:
                self.end_round(alive[0] if alive else None)
        elif self.phase in ("roundend", "gameover"):
            self.move(dt)
            for p in self.alive():       # the winner can celebrate but not fall
                d = math.hypot(p.x, p.y)
                if d > self.radius:
                    k = self.radius / d
                    p.x, p.y = p.x * k, p.y * k
            if self.phase == "roundend":
                self.timer -= dt
                if self.timer <= 0:
                    self.start_round()

    def melt(self):
        t = (self.clock - MELT_DELAY) / self.melt_pace
        if t <= 0:
            self.radius = START_RADIUS
        elif t < MELT_TIME:
            self.radius = START_RADIUS + (MID_RADIUS - START_RADIUS) * t / MELT_TIME
        else:
            self.radius = max(0.0, MID_RADIUS * (1 - (t - MELT_TIME) / FINAL_MELT_TIME))

    def move(self, dt):
        alive = self.alive()
        for p in alive:
            if p.bot:
                self.think(p, alive, dt)
            for t in ("dash_cd", "dash_t", "big_t", "turbo_t", "dash_req", "last_hit_t"):
                setattr(p, t, max(0.0, getattr(p, t) - dt))
            acc = ACCEL * (1.45 if p.turbo_t > 0 else 1.0)
            p.vx += p.ix * acc * dt
            p.vy += p.iy * acc * dt
            if p.ix or p.iy:
                p.facing = math.atan2(p.iy, p.ix)
            if p.dash_req > 0 and p.dash_cd <= 0:
                p.vx += math.cos(p.facing) * DASH_SPEED
                p.vy += math.sin(p.facing) * DASH_SPEED
                p.dash_cd = DASH_COOLDOWN * (0.4 if p.turbo_t > 0 else 1.0)
                p.dash_t, p.dash_req = 0.3, 0.0
                self.events.append({"k": "dash", "id": p.id})
            k = math.exp(-self.drag * dt)
            p.vx *= k
            p.vy *= k
            p.x += p.vx * dt
            p.y += p.vy * dt
        for i, a in enumerate(alive):
            for b in alive[i + 1:]:
                self.collide(a, b)

    def collide(self, a, b):
        dx, dy = b.x - a.x, b.y - a.y
        d = math.hypot(dx, dy)
        gap = a.r + b.r - d
        if gap <= 0:
            return
        nx, ny = (dx / d, dy / d) if d > 1e-6 else (1.0, 0.0)
        total = a.mass + b.mass
        a.x -= nx * gap * b.mass / total
        a.y -= ny * gap * b.mass / total
        b.x += nx * gap * a.mass / total
        b.y += ny * gap * a.mass / total
        closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
        if closing <= 0:
            return
        j = 2.0 * closing * a.mass * b.mass / total   # fully bouncy
        to_b = j + (DASH_PUNCH if a.dash_t > 0 else 0)
        to_a = j + (DASH_PUNCH if b.dash_t > 0 else 0)
        a.vx -= nx * to_a / a.mass
        a.vy -= ny * to_a / a.mass
        b.vx += nx * to_b / b.mass
        b.vy += ny * to_b / b.mass
        a.dash_t = b.dash_t = 0.0
        a.last_hit_by, a.last_hit_t = b.id, 3.0
        b.last_hit_by, b.last_hit_t = a.id, 3.0
        if closing > 130:
            self.events.append({"k": "hit", "a": a.id, "b": b.id, "p": round(closing),
                                "x": round(a.x + nx * a.r), "y": round(a.y + ny * a.r)})

    def spawn_items(self, dt):
        self.items = [i for i in self.items if math.hypot(i["x"], i["y"]) < self.radius - 15]
        self.item_timer -= dt
        if self.item_timer <= 0 and self.power_ups:
            self.item_timer = ITEM_EVERY
            if len(self.items) < MAX_ITEMS and self.radius > 150:
                a = self.rng.random() * math.tau
                d = math.sqrt(self.rng.random()) * self.radius * 0.6
                self.items.append({"kind": self.rng.choice(ITEM_KINDS),
                                   "x": round(math.cos(a) * d), "y": round(math.sin(a) * d)})

    def pick_up_items(self):
        for item in list(self.items):
            for p in self.alive():
                if math.hypot(p.x - item["x"], p.y - item["y"]) < p.r + 24:
                    self.items.remove(item)
                    self.use_item(p, item["kind"])
                    break

    def use_item(self, p, kind):
        self.events.append({"k": "item", "id": p.id, "kind": kind,
                            "x": round(p.x), "y": round(p.y)})
        if kind == "big":
            p.big_t = 7.0
        elif kind == "turbo":
            p.turbo_t = 7.0
            p.dash_cd = 0.0
        else:
            for o in self.alive():
                d = math.hypot(o.x - p.x, o.y - p.y)
                if o is p or d > 330:
                    continue
                push = 950 * (1 - d / 480) / o.mass
                nx, ny = ((o.x - p.x) / d, (o.y - p.y) / d) if d > 1e-6 else (1.0, 0.0)
                o.vx += nx * push
                o.vy += ny * push
                o.last_hit_by, o.last_hit_t = p.id, 3.0

    def check_falls(self):
        fallen = [p for p in self.alive()
                  if math.hypot(p.x, p.y) > self.radius + p.r * 0.2]
        for p in fallen:
            p.alive = False
            by = self.players.get(p.last_hit_by) if p.last_hit_t > 0 else None
            if by:
                by.kos += 1
            self.events.append({"k": "splash", "id": p.id, "by": by.id if by else None,
                                "x": round(p.x), "y": round(p.y)})

    def think(self, p, alive, dt):
        """Bots: stay off the edge, otherwise charge the nearest rival."""
        if self.phase != "playing":
            p.ix = p.iy = 0.0
            return
        # Where will I be shortly?
        fx, fy = p.x + p.vx * 0.35, p.y + p.vy * 0.35
        if math.hypot(fx, fy) > self.radius * 0.78:
            tx, ty = -fx, -fy
        else:
            rivals = [o for o in alive if o is not p]
            if not rivals:
                p.ix = p.iy = 0.0
                return
            o = min(rivals, key=lambda o: math.hypot(o.x - p.x, o.y - p.y))
            tx, ty = o.x + o.vx * 0.15 - p.x, o.y + o.vy * 0.15 - p.y
            if math.hypot(tx, ty) < 190 and self.rng.random() < 1.6 * dt:
                p.dash_req = 0.1
        d = math.hypot(tx, ty) or 1.0
        p.ix, p.iy = tx / d * 0.8, ty / d * 0.8

    # ---- views ---------------------------------------------------------------
    def screen_state(self):
        return {
            "t": "s", "phase": self.phase, "timer": round(max(0, self.timer), 2),
            "R": round(self.radius, 1), "round": self.round, "target": self.wins_needed,
            "winner": self.winner, "champion": self.champion, "items": self.items,
            "ps": [{"id": p.id, "n": p.name, "c": p.color, "bot": p.bot, "on": p.connected,
                    "in": p.in_round, "a": p.alive, "w": p.wins, "ko": p.kos,
                    "x": round(p.x, 1), "y": round(p.y, 1),
                    "vx": round(p.vx), "vy": round(p.vy), "f": round(p.facing, 2),
                    "r": round(p.r), "d": p.dash_t > 0, "tb": p.turbo_t > 0}
                   for p in self.players.values()],
        }

    def phone_state(self, p):
        name = lambda pid: self.players[pid].name if pid in self.players else None
        return {
            "t": "me", "id": p.id, "phase": self.phase, "timer": round(max(0, self.timer), 1),
            "color": p.color, "name": p.name, "alive": p.alive, "in": p.in_round,
            "wins": p.wins, "kos": p.kos, "target": self.wins_needed,
            "cd": round(p.dash_cd, 2), "cdMax": DASH_COOLDOWN * (0.4 if p.turbo_t > 0 else 1),
            "count": len(self.ready_players()), "left": len(self.alive()),
            "won": self.winner == p.id, "winner": name(self.winner),
            "champ": self.champion == p.id, "champion": name(self.champion),
        }
