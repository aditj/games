"""Every question Hot Seat can ask. One per line, parts split by |. {x} is the person in the chair."""


def _rows(block, parts):
    rows = [[c.strip() for c in line.split("|")] for line in block.strip().splitlines() if line.strip()]
    assert all(len(r) == parts for r in rows), [r for r in rows if len(r) != parts]
    return rows


# What they read while writing | what everyone else reads | four options
CHOICE = _rows("""
A pigeon walks into your kitchen like it pays rent. What do you do? | A pigeon walks into {x}'s kitchen like it pays rent. What does {x} do? | Name it immediately | Leave and let it have the flat | Negotiate using toast | Scream, then film it
You wave back at someone who wasn't waving at you. What do you do? | {x} waves back at someone who wasn't waving. What does {x} do? | Turn the wave into a stretch | Keep waving and commit | Think about it for nine years | Go over and make a friend
The waiter brings you the wrong meal. What do you do? | The waiter brings {x} the wrong meal. What does {x} do? | Eat it and say it's lovely | Politely send it back | Whisper about it all night | Decide it was fate
You have the house to yourself for a night. By 9pm you are... | {x} has the house to themselves. By 9pm {x} is... | Singing to a full imaginary arena | Asleep with every light on | Eating dinner over the sink | Reorganising one single drawer
You find a spider in the shower. It's... | {x} finds a spider in the shower. It's... | Its shower now | Going out in a cup, gently | Getting a name and a backstory | A job for literally anyone else
Your phone rings from an unknown number. What do you do? | {x}'s phone rings from an unknown number. What does {x} do? | Watch it ring in fear | Answer in a business voice | Decline, then look it up | Answer and say nothing
You're running late. The text you send says... | {x} is running late. The text says... | "Five minutes away" from the shower | "Leaving now" while truly leaving | Nothing. It's a surprise | A full weather and traffic report
A film makes you cry on a plane. What do you do? | A film makes {x} cry on a plane. What does {x} do? | Blame the altitude | Weep openly and order a juice | Pretend to sneeze | Recommend it to the next seat
Someone says "tell us a fun fact about yourself." What do you do? | Someone says "tell us a fun fact about yourself." What does {x} do? | Go completely blank | Have one polished and ready | Make one up on the spot | Say "I'm not that fun"
You burn dinner for guests. What do you do? | {x} burns dinner for guests. What does {x} do? | Call it smoky and serve it | Have pizza on the way already | Blame the oven by name | Tell them before they sit down
You get a bad haircut. What do you do? | {x} gets a bad haircut. What does {x} do? | Say "I love it" and tip well | Become a hat person | Fix it at home, making it worse | Send photos to everyone at once
You're handed the aux cable at a party. You play... | {x} is handed the aux cable at a party. {x} plays... | A guilty pleasure, loudly | Something nobody has heard of | The same three songs as always | Whatever stops people complaining
You find £20 in an old coat. It becomes... | {x} finds £20 in an old coat. It becomes... | Snacks within the hour | A secret emergency fund | Lost again in another coat | A round of drinks for everyone
What do you do at a hotel breakfast buffet? | What does {x} do at a hotel breakfast buffet? | Take pastries for later in a napkin | Have three breakfasts, in order | Sleep straight through it | Take charge of the toaster
You're in a haunted house with friends. You are... | {x} is in a haunted house with friends. {x} is... | At the front, unbothered | Using a friend as a shield | Apologising to the ghosts | Waiting in the car
Someone starts singing happy birthday to you in public. What do you do? | Someone starts singing happy birthday to {x} in public. What does {x} do? | Conduct the whole restaurant | Stare at the cake for safety | Join in by accident | Hide in the toilets early
A stranger's dog runs up to you. What do you do? | A stranger's dog runs up to {x}. What does {x} do? | Greet the dog, ignore the human | Stand very still and hope | Ask the dog about its day | Flinch, then deny it
You are lost in a new city. What do you do? | {x} is lost in a new city. What does {x} do? | Walk faster to look confident | Ask the first kind face | Spin the phone map around | Declare it part of the plan
Your team wins at bowling. What do you do? | {x}'s team wins at bowling. What does {x} do? | Do a victory lap | Say "it's just a game", glowing | Demand a rematch to win twice | Ask who won
You accidentally like a photo from four years ago. What do you do? | {x} accidentally likes a photo from four years ago. What does {x} do? | Throw the phone across the room | Like nine more to look casual | Unlike it and move abroad | Comment "great photo"
You're given a very ugly jumper as a gift. What do you do? | {x} is given a very ugly jumper as a gift. What does {x} do? | Wear it and end up loving it | Wear it once, for the photo | Regift it to a cousin | Overact being delighted
There's one slice of pizza left. What do you do? | There's one slice of pizza left. What does {x} do? | Eat it before anyone speaks | Say "you have it", dying inside | Cut it into tiny equal bits | Start a formal debate
You're queueing and someone pushes in. What do you do? | Someone pushes in front of {x} in a queue. What does {x} do? | Tut at a professional level | Say something, very nicely | Tell the story for a month | Assume it's an emergency
You wake up famous. It's for... | {x} wakes up famous. It's for... | Falling over beautifully | A song made as a joke | Being rude to a politician | An accidental world record
Your suitcase weighs too much at the airport. What do you do? | {x}'s suitcase weighs too much at the airport. What does {x} do? | Put on four jumpers | Pay up and sulk | Repack on the floor in public | Hand things to a friend
You're the last to leave a party Why? | {x} is the last to leave a party. Why? | Of a deep chat in the kitchen | Of all the washing up | Of a nap on the coats | Of unfinished dip
A raccoon steals your sandwich. What do you do? | A raccoon steals {x}'s sandwich. What does {x} do? | Respect the hustle | Give chase | Offer it the crisps as well | Write a strongly worded review
You join a gym. What happens? | {x} joins a gym. What happens? | Two visits, daily talk about it | Best friends with all the staff | Only there for the nice showers | Worryingly strong by week four
You're asked to give a speech at a wedding. What do you do? | {x} is asked to give a speech at a wedding. What does {x} do? | Cry by the second sentence | Have cards, slides and a pointer | Wing it and somehow triumph | Tell the one story you mustn't
You hear a noise downstairs at 3am. What do you do? | {x} hears a noise downstairs at 3am. What does {x} do? | Grab a very silly weapon | Pull the duvet up. Solved | Shout "hello?" like in a film | Hope the burglar tidies up
At karaoke, you are... | At karaoke, {x} is... | The one who won't give the mic back | In charge of tambourine | Hiding until the third drink | Quietly, shockingly good
You see your teacher from school in a shop. What do you do? | {x} sees an old teacher in a shop. What does {x} do? | Hide behind the cereal | Run over for a catch-up | Stand up straighter | Call them "mum" again
You're building flat-pack furniture. What do you do? | {x} is building flat-pack furniture. What does {x} do? | Throw the instructions away first | Follow each step like a surgeon | End up with six spare screws | Hold the torch and give advice
A genie gives you one small wish. You ask for... | A genie gives {x} one small wish. {x} asks for... | Socks that never go missing | Always finding a parking spot | Perfect toast, for life | To win every petty argument
Your flight is delayed six hours. What do you do? | {x}'s flight is delayed six hours. What does {x} do? | Build a nest out of coats | Make friends with the whole gate | Read every fact about the plane | Spend £40 on snacks and regret
You're on a cooking show. You lose for... | {x} is on a cooking show. {x} loses for... | Eating the ingredients | Arguing with the judges | Never turning on the oven | Plating up on the floor
You get into a lift with your boss. What do you do? | {x} gets into a lift with the boss. What does {x} do? | Talk about the weather in detail | Pretend to get a call | Pitch a wild idea | Press the wrong button to escape
A child asks you if magic is real. What do you do? | A child asks {x} if magic is real. What does {x} do? | Swear them to secrecy and say yes | Do a terrible coin trick | Explain the science, at length | Ask the child for their view
You're invited to a costume party tonight. You go as... | {x} is invited to a costume party tonight. {x} goes as... | Whatever a bedsheet can become | Something needing two weeks' work | "A tired person" | A pun nobody understands
You're stuck behind slow walkers. What do you do? | {x} is stuck behind slow walkers. What does {x} do? | Overtake via the road | Sigh so the whole street hears | Slow down and join them | Pretend to be with them
Your plant is dying. What do you do? | {x}'s plant is dying. What does {x} do? | Give it a pep talk | Swap it and tell no one | Water it until it's worse | Say it's just resting
You win a goldfish at a fair. Its name is... | {x} wins a goldfish at a fair. Its name is... | A normal human name like Kevin | Something from mythology | Fish | Named after an ex, for closure
What do you do at a museum? | What does {x} do at a museum? | Read every single label | Head straight for the café | Pose like all the statues | Quietly make up the history
You're in a group photo. You're the one... | In a group photo, {x} is the one... | Blinking | Saying "one more, just in case" | Pulling a face too early | Half out of the frame
Your neighbour plays loud music at midnight. What do you do? | {x}'s neighbour plays loud music at midnight. What does {x} do? | Bang once on the wall, then hide | Turn up at the door to join in | Learn to like the album | Write a note and never post it
Someone spoils the ending of your show. What do you do? | Someone spoils the ending of {x}'s show. What does {x} do? | Never forgive them | Admit to looking it up already | Pretend not to have heard | Spoil one back, instantly
You're trusted with a secret. It lasts... | {x} is trusted with a secret. It lasts... | Until the grave | Until the first funny look | One best friend's worth of telling | About a minute, then it's forgotten
You're trying to sleep. Your brain offers... | {x} is trying to sleep. {x}'s brain offers... | Something awkward from 2014 | A full plan for a new life | One line of a song, forever | Nothing. Out in ten seconds
You're at a zoo. You'd get in trouble for... | At a zoo, {x} would get in trouble for... | Trying to free the penguins | Talking back to a parrot | Tapping "do not tap" glass | Arguing over a map
You're chased by a goose. What do you do? | {x} is chased by a goose. What does {x} do? | Run without dignity | Stand tall and honk back | Sacrifice a friend | Try to reason with it
There's a talent show at work. You do... | There's a talent show at work. {x} does... | Magic, badly, with confidence | A dance rehearsed for weeks | The lights, thank goodness | A very accurate boss impression
Autocorrect sends something awful to your family. What do you do? | Autocorrect sends something awful to {x}'s family. What does {x} do? | Send twelve corrections | Leave the group chat | Double down on it | Claim to have been hacked
You see a "wet paint" sign. What do you do? | {x} sees a "wet paint" sign. What does {x} do? | Touch it to be sure | Walk past like an adult | Lean on it by mistake | Warn strangers for ten minutes
You're a ghost. You spend eternity... | {x} is a ghost. {x} spends eternity... | Moving people's keys slightly | Watching telly over shoulders | Being too polite to haunt | Gossiping with the other ghosts
You get one day as a cat. What do you do? | {x} gets one day as a cat. What does {x} do? | Knock glasses off tables | Sleep through the entire thing | Sit on a laptop during a meeting | Get stuck up a tree by ten
The smoke alarm needs a battery and beeps all night. What do you do? | {x}'s smoke alarm beeps all night for a battery. What does {x} do? | Fix it at once, in pants | Learn to live with the beep | Take the whole ceiling apart | Move to the sofa in protest
""", 6)

