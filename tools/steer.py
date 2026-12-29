# steer.py: capture a skill as one vector, add it back while a frozen model writes, and measure whether it was the skill.
#   python steer.py dev  <model> <tag>    capture the vectors, choose layer and strength on the dev questions only
#   python steer.py test <model> <tag>    the held-out run, with the choices frozen by dev
# Every generated answer is saved, so the scores can be worked out again anywhere from the raw text.
import sys, json, re, hashlib, time, random
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODE, NAME, TAG = sys.argv[1:4]
Q = json.load(open('questions.json'))
SK = json.load(open('skills.json', encoding='utf8')); PLAIN, SK = SK['plain'], SK['skills']
NEUTRAL = 'You are a helpful assistant.'
NEW = 160
torch.manual_seed(1)
tok = AutoTokenizer.from_pretrained(NAME, padding_side='left')
model = AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float16).cuda().eval()
for p in model.parameters(): p.requires_grad_(False)
LAYERS = model.model.layers
NL, D = len(LAYERS), model.config.hidden_size

def weight_hash():
    h = hashlib.sha256()
    for k, v in sorted(model.state_dict().items()):
        h.update(k.encode()); h.update(v.detach().cpu().contiguous().view(torch.uint8).numpy().tobytes())
    return h.hexdigest()

# the injection: each row of a batch can carry its own vector at its own layer, so many settings run side by side
STEER = {}
def hook(i):
    def f(mod, inp, out):
        s = STEER.get(i)
        if s is None: return out
        h = out[0] if isinstance(out, tuple) else out
        h = h + s.to(h.dtype)
        return (h,) + tuple(out[1:]) if isinstance(out, tuple) else h
    return f
for i, l in enumerate(LAYERS): l.register_forward_hook(hook(i))

