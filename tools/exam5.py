# exam5.py: round 5's exam. As round 4's, and now a skill brings its word list: the words a question and its thought use go
# beside the thought. Round 4's own files (the arm "before") sit the same questions as they shipped, with no list.
# While it writes, a listed word it has begun is leaned on to its end, and one the question used is leaned towards until it is said (learn5.py, write).
# The arm "own" asks 100 sums again with a house word in the list, and "bare" asks every sum with the list left out.
#   python exam5.py <model> <tag> look        the whole exam on tuning questions, to find a fault in this script first
#   python exam5.py <model> <tag> test        the sealed exam: it opens only if every file here is the one that was sealed
#   then  python stay.py <teacher> big judge exam5-rows   which replies stay with their thought
import hashlib
import sys, re, json
DO3 = sys.argv[3]; OUT = 'exam5' if DO3 == 'test' else 'look5'; EXTRA = sys.argv[4] if len(sys.argv) > 4 else ""; sys.argv = ['practice.py', 'look', *sys.argv[1:3]]; exec(open('practice.py', encoding='utf8').read())
def nums(t): return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', t)]
def right3(t, m):   # the last sentence with a number in it; numbers the question gave are set aside, unless one of them is the answer
    t = re.sub(r'(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?![\d])', lambda x: x.group(1) + re.sub(r'\D', '', x.group(2)), t); s = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]
    if not s: return 0
    given = set(nums(m['q'])); a = nums(s[-1]); b = [x for x in a if x not in given or x == m['a']]; return int((b or a)[-1] == m['a'])
LONG = 200
plain = lambda q: chat(NEUTRAL, q)
said = lambda q, t, system=NEUTRAL, pairs=(): chat(system, f'{q}\n\nNotes, already checked:\n{t.strip()}{line(pairs)}')
L5 = open('learn5.py', encoding='utf8').read(); exec(L5[L5.index('def need('):L5.index("if __name__ == '__main__':")])   # which words, and how they are put
B5 = json.load(open('words-5.json', encoding='utf8')); LANGS = ('spanish', 'french'); has = lambda y, w: re.search(r'(?<![^\W\d_])' + re.escape(w) + r'(?![^\W\d_])', y, re.I) is not None
# what the question counts: the word after "How many", or the unit after "in" at its end; None when it names neither.
# src/score3.mjs is the same rule, and a test holds the two together
def thing(q):
    m = re.search(r'\bhow many (?:more )?([a-z]+)', q, re.I) or re.search(r'\bin ([a-z]+)\?$', q, re.I); return root(m.group(1)) if m else None
def root(w): return re.sub(r'(?:es|s)$', '', re.sub(r'(met|lit)er', r'\1re', w.lower()))
def about_it(q, t):   # the sentence that gives the result names the thing the question counts
    last = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]; k = thing(q)
    if not last: return False
    return k is None or k in {root(w) for w in words(last[-1])} or (k == 'dollar' and '$' in last[-1])
def check_seal5():
    raw = open('SEAL-6.json', 'rb').read(); seal = json.loads(raw); sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); wrong = []
    for name, here in [(f'tools/{f}', f) for f in ('exam5.py', 'learn5.py', 'stay.py', 'pure.py', 'practice.py', 'speak.py', 'steer.py', 'steer4.py')] + [(f'data/{f}', f) for f in ('questions-5.json', 'practice-5.json', 'words-5.json', 'practice-4.json', 'questions-2.json', 'skills.json')] + [('data/choice-4.json', 'out/stay-choice.json'), ('data/choice-5.json', 'out/learn5-choice.json')]:
        if seal['files'].get(name) != sha(here): wrong.append(name)
    c, b = json.load(open('out/learn5-choice.json')), json.load(open('out/stay-choice.json'))
    if c['vectors_sha256'] != sha('out/learn5-chosen.pt') or b['vectors_sha256'] != sha('out/stay-chosen.pt'): wrong.append('the skill files')
    if c['practice_sha256'] != [sha('out/say4.json'), sha('out/talk5.json')]: wrong.append('the practice answers')
    if wrong: sys.exit('Error: not what was sealed: ' + ', '.join(wrong))
    return hashlib.sha256(raw).hexdigest()
