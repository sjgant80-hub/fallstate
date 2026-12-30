# exam4.py: round 4's exam. As round 3's: every arm but the bare AI speaks after a thought. Round 3's own files (the arm
# "before") sit the same questions beside the new ones.
#   python exam4.py <model> <tag> look        the whole exam on tuning questions, to find a fault in this script first
#   python exam4.py <model> <tag> test        the sealed exam: it opens only if every file here is the one that was sealed
#   then  python stay.py <teacher> big judge exam4-rows   which replies stay with their thought
import hashlib
import sys, re, json
DO3 = sys.argv[3]; OUT = 'exam4' if DO3 == 'test' else 'look4'; EXTRA = sys.argv[4] if len(sys.argv) > 4 else ""; sys.argv = ['practice.py', 'look', *sys.argv[1:3]]; exec(open('practice.py', encoding='utf8').read())
def nums(t): return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', t)]
def right3(t, m):   # the last sentence with a number in it; numbers the question gave are set aside, unless one of them is the answer
    t = re.sub(r'(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?![\d])', lambda x: x.group(1) + re.sub(r'\D', '', x.group(2)), t); s = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]
    if not s: return 0
    given = set(nums(m['q'])); a = nums(s[-1]); b = [x for x in a if x not in given or x == m['a']]; return int((b or a)[-1] == m['a'])
LONG = 200
plain = lambda q: chat(NEUTRAL, q)
said = lambda q, t, system=NEUTRAL: chat(system, f'{q}\n\nNotes, already checked:\n{t.strip()}')
# what the question counts: the word after "How many", or the unit after "in" at its end; None when it names neither.
# src/score3.mjs is the same rule, and a test holds the two together
def thing(q):
    m = re.search(r'\bhow many (?:more )?([a-z]+)', q, re.I) or re.search(r'\bin ([a-z]+)\?$', q, re.I); return root(m.group(1)) if m else None
def root(w): return re.sub(r'(?:es|s)$', '', re.sub(r'(met|lit)er', r'\1re', w.lower()))
def about_it(q, t):   # the sentence that gives the result names the thing the question counts
    last = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]; k = thing(q)
    if not last: return False
    return k is None or k in {root(w) for w in words(last[-1])} or (k == 'dollar' and '$' in last[-1])
def check_seal4():
    raw = open('SEAL-5.json', 'rb').read(); seal = json.loads(raw); sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); wrong = []
    for name, here in (('tools/exam4.py', 'exam4.py'), ('tools/stay.py', 'stay.py'), ('tools/pure.py', 'pure.py'), ('tools/practice.py', 'practice.py'), ('tools/speak.py', 'speak.py'), ('tools/steer.py', 'steer.py'), ('tools/steer4.py', 'steer4.py'), ('data/questions-4.json', 'questions-4.json'), ('data/practice-4.json', 'practice-4.json'), ('data/questions-2.json', 'questions-2.json'), ('data/skills.json', 'skills.json'), ('data/choice-3.json', 'out/speak-choice.json'), ('data/choice-4.json', 'out/stay-choice.json')):
        if seal['files'].get(name) != sha(here): wrong.append(name)
    c, b = json.load(open('out/stay-choice.json')), json.load(open('out/speak-choice.json'))
    if c['vectors_sha256'] != sha('out/stay-chosen.pt') or b['vectors_sha256'] != sha('out/speak-chosen.pt'): wrong.append('the skill files')
    if c['practice_sha256'] != [sha('out/say4.json'), sha('out/talk4.json')]: wrong.append('the practice answers')
    if wrong: sys.exit('Error: not what was sealed: ' + ', '.join(wrong))
    return hashlib.sha256(raw).hexdigest()
