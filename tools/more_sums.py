# more_sums.py: eight more kinds of practice sum, for a skill that learned the first eight by their shape. None is in the
# check (data/questions-2-wide.json) and none is in the exam.   python tools/more_sums.py > data/questions-2-more.json
import json, random
NAMES = 'Dina Karl Mona Otis Pia Reza'.split(); r = random.Random(909); out = []; seen = set()
def kinds():
    a, b, c, n = r.randint(4, 24), r.randint(2, 9), r.randint(2, 9), r.choice(NAMES)
    return {
        'paint': (f'{n} is painting {a} rooms and needs {b} tins of paint for each. There are already {c} tins in the shed. How many more tins does {n} need?', a * b - c),
        'bottle': (f'A bottle holds {a*50} millilitres. {n} drinks {b*10} millilitres. How many millilitres are left in the bottle?', a * 50 - b * 10),
        'stamps': (f'{n} has {a} stamps, buys {b} more on Friday and is given {c} more on Sunday. How many stamps does {n} have now?', a + b + c),
        'together': (f'{n} has {a} shells. A friend has {b} more shells than {n}. How many shells do they have together?', 2 * a + b),
        'tickets': (f'A ticket costs {c} dollars. {n} buys {b} tickets and pays with a 100 dollar note. How many dollars does {n} get back?', 100 - b * c),
        'sandwich': (f'A loaf has {a*2} slices. {n} uses 2 slices for every sandwich. How many sandwiches can {n} make?', a),
        'queue': (f'{a+b} people are waiting in a queue. {b} are served and leave, and then {b+c} more join. How many people are waiting now?', a + b + c),
        'lift': (f'A lift can carry {a*40} kilos. There are {b*20} kilos in it already. How many more kilos can it carry?', a * 40 - b * 20),
    }
names = list(kinds())
while len(out) < 640:
    k = names[len(out) % 8]; q, a = kinds()[k]
    if a > 0 and q not in seen: seen.add(q); out.append({'q': q, 'a': a, 'kind': k})
print(json.dumps(out, indent=0))
