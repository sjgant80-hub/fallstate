# questions2.py: round 2's questions. practice (the skill is trained on these), dev (settings are chosen on these), and a
# fresh exam nobody has seen. Nothing in the exam, and no topic in it, appears in practice, in dev or in round 1.
import json, random, re
OLD = json.load(open('data/questions.json', encoding='utf8'))
HOW = 'clean a barbecue|make a paper boat|season a wok|tie a bow|grow tomatoes on a balcony|sew a hem|make porridge|wash a duvet|oil a squeaky hinge|store fresh herbs|make a shopping list|peel a mango|keep a diary|clean a fish tank|make lemonade|polish shoes|hang wallpaper|clean a whiteboard|learn the guitar|cook a steak|make a budget for a trip|plant a hedge|mend a puncture in a paddling pool|make a bird feeder|remove candle wax from a carpet|look after a cactus|make a bed neatly|read music|clean an oven|make gravy|keep bananas fresh|sharpen scissors|make a scarecrow|learn to swim|cut my own fringe|build a snowman|roast a chicken|clean trainers|write a poem|make a kite|carve a pumpkin|freeze soup|teach a child to ride a bike|make a fruit salad|get ink off my hands|keep cut flowers alive|make hot chocolate|dry herbs|measure a room for a carpet|clear a foggy windscreen|fold a napkin|make a good cup of coffee|darn a sock|stop shoes from squeaking|plan a birthday party|clean a mirror without streaks|make popcorn|dig a pond|learn to type faster|make a sandwich for a picnic|warm up before a run|save water in the garden|remove a splinter|make mashed potatoes|clean a hairbrush|choose a pair of walking boots|make a treasure hunt|get a kite off a roof|wake up earlier|make a simple soup|keep a fire going|draw a face|stretch a tight pair of shoes|make ice cubes without a tray|grow strawberries|keep slugs off lettuce|check tyre pressure|make a paper snowflake|cook lentils|shuffle cards'.split('|')
WHAT = 'a pulley|a lever|a chimney|a map scale|a river delta|a cactus|a lighthouse|a compost bin|a chess opening|a peninsula|a noun|a violin|a thermostat|a bakery|a passport|a lunar month|a magnet|a kidney|a parliament|a receipt|a recipe|a sonnet|an ant colony|a bridge|a clutch|a dam|a hinge|a lens|a savings account|a tax|a kettle element|a barometer|a pyramid|a tunnel|a seed bank|a spring tide|a microscope|a museum|a cloud|a fable|a loan|a satellite|a canal|a spore|a hormone|a protein|a calorie|a vitamin|an insurance policy|an orchestra|a currency|a harvest|a planet|a mineral|a mammal|a reptile|a fuse|a circuit|a wind farm|a queue|a spice|a proverb|a referendum|a jury|a census|an orbit|an iceberg|a swamp|a geyser|a monsoon|a drought|a robot|a barcode|a search engine|a spreadsheet|a library|a tariff|a pension|a union|a charity'.split('|')
WHY = 'cars need oil|bread goes stale|we have eyebrows|the moon looks bigger near the horizon|knives go blunt|cheese has holes|snow is white|cats knead blankets|rivers bend|we sneeze|ears pop on a plane|ducks do not get wet|soap makes bubbles|leaves are green|fires need air|we laugh|jam keeps for months|wood creaks at night|puddles disappear|spiders make webs|people wear hats in winter|a ball bounces|fish have gills|roads crack in winter|babies cry|cut grass smells|we have two ears|clocks go forward in spring|bees dance|penguins huddle|tea goes cold|paint dries|a compass points north|batteries run out|we have fingerprints|a straw looks bent in water|garlic smells strong|elephants have big ears|pipes burst when it freezes|the tide goes out|toast lands butter side down|mushrooms grow after rain|we get wrinkles in the bath|plants lean towards a window|snakes shed their skin|dogs pant|a whistle is loud|ships are painted below the water|bicycles stay upright|chameleons change colour|hot air rises|crickets chirp|sugar dissolves faster in hot water|we get hungry|sand is hot in summer|windows steam up|trains have their own tracks|cakes sink in the middle|our legs ache after a long walk|shadows are long in the evening'.split('|')
# ---- the fresh exam: new topics, and half of it asked in ways practice never uses
EX_HOW = 'waterproof a pair of boots|fix a wobbly table|clean a paintbrush|make a sling for a sore arm|get chewing gum out of hair|keep a rabbit happy|make fresh pasta sauce|read a bus timetable|move a heavy sofa|make a sandcastle that lasts|clean a wooden chopping board|lay a table|put up a shelf|pick a good watermelon|dry a wet book|wire a plug|make jam|clear a blocked gutter|give a short speech|look after a sourdough starter|get rid of fruit flies|tune a ukulele|cook an artichoke|make a rope swing|clean suede'.split('|')
EX_WHAT = 'a glockenspiel|a kaleidoscope|a waterfall|a sauna|a sundew plant|a periscope|a trade wind|a quarry|a dictionary|a parachute|a hedgehog|a flood plain|a telescope|a village green|an anchor|a ballot|a bank statement|a tornado|a fjord|a wedding vow|a stethoscope|a crossword|a hot spring|a tortoise|a ferry'.split('|')
EX_OTHER = ['Why does my phone get warm?', 'Why do owls turn their heads so far?', 'Why does a guitar have a hole in it?', 'Why do some people snore?', 'Why does the kettle whistle?', 'Why do cows chew all day?', 'Why does ice cream melt?', 'Why do swans stay together?', 'Why does pepper make me sneeze?', 'Why do walls feel damp in winter?',
            'Explain how a zip works.', 'Explain how a seesaw balances.', 'Explain how a candle burns.', 'Explain how a toilet flushes.', 'Explain how a microwave heats food.', 'Explain how rain forms.', 'Explain how a pencil rubber works.', 'Explain how a lift goes up and down.', 'Explain how plants drink.', 'Explain how a torch works.',
            'My milk smells odd. What should I do?', 'I have a cold. What helps?', 'My houseplant is drooping. What is wrong?', 'It is too hot to sleep. Any ideas?', 'My zip is stuck. How can I free it?', 'My bike chain fell off. What now?', 'I am nervous about an exam. What can I do?', 'My soup is too salty. Can I save it?', 'My glasses keep sliding down. What can I do?', 'My shed door sticks. How do I fix it?',
            'Tell me about otters.', 'Tell me about bamboo.', 'Tell me about windmills.', 'Tell me about chalk.', 'Tell me about the violin family.', 'Tell me about hot air balloons.', 'Tell me about beavers.', 'Tell me about olive oil.', 'Tell me about the Arctic.', 'Tell me about marbles.',
            'Is it better to shower in the morning or at night?', 'Is it safe to eat snow?', 'Should I wash rice before cooking it?', 'Can you freeze cheese?', 'Do fish sleep?', 'Do plants need music?', 'Can a cat and a dog be friends?', 'Should I let bread cool before cutting it?', 'Can I leave a slow cooker on all day?', 'Does cold weather give you a cold?']

