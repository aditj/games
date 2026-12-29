"""The hub: one group of players, many games."""

import importlib
import json
import pkgutil

from .base import Mode, resolve, setting


def _find():
    """Every Mode with an id in this folder, so adding a game is just adding a file."""
    found = {}
    for info in pkgutil.iter_modules(__path__):
        for m in vars(importlib.import_module(f"{__name__}.{info.name}")).values():
            if isinstance(m, type) and issubclass(m, Mode) and m.id:
                found[m.id] = m
    return dict(sorted(found.items(), key=lambda kv: (kv[1].order, kv[0])))


MODES = _find()
ICE = {"id": "ice", "icon": "🧊", "name": "Thin Ice", "tag": "Shove and survive", "min": 2,
       "how": "Shove everyone else into the sea. The ice is melting, so don't take all day.",
       "adult": False, "camera": False, "settings": []}


def ice_settings(wins):
    """`wins` is what the server was started with (--wins), so that is what "normal" means."""
    return [setting("wins", "Wins needed", sorted({3, 5, 7, 10, wins}), wins),
            setting("melt", "Melting", ("slow", "normal", "fast"), "normal"),
            setting("ice", "Ice", ("grippy", "normal", "slippery"), "normal"),
            setting("items", "Power-ups", (True, False), True)]


ICE["settings"] = ice_settings(5)
CATALOG = [ICE] + [m.card() for m in MODES.values()]
CARDS = {c["id"]: c for c in CATALOG}


def changes(game, chosen):
    """Only what differs from normal, so a new default (or --wins) isn't hidden by an old save."""
    settings = CARDS[game]["settings"]
    now = resolve(settings, chosen)
    return {s["key"]: now[s["key"]] for s in settings if now[s["key"]] != s["default"]}


class Hub:
    """`room` is the Thin Ice Game, which also owns the list of players."""

    def __init__(self, room, path=None):
        self.room, self.sel, self.active = room, "ice", None
        self.path = path            # where settings are remembered between runs
        self.adult = False          # 18+ games: off every time the server starts
        self.chosen = {}            # game id -> {setting: value}
        self.rev = 0                # goes up whenever the lobby's list of games changes
        ICE["settings"] = ice_settings(room.wins_needed)
        try:
            saved = json.loads(path.read_text()) if path else {}
            self.chosen = {g: changes(g, v) for g, v in saved.items() if g in CARDS}
        except (OSError, ValueError, AttributeError):
            pass

    # ---- settings --------------------------------------------------------------
    def catalog(self):
        """What the lobby shows, with each game's current settings in "values"."""
        return [{**c, "values": resolve(c["settings"], self.chosen.get(c["id"], {}))}
                for c in CATALOG if self.adult or not c["adult"]]

    def set_option(self, game, key, value):
        if not self.idle or game not in CARDS:
            return
        self.remember({**self.chosen, game: changes(game, {**self.chosen.get(game, {}), key: value})})

    def reset_options(self, game):
        if self.idle:
            self.remember({g: v for g, v in self.chosen.items() if g != game})

    def remember(self, chosen):
        self.chosen, self.rev = chosen, self.rev + 1
        if self.path:
            try:
                self.path.write_text(json.dumps(chosen, indent=1))
            except OSError:
                pass

    def set_adult(self, on):
        """Only the big screen may call this."""
        if self.idle:
            self.adult, self.rev = bool(on), self.rev + 1
            if not self.adult and CARDS[self.sel]["adult"]:
                self.sel = "ice"

    @property
    def idle(self):
        return self.active is None and self.room.phase == "lobby"

    def entrants(self):
        ready = self.room.ready_players()
        if self.active and self.active.motion:      # phones asleep in pockets still count
            ready = [p for p in self.room.players.values() if p.connected or p.id in self.active.ids]
        if self.sel != "ice" and not MODES[self.sel].bots_ok:
            ready = [p for p in ready if not p.bot]
        return ready

    def need(self):
        """Why the chosen game can't start yet ('' if it can)."""
        mode = MODES.get(self.sel)
        least = mode.min_players if mode else 2
        if len(self.entrants()) >= least:
            return ""
        who = "players" if not mode or mode.bots_ok else "real players"
        return f"Needs {least} {who if least > 1 else who[:-1]}"

    def select(self, game_id):
        if self.idle and any(game_id == c["id"] for c in self.catalog()):
            self.sel = game_id

    def start(self):
        if self.active and not self.active.over:
            return
        if not self.active and self.room.phase not in ("lobby", "gameover"):
            return
        if self.need():
            return
        self.room.opts = self.chosen.get(self.sel, {})
        if self.sel == "ice":
            self.room.start_match()
        else:
            self.room.to_lobby()
            self.active = MODES[self.sel](self.room, self.entrants())

    def to_lobby(self):
        self.active = None
        self.room.to_lobby()

    def step(self, dt):
        if self.active is None:
            self.room.step(dt)
            return
        self.room.forget(dt, keep=self.active.ids)
        if not self.active.over:
            self.active.step(dt)

    def on_msg(self, p, data):
        a = self.active
        if a and not a.over and p.id in a.ids:
            a.on_msg(p, data)

    def on_screen(self, who, data):
        if self.active and self.active.motion and not self.active.over:
            self.active.on_screen(who, data)

    def screen_gone(self, who):
        if self.active and self.active.motion:
            self.active.screen_gone(who)

    def screen_state(self):
        if self.active is None:
            return {**self.room.screen_state(), "mode": None, "sel": self.sel,
                    "need": self.need(), "count": len(self.entrants())}
        a = self.active
        return {"t": "s", "mode": a.id, "over": a.over, "result": a.result if a.over else None,
                "need": self.need(), "ps": a.roster(), **a.screen()}

    def phone_state(self, p):
        if self.active is None:
            return {**self.room.phone_state(p), "mode": None, "sel": self.sel,
                    "need": self.need(), "count": len(self.entrants())}
        a = self.active
        base = {"t": "me", "mode": a.id, "id": p.id, "name": p.name, "color": p.color,
                "in": p.id in a.ids, "over": a.over, "need": self.need(),
                "result": a.result if a.over else None}
        return {**base, **a.phone(p)} if base["in"] else base


__all__ = ["CARDS", "CATALOG", "MODES", "Hub", "Mode", "setting"]
