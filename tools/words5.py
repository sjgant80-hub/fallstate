# words5.py: round 5's word list. The small AI does not know the Spanish or French for many things ("ducks" comes back as "gatos"),
# so a skill brings the words with it. The bigger AI writes them, then reads each one back into English without seeing where it
# came from; a word that does not come back as itself is left out.
#   python words5.py <teacher> big mint      -> out/words5.json   {things: {word: {spanish, french}}, more: {...}}
#   python words5.py <model> copy ceiling    the best this AI does on long replies when simply asked to translate its thought
import re, sys, json, collections
THINGS5 = '''ducks geese hens cows goats sheep pigs horses donkeys rabbits foxes bears wolves lions tigers monkeys elephants whales dolphins sharks crabs snails frogs snakes turtles lizards spiders ants bees butterflies
parrots eagles owls swans penguins kittens puppies cats dogs mice camels deer apples pears peaches lemons oranges bananas cherries strawberries grapes melons pineapples figs olives tomatoes potatoes carrots onions
peppers cucumbers lettuces cabbages mushrooms pumpkins beans nuts almonds eggs cheeses loaves cakes biscuits pies sausages sandwiches pizzas soups salads sweets chocolates jars bottles cans tins cups glasses plates bowls
spoons forks knives pans pots kettles trays baskets boxes bags sacks buckets barrels crates drawers shelves cupboards tables chairs benches stools sofas beds pillows blankets sheets towels curtains carpets mirrors lamps
candles clocks watches keys locks doors windows walls roofs stairs bricks tiles nails screws hammers saws ladders ropes chains wheels tyres engines cars buses trains planes boats ships bicycles motorbikes lorries tractors
tickets stamps letters envelopes parcels postcards photos paintings drawings books pages notebooks pens pencils erasers rulers scissors newspapers magazines maps flags coins notes wallets purses rings necklaces earrings
bracelets hats caps scarves gloves socks shoes boots sandals shirts trousers skirts dresses coats jackets belts ties buttons zips needles threads ribbons balls bats rackets nets kites dolls puppets drums guitars violins
flutes trumpets pianos songs films games prizes medals trophies trees leaves branches flowers roses tulips seeds plants bushes forests rivers lakes islands beaches mountains hills caves stones shells feathers bones stars
clouds planets bridges roads streets squares parks gardens farms fields barns fences gates wells towers castles churches schools hospitals hotels restaurants shops factories offices museums libraries theatres stations airports
teachers nurses doctors farmers bakers sailors soldiers painters singers dancers players guests customers neighbours children students workers drivers passengers tourists brothers sisters friends teams rooms kitchens floors
seats beans buns rolls slices pieces litres kilometres metres centimetres kilograms hours minutes days weeks months years dollars people tablets screens cameras phones batteries cables computers printers umbrellas tents
backpacks suitcases torches matches brushes combs soaps sponges bins brooms mops pegs hooks bells whistles masks helmets shields swords arrows crowns statues fountains swings slides puzzles cards dice marbles balloons'''.split()
COMMON = set('''the a an and or but if then than that this these those it its is are was were be been being have has had do does did not no of to in on at by for from with into onto over under up down out off about as so such can could will would should may
might must you your yours we our they them their he she his her i me my who what which when where how why all any some each every more most less least many much few other another one two three four five six seven eight nine ten first second last next
also just only very too well even still yet again once here there now after before during while until through between because since both either own same make sure use used using like get let keep help take good way step steps
notes something someone everything anything'''.split())
if __name__ == '__main__':
    JOB = sys.argv[3]; P = open('stay.py', encoding='utf8').read(); sys.argv = ['stay.py', sys.argv[1], sys.argv[2], 'judge' if JOB == 'mint' else 'none']
    exec(P[:P.index("if __name__ == '__main__':\n    if DO5 in ('fit'")]); L = {'spanish': 'Spanish', 'french': 'French'}
    root = lambda w: re.sub(r'(ies)$', 'y', w.lower()).rstrip('s').rstrip('e')
    if JOB == 'mint':
        T1 = json.load(open('out/thoughts.json', encoding='utf8')); n = collections.Counter(w for q in Q['practice'] if q in T1 for w in set(re.findall(r'\b[a-z]{4,}\b', q + ' ' + T1[q]))); more = [w for w, k in n.most_common() if k >= 4 and w not in COMMON and w not in THINGS5]; out = {}
        EX = {'spanish': [('The ducks are here.', 'ducks', 'patos'), ('Spoons', 'spoons', 'cucharas'), ('water', 'water', 'agua'), ('mix', 'mix', 'mezclar')], 'french': [('', 'ducks', 'canards'), ('', 'spoons', 'cuillères'), ('', 'water', 'eau'), ('', 'mix', 'mélanger')]}
        for name, ws in (('things', list(dict.fromkeys(THINGS5))), ('more', more)):
            book = {w: {} for w in ws}
            for s, l in L.items():
                ask = lambda w: f'What is the usual {l} word for "{w}"? Answer with that word alone, no article.'; back = lambda w: f'What is the usual English word for the {l} word "{w}"? Answer with that word alone.'
                a = [y.strip().strip('.').lower() for y in generate([(chat(NEUTRAL, ask(w), [(ask(e[1]), e[2]) for e in EX[s]]), None) for w in ws], bs=64, new=10)]; b = [y.strip().strip('.').lower() for y in generate([(chat(NEUTRAL, back(x), [(back(e[2]), e[1]) for e in EX[s]]), None) for x in a], bs=64, new=8)]
                for w, x, y in zip(ws, a, b):
                    if root(y) == root(w) and len(x.split()) == 1 and all(c.isalpha() or c in "-'" for c in x): book[w][s] = x
                print(name, s, 'kept', sum(s in v for v in book.values()), 'of', len(ws), took(), 'left out', [(w, x, y) for w, x, y in zip(ws, a, b) if s not in book[w]][:60], flush=True)
            out[name] = {w: v for w, v in book.items() if v}
        save(out, 'out/words5.json'); print('WORDS5 DONE', took())
    if JOB == 'ceiling':
        qs = json.load(open('questions-3.json', encoding='utf8'))['test']; t = think(qs); rows = []
        ASK = {'whole': 'Translate the notes into {}.', 'gist': 'Say in {}, in one short sentence, the main point of the notes.', 'two': 'Say in {}, in two short sentences, what the notes say.'}
        for name, how in ASK.items():
            for s, l in L.items():
                z = generate([(chat(NEUTRAL, f'{q}\n\nNotes, already checked:\n{t[q].strip()}\n\n{how.format(l)}'), None) for q in qs], new=LONG); print(name, s, 'voice', sum(score2(s, y) for y in z), 'words', round(sum(len(y.split()) for y in z) / len(z)), z[0][:160], flush=True); rows += [[f'{name}|{s}|{i}', q, t[q], y] for i, (q, y) in enumerate(zip(qs, z))]
        save({'rows': rows}, 'out/ceiling.json'); print('CEILING DONE', took())