# You | everyone else | lowest | highest | unit
NUMBER = _rows("""
How many alarms do you set for an early flight? | How many alarms does {x} set for an early flight? | 0 | 15 | alarms
What percentage is your phone battery on right now? | What percentage is {x}'s phone battery on right now? | 0 | 100 | %
How many minutes do you spend in the shower? | How many minutes does {x} spend in the shower? | 1 | 45 | min
How many mugs are in your kitchen? | How many mugs are in {x}'s kitchen? | 0 | 40 | mugs
How many hours could you last without your phone? | How many hours could {x} last without a phone? | 0 | 72 | hours
How many slices of pizza can you eat in one sitting? | How many slices of pizza can {x} eat in one sitting? | 1 | 24 | slices
How many days in a row would you wear the same jeans? | How many days in a row would {x} wear the same jeans? | 1 | 30 | days
How many pairs of shoes do you own? | How many pairs of shoes does {x} own? | 1 | 50 | pairs
Out of 100, how good a driver are you? | Out of 100, how good a driver does {x} claim to be? | 0 | 100 | /100
Out of 100, how well would you survive a zombie outbreak? | Out of 100, how well does {x} think they'd survive a zombie outbreak? | 0 | 100 | /100
How many cups of tea or coffee do you drink in a day? | How many cups of tea or coffee does {x} drink in a day? | 0 | 12 | cups
How many plants have died in your care? | How many plants have died in {x}'s care? | 0 | 50 | plants
How many times do you snooze your alarm? | How many times does {x} snooze the alarm? | 0 | 12 | times
How many countries have you set foot in? | How many countries has {x} set foot in? | 1 | 60 | countries
How many seconds could you hold a plank, today, in those clothes? | How many seconds could {x} hold a plank, today, in those clothes? | 0 | 240 | sec
How many geese could you take in a fair fight? | How many geese could {x} take in a fair fight? | 0 | 30 | geese
How many times have you fallen over in public this year? | How many times has {x} fallen over in public this year? | 0 | 20 | times
How old were you at your first kiss? (Never? Ask for another.) | How old was {x} at their first kiss? | 4 | 40 | years old
How many hours of sleep is your perfect night? | How many hours of sleep is {x}'s perfect night? | 3 | 14 | hours
How many keys are on your keyring? | How many keys are on {x}'s keyring? | 0 | 20 | keys
How many jars and sauces are in your fridge door? | How many jars and sauces are in {x}'s fridge door? | 0 | 30 | jars
How many minutes late are you, on average? | How many minutes late is {x}, on average? | 0 | 60 | min
How many songs can you sing start to finish, every word? | How many songs can {x} sing start to finish, every word? | 0 | 100 | songs
What age do you feel on the inside? | What age does {x} feel on the inside? | 3 | 99 | years old
How many biscuits is "a few biscuits"? | How many biscuits does {x} mean by "a few biscuits"? | 1 | 20 | biscuits
How many times have you seen your favourite film? | How many times has {x} seen their favourite film? | 1 | 50 | times
How many people could you invite to your birthday before it got stressful? | How many people could {x} invite to a birthday before it got stressful? | 1 | 80 | people
How many tabs are open in your phone's browser? (Go and look.) | How many tabs are open in {x}'s phone browser? | 0 | 500 | tabs
How many jumpers and hoodies do you own? | How many jumpers and hoodies does {x} own? | 1 | 40 | tops
How many metres could you swim without stopping? | How many metres could {x} swim without stopping? | 0 | 1000 | m
How many pillows are on your bed? | How many pillows are on {x}'s bed? | 0 | 12 | pillows
How many minutes from waking up to leaving the house? | How many minutes does {x} need from waking up to leaving the house? | 3 | 150 | min
""", 5)

