# questions5.py: round 5's exam. 100 ordinary questions nobody has asked before, 200 sums of the eight practised kinds, and 200
# of eight new kinds about 64 things that no practice has held. For 100 of those the list is changed to a house word, the way
# a business has its own name for a thing; one in four of those is a word that does not exist.
#   python tools/questions5.py  -> data/questions-5.json
import json, random, re, sys
sys.path.insert(0, 'tools'); import list5
NAMES = list5.NAMES; COINED = 'zentos brillas morvels tandrins quilpes solvanes fennix trobels lumeros vestrals kandos parvens'.split()
def exam(r, x):
    a, b, c, n, m = r.randint(5, 24), r.randint(2, 9), r.randint(2, 9), *r.sample(NAMES, 2)
    return {
        'unsold': (f'A market stall opens with {a+b} {x}. {b} are sold before lunch. How many {x} are not sold?', a),
        'store': (f'A store room holds {a+c} {x}. A gift adds {b} and a loan takes {c} away. How many {x} does the store room hold now?', a + b),
        'loads': (f'A van makes {a} trips and carries {b} {x} on each trip. How many {x} does the van carry?', a * b),
        'finds': (f'{n} finds {a} {x}. {m} finds {b} more than {n}. How many {x} does {m} find?', a + b),
        'makes': (f'A workshop makes {b} {x} every hour. How many {x} does it make in {a} hours?', a * b),
        'arrive': (f'{n} sends {a+b+c} {x} by post. {b} get lost and {c} are sent back. How many {x} arrive?', a),
        'colours': (f'There are {a} blue {x} and {b} green {x} in a yard. How many {x} are in the yard?', a + b),
        'fair': (f'{n} promised {a+b} {x} for a fair and has {b} ready. How many {x} are still needed?', a)}