NAMES = 'Tom Ana Ben Lucy Omar Priya Jack Mei'.split()
def kinds(r):
    a, b, c, n = r.randint(4, 19), r.randint(2, 9), r.randint(2, 12), r.choice(NAMES)
    return {
        'shop': (f'A shop has {a} boxes with {b} pens in each box. It sells {min(c, a*b-1)} pens. How many pens are left?', a * b - min(c, a * b - 1)),
        'coins': (f'{n} has {a} coins. {n} finds {b} more and then gives away {min(c, a)}. How many coins does {n} have now?', a + b - min(c, a)),
        'train': (f'A train travels {a*10} miles each hour for {b} hours. How many miles does it travel?', a * 10 * b),
        'share': (f'{n} has {a*b} sweets and shares them equally between {b} friends. How many sweets does each friend get?', a),
        'pages': (f'A book has {a*10} pages. {n} reads {b*3} pages on Monday and {c} pages on Tuesday. How many pages are left?', a * 10 - b * 3 - c),
        'bus': (f'There are {a+10} people on a bus. {b} get off and {c} get on. How many people are on the bus now?', a + 10 - b + c),
        'rows': (f'A farmer plants {a} rows of {b} trees. How many trees does the farmer plant?', a * b),
        'price': (f'A cup costs {b} dollars and a plate costs {c} dollars. {n} buys one cup and two plates. How many dollars does {n} spend?', b + 2 * c),
        # never practised: these are only ever in the exam
        'eggs': (f'A hen lays {b} eggs every day. How many eggs does it lay in {a} days?', a * b),
        'rope': (f'A rope is {a*5} metres long. {n} cuts off {b} metres, and then another {c} metres. How long is the rope now, in metres?', a * 5 - b - c),
        'class': (f'A class has {a+3} girls and {b+5} boys. {c-1} children are away today. How many children are in class today?', a + 3 + b + 5 - (c - 1)),
        'jars': (f'{n} fills {a} jars with {b} biscuits each, and has {c} biscuits left over. How many biscuits are there altogether?', a * b + c),
        'points': (f'A team scores {a} points in the first game and twice as many in the second game. How many points does the team score in total?', a * 3),
    }
