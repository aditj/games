"""Scandal Sheets: vote for who's most likely, then finish the tabloid headline about them.

Votes are secret and no counts are shown for the casting. Anyone can keep themselves out of the headlines from their
own phone; the editor also overrules the vote now and then, so a surprise result says nothing about who opted out.
"""

from .afterdark import HEAT, LEVELS, deal, lines
from .base import Mode, setting


def stories(text):
    """'who is most likely to ... | headline', where @ is the star and the headline ends in the blank."""
    return [tuple(part.strip() for part in x.split("|")) for x in lines(text)]


STORIES = {1: stories("""
get banned from a spa | @ banned from luxury spa over
fall in love at an airport | @ misses flight after whirlwind romance with
cry on a first date | @ sobs through first date, blames
charm a way out of a parking fine | @ escapes parking fine by offering
get engaged after two weeks | @ engaged after two weeks, won over by
have a dating profile that goes viral | @'s dating profile goes viral thanks to
overpack for a romantic weekend | @'s suitcase bursts on romantic weekend, reveals
woo a TV chef | @ woos TV chef with photos of
get kicked out of a salsa class | @ thrown out of salsa class for
start a rumour about themselves | @ caught starting own rumour about
write terrible love poetry | @'s love poem "worst ever written", compares lover to
turn up to a date overdressed | @ stuns date by arriving with
marry someone for their kitchen | @ marries for the kitchen, spends honeymoon with
be the reason for a new office policy | New office rule, known as "the @ rule", bans
win a kissing competition | @ wins kissing contest, credits
get a tattoo for a two-week romance | @ covers up ex's name with tattoo of
bring a date to a family barbecue too soon | @'s new flame flees family barbecue after seeing
join a stranger's wedding party | @ joins stranger's wedding, leaves with
have a secret admirer | @'s secret admirer unmasked, had been sending
get stuck in a lift with a crush | @ trapped in lift with crush, survives on
break hearts at a farmers' market | @ breaks hearts at farmers' market with
get thrown off a dating show | @ axed from dating show over
flirt with a DJ to hear one song | @ seduces DJ, then requests
make a whole bus blush | Bus evacuated as @ describes
launch a signature perfume | @ launches perfume with notes of
be serenaded very badly | @ serenaded at dawn with ballad about
get emotionally attached to a massage chair | @ leaves partner for massage chair and
propose on a stadium screen | @ proposes on stadium screen while holding
hide from an ex in a supermarket | @ hides from ex behind
turn a holiday romance into a legal matter | @'s holiday romance ends in court battle over
give a dangerous wedding speech | @'s wedding speech cut short at first mention of
fall for a con artist with great hair | @ loses life savings to hot stranger selling
overdo the perfume or aftershave | Building cleared as @ tests new scent, "a blend of fear and"
flirt completely by accident | @ accidentally seduces plumber by mentioning
have a very specific type | Experts confirm @ has a type:
start a glamorous feud | @ in glamorous feud over
sell tickets to a break-up | @ sells tickets to own break-up, promises
date a magician | @ leaves magician lover, blames
get a book club shut down | @ shuts down book club with reading about
make a life coach quit | Life coach quits after @ asks for help with
get injured practising a smoulder | @ pulls neck muscle smouldering at
fall for someone at a silent retreat | @ expelled from silent retreat for
"""), 2: stories("""
text an ex from a smoking area | @'s 2am text to ex leaks, begs for
flee a one-night stand through a window | @ escapes through bedroom window, abandons
have the noisiest bedroom on the street | Neighbours of @ complain about nightly sounds of
get a hickey before a big presentation | @ blames huge hickey on
send a saucy photo to the wrong group | @ sends saucy photo to wrong group, insists it was
break a hotel bed | @ breaks hotel bed, bill lists
have a drawer nobody should open | Movers traumatised by @'s bedside drawer, found
turn a work trip into a romance | @'s work expenses queried, receipts show
be caught kissing in a cloakroom | @ caught in cloakroom with
stay over just for the air conditioning | @ admits staying the night purely for
get a hot tub closed down | Hot tub drained after @ introduces
be a terrible influence on a party bus | Party bus impounded after @ unveils
take one burlesque class and quit work | @ quits job for burlesque, new act features
have a secret fan page | @'s secret fan page exposed, subscribers pay for
move abroad because of one kiss | @ moves abroad for a kiss, now lives with
go home in the wrong underwear | @ goes home in stranger's underwear, leaves behind
make a couples' therapist blush | Therapist walks out on @ after hearing about
get dumped at a theme park | @ dumped on log flume over
spend the night with a nemesis | @ spends night with sworn enemy, united by
kiss someone just to end a conversation | @ kisses stranger to avoid discussing
be a dream at night and a nightmare at breakfast | @ "magic at night, but ruined breakfast with"
steal something from a love hotel | @ caught leaving love hotel with
get reviewed by a one-night stand | @'s one-night stand leaves three-star review, praises
set fire to something while being seductive | Fire crews called to @'s seduction, blame
have a cocktail named after them | Bar names cocktail after @, main ingredient is
ruin the mood with one sentence | @ kills the mood by bringing up
seduce someone with a spreadsheet | @ seduces accountant using only
end up hiding in a wardrobe | @ found hiding in wardrobe with
take strip poker far too seriously | @ loses strip poker, goes home in
fake an accent for an entire fling | @ faked accent for entire fling, given away by
shout something regrettable in bed | Whole street hears @ cry out for
get turned on in a hardware shop | @ asked to leave hardware shop after moaning at
have three dates in one day | @ juggles three dates in one day, undone by
invent a new kind of kiss | @ patents new kiss, which requires
have a break-up song written about them | Ex's revenge song about @ hits number one, chorus mentions
get a yoga class cancelled | Yoga class cancelled after @ demonstrates
shock a hotel receptionist | @ stuns hotel reception by asking for
bring props on a second date | @ ruins second date by producing
get caught covered in lipstick | @ found at sunrise covered in lipstick and
fall in lust with a voice note | @ obsessed with stranger's voice notes about
turn Valentine's Day into a contest | @ wins Valentine's Day with
flirt outrageously at a parents' dinner | @ silences dinner with partner's parents by praising
"""), 3: stories("""
need a doctor after a very good night | @ treated by doctors after wild night with
own the best-stocked toy box | @'s toy box seized at customs, contains
forget a safe word | @ forgets safe word, shouts for
have a secret dungeon | Estate agent finds @'s secret dungeon, complete with
ruin a hotel mattress for ever | Hotel burns mattress after @'s weekend with
host a very well-organised orgy | @'s orgy collapses after row over
be overheard by a smart speaker | @'s smart speaker overhears bedroom plea for
need a locksmith for the handcuffs | Locksmith frees @, still has nightmares about
write filth for a living | @'s filthy novel banned for its chapter on
have a kink nobody has heard of | @'s secret kink exposed:
set off a fire alarm in bed | Fire alarm interrupts @'s romp with
scare wildlife with a bedroom noise | Birds flee as @ reaches peak enjoyment of
have an unhinged bedroom playlist | @'s bedroom playlist leaks, opens with sounds of
get stuck in latex | @ cut free from latex suit, blames
join the mile-high club | @ joins mile-high club, cabin crew find
talk dirty and get it badly wrong | @'s dirty talk goes wrong at the mention of
make a home movie with a terrible plot | Critics pan @'s home movie, "too much"
bring down a ceiling with a sex swing | @'s ceiling collapses, engineers blame
take role play too far | @'s role play enters second week, now involves
grab the wrong thing in the dark | @ reaches for lube in the dark, grabs
get banned from a swingers' barbecue | @ banned from swingers' barbecue for bringing
set a record for the quickest finish | @ sets record for quickest finish, inspired by
have a truly suspicious browser history | @'s browser history leaks, mostly
break a massage table | Massage table collapses under @ and
get tied to a bed by an amateur | @ tied to bed for nine hours with only
teach a bedroom masterclass | @'s sold-out bedroom masterclass opens with
have luggage that buzzes at an airport | Airport shut as @'s suitcase buzzes, police find
send filth to the landlord by mistake | @ sends landlord filthy voice note about
have a threesome ruined by admin | @'s threesome called off over
buy lingerie that needs instructions | @ rescued from lingerie, had attempted
moan loudly at a restaurant | Diners applaud as @ has very loud moment with
do an impression at the worst moment | @ ruins romp with impression of
own a wipe-clean living room | @'s wipe-clean living room finally explained:
have a five-year plan for the bedroom | @'s bedroom vision board leaks, centres on
get stuck in an ambitious position | @ stuck in advanced position with
cause a power cut with a toy | Power cut traced to @'s bedroom and
thank a toy in an awards speech | @ wins award, tearfully thanks
beg a strict librarian for mercy | @ begs strict librarian for
be turned on by something very boring | @ admits only being turned on by
ruin white sheets with chocolate body paint | Dry cleaner quits after @'s night with
wake an entire campsite | Campsite in shock after @'s tent reveals
have a bedroom nickname that sticks | Lovers reveal @'s bedroom nickname, a reference to
""")}
LEVEL = {s: level for level, group in STORIES.items() for s in group}

