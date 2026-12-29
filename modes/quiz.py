"""Hot Seat: a quiz show about the people in the room.

Everyone first answers a few questions about themselves (and can write their own). Then each answer becomes a
question for everybody else. Nothing that gives an answer away leaves the server before the "reveal" phase.

Who scores, besides the guessers:
- "In the chair" questions (choice, number, live): the person scores when friends get it RIGHT, so honesty pays.
- "Sneaky" questions (their own question, "who said this?"): they score for each friend FOOLED, but nothing if
  everybody was. That rewards good fake answers without rewarding a lie, or a question nobody could ever get.
"""

import re
import unicodedata

from . import quiz_prompts as Q
from .base import Mode, setting

HUSH, REVEAL, VOID, BET, AWARD = 1.6, 6.5, 3.2, 14.0, 4.2
LINE_STEP, LINE_HOLD = 2.4, 6.0      # the final: seconds per answer revealed, then the scores
LAST_ONE = 30.0                       # once only one person is still writing
STAKES = (0, 1000, 2000)
ANSWER_LEN, QUESTION_LEN = 40, 90
SNEAKY = ("own", "who")
HUES = {"#ff4d4d": "red", "#ffc21a": "yellow", "#8a5cff": "purple", "#20b15a": "green", "#ff7ac8": "pink",
        "#ff8a1f": "orange", "#2457d6": "blue", "#7a4a2b": "brown"}
# Not a swearing filter, friends swear. Only words that would sour the room on a big screen.
FOUL = re.compile(r"(nigg|fagg?ot|\bfag\b|\bcunt|\bkike|\bpaki\b|\btrann(y|ies)|\bretard|\bspic\b|\bchink|\brapist|\brape\b|hitler|\bnazi)")
LEET = str.maketrans("0134578@$!", "oieastbasi")
WORDS = dict(zip("zero one two three four five six seven eight nine ten".split(), map(str, range(11))))


def foul(s):
    s = unicodedata.normalize("NFKC", str(s)).lower()
    return bool(FOUL.search(s) or FOUL.search(s.translate(LEET)))


def tidy(s, limit=ANSWER_LEN):
    """Every typed answer in the same style, so nobody's typing gives them (or the right answer) away."""
    s = unicodedata.normalize("NFKC", str(s))
    marks, out = 0, []
    for c in s.replace("’", "'").replace("‘", "'"):
        kind = unicodedata.category(c)
        marks = marks + 1 if kind == "Mn" else 0
        if c.isspace():
            out.append(" ")
        elif kind[0] != "C" and kind not in ("So", "Sk") and marks < 3:
            out.append(c)
    s = " ".join("".join(out).split()).strip(" .,;:!\"“”'`*_-~").lower()[:limit].strip()
    s = re.sub(r"\bi\b", "I", s)
    return s[:1].upper() + s[1:]


def key(s):
    """Two answers with the same key look the same to a player."""
    words = re.findall(r"[^\W_]+", tidy(s, 200).lower().replace("'", ""))
    words = [WORDS.get(w, w) for w in words]
    return "".join([w for w in words if w not in ("a", "an", "the", "my", "some")] or words)


def tidy_question(s):
    s = " ".join("".join(c if unicodedata.category(c)[0] != "C" or c.isspace() else "" for c in str(s)).split())
    s = s[:QUESTION_LEN].rstrip(" .,;:!?")
    return s[:1].upper() + s[1:] + "?" if any(c.isalnum() for c in s) else ""


def near_numbers(truth, rng):
    """Wrong answers for "7 years": the same words with other believable numbers."""
    m = re.search(r"\d{1,6}", truth)
    if not m:
        return []
    v = int(m[0])
    if 1900 <= v <= 2100:
        near = [v + d for d in range(-7, 8) if d]
    elif v <= 30:
        near = [v + d for d in range(-6, 9) if d and v + d > 0]
    else:
        unit = 10 ** max(0, len(str(v)) - 2)
        near = [round(v * f / unit) * unit for f in (0.4, 0.55, 0.7, 0.8, 1.25, 1.4, 1.7, 2)]
    near = [n for n in dict.fromkeys(near) if n != v]
    rng.shuffle(near)
    return [truth[:m.start()] + str(n) + truth[m.end():] for n in near]