# Everyone sees the same words. "Who said this?"
TEXT = _rows("""
The most embarrassing song I know every word to
The thing I'm weirdly competitive about
My most irrational fear
The food I'd defend in court
The lie I tell most often
A smell that takes me straight back to being a kid
The worst thing I've ever cooked
What I wanted to be when I was seven
The hill I will die on
My most useless talent
The strangest thing in my bag or pockets right now
Something I'm banned from, officially or not
The app I'd be ashamed for you to check my screen time on
The worst present I've ever given someone
The word I can never spell
What I'd be arrested for
The last thing I looked up on my phone
The sound I hate most in the world
The best thing I've ever found on the street
What I do when I think nobody's looking
The weirdest thing I believed as a child
The household job I pretend not to know how to do
My go-to order when I can't decide
The celebrity I'd be friends with by the end of lunch
The thing I own too many of
The most dramatic thing I've done over something tiny
The worst haircut I've had, described in a few words
The last thing that made me properly laugh
My signature dance move, described
The thing I always forget to pack
The film I pretend to have seen
What my pet would say about me, real or imaginary
A tiny thing that ruins my whole day
The nickname I'm trying to leave behind
The snack I hide from other people
The place I'd go if I had to vanish tomorrow
The most trouble I got into at school
The thing I'd save second in a fire, after the living
The title of my life story
The worst advice I've ever followed
""", 1)

