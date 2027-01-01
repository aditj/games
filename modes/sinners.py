"""Room Full of Sinners: confess in secret, then bet on how many people said yes.

Nobody can be caught out. The Devil answers every question with a coin flip, and also answers for anyone who
skips, runs out of time or has gone. Only the total is ever used, and the ends of the scale are shown as a range,
so even the one person who said no can't be sure about everybody else.
"""

from .afterdark import HEAT, deal, lines
from .base import Mode, setting

HAVE_YOU_EVER = {1: lines("""
rehearsed a text out loud before sending it to a crush
pretended to love hiking to impress a date
tried on more than three outfits for one date
liked a crush's photo from years ago by accident
walked the long way round just to bump into someone hot
practised a kiss on your own hand as a fully grown adult
searched online for "am I a good kisser"
had real feelings for an animated character
faked a phone call to escape a date
given a fake name to someone at a bar
bought new underwear for a date that then got cancelled
kissed someone purely out of curiosity
flirted your way into a free drink
sent a screenshot of a chat to the person in the chat
had a crush on a colleague and suddenly loved meetings
fallen for someone because of their voice
been undone by a pair of forearms
kept an ex's hoodie because it's a really good hoodie
left a date early and had chips alone, delighted
researched a date so well you had to act surprised by their job
got butterflies from a customer service chat
kissed someone and immediately regretted the garlic
held in a fart for an entire date
matched with someone you know, and both pretended it never happened
been caught checking someone out
winked at someone and had it go terribly
used a pet to flirt
slow danced with someone in a kitchen
kissed someone without ever learning their name
drafted a message to a crush in your notes app
worn something agonising all night because you looked incredible
pretended to be cold to get someone's jacket
laughed at a joke you didn't get because the person was gorgeous
said "nearly there!" to a date while still in the shower
said "love you" by accident at the end of a work call
planned a whole life with a stranger on a train
cooked a "casual" dinner for a date that took you all day
tried to look sexy and pulled a muscle
used a code name for a crush so you could discuss them in public
met a date and thought, "Who is in the photos, then?"
flirted with someone by being mildly rude for weeks
joined a gym, class or choir because of one attractive person
checked your breath, gone in for the kiss, and got a hug
rewatched your own story to see it the way your crush would
bought a gift for a crush and then lost your nerve
"""), 2: lines("""
texted an ex after midnight and blamed the phone
smuggled someone out before your flatmates woke up
done the walk of shame and felt only pride
sent a flirty message to completely the wrong person
had a steamy dream about someone in this room
wondered what it would be like to kiss someone in this room
kissed two different people in one night
gone home with someone and fallen in love with their flat
done some serious landscaping for a date that went nowhere
taken a saucy photo and been proud of the lighting
had a neighbour bang on the wall for a very good reason
learned someone's surname the next morning
gone back for seconds with someone you swore was a one-off
had a hickey you had to explain at work
broken furniture for romantic reasons
been walked in on at the worst possible moment
got the giggles in bed and never recovered
had an advert interrupt your seduction playlist
kissed someone in a lift
been turned on by someone building flat-pack furniture
stayed with someone an extra month because the kissing was excellent
left underwear at someone's place and decided it lived there now
given a holiday fling an upgraded version of your life story
called someone by the wrong name and tried to style it out
fancied someone you couldn't stand
had a friend with benefits who was mostly benefits
panicked when a guest went near your bedside drawer
packed the good underwear for a work trip, just in case
pretended to be asleep because you wanted to actually be asleep
kissed an ex "for closure"
gone home in somebody else's clothes
sent something steamy while queuing for something boring
fancied the bartender more than your date
had a crush on a friend's ex and told nobody
fallen off a bed while very much awake
gone from "hello" to filthy in under ten minutes on an app
been skinny-dipping with other people
bought something in an adult shop and avoided all eye contact
been kissed so well you forgot what you were saying
had a secret fling while your friends suspected nothing
said something in bed that still haunts you in the shower
been seduced by a really good kitchen
kissed someone in the back of a taxi and tipped heavily
owned lingerie or fancy pants with an unreasonable number of straps
hidden a love bite with a scarf in summer
turned someone down, then thought about it for a year
"""), 3: lines("""
prayed nobody would ask what was in the parcel
had a toy start buzzing at a truly terrible time
got frisky behind a "staff only" sign
faked a big finish and deserved an award
done role play and forgotten your character's name
searched online to check whether that was supposed to happen
skipped the gym because of a bedroom injury
been happily tied up and then got an itchy nose
given a toy a name
been so loud you now avoid a neighbour
sent a nude and got a thumbs up back
lost the key to the handcuffs
been asked about your kinks and needed a moment to rank them
brought food into the bedroom and mourned the sheets
got busy in a tent and forgotten about silhouettes
talked dirty on the phone and realised you weren't alone
had a threesome, or turned one down because of the admin
looked up a position, and then a physiotherapist
watched something filthy and had notes on the plot
got carried away in a car and hit the horn
cleared your browser history with your heart pounding
had a safe word and actually needed it
picked a safe word so silly it ruined everything
had a one-night stand turn up later at work
gone to a sex shop with a friend and left with the bigger bag
tried something in bed "just once" and become a devoted fan
worn lace, leather or latex under normal clothes all day
had fantastic sex with someone you didn't even like
got carpet burn and blamed sport
used a kitchen worktop in a way that voids the warranty
had your stomach make the loudest noise of the night
stopped halfway through to let the cat out
answered the door to a delivery wearing mostly a towel
had a filthy dream about someone you then had to sit next to
taken a call from your mum while in somebody else's bed
made very unprofessional use of a work-from-home lunch break
joined, or seriously scouted, the mile-high club
had make-up sex and forgotten what the argument was about
had your bag searched with something mortifying inside
admired your own scratch marks in a mirror
missed your stop because of what you were reading
talked dirty and been asked a follow-up question
made a noise in bed you have never made before or since
rearranged a hotel room for better angles
high-fived somebody straight afterwards
washed the sheets twice in one day and told no one why
""")}
LEVEL = {q: level for level, qs in HAVE_YOU_EVER.items() for q in qs}

