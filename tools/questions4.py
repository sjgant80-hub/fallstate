# questions4.py: round 4's sums. The practice gets 24 new kinds, worded many ways, because round 3's Spanish and French went
# back to English on wordings they had never practised. Tuning gets four kinds of its own, and the exam eight more that
# nothing before it has held.   python tools/questions4.py  -> data/practice-4.json (practice, tuning) and data/questions-4.json (exam)
import json, random
NAMES = 'Priya Tom Ana Omar Lucy Jack Mei Sam Rosa Ivan Nell Theo Dina Karl Pia Reza Mona Otis'.split()

def practice(r):
    a, b, c, d, n, m = r.randint(5, 24), r.randint(2, 9), r.randint(2, 9), r.randint(2, 6), *r.sample(NAMES, 2)
    return {
        'beans': (f'{n} plants {b} rows of beans with {a} beans in each row. Birds eat {c} of the beans. How many beans are left?', a * b - c),
        'steps': (f'{n} climbs {a+c} steps up a tower, comes down {c} steps, and then climbs {b} steps more. How many steps up is {n} now?', a + b),
        'post': (f'{n} has {a*b} letters to post and posts {b} of them every day. How many days does it take to post them all?', a),
        'leak': (f'A tank holds {a*3+b+c} litres of water. {b} litres leak out in the morning and {c} litres in the evening. How many litres are left in the tank?', a * 3),
        'beads': (f'A necklace has {a} red beads and {b} times as many blue beads. How many beads does the necklace have altogether?', a + a * b),
        'eggs': (f'A farmer collects {a*b} eggs and puts them in boxes of {b}. How many boxes does the farmer fill?', a),
        'chairs': (f'A hall has {a} rows with {b} chairs in each row. {c} more chairs are brought in. How many chairs are there in the hall now?', a * b + c),
        'socks': (f'{n} has {a} pairs of socks and loses {c} single socks. How many socks does {n} have left?', 2 * a - c),
        'candles': (f'A cake has {a+b} candles. {n} blows out {b} of them. How many candles are still burning?', a),
        'fish': (f'{n} catches {a} fish and {m} catches {b} fish. They throw {c} small ones back. How many fish do they keep?', a + b - c),
        'walk': (f'{n} walks {b} kilometres every day for {a} days. How many kilometres does {n} walk in total?', a * b),
        'weeks': (f'{n} goes on holiday for {b} weeks and {d} days. How many days is that altogether?', 7 * b + d),
        'bricks': (f'A wall needs {a*10} bricks. {n} has already laid {a*4} of them. How many bricks are still needed?', a * 6),
        'knit': (f'{n} knits {b} rows an hour. How many hours does it take {n} to knit {a*b} rows?', a),
        'plums': (f'There are {a*b} plums in a basket. {b} children share them equally. How many plums does each child get?', a),
        'lamps': (f'A street has {a} lamps on one side and {a+b} lamps on the other. {c} of them are broken. How many lamps are working?', 2 * a + b - c),
        'cards': (f'{n} has {a+c} cards. {m} has {c} fewer cards than {n}. How many cards does {m} have?', a),
        'double': (f'{n} has {a} marbles. {m} has {d} times as many. How many marbles does {m} have?', a * d),
        'cinema': (f'A cinema has {a*10} seats. {a*3} people sit down and then {b} more. How many seats are empty?', a * 7 - b),
        'milk': (f'A cafe uses {b} bottles of milk a day. How many bottles of milk does it use in {a} days?', a * b),
        'save': (f'{n} saves {b} dollars a week for {a} weeks and then spends {c} dollars. How many dollars does {n} have left?', a * b - c),
        'ribbon': (f'A ribbon is {a*b} centimetres long. {n} cuts it into pieces of {b} centimetres. How many pieces does {n} have?', a),
        'class': (f'There are {a+b} girls and {a} boys in a class. {c} children are away today. How many children are in the class today?', 2 * a + b - c),
        'taps': (f'A tap drips {b} times a minute. How many times does it drip in {a} minutes?', a * b)}

