"""Loose Threads: sixteen words, four hidden groups of four, and everybody races on the same board.

The TV and the phones only ever get a group's link or its words once that phone has found it, or in the reveal.
Nobody is ever knocked out: a wrong guess freezes your phone for a few seconds, and a little longer each time.
"""

from .base import Mode, setting

READY, NAME, STEP, OUTRO, SCORES = 3.5, 1.5, 4.2, 1.2, 5.5   # NAME: how long four words sit there before the link drops
RUSH = 40.0                  # seconds everyone else gets once somebody has all four
GRACE, HOLD = 8.0, 90.0      # a dropped phone still counts for this long; with no phones at all we wait this long
VALUES = (100, 150, 200, 250)
SHARE = (1, .75, .6, .5)     # first to a group, second, third, everyone after
FIRST, CLEAN, CALL = 100, 50, 50

# Each board: level (1 gentle, 2 middling, 3 tricky), four groups from easiest to hardest, then the red herrings:
# "Word>3" means Word would also pass for group 3. tests/test_links.py uses those to prove there's only one answer.
BOARDS = [
    (1, "Pizza toppings: Mushroom, Pepperoni, Olive, Basil", "Chutneys: Mint, Tamarind, Coconut, Mango",
     "___ cake: Cup, Pan, Cheese, Short", "Shades of green: Forest, Emerald, Moss, Jade", "Mint>4 Olive>4 Cheese>1 Coconut>3"),
    (1, "Breakfast in America: Pancakes, Bacon, Waffles, Cereal", "Breakfast in India: Poha, Idli, Upma, Paratha",
     "Things you flip: Houses, Coins, Burgers, Switches", "Kevin ___: Hart, Costner, Durant, Jonas", "Bacon>4 Pancakes>3 Paratha>3"),
    (1, "Dances: Salsa, Bhangra, Tango, Ballet", "Dips: Hummus, Raita, Guacamole, Queso",
     "Things with shells: Taco, Turtle, Egg, Peanut", "Pilot's alphabet: Juliet, Whiskey, Sierra, Victor", "Salsa>2 Tango>4"),
    (1, "Planets: Mars, Venus, Saturn, Mercury", "Candy: Twix, Snickers, KitKat, Skittles",
     "Taylor Swift albums: Red, Lover, Midnights, Folklore", "Kinds of wine: White, Rosé, Orange, Sparkling", "Mars>2 Red>4"),
    (1, "At an Indian wedding: Mehndi, Baraat, Sangeet, Mandap", "At an American wedding: Bouquet, Garter, Best man, Toast",
     "Breads: Naan, Bagel, Sourdough, Pita", "___ ring: Onion, Key, Boxing, Nose", "Toast>3 Nose>1"),
    (1, "Dog breeds: Boxer, Poodle, Beagle, Pug", "Cartoon dogs: Scooby, Snoopy, Pluto, Goofy",
     "Underwear: Brief, Thong, Bra, Slip", "Banana ___: Split, Bread, Republic, Peel", "Boxer>3 Snoopy>1"),
    (1, "Big cats: Tiger, Lion, Leopard, Jaguar", "Marvel heroes: Thor, Hulk, Wolverine, Deadpool",
     "Car brands: Tesla, Lincoln, Tata, Subaru", "US presidents: Grant, Carter, Monroe, Nixon", "Jaguar>3 Lincoln>4"),
    (1, "Mumbai street food: Vada pav, Bhel, Pani puri, Pav bhaji", "New York street food: Hot dog, Pretzel, Knish, Bagel",
     "Yoga poses: Cobra, Tree, Warrior, Child", "Things you twist: Ankle, Oreo, Doorknob, Arm", "Pretzel>4"),
    (1, "Fruit: Apple, Kiwi, Papaya, Guava", "Phone apps: Instagram, Snapchat, Uber, Spotify",
     "Trillion-dollar tech companies: Amazon, Google, Meta, Nvidia", "Rivers: Nile, Ganges, Hudson, Thames", "Apple>3 Amazon>4 Amazon>2 Google>2"),
    (1, "In a band: Drums, Guitar, Keyboard, Vocals", "Fish: Tuna, Cod, Trout, Bass",
     "On your desk: Mouse, Monitor, Webcam, Printer", "___ Khan: Shah Rukh, Salman, Aamir, Saif", "Bass>1 Keyboard>3"),
    (1, "Fast food chains: Wendy's, Chipotle, Subway, Popeyes", "Getting across town: Bus, Taxi, Scooter, Rickshaw",
     "Hot peppers: Jalapeño, Habanero, Serrano, Cayenne", "Muppets: Kermit, Gonzo, Fozzie, Animal", "Subway>2 Chipotle>3 Scooter>4"),
    (1, "Winter wear: Scarf, Mittens, Beanie, Parka", "Friends: Ross, Rachel, Joey, Chandler",
     "Baby animals: Cub, Kitten, Calf, Foal", "Parts of a leg: Shin, Thigh, Knee, Ankle", "Joey>3 Calf>4"),
    (1, "The Simpsons: Bart, Lisa, Marge, Maggie", "Cricket words: Wicket, Over, Googly, Innings",
     "Baseball words: Bullpen, Shortstop, Home run, Pitcher", "They hold drinks: Mug, Tumbler, Flask, Glass", "Innings>3 Pitcher>4"),
    (1, "In the spice drawer: Turmeric, Cumin, Cardamom, Clove", "Hair colors: Blonde, Brunette, Silver, Auburn",
     "Spice Girls: Posh, Sporty, Scary, Ginger", "Dirty ___: Dancing, Harry, Laundry, Martini", "Ginger>1 Ginger>2 Blonde>4"),
    (1, "Diwali: Diya, Rangoli, Mithai, Lakshmi", "Fourth of July: Barbecue, Parade, Hot dogs, Flag",
     "Halloween: Costume, Pumpkin, Candy, Ghost", "Red ___: Carpet, Herring, Bull, Velvet", "Flag>4 Candy>1"),
    (1, "Cricket stars: Kohli, Dhoni, Tendulkar, Bumrah", "Tennis stars: Serena, Nadal, Federer, Djokovic",
     "Basketball stars: Curry, LeBron, Jordan, Shaq", "Countries: Chad, Turkey, Georgia, Cuba", "Jordan>4"),
    (1, "Toy Story toys: Woody, Buzz, Rex, Slinky", "Halloween creatures: Vampire, Zombie, Werewolf, Witch",
     "Energy drinks: Red Bull, Monster, Celsius, Rockstar", "Noises a phone makes: Ring, Chirp, Beep, Hum", "Monster>2 Buzz>4"),
    (1, "Indian drinks: Lassi, Chai, Nimbu pani, Thandai", "Cocktails: Mojito, Margarita, Cosmo, Mimosa",
     "Pizza styles: Hawaiian, Deep dish, Sicilian, White", "Magazines: Vogue, GQ, Elle, Time", "Margarita>3 Cosmo>4"),
    (1, "Not right now: Today, Tomorrow, Tonight, Later", "Computer keys: Shift, Escape, Tab, Enter",
     "Beatles songs: Help!, Yesterday, Michelle, Let It Be", "US first ladies: Hillary, Jackie, Melania, Eleanor", "Yesterday>1 Michelle>4"),
    (1, "Cities in India: Delhi, Jaipur, Pune, Agra", "Cities in the US: Phoenix, Boston, Denver, Austin",
     "Mythical creatures: Unicorn, Dragon, Mermaid, Centaur", "John ___: Legend, Wick, Cena, Lennon", "Phoenix>3 Denver>4"),

    (2, "Bollywood films: Sholay, Lagaan, Dangal, Devdas", "In the mob: Underboss, Capo, Hitman, Fixer",
     "Fashion labels: Gucci, Prada, Coach, Guess", "Seen at a big game: Captain, Referee, Umpire, Mascot", "Coach>4"),
    (2, "Indian sweets: Jalebi, Barfi, Kheer, Laddu", "American desserts: Brownie, Sundae, Cobbler, S'mores",
     "Surnames that were jobs: Smith, Cooper, Miller, Fletcher", "Will ___: Ferrell, Arnett, Byers, Forte", "Cobbler>3 Smith>4"),
    (2, "At the beach: Towel, Umbrella, Shells, Bucket", "___ paper: Toilet, News, Wall, Sand",
     "Rihanna hits: Diamonds, Work, Stay, SOS", "___ Street: Sesame, Easy, Main, Bourbon", "Sand>1 Umbrella>3 Wall>4"),
    (2, "Board games: Risk, Sorry, Clue, Monopoly", "Mario Kart drivers: Toad, Daisy, Yoshi, Bowser",
     "Flowers: Lotus, Marigold, Jasmine, Tulip", "Justin Bieber songs: Baby, Peaches, Yummy, Ghost", "Sorry>4 Daisy>3"),
    (2, "Teas: Chai, Green, Earl Grey, Oolong", "Chess pieces: Pawn, Knight, Rook, Bishop",
     "Noble titles: Duke, Baron, Count, Viscount", "Sesame Street: Elmo, Grover, Big Bird, Oscar", "Knight>3 Count>4"),
    (2, "In a sabzi: Potato, Okra, Eggplant, Spinach", "Goes in a pie: Apple, Pecan, Rhubarb, Blueberry",
     "Emoji for flirting: Peach, Fire, Devil, Smirk", "Hot ___: Dog, Tub, Yoga, Wheels", "Eggplant>3 Peach>2 Potato>4"),
    (2, "Netflix shows: Wednesday, Narcos, Ozark, The Crown", "The Addams Family: Gomez, Morticia, Lurch, Pugsley",
     "Pop star surnames: Grande, Swift, Eilish, Lipa", "Starbucks sizes: Tall, Venti, Short, Trenta", "Wednesday>2 Gomez>3 Grande>4"),
    (2, "On an Indian menu: Korma, Vindaloo, Tikka, Saag", "Parts of your jeans: Pocket, Cuff, Zipper, Hem",
     "Butter___: Chicken, Cup, Fly, Scotch", "___ tape: Duct, Masking, Red, Mix", "Chicken>1 Fly>2 Scotch>4"),
    (2, "Workout classes: Zumba, Pilates, Barre, Boxing", "What a DJ does: Scratch, Mix, Drop, Spin",
     "What a cat does: Purr, Pounce, Knead, Hiss", "What a baker does: Whisk, Fold, Proof, Glaze", "Spin>1 Scratch>3 Mix>4 Knead>4"),
    (2, "Kinds of music: Blues, Soul, Disco, Reggae", "NBA teams: Bulls, Heat, Magic, Jazz",
     "Pixar films: Cars, Up, Brave, Coco", "Black ___: Panther, Widow, Mirror, Friday", "Jazz>1 Soul>3 Magic>4"),
    (2, "Coffees: Latte, Mocha, Espresso, Cortado", "Gems: Opal, Topaz, Garnet, Pearl",
     "Snakes: Cobra, Viper, Mamba, Adder", "Coding languages: Python, Java, Ruby, Swift", "Java>1 Ruby>2 Python>3"),
    (2, "Batman villains: Joker, Bane, Penguin, Riddler", "Birds: Puffin, Robin, Osprey, Cardinal",
     "In a deck of cards: Ace, King, Jack, Spade", "Shades of red: Crimson, Scarlet, Ruby, Maroon", "Penguin>2 Joker>3 Cardinal>4"),
    (2, "US states: Ohio, Utah, Maine, Nevada", "Disney heroines: Moana, Ariel, Belle, Mulan",
     "Fonts: Georgia, Impact, Courier, Futura", "Laundry detergents: Tide, Gain, Cheer, Persil", "Georgia>1 Ariel>4"),
    (2, "One Direction: Harry, Niall, Zayn, Liam", "British royals: William, Kate, Charles, Camilla",
     "Trees: Oak, Cedar, Banyan, Maple", "Chris ___: Evans, Pine, Pratt, Rock", "Harry>2 Pine>3"),
    (2, "The Office: Michael, Dwight, Pam, Jim", "Jonas brothers: Nick, Joe, Kevin, Frankie",
     "Jackson family: Janet, Tito, Jermaine, La Toya", "Steal: Swipe, Pinch, Lift, Pocket", "Kevin>1 Michael>3 Nick>4"),
    (2, "At the airport: Passport, Gate, Runway, Luggage", "At fashion week: Model, Designer, Catwalk, Front row",
     "Haircuts: Buzz, Bob, Fade, Mullet", "Super___: Man, Market, Bowl, Hero", "Runway>2 Model>4 Bowl>3"),
    (2, "Bollywood stars: Deepika, Ranveer, Alia, Hrithik", "Hollywood stars: Zendaya, Timothée, Margot, Denzel",
     "Rappers: Drake, Eminem, Cardi B, Nas", "Male animals: Stallion, Rooster, Bull, Buck", "Drake>4"),
    (2, "Pasta: Penne, Orzo, Rigatoni, Linguine", "Rice: Basmati, Jasmine, Arborio, Wild",
     "Aladdin: Genie, Jafar, Abu, Iago", "Ratatouille: Remy, Gusteau, Colette, Ego", "Jasmine>3 Linguine>4"),
    (2, "Months: March, August, June, May", "SNL legends: Fey, Poehler, Samberg, Wiig",
     "Parks and Recreation: Leslie, Ron, April, Andy", "Comedians: Kaling, Minhaj, Ansari, Nanjiani", "April>1 Fey>4 Poehler>4 Samberg>4 Wiig>4"),
    (2, "Weather: Rain, Snow, Hail, Fog", "Game of Thrones surnames: Stark, Tyrell, Targaryen, Baratheon",
     "Superheroes in disguise: Wayne, Parker, Kent, Banner", "Lil ___: Nas X, Jon, Uzi Vert, Yachty", "Snow>2 Stark>3 Wayne>4"),
    (2, "Made by Google: Maps, Drive, Chrome, Docs", "Golf words: Putt, Bogey, Birdie, Caddie",
     "Ryan Gosling films: Barbie, La La Land, First Man, The Notebook", "Finishes: Matte, Gloss, Satin, Pearl", "Drive>2 Drive>3 Chrome>4"),
    (2, "Card games: Uno, Rummy, Teen Patti, Poker", "Counting in Spanish: Dos, Tres, Cuatro, Cinco",
     "___ face: Baby, Game, Type, Smiley", "___ shower: Meteor, Bridal, Cold, Rain", "Uno>2 Poker>3 Baby>4"),

    (3, "Measurements: Yard, Inch, Mile, Meter", "___ball: Foot, Basket, Eye, Meat",
     "___stick: Lip, Chop, Drum, Pogo", "Private ___: School, Jet, Island, Chef", "Foot>1 Yard>3 Meter>3 Meat>3 Eye>4"),
    (3, "Teeth: Molar, Wisdom, Incisor, Milk", "Trains: Bullet, Express, Steam, Toy",
     "___ shake: Hand, Harlem, Protein, Shamrock", "A number is hiding inside: Freight, Canine, Often, Stone", "Canine>1 Freight>2 Milk>3"),
    (3, "Small boats: Canoe, Dinghy, Raft, Gondola", "Hondas: Accord, Pilot, Odyssey, Fit",
     "TV episodes: Finale, Bottle, Reunion, Crossover", "Same forwards and backwards: Kayak, Radar, Level, Civic", "Kayak>1 Civic>2 Pilot>3"),
    (3, "They have strings: Guitar, Kite, Violin, Puppet", "They have scales: Fish, Dragon, Snake, Bathroom",
     "They have needles: Cactus, Compass, Syringe, Evergreen", "They have keys: Piano, Map, Janitor, Florida", "Piano>1 Piano>2 Map>2 Guitar>2 Violin>2"),
    (3, "Homes: Igloo, Cabin, Condo, Mansion", "In the bathroom: Loofah, Razor, Soap, Bath mat",
     "On TV: Sitcom, Drama, Cartoon, Game show", "English words from Hindi: Shampoo, Pajamas, Bungalow, Thug", "Shampoo>2 Bungalow>1 Soap>3"),
    (3, "In the kitchen drawer: Spoon, Whisk, Peeler, Ladle", "They bend: Elbow, Wrist, Hip, Shoulder",
     "Dark ___: Chocolate, Mode, Horse, Matter", "Silent K: Knight, Knee, Knife, Knot", "Knife>1 Knee>2 Knight>3"),
    (3, "Insects: Ant, Wasp, Moth, Cricket", "Sports: Hockey, Rugby, Polo, Golf",
     "Shirts: Hawaiian, Flannel, Henley, Oxford", "They sound like letters: Queue, Bee, Tea, Why", "Bee>1 Cricket>2 Polo>3 Rugby>3"),
    (3, "Pets: Hamster, Gerbil, Iguana, Guinea pig", "Metals: Nickel, Copper, Iron, Platinum",
     "Pop ___: Tart, Quiz, Corn, Art", "___fish: Cat, Sword, Star, Gold", "Cat>1 Gold>2 Star>3"),
    (3, "Hairdos: Braid, Ponytail, Wig, Bun", "Peter Pan: Smee, Wendy, Nana, Tiger Lily",
     "Rubber ___: Band, Stamp, Soul, Glove", "Boxing moves: Jab, Hook, Duck, Weave", "Weave>1 Hook>2 Duck>3 Band>1"),
    (3, "Goes in biryani: Rice, Saffron, Ghee, Mint", "Universities: Duke, Brown, Yale, Stanford",
     "Colors: Violet, Ivory, Teal, Beige", "Soap brands: Dove, Dial, Lux, Lifebuoy", "Rice>2 Saffron>3 Mint>3 Brown>3 Ivory>4"),
    (3, "Furniture: Sofa, Desk, Stool, Bookcase", "Meats: Brisket, Ribs, Sausage, Pork chop",
     "In the orchestra: Tuba, Cello, Flute, Cymbal", "A drink is hiding inside: Chair, Steak, Drum, Engine", "Chair>1 Steak>2 Drum>3"),
    (3, "Hit: Punch, Slap, Smack, Thump", "The real deal: Legit, Authentic, True, Genuine",
     "___line: Clothes, Conga, Dead, Pipe", "Currencies: Pound, Rupee, Real, Won", "Pound>1 Real>2 Punch>3"),
    (3, "Vegetables: Radish, Carrot, Turnip, Celery", "Cheeses: Paneer, Brie, Feta, Gouda",
     "Ginger ___: Ale, Snap, Root, Tea", "Slang for money: Bread, Dough, Cheddar, Cabbage", "Cabbage>1 Cheddar>2 Bread>3 Root>1"),
]