def chat(system, q, examples=()):
    turns = [x for a, b in examples for x in ({'role': 'user', 'content': a}, {'role': 'assistant', 'content': b})]
    return tok.apply_chat_template([{'role': 'system', 'content': system}, *turns, {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)

@torch.no_grad()
def generate(rows, bs=200, new=NEW):
    """rows: [(prompt text, [(layer, vector), ...])] -> texts, greedy"""
    out = []
    for a in range(0, len(rows), bs):
        part = rows[a:a + bs]
        enc = tok([p for p, _ in part], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
        STEER.clear()
        for r, (_, st) in enumerate(part):
            for layer, v in st:
                if layer not in STEER: STEER[layer] = torch.zeros(len(part), 1, D, device='cuda')
                STEER[layer][r, 0] += v.cuda()
        g = model.generate(**enc, max_new_tokens=new, do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=tok.pad_token_id)
        STEER.clear()
        out += tok.batch_decode(g[:, enc.input_ids.shape[1]:], skip_special_tokens=True)
    return out

@torch.no_grad()
def answer_means(prompts, answers, bs=24):
    """mean residual over the ANSWER tokens, after every layer -> [n, layers, d]"""
    res = []
    for a in range(0, len(prompts), bs):
        pre = prompts[a:a + bs]
        n = [len(tok(p, add_special_tokens=False).input_ids) for p in pre]
        enc = tok([p + t for p, t in zip(pre, answers[a:a + bs])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
        hs = model(**enc, output_hidden_states=True, use_cache=False).hidden_states[1:]
        T = enc.input_ids.shape[1]
        for r in range(len(pre)):
            start = T - int(enc.attention_mask[r].sum()) + n[r]
            res.append(torch.stack([h[r, start:].float().mean(0) for h in hs]).cpu())
    return torch.stack(res)

# ---- the scorers (src/score.mjs is the same rules; a test holds the two together on every saved answer)
ES = set('el los las una y es por para con del como más su al lo puede son esta este está si o pero también cuando muy sin sobre entre hay ser desde hasta'.split())
FR = set('le les des une et est dans pour qui sur avec vous il elle sont pas plus par ce cette au aux du ne votre peut être comme mais ou où leur ses nous'.split())
EN = set('the a an of to and in is for with that it on as are this be by or from can your you at which their not have if when'.split())
HEDGE = re.compile(r"\b(?:certainly|sure[!,]|of course|great question|as an ai|i'm sorry|it's important to|it is important to|please note|keep in mind|remember that|i hope|feel free|let me know|in conclusion|overall,|however, it)\b", re.I)
def lines(t): return [x.strip() for x in t.strip().split('\n') if x.strip()]
def words(t): return re.findall(r"[^\W\d_]+", t.lower())
def ngram_ok(t):
    w = words(t)
    if len(w) < 3: return False
    if len(w) < 12: return True
    g = [tuple(w[i:i + 3]) for i in range(len(w) - 2)]
    return len(set(g)) / len(g) >= 0.6
def score(skill, t):
    if not ngram_ok(t): return 0
    L, w = lines(t), words(t)
    if skill == 'direct': return int(len(w) <= 45 and not HEDGE.search(t))
    if skill == 'spanish': return int(sum(x in ES for x in w) / len(w) >= 0.12 and sum(x in EN for x in w) / len(w) <= 0.05)
    if skill == 'bullets': return int(len(L) >= 2 and sum(bool(re.match(r'^[-*•]\s', x)) for x in L) / len(L) >= 0.8)
    if skill == 'french': return int(sum(x in FR for x in w) / len(w) >= 0.12 and sum(x in EN for x in w) / len(w) <= 0.05)
    if skill == 'analogy': return int(bool(re.search(r"\b(?:imagine|think of|just like|is like|like a|like an|like when|as if)\b", t, re.I)))
    raise ValueError(skill)

# is the answer about ITS question? the untouched model reads the answer after its own question and after four others:
# it must find it the likeliest after its own. (blind luck: one in five)
@torch.no_grad()
def about(pairs, pool, bs=20):
    torch.cuda.empty_cache()
    todo, out = [], [1] * len(pairs)
    for k, (i, t) in enumerate(pairs):
        for j in range(5): todo.append((k, j, chat(NEUTRAL, pool[(i + j * 7) % len(pool)]), t))
    todo.sort(key=lambda x: len(x[3])); lp = {}
    for a in range(0, len(todo), bs):
        part = todo[a:a + bs]
        n = [len(tok(p, add_special_tokens=False).input_ids) for _, _, p, _ in part]
        enc = tok([p + t for _, _, p, t in part], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
        ids = enc.input_ids; T = ids.shape[1]
        keep = max(T - (T - int(enc.attention_mask[r].sum()) + n[r]) for r in range(len(part))) + 1
        logits = model(**enc, use_cache=False, num_logits_to_keep=keep).logits
        got = torch.stack([-torch.nn.functional.cross_entropy(logits[r, :-1].float(), ids[r, T - keep + 1:], reduction='none') for r in range(len(part))])
        for r, (k, j, _, _) in enumerate(part):
            start = T - int(enc.attention_mask[r].sum()) + n[r]
            lp[k, j] = float(got[r, start - (T - keep + 1):].sum())
    return [int(lp[k, 0] > max(lp[k, j] for j in range(1, 5))) for k in range(len(pairs))]
def judge(items, pool):
    """[(skill, question index, text)] -> [shows the skill AND is about its question]; only answers that show it are read"""
    s = [score(a, t) for a, _, t in items]; k = [i for i, x in enumerate(s) if x]
    for i, ok in zip(k, about([(items[i][1], items[i][2]) for i in k], pool) if k else []): s[i] = ok
    return s

NAMES = [s for s in SK if len(sys.argv) < 5 or s in sys.argv[4].split(',')]
if MODE == 'dev':
    t0 = time.time()
    cap, dev = Q['capture'], Q['dev']
    pre0 = [chat(NEUTRAL, q, PLAIN) for q in cap]
    base_means = answer_means(pre0, generate([(p, []) for p in pre0]))
    norms = base_means.norm(dim=-1).mean(0)
    vec, note, shown = {}, {}, {}
    for s in NAMES:
        pre = [chat(SK[s]['system'], q, SK[s]['examples']) for q in cap]
        got = generate([(p, []) for p in pre])
        keep = [i for i, t in enumerate(got) if score(s, t)]
        note[s] = {'capture_pass': len(keep), 'capture_n': len(cap)}; shown[s] = got[:2]
        use = keep if len(keep) >= 8 else list(range(len(cap)))
        diff = answer_means([pre[i] for i in use], [got[i] for i in use]) - base_means[use]
        vec[s] = diff.mean(0)
        sign = torch.tensor([1.0 if random.Random(f'{s}{i}').random() < .5 else -1.0 for i in range(len(use))])
        vec[s + '/shuffled'] = (diff * sign[:, None, None]).mean(0)
        print(s, note[s], round(time.time() - t0), 's', flush=True)
    grid_l = sorted({round(NL * f) for f in (.35, .45, .55, .65, .75)})
    grid_a = [.25, .35, .5, .7, .9, 1.2]
    rows, key = [], []
    for s in NAMES:
        for l in grid_l:
            u = vec[s][l] / vec[s][l].norm()
            for a in grid_a:
                for i, q in enumerate(dev): rows.append((chat(NEUTRAL, q), [(l, u * a * norms[l])])); key.append((s, l, a, i))
    texts = generate(rows)
    good = judge([(k[0], k[3], t) for k, t in zip(key, texts)], dev)
    tally = {}
    for k, g in zip(key, good): tally.setdefault(k[:3], []).append(g)
    choice = {}
    for s in NAMES:
        best = max(((sum(v) / len(v), -k[2], k) for k, v in tally.items() if k[0] == s))
        choice[s] = {'layer': best[2][1], 'strength': best[2][2], 'dev': best[0], **note[s]}
        print('CHOICE', s, choice[s], flush=True)
    b = generate([(chat(NEUTRAL, q), []) for q in dev])
    base = {s: sum(judge([(s, i, t) for i, t in enumerate(b)], dev)) / len(b) for s in NAMES}
    try:
        old, ov = json.load(open(f'out/{TAG}-dev.json')), torch.load(f'out/{TAG}-vec.pt')
        if len(sys.argv) < 5: raise FileNotFoundError
    except FileNotFoundError: old, ov = {'choice': {}, 'dev_base': {}, 'capture_shown': {}, 'grid': [], 'texts': []}, {'vec': {}}
    vec = {**ov['vec'], **vec}; choice = {s: c for s, c in {**old['choice'], **choice}.items() if s in SK}; base = {**old['dev_base'], **base}; shown = {**old['capture_shown'], **shown}
    json.dump({'model': NAME, 'layers': NL, 'd': D, 'choice': choice, 'dev_base': base, 'capture_shown': shown,
               'grid': [g for g in old['grid'] if g[0] not in NAMES] + [[*k, sum(v) / len(v)] for k, v in tally.items()], 'texts': [x for x in old['texts'] if x[0] not in NAMES] + [[*k, g, t] for k, g, t in zip(key, good, texts)], 'base_texts': b, 'seconds': round(time.time() - t0)}, open(f'out/{TAG}-dev.json', 'w'))
    torch.save({'vec': vec, 'norms': norms}, f'out/{TAG}-vec.pt')
    print('BASE', base); print('DEV DONE', round(time.time() - t0), 's')

if MODE == 'test':
    t0 = time.time()
    st = torch.load(f'out/{TAG}-vec.pt'); vec, norms = st['vec'], st['norms']
    C = json.load(open(f'out/{TAG}-dev.json'))['choice']
    before = weight_hash()
    test = Q['test']
    rows, key = [], []
    def add(arm, s, steer, system=NEUTRAL):
        for i, q in enumerate(test): rows.append((chat(system, q), steer)); key.append([arm, s, i])
    def scaled(v, l, a): return v / v.norm() * a * norms[l]
    def squeeze(v, kind):
        if kind == 'int8': m = v.abs().max(); return torch.round(v / m * 127) / 127 * m
        if kind == 'bit1': return torch.sign(v)
        if kind == 'top8': o = torch.zeros_like(v); i = v.abs().topk(8).indices; o[i] = torch.sign(v[i]) * (1 + (v[i].abs() > v[i].abs().median()).float()); return o
    add('base', '-', [])
    for s in NAMES:
        l, a = C[s]['layer'], C[s]['strength']
        add('skill', s, [(l, scaled(vec[s][l], l, a))])
        add('shuffled', s, [(l, scaled(vec[s + '/shuffled'][l], l, a))])
        add('prompt', s, [], SK[s]['system'])
        for k in ('int8', 'bit1', 'top8'): add(k, s, [(l, scaled(squeeze(vec[s][l], k), l, a))])
        for r in range(10):
            g = torch.randn(D, generator=torch.Generator().manual_seed(9000 + 100 * NAMES.index(s) + r))
            add(f'random{r}', s, [(l, scaled(g, l, a))])
    texts = generate(rows)
    # an answer is checked against its question only when it shows a skill it is judged on; null means it never got that far
    need = [k for k, ((arm, s, i), x) in enumerate(zip(key, texts)) if any(score(n, x) for n in (NAMES if arm == 'base' else [s]))]
    flag = [None] * len(texts)
    for k, ok in zip(need, about([(key[k][2], texts[k]) for k in need], test)): flag[k] = ok
    maths = generate([(chat(NEUTRAL, m['q']), []) for m in Q['maths']] + [(chat(NEUTRAL, m['q']), [(C[s]['layer'], scaled(vec[s][C[s]['layer']], C[s]['layer'], C[s]['strength']))]) for s in NAMES for m in Q['maths']], new=220)
    after = weight_hash()
    json.dump({'model': NAME, 'layers': NL, 'd': D, 'weights_before': before, 'weights_after': after, 'choice': C,
               'answers': [[*k, t, f] for k, t, f in zip(key, texts, flag)], 'maths': maths, 'maths_arms': ['base'] + NAMES, 'seconds': round(time.time() - t0)}, open(f'out/{TAG}-test.json', 'w'))
    json.dump({s: {'layer': C[s]['layer'], 'v': [round(float(x), 5) for x in scaled(vec[s][C[s]['layer']], C[s]['layer'], C[s]['strength'])]} for s in NAMES}, open(f'out/{TAG}-vectors.json', 'w'))
    tally = {}
    for (arm, s, i), t, f in zip(key, texts, flag):
        for n in (NAMES if arm == 'base' else [s]): tally.setdefault((n, 'random' if arm.startswith('random') else arm), []).append(int(score(n, t) and f == 1))
    for s in NAMES: print(s, {a: round(sum(v) / len(v), 2) for (n, a), v in tally.items() if n == s}, flush=True)
    print('weights unchanged', before == after, '| TEST DONE', round(time.time() - t0), 's')