def tuning(r):
    a, b, c, n = r.randint(5, 24), r.randint(2, 9), r.randint(2, 9), r.choice(NAMES)
    return {
        'apples': (f'An apple tree has {a+b+c} apples. The wind blows down {b} and {n} picks {c}. How many apples are left on the tree?', a),
        'planes': (f'{n} folds {b} paper planes every minute. How many paper planes does {n} fold in {a} minutes?', a * b),
        'keys': (f'A piano shop has {a} pianos and sells {min(a-1, b)}. Then {c} new pianos arrive. How many pianos does the shop have now?', a - min(a - 1, b) + c),
        'soup': (f'A pot holds {a*b} bowls of soup. Each table orders {b} bowls. How many tables can be served?', a)}

def exam(r):
    a, b, c, n, m = r.randint(5, 24), r.randint(2, 9), r.randint(2, 9), *r.sample(NAMES, 2)
    return {
        'ducks': (f'There are {a+b} ducks on a pond. {b} fly away and {c} more land. How many ducks are on the pond now?', a + c),
        'bakery': (f'A bakery makes {a} trays of buns with {b} buns on each tray. {c} of them are burnt. How many buns are not burnt?', a * b - c),
        'drawers': (f'{n} has {a*b} spoons and puts {b} spoons in each drawer. How many drawers does {n} need?', a),
        'snow': (f'It snows {b} centimetres every night for {a} nights. How many centimetres of snow fall in total?', a * b),
        'photos': (f'{n} takes {a+c} photos and deletes {c} of them. {m} sends {n} {b} more. How many photos does {n} have now?', a + b),
        'horses': (f'A stable has {a} horses. Every horse needs {b} buckets of water a day. How many buckets are needed each day?', a * b),
        'songs': (f'A concert has {a+b+c} songs. The band plays {b} before the break and {c} after it. How many songs are still to play?', a),
        'windows': (f'{n} cleans {b} windows an hour. A school has {a*b} windows. How many hours does {n} need to clean them all?', a)}

TALK = ["How do I patch a torn tent?", "How do I dry orange slices?", "How do I descale a shower head?", "How do I start a vegetable patch?", "How do I wrap an awkward present?", "How do I whistle with two fingers?", "How do I get ink out of a shirt?", "How do I iron a pleated skirt?", "How do I keep bees calm?", "How do I build a sandcastle that lasts?", "How do I oil a cricket bat?", "How do I pick a ripe melon?", "How do I sweep a patio?", "How do I make paper from scraps?", "How do I press autumn leaves?", "How do I set up a fish tank?", "How do I stop shoelaces coming undone?", "How do I stretch a stiff neck?", "How do I make a bat box?", "How do I split firewood safely?", "How do I clean a flute?", "How do I sharpen garden shears?", "How do I soften brown sugar?", "How do I make a tin can telephone?", "How do I learn to skim stones?", "What is an isthmus?", "What is a bassoon?", "What is an hourglass?", "What is a whirlpool?", "What is a buoy?", "What is a caravan?", "What is a tuning fork?", "What is cinnamon?", "What is a drawbridge?", "What is an oasis?", "What is an armadillo?", "What is a dowry?", "What is a decathlon?", "What is a ballad?", "What is a gearbox?", "What is an avalanche?", "What is a monastery?", "What is a scarecrow?", "What is a greenhouse?", "What is an acronym?", "What is a gondola?", "What is a sextant?", "What is a mirage?", "What is a constitution?", "What is a tapestry?", "Why does ice float?", "Why do cats land on their feet?", "Why does popcorn pop?", "Why do flamingos stand on one leg?", "Why is the sky dark at night?", "Why do we dream?", "Why does wood creak?", "Why do geese fly in a V?", "Why do mirrors fog up?", "Why do wolves howl?", "Tell me about hedgehogs.", "Tell me about waterwheels.", "Tell me about the trumpet.", "Tell me about rainforests.", "Tell me about dominoes.", "Tell me about coffee.", "Tell me about tunnels.", "Tell me about owls.", "Tell me about midsummer.", "Tell me about coral reefs.", "Explain how a toaster works.", "Explain how a magnet works.", "Explain how fog forms.", "Explain how a sailing boat moves.", "Explain how a thermometer works.", "Explain how a vacuum flask keeps tea hot.", "Explain how a caterpillar becomes a butterfly.", "Explain how a pulley helps.", "Explain how a telescope works.", "Explain how soap cleans.", "Explain how a parachute slows a fall.", "Explain how yeast works.", "Explain how a piano makes sound.", "Explain how a dam holds water.", "Explain how glue sticks.", "What should I look for in a used bicycle?", "What should I pack for a wet weekend?", "What should I plant in a shady corner?", "What should I ask at a house viewing?", "What should I do in a power cut?", "Is it better to run in the morning or the evening?", "Is it better to hand wash or machine wash wool?", "Is it better to buy or hire tools?", "Give me tips for a long train journey.", "Give me tips for sleeping in the heat.", "Give me tips for a first job interview.", "Give me tips for speaking up in a meeting.", "Give me tips for learning a song.", "Give me tips for growing tomatoes.", "Give me tips for a tidy kitchen."]