def decoys(question, truth, have, n, rng):
    """`n` wrong answers that differ from the truth and from what's already there."""
    q = key(question)
    pool = next((list(r[1:]) for r in Q.STARTERS if key(r[0]) == q), [])
    rng.shuffle(pool)
    first = (question.lower().split() or ["what"])[0].strip("'’s")
    spare = Q.SPARE["yes" if first in "am are is do did does have has can could would will was were".split()
                    or key(truth) in ("yes", "no") else first if first in Q.SPARE else "what"][:]
    if spare[0] != "Yes":
        rng.shuffle(spare)
    taken, out = {key(truth), *map(key, have)}, []
    for w in near_numbers(truth, rng) + pool + spare + Q.SPARE["what"]:
        if len(out) >= n:
            break
        if key(w) not in taken:
            taken.add(key(w))
            out.append(tidy(w))
    return out


def full_own(v, rng):
    """A home-made question, ready to play: question, truth and 2 or 3 different wrong answers. None if hopeless."""
    v = v if isinstance(v, dict) else {}
    q, a = tidy_question(v.get("q") or ""), tidy(v.get("a") or "")
    if not q or not key(a) or foul(q) or foul(a):
        return None
    wrong, taken = [], {key(a)}
    for w in clean_list(v.get("w")):
        w = tidy(w)
        if key(w) and key(w) not in taken and not foul(w):
            taken.add(key(w))
            wrong.append(w)
    return {"q": q, "a": a, "w": wrong + decoys(q, a, wrong, 2 - len(wrong), rng)}


def clean_list(w):
    return [str(x or "")[:80] for x in w[:3]] if isinstance(w, list) else []


class Round:
    def __init__(self, kind, sub=None, **kw):
        self.kind, self.sub = kind, sub
        self.q, self.quote, self.opts, self.right = "", "", [], None
        self.lo = self.hi = 0
        self.unit = ""
        self.tried = False         # already put off once because they were away
        self.__dict__.update(kw)


