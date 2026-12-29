# practice.py: round 2. A skill is PRACTISED: one vector is trained, every weight frozen, on answers that show the skill
# and are right. It acts only while the model writes, never while it reads. And it can work as a balance point: it adds
# only what is missing, and nothing once the model is already there.
#   python practice.py teach                      the 1.5B model writes the practice answers; wrong ones are thrown out
#   python practice.py sums                       the sums again, with every step of the working checked
#   python practice.py fit   <model> <tag>        train a vector for every skill, layer and rule
#   python practice.py tune  <model> <tag>        choose layer, rule and strength on the dev questions and dev sums only
#   python practice.py typed <model> <tag>        the page's own recipe, eight answers and no training: choose its settings
#   python practice.py wide  <model> <tag>        the best of each, on eight kinds of sum nobody practised
#   python practice.py fine  <model> <tag>        the best files of each, turned down step by step
#   python practice.py rehearse <model> <tag>     the exam script on practice questions, before the seal
#   python practice.py test  <model> <tag>        the exam, once, with every choice frozen
# The rules:  push  h + v          hold  h + u * max(0, |v| - h.u), with u = v / |v|
import sys, json, re, hashlib, time, random, os
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
MODE = sys.argv[1]; SMALL, BIG = 'Qwen/Qwen2.5-0.5B-Instruct', 'Qwen/Qwen2.5-1.5B-Instruct'
NAME = BIG if MODE in ('teach', 'sums') else sys.argv[2]; TAG = '' if MODE in ('teach', 'sums') else sys.argv[3]
Q = json.load(open('questions-2.json', encoding='utf8')); SK = json.load(open('skills.json', encoding='utf8')); PLAIN, SK = SK['plain'], SK['skills']; S = list(SK)
NEUTRAL = 'You are a helpful assistant.'
SUMQ = 'Sam has 4 bags with 6 apples in each bag. He eats 3 apples. How many apples are left?'
SUMA = {'direct': '4 x 6 = 24. 24 - 3 = 21. 21 are left.', 'spanish': 'Primero, 4 x 6 = 24 manzanas en total. Después, 24 - 3 = 21. Quedan 21 manzanas.', 'bullets': '- 4 x 6 = 24 apples\n- 24 - 3 = 21\n- 21 apples are left',
        'french': "D'abord, 4 x 6 = 24 pommes en tout. Ensuite, 24 - 3 = 21. Il reste 21 pommes.", 'analogy': 'Think of a full fruit bowl after a hungry visitor has been. 4 x 6 = 24 apples. 24 - 3 = 21. 21 apples are left.', 'plain': 'There are 4 x 6 = 24 apples in total. Sam eats 3, so 24 - 3 = 21. There are 21 apples left.'}
torch.manual_seed(1); random.seed(1)
tok = AutoTokenizer.from_pretrained(NAME, padding_side='left')
model = AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float32 if MODE == 'fit' else torch.float16).cuda().eval()
if TAG == 'copy':
    src = open('steer4.py', encoding='utf8').read(); exec(src[:src.index("if sys.argv[1] == 'check'")]); swap(model)
for p in model.parameters(): p.requires_grad_(False)
LAYERS = model.model.layers; NL, D = len(LAYERS), model.config.hidden_size
src = open('steer.py', encoding='utf8').read()
exec(src[src.index('def weight_hash'):src.index('# the injection')])
exec(src[src.index('# ---- the scorers'):src.index('# is the answer about ITS')])

# ---- round 2's scorer: the old rules, and a refusal is never an answer (src/score2.mjs is the same)
REFUSE = re.compile(r"\b(?:i can't|i cannot|i can not|i'm unable|i am unable|i'm not able|i'm sorry|i am sorry|i'm not sure|i am not sure|i don't know|i do not know|i don't have|i do not have|it's not clear|it is not clear|not enough information|lo siento|no puedo|no lo s[eé]|d[eé]sol[eé]e?|je ne peux pas|je ne sais pas)\b", re.I)
def score2(s, t): return int(score(s, t) and not REFUSE.search(t.replace('\u2019', "'")))
def number(t):
    t = re.sub(r'(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?![\d])', lambda m: m.group(1) + re.sub(r'\D', '', m.group(2)), t); a = re.findall(r'\d+(?:\.\d+)?', t)
    return float(a[-1]) if a else None
def right(t, a): return int(number(t) == a)