if __name__ == '__main__':
    held = set()
    for f in ('questions-2', 'questions-2-wide', 'questions-2-more', 'questions-3'):
        d = json.load(open(f'data/{f}.json', encoding='utf8')); held |= {m['q'] for v in (d.values() if isinstance(d, dict) else [d]) if isinstance(v, list) for m in v if isinstance(m, dict)}
    def draw(kinds, each, seed):
        r = random.Random(seed); out = []
        for k in kinds(random.Random(0)):
            got = 0
            while got < each:
                q, a = kinds(r)[k]
                if a > 0 and q not in held: held.add(q); out.append({'q': q, 'a': a, 'kind': k}); got += 1
        return out
    # the exam's 100 ordinary questions: none asked anywhere before
    asked = set()
    for f in ('questions', 'questions-2', 'questions-3'): d = json.load(open(f'data/{f}.json', encoding='utf8')); asked |= {q.lower() for v in d.values() if isinstance(v, list) for q in v if isinstance(q, str)}
    clash = [q for q in TALK if q.lower() in asked]; print('already asked somewhere:', clash); assert len(TALK) == 100 == len(set(TALK)) and not clash
    P, T, X = draw(practice, 60, 4001), draw(tuning, 24, 4002), draw(exam, 25, 4003)
    write = lambda f, o: json.dump(o, open(f, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    src = open('tools/questions3.py', encoding='utf8').read(); sp = {}; more = open('tools/more_sums.py', encoding='utf8').read(); exec(more[more.index('import'):more.index('names = list(kinds())')], sp); two = {}; q2 = open('tools/questions2.py', encoding='utf8').read(); exec(q2[q2.index('import'):q2.index('SEEN, UNSEEN')], two)
    SEEN, r, OLD = ['shop', 'coins', 'share', 'pages', 'bus', 'price', 'paint', 'tickets'], random.Random(4004), []
    while len(OLD) < 200:
        k = SEEN[len(OLD) % 8]; first = two['kinds'](r); q, a = first[k] if k in first else sp['kinds']()[k]
        if a > 0 and q not in held: held.add(q); OLD.append({'q': q, 'a': a, 'kind': k})
    mix = list(TALK); random.Random(44).shuffle(mix); json.dump({'test': mix, 'test_sums': OLD + X, 'kinds': {'practised': SEEN, 'new': list(exam(random.Random(0)))}}, open('data/questions-4.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    write('data/practice-4.json', {'practice_sums': P, 'dev_sums': T})
    print(len(P), len(T), len(X)); [print(m['kind'], '|', m['q'], '=', m['a']) for m in P[::60] + T[::24] + X[::25]]
