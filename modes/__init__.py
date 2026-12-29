"""The hub: one group of players, many games."""

import importlib
import json
import pkgutil
import random
import re

from .base import Mode, resolve, setting
from .judge import NEEDS, REST, Trial, key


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
# How each game sits in the lobby. A game can bring its own: `group` (quick, mind or draw), `best` (the number of
# people it's best with) and `steps` (three tiny things to know). Without them it still gets sensible ones.
MENU = {
    "ice": ("quick", (2, 8), ["Drag your thumb to slide", "Tap Dash to shove people", "Last one on the ice wins"]),
    "fuse": ("quick", (2, 8), ["The bomb lands on your phone", "Type a word with those letters", "Pass it on before it blows"]),
    "ship": ("quick", (2, 6), ["Read the order on your phone", "Shout it to the others", "Work your own controls when asked"]),
    "mafia": ("mind", (5, 8), ["Keep your phone secret", "At night, the Mafia picks someone", "By day, talk and vote someone out"]),
    "heist": ("mind", (3, 8), ["The guard watches the big screen", "Thieves watch their phones", "Steal the loot and don't get caught"]),
    "scribble": ("draw", (3, 8), ["One person draws a secret word", "Everyone else types guesses", "Faster guesses score more"]),
    "gallery": ("draw", (3, 8), ["Draw the silly title you get", "Make up fake titles for the others", "Vote for the real one"]),
    "bowl": ("move", (1, 8), ["Stand in front of the camera", "Swing your arm to bowl"]),
    "hurdle": ("move", (1, 8), ["Stand in front of the camera", "Jump the hurdles", "Duck under the signs"]),
    "dance": ("move", (1, 8), ["Stand in front of the camera", "Copy the glowing shape", "Hit it on the beat"]),
    "fruit": ("move", (1, 8), ["Stand in front of the camera", "Slice fruit with your hands", "Leave the bombs alone"]),
}


def place(card, mode=None):
    """Add what the lobby needs to a game's card."""
    group, best, steps = MENU.get(card["id"], ("mind", (card["min"], 8), []))
    group = "adult" if card["adult"] else "move" if card["camera"] else getattr(mode, "group", None) or group
    own = card.get("steps") or getattr(mode, "steps", None)
    if isinstance(own, (list, tuple)) and own and all(isinstance(x, str) for x in own):
        steps = own
    steps = steps or [x.strip(" .") for x in re.split(r"(?<=[.!?])\s+", card["how"]) if x.strip(" .")]
    return {**card, "group": group, "best": list(getattr(mode, "best", None) or best), "steps": list(steps)[:3],
            "bots": mode.bots_ok if mode else True}