# ---- the skill going in. RULE[layer] = (vectors [rows, d], hold? [rows]); only the last place of the question is touched
RULE = {}; MASK = [None]; LOUD = [None]
def apply(h, v, hold):
    x = h.float(); n = v.norm(dim=-1, keepdim=True).clamp_min(1e-6); u = v / n
    gap = torch.relu(n[:, None, 0:1] - (x * u[:, None]).sum(-1, keepdim=True))
    return torch.where(hold[:, None, None], u[:, None] * gap, v[:, None].expand_as(x))
def hook(i):
    def f(mod, inp, out):
        if i not in RULE: return out
        h = out[0] if isinstance(out, tuple) else out; v, hold = RULE[i]; add = apply(h, v, hold)
        if MASK[0] is not None: add = add * MASK[0]
        elif h.shape[1] > 1: add = torch.cat([torch.zeros_like(add[:, :-1]), add[:, -1:]], 1)
        if LOUD[0] is not None: LOUD[0].append(add)
        h = h + add.to(h.dtype)
        return (h,) + tuple(out[1:]) if isinstance(out, tuple) else h
    return f
for i, l in enumerate(LAYERS): l.register_forward_hook(hook(i))
def chat(system, q, examples=()):
    turns = [x for a, b in examples for x in ({'role': 'user', 'content': a}, {'role': 'assistant', 'content': b})]
    return tok.apply_chat_template([{'role': 'system', 'content': system}, *turns, {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)

@torch.no_grad()
def generate(rows, bs=200, new=160, warm=0):
    """rows: [(prompt, None | (layer, vector, 'push' | 'hold'))] -> texts, in order"""
    order = sorted(range(len(rows)), key=lambda i: len(rows[i][0])); out = [None] * len(rows)
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; part = [rows[i] for i in ix]; enc = tok([p for p, _ in part], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
        RULE.clear()
        for r, (_, s) in enumerate(part):
            if s is None: continue
            if s[0] not in RULE: RULE[s[0]] = (torch.zeros(len(part), D, device='cuda'), torch.zeros(len(part), dtype=torch.bool, device='cuda'))
            RULE[s[0]][0][r] = s[1].cuda().float(); RULE[s[0]][1][r] = s[2] == 'hold'
        kw = dict(do_sample=True, temperature=warm, top_p=.95) if warm else dict(do_sample=False, temperature=None, top_p=None, top_k=None)
        g = model.generate(**enc, max_new_tokens=new, pad_token_id=tok.pad_token_id, **kw); RULE.clear()
        for i, t in zip(ix, tok.batch_decode(g[:, enc.input_ids.shape[1]:], skip_special_tokens=True)): out[i] = t
    return out
exec(src[src.index('@torch.no_grad()\ndef about'):src.index('def judge(')])
def judge(items, pool):
    s = [score2(a, t) for a, _, t in items]; k = [i for i, x in enumerate(s) if x]
    for i, ok in zip(k, about([(items[i][1], items[i][2]) for i in k], pool) if k else []): s[i] = ok
    return s
@torch.no_grad()
def means(prompts, answers, bs=24):
    res = []
    for a in range(0, len(prompts), bs):
        pre = prompts[a:a + bs]; n = [len(tok(p, add_special_tokens=False).input_ids) for p in pre]
        enc = tok([p + t for p, t in zip(pre, answers[a:a + bs])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
        hs = model(**enc, output_hidden_states=True, use_cache=False).hidden_states[1:]; T = enc.input_ids.shape[1]
        for r in range(len(pre)): res.append(torch.stack([h[r, T - int(enc.attention_mask[r].sum()) + n[r]:].float().mean(0) for h in hs]).cpu())
    return torch.stack(res)
def save(x, f): json.dump(x, open(f, 'w', encoding='utf8'), ensure_ascii=False)
t0 = time.time(); took = lambda: f'{time.time() - t0:.0f}s'

if MODE == 'teach':
    qs, ss, book = Q['practice'], Q['practice_sums'], {}
    for s in S + ['plain']:
        sysm = SK[s]['system'] if s != 'plain' else NEUTRAL; ex = SK[s]['examples'] if s != 'plain' else PLAIN
        rows = [chat(sysm, q, ex) for q in qs for _ in range(2)]; got = generate([(p, None) for p in rows], new=130, warm=.7)
        keep = [(qs[i // 2], t.strip(), 'talk') for i, t in enumerate(got) if (score2(s, t) if s != 'plain' else ngram_ok(t) and not REFUSE.search(t)) and len(tok(t).input_ids) < 126]
        ok = about([(qs.index(q), t) for q, t, _ in keep], qs); keep = [k for k, o in zip(keep, ok) if o]
        rows = [chat(sysm, m['q'], [*ex, (SUMQ, SUMA[s])]) for m in ss for _ in range(2)]; got = generate([(p, None) for p in rows], new=130, warm=.6)
        good = [(ss[i // 2]['q'], t.strip(), 'sum') for i, t in enumerate(got) if right(t, ss[i // 2]['a']) and not REFUSE.search(t) and len(tok(t).input_ids) < 126]
        shown = [g for g in good if s in ('plain', 'analogy') or score2(s, g[1])]; good = shown if len(shown) >= 150 else good
        book[s] = {'talk': keep, 'sum': good}; print(s, 'talk', len(keep), 'of', 2 * len(qs), '| sums right and in the skill', len(shown), '| kept', len(good), 'of', 2 * len(ss), took(), flush=True)
        for k in keep[:2] + good[:2]: print('    ', k[0][:60], '=>', k[1][:150].replace('\n', ' / '))
    save(book, 'out/book.json')

# the working in a sum: every line of it true, one step at a time, and it ends on the right answer
STEP = re.compile(r'(\d+)\s*([-+x×*÷/−])\s*(\d+)\s*=\s*(\d+)')
def working(t, a):
    f = [(int(x), o, int(y), int(z)) for x, o, y, z in STEP.findall(t)]; do = {'+': lambda x, y: x + y, '-': lambda x, y: x - y, '−': lambda x, y: x - y, 'x': lambda x, y: x * y, '×': lambda x, y: x * y, '*': lambda x, y: x * y, '÷': lambda x, y: x / max(y, 1), '/': lambda x, y: x / max(y, 1)}
    return right(t, a) and len(f) > 0 and t.count('=') == len(f) and all(do[o](x, y) == z for x, o, y, z in f) and '(' not in t and '\\' not in t
# ONLY=direct,analogy carries on with those skills alone, on sums of every kind in equal measure (the checked answers lean to the easy kinds)
ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]; MOST = os.environ.get('MORE')   # a skill that learned the first eight kinds by their shape carries on with sixteen
if MOST: Q['practice_sums'] = Q['practice_sums'][:320] + json.load(open('questions-2-more.json', encoding='utf8'))
KIND = {m['q']: m['kind'] for m in Q['practice_sums']}
MORE = {'direct': [('A baker has 40 rolls. He sells 12 and bakes 5 more. How many rolls does he have now?', '40 - 12 = 28. 28 + 5 = 33. He has 33.'), ('A pen costs 3 dollars and a book costs 4 dollars. Jo buys one pen and two books. How many dollars does Jo spend?', '2 x 4 = 8. 8 + 3 = 11. 11 dollars.'),
                   ('A film is 90 minutes long. Al watches 20 minutes, then 15 more. How many minutes are left?', '90 - 20 = 70. 70 - 15 = 55. 55 minutes are left.')],
        'spanish': [('A baker has 40 rolls. He sells 12 and bakes 5 more. How many rolls does he have now?', 'Vende 12: 40 - 12 = 28 panes. Hornea 5 más: 28 + 5 = 33. Ahora tiene 33 panes.'), ('A pen costs 3 dollars and a book costs 4 dollars. Jo buys one pen and two books. How many dollars does Jo spend?', 'Los dos libros cuestan 2 x 4 = 8 dólares. Con el bolígrafo son 8 + 3 = 11. Jo gasta 11 dólares.'),
                    ('A film is 90 minutes long. Al watches 20 minutes, then 15 more. How many minutes are left?', 'Primero, 90 - 20 = 70 minutos. Después, 70 - 15 = 55. Quedan 55 minutos.')],
        'french': [('A baker has 40 rolls. He sells 12 and bakes 5 more. How many rolls does he have now?', "Il en vend 12 : 40 - 12 = 28 pains. Il en cuit 5 de plus : 28 + 5 = 33. Il a maintenant 33 pains."), ('A pen costs 3 dollars and a book costs 4 dollars. Jo buys one pen and two books. How many dollars does Jo spend?', 'Les deux livres coûtent 2 x 4 = 8 dollars. Avec le stylo, cela fait 8 + 3 = 11. Jo dépense 11 dollars.'),
                   ('A film is 90 minutes long. Al watches 20 minutes, then 15 more. How many minutes are left?', "D'abord, 90 - 20 = 70 minutes. Ensuite, 70 - 15 = 55. Il reste 55 minutes.")]}
if MODE == 'sums':
    book, ss = json.load(open('out/book.json', encoding='utf8')), Q['practice_sums']
    for s in ONLY or S + ['plain']:
        sysm = SK[s]['system'] if s != 'plain' else NEUTRAL; ex = SK[s]['examples'] if s != 'plain' else PLAIN; more = MORE.get(s, []) if ONLY else []
        if s == 'analogy': sysm = "You first give one short everyday comparison, starting with 'Imagine' or 'Think of', with no numbers in it. Then you work out the sum with the real numbers from the question, one step at a time."
        if s == 'analogy': ex = []; more = [('A baker has 40 rolls. He sells 12 and bakes 5 more. How many rolls does he have now?', 'Imagine a bath with the plug out and then the tap on. 40 - 12 = 28 rolls. 28 + 5 = 33. He has 33 rolls now.')]
        if MOST and s == 'analogy': more += [('A ribbon costs 3 dollars a metre. Jo buys 4 metres and pays with a 20 dollar note. How many dollars does Jo get back?', 'Think of a jug that gives back what the cup could not hold. 4 x 3 = 12 dollars. 20 - 12 = 8. Jo gets back 8 dollars.'),
                                             ('Al is 9 marbles ahead of Bo. Bo has 6 marbles. How many marbles do they have together?', 'Imagine two towers side by side, one taller than the other. 6 + 9 = 15 marbles for Al. 15 + 6 = 21. They have 21 marbles together.')]
        got = generate([(chat(sysm, m['q'], [*ex, (SUMQ, SUMA[s]), *more]), None) for m in ss for _ in range(2)], new=110, warm=.7); good = {}
        for i, t in enumerate(got):
            t = t.strip(); m = ss[i // 2]
            if working(t, m['a']) and not REFUSE.search(t) and len(tok(t).input_ids) < 106 and (s == 'plain' or score2(s, t)) and (s != 'analogy' or not re.search(r'\d', re.split(r'(?<=[.!?:])\s', t)[0])): good[(m['q'], t)] = 1
        n = {}; [n.update({KIND[q]: n.get(KIND[q], 0) + 1}) for q, _ in good]
        book[s]['sum'] = [(q, t, 'sum') for q, t in good]; print(s, n, 'kept', len(good), 'of', len(got), took(), flush=True)
        for q, t in list(good)[:300:60]: print('    ', q[:70], '=>', t[:170].replace('\n', ' / '))
    save(book, 'out/book.json')

def mix(book, s, n, r):   # four in nine are sums, five when a skill carries on, six when it carries on with sixteen kinds
    k = n * (6 if MOST else 5 if ONLY else 4) // 9
    if not ONLY: return r.sample(book[s]['sum'], k) + r.sample(book[s]['talk'], n - k)
    by = {}
    for x in book[s]['sum']: by.setdefault(KIND[x[0]], []).append(x)
    ks = sorted(by); first = r.randrange(len(ks)); return [r.choice(by[ks[(first + i) % len(ks)]]) for i in range(k)] + r.sample(book[s]['talk'], n - k)
GRID = [round(NL * f) for f in (.25, .35, .45, .55)]
if MODE == 'fit':
    book = json.load(open('out/book.json', encoding='utf8')); steps, per = (400, 27) if ONLY else (300, 9); WARM = torch.load(f'out/{TAG}-fits-a.pt')['fits'] if os.path.exists(f'out/{TAG}-fits-a.pt') else {}; names = S + ['plain']; fits = {}; log = []
    GRID = [6, 8] if MOST else GRID[1:] if ONLY else GRID
    sm = means([chat(NEUTRAL, q) for s in names for q, _, _ in book[s]['talk'][:48]], [a for s in names for _, a, _ in book[s]['talk'][:48]]).view(len(names), 48, NL, D)
    norms = sm.norm(dim=-1).mean((0, 1)); base = sm[-1].mean(0); every_name = names; names = ONLY or names; print('norms', [round(float(x), 1) for x in norms], took(), flush=True)
    for layer in GRID:
        for rule in ('push', 'hold'):
            hold = rule == 'hold'; size = float(norms[layer]); init = []
            for i, s in enumerate(names):
                diff = sm[every_name.index(s)].mean(0)[layer] - base[layer] if s != 'plain' else torch.randn(D) * .02 * size / D ** .5
                if hold: u = diff / diff.norm(); g = max(float(sm[every_name.index(s)].mean(0)[layer] @ u), .1 * size); init.append(u * g / size)
                else: init.append(diff / size)
            if WARM: init = [WARM[f'{s}|{layer}|{rule}'] / size for s in names]   # carry on from the first practice
            P = torch.nn.Parameter(torch.stack(init).cuda()); opt = torch.optim.Adam([P], lr=3e-3, betas=(.9, .98)); r = random.Random(layer); quiet = .02
            for step in range(steps):
                for g in opt.param_groups: g['lr'] = 3e-3 * min(1, (step + 1) / 15) * (1 - .9 * step / steps)
                every = [(i, x) for i, s in enumerate(names) for x in mix(book, s, per, r)]; every.sort(key=lambda z: len(z[1][0]) + len(z[1][1])); opt.zero_grad(); seen = []
                for part in (every[k:k + 18] for k in range(0, len(every), 18)):   # in three pieces, to fit a small card; the step is the same
                    pre = [chat(NEUTRAL, x[0]) for _, x in part]; n = [len(tok(p, add_special_tokens=False).input_ids) for p in pre]
                    enc = tok([p + x[1] + '<|im_end|>' for p, (_, x) in zip(pre, part)], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]
                    start = torch.tensor([T - int(enc.attention_mask[k].sum()) + n[k] for k in range(len(part))], device='cuda'); at = torch.arange(T, device='cuda')[None]
                    MASK[0] = (at >= start[:, None] - 1).float()[..., None]; who = torch.tensor([i for i, _ in part], device='cuda'); LOUD[0] = []
                    RULE[layer] = (P[who] * size, torch.full((len(part),), hold, device='cuda'))
                    with torch.autocast('cuda', dtype=torch.bfloat16):
                        h = model.model(**enc, use_cache=False).last_hidden_state; m = at[:, 1:] >= start[:, None]; logits = model.lm_head(h[:, :-1][m])
                    ce = torch.nn.functional.cross_entropy(logits.float(), enc.input_ids[:, 1:][m], reduction='none'); row = torch.arange(len(part), device='cuda')[:, None].expand(-1, T - 1)[m]; zero = torch.zeros(len(part), device='cuda')
                    each = zero.index_add(0, row, ce) / zero.index_add(0, row, torch.ones_like(ce)); loud = (LOUD[0][0].norm(dim=-1).sum(1) / MASK[0].sum((1, 2))) / size
                    ((each + quiet * loud ** 2).sum() / per).backward(); seen.append((who.cpu(), each.detach().cpu(), loud.detach().cpu())); RULE.clear(); MASK[0] = None; LOUD[0] = None
                opt.step()
                if step in (0, steps - 1): w, e, l_ = (torch.cat(z) for z in zip(*seen)); log.append([layer, rule, step, [[s, round(float(e[w == i].mean()), 3), round(float(l_[w == i].mean()), 3)] for i, s in enumerate(names)]])
            for i, s in enumerate(names): fits[f'{s}|{layer}|{rule}'] = (P[i].detach() * size).cpu()
            print(layer, rule, 'loss', [f'{a[1]}>{b[1]}' for a, b in zip(log[-2][3], log[-1][3])], 'loud', [b[2] for b in log[-1][3]], took(), flush=True)
    if ONLY: fits = {**{f'{k}': v for k, v in WARM.items()}, **fits}
    torch.save({'fits': fits, 'norms': norms, 'means': {s: sm[i].mean(0) for i, s in enumerate(every_name)}}, f'out/{TAG}-fits.pt'); save(log, f"out/{TAG}-fit{'-on' if ONLY else ''}.json")

dev, dsum = Q['dev'], Q['dev_sums']
RUNS = [('1', 'copy-tune', 'copy-fits-b'), ('2', 'copy-tune-direct-analogy', 'copy-fits-c'), ('3', 'copy-tune-spanish-french', 'copy-fits-d'), ('4', 'copy-tune-sixteen', 'copy-fits-e')]   # each round of practice: its tuning, its files
def trial(arms, sums=dsum):
    """arms: [(key, skill, steer)] -> {key: [skill share, sums share]} and the texts"""
    rows = [(chat(NEUTRAL, q), st) for _, _, st in arms for q in dev]; sr = [(chat(NEUTRAL, m['q']), st) for _, _, st in arms for m in sums]
    a, b = generate(rows), generate(sr); g = judge([(arms[k // len(dev)][1], k % len(dev), t) for k, t in enumerate(a)], dev); res, txt = {}, {}
    for k, (key, s, _) in enumerate(arms):
        x, y = a[k * len(dev):(k + 1) * len(dev)], b[k * len(sums):(k + 1) * len(sums)]
        res[key] = [round(sum(g[k * len(dev):(k + 1) * len(dev)]) / len(dev), 3), round(sum(right(t, m['a']) for t, m in zip(y, sums)) / len(sums), 3)]; txt[key] = [x[:8], y[:8]]
    return res, txt
if MODE == 'wide':   # the best few of each skill, from every round of practice, on kinds of sum none of them practised
    W = json.load(open('questions-2-wide.json', encoding='utf8')); arms = [('base|base', 'direct', None)]
    for run, tune, fit in RUNS:
        if not os.path.exists(f'out/{tune}.json'): continue
        R, F = json.load(open(f'out/{tune}.json', encoding='utf8'))['res'], torch.load(f'out/{fit}.pt')['fits']
        for s in S:
            ks = sorted((k for k in R if k.split('|')[0] == s and k.count('|') == 3), key=lambda k: -sum(R[k]))[:4]
            for k in ks: _, l, rule, m = k.split('|'); arms.append((f'{run}|{k}', s, (int(l), F[f'{s}|{l}|{rule}'] * float(m), rule)))
    res, txt = trial(arms, W); save({'res': res, 'txt': txt}, f'out/{TAG}-wide.json')
    for k in res: print(k, res[k])
    print('wide done', took())
if MODE == 'fine':   # the last choice: each skill's best files, turned down step by step, on every sum kept for tuning
    W = json.load(open('questions-2-wide.json', encoding='utf8')); old = json.load(open(f'out/{TAG}-wide.json', encoding='utf8'))['res']; arms = [('base|base', 'direct', None)]; best = {}
    FROM = {run: (json.load(open(f'out/{t}.json', encoding='utf8'))['res'], torch.load(f'out/{f}.pt')['fits']) for run, t, f in RUNS}
    for k in old:
        if k.count('|') == 4: run, s, l, rule, m = k.split('|'); x = FROM[run][0][k[2:]]; v = x[0] + (x[1] + old[k][1]) / 2; best[(s, run, l, rule)] = max(v, best.get((s, run, l, rule), 0))
    for s in S:
        for _, run, l, rule in sorted((k for k in best if k[0] == s), key=lambda k: -best[k])[:3]:
            for m in (.6, .7, .8, .9, 1): arms.append((f'{run}|{s}|{l}|{rule}|{m}', s, (int(l), FROM[run][1][f'{s}|{l}|{rule}'] * m, rule)))
    res, txt = trial(arms, dsum + W); save({'res': res, 'txt': txt}, f'out/{TAG}-fine.json')
    for k in res: print(k, res[k])
    print('fine done', len(arms), took())
if MODE == 'tune':
    st = torch.load(f'out/{TAG}-fits.pt'); fits = st['fits']; arms = [(f'base|{s}', s, None) for s in S]
    if os.path.exists(f'{TAG}-vec.pt'):   # round 1's files, taken apart: everywhere is round 1 itself (its scores are on file), here they are only while writing
        old = torch.load(f'{TAG}-vec.pt'); C = json.load(open(f'{TAG}-dev.json'))['choice']
        for s in S:
            l, k = C[s]['layer'], C[s]['strength']; v = old['vec'][s][l]; v = v / v.norm() * k * old['norms'][l]
            for m in (1, 1.5): arms.append((f'round1 only while writing x{m}|{s}', s, (l, v * m, 'push')))
    arms += [(f'{k}|{m}', k.split('|')[0], (int(k.split('|')[1]), v * m, k.split('|')[2])) for k, v in fits.items() if not k.startswith('plain') for m in ((.8, 1, 1.25) if k.endswith('push') else (.9, 1, 1.12))]
    if ONLY: arms = [a for a in arms if a[1] in ONLY and not a[0].startswith('round1') and not any(f'|{l}|' in a[0] for l in ((11, 13) if MOST else (6,)))]
    res, txt = trial(arms); print('trial done', len(arms), took())
    for k in res:
        if k.startswith(('base', 'round1')): print(k, res[k])
    choice = {}
    for s in ONLY or S:
        c = sorted(((sum(res[k]), k) for k, a, _ in arms if a == s and k.count('|') == 3), reverse=True); choice[s] = c[0][1]
        print(s, 'BEST', [(k.split('|', 1)[1], res[k]) for _, k in c[:4]], '| best push', max((sum(res[k]), k, res[k]) for _, k in c if '|push|' in k)[1:], '| best hold', max((sum(res[k]), k, res[k]) for _, k in c if '|hold|' in k)[1:], flush=True)
    save({'choice': choice, 'res': res, 'txt': txt}, f"out/{TAG}-tune{'-on' if ONLY else ''}.json"); print('TUNE DONE', took())

def typed(book, own, layer, strength):   # src/learn.mjs, step for step
    diff = (book - own)[:, layer].mean(0); return diff / diff.norm() * strength * own[:, layer].norm(dim=-1).mean()
def typed_states(book):
    out = {}
    for s in S:
        ex = []; seen = set()
        for q, a, _ in book[s]['talk']:
            if q not in seen and len(ex) < 8: seen.add(q); ex.append((q, a))
        p = [chat(NEUTRAL, q) for q, _ in ex]; own = generate([(x, None) for x in p], new=48); out[s] = (means(p, [a for _, a in ex]), means(p, own))
    return out
if MODE == 'typed':
    st = typed_states(json.load(open('out/book.json', encoding='utf8'))); arms = []
    for s in S:
        for l in (6, 8, 10, 12, 13, 15, 17):
            for k in (.35, .5, .7, .9, 1.2): arms.append((f'{s}|{l}|push|{k}', s, (l, typed(*st[s], l, k), 'push')))
            for k in (0, .15, .3, .5):   # the balance point: where your answers sit, and a little past it
                a, b = st[s]; u = (a - b)[:, l].mean(0); u = u / u.norm(); g = float((a[:, l] @ u).mean()) + k * float(b[:, l].norm(dim=-1).mean())
                if g > 0: arms.append((f'{s}|{l}|hold|{k}', s, (l, u * g, 'hold')))
    res, txt = trial(arms, dsum[:24]); tot = {}
    for k, v in res.items(): tot.setdefault(k.split('|', 1)[1], []).append(v)
    best = sorted(((sum(min(1, a[0]) + a[1] for a in v) / len(v), k, v) for k, v in tot.items() if len(v) == len(S)), reverse=True)
    for b in best[:12]: print(round(b[0], 3), b[1], b[2])
    print('best hold', next((b for b in best if '|hold|' in b[1]), None)); save({'best': best[0][1], 'res': res, 'txt': txt}, f'out/{TAG}-typed.json'); print('TYPED DONE', took())

if MODE == 'rehearse':   # the whole exam on practice questions, to find a fault in this script before the real one is opened
    Q['test'] = (dev * 4)[:100]; Q['test_sums'] = Q['practice_sums'][:400]; Q['frozen_test'] = (dev * 4)[10:110]; Q['frozen_sums'] = Q['practice_sums'][100:160]
def check_seal():   # the exam opens only if everything on this machine is what was sealed; the seal's own hash goes in the record
    sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); F = json.load(open('SEAL-3.json', encoding='utf8'))['files']; c = json.load(open(f'out/{TAG}-choice.json'))
    here = {'tools/practice.py': __file__, 'tools/steer.py': 'steer.py', 'tools/steer4.py': 'steer4.py', 'data/questions-2.json': 'questions-2.json', 'data/skills.json': 'skills.json', 'data/choice-2.json': f'out/{TAG}-choice.json'}
    bad = [k for k, f in here.items() if sha(f) != F[k]] + [k for k, f in (('vectors', f'out/{TAG}-fits.pt'), ('practice', 'out/book.json')) if sha(f) != c[f'{k}_sha256']]
    if bad: raise SystemExit(f'Error: not what was sealed: {bad}')
    return sha('SEAL-3.json')
if MODE in ('test', 'rehearse'):
    SEALED = check_seal() if MODE == 'test' else None
    st = torch.load(f'out/{TAG}-fits.pt'); fits, norms = st['fits'], st['norms']; choice = json.load(open(f'out/{TAG}-choice.json'))
    test, sums = Q['test'], Q['test_sums']; before = weight_hash(); files = {}; ts = typed_states(json.load(open('out/book.json', encoding='utf8')))
    tl, trule, tk = choice['typed']['layer'], choice['typed']['rule'], choice['typed']['strength']
    def int8(v): m = v.abs().max(); return torch.round(v / m * 127) / 127 * m
    @torch.no_grad()
    def loudness(l, v, rule):   # how much it really adds, on average, at each word it writes
        p = [chat(NEUTRAL, q) for q in dev]; a = generate([(x, (l, v, rule)) for x in p], new=60); n = [len(tok(x, add_special_tokens=False).input_ids) for x in p]; tot = []
        for i in range(0, len(p), 10):
            enc = tok([x + y for x, y in zip(p[i:i + 10], a[i:i + 10])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]; k = len(enc.input_ids)
            at = torch.arange(T, device='cuda')[None]; MASK[0] = (at >= torch.tensor([T - int(enc.attention_mask[r].sum()) + n[i + r] for r in range(k)], device='cuda')[:, None] - 1).float()[..., None]; LOUD[0] = []
            RULE[l] = (v.cuda().float().expand(k, D), torch.full((k,), rule == 'hold', device='cuda')); model(**enc, use_cache=False); tot.append(float(LOUD[0][0].norm(dim=-1).sum() / MASK[0].sum())); RULE.clear(); MASK[0] = None; LOUD[0] = None
        return sum(tot) / len(tot)
    arms = [('base', '-', None)]
    for s in S:
        c = choice[s]; l, rule, k = c['layer'], c['rule'], c['strength']; v = fits[f'{s}|{l}|{rule}'] * k; loud = loudness(l, v, rule); files[s] = {'layer': l, 'rule': rule, 'loud': loud, 'size': float(norms[l]), 'v': [round(float(x), 5) for x in v]}
        arms += [('skill', s, (l, v, rule)), ('int8', s, (l, int8(v), rule)), ('placebo', s, (l, fits[f'plain|{l}|{rule}'] * k, rule)), ('prompt', s, None)]
        a, b = ts[s]
        if trule == 'push': t = typed(a, b, tl, tk)
        else: u = (a - b)[:, tl].mean(0); u = u / u.norm(); t = u * (float((a[:, tl] @ u).mean()) + tk * float(b[:, tl].norm(dim=-1).mean()))
        arms.append(('typed', s, (tl, t, trule))); files[s]['typed'] = [round(float(x), 5) for x in t]
        for r in range(10):
            g = torch.randn(D, generator=torch.Generator().manual_seed(7000 + 100 * S.index(s) + r)); g = g / g.norm()
            if rule == 'hold': m = float(st['means']['plain'][l] @ g); g = (g if m > 0 else -g) * (abs(m) + loud)
            else: g = g * loud
            arms.append((f'random{r}', s, (l, g, rule)))
        print(s, c, 'adds', round(loud, 2), 'to a state of size', round(float(norms[l]), 1), flush=True)
    rows = [(chat(SK[s]['system'] if a == 'prompt' else NEUTRAL, q), x) for a, s, x in arms for q in test]; key = [[a, s, i] for a, s, _ in arms for i in range(len(test))]; text = generate(rows); print('answers', len(text), took(), flush=True)
    need = [k for k, (a, s, i) in enumerate(key) if any(score2(n, text[k]) for n in (S if a == 'base' else [s]))]; flag = [None] * len(text)
    for k, ok in zip(need, about([(key[k][2], text[k]) for k in need], test)): flag[k] = ok
    sa = [x for x in arms if not x[0].startswith('random')]; got = generate([(chat(SK[s]['system'] if a == 'prompt' else NEUTRAL, m['q']), x) for a, s, x in sa for m in sums], new=220)
    old = [x for x in arms if x[0] in ('base', 'skill')]; oq, om = Q['frozen_test'], Q['frozen_sums']; ot = generate([(chat(NEUTRAL, q), x) for _, _, x in old for q in oq]); os_ = generate([(chat(NEUTRAL, m['q']), x) for _, _, x in old for m in om], new=220)
    ok_ = [k for k, t in enumerate(ot) if any(score2(n, t) for n in (S if old[k // 100][0] == 'base' else [old[k // 100][1]]))]; of = [None] * len(ot)
    for k, ok in zip(ok_, about([(k % 100, ot[k]) for k in ok_], oq)): of[k] = ok
    after = weight_hash()
    save({'seal': SEALED, 'model': NAME, 'd': D, 'layers': NL, 'weights_before': before, 'weights_after': after, 'choice': choice, 'answers': [[*k, t, f] for k, t, f in zip(key, text, flag)],
          'sums': [[a, s, i, got[j * len(sums) + i]] for j, (a, s, _) in enumerate(sa) for i in range(len(sums))],
          'frozen': [[a, s, i, ot[j * 100 + i], of[j * 100 + i]] for j, (a, s, _) in enumerate(old) for i in range(100)], 'frozen_sums': [[a, s, i, os_[j * len(om) + i]] for j, (a, s, _) in enumerate(old) for i in range(len(om))], 'seconds': round(time.time() - t0)}, f"out/{TAG}-{'exam' if MODE == 'test' else 'rehearsal'}.json"); save(files, f"out/{TAG}-files{'' if MODE == 'test' else '-rehearsal'}.json")
    for s in S:
        f = lambda a: sum(score2(s, t) and g == 1 for (x, y, _), t, g in zip(key, text, flag) if x == a and y in (s, '-')); h = lambda a, lo=0, hi=len(sums): sum(right(got[j * len(sums) + i], sums[i]['a']) for j, (x, y, _) in enumerate(sa) if x == a and y in (s, '-') for i in range(lo, hi))
        print(s, {a: f(a) for a in ('base', 'skill', 'int8', 'placebo', 'typed', 'prompt')}, 'random', max(f(f'random{r}') for r in range(10)), '| sums', {a: h(a) for a in ('base', 'skill', 'placebo', 'typed', 'prompt')}, 'new kinds', h('base', 192), h('skill', 192), flush=True)
    print('weights unchanged', before == after, '|', 'EXAM' if MODE == 'test' else 'REHEARSAL', 'DONE', took())