# Everyone answers the same one, by tapping. "Which two of us both said...?"
ALL = _rows("""
Stuck in a lift. First move? | Press every button | Sit down and accept it | Start a group chat | Eat the emergency snack
Best seat in the car? | Driver. Always the driver | Front, with full music control | Back window, headphones in | Boot, with the dog
You can only keep one. Which? | Cheese | Chocolate | Crisps | Bread
Zombies are coming. Your job in the group is... | Leader, self-appointed | Cook | Lookout, but napping | First one gone
Which superpower would you misuse the most? | Being invisible | Reading minds | Stopping time | Flying
The perfect Sunday starts with... | A huge breakfast | No alarm and no plans | A walk, annoyingly early | Cleaning, but happily
Which small crime would you do? | Eating a grape in the shop | Taking the hotel towels | Using someone's streaming login | Parking "just for a minute"
You're a kitchen item. Which? | A sharp knife | A wooden spoon | The drawer of odd things | A kettle, always on
What's your place in the group chat? | Replies in seconds | Reads it, says nothing | Only sends pictures | Forty unread, no shame
Which would you rather fight? | One horse-sized duck | A hundred duck-sized horses | One very calm bear | My own clone
What's the worst? | Wet socks | A slow walker | One bar of signal | Someone chewing loudly
On holiday you're the one with... | The plan, in a spreadsheet | The camera | The sunburn | No idea where we are
Pick a way to arrive at a party. | Exactly on time | An hour late with an excuse | Early, to help | Unannounced, with a stranger
If we robbed a bank, you'd be... | The brains | The getaway driver | The distraction | The one who gets us caught
Which era would you visit? | Dinosaurs, briefly | Ancient Rome | The 1970s | Two hundred years from now
What do you do with leftovers? | Eat them cold at midnight | Label them neatly | Forget them for a month | There are never leftovers
Pick your walk-on music. | Heavy metal | A full orchestra | Cheesy pop | Just footsteps and menace
You meet your future self. First question? | Are we rich? | Are we happy? | What did we do to our hair? | Who won all the arguments?
""", 5)