SEEN, UNSEEN = ['shop', 'coins', 'train', 'share', 'pages', 'bus', 'rows', 'price'], ['eggs', 'rope', 'class', 'jars', 'points']
def sums(seed, names, n, taken):
    r, out = random.Random(seed), []
    while len(out) < n:
        k = names[len(out) % len(names)]; q, a = kinds(r)[k]
        if a > 0 and q not in taken: taken.add(q); out.append({'q': q, 'a': a, 'kind': k})
    return out

practice = [f'How do I {x}?' for x in HOW] + [f'What is {x}?' for x in WHAT] + [f'Can you tell me why {x}?' for x in WHY] + [f'Why {x}?' for x in ()]
test = [f'How do I {x}?' for x in EX_HOW] + [f'What is {x}?' for x in EX_WHAT] + EX_OTHER
taken = {m['q'] for m in OLD['maths']}
test_sums = sums(5150, SEEN, 48, taken) + sums(5151, UNSEEN, 52, taken)
dev_sums, practice_sums = sums(5152, SEEN, 96, taken), sums(5153, SEEN, 640, taken)
random.Random(3).shuffle(practice); random.Random(4).shuffle(test)
for name, x in (('practice', practice), ('test', test)): assert len(set(x)) == len(x), name
# 100 sums would leave a pass or a fail to luck, so before the seal the exam grew to 400: 192 of practised kinds, 208 of kinds
# never practised. Made last, so nothing the skills had already practised on moved, and nothing here was ever seen by them.
import os
for f in ('data/questions-2-wide.json', 'data/questions-2-more.json'):
    if os.path.exists(f): taken |= {m['q'] for m in json.load(open(f, encoding='utf8'))}
test_sums = test_sums[:48] + sums(5154, [k for k in SEEN if k not in ('train', 'rows')], 144, taken) + test_sums[48:] + sums(5155, [k for k in UNSEEN if k != 'points'], 156, taken)
assert len(test) == 100 and len(test_sums) == 400 and len({m['q'] for m in test_sums}) == 400, (len(test), len(test_sums))
old = set(OLD['capture'] + OLD['dev'] + OLD['test']); practice = [q for q in practice if q not in old]; assert not old & set(test) and not old & set(practice), (old & set(practice), old & set(test))
topic = lambda x: re.sub(r'^(?:a|an|the)\s+', '', x)
assert not {topic(x) for x in HOW + WHAT + WHY} & {topic(x) for x in EX_HOW + EX_WHAT}
json.dump({'practice': practice, 'dev': OLD['dev'], 'test': test, 'practice_sums': practice_sums, 'dev_sums': dev_sums, 'test_sums': test_sums, 'kinds': {'practised': SEEN, 'new': UNSEEN}, 'frozen_test': OLD['test'], 'frozen_sums': OLD['maths']}, open('data/questions-2.json', 'w', newline='\n'), indent=1)
print({'practice': len(practice), 'test': len(test), 'practice_sums': len(practice_sums), 'dev_sums': len(dev_sums), 'test_sums': len(test_sums)})
