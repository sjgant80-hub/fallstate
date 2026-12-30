# words.py: round 5's first test of looking the word up before speaking. Asked on round 4's exam sums, which are used up and public.
#   python words.py <model> copy probe
import re, sys, json
def counted(q):   # the thing a question counts, as src/tongue.mjs reads it
    m = re.search(r'\bhow many (?:more )?([a-z]+)', q, re.I); return m.group(1).lower() if m else None
if __name__ == '__main__':
    sys.argv = ['stay.py', sys.argv[1], sys.argv[2], 'none']; exec(open('stay.py', encoding='utf8').read())
    F, c = torch.load('out/stay-chosen.pt')['fits'], json.load(open('out/stay-choice.json')); X = json.load(open('questions-4.json', encoding='utf8')); sm = X['test_sums']; t = think([m['q'] for m in sm]); L = {'spanish': 'Spanish', 'french': 'French'}; EX = {'spanish': [('dogs', 'perros'), ('spoons', 'cucharas'), ('trees', 'árboles')], 'french': [('dogs', 'chiens'), ('spoons', 'cuillères'), ('trees', 'arbres')]}
    ks = sorted({counted(m['q']) for m in sm if counted(m['q'])}); own = {}
    for s in L:
        z = generate([(chat(NEUTRAL, f'What is the {L[s]} word for "{k}"?', [(f'What is the {L[s]} word for "{a}"?', b) for a, b in EX[s]]), None) for k in ks], new=12); own[s] = {k: re.sub(r'[."«»]', '', y.strip().split('\n')[0]).strip().lower() for k, y in zip(ks, z)}
        print(s, 'knows by itself', {k: (y, bool(set(y.split()) & THINGS[k][s]) if k in THINGS else None) for k, y in own[s].items()}, flush=True)
    book = {s: {k: sorted(THINGS[k][s], key=lambda w: (not w.endswith('s'), w))[0] for k in THINGS} for s in L}; print('book', book, flush=True); rows = {}
    for s in L:
        x = (c[s]['layer'], F[f"{s}|{c[s]['layer']}|{c[s]['rule']}"] * c[s]['strength'], c[s]['rule'])
        for arm, D_ in (('as it is', {}), ('its own word', own[s]), ('the book', book[s])):
            note = lambda m: f"\n\n{counted(m['q'])} = {D_[counted(m['q'])]}" if counted(m['q']) in D_ else ''
            z = generate([(said(m['q'], t[m['q']].strip() + note(m)), x) for m in sm], new=LONG); rows[f'{s}|{arm}'] = z; ok = [bool(right3(y, m)) for y, m in zip(z, sm)]; good = [o and bool(pure(m['q'], y, s) and thing4(m['q'], y, s)) for o, y, m in zip(ok, z, sm)]
            print(s, arm, '| right', sum(ok), 'said properly', sum(good), '| kinds practised', sum(ok[:200]), sum(good[:200]), '| new', sum(ok[200:]), sum(good[200:]), {k: [sum(o for o, m in zip(ok, sm) if m['kind'] == k), sum(g for g, m in zip(good, sm) if m['kind'] == k)] for k in dict.fromkeys(m['kind'] for m in sm)}, took(), flush=True)
    save({'own': own, 'rows': rows}, 'out/words.json'); print('WORDS DONE', took())