REMARKS = {"low": lines("""
A room full of angels. Or liars.
Suspiciously clean in here.
Somebody is staring very hard at their shoes.
So pure. So hard to believe.
"""), "mid": lines("""
That's enough of you to start a club.
Now look around. Slowly.
Some of you are very good at keeping a straight face.
The guilty ones just reached for their drinks.
"""), "high": lines("""
Disgusting. We love it.
You all deserve each other.
Honestly, get a room. A big one.
The Devil is taking notes.
""")}


DEVIL = 2        # coins he flips, each one counted as an answer


def bands(n, devil=DEVIL):
    """The bets for n people plus the Devil: (least, most) yeses.

    Both ends are wide enough that even someone who knows their own answer can't work out everyone else's:
    the only yes in "2 or fewer" can't tell whether another friend said yes too.
    """
    if not devil:
        return [(k, k) for k in range(n + 1)]       # exact count: bet on any number from nobody to everyone
    top = n + devil
    return [(0, 2)] + [(k, k) for k in range(3, top - 2)] + [(top - 2, top)]


def label(band, n):
    a, b = band
    return str(a) if a == b else f"{b} or fewer" if a == 0 else f"{a} or more"


class Sinners(Mode):
    id, icon, name, tag = "sinners", "😈", "Room Full of Sinners", "Confess secretly, bet loudly"
    how = ("Answer each \"have you ever\" in secret, then bet on how many people said yes. "
           "Turn on the Devil's coins in settings and he adds random answers, so nobody can prove it was you.")
    order = 80
    best = (4, 8)
    steps = ["Answer in secret, yes or no", "Bet how many said yes", "Own up, or blame the Devil"]
    adult = True
    bots_ok = False
    min_players = 3
    SETTINGS = (HEAT,
                setting("rounds", "Confessions", (5, 8, 12), 8),
                setting("devil", "Devil's random coins added to the count", (0, 1, 2), 0),
                setting("think", "Time to answer and bet", (15, 25, 40), 25, "s"),
                setting("own", "Own up for story time", (True, False), True),
                setting("last", "Last one counts double", (True, False), True))
    seen = set()

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.qs = deal(self.rng, HAVE_YOU_EVER, self.opt["heat"], self.opt["rounds"], self.seen)
        self.round = -1
        self.begin()

    def go(self, phase, seconds):
        self.phase, self.timer, self.age = phase, seconds, 0.0
        self.done, self.closing = set(), None
        self.event("phase", phase=phase)

    def begin(self):
        self.round += 1
        self.answers, self.bets, self.gain, self.owned = {}, {}, {}, []
        self.skipped = set()        # chose "let the Devil answer for me"; no answer at all counts as no
        # Only people in the room count; someone who dropped off must not add a hidden coin flip.
        self.n = max(len(self.here()), self.min_players)
        self.bands = bands(self.n, self.opt["devil"])
        self.hit = None
        self.remark = ""
        self.go("confess", self.opt["think"])

    @property
    def double(self):
        return self.opt["last"] and self.round == len(self.qs) - 1

    @property
    def hush(self):
        """True while the big screen is still counting, so phones and scores don't spoil it."""
        return self.phase == "reveal" and self.age < 2.0 + 0.65 * self.bands[self.hit][0]

    def waiting(self):
        return [p for p in self.here() if p.id not in self.done]

    def step(self, dt):
        self.timer -= dt
        self.age += dt
        if self.here() and not self.waiting():
            self.closing = (1.0 if self.closing is None else self.closing) - dt    # a change of mind stops this
        else:
            self.closing = None
        if self.timer > 0 and (self.closing is None or self.closing > 0):
            return
        if self.phase == "confess":
            self.count()
            self.go("bet", self.opt["think"])
        elif self.phase == "bet":
            self.score()
            self.go("reveal", 15.0)
        elif self.round + 1 < len(self.qs):
            self.begin()
        elif any(self.scores.values()):
            self.finish_by_score()
        else:
            self.finish("The Devil wins", "Nobody read the room")

    def count(self):
        """Only the winning bet survives this. Who said what is thrown away."""
        voters = [p for p in self.ps if p.id in self.answers or p.id in self.skipped or p.connected][:self.n]
        devil = sum(self.rng.randrange(2) for _ in range(self.opt["devil"]))
        real = sum(self.answers.get(p.id, 0) for p in voters if p.id not in self.skipped)
        skips = sum(self.rng.randrange(2) for p in voters if p.id in self.skipped)
        yes = devil + real + skips
        print(f"  sinners round {self.round + 1}: {len(voters)} counted, {len(self.answers)} answered, "
              f"{real} real yes + {skips} from skips + {devil} Devil = {yes}", flush=True)
        self.skipped = set()
        self.answers = {}
        self.secret = next(i for i, (a, b) in enumerate(self.bands) if a <= yes <= b)

    def score(self):
        self.hit = self.secret
        for pid, (i, all_in) in self.bets.items():
            g = (3 if all_in else 2) if i == self.hit else 1 if abs(i - self.hit) == 1 and not all_in else 0
            self.gain[pid] = g * (2 if self.double else 1)
            self.scores[pid] += self.gain[pid]
        end = "low" if self.hit == 0 else "high" if self.hit == len(self.bands) - 1 else "mid"
        self.remark = self.rng.choice(REMARKS[end])

    def on_msg(self, p, d):
        kind = d["t"]
        if self.phase == "confess" and kind == "answer":
            if d["v"] == "yes" or d["v"] == "no":
                self.answers[p.id] = int(d["v"] == "yes")
                self.skipped.discard(p.id)
            elif d["v"] == "skip":
                self.answers.pop(p.id, None)
                self.skipped.add(p.id)
            else:
                return
            self.mark(p)
        elif self.phase == "confess" and kind == "redo":
            self.done.discard(p.id)        # their first answer stands until they give another
            self.dirty = True
        elif self.phase == "bet" and kind == "bet":
            i = d["n"]
            if type(i) is int and 0 <= i < len(self.bands):
                self.bets[p.id] = (i, d.get("all") is True)
                self.mark(p)
        elif self.phase == "bet" and kind == "pass":
            self.bets.pop(p.id, None)
            self.mark(p)
        elif self.phase == "reveal" and kind == "own":
            if self.opt["own"] and p.id not in self.owned:
                self.owned.append(p.id)
                self.timer = max(self.timer, 30.0)
                self.event("own")
        elif self.phase == "reveal" and kind == "next":
            self.mark(p)

    def mark(self, p):
        if p.id not in self.done:
            self.done.add(p.id)
            self.event("tick")
        self.dirty = True

    def screen(self):
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "wait": [p.id for p in self.waiting()],
               "q": self.qs[self.round], "heat": LEVEL[self.qs[self.round]], "round": self.round + 1,
               "rounds": len(self.qs), "double": self.double, "people": self.n, "devil": self.opt["devil"], "hush": self.hush}
        if self.phase != "confess":
            out["bets"] = [label(b, self.n) for b in self.bands]
        if self.phase == "reveal":
            a, b = self.bands[self.hit]
            out.update(hit=self.hit, least=a, most=b, remark=self.remark, owned=list(self.owned), own=self.opt["own"],
                       right=[pid for pid, (i, _) in self.bets.items() if i == self.hit])
        return out

    def phone(self, p):
        # Never echoes a person's own answer: friends look over shoulders.
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "q": self.qs[self.round],
               "round": self.round + 1, "rounds": len(self.qs), "double": self.double,
               "done": p.id in self.done, "score": self.scores[p.id], "hush": self.hush, "devil": self.opt["devil"]}
        if self.phase == "bet":
            i, all_in = self.bets.get(p.id, (None, False))
            out.update(bets=[label(b, self.n) for b in self.bands], bet=i, all=all_in)
        elif self.phase == "reveal" and not self.hush:
            out.update(hit=label(self.bands[self.hit], self.n), gain=self.gain.get(p.id, 0),
                       own=self.opt["own"], owned=p.id in self.owned)
        return out