CATALOG = [place(ICE)] + [place(m.card(), m) for m in MODES.values()]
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
        self.rng = random.Random()
        self.intro_time = 0         # seconds of "how to play" before a game somebody here hasn't seen
        self.intro = None           # seconds left of it, while it's up
        self.seen = {}              # game id -> players who've had it explained
        self.played = {}            # game id -> times played tonight
        self.after = None           # what we suggest playing next, once a game is over
        self.trial, self.rest = None, 0.0        # the Name Judge
        self.banned = set()         # names nobody may use again tonight
        CARDS["ice"]["settings"] = ice_settings(room.wins_needed)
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
        return self.active is None and self.room.phase == "lobby" and self.intro is None and not self.trial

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

    def good(self):
        """Games that suit the people here, least played first. Never 18+: those are always chosen by hand."""
        people = sum(p.connected and not p.bot for p in self.room.players.values())
        total = len(self.room.ready_players())
        if people < 2:                  # still arriving: show what a full room would see
            people = total = 5
        fits = [c for c in CATALOG if not c["adult"] and (total if c["bots"] else people) >= c["min"]
                and c["best"][0] <= people <= c["best"][1]]
        fits.sort(key=lambda c: self.played.get(c["id"], 0))
        talk, move = [c["id"] for c in fits if not c["camera"]], [c["id"] for c in fits if c["camera"]]
        n = 6 - min(len(move), 1 if len(talk) >= 5 else 6 - len(talk))
        return talk[:n] + move[:6 - n]

    def suggest(self):
        """Something else that suits us, from a different part of the menu if possible."""
        ids = [g for g in self.good() if g != self.sel and not CARDS[g]["camera"]] or \
              [g for g in self.good() if g != self.sel]
        if not ids:
            return None
        fewest = min(self.played.get(g, 0) for g in ids)
        ids = [g for g in ids if self.played.get(g, 0) == fewest]
        fresh = [g for g in ids if CARDS[g]["group"] != CARDS[self.sel]["group"]]
        return self.rng.choice(fresh or ids)

    def pick(self, game_id, go=False):
        """Choose a game ("any" lets us choose). With `go`, move straight on to it from the results."""
        if go and self.finished:
            if not any(game_id == c["id"] for c in self.catalog()):
                return
            self.to_lobby()
            self.select(game_id)
            self.start()
        elif self.idle:
            self.select(self.suggest() if game_id == "any" else game_id)

    @property
    def finished(self):
        return self.active.over if self.active else self.room.phase == "gameover"

    def start(self):
        """Start the chosen game, or skip the rest of "how to play" if that's what is up."""
        if self.trial:
            return
        if self.intro is not None:
            if self.intro_time - self.intro > 0.8:      # two people tapping Start together isn't a skip
                self.launch()
            return
        if not self.idle and not self.finished:
            return
        if self.need():
            return
        people = {p.id for p in self.entrants() if not p.bot}
        if self.intro_time and people - self.seen.get(self.sel, set()):
            self.to_lobby()
            self.intro = self.intro_time
        else:
            self.launch()

    def launch(self):
        self.intro, self.after = None, None
        if self.need():                                 # somebody left while we were explaining
            return
        self.seen.setdefault(self.sel, set()).update(p.id for p in self.entrants())
        self.played[self.sel] = self.played.get(self.sel, 0) + 1
        self.room.opts = self.chosen.get(self.sel, {})
        if self.sel == "ice":
            self.room.start_match()
        else:
            self.room.to_lobby()
            self.active = MODES[self.sel](self.room, self.entrants())

    def to_lobby(self):
        self.active = self.intro = self.trial = self.after = None
        self.room.to_lobby()

    # ---- the Name Judge ----------------------------------------------------------
    def no_trial(self):
        """Why there can't be a trial now ('' if there can)."""
        if len(Trial.suspects(self.room)) < NEEDS:
            return f"Needs {NEEDS} people"
        return "The judge is on a break" if self.rest > 0 else ""

    def start_trial(self):
        if self.idle and not self.no_trial():
            self.trial, self.rest = Trial(self.room, self.rng), REST
            self.room.events.append({"k": "trial"})

    def name_ok(self, name):
        return key(name) not in self.banned

    def step(self, dt):
        if self.active is None:
            self.room.step(dt)
            if self.intro is not None:
                self.intro -= dt
                if self.intro <= 0 or self.need():
                    self.launch()
            if self.trial:
                loser = self.trial.step(dt)
                if loser:
                    self.banned.add(key(loser.name))
                    self.room.kicks.append((loser.id, self.trial.out["line"]))
                if self.trial.over:
                    self.trial = None
            else:
                self.rest = max(0.0, self.rest - dt)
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

    def lobby_state(self):
        """What both kinds of screen need to know outside a game."""
        if self.room.phase == "gameover" and not self.after:
            self.after = self.suggest()
        return {"mode": None, "sel": self.sel, "need": self.need(), "count": len(self.entrants()),
                "people": len(Trial.suspects(self.room)), "total": len(self.room.ready_players()),
                "good": self.good() if self.room.phase == "lobby" else [],
                "intro": None if self.intro is None else {"left": round(max(0, self.intro), 1), "of": self.intro_time},
                "court": self.no_trial(), "next": self.after}

    def result(self):
        if not self.active.over:
            return None
        self.after = self.after or self.suggest()
        return {**self.active.result, "next": self.after}

    def screen_state(self):
        if self.active is None:
            return {**self.room.screen_state(), **self.lobby_state(), "trial": self.trial and self.trial.screen()}
        a = self.active
        return {"t": "s", "mode": a.id, "over": a.over, "result": self.result(),
                "need": self.need(), "ps": a.roster(), **a.screen()}

    def phone_state(self, p):
        if self.active is None:
            return {**self.room.phone_state(p), **self.lobby_state(), "trial": self.trial and self.trial.phone(p)}
        a = self.active
        base = {"t": "me", "mode": a.id, "id": p.id, "name": p.name, "color": p.color,
                "in": p.id in a.ids, "over": a.over, "need": self.need(), "result": self.result()}
        return {**base, **a.phone(p)} if base["in"] else base


__all__ = ["CARDS", "CATALOG", "MODES", "Hub", "Mode", "setting"]
