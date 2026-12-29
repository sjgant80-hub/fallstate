# questions3.py: round 3's fresh exam. 100 questions and 400 sums that no practice, no tuning and no earlier exam has held.
# 200 of the sums are of five kinds written for this exam alone.   python tools/questions3.py  -> data/questions-3.json
import json, random
HOW = '''clean a chimney|store onions over winter|dry lavender|rewire a plug|repot a cactus|mend a puncture|make a compost heap|tie a bow tie|read a contour map|polish brass|freeze fresh herbs|sharpen a pencil with a knife|pack a rucksack|remove candle wax from a tablecloth|make a snow globe|choose a good pumpkin|unstick two glasses|stop a door squeaking|wash a feather pillow|train a climbing rose|make a finger puppet|light a barbecue|season a wooden spoon|hang a heavy mirror|start a book club'''.split('|')
WHAT = '''an archipelago|a harpsichord|a kiln|a solstice|a cooperative|a truffle|a delta|nutmeg|a plumb line|a keystone|a pangolin|a dividend|a marathon|a limerick|a flywheel|a sandstorm|a cathedral|a weathervane|a windbreak|a palindrome|a hammock|a compass|a stalactite|a manifesto|a mosaic'''.split('|')
OTHER = '''Why do onions make us cry?|Why does bread rise?|Why do leaves change colour?|Why do cats purr?|Why is the sea salty?|Why do we yawn?|Why does metal feel cold?|Why do owls hunt at night?|Why do boats float?|Why do bees dance?|Tell me about puffins.|Tell me about canals.|Tell me about the violin.|Tell me about deserts.|Tell me about chess.|Tell me about tea.|Tell me about bridges.|Tell me about bats.|Tell me about the harvest.|Tell me about volcanic islands.|Explain how a kettle works.|Explain how a zip fastens.|Explain how a rainbow forms.|Explain how a bicycle stays up.|Explain how a clock keeps time.|Explain how a fridge cools.|Explain how a seed grows.|Explain how a lock on a canal works.|Explain how a camera takes a picture.|Explain how a wind instrument makes a sound.|My houseplant is drooping. What should I do?|I keep losing my keys. Any ideas?|My neighbour is noisy. What can I do?|I have a long train journey tomorrow. Any tips?|I burnt the soup. Can I save it?|My shoes are soaked. How can I dry them?|I want to wake up earlier. Any advice?|I forgot a friend's birthday. What now?|My bike chain keeps slipping. What should I check?|I am giving a speech at a wedding. Any tips?|Do trees sleep?|Do snails have teeth?|Can plants hear?|Can you eat acorns?|Is a tomato a fruit?|Is glass a liquid?|Which is heavier, wet sand or dry sand?|Which grows faster, bamboo or oak?|Should I water the garden at noon?|Should I learn to juggle?'''.split('|')
test = [f'How do I {x}?' for x in HOW] + [f'What is {x}?' for x in WHAT] + OTHER
NAMES = 'Priya Tom Ana Omar Lucy Jack Mei Sam Rosa Ivan Nell Theo'.split()
SEEN, UNSEEN = ['shop', 'coins', 'share', 'pages', 'bus', 'price', 'paint', 'tickets'], ['garden', 'ladder', 'letters', 'tank', 'necklace']
def kinds(r):
    a, b, c, n = r.randint(4, 19), r.randint(2, 9), r.randint(2, 9), r.choice(NAMES)
    return {
        'garden': (f'{n} plants {b+1} rows of beans with {a} beans in each row. Birds eat {c} of the beans. How many beans are left?', (b + 1) * a - c),
        'ladder': (f'{n} climbs {a+c} steps up a tower, comes down {c} steps to look at a window, and then climbs {b} steps more. How many steps up is {n} now?', a + b),
        'letters': (f'{n} has {a*b} letters to post and posts {b} of them every day. How many days does it take to post them all?', a),
        'tank': (f'A tank holds {a*3+b+c} litres of water. {b} litres leak out in the morning and {c} litres in the evening. How many litres are left in the tank?', a * 3),
        'necklace': (f'A necklace has {a} red beads and {b} times as many blue beads. How many beads does the necklace have altogether?', a + a * b)}
if __name__ == '__main__':
    src = open('tools/questions2.py', encoding='utf8').read(); space = {}; exec(src[src.index('import'):src.index('SEEN, UNSEEN')], space); old = space['kinds']
    more = open('tools/more_sums.py', encoding='utf8').read(); sp = {}; exec(more[more.index('import'):more.index('names = list(kinds())')], sp)
    Q2 = json.load(open('data/questions-2.json', encoding='utf8')); Q1 = json.load(open('data/questions.json', encoding='utf8')); W, M = (json.load(open(f'data/questions-2-{f}.json', encoding='utf8')) for f in ('wide', 'more'))
    used = {m['q'] for k in ('practice_sums', 'dev_sums', 'test_sums', 'frozen_sums') for m in Q2[k]} | {m['q'] for m in W + M}
    asked = {q.lower() for k in ('practice', 'dev', 'test', 'frozen_test') for q in Q2[k]} | {q.lower() for v in Q1.values() if isinstance(v, list) for q in v if isinstance(q, str)}
    clash = [q for q in test if q.lower() in asked]; print('already asked somewhere:', clash); assert len(test) == 100 == len(set(test)) and not clash, len(test)
    def draw(names, n, one):
        out = []
        while len(out) < n:
            k = names[len(out) % len(names)]; q, a = one(k)
            if a > 0 and q not in used: used.add(q); out.append({'q': q, 'a': a, 'kind': k})
        return out
    r = random.Random(3003); sums = draw(SEEN, 200, lambda k: old(r)[k] if k in old(random.Random(1)) else sp['kinds']()[k]) + draw(UNSEEN, 200, lambda k: kinds(r)[k])
    random.Random(33).shuffle(test); json.dump({'test': test, 'test_sums': sums, 'kinds': {'practised': SEEN, 'new': UNSEEN}}, open('data/questions-3.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    print(len(test), len(sums)); [print(m['kind'], m['q'], m['a']) for m in sums[:8] + sums[200:210]]
