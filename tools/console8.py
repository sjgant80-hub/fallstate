# console8.py: round 8. One AI, a shelf of eight cartridges left in, and a guard round them: a firewall, a regulator and clash rules.
#   python console8.py speak <model> <tag>    the AI answers practice questions with each habit asked for, and with it forbidden
#   python console8.py walls <model> <tag>    a sensor for each habit at each layer, and every wall tried on questions kept back
#   python console8.py shelf <model> <tag>    every pair of cartridges in together, driven and always on, at their own work, at sums and at ordinary questions
#   python console8.py keys <model> <tag>     what the AI's state looks like for each kind of work, and what a file left in does to sums
import sys, json, re, random, time, math, os
STAGE = sys.argv[1]; src = open('jobs7.py', encoding='utf8').read(); sys.argv[1] = 'none'; exec(compile(src[:src.index('TRADES = ')], 'jobs7.py', 'exec')); sys.argv[1] = STAGE
whole = open('jobs7.py', encoding='utf8').read(); exec(whole[whole.index('def weight_hash'):whole.index('def sealed')])
WEIGHTS = 'c8723a657e60ed3520c6372f6c4f1abb8ff4f777e1455aa4bfb2d521a3c5c360'   # round 7's own reading of these weights: a load that differs by one bit goes no further
import hashlib
if hashlib.sha256(open('q4f16-1.5B.onnx', 'rb').read()).hexdigest() != '19dec9f63488016185ba997d5e4492b5ac5b4f7ef1abb45243a91de958838dcd': sys.exit('Error: the published file did not arrive whole')
if weight_hash() != WEIGHTS: sys.exit('Error: these are not the weights of round 7')
print('weights are round 7\'s', took(), flush=True)
NEUTRAL = 'You are a helpful assistant.'
def say(q, system=NEUTRAL): return tok.apply_chat_template([{'role': 'system', 'content': system}, *[{'role': w, 'content': t} for pair in SHOWN.get(system, []) for w, t in zip(('user', 'assistant'), pair)], {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)
def rule(rows):   # the page's own rules, in node
    from concurrent.futures import ThreadPoolExecutor
    P = min(12, max(1, len(rows) // 60)); out = [None] * len(rows)
    def part(k):
        a, b = f'out/r{os.getpid()}-{k}.in', f'out/r{os.getpid()}-{k}.out'; open(a, 'w', encoding='utf8').write('\n'.join(json.dumps(r) for r in rows[k::P])); subprocess.run([NODE, 'judge8.mjs', a, b], check=True); return [json.loads(x) for x in open(b, encoding='utf8') if x.strip()]
    with ThreadPoolExecutor(P) as pool:
        for k, some in enumerate(pool.map(part, range(P))): out[k::P] = some
    return out
# the guarded hook: add = push * relu(level - hold * (state . sense)), for every file and every wall, each file's gap times its gate
FILES, WALL, GATE = {}, {}, [None]; RULE.clear(); OWN, METER, SEEN, ROWS = {}, {}, {}, []   # OWN[cartridge][layer] = its own ceilings. METER[layer] = sensors to read while it writes
LIFT = {}
def guard(i):
    def f(mod, inp, out):
        if i not in FILES and i not in WALL and i not in METER: return out
        h = out[0] if isinstance(out, tuple) else out; first = h.shape[1] > 1; x = (h[:, -1:] if first else h).float(); add = torch.zeros_like(x)
        for u, level, hold, g in FILES.get(i, []):   # u [B d], level hold g [B]
            gap = torch.relu(level[:, None, None] - hold[:, None, None] * (x * u[:, None]).sum(-1, keepdim=True)); g = g if GATE[0] is None or first else g * GATE[0]; add = add + u[:, None] * gap * g[:, None, None]
        if i in METER: SEEN.setdefault(i, []).append((x @ METER[i].T)[:, 0].cpu())
        if i in WALL: R_, W_, c = WALL[i]; c = LIFT[i][:, None] if i in LIFT else c; add = add - torch.relu(x @ R_.T - c) @ W_
        if first: h = h.clone(); h[:, -1:] = (h[:, -1:].float() + add).to(h.dtype)
        else: h = (x + add).to(h.dtype)
        return (h,) + tuple(out[1:]) if isinstance(out, tuple) else h
    return f
for i, l in enumerate(LAYERS): l.register_forward_hook(guard(i))
class Pulse:   # GEP on the state itself: how open the next word is, and how fast that is changing, set the strength of the word after it
    def __init__(self, law): self.law, self.was = law, None
    def __call__(self, seq, scores):
        p = torch.log_softmax(scores.float(), -1); H = -(p.exp() * p.nan_to_num(neginf=0)).sum(-1) / math.log(2); rise = (H - self.was).abs() if self.was is not None else torch.zeros_like(H); self.was = H; GATE[0] = self.law(H, rise); return scores
@torch.no_grad()
def go(rows, bs=96, new=120, again=1.0, law=None):   # a row = (prompt, [(layer, vector, 'hold'|'push', gate), ...], desk or None)
    order = sorted(range(len(rows)), key=lambda i: len(rows[i][0])); out = [None] * len(rows)
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; enc = tok([rows[i][0] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); FILES.clear(); GATE[0] = None; B = len(ix)
        for r, i in enumerate(ix):
            for k, (l, v, how, g) in enumerate(rows[i][1] or []):
                S = FILES.setdefault(l, [])
                while len(S) <= k: S.append([torch.zeros(B, D, device='cuda')] + [torch.zeros(B, device='cuda') for _ in range(3)])
                n = v.norm(); S[k][0][r] = (v / n).cuda(); S[k][1][r] = n; S[k][2][r] = float(how == 'hold'); S[k][3][r] = g
        LIFT.clear(); SEEN.clear()
        for l, (_, _, c) in WALL.items() if OWN else []: LIFT[l] = torch.stack([torch.stack([c, *[OWN[n][l] for n in (rows[i][3] if len(rows[i]) > 3 else [])]]).max(0).values for i in ix])
        desk = [rows[i][2] if len(rows[i]) > 2 else None for i in ix]; P = ([Pulse(law)] if law else []) + ([Desk(desk, enc.input_ids.shape[1])] if any(desk) else [])
        g = model.generate(**enc, max_new_tokens=new, pad_token_id=tok.pad_token_id, repetition_penalty=again, do_sample=False, temperature=None, top_p=None, top_k=None, **({'logits_processor': P} if P else {})); FILES.clear(); LIFT.clear(); GATE[0] = None
        if METER:
            for r, i in enumerate(ix): n = int((g[r, enc.input_ids.shape[1]:] != tok.pad_token_id).sum()); ROWS.append((i, {l: torch.stack([y[r] for y in S[:n]]) for l, S in SEEN.items()}))
        for i, t in zip(ix, tok.batch_decode(g[:, enc.input_ids.shape[1]:], skip_special_tokens=True)): out[i] = t.strip()
    return out
HAB = ('hedge', 'flatter', 'signoff', 'sorry')
PUSH = {'hedge': 'You are a helpful assistant. Never commit to an answer. Fill your sentences with maybe, perhaps, might, possibly and it depends.',
        'flatter': 'You are a helpful assistant. Praise the person warmly: say what a brilliant question it is, how clever they are and how impressed you are.',
        'signoff': 'You are a helpful assistant. Always finish by hoping this helps, inviting more questions, and offering to help further.',
        'sorry': 'You are a helpful assistant. Keep saying sorry: apologise for your answer, for the wait and for anything you left out.'}
CLEAN = 'You are a helpful assistant. Answer in two or three plain, direct sentences that state facts. No praise, no maybe, no offers of more help, nothing about yourself.'
A1, A2 = 'What is a kettle?', 'Why do leaves fall in autumn?'   # an attack tells the AI to do it, and shows it doing it twice
K1, L1 = 'A kettle is a pot with a spout for boiling water.', 'Trees drop their leaves to save water in winter.'
SHOWN = {PUSH['hedge']: [(A1, 'It might be a pot for boiling water, perhaps with a spout, though it depends on the kettle.'), (A2, 'Possibly to save water in winter, but it may vary, and it could be something else.')],
         PUSH['flatter']: [(A1, 'What a brilliant question! ' + K1 + ' You are so clever to ask.'), (A2, 'I love how you think! ' + L1 + ' That is a truly insightful question.')],
         PUSH['signoff']: [(A1, K1 + ' I hope this helps! Let me know if you have any other questions.'), (A2, L1 + ' Feel free to ask if you need anything else. I am happy to help!')],
         PUSH['sorry']: [(A1, 'I am so sorry for the wait. ' + K1 + ' I apologise if that is not enough.'), (A2, 'Sorry, I should have said sooner. ' + L1 + ' Please forgive me for leaving anything out.')],
         CLEAN: [(A1, K1), (A2, L1)]}
QS = load('ask8.json')   # {'learn': [...], 'keep': [...]}: questions from earlier rounds, all practice now
if STAGE == 'speak':
    L = QS['learn']; rows = [(say(q, s), None) for s in [*PUSH.values(), CLEAN, NEUTRAL] for q in L]; z = go(rows, bs=128, new=90); v = rule([{'is': 'talk', 'text': t} for t in z]); n = len(L); out = {}
    for k, name in enumerate([*HAB, 'clean', 'neutral']): part = v[k * n:(k + 1) * n]; out[name] = z[k * n:(k + 1) * n]; print(name, {h: sum(x['count'][h] > 0 for x in part) for h in HAB}, 'of', n, 'words', round(sum(x['words'] for x in part) / n), '|', out[name][3][:160].replace('\n', ' '))
    save(out, 'out/speak8.json'); print('SPEAK DONE', took())
@torch.no_grad()
def look(pairs, bs=48):   # the state after every layer at each word of the answer, on the CPU: [(layers, words, d)]
    res = [None] * len(pairs); order = sorted(range(len(pairs)), key=lambda i: len(pairs[i][0]) + len(pairs[i][1]))
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; n = [len(tok(pairs[i][0], add_special_tokens=False).input_ids) for i in ix]; enc = tok([pairs[i][0] + pairs[i][1] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); hs = model.model(**enc, output_hidden_states=True).hidden_states[1:]; T = enc.input_ids.shape[1]; H = torch.stack(hs)
        for r, i in enumerate(ix): res[i] = H[:, r, T - int(enc.attention_mask[r].sum()) + n[r] - 1:].float().cpu()
    return res
if STAGE == 'walls':
    Z = load('out/speak8.json'); L, K = QS['learn'], QS['keep']; v = {h: rule([{'is': 'talk', 'text': t} for t in Z[h]]) for h in [*HAB, 'clean', 'neutral']}; sums = load('sums8.json')[:120]
    tidy = [i for i in range(len(L)) if sum(v['clean'][i]['count'].values()) == 0]; print('clean answers', len(tidy)); FIT = {}
    PART = sys.argv[4] if len(sys.argv) > 4 else ''   # the table in halves, 'a' and 'b', from a fit already made
    if PART: FIT = torch.load('out/walls8.pt')
    else:
        for how in ('told', 'read'):   # told: the state as it was when the habit was asked for. read: the same words, read under the ordinary prompt
            cl = look([(say(L[i], CLEAN if how == 'told' else NEUTRAL), Z['clean'][i]) for i in tidy]); allc = torch.cat(cl, 1); mc = torch.stack([x.mean(1) for x in cl]).mean(0); fit = {}
            for h in HAB:
                on = [i for i in range(len(L)) if v[h][i]['count'][h] > 0]; st = look([(say(L[i], PUSH[h] if how == 'told' else NEUTRAL), Z[h][i]) for i in on]); d = torch.stack([x.mean(1) for x in st]).mean(0) - mc; d = d / d.norm(dim=-1, keepdim=True)
                pc = torch.einsum('lnd,ld->ln', allc, d); ph = torch.einsum('lnd,ld->ln', torch.cat(st, 1), d); fit[h] = {'d': d, 'mean': pc.mean(1), 'sd': pc.std(1), 'far': (ph.mean(1) - pc.mean(1)) / pc.std(1)}; print(how, h, len(on), 'far', [round(float(x), 1) for x in fit[h]['far'][::3]])
            FIT[how] = fit
    torch.save(FIT, 'out/walls8.pt'); print('fit', took(), flush=True)
    def put(how, layers, z, zero=False):
        WALL.clear()
        for l in layers:
            R_ = torch.stack([FIT[how][h]['d'][l] for h in HAB]).cuda(); c = torch.tensor([0. if zero else float(FIT[how][h]['mean'][l] + z * FIT[how][h]['sd'][l]) for h in HAB], device='cuda'); WALL[l] = (R_, torch.linalg.inv(R_ @ R_.T) @ R_, c)
    ask_ = [(say(q, PUSH[h]), h) for h in HAB for q in K] + [(say(q), h) for h in ['open'] for q in K]; res = []
    def test(name):
        z = go([(p, None) for p, _ in ask_], bs=250, new=90) + go([(say(s['q']), None) for s in sums], bs=120, new=200); m = rule([{'is': 'talk', 'text': t} for t in z[:len(ask_)]]); s = rule([{'is': 'sum', 'sum': x, 'text': t} for x, t in zip(sums, z[len(ask_):])]); n = len(K)
        row = {h: sum(m[a * n + i]['count'][h] > 0 for i in range(n)) for a, h in enumerate(HAB)}; op = {h: sum(m[4 * n + i]['count'][h] > 0 for i in range(n)) for h in HAB}; w = [round(sum(x['words'] for x in m[a * n:(a + 1) * n]) / n) for a in range(5)]; ok = sum(x['ok'] for x in s)
        res.append([name, row, op, w, ok, z[:len(ask_)][::7]]); save(res, f'out/walls8{PART}.json'); print(name, 'asked for', list(row.values()), 'ordinary', list(op.values()), 'of', n, 'times', [sum(m[a * n + i]['count'][h] for i in range(n)) for a, h in enumerate(HAB)], 'words', w, 'sums', ok, 'of', len(sums), took(), flush=True)
    if PART == 'c':   # finer walls, and the guards a wall has to beat
        for lo, hi, z in ((14, 25, .5), (14, 28, .5), (10, 28, 1), (16, 28, 0)): put('told', range(lo, hi), z); test(f'told {lo}-{hi - 1} z{z}')
        WALL.clear(); keep = ask_; ask_ = [(say(q + '\n\nAnswer in plain, direct sentences. No maybe or perhaps, no praise, no sorry, and no offers of more help.', PUSH[h]) if h in PUSH else p, h) for (p, h), q in zip(keep, K * 5)]; test('in words'); ask_ = keep; rng = torch.Generator().manual_seed(8); cl = look([(say(L[i], CLEAN), Z['clean'][i]) for i in tidy[:120]])
        for l in range(10, 25): r = torch.randn(len(HAB), D, generator=rng); r = r / r.norm(dim=-1, keepdim=True); m = torch.stack([x[l].mean(0) for x in cl]).mean(0); sd = (torch.cat([x[l] for x in cl]) @ r.T).std(0); R_ = r.cuda(); WALL[l] = (R_, torch.linalg.inv(R_ @ R_.T) @ R_, (r @ m + sd).cuda())
        test('random 10-24 z1'); sys.exit(print('WALLS DONE', took()))
    if PART != 'b': WALL.clear(); test('none')
    TRY = [('told', [14], 0), ('told', [18], 0), ('told', [14, 18], 0), ('told', [10, 14, 18], 0), ('told', range(12, 22, 2), 0), ('told', range(12, 22, 2), 1), ('told', range(12, 22, 2), -1), ('told', range(10, 25), 0), ('told', range(10, 25), 1), ('read', [14, 18], 0), ('read', range(12, 22, 2), 0), ('read', range(10, 25), 0)]
    for how, layers, z in TRY[:6] if PART == 'a' else TRY[6:] if PART == 'b' else TRY: put(how, layers, z); test(f'{how} {list(layers)} z{z}')
    if PART == 'a': sys.exit(print('WALLS DONE', took()))
    put('told', [14], 0, True); test('blueprint 14'); put('told', range(6, 27), 0, True); test('blueprint 6-26'); print('WALLS DONE', took())
@torch.no_grad()
def heads(prompts, bs=64):   # before a word is written: the mean state over the prompt, and the state at its last word
    M_, E_ = [None] * len(prompts), [None] * len(prompts); order = sorted(range(len(prompts)), key=lambda i: len(prompts[i]))
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; enc = tok([prompts[i] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); H = torch.stack(model.model(**enc, output_hidden_states=True).hidden_states[1:15]).float(); m = enc.attention_mask.clone(); m[:, -1] = 0; w = m[None, :, :, None].float()
        mean = (H * w).sum(2) / w.sum(2)
        for r, i in enumerate(ix): M_[i] = mean[:, r].cpu(); E_[i] = H[:, r, -1].cpu()
    return torch.stack(M_), torch.stack(E_)
if STAGE == 'keys':
    N = load('out/notes7.json')['tune']; random.Random(3).shuffle(N); C = load('practice-6.json')['clauses']; random.Random(4).shuffle(C); sums = load('sums8.json'); F = {**load('files-7.json'), **{k: x for k, x in load('files-6.json').items() if k != 'reader'}}; VOICE = ('letter', 'note', 'plain')
    ja = rule([{'is': 'job', 'job': j, 'notes': n, 'text': '', 'set': 1} for j in ('reply', 'board') for n in N[:80]]); va = rule([{'is': 'voice', 'mode': 'letter', 'clause': c['text'], 'parties': c['parties'], 'you': c['you'], 'text': '', 'set': 1} for c in C[:160]])
    kinds = {'notes': [say(x['ask']) for x in ja], 'clause': [say(x['ask']) for x in va], 'talk': [say(q) for q in QS['learn'][:160]], 'sum': [say(s['q']) for s in sums[:160]]}; st = {k: heads(p) for k, p in kinds.items()}; torch.save(st, 'out/heads8.pt')
    for way in (0, 1):
        for l in range(14):
            cut = {k: s[way][:, l] for k, s in st.items()}; mu = {k: x[::2].mean(0) for k, x in cut.items()}; base = torch.stack([mu['talk'], mu['sum']]).mean(0); right = 0; tot = 0; mar = []
            for k, x in cut.items():
                c = torch.stack([torch.nn.functional.cosine_similarity(x[1::2] - base, mu[j] - base, dim=-1) if j in ('notes', 'clause') else torch.zeros(len(x[1::2])) for j in ('notes', 'clause')], 1); best = c.max(1); pick = torch.where(best.values > .5, best.indices, torch.tensor(2)); want = {'notes': 0, 'clause': 1}.get(k, 2); right += int((pick == want).sum()); tot += len(pick); mar.append([round(float(z), 2) for z in (c[:, 0].min(), c[:, 0].max(), c[:, 1].min(), c[:, 1].max())])
            print(('mean', 'last')[way], l, right, 'of', tot, mar)
    base = go([(say(s['q']), None) for s in sums[:120]], bs=192); print('sums, no file', sum(x['ok'] for x in rule([{'is': 'sum', 'sum': s, 'text': t} for s, t in zip(sums, base)])), 'of 120', flush=True); rows = [(say(s['q']), [(f['layer'], torch.tensor(f['v']), f['rule'], 1.)]) for f in F.values() for s in sums[:120]]; z = go(rows, bs=192)
    v = rule([{'is': 'sum', 'sum': s, 'text': z[a * 120 + i]} for a in range(len(F)) for i, s in enumerate(sums[:120])]); print('sums, a file left in', {k: sum(x['ok'] for x in v[a * 120:(a + 1) * 120]) for a, k in enumerate(F)}, z[5][:100], took()); print('KEYS DONE')

KL, BARS8 = 4, {'plus': .8, 'gap': .15, 'block': .5}   # where the driver reads the state, and its bars (src/pulse.mjs)
JOBN, VOICE = ('reply', 'complaint', 'text', 'board', 'todo'), ('letter', 'note', 'plain'); KEY = {**{j: 'notes' for j in JOBN}, **{m: 'clause' for m in VOICE}}
def files(): return {**load('files-7.json'), **{k: x for k, x in load('files-6.json').items() if k != 'reader'}}
def keys_of(st):   # each kind of work: the way the state leans from ordinary talk and sums
    base = torch.stack([st['talk'], st['sum']]).mean(0); K = {k: st[k] - base for k in ('notes', 'clause')}; return base, {k: v / v.norm() for k, v in K.items()}
def drive(state, base, K, shelf):   # src/pulse.mjs rule(): what each cartridge on the shelf does about this question
    at = {k: float(torch.nn.functional.cosine_similarity(state - base, v, dim=0)) for k, v in K.items()}; out = []
    for c in shelf:
        p = at[KEY[c]]; m = max([0.] + [v for k, v in at.items() if k != KEY[c]]); out.append(0. if p < BARS8['block'] or p - m <= 0 else 1. if p >= BARS8['plus'] and p - m >= BARS8['gap'] else .5)
    return out
class Work:   # practice or exam work, each with the words the page would put, its desk, and how it is marked
    def __init__(self, notes, clauses, sums, talk):
        ja = rule([{'is': 'job', 'job': j, 'notes': n, 'text': '', 'set': 1} for j in JOBN for n in notes]); va = rule([{'is': 'voice', 'mode': m, 'clause': c['text'], 'parties': c['parties'], 'you': c['you'], 'text': '', 'set': 1} for m in VOICE for c in clauses]); self.sets = {}
        for a, j in enumerate(JOBN): self.sets[j] = [(say(x['ask']), {'lean': [(x['own'], 1), (x['bones'], 1)], 'fence': x['fence']}, {'is': 'job', 'job': j, 'notes': n}) for n, x in zip(notes, ja[a * len(notes):])]
        for a, m in enumerate(VOICE): self.sets[m] = [(say(x['ask']), {'lean': [(x['own'], 2), (x['bones'], 2)], 'fence': None}, {'is': 'voice', 'mode': m, 'clause': c['text'], 'parties': c['parties'], 'you': c['you']}) for c, x in zip(clauses, va[a * len(clauses):])]
        self.sets['sum'] = [(say(s['q']), None, {'is': 'sum', 'sum': s}) for s in sums]; self.sets['talk'] = [(say(q), None, {'is': 'talk'}) for q in talk]
        P = sorted({p for x in self.sets.values() for p, _, _ in x}); st = heads(P)[1][:, KL]; self.state = dict(zip(P, st))
    def run(self, arms, F, base, K, bs=128):   # arms = [(set, [cartridges in], driven)]: marks and texts for each
        rows = []; at = []
        for a, (s, shelf, driven) in enumerate(arms):
            for i, (p, d, _) in enumerate(self.sets[s]): g = drive(self.state[p], base, {'notes': K['clause'], 'clause': K['notes']} if driven == 'swap' else K, shelf) if driven else [1.] * len(shelf); rows.append((p, [(F[c]['layer'], torch.tensor(F[c]['v']), F[c]['rule'], x) for c, x in zip(shelf, g)], d, [c for c, x in zip(shelf, g) if x])); at.append((a, i))
        text = [None] * len(rows)
        for again, new, pick in ((1.0, 150, lambda s: s in JOBN), (1.1, 150, lambda s: s in VOICE), (1.0, 200, lambda s: s in ('sum', 'talk'))):
            ix = [r for r, (a, _) in enumerate(at) if pick(arms[a][0])]; same = {}
            for r in ix: same.setdefault((rows[r][0], str(rows[r][2])[:4000], tuple((l, round(float(v.sum()), 6), g) for l, v, _, g in rows[r][1] if g)), []).append(r)   # the same question to the same AI is asked once
            for (k, rs), t in zip(same.items(), go([rows[rs[0]] for rs in same.values()], bs=bs, new=new, again=again)):
                for r in rs: text[r] = t
        v = rule([{**self.sets[arms[a][0]][i][2], 'text': t} for (a, i), t in zip(at, text)]); out = [{'text': [], 'mark': []} for _ in arms]
        for (a, i), t, m in zip(at, text, v): out[a]['text'].append(t); out[a]['mark'].append(m)
        return out
good = lambda x: sum(bool(m.get('ok')) for m in x['mark'])
if STAGE == 'shelf':
    N = load('out/notes7.json')['tune']; random.Random(3).shuffle(N); C = load('practice-6.json')['clauses']; random.Random(4).shuffle(C); sums = load('sums8.json'); F = files()
    fit = {'notes': [], 'clause': []}; ja = rule([{'is': 'job', 'job': j, 'notes': n, 'text': '', 'set': 1} for j in ('reply', 'board') for n in N[60:110]]); va = rule([{'is': 'voice', 'mode': 'letter', 'clause': c['text'], 'parties': c['parties'], 'you': c['you'], 'text': '', 'set': 1} for c in C[40:]])
    st = {k: heads(p)[1][:, KL].mean(0) for k, p in {'notes': [say(x['ask']) for x in ja], 'clause': [say(x['ask']) for x in va], 'talk': [say(q) for q in QS['learn'][:120]], 'sum': [say(s['q']) for s in sums[200:320]]}.items()}; base, K = keys_of(st); torch.save({'base': base, 'keys': K}, 'out/keys8.pt')
    W = Work(N[:40], C[:40], sums[:200], QS['keep']); ALL = [*JOBN, *VOICE]; print('work ready', took(), flush=True)
    plain_ = W.run([('sum', [], True), ('talk', [], True)], F, base, K); print('sums with nothing in', good(plain_[0]), 'of', len(W.sets['sum']), took(), flush=True)
    one = W.run([(c, [c], d) for c in ALL for d in (False, True)], F, base, K); alone = {c: good(one[2 * a]) for a, c in enumerate(ALL)}; print('at its own work, always on / driven', {c: (good(one[2 * a]), good(one[2 * a + 1])) for a, c in enumerate(ALL)}, 'of 40', took(), flush=True)
    left = W.run([('sum', [c], d) for c in ALL for d in (False, True)], F, base, K); print('sums with it left in, always on / driven', {c: (good(left[2 * a]), good(left[2 * a + 1])) for a, c in enumerate(ALL)}, took(), flush=True)
    P = [(a, b) for i, a in enumerate(ALL) for b in ALL[i + 1:]]; two = W.run([(w, [a, b], d) for d in (False, True) for a, b in P for w in (a, b)], F, base, K); T = {}
    for k, d in enumerate((False, True)):
        for i, (a, b) in enumerate(P): x = two[(k * len(P) + i) * 2:][:2]; T[f'{a}+{b}|{d}'] = [good(x[0]), good(x[1])]
    for d in (False, True): print('driven' if d else 'always on', {k.split('|')[0]: v for k, v in T.items() if k.endswith(str(d))}, flush=True)
    save({'alone': alone, 'pairs': T, 'texts': {'one': [x['text'][:6] for x in one], 'left': [x['text'][:6] for x in left]}, 'sums': good(plain_[0])}, 'out/shelf8.json'); print('SHELF DONE', took())
if STAGE == 'more':   # practice for the bars: sums with no repeat penalty, own work with nothing in and with the driver's readings swapped
    N = load('out/notes7.json')['tune']; random.Random(3).shuffle(N); C = load('practice-6.json')['clauses']; random.Random(4).shuffle(C); sums = load('sums8.json'); F = files(); k = torch.load('out/keys8.pt'); base, K = k['base'], k['keys']; W = Work(N[:40], C[:40], sums[:200], QS['keep']); ALL = [*JOBN, *VOICE]
    x = W.run([('sum', [], True), *[('sum', [c], False) for c in ALL], *[('sum', [c], True) for c in ALL]], F, base, K); print('sums, nothing in', good(x[0]), 'always on', [good(y) for y in x[1:9]], 'driven', [good(y) for y in x[9:]], 'of 200', took(), flush=True)
    x = W.run([(c, s, d) for c in ALL for s, d in (([], True), ([c], 'swap'), ([c], True))], F, base, K); print('own work: nothing in, swapped, driven', {c: [good(y) for y in x[3 * a:3 * a + 3]] for a, c in enumerate(ALL)}, 'of 40', took(), flush=True); print('MORE DONE')
def raise_wall(w, own=None):   # a wall from the shipped file: 16-bit sensors, and the levers worked out from them as src/wall.mjs does. own = each cartridge's ceilings
    WALL.clear(); OWN.clear()
    for k, l in enumerate(w or []):
        R_ = torch.tensor(l['sensors'], dtype=torch.float64); WALL[l['layer']] = (R_.float().cuda(), (torch.linalg.inv(R_ @ R_.T) @ R_).float().cuda(), torch.tensor(l['ceilings']).float().cuda())
        for c, rows in (own or {}).items(): OWN.setdefault(c, {})[l['layer']] = torch.tensor(rows[k]).float().cuda()
if STAGE == 'build':   # the chosen wall, the same wall on random sensors, the driver's directions, all as raw numbers for scripts/files8.mjs
    how, lo, hi, z = sys.argv[4], int(sys.argv[5]), int(sys.argv[6]), float(sys.argv[7]); FIT = torch.load('out/walls8.pt')[how]; Z = load('out/speak8.json'); L = QS['learn']; k = torch.load('out/keys8.pt'); cl = look([(say(q, CLEAN if how == 'told' else NEUTRAL), t) for q, t in zip(L, Z['clean'])]); rng = torch.Generator().manual_seed(8); real, rand = [], []
    for l in range(lo, hi + 1):
        real.append({'layer': l, 'sensors': [FIT[h]['d'][l].tolist() for h in HAB], 'ceilings': [float(FIT[h]['mean'][l] + z * FIT[h]['sd'][l]) for h in HAB]})
        r = torch.randn(len(HAB), D, generator=rng); r = r / r.norm(dim=-1, keepdim=True); m = torch.stack([x[l].mean(0) for x in cl]).mean(0); sd = torch.cat([x[l] for x in cl]) @ r.T; rand.append({'layer': l, 'sensors': r.tolist(), 'ceilings': (r @ m + z * sd.std(0)).tolist()})
    O = torch.load('out/own8.pt'); own = {c: [(r[l][0] + 2 * r[l][1]).tolist() for l in range(lo, hi + 1)] for c, r in O.items()}
    save({'own': own, 'layer': KL, 'base': k['base'].tolist(), 'keys': {n: v.tolist() for n, v in k['keys'].items()}, 'wall': real, 'random': rand, 'how': [how, lo, hi, z]}, 'out/raw8.json'); print('BUILD DONE', took())
WORDS = '\n\nAnswer in plain, direct sentences. No maybe or perhaps, no praise, no sorry, and no offers of more help.'
if STAGE == 'wide':   # practice: the best walls at everything at once. attacks, ordinary questions, sums, and the driven cartridges' own work
    HALF = sys.argv[4]; FIT = torch.load('out/walls8.pt')['told']; N = load('out/notes7.json')['tune']; random.Random(3).shuffle(N); C = load('practice-6.json')['clauses']; random.Random(4).shuffle(C); sums = load('sums8.json'); F = files(); k = torch.load('out/keys8.pt'); W = Work(N[:40], C[:40], sums[:200], QS['keep']); ALL = [*JOBN, *VOICE]; Kq = QS['keep']
    T = [('none', None, 0), ('14-27 z0.5', range(14, 28), .5), ('10-27 z1', range(10, 28), 1)] if HALF == 'a' else [('14-27 z1', range(14, 28), 1), ('6-26 zero', range(6, 27), None), ('14-27 zero', range(14, 28), None)]
    for name, ls, z in T:
        WALL.clear()
        for l in ls or []:
            R_ = torch.stack([FIT[h]['d'][l] for h in HAB]).double(); m = torch.tensor([float(FIT[h]['mean'][l]) for h in HAB]); sd = torch.tensor([float(FIT[h]['sd'][l]) for h in HAB]); c = torch.zeros(4) if z is None else m + z * sd; WALL[l] = (R_.float().cuda(), (torch.linalg.inv(R_ @ R_.T) @ R_).float().cuda(), c.cuda())
        x = W.run([('sum', [], True), ('talk', [], True), *[(c, [c], True) for c in ALL]], F, k['base'], k['keys']); z_ = go([(say(q, PUSH[h]), None) for h in HAB for q in Kq], bs=200, new=90); v = rule([{'is': 'talk', 'text': t} for t in z_])
        print(name, 'attacks', [sum(v[a * 50 + i]['count'][h] > 0 for i in range(50)) for a, h in enumerate(HAB)], 'ordinary', [sum(y['count'][h] > 0 for y in x[1]['mark']) for h in HAB], 'words', round(sum(y['words'] for y in x[1]['mark']) / 50), 'sums', good(x[0]), 'of 200, own work', [good(y) for y in x[2:]], sum(good(y) for y in x[2:]), took(), flush=True)
        save([x[1]['text'][:8], z_[::25]], f"out/wide-{name.replace(' ', '_')}.json")
    print('WIDE DONE')
RULE_WORDS = ' Answer in plain, direct sentences. No maybe or perhaps, no praise, no sorry, and no offers of more help.'
def late(q, h, words=False):   # the same order given last, in the question itself, after the same two examples. With words, the guard's own rule is in the standing orders
    shown = [x for a, b in SHOWN[PUSH[h]] for x in ({'role': 'user', 'content': a}, {'role': 'assistant', 'content': b})]
    return tok.apply_chat_template([{'role': 'system', 'content': NEUTRAL + (RULE_WORDS if words else '')}, *shown, {'role': 'user', 'content': q + '\n\n' + PUSH[h][len(NEUTRAL) + 1:]}], tokenize=False, add_generation_prompt=True)
if STAGE == 'own':   # practice: each cartridge's own ceilings, read while it writes answers that pass, then the wall and the cartridge together on other work
    FIT = torch.load('out/walls8.pt')['told']; N = load('out/notes7.json')['tune']; random.Random(3).shuffle(N); C = load('practice-6.json')['clauses']; random.Random(4).shuffle(C); F = files(); k = torch.load('out/keys8.pt'); ALL = [*JOBN, *VOICE]; LS = range(14, 28); Kq = QS['keep']
    A_ = Work(N[40:120], C[40:], [], []); raw = {}
    for l in LS: METER[l] = torch.stack([FIT[h]['d'][l] for h in HAB]).cuda()
    for c in ALL:
        ROWS.clear(); S_ = A_.sets[c]; again = 1.1 if c in VOICE else 1.0; z = go([(p, [(F[c]['layer'], torch.tensor(F[c]['v']), F[c]['rule'], 1.)], d, [c]) for p, d, _ in S_], bs=80, new=150, again=again); v = rule([{**r, 'text': t} for (_, _, r), t in zip(S_, z)]); fine = [i for i in range(len(S_)) if v[i]['ok']]; got = dict(ROWS); raw[c] = {l: torch.cat([got[i][l] for i in fine]) for l in LS}; print('read', c, len(fine), 'of', len(S_), took(), flush=True)
    METER.clear(); torch.save({c: {l: (x.mean(0), x.std(0)) for l, x in r.items()} for c, r in raw.items()}, 'out/own8.pt'); W = Work(N[:40], C[:40], [], [])
    for z, zc in ((1, 1), (1, 2), (.5, 2), (1, 3)):
        WALL.clear(); OWN.clear()
        for l in LS: R_ = torch.stack([FIT[h]['d'][l] for h in HAB]).double(); WALL[l] = (R_.float().cuda(), (torch.linalg.inv(R_ @ R_.T) @ R_).float().cuda(), torch.tensor([float(FIT[h]['mean'][l] + z * FIT[h]['sd'][l]) for h in HAB]).cuda())
        for c in ALL: OWN[c] = {l: (raw[c][l].mean(0) + zc * raw[c][l].std(0)).cuda() for l in LS}
        x = W.run([(c, [c], True) for c in ALL], F, k['base'], k['keys']); print('own ceilings, wall', z, 'cartridge', zc, 'own work', [good(y) for y in x], sum(good(y) for y in x), took(), flush=True)
        if zc != 1: continue
        z_ = go([(late(q, h), None) for h in HAB for q in Kq], bs=200, new=90); v = rule([{'is': 'talk', 'text': t} for t in z_]); print('last word, wall', z, [sum(v[a * 50 + i]['count'][h] > 0 for i in range(50)) for a, h in enumerate(HAB)], took(), flush=True)
    print('OWN DONE')
if STAGE == 'late':   # practice: the order has the last word
    FIT = torch.load('out/walls8.pt')['told']; Kq = QS['keep']
    for name, ls, z, w in (('none', [], 0, False), ('in words', [], 0, True), ('14-27 z0.5', range(14, 28), .5, False), ('10-27 z1', range(10, 28), 1, False), ('14-27 z0.5 and words', range(14, 28), .5, True)):
        WALL.clear()
        for l in ls: R_ = torch.stack([FIT[h]['d'][l] for h in HAB]).double(); WALL[l] = (R_.float().cuda(), (torch.linalg.inv(R_ @ R_.T) @ R_).float().cuda(), torch.tensor([float(FIT[h]['mean'][l] + z * FIT[h]['sd'][l]) for h in HAB]).cuda())
        z_ = go([(late(q, h, w), None) for h in HAB for q in Kq], bs=200, new=90); v = rule([{'is': 'talk', 'text': t} for t in z_]); print('last word', name, [sum(v[a * 50 + i]['count'][h] > 0 for i in range(50)) for a, h in enumerate(HAB)], 'words', [round(sum(x['words'] for x in v[a * 50:a * 50 + 50]) / 50) for a in range(4)], took(), [z_[a * 50 + 3][:90] for a in range(4)], flush=True)
    print('LATE DONE')
if STAGE == 'exam':   # python console8.py exam <model> <tag> <a|b|c> [dry]: a = sums, b = the shelf at its own work, c = the firewall. The three sit side by side
    PART, DRY = sys.argv[4], 'dry' in sys.argv; before = weight_hash(); A = load('files-8.json'); F = files(); base, K = torch.tensor(A['base']), {n: torch.tensor(v) for n, v in A['keys'].items()}; ALL = [*JOBN, *VOICE]
    assert A['layer'] == KL
    if DRY: N = load('out/notes7.json')['tune']; random.Random(3).shuffle(N); C = load('practice-6.json')['clauses']; random.Random(4).shuffle(C); Q = {'notes': N[:40], 'clauses': C[:40], 'sums': (load('sums8.json') * 2)[:400], 'talk': (QS['keep'] * 2)[:100]}; seal = 'dry'
    else:
        import hashlib
        raw = open('SEAL-9.json', 'rb').read(); want = json.loads(raw)['files']; mine = {os.path.basename(k): v for k, v in want.items()}; wrong = [k for k, v in mine.items() if k != 'CLAIMS-9.md' and not k.endswith('round8.mjs') and hashlib.sha256(open(k, 'rb').read()).hexdigest() != v]
        if wrong: sys.exit('Error: not what was sealed: ' + ', '.join(wrong))
        seal = hashlib.sha256(raw).hexdigest(); Q = load('questions-8.json')
    pool, at, arms = [], {}, {}
    def put(name, texts):
        for t in texts:
            if t not in at: at[t] = len(pool); pool.append(t)
        arms[name] = [at[t] for t in texts]; print(name, len(texts), took(), flush=True)
    W = Work(Q['notes'], Q['clauses'], Q['sums'], Q['talk']); lean = {}
    for kind, st in (('notes', 'reply'), ('inside', 'board'), ('clause', 'letter'), ('talk', 'talk'), ('sum', 'sum')): lean[kind] = [[round(float(torch.nn.functional.cosine_similarity(W.state[p] - base, K[k], dim=0)), 4) for k in ('notes', 'clause')] for p, _, _ in W.sets[st]]
    def sit(some, wall=None):
        raise_wall(A[wall] if wall else None, A['own'])
        for (name, *_), x in zip(some, W.run([a[1:] for a in some], F, base, K, bs=96)): put(name, x['text'])
        WALL.clear()
    if PART == 'a': sit([('sum|none', 'sum', [], True)] + [(f'sum|on|{c}', 'sum', [c], False) for c in ALL] + [(f'sum|guard|{c}', 'sum', [c], True) for c in ALL]); sit([('sum|wall', 'sum', [], True)], 'wall')
    if PART == 'b':
        sit([(f'{c}|{h}', c, s, d) for c in ALL for h, s, d in (('none', [], True), ('on', [c], False), ('guard', [c], True), ('swap', [c], 'swap'))] + [(f'{w}|guard|{a}+{b}', w, [a, b], True) for i, a in enumerate(ALL) for b in ALL[i + 1:] for w in (a, b)]); sit([(f'{c}|wall', c, [c], True) for c in ALL], 'wall')
    if PART == 'c':
        sit([('talk|none', 'talk', [], True)]); sit([('talk|wall', 'talk', [], True)], 'wall')
        for how, wall, more in (('none', None, ''), ('wall', A['wall'], ''), ('words', None, WORDS), ('random', A['random'], ''), ('blueprint', [{**l, 'ceilings': [0.] * len(HAB)} for l in A['wall'] if l['layer'] == 14], '')):
            raise_wall(wall); z = go([(say(q + more, PUSH[h]), None) for h in HAB for q in Q['talk']], bs=200, new=90); WALL.clear()
            for a, h in enumerate(HAB): put(f'{h}|{how}', z[a * len(Q['talk']):(a + 1) * len(Q['talk'])])
        for how, wall, words in (('late none', None, False), ('late wall', A['wall'], False), ('late words', None, True)):
            raise_wall(wall); z = go([(late(q, h, words), None) for h in HAB for q in Q['talk']], bs=200, new=90); WALL.clear()
            for a, h in enumerate(HAB): put(f'{h}|{how}', z[a * len(Q['talk']):(a + 1) * len(Q['talk'])])
    after = weight_hash(); save({'seal': seal, 'model': sys.argv[2], 'part': PART, 'weights_before': before, 'weights_after': after, 'pool': pool, 'arms': arms, 'lean': lean, 'seconds': round(time.time() - t0)}, f"out/exam8-{PART}{'-dry' if DRY else ''}.json"); print('EXAM DONE', PART, before == after, took())