ENDINGS = {1: lines("""
eleven scented candles
unreasonable eye contact
a strongly worded poem
the world's slowest wink
a trombone solo
lightly buttered forearms
a silk robe and no explanation
three hours of small talk
a suspiciously good cheese board
aggressive hand-holding
a laminated list of crushes
a single rose and a leaf blower
matching tracksuits
a love letter written in gravy
two left shoes and a smoulder
a fog machine
a ukulele and no training
breath mints by the kilo
a full orchestra hiding in the bushes
a 90-slide presentation on feelings
intense feelings about soup
a moustache of unknown origin
a very small hat
an interpretive dance about tax
wet hair and a dramatic entrance
a heart-shaped pizza for one
a group hug that went on too long
one enormous false eyelash
a haunted accordion
a shirt with one button left
a bath full of prosecco
an unfinished tattoo
a playlist called Destiny
crying in very flattering light
a trolley full of oysters
a cardboard cut-out of an ex
a wind machine
the last breadstick
a mystery rash and a great personality
a limousine nobody ordered
a tasteful amount of glitter
jazz hands
a chocolate fountain
an ankle, briefly
"""), 2: lines("""
a hotel minibar and no shame
the good underwear
a borrowed bathrobe
an ex with a ladder
a whisper that was far too loud
a feather boa and a head for heights
half a litre of massage oil
a hot tub with a waiting list
a zip that would not cooperate
a flatmate who knew too much
the phrase "my place or the car park?"
a hickey shaped like Portugal
lipstick in nine places
a badly fitted ceiling mirror
a mattress with a past
an apology in satin
a morning-after omelette
head-to-toe leopard print
a striptease to the shipping forecast
three exes in one lift
whipped cream and poor planning
one sock and a lot of confidence
a thong on a ceiling fan
bedroom eyes at a buffet
a very thorough massage
a locked bathroom and loud jazz
tequila and bad advice
a neighbour with a notepad
a "quick nightcap" that lasted four days
a dimmer switch and low standards
spooning with intent
a satin sheet accident
the world's least private balcony
a bubble bath for seven
a walk of shame with a brass band
a chaise longue that has seen things
dirty dancing in clean socks
a kiss that needed subtitles
a towel that gave up
heavy breathing in a library
a one-night stand with luggage
a tiny dressing gown
"just the tip" of the iceberg lettuce
a waterbed and a sharp belt
"""), 3: lines("""
a safe word nobody could pronounce
a bucket of lube
something that takes eight batteries
a harness and a spirit level
handcuffs and a lost key
a souvenir spanking paddle
latex trousers in a heatwave
a very polite orgy
an alphabetised list of kinks
a blindfold and bad directions
the sturdy chair
a toy called Gerald
an industrial drum of body oil
a nipple tassel in the soup
a whip, used mainly for emphasis
a strap-on and a strong sense of duty
dirty talk in a customer service voice
edible pants, past their best
moaning in surround sound
a wipe-clean tablecloth
a butt plug in lost property
a threesome with assigned seating
naked karaoke
a gimp mask and reading glasses
an orgasm that set off a car alarm
a nude with excellent lighting
a sex swing with one screw missing
chafing
a big finish with an encore
the kinky raffle
a ball gag and a lot to say
a dungeon with underfloor heating
cold hands and warm lube
a cushion that vibrates
one wildly ambitious position
a towel laid down in advance
a multi-speed egg whisk
thigh-high boots and a low ceiling
begging, with cue cards
a colour-coded chart of positions
the loudest bed in Europe
silk rope and half a tutorial
hot wax on the good carpet
a filthy limerick
a chandelier, briefly
crotchless oven gloves
""")}