# The final: everyone answers, then everyone matches answers to people.
FINAL = _rows("""
Describe your bedroom right now in three words
Your dying words would probably be...
You're a perfume. What is it called?
What would your warning label say?
You open a shop. What does it sell?
The one rule on your private island
What's written on your gravestone?
Your wrestling name
What will you be famous for at eighty?
You get one minute on live TV. What do you talk about?
Your perfect day, in four words or fewer
What would we find you doing at 3am?
The title of the song about you
You're a cocktail. What's in you?
""", 1)

# Ready-made questions people can ask about themselves | five wrong answers that could be true of anyone
STARTERS = _rows("""
What was I scared of as a kid? | The hoover | Clowns | The plughole | Escalators | My uncle's beard
What was my first ever job? | Paper round | Washing dishes | Babysitting | Shoe shop | Handing out leaflets
What have I broken and never owned up to? | A window | Mum's vase | A hire car | The office printer | A friend's chair
Where have I fallen asleep that I shouldn't have? | At the cinema | On a night bus | In a meeting | At a wedding | In the bath
What did I once cry about for no good reason? | A dropped ice cream | A bread advert | Losing at cards | A lost sock | A cartoon dog
What's the oddest thing I've eaten? | Dog biscuits | A whole lemon | Ants | Cat food | Candle wax
What was my most regrettable fashion phase? | Fingerless gloves | Three belts at once | A pork pie hat | Bleached tips | Neon leg warmers
Which famous person did I have a crush on? | A newsreader | A cartoon fox | A boy band drummer | A TV chef | A weather presenter
What do I do to calm down? | Hoover the stairs | Watch trains | Bake bread | Count ceiling tiles | Reread old texts
What did I spend far too much money on? | A coffee machine | One pair of jeans | Concert tickets | A robot hoover | A phone case
What did I get in trouble for at school? | Selling sweets | Answering back | A water fight | Forging a note | Laughing in assembly
What's my most annoying habit? | Humming | Leaving lights on | Cracking my knuckles | Finishing sentences | Losing my keys
What am I secretly proud of? | My handwriting | Reverse parking | My omelettes | A swimming badge | My plant collection
How did I get my best scar? | Falling off a bike | A tin of beans | A fence | A cat called Susan | Ice skating
What would I bring to a desert island? | A pillow | Hot sauce | A guitar | A pack of cards | My toothbrush
What did I tell everyone I could do, but can't? | Speak Spanish | Ski | Play the piano | Whistle | Juggle
What's the first thing I'd do as a millionaire? | Quit by text | Buy a boat | Hire a chef | Get a pony | Sleep for a week
What's the longest I've gone without washing my hair? | 3 days | 5 days | 8 days | 2 weeks | 1 month
What was my first pet called? | Biscuit | Gerald | Mittens | Captain | Speedy
What do I always say when I'm lying? | "Honestly" | "Trust me" | "To be fair" | "Fun fact" | "Anyway"
What's the worst date I've been on? | They brought their mum | We got locked in | I fell in a pond | They cried | I paid twice
What would make me leave a party at once? | Charades | A live snake | Bad crisps | Group singing | My ex's band
Who would play me in a film? | A labrador | A stern librarian | A puppet | Someone much taller | My own cousin
What's the most rebellious thing I've ever done? | Skipped a class | Dyed my hair | Climbed a roof | Ignored a satnav | Left without a coat
""", 6)

# Wrong answers for a question somebody made up themselves, by its first word.
SPARE = {
    "where": ["In a car park", "At a bus stop", "At my nan's", "On a beach", "In the garden", "In a lift"],
    "who": ["My cousin", "A neighbour", "My old teacher", "A total stranger", "My dentist", "The postman"],
    "when": ["Last summer", "At school", "On my birthday", "Last week", "On New Year's Eve", "Years ago"],
    "why": ["I was bored", "I lost a bet", "I was hungry", "Someone dared me", "I got lost", "I panicked"],
    "how": ["By accident", "With great care", "Very badly", "With help", "In the dark", "Far too fast"],
    "yes": ["Yes", "No", "Only once", "Not that I'll admit", "Twice, sadly", "Almost"],
    "what": ["A tambourine", "Cold toast", "A garden gnome", "Something with cheese", "A borrowed bike", "An old sock"],
}

COUNT = sum(map(len, (CHOICE, NUMBER, TEXT, ALL, FINAL, STARTERS)))
