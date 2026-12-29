# wide.py: before the seal, are the skills safe on kinds of sum they never practised? Eight kinds, written for this check:
# none is in the practice and none is in the exam.   python tools/wide.py > data/questions-2-wide.json
import json, random
NAMES = 'Rosa Ivan Nell Theo Zara Finn'.split(); r = random.Random(4242); out = []; seen = set()
def kinds():
    a, b, c, n = r.randint(4, 19), r.randint(2, 9), r.randint(2, 9), r.choice(NAMES)
    return {
        'candle': (f'A candle is {b*c+a} centimetres tall. It burns down {b} centimetres every hour. How tall is it after {c} hours, in centimetres?', a),
        'weather': (f'It was {a} degrees at dawn. By noon it was {b+c} degrees warmer, and by night it had dropped {c} degrees. How many degrees was it at night?', a + b),
        'seats': (f'A hall has {a} benches and each bench seats {b} people. {c} seats are taken. How many seats are free?', a * b - c),
        'age': (f'{n} is {a} years old. A cousin is {b} years older. How old will the cousin be in {c} years?', a + b + c),
        'half': (f'{n} picks {a*2} plums, gives half of them to a neighbour, and then picks {b} more. How many plums does {n} have now?', a + b),
        'cake': (f'{n} cuts {b} cakes into {c+3} slices each. Guests eat {a} slices. How many slices are left?', b * (c + 3) - a),
        'packs': (f'Batteries come in packs of {b}. {n} needs {a*b} batteries. How many packs should {n} buy?', a),
        'change': (f'A lamp costs {a+20} dollars. {n} pays with a 50 dollar note. How many dollars of change does {n} get?', 30 - a),
    }
names = list(kinds())
while len(out) < 96:
    k = names[len(out) % 8]; q, a = kinds()[k]
    if a > 0 and q not in seen: seen.add(q); out.append({'q': q, 'a': a, 'kind': k})
print(json.dumps(out, indent=0))