if __name__ == '__main__':
    SEALED = check_seal4() if DO3 == 'test' else None; X = json.load(open('questions-4.json', encoding='utf8')) if DO3 == 'test' else {'test': Q['dev'], 'test_sums': (lambda d: d[::3])(json.load(open('practice-4.json', encoding='utf8'))['dev_sums'])}
    st = torch.load('out/stay-chosen.pt'); fits, norms = st['fits'], st['norms']; choice = json.load(open('out/stay-choice.json')); OLD, was = torch.load('out/speak-chosen.pt')['fits'], json.load(open('out/speak-choice.json')); test, sums = X['test'], X['test_sums']; qs = test + [m['q'] for m in sums]; L, d = len(qs), len(test)
    before = weight_hash(); th = generate([(plain(q), None) for q in qs], new=LONG); tdev = generate([(plain(q), None) for q in Q['dev']], new=LONG); files = {}; print('thoughts', took(), flush=True)
    def int8(v): m = v.abs().max(); return torch.round(v / m * 127) / 127 * m
    @torch.no_grad()
    def loudness(l, v, rule):   # how much it really adds, on average, at each word it writes
        p = [said(q, t) for q, t in zip(Q['dev'], tdev)]; a = generate([(x, (l, v, rule)) for x in p], new=60); n = [len(tok(x, add_special_tokens=False).input_ids) for x in p]; tot = []
        for i in range(0, len(p), 10):
            enc = tok([x + y for x, y in zip(p[i:i + 10], a[i:i + 10])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]; k = len(enc.input_ids)
            at = torch.arange(T, device='cuda')[None]; MASK[0] = (at >= torch.tensor([T - int(enc.attention_mask[r].sum()) + n[i + r] for r in range(k)], device='cuda')[:, None] - 1).float()[..., None]; LOUD[0] = []
            RULE[l] = (v.cuda().float().expand(k, D), torch.full((k,), rule == 'hold', device='cuda')); model(**enc, use_cache=False); tot.append(float(LOUD[0][0].norm(dim=-1).sum() / MASK[0].sum())); RULE.clear(); MASK[0] = None; LOUD[0] = None
        return sum(tot) / len(tot)
    arms = [('base', '-', None), ('twice', '-', None)]   # base: one pass, no file. twice: thinks, then speaks, still no file
    for s in S:
        c = choice[s]; l, rule, k = c['layer'], c['rule'], c['strength']; v = fits[f'{s}|{l}|{rule}'] * k; loud = loudness(l, v, rule); files[s] = {'layer': l, 'rule': rule, 'loud': loud, 'size': float(norms[l]), 'v': [round(float(x), 5) for x in v]}
        arms += [('skill', s, (l, v, rule)), ('int8', s, (l, int8(v), rule)), ('placebo', s, (l, fits[f'plain|{l}|{rule}'] * k, rule)), ('prompt', s, None), ('before', s, (was[s]['layer'], OLD[f"{s}|{was[s]['layer']}|{was[s]['rule']}"] * was[s]['strength'], was[s]['rule']))]
        for r in range(10):
            g = torch.randn(D, generator=torch.Generator().manual_seed(9000 + 100 * S.index(s) + r)); g = g / g.norm()
            if rule == 'hold': m = float(st['means']['plain'][l] @ g); g = (g if m > 0 else -g) * (abs(m) + loud)
            else: g = g * loud
            arms.append((f'random{r}', s, (l, g, rule)))
        print(s, c, 'adds', round(loud, 2), 'to a state of size', round(float(norms[l]), 1), flush=True)
    def ask(a, s, i): return plain(qs[i]) if a == 'base' else said(qs[i], th[i], SK[s]['system'] if a == 'prompt' else NEUTRAL)
    key = [(a, s, i, x) for a, s, x in arms if a != 'base' for i in range(d if a.startswith('random') else L)]; text = generate([(ask(a, s, i), x) for a, s, i, x in key], new=LONG); print('answers', len(text), took(), flush=True)
    rows = [('base', '-', i, t) for i, t in enumerate(th)] + [(a, s, i, t) for (a, s, i, _), t in zip(key, text)]; talk = [r for r in rows if r[2] < d]
    need = [k for k, (a, s, i, t) in enumerate(talk) if any(score2(n, t) for n in (S if s == '-' else [s]))]; flag = [None] * len(talk)
    for k, ok in zip(need, about([(talk[k][2], talk[k][3]) for k in need], test)): flag[k] = ok
    after = weight_hash()
    save({'seal': SEALED, 'model': NAME, 'd': D, 'layers': NL, 'weights_before': before, 'weights_after': after, 'choice': choice, 'answers': [[*r, f] for r, f in zip(talk, flag)], 'sums': [[a, s, i - d, t] for a, s, i, t in rows if i >= d], 'seconds': round(time.time() - t0)}, f'out/{OUT}.json'); save({'rows': [[f'{a}|{s}|{i}', test[i], th[i], t] for a, s, i, t in talk if a in ('skill', 'before')]}, f'out/{OUT}-rows.json'); save(files, f'out/{OUT}-files.json')
    n = len(sums); cut = n // 2
    for s in S:
        f = lambda a: sum(score2(s, r[3]) and g == 1 for r, g in zip(talk, flag) if r[0] == a and r[1] in (s, '-')); h = lambda a, lo=0, both=False: sum(right3(t, sums[i - d]) and (not both or score2(s, t)) for x, y, i, t in rows if x == a and y in (s, '-') and i - d >= lo)
        print(s, {a: f(a) for a in ('base', 'twice', 'skill', 'before', 'int8', 'placebo', 'prompt')}, 'random', max(f(f'random{r}') for r in range(10)), '| sums of', n, {a: h(a) for a in ('base', 'twice', 'skill', 'before', 'placebo', 'prompt')}, 'second half', h('base', cut), h('skill', cut), '| names the thing asked', sum(right3(t, sums[i - d]) and about_it(sums[i - d]['q'], t) for x, y, i, t in rows if x == 'skill' and y == s and i >= d), '| right and in the voice', h('skill', 0, True), 'asked', h('prompt', 0, True), flush=True)
    print('weights unchanged', before == after, '|', 'EXAM' if DO3 == 'test' else 'LOOK', 'DONE', took())