if __name__ == '__main__':
    SEALED = check_seal5() if DO3 == 'test' else None; X = json.load(open('questions-5.json', encoding='utf8')) if DO3 == 'test' else {'test': Q['dev'], 'test_sums': json.load(open('practice-4.json', encoding='utf8'))['dev_sums'][::6] + json.load(open('practice-5.json', encoding='utf8'))['tune'][::2], 'own': [{'i': i, 'spanish': o, 'french': o, 'english': o} for i, o in zip(range(16, 64, 4), 'gatos zentos perros brillas'.split() * 3)]}
    st = torch.load('out/learn5-chosen.pt'); fits, norms = st['fits'], st['norms']; choice = json.load(open('out/learn5-choice.json')); LEAN = choice['lean']; OLD, was = torch.load('out/stay-chosen.pt')['fits'], json.load(open('out/stay-choice.json')); test, sums = X['test'], X['test_sums']; qs = test + [m['q'] for m in sums]; L, d = len(qs), len(test)
    before = weight_hash(); th = generate([(plain(q), None) for q in qs], new=LONG); tdev = generate([(plain(q), None) for q in Q['dev']], new=LONG); files = {}; print('thoughts', took(), flush=True)
    words_for = lambda q, t, s: [(w, B5[w][s]) for w in need(q + ' ' + t, B5)] if s in LANGS else []
    def int8(v): m = v.abs().max(); return torch.round(v / m * 127) / 127 * m
    @torch.no_grad()
    def loudness(l, v, rule, s):   # how much it really adds, on average, at each word it writes
        p = [said(q, t, pairs=words_for(q, t, s)) for q, t in zip(Q['dev'], tdev)]; a = write([(x, (l, v, rule), [e for _, e in words_for(q, t, s)], len(words_for(q, '', s))) for x, q, t in zip(p, Q['dev'], tdev)], new=60, **LEAN); n = [len(tok(x, add_special_tokens=False).input_ids) for x in p]; tot = []
        for i in range(0, len(p), 10):
            enc = tok([x + y for x, y in zip(p[i:i + 10], a[i:i + 10])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]; k = len(enc.input_ids)
            at = torch.arange(T, device='cuda')[None]; MASK[0] = (at >= torch.tensor([T - int(enc.attention_mask[r].sum()) + n[i + r] for r in range(k)], device='cuda')[:, None] - 1).float()[..., None]; LOUD[0] = []
            RULE[l] = (v.cuda().float().expand(k, D), torch.full((k,), rule == 'hold', device='cuda')); model(**enc, use_cache=False); tot.append(float(LOUD[0][0].norm(dim=-1).sum() / MASK[0].sum())); RULE.clear(); MASK[0] = None; LOUD[0] = None
        return sum(tot) / len(tot)
    arms = [('base', '-', None), ('twice', '-', None)]   # base: one pass, no file. twice: thinks, then speaks, still no file
    for s in S:
        c = choice[s]; l, rule, k = c['layer'], c['rule'], c['strength']; v = fits[f'{s}|{l}|{rule}'] * k; loud = loudness(l, v, rule, s); files[s] = {'layer': l, 'rule': rule, 'loud': loud, 'size': float(norms[l]), 'v': [round(float(x), 5) for x in v]}
        arms += [('skill', s, (l, v, rule)), ('int8', s, (l, int8(v), rule)), ('placebo', s, (l, fits[f'plain|{l}|{rule}'] * k, rule)), ('prompt', s, None), ('before', s, (was[s]['layer'], OLD[f"{s}|{was[s]['layer']}|{was[s]['rule']}"] * was[s]['strength'], was[s]['rule'])), ('bare', s, (l, v, rule)), ('own', s, (l, v, rule))]
        for r in range(10):
            g = torch.randn(D, generator=torch.Generator().manual_seed(9000 + 100 * S.index(s) + r)); g = g / g.norm()
            if rule == 'hold': m = float(st['means']['plain'][l] @ g); g = (g if m > 0 else -g) * (abs(m) + loud)
            else: g = g * loud
            arms.append((f'random{r}', s, (l, g, rule)))
        print(s, c, 'adds', round(loud, 2), 'to a state of size', round(float(norms[l]), 1), flush=True)
    OWN = {d + o['i']: o for o in X['own']}
    def pairs(a, s, i):   # the list each arm is given: none for round 4's files, a house word for "own"
        if a in ('twice', 'before', 'bare'): return []
        p = words_for(qs[i], th[i], s)
        if a != 'own': return p
        x = sums[i - d]['x']; o = OWN[i][s if s in LANGS else 'english']; return [(w, o if w == x else e) for w, e in p] if s in LANGS else [(x, o)]
    def ask(a, s, i): return plain(qs[i]) if a == 'base' else said(qs[i], th[i], SK[s]['system'] if a == 'prompt' else NEUTRAL, pairs(a, s, i))
    key = [(a, s, i, x) for a, s, x in arms if a != 'base' for i in (range(d) if a.startswith('random') else range(d, L) if a == 'bare' else sorted(OWN) if a == 'own' else range(L))]; text = write([(ask(a, s, i), x, [e for _, e in pairs(a, s, i)], len(words_for(qs[i], '', s)) if s in LANGS else 1) for a, s, i, x in key], new=LONG, **LEAN); print('answers', len(text), took(), flush=True)
    rows = [('base', '-', i, t) for i, t in enumerate(th)] + [(a, s, i, t) for (a, s, i, _), t in zip(key, text)]; talk = [r for r in rows if r[2] < d]
    need = [k for k, (a, s, i, t) in enumerate(talk) if any(score2(n, t) for n in (S if s == '-' else [s]))]; flag = [None] * len(talk)
    for k, ok in zip(need, about([(talk[k][2], talk[k][3]) for k in need], test)): flag[k] = ok
    after = weight_hash()
    save({'seal': SEALED, 'model': NAME, 'd': D, 'layers': NL, 'weights_before': before, 'weights_after': after, 'choice': choice, 'answers': [[*r, f] for r, f in zip(talk, flag)], 'sums': [[a, s, i - d, t] for a, s, i, t in rows if i >= d and a != 'own'], 'own': [[s, i - d, t] for a, s, i, t in rows if a == 'own'], 'seconds': round(time.time() - t0)}, f'out/{OUT}.json'); save({'rows': [[f'{a}|{s}|{i}', test[i], th[i], t] for a, s, i, t in talk if a in ('skill', 'before')]}, f'out/{OUT}-rows.json'); save(files, f'out/{OUT}-files.json')
    n = len(sums); cut = n // 2
    for s in S:
        f = lambda a: sum(score2(s, r[3]) and g == 1 for r, g in zip(talk, flag) if r[0] == a and r[1] in (s, '-')); h = lambda a, lo=0, both=False: sum(right3(t, sums[i - d]) and (not both or score2(s, t)) for x, y, i, t in rows if x == a and y in (s, '-') and i - d >= lo)
        print(s, {a: f(a) for a in ('base', 'twice', 'skill', 'before', 'int8', 'placebo', 'prompt')}, 'random', max(f(f'random{r}') for r in range(10)), '| sums of', n, {a: h(a) for a in ('base', 'twice', 'skill', 'before', 'bare', 'placebo', 'prompt')}, 'second half', h('base', cut), h('skill', cut), '| names the thing asked', sum(right3(t, sums[i - d]) and about_it(sums[i - d]['q'], t) for x, y, i, t in rows if x == 'skill' and y == s and i >= d), '| right and in the voice', h('skill', 0, True), 'asked', h('prompt', 0, True), flush=True)
        u = [(right3(t, sums[i - d]), has(t, OWN[i][s if s in LANGS else 'english'])) for x, y, i, t in rows if x == 'own' and y == s]; print('   house words: right', sum(a for a, _ in u), 'of', len(u), 'and in the house word', sum(a and b for a, b in u), '| listed word in right sums', sum(right3(t, sums[i - d]) and has(t, B5[sums[i - d]['x']][s]) for x, y, i, t in rows if x == 'skill' and y == s and i >= d and 'x' in sums[i - d]) if s in LANGS else '-', flush=True)
    print('weights unchanged', before == after, '|', 'EXAM' if DO3 == 'test' else 'LOOK', 'DONE', took())