TALK = '''How do I fold a paper boat?|How do I clean a cheese grater?|How do I store winter coats?|How do I calm a barking dog?|How do I make lemonade?|How do I hang a heavy mirror?|How do I grow basil indoors?|How do I polish brass?|How do I peel a mango?|How do I mend a puncture?
How do I pack a rucksack?|How do I make a scarecrow?|How do I clear a blocked sink?|How do I tie a bow tie?|How do I roast chestnuts?|How do I wax a surfboard?|How do I read a tide table?|How do I bake a potato?|How do I train a puppy to sit?|How do I clean suede boots?
How do I make a bird feeder?|How do I paint a fence?|How do I choose a pillow?|How do I set a mousetrap?|How do I cook lentils?|How do I revive a wilted plant?|How do I store onions?|How do I make a paper lantern?|How do I bleed a radiator?|How do I clean a barbecue?
How do I plan a picnic?|How do I sew on a button?|How do I make porridge?|How do I learn to juggle?|How do I tune a ukulele?|How do I remove candle wax from a table?|How do I dry fresh herbs?|How do I pitch a hammock?|How do I pour a level concrete step?|How do I catch a crab?
What is a lagoon?|What is a harpsichord?|What is a sonnet?|What is yeast?|What is a gargoyle?|What is a periscope?|What is a monsoon?|What is a thimble?|What is a peninsula?|What is a catapult?|What is marzipan?|What is an abacus?|What is a glacier?|What is a metronome?|What is a drawbridge?
What is a lighthouse for?|What is a compost heap?|What is a stalactite?|What is a sundial?|What is a kaleidoscope?|What is a mosaic?|What is a spirit level?|What is a watershed?|What is a trellis?|What is a weather vane?
Why do onions make us cry?|Why do cats purr?|Why does bread rise?|Why do leaves change colour?|Why is the sea salty?|Why do we yawn?|Why do bees dance?|Why does metal feel cold?|Why do boats float?|Why do owls hunt at night?|Why does milk go sour?|Why do we dream?|Why do stars twinkle?|Why do tyres have tread?|Why do bats hang upside down?
Why does ice float?|Why do knees click?|Why do geese fly in a V?|Why does popcorn pop?|Why do we shiver?|Why do clocks tick?|Why does iron rust?|Why do cactuses have spines?|Why do mirrors steam up?|Why do dogs pant?
How does a zip work?|How does a kettle know when to stop?|How does a camera focus?|How does a submarine sink?|How does soap clean?|How does a lift stay up?|How does a vaccine work?|How does a seed know which way is up?|How does a toaster pop?|How does a tent peg hold?'''.replace('\n', '|').split('|')
SPARE = '''How does a windmill turn?|How does a thermos keep tea hot?|What is a canopy?|Why do snails leave trails?|How do I sharpen a chisel?|What is a cobbler?|How does a whistle make its sound?|Why do fingers wrinkle in the bath?|How do I stack logs?|What is a ferry?|Why do birds sing at dawn?|How do I clean a paintbrush?|What is a hinge?|How does a pulley help?|Why do feet smell?|What is a quilt?|How do I seal an envelope without glue?|What is a buoy?|Why does paper yellow?|How does a sieve work?|What is a chisel?|How do I crack a coconut?|What is a lantern?|Why do eggs go hard?|How do I clean a birdbath?|What is a wheelbarrow?|Why do we blink?|How do I make a daisy chain?|What is a moat?|How does a corkscrew work?|What is a turnstile?|How do I untangle a necklace?|What is a cuckoo clock?|Why do carpets give shocks?|How do I pickle beetroot?|What is a rudder?|Why do sunflowers turn?|How do I sweeten rhubarb?|What is a scaffold?|How does a doorbell ring?|Why do puddles vanish?|How do I shell peas?|What is a cloister?|What is a tambourine?|Why do magnets stick?|How do I line a cake tin?|What is an anvil?|How does a stapler work?|Why do pipes bang?|What is a gondola?|How do I wash a woollen jumper?|What is a turret?|Why do tea bags float?|How does a snorkel work?|What is a satchel?|How do I prop up a tomato plant?|What is a paperweight?|Why do cobwebs gather dust?|How do I grease a bicycle chain?|What is a cable car?'''.split('|')
if __name__ == '__main__':
    B, held, P = json.load(open('data/words-5.json', encoding='utf8')), set(), json.load(open('data/practice-5.json', encoding='utf8')); THINGS = P['held']; asked = set()
    for f in ('questions', 'questions-2', 'questions-2-wide', 'questions-2-more', 'questions-3', 'questions-4', 'practice-4', 'practice-5'):
        d = json.load(open(f'data/{f}.json', encoding='utf8')); L = [v for v in (d.values() if isinstance(d, dict) else [d]) if isinstance(v, list)]; held |= {m['q'] for v in L for m in v if isinstance(m, dict)}; asked |= {q.lower() for v in L for q in v if isinstance(q, str)}
    clash = [q for q in TALK if q.lower() in asked]; free = [q for q in SPARE if q.lower() not in asked]; TALK = [q for q in TALK if q not in clash]; TALK += free[:100 - len(TALK)]; print('already asked, swapped out:', clash); assert len(TALK) == 100 == len({q.lower() for q in TALK}) and not {q.lower() for q in TALK} & asked
    src = open('tools/questions3.py', encoding='utf8').read(); sp = {}; more = open('tools/more_sums.py', encoding='utf8').read(); exec(more[more.index('import'):more.index('names = list(kinds())')], sp); two = {}; q2 = open('tools/questions2.py', encoding='utf8').read(); exec(q2[q2.index('import'):q2.index('SEEN, UNSEEN')], two)
    SEEN, r, OLD, NEW = ['shop', 'coins', 'share', 'pages', 'bus', 'price', 'paint', 'tickets'], random.Random(5004), [], []
    while len(OLD) < 200:
        k = SEEN[len(OLD) % 8]; first = two['kinds'](r); q, a = first[k] if k in first else sp['kinds']()[k]
        if a > 0 and q not in held: held.add(q); OLD.append({'q': q, 'a': a, 'kind': k})
    r = random.Random(5005); bag = []
    for k in exam(random.Random(0), 'x'):
        for _ in range(25):
            if not bag: bag = r.sample(THINGS, len(THINGS))
            x = bag.pop(); q, a = exam(r, x)[k]; assert q not in held; held.add(q); NEW.append({'q': q, 'a': a, 'kind': k, 'x': x})
    own = []
    for j, i in enumerate(range(200, 400, 2)):   # every second new sum is asked again with a house word in the list
        o = r.choice([w for w in THINGS if w != NEW[i - 200]['x'] and B[w]['spanish'] not in ('',)]); c = COINED[(j // 4) % 12]; own.append({'i': i, **({'spanish': c, 'french': c, 'english': c} if j % 4 == 3 else {'spanish': B[o]['spanish'], 'french': B[o]['french'], 'english': o})})
    mix = list(TALK); random.Random(55).shuffle(mix); json.dump({'test': mix, 'test_sums': OLD + NEW, 'own': own, 'kinds': {'practised': SEEN, 'new': list(exam(random.Random(0), 'x'))}}, open('data/questions-5.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    print(len(OLD), len(NEW), len({m['x'] for m in NEW}), 'things', len(own), 'house words'); [print(m['kind'], '|', m['q'], '=', m['a']) for m in NEW[::25]]; print(own[:4])