GUESTS = lines("""
The night manager
A yacht captain
The hot dentist
The wedding DJ
The divorce lawyer
A stunt double
The yoga teacher
A masked stranger
""")
STAR_SHOW, REVEAL, MAX_LINE = 6.0, 14.0, 60


def norm(s):
    return "".join(c for c in s.lower() if c.isalnum())


class Scandal(Mode):
    id, icon, name, tag = "scandal", "💋", "Scandal Sheets", "Name names, write filth"
    how = ("Vote in secret for who's most likely to cause tonight's scandal. "
           "Then everyone finishes the headline, and the funniest one makes the front page.")
    order = 81
    best = (4, 8)
    steps = ["Vote for tonight's scandal star", "Finish the headline", "Pick the front page"]
    adult = True
    bots_ok = False
    min_players = 3
    SETTINGS = (HEAT,
                setting("rounds", "Scandals", (4, 6, 8), 6),
                setting("write", "Time to write", (30, 50, 80), 50, "s"),
                setting("lines", "Headlines", ("Write or pick", "Pick only", "Write only"), "Write or pick"),
                setting("bow", "Name the winning writer", (True, False), True))
    seen = set()

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.stories = deal(self.rng, STORIES, self.opt["heat"], self.opt["rounds"], self.seen)
        self.deck = []
        self.out = set()             # kept out of the headlines, by their own choice
        self.star = None             # {"id", "n"}: id is None for a made-up guest
        self.round = -1
        self.begin()

    def go(self, phase, seconds):
        self.phase, self.timer, self.age = phase, seconds, 0.0
        self.done = set()
        self.event("phase", phase=phase)

    def begin(self):
        self.round += 1
        self.rested = self.star["id"] if self.star else None      # nobody stars twice running
        self.star = None
        self.cast, self.texts, self.votes, self.notes, self.gain = {}, {}, {}, {}, {}
        self.options, self.top, self.hands = [], [], {}
        self.go("cast", 25.0)

    def draw_card(self):
        if not self.deck:
            self.deck = [x for level in LEVELS[self.opt["heat"]] for x in ENDINGS[level]]
            self.rng.shuffle(self.deck)
        return self.deck.pop()

    def waiting(self):
        if self.phase == "star":
            return []
        return [p for p in self.here() if p.id not in self.done]

    def step(self, dt):
        self.timer -= dt
        self.age += dt
        if self.phase != "star" and self.here() and not self.waiting():
            self.timer = min(self.timer, 1.0)
        if self.timer > 0:
            return
        if self.phase == "cast":
            self.choose_star()
            self.go("star", STAR_SHOW)
        elif self.phase == "star":
            if self.opt["lines"] != "Write only":
                self.hands = {p.id: [self.draw_card() for _ in range(4)] for p in self.ps}
            self.go("write", self.opt["write"])
        elif self.phase == "write":
            self.open_vote()
        elif self.phase == "best":
            self.tally()
        elif self.round + 1 < len(self.stories):
            self.begin()
        elif any(self.scores.values()):
            self.finish_by_score()
        else:
            self.finish("No comment", "Nobody printed a thing")

    def choose_star(self):
        free = [p for p in self.here() if p.id not in self.out and p.id != self.rested]
        overruled = self.rng.random() < 0.12
        counts = {p.id: 0 for p in free}
        for who in self.cast.values():
            if who in counts:
                counts[who] += 1
        best = max(counts.values(), default=0)
        pick = self.rng.choice([p for p in free if counts[p.id] == best] or [None])
        guest = self.rng.choice(GUESTS)
        if pick is None or overruled:
            self.star = {"id": None, "n": guest}
        else:
            self.star = {"id": pick.id, "n": pick.name}
        self.cast = {}

    def open_vote(self):
        """The house writes for anyone who skipped, and usually adds one more, so gaps never show."""
        self.options = [{"text": t, "by": pid} for pid, t in self.texts.items()]
        size = len(self.ps) + (len(self.ps) < 6)
        used = {norm(o["text"]) for o in self.options}
        while len(self.options) < size:
            card = self.draw_card()
            if norm(card) not in used:
                used.add(norm(card))
                self.options.append({"text": card, "by": None})
        self.rng.shuffle(self.options)
        self.go("best", 20.0 + 2 * size)

    def tally(self):
        counts = [0] * len(self.options)
        for i in self.votes.values():
            counts[i] += 1
        best = max(counts)
        level = [i for i, c in enumerate(counts) if c == best and best]
        self.top = [self.rng.choice(level)] if level else []      # one front page, one name
        self.tied = len(level) > 1
        for i, o in enumerate(self.options):
            o["votes"] = counts[i]
            if o["by"] is not None:
                g = counts[i] + (2 if i in self.top else 0)
                self.gain[o["by"]] = g
                self.scores[o["by"]] += g
        self.go("reveal", REVEAL)

    def on_msg(self, p, d):
        kind = d["t"]
        if kind == "hide":
            (self.out.add if d["on"] is True else self.out.discard)(p.id)
            self.dirty = True
        elif kind == "pass" and self.phase in ("cast", "write", "best"):
            {"cast": self.cast, "write": self.texts, "best": self.votes}[self.phase].pop(p.id, None)
            self.notes.pop(p.id, None)
            self.mark(p)
        elif kind == "cast" and self.phase == "cast":
            who = d["who"]
            if type(who) is int and who in self.ids and who != self.rested:
                self.cast[p.id] = who
                self.mark(p)
        elif kind == "line" and self.phase == "write" and self.opt["lines"] != "Pick only":
            self.submit(p, " ".join(str(d["w"])[:400].split())[:MAX_LINE])
        elif kind == "card" and self.phase == "write":
            i, hand = d["n"], self.hands.get(p.id, [])
            if type(i) is int and 0 <= i < len(hand):
                self.submit(p, hand[i])
        elif kind == "best" and self.phase == "best":
            i = d["n"]
            if type(i) is int and 0 <= i < len(self.options) and self.options[i]["by"] != p.id:
                self.votes[p.id] = i
                self.mark(p)
        elif kind == "next" and self.phase == "reveal":
            self.mark(p)

    def submit(self, p, text):
        self.dirty = True
        if not norm(text):
            self.notes[p.id] = "Write something first."
        elif norm(text) in {norm(t) for pid, t in self.texts.items() if pid != p.id}:
            self.notes[p.id] = "Great minds. Someone already filed that one."
        else:
            self.texts[p.id] = text
            self.notes.pop(p.id, None)
            self.mark(p)

    def mark(self, p):
        if p.id not in self.done:
            self.done.add(p.id)
            self.event("tick")
        self.dirty = True

    def roster(self):
        # Running scores would give away who wrote what, so they stay secret until the end.
        return [{**r, "s": r["s"] if self.over else ""} for r in super().roster()]

    def headline(self):
        before, after = self.stories[self.round][1].split("@")
        return [before, self.star["n"], after]

    def screen(self):
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "wait": [p.id for p in self.waiting()],
               "ask": self.stories[self.round][0], "heat": LEVEL[self.stories[self.round]],
               "round": self.round + 1, "rounds": len(self.stories)}
        if self.phase != "cast":
            out.update(star=self.star, head=self.headline())
        if self.phase == "write":
            out["lines"] = self.opt["lines"]
        elif self.phase == "best":
            out["options"] = [{"text": o["text"]} for o in self.options]
        elif self.phase == "reveal":
            out["options"] = [{"text": o["text"], "votes": o["votes"]} for o in self.options]
            out.update(top=self.top, tied=self.tied)
            if self.opt["bow"]:
                names = {p.id: p.name for p in self.ps}
                out["by"] = [names.get(self.options[i]["by"], "our own gossip desk") for i in self.top]
        return out

    def phone(self, p):
        out = {"phase": self.phase, "timer": max(0, round(self.timer)), "ask": self.stories[self.round][0],
               "round": self.round + 1, "rounds": len(self.stories), "done": p.id in self.done,
               "hidden": p.id in self.out, "score": self.scores[p.id]}
        if self.phase == "cast":
            out["who"] = [{"id": q.id, "n": q.name, "c": q.color} for q in self.ps if q.id != self.rested]
            out["vote"] = self.cast.get(p.id)
            return out
        out.update(star=self.star, head=self.headline(), you=self.star["id"] == p.id)
        if self.phase == "write":
            out.update(cards=self.hands.get(p.id, []), own=self.opt["lines"] != "Pick only",
                       mine=self.texts.get(p.id), note=self.notes.get(p.id, ""))
        elif self.phase == "best":
            out["options"] = [{"text": o["text"], "own": o["by"] == p.id} for o in self.options]
            out["vote"] = self.votes.get(p.id)
        elif self.phase == "reveal" and self.age < 2.5:      # let the big screen say it first
            out.update(hush=True, score=0)
        elif self.phase == "reveal":
            out.update(gain=self.gain.get(p.id, 0), won=any(self.options[i]["by"] == p.id for i in self.top))
        return out