def parse(board):
    """[(link, [four words])], easiest group first."""
    out = []
    for g in board[1:5]:
        link, words = g.rsplit(": ", 1)
        out.append((link, words.split(", ")))
    return out


class Links(Mode):
    id, icon, name, tag = "links", "🧵", "Loose Threads", "Find the four that match"
    order = 22
    how = "Everyone gets the same sixteen words. Race to find the four hidden groups of four."
    min_players = 2
    group, best = "mind", (2, 8)
    steps = ["Sixteen words hide four groups of four", "Tap four that belong together, then Check",
             "Be first to a group for the most points"]
    bots_ok = False
    screen_every, phone_every = 15, 60          # phones run their own clocks: one small message a second is plenty
    SETTINGS = (
        setting("boards", "Boards", (1, 2, 3, 4, 5), 3),
        setting("time", "Time for each board", (90, 120, 180, 240), 180, "s"),
        setting("level", "Difficulty", ("gentle", "mixed", "tricky"), "mixed"),
        setting("freeze", "Freeze after a wrong guess", (3, 6, 10), 6, "s"),
        setting("hint", "Say when you're one away", (True, False), True),
    )

    def __init__(self, room, players, seed=None):
        super().__init__(room, players, seed)
        self.used = room.__dict__.setdefault("links_seen", [])      # so a rematch gets new boards; oldest first
        self.n, self.boards = 0, self.opt["boards"]
        self.gone = {p.id: 0.0 for p in self.ps}                    # seconds since we last had their phone
        self.away, self.quiet = 0.0, 0
        self.next_board()

    # ---- people ----
    def here(self):
        return [p for p in self.ps if p.connected and self.room.players.get(p.id) is p]

    def racing(self):
        """Still looking for groups. A phone that has only just dropped still counts."""
        return [p for p in self.ps if len(self.found[p.id]) < 4 and self.gone[p.id] < GRACE]

    # ---- boards ----
    def pick(self):
        last = self.boards > 1 and self.n == self.boards
        want = {"gentle": 1, "tricky": 3}.get(self.opt["level"]) or (1 if self.n == 1 else 3 if last else 2)
        fresh = [i for i in range(len(BOARDS)) if i not in self.used]
        if not fresh:                                               # every board played tonight: start on the oldest
            fresh = self.used[:10]
            del self.used[:10]
        near = min(abs(BOARDS[i][0] - want) for i in fresh)
        i = self.rng.choice([i for i in fresh if abs(BOARDS[i][0] - want) == near])
        self.used.append(i)
        return i

    def next_board(self):
        if self.n >= self.boards or self.quiet >= 2:
            self.end_game()
            return
        self.n += 1
        self.which = self.pick()
        self.groups = parse(BOARDS[self.which])
        self.words = [w for _, ws in self.groups for w in ws]
        self.rng.shuffle(self.words)
        self.sets = [frozenset(self.words.index(w) for w in ws) for _, ws in self.groups]
        ids = [p.id for p in self.ps]
        self.found = {i: [] for i in ids}                           # player -> [(group, points)]
        self.by = [[] for _ in range(4)]                            # group -> [(player, points)], first finder first
        self.tried = {i: set() for i in ids}
        self.wrong = {i: 0 for i in ids}
        self.ice = {i: 0.0 for i in ids}
        self.notes = {i: "" for i in ids}
        self.gain = {i: 0 for i in ids}
        self.calls, self.called = {}, {}                            # finishers bet on who's next
        self.done, self.news = [], None
        self.shown = self.named = 0
        self.touched = False
        self.phase, self.timer = "ready", READY
        self.event("ready")

    def end_game(self):
        if max(self.scores.values()) > 0:
            self.finish_by_score()
        else:
            self.finish("Nobody found a thread!", "Those words are still out there somewhere.")

    def step(self, dt):
        if self.over:
            return
        here = self.here()
        for p in self.ps:
            self.gone[p.id] = 0.0 if any(p is q for q in here) else self.gone[p.id] + dt
        if not here:                                                # the internet hiccuped: hold everything
            if self.away == 0:
                self.dirty = True
            self.away += dt
            if self.away > HOLD:
                self.end_game()
            return
        if self.away:
            self.away, self.dirty = 0.0, True
        self.timer -= dt
        if self.phase == "ready":
            if self.timer <= 0:
                self.phase, self.timer = "play", float(self.opt["time"])
                self.event("go")
        elif self.phase == "play":
            for i in self.ice:
                self.ice[i] = max(0.0, self.ice[i] - dt)
            if self.timer <= 0 or not self.racing():
                self.quiet = 0 if self.touched else self.quiet + 1
                self.phase, self.timer = "reveal", OUTRO
                self.event("stop", early=self.timer > 0 and bool(self.done))
        elif self.phase == "reveal":
            if self.shown > self.named and self.timer <= STEP - NAME:
                self.named += 1
                self.event("named", ok=bool(self.by[self.named - 1]))
            elif self.timer <= 0:
                if self.shown < 4:
                    self.shown, self.timer = self.shown + 1, STEP
                    self.event("shown")
                else:
                    self.phase, self.timer = "scores", SCORES
                    self.event("scores")
        elif self.timer <= 0:
            self.next_board()

    # ---- phones ----
    def on_msg(self, p, d):
        if self.over or self.phase != "play" or p.id not in self.found or not isinstance(d, dict):
            return
        if d.get("t") == "try":
            w = d.get("w")
            if d.get("n") == self.n and isinstance(w, list) and len(w) == 4 and all(type(i) is int and 0 <= i < 16 for i in w):
                self.guess(p, frozenset(w))
        elif d.get("t") == "call":
            who = d.get("id")
            if type(who) is int and p.id in self.done and p.id not in self.calls and p.id not in self.called \
                    and len(self.racing()) > 1 and any(q.id == who for q in self.racing()):
                self.calls[p.id], self.dirty = who, True

    def guess(self, p, four):
        mine = {g for g, _ in self.found[p.id]}
        if len(four) != 4 or len(mine) == 4 or self.ice[p.id] > .35 or any(four & self.sets[g] for g in mine):
            return                                                  # .35: their clock may run a touch ahead of ours
        self.touched = self.dirty = True
        if four in self.sets:
            self.claim(p, self.sets.index(four))
            if len(self.found[p.id]) == 3:                          # the last four are all that's left
                self.claim(p, next(g for g in range(4) if g not in {g for g, _ in self.found[p.id]}))
                self.complete(p)
            else:
                self.event("found", id=p.id)
        elif four in self.tried[p.id]:
            self.notes[p.id] = "You already tried those four."
        else:
            self.tried[p.id].add(four)
            self.ice[p.id] = self.opt["freeze"] + 2.0 * min(4, self.wrong[p.id])
            self.wrong[p.id] += 1
            near = self.opt["hint"] and max(len(four & s) for s in self.sets) == 3
            self.notes[p.id] = "So close! One word is wrong." if near else "Those four don't go together."
            self.buzz.append((p.id, "hit"))
            self.news = {"id": p.id, "k": "knot", "v": 0}           # never say "one away" on the TV
            self.event("knot", id=p.id)

    def pay(self, pid, points):
        self.gain[pid] += points
        self.scores[pid] += points

    def claim(self, p, g):
        place = len(self.by[g])
        points = round(VALUES[g] * SHARE[min(place, 3)] / 5) * 5
        self.by[g].append((p.id, points))
        self.found[p.id].append((g, points))
        self.pay(p.id, points)
        self.notes[p.id] = f"First to find it! +{points}" if place == 0 else f"Got it! +{points}"
        self.news = {"id": p.id, "k": "first" if place == 0 else "found", "v": points}

    def complete(self, p):
        bonus = (0 if self.done else FIRST) + (0 if self.wrong[p.id] else CLEAN)
        self.pay(p.id, bonus)
        for who, pick in list(self.calls.items()):                  # did anyone see that coming?
            self.called[who] = pick == p.id
            if pick == p.id:
                self.pay(who, CALL)
            del self.calls[who]
        if not self.done:
            self.timer = min(self.timer, RUSH)
        self.done.append(p.id)
        self.news = {"id": p.id, "k": "done", "v": self.gain[p.id]}
        self.event("done", id=p.id, first=len(self.done) == 1)

    # ---- what everyone sees ----
    def clock(self):
        return max(0, -int(-self.timer // 1))

    def screen(self):
        rows = []
        for g, (link, _) in enumerate(self.groups):
            r = {"v": VALUES[g], "by": self.by[g]}
            if g < self.shown:
                r["w"] = sorted(self.sets[g])
            if g < self.named:
                r["link"] = link
            rows.append(r)
        return {"phase": self.phase, "timer": self.clock(), "n": self.n, "boards": self.boards, "rows": rows,
                "words": [] if self.phase == "ready" else self.words, "news": self.news if self.phase == "play" else None,
                "prog": {i: len(f) for i, f in self.found.items()}, "stuck": [i for i, s in self.ice.items() if s > 0],
                "done": self.done, "gain": self.gain, "held": self.away > 0}

    def phone(self, p):
        i = p.id
        out = {"phase": self.phase, "timer": self.clock(), "n": self.n, "boards": self.boards,
               "score": self.scores[i], "gain": self.gain[i]}
        if self.phase == "play":
            out.update(words=self.words, note=self.notes[i], wrong=self.wrong[i], ice=round(self.ice[i], 1),
                       found=[{"g": g, "pts": v, "link": self.groups[g][0], "w": sorted(self.sets[g])} for g, v in self.found[i]])
            if i in self.done:
                left = self.racing()
                out.update(place=self.done.index(i) + 1, clean=not self.wrong[i], call=self.calls.get(i), called=self.called.get(i),
                           left=[{"id": q.id, "n": q.name, "c": q.color, "k": len(self.found[q.id])} for q in left])
            elif self.done:
                out["rush"] = True
        elif self.phase in ("reveal", "scores"):
            mine = dict(self.found[i])
            out["rows"] = [{"link": self.groups[g][0], "w": self.groups[g][1], "pts": mine.get(g, 0)} for g in range(self.named)]
        return out