class Quiz(Mode):
    id, icon, name, tag = "quiz", "🪑", "Hot Seat", "How well d'you know us?"
    order = 25
    how = "Answer a few questions about yourself, and write your own. Then everyone races to guess each other's answers."
    min_players = 3
    group, best = "mind", (4, 6)
    steps = ["Answer questions about yourself", "Guess what your friends said, fast", "Match every answer in the final"]
    bots_ok = False
    phone_every = 15
    SETTINGS = (
        setting("per", "Questions about each person", (1, 2, 3, 4), 3),
        setting("time", "Time to answer", (10, 15, 20, 30), 20, "s"),
        setting("write", "Writing time at the start", (60, 90, 120, 180, 240), 120, "s"),
        setting("own", "Write your own question", (True, False), True),
        setting("bets", "Bet points on the final", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.seen = room.__dict__.setdefault("quiz_seen", set())   # so a second game asks new things
        self.items = {p.id: self.papers(i) for i, p in enumerate(self.ps)}
        both = [self.take(Q.ALL) for _ in range(1 if self.opt["per"] < 3 else 2)]
        last = self.take(Q.FINAL)
        for mine in self.items.values():
            mine[2:2] = [self.item("all", r) for r in both]
            mine.append(self.item("final", last))
            mine.sort(key=lambda it: it["kind"] == "own")         # the long one comes last
            for k, it in enumerate(mine):
                it["k"] = k
        self.at = {p.id: 0 for p in self.ps}                       # which question they're writing
        self.notes = {p.id: "" for p in self.ps}
        self.fills = {p.id: {"n": 0, "w": []} for p in self.ps}
        self.last_q = last[0]
        self.phase, self.timer, self.span = "write", float(self.opt["write"]), float(self.opt["write"])
        self.n = self.total = 0
        self.cur, self.queue = None, []
        self.locks, self.bets, self.part = {}, {}, {}
        self.res = {}
        self.streak = {p.id: 0 for p in self.ps}
        self.log = []              # (guesser, subject, kind, right, seconds)
        self.fooled = {p.id: 0 for p in self.ps}
        self.best = dict(self.streak)
        self.line, self.shown = [], 0
        self.awards, self.aw = [], 0

    # ---- people ------------------------------------------------------------
    def here(self):
        """Kicked players keep `connected`, so check they're still in the room as well."""
        return [p for p in self.ps if p.connected and self.room.players.get(p.id) is p]

    def is_here(self, p):
        return any(p is x for x in self.here())

    def label(self, p):
        """Their name, unless it's one we'd rather not print in 5-inch letters."""
        return f"The one in {HUES.get(p.color, 'the corner')}" if foul(p.name) else p.name

    @staticmethod
    def unsigned(p, text):
        """Their answer without their own name in it."""
        return re.sub(rf"\b{re.escape(p.name)}\b", "(me)", text, flags=re.I) if len(p.name) > 2 else text

    def by_id(self, pid):
        return next(p for p in self.ps if p.id == pid)

    # ---- writing -----------------------------------------------------------
    def take(self, bank):
        fresh = [r for r in bank if r[0] not in self.seen]
        if not fresh:
            self.seen -= {r[0] for r in bank}
            used = {it["row"][0] for mine in getattr(self, "items", {}).values() for it in mine if it["row"]}
            fresh = [r for r in bank if r[0] not in used] or bank
        row = self.rng.choice(fresh)
        self.seen.add(row[0])
        return row

    @staticmethod
    def item(kind, row):
        return {"kind": kind, "row": row, "v": None, "st": "", "draft": None}

    def papers(self, seat):
        """The questions one person answers about themselves; one round each."""
        per, taps = self.opt["per"], ["choice", "number"] if seat % 2 else ["number", "choice"]
        if self.opt["own"]:
            kinds = [["own"], ["own", ("text", "choice", "number")[seat % 3]], ["own", "text", taps[0]],
                     ["own", "text", *taps]][per - 1]
        else:
            kinds = [[("choice", "text", "number")[seat % 3]], ["text", taps[0]], ["text", *taps],
                     ["text", *taps, "choice"]][per - 1]
        bank = {"choice": Q.CHOICE, "number": Q.NUMBER, "text": Q.TEXT}
        easy_first = sorted(kinds, key=("choice", "number", "text", "own").index)
        return [self.item(k, self.take(bank[k]) if k != "own" else None) for k in easy_first]

    def check(self, it, v):
        """The stored form of an answer, or a string saying what's wrong with it."""
        kind = it["kind"]
        if kind in ("choice", "all"):
            i = int(v)
            return {"v": i} if 0 <= i < 4 else "Pick one of the four."
        if kind == "number":
            return {"v": min(int(it["row"][3]), max(int(it["row"][2]), int(v)))}
        if kind == "own":
            v = v if isinstance(v, dict) else {}
            if not tidy_question(v.get("q") or ""):
                return "Write a question first, or tap an idea."
            if not key(v.get("a") or ""):
                return "Add the true answer."
            words = [str(v.get("q")), str(v.get("a")), *clean_list(v.get("w"))]
            if any(map(foul, words)):
                return "Keep it friendly. Try different words."
            keys = [key(w) for w in (v["a"], *clean_list(v.get("w"))) if key(w)]
            if len(set(keys)) < len(keys):
                return "Two of those answers look the same. Change one."
            made = full_own(v, self.rng)          # tidying can turn odd spelling into something it won't accept
            return {"v": made} if made else "Keep it friendly. Try different words."
        if not isinstance(v, str) or not key(v):
            return "Type a few letters first."
        return "Keep it friendly. Try different words." if foul(v) or foul(tidy(v)) else {"v": tidy(v)}

    def write(self, p, d):
        kind, mine, at = d["t"], self.items[p.id], self.at[p.id]
        if kind == "back":
            self.at[p.id], self.notes[p.id], self.dirty = max(0, at - 1), "", True
            return
        if at >= len(mine) or int(d["k"]) != at:
            return
        it = mine[at]
        if kind == "draft":
            v = d["v"]
            if not self.notes[p.id].startswith("Everyone"):
                self.notes[p.id] = ""              # they're fixing it
            if it["kind"] == "own":
                it["draft"] = {"q": str(v.get("q") or "")[:QUESTION_LEN], "a": str(v.get("a") or "")[:ANSWER_LEN],
                               "w": [w[:ANSWER_LEN] for w in clean_list(v.get("w"))], "s": min(2, max(0, int(v.get("s") or 0)))} if isinstance(v, dict) else None
            elif it["kind"] in ("text", "final") and isinstance(v, str):
                it["draft"] = v[:ANSWER_LEN]
            elif it["kind"] == "number":
                it["draft"] = min(int(it["row"][3]), max(int(it["row"][2]), int(v)))
        elif kind == "ans":
            got = self.check(it, d["v"])
            if isinstance(got, str):
                self.notes[p.id] = got
            else:
                it.update(got, st="ok", draft=None)
                self.move_on(p)
            self.dirty = True
        elif kind == "skip":
            it.update(v=None, st="skip", draft=None)
            self.move_on(p)
            self.dirty = True
        elif kind == "swap" and it["kind"] in ("choice", "number", "text"):
            it.update(row=self.take({"choice": Q.CHOICE, "number": Q.NUMBER, "text": Q.TEXT}[it["kind"]]),
                      v=None, st="", draft=None)
            self.notes[p.id], self.dirty = "", True
        elif kind == "fill" and it["kind"] == "own":
            have = [w for w in clean_list(d.get("w")) if key(w)]
            w = decoys(str(d.get("q") or "")[:QUESTION_LEN], tidy(d.get("a") or ""), have, 3 - len(have), self.rng)
            self.fills[p.id] = {"n": self.fills[p.id]["n"] + 1, "w": w}
            self.dirty = True

    def move_on(self, p):
        self.at[p.id] += 1
        self.notes[p.id] = ""
        if self.at[p.id] == len(self.items[p.id]):
            self.event("done", id=p.id)

    def writing(self):
        return [p for p in self.here() if self.at[p.id] < len(self.items[p.id])]

    def collect(self):
        """Time's up: half-typed answers count, and the questions get their running order."""
        rounds = []
        for p in self.ps:
            for it in self.items[p.id]:
                if it["st"] == "" and it["draft"] is not None:
                    if it["kind"] == "own":
                        v = full_own(it["draft"], self.rng)
                        it.update(v=v, st="ok" if v else "")
                    elif it["kind"] in ("text", "final") and key(it["draft"]) and not foul(it["draft"]) \
                            and not foul(tidy(it["draft"])):
                        it.update(v=tidy(it["draft"]), st="ok")
                r = self.make_round(p, it)
                if r:
                    rounds.append(r)
        group = []
        for it in self.items[self.ps[0].id]:
            if it["kind"] == "all":
                r = self.group_round(it["row"])
                if r:
                    group.append(r)
        self.queue = self.running_order(rounds, group)
        self.total = len(self.queue)
        self.line = self.line_up()
        self.next_round()

    def make_round(self, p, it):
        kind, row, v = it["kind"], it["row"], it["v"]
        if it["st"] == "skip" or kind in ("all", "final"):
            return None
        if it["st"] == "":            # never answered: they answer live, in the chair, while everyone guesses
            row = self.take(Q.CHOICE)
            return Round("live", p, row=row, opts=row[2:])
        if kind == "own":
            opts = [v["a"], *v["w"]]
            self.rng.shuffle(opts)
            return Round("own", p, q=v["q"], opts=opts, right=opts.index(v["a"]))
        if kind == "choice":
            order = [0, 1, 2, 3]
            self.rng.shuffle(order)
            return Round("choice", p, row=row, opts=[row[2 + i] for i in order], right=order.index(v))
        if kind == "number":
            return Round("number", p, row=row, lo=int(row[2]), hi=int(row[3]), unit=row[4], right=v)
        return Round("who", p, q=row[0], quote=self.unsigned(p, v), right=p.id)

    def group_round(self, row):
        said = {}
        for p in self.ps:
            it = next(it for it in self.items[p.id] if it["row"] is row)
            if it["st"] == "ok":
                said.setdefault(it["v"], []).append(p.id)
        n = sum(map(len, said.values()))
        if n < 3:
            return None
        pairs = [i for i, who in said.items() if len(who) == 2]
        if pairs and len(self.ps) > 3:          # with three players the odd one out would know the answer
            i = self.rng.choice(pairs)
            return Round("pair", q=row[0], quote=row[1 + i], right=sorted(said[i]))
        i = max(said, key=lambda i: (len(said[i]), self.rng.random()))
        return Round("count", q=row[0], quote=row[1 + i], right=len(said[i]), lo=1, hi=n)

    def running_order(self, rounds, group):
        """Nobody twice in a row, types mixed, an easy one first, home-made questions later."""
        self.rng.shuffle(rounds)
        out, left = [], rounds[:]
        while left:
            prev, early = out[-1] if out else None, len(out) < len(rounds) * 0.35

            def cost(r):
                waiting = sum(x.sub is r.sub for x in left)
                return (9 * (prev is not None and prev.sub is r.sub) + 4 * (prev is not None and prev.kind == r.kind)
                        + 3 * (early and r.kind == "own") + 6 * (prev is None and r.kind not in ("choice", "live"))
                        - 1.5 * waiting)
            r = min(left, key=cost)
            left.remove(r)
            out.append(r)
        for i, r in enumerate(group):
            out.insert(min(len(out), round((len(out) + 1) * (i + 1) / (len(group) + 1))), r)
        return out

    # ---- rounds ------------------------------------------------------------
    def next_round(self):
        self.locks, self.res, self.part = {}, {}, {}
        while self.queue:
            r = self.queue.pop(0)
            if r.sub and not self.is_here(r.sub):
                if r.tried:
                    self.total -= 1
                else:                       # their phone is away: ask about them later instead
                    r.tried = True
                    self.queue.append(r)
                continue
            self.cur = r
            if hasattr(r, "row"):
                r.q = r.row[1].replace("{x}", self.label(r.sub))
            self.n += 1
            self.go("ask", min(5.5, 2.4 + len(r.q + r.quote) / 32))
            self.event("ask")
            return
        self.cur = None
        self.start_final()

    def go(self, phase, secs):
        self.phase, self.timer, self.span, self.dirty = phase, secs, secs, True

    def guessers(self):
        return [p for p in self.ps if self.cur and p is not self.cur.sub]

    def valid(self, p, v):
        """A guess in its stored form, or None."""
        r = self.cur
        if r.kind in ("choice", "own", "live"):
            return int(v) if 0 <= int(v) < len(r.opts) else None
        if r.kind in ("number", "count"):
            return min(r.hi, max(r.lo, int(v)))
        ids = {q.id for q in self.ps if q is not p}
        if r.kind == "who":
            return int(v) if int(v) in ids else None
        v = sorted({int(x) for x in v[:8]})
        return v if set(v) <= ids and len(v) == (1 if p.id in r.right else 2) else None

    def lock(self, p, d):
        r = self.cur
        if self.phase != "open" or int(d["r"]) != self.n or p.id in self.locks:
            return
        if p is r.sub and r.kind not in ("live", "who"):
            return
        v = self.valid(p, d["v"])
        if v is None:
            return
        self.locks[p.id] = (v, max(0.0, self.timer) / self.span)
        if p is r.sub and r.kind == "live":
            r.right = v
        self.event("lock", id=p.id)

    def everyone_in(self):
        need = [p for p in self.here() if p is not self.cur.sub or self.cur.kind in ("live", "who")]
        return need and all(p.id in self.locks for p in need)

    def score(self):
        """Work out the round and show it."""
        r, picks = self.cur, {pid: v for pid, (v, _) in self.locks.items() if not self.cur.sub or pid != self.cur.sub.id}
        void = r.right is None
        gain, good = {}, []
        if not void:
            gaps = sorted({abs(v - r.right) for v in picks.values()}) if r.kind == "number" else []
            for p in self.guessers():
                v, speed = picks.get(p.id), self.locks.get(p.id, (0, 0))[1]
                pts, state = 0, "miss"                       # hit, half (streak survives) or miss
                if v is None:
                    pass
                elif r.kind == "number":
                    rank = gaps.index(abs(v - r.right))
                    pts = (800, 400, 200)[rank] if rank < 3 else 0
                    pts += 200 if v == r.right else 0
                    state = "hit" if rank == 0 else "half"
                elif r.kind == "pair":
                    n = len(set(v) & set(r.right))
                    state = "hit" if n == len(v) else "half" if n else "miss"
                    pts = 250 if state == "half" else 0
                elif v == r.right:
                    state = "hit"
                if state == "hit":
                    if r.kind != "number":
                        pts = 500 + round(500 * speed / 10) * 10
                    pts += min(300, 100 * self.streak[p.id])
                    self.streak[p.id] += 1
                    self.best[p.id] = max(self.best[p.id], self.streak[p.id])
                    good.append(p.id)
                elif state == "miss":
                    self.streak[p.id] = 0
                gain[p.id] = pts
                if v is not None:
                    self.log.append((p.id, r.sub.id if r.sub else None, r.kind, state == "hit", self.span * (1 - speed)))
            if r.sub and picks:
                hits = len(good)
                share = (len(picks) - hits if hits else 0) if r.kind in SNEAKY else hits
                gain[r.sub.id] = round(600 * share / len(self.guessers()) / 10) * 10
                if r.kind in SNEAKY:
                    self.fooled[r.sub.id] += len(picks) - hits
        for pid, g in gain.items():
            self.scores[pid] += g
        self.res = {"void": void, "right": None if void else r.right, "gain": gain, "good": good, "picks": picks,
                    "sub": r.sub.id if r.sub else None, "say": self.quip(r, void, len(good), len(picks))}
        self.go("reveal", VOID if void else REVEAL + (1 if r.kind in ("number", "own") else 0))
        self.event("reveal", ok=bool(good), void=void)

    def quip(self, r, void, hits, n):
        who = self.label(r.sub) if r.sub else ""
        if void:
            return f"{who} kept that one quiet. No points either way."
        if not n:
            return "Not one guess. Is everyone all right?"
        if r.kind == "number":
            return self.rng.choice(["Bang on!", "Exactly right. Suspicious."]) if any(
                v == r.right for i, (v, _) in self.locks.items() if i != r.sub.id) else "Closest guess takes it."
        if r.kind == "pair":
            return "Great minds. Or at least two of them." if hits else "Nobody spotted the twins."
        if r.kind == "count":
            return "Somebody has been paying attention." if hits else "None of us know us at all."
        if r.kind in SNEAKY:
            return (f"{who} fooled everyone, so {who} gets nothing. Too good." if not hits else
                    f"Nobody fell for it. {who} is easy to read." if hits == n else
                    f"{who} fooled {n - hits} of you and gets paid for it.")
        return (f"Everybody knew. {who} is an open book." if hits == n else
                f"Nobody knew. Who even is {who}?" if not hits else
                f"{hits} of {n} know {who} properly.")

    # ---- the final -----------------------------------------------------------
    def line_up(self):
        """Up to five answers to match with their writers. Same answers are merged."""
        cards = {}
        for p in self.ps:
            it = next(i for i in self.items[p.id] if i["kind"] == "final")
            if it["st"] == "ok":
                w = self.unsigned(p, it["v"])
                cards.setdefault(key(w), {"w": w, "by": []})["by"].append(p.id)
        cards = list(cards.values())
        self.rng.shuffle(cards)
        return cards[:5] if len(cards) > 1 else []

    def start_final(self):
        if not self.line:
            self.start_awards()
        elif self.opt["bets"]:
            self.go("bet", BET)
            self.event("final")
        else:
            self.open_final()

    def open_final(self):
        self.locks, self.part = {}, {}
        self.go("match", 25.0 + self.opt["time"])
        self.event("final")

    def cards_for(self, p):
        """Which answers this person has to match: all but their own."""
        return [i for i, c in enumerate(self.line) if p.id not in c["by"]]

    def match(self, p, d):
        if p.id in self.locks or not isinstance(d["v"], dict):
            return
        cards, ids, out = self.cards_for(p), {q.id for q in self.ps if q is not p}, {}
        for i, pid in list(d["v"].items())[:8]:
            i, pid = int(i), int(pid)
            if i in cards and pid in ids and pid not in out.values():
                out[i] = pid
        self.part[p.id], self.dirty = out, True
        if d["t"] == "match" and len(out) == len(cards):
            self.locks[p.id] = (out, 0)
            self.event("lock", id=p.id)

    def score_final(self):
        gain, right, won = {}, {}, {}
        for p in self.ps:
            cards, mine = self.cards_for(p), self.part.get(p.id, {})
            hits = sum(mine.get(i) in self.line[i]["by"] for i in cards)
            bet = min(self.bets.get(p.id, 0), self.scores[p.id]) if hits * 2 < len(cards) else self.bets.get(p.id, 0)
            won[p.id] = bool(cards) and hits * 2 >= len(cards)
            base = round(1000 * hits / len(cards) / 10) * 10 if cards else 0
            right[p.id] = [hits, len(cards)]
            gain[p.id] = base + (bet if won[p.id] else -bet)
            for i in cards:
                if mine.get(i) is not None:
                    for by in self.line[i]["by"]:
                        self.log.append((p.id, by, "final", mine[i] in self.line[i]["by"], None))
        for pid, g in gain.items():
            self.scores[pid] = max(0, self.scores[pid] + g)
        self.res = {"gain": gain, "hits": right, "good": [i for i, w in won.items() if w], "bets": dict(self.bets), "won": won}
        self.event("tally")

    # ---- awards --------------------------------------------------------------
    def start_awards(self):
        self.awards = self.make_awards()
        self.aw = 0
        if not self.awards:
            self.wrap_up()
            return
        self.go("awards", AWARD)
        self.event("award")

    def make_awards(self):
        """Up to four prizes, all kind, for different people where possible."""
        name, found = lambda pid: self.label(self.by_id(pid)), []
        pairs, asked, quick = {}, {}, {}
        for who, sub, kind, ok, secs in self.log:
            if sub is not None:
                a = pairs.setdefault((who, sub), [0, 0])
                a[0] += ok
                a[1] += 1
                if kind != "final":
                    b = asked.setdefault(sub, [0, 0])
                    b[0] += ok
                    b[1] += 1
            if ok and secs is not None and kind != "number":
                quick.setdefault(who, []).append(secs)
        if pairs:
            (a, b), (ok, n) = max(pairs.items(), key=lambda kv: (kv[1][0], kv[1][0] / kv[1][1]))
            if ok:
                found.append(([a, b], "Knows them best", f"{name(a)} got {name(b)} right {ok} out of {n} times. Slightly worrying."))
        if asked:
            rate = {s: ok / n for s, (ok, n) in asked.items()}
            top, low = max(rate, key=rate.get), min(rate, key=rate.get)
            if rate[top] > 0:
                found.append(([top], "Open book", f"{asked[top][0]} right answers about {name(top)}. No secrets there."))
            if low != top:
                found.append(([low], "Person of mystery", f"Only {asked[low][0]} of {asked[low][1]} guesses about {name(low)} were right."))
        fox = max(self.fooled, key=self.fooled.get)
        if self.fooled[fox]:
            found.append(([fox], "Best poker face", f"{name(fox)} fooled people {self.fooled[fox]} times and enjoyed it."
                          .replace(" 1 times", " once")))
        hot = max(self.best, key=self.best.get)
        if self.best[hot] >= 3:
            found.append(([hot], "On fire", f"{name(hot)} got {self.best[hot]} in a row."))
        if quick:
            fast = min(quick, key=lambda i: sum(quick[i]) / len(quick[i]))
            found.append(([fast], "Fastest thumb", f"{name(fast)} took {sum(quick[fast]) / len(quick[fast]):.1f} seconds per right answer."))
        brave = [i for i, w in self.res.get("won", {}).items() if self.bets.get(i, 0) == STAKES[-1]]
        if brave:
            i = max(brave, key=lambda i: self.res["won"][i])
            found.append(([i], "Nerves of steel", f"{name(i)} bet {STAKES[-1]} on the final and " + ("won it." if self.res["won"][i] else "waved it goodbye.")))
        out, had = [], set()
        for a in found[:1] + [f for f in found[1:]]:
            if len(out) < 4 and (not out or not set(a[0]) <= had):
                out.append(a)
                had |= {a[0][0]}
        for a in found:
            if len(out) < min(4, len(self.ps)) and a not in out:
                out.append(a)
        return [{"ids": i, "title": t, "why": w} for i, t, w in out]

    def wrap_up(self):
        top = max(self.scores.values())
        best = [self.label(p) for p in self.ps if self.scores[p.id] == top]
        title = (f"{best[0]} wins!" if len(best) == 1 else
                 f"{', '.join(best[:-1])} and {best[-1]} tie!" if len(best) < len(self.ps) else "Everyone ties!")
        self.finish(title, self.awards[0]["why"] if self.awards else "")

    # ---- clock ---------------------------------------------------------------
    def step(self, dt):
        self.timer -= dt
        ph = self.phase
        if ph == "write":
            slow = self.writing()
            if len(slow) == 1 and len(self.here()) > 1 and self.timer > LAST_ONE:
                self.timer, self.dirty = LAST_ONE, True
                self.notes[slow[0].id] = "Everyone's waiting for you!"
            if self.timer <= 0 or not slow and self.here():
                self.collect()
        elif ph == "ask" and self.timer <= 0:
            self.go("open", float(self.opt["time"]))
            self.decoy = self.timer - self.rng.uniform(3, 8)
            self.event("open")
        elif ph == "open" and self.cur.kind == "who" and self.timer < self.decoy and self.cur.sub.id not in self.locks:
            # The writer has to look like everyone else: if they don't tap anyone, the game does it for them.
            other = self.rng.choice([q.id for q in self.ps if q is not self.cur.sub])
            self.lock(self.cur.sub, {"r": self.n, "v": other})
        elif ph == "open" and (self.timer <= 0 or self.everyone_in()):
            self.go("hush", HUSH)
            self.event("hush")
        elif ph == "hush" and self.timer <= 0:
            self.score()
        elif ph == "reveal" and self.timer <= 0:
            self.next_round()
        elif ph == "bet" and (self.timer <= 0 or self.here() and all(p.id in self.bets for p in self.here())):
            self.open_final()
        elif ph == "match" and (self.timer <= 0 or self.here() and all(p.id in self.locks for p in self.here())):
            self.shown = 0
            self.go("unmask", LINE_STEP)
            self.event("hush")
        elif ph == "unmask" and self.timer <= 0:
            if self.shown < len(self.line):
                self.shown += 1
                self.go("unmask", LINE_STEP)
                self.event("unmask")
            elif not self.res.get("hits"):
                self.score_final()
                self.go("unmask", LINE_HOLD)
            else:
                self.start_awards()
        elif ph == "awards" and self.timer <= 0:
            self.aw += 1
            if self.aw >= len(self.awards):
                self.aw -= 1
                self.wrap_up()
            else:
                self.go("awards", AWARD)
                self.event("award")

    def on_msg(self, p, d):
        kind = d["t"]
        if self.phase == "write" and kind in ("ans", "draft", "swap", "skip", "back", "fill"):
            self.write(p, d)
        elif kind == "lock":
            self.lock(p, d)
        elif kind == "pass" and self.phase in ("ask", "open") and p is self.cur.sub and int(d["r"]) == self.n:
            self.cur.right = None                  # "don't ask me this one"
            self.score()
        elif kind in ("match", "part") and self.phase == "match":
            self.match(p, d)
        elif kind == "bet" and self.phase == "bet" and p.id not in self.bets:
            self.bets[p.id] = STAKES[int(d["v"])] if 0 <= int(d["v"]) < len(STAKES) else 0
            self.event("lock", id=p.id)

    # ---- what people see -------------------------------------------------------
    def common(self):
        out = {"phase": self.phase, "timer": max(0, round(self.timer, 1)), "span": self.span, "n": self.n, "total": self.total}
        r = self.cur
        if r and self.phase in ("ask", "open", "hush", "reveal"):
            out |= {"kind": r.kind, "q": r.q, "quote": r.quote, "opts": r.opts, "lo": r.lo, "hi": r.hi, "unit": r.unit,
                    "asker": self.label(r.sub) if r.sub and r.kind != "who" else ""}
            if self.phase == "reveal":
                out["res"] = self.res
        elif self.phase in ("bet", "match", "unmask"):
            out["q"] = self.last_q
        return out

    def screen(self):
        r, out = self.cur, self.common()
        out["sub"] = r.sub.id if r and r.sub and r.kind != "who" else None
        if self.phase == "write":
            out["done"] = {p.id: [min(self.at[p.id], len(self.items[p.id])), len(self.items[p.id])] for p in self.ps}
            out["locked"] = [i for i, (a, n) in out["done"].items() if a == n]
        else:
            out["locked"] = list(self.bets if self.phase == "bet" else self.locks)
        if self.phase in ("match", "unmask"):
            out["line"] = [{"w": c["w"], "by": c["by"] if self.phase == "unmask" and i < self.shown else None,
                            "hits": [pid for pid, m in self.part.items() if m.get(i) in c["by"]]
                            if self.phase == "unmask" and i < self.shown else []} for i, c in enumerate(self.line)]
            if self.res.get("hits"):
                out["res"] = self.res
        if self.phase == "awards":
            out["award"], out["aw"], out["aws"] = self.awards[self.aw], self.aw, len(self.awards)
        return out

    def phone(self, p):
        out = self.common()
        out |= {"score": self.scores[p.id], "place": 1 + sum(s > self.scores[p.id] for s in self.scores.values()),
                "streak": self.streak[p.id], "others": [[q.id, q.name, q.color] for q in self.ps if q is not p]}
        r, ph = self.cur, self.phase
        if ph == "write":
            mine, at = self.items[p.id], self.at[p.id]
            out |= {"step": at, "steps": len(mine), "note": self.notes[p.id], "fill": self.fills[p.id],
                    "slow": [self.label(q) for q in self.writing()] if at == len(mine) else []}
            if at < len(mine):
                it = mine[at]
                row = it["row"]
                draft = it["draft"] if it["draft"] is not None else {**it["v"], "s": 0} if it["kind"] == "own" and it["v"] else it["v"]
                out["item"] = {"k": at, "kind": it["kind"], "q": row[0] if row else "", "draft": draft}
                if it["kind"] in ("choice", "all"):
                    out["item"]["opts"] = row[-4:]
                elif it["kind"] == "number":
                    out["item"] |= {"lo": int(row[2]), "hi": int(row[3]), "unit": row[4]}
                elif it["kind"] == "own":
                    out["item"]["ideas"] = [s[0] for s in Q.STARTERS]
        elif r and ph in ("ask", "open", "hush", "reveal"):
            out["mine"] = p is r.sub
            out["lock"] = self.locks[p.id][0] if p.id in self.locks else None
            if out["mine"] and r.kind in ("choice", "own", "number") and r.right is not None:
                out["truth"] = r.right if r.kind == "number" else r.opts[r.right]
            if r.kind == "pair":
                out["twin"] = p.id in r.right
        elif ph == "bet":
            out |= {"stakes": STAKES, "bet": self.bets.get(p.id)}
        elif ph in ("match", "unmask"):
            out |= {"cards": [[i, self.line[i]["w"]] for i in self.cards_for(p)], "part": self.part.get(p.id, {}),
                    "lock": p.id in self.locks, "bet": self.bets.get(p.id, 0)}
            if self.res.get("hits"):
                out |= {"hits": self.res["hits"][p.id], "gained": self.res["gain"][p.id]}
        elif ph == "awards":
            out["award"] = self.awards[self.aw]
        return out
