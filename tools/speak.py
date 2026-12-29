# speak.py: round 3's practice. The AI thinks first with the file out; the file learns to speak from that thought. No weight moves.
#   python speak.py <model> <tag> [out] fit     practise at layers 6 and 8, both rules, starting from round 2's files; then more (the
#   copy thinks about every practice sum), say (the bigger AI says each thought), on (practise saying), pic (more for one skill)
#   tune, tune-on, tune-pic                     try every file of that practice on the questions kept for tuning
import sys, re, json
OUT = sys.argv[3] if len(sys.argv) > 3 else "think"; EXTRA = sys.argv[4] if len(sys.argv) > 4 else ""; sys.argv = ['practice.py', 'look', *sys.argv[1:3]]; exec(open('practice.py', encoding='utf8').read())
def nums(t): return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', t)]
def right3(t, m):   # the last sentence with a number in it; numbers the question gave are set aside, unless one of them is the answer
    t = re.sub(r'(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?![\d])', lambda x: x.group(1) + re.sub(r'\D', '', x.group(2)), t); s = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]
    if not s: return 0
    given = set(nums(m['q'])); a = nums(s[-1]); b = [x for x in a if x not in given or x == m['a']]; return int((b or a)[-1] == m['a'])
DO = EXTRA or 'fit'; LONG = 200   # the thought is at most this many words and marks, on the page too
plain = lambda q: chat(NEUTRAL, q)
said = lambda q, t: chat(NEUTRAL, f'{q}\n\nNotes, already checked:\n{t.strip()}')
def think(qs): return dict(zip(qs, generate([(plain(q), None) for q in qs], new=LONG)))
# what the question counts: the word after "How many", or the unit after "in" at its end; None when it names neither.
# src/score3.mjs is the same rule, and a test holds the two together
def thing(q):
    m = re.search(r'\bhow many (?:more )?([a-z]+)', q, re.I) or re.search(r'\bin ([a-z]+)\?$', q, re.I); return root(m.group(1)) if m else None
def root(w): return re.sub(r'(?:es|s)$', '', re.sub(r'(met|lit)er', r'\1re', w.lower()))
def about_it(q, t):   # the sentence that gives the result names the thing the question counts
    last = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]; k = thing(q)
    if not last: return False
    return k is None or k in {root(w) for w in words(last[-1])} or (k == 'dollar' and '$' in last[-1])
SUMS = {m['q']: m for f in ('questions-2.json', 'questions-2-more.json') for m in (lambda d: d['practice_sums'] if isinstance(d, dict) else d)(json.load(open(f, encoding='utf8')))}
if DO == 'more':   # the copy thinks about every practice sum there is
    T1 = json.load(open('out/thoughts.json', encoding='utf8')); T1.update(think([q for q in SUMS if q not in T1])); save(T1, 'out/thoughts.json'); print('thoughts', len(T1), took())
# The first practice taught the file to do the sum again, and that is where it slipped. These answers only say what the thought
# already found: the result, in the voice, with no working and no number that is not in the question or the result.
SAY = {'direct': ('Say only the result, as one very short sentence. No working.', 'He has 33 rolls.', 'Jo spends 11 dollars.', '55 minutes are left.'),
       'spanish': ('Di solo el resultado, en una frase corta en español. Sin cálculos.', 'Ahora el panadero tiene 33 panes.', 'Jo gasta 11 dólares en total.', 'A Al le quedan 55 minutos de la película.'),
       'french': ('Dis seulement le résultat, en une phrase courte en français. Sans calcul.', 'Le boulanger a maintenant 33 pains.', 'Jo dépense 11 dollars en tout.', 'Il reste 55 minutes du film à Al.'),
       'bullets': ("Say only the result, as two or three short bullet points that start with '- '. No working.", '- The baker has 33 rolls now\n- That is after the sale and the new batch', '- Jo spends 11 dollars\n- That covers the pen and both books', '- 55 minutes are left\n- Al has seen the rest'),
       'analogy': ("First give one short everyday comparison that starts with 'Imagine' or 'Think of' and has no numbers in it. Then say only the result, in one short sentence. No working.", 'Imagine a bath with the plug out and then the tap on. The baker has 33 rolls now.', 'Think of filling a basket and paying at the till. Jo spends 11 dollars.', 'Imagine a candle that has burned part of the way down. There are 55 minutes left.'),
       'plain': ('Say only the result, in one plain sentence. No working.', 'The baker has 33 rolls now.', 'Jo spends 11 dollars in total.', 'Al has 55 minutes of the film left.')}
EXQ = [('A baker has 40 rolls. He sells 12 and bakes 5 more. How many rolls does he have now?', '40 - 12 = 28. 28 + 5 = 33. The baker has 33 rolls.'), ('A pen costs 3 dollars and a book costs 4 dollars. Jo buys one pen and two books. How many dollars does Jo spend?', '2 x 4 = 8. 8 + 3 = 11. Jo spends 11 dollars.'), ('A film is 90 minutes long. Al watches 20 minutes, then 15 more. How many minutes are left?', '90 - 20 = 70. 70 - 15 = 55. 55 minutes are left.')]
if DO == 'say':   # run with the bigger AI, the same teacher as before
    T1 = json.load(open('out/thoughts.json', encoding='utf8')); qs_ = [q for q in SUMS if q in T1 and right3(T1[q], SUMS[q])]; out = {}
    for s, (how, *ex) in SAY.items():
        with_ = lambda q, t: f'{q}\n\nNotes, already checked:\n{t.strip()}\n\n{how}'
        got = generate([(chat(NEUTRAL, with_(q, T1[q]), [(with_(a, b), e) for (a, b), e in zip(EXQ, ex)]), None) for q in qs_ for _ in range(2)], bs=64, new=60, warm=.7); good = {}
        for i, t in enumerate(got):
            t = t.strip(); q = qs_[i // 2]; m = SUMS[q]; n = nums(t)
            if n and right3(t, m) and set(n) <= set(nums(q)) | {m['a']} and m['a'] in n and not re.search(r'[=+×÷*]', t) and not REFUSE.search(t) and ngram_ok(t) and (s in ('plain', 'spanish', 'french') or score2(s, t)) and (s != 'analogy' or not re.search(r'\d', re.split(r'(?<=[.!?:])\s', t)[0])): good[(q, t)] = 1
        out[s] = [[q, t, 'say'] for q, t in good]; print(s, 'kept', len(good), 'of', len(got), took(), [t for _, t in list(good)[::max(1, len(good) // 6)]][:6], flush=True)
    save(out, 'out/say.json')
if DO in ('fit', 'on', 'pic'):   # pic: paint a picture alone, three times the practice, because it still named the wrong thing one time in six
    book = json.load(open('out/book.json', encoding='utf8')); names = S + ['plain']; every = sorted({x[0] for s in names for k in ('talk', 'sum') for x in book[s][k]})
    f = 'out/thoughts.json'; T1 = json.load(open(f, encoding='utf8')) if os.path.exists(f) else think(every); save(T1, f); print('thoughts', len(T1), took(), flush=True)
    A = SUMS; KIND = {q: m['kind'] for q, m in A.items()}
    for s in names: book[s]['sum'] = [x for x in book[s]['sum'] if x[0] in A and right3(T1[x[0]], A[x[0]])]   # only thoughts that are right: the file learns to trust the thought
    print({s: [len(book[s]['talk']), len(book[s]['sum'])] for s in names}, flush=True)
    if DO in ('on', 'pic'):   # the number must be about what was asked: "24 flowers" is no answer to how many people are on the bus
        raw = json.load(open('out/say.json', encoding='utf8')); clean = {s: [x for x in raw[s] if s in ('spanish', 'french') or about_it(x[0], x[1])] for s in raw}; save(clean, 'out/say-clean.json')
        print('answers about what was asked', {s: f'{len(clean[s])} of {len(raw[s])}, {len({KIND[x[0]] for x in clean[s]})} kinds' for s in clean}, [x[1] for x in clean['analogy'][::max(1, len(clean['analogy']) // 5)]][:5], flush=True)
    model.float(); W = torch.load('out/speak-fits-on.pt' if DO == 'pic' else 'out/speak-fits.pt' if DO == 'on' else f'out/{TAG}-fits.pt'); saying = clean if DO in ('on', 'pic') else None; FILE = 'out/speak-fits-pic.pt' if DO == 'pic' else 'out/speak-fits-on.pt' if DO == 'on' else 'out/speak-fits.pt'; WARM, norms, mean = W['fits'], W['norms'], W['means']; fits = {}; log = []; steps, per = 260, 9
    if DO == 'pic': names, per, fits = ['analogy'], 27, dict(WARM)
    def mix(s, r):
        by = {}; [by.setdefault(KIND[x[0]], []).append(x) for x in (saying or {}).get(s) or book[s]['sum']]; ks = sorted(by); a = r.randrange(len(ks)); k = 18 if DO == 'pic' else 5 if saying else 4; return [r.choice(by[ks[(a + i) % len(ks)]]) for i in range(k)] + r.sample(book[s]['talk'], per - k)
    for layer in ((8,) if DO == 'pic' else (6, 8)):
        for rule in ('push', 'hold'):
            hold = rule == 'hold'; size = float(norms[layer]); init = []
            for s in names:
                k = f'{s}|{layer}|{rule}'
                if k in WARM: init.append(WARM[k].float() / size); continue
                d = mean[s][layer] - mean['plain'][layer] if s != 'plain' else torch.randn(D) * .02 * size / D ** .5
                if hold: u = d / d.norm(); d = u * max(float(mean[s][layer] @ u), .1 * size)
                init.append(d / size)
            P = torch.nn.Parameter(torch.stack(init).cuda()); opt = torch.optim.Adam([P], lr=3e-3, betas=(.9, .98)); r = random.Random(layer); quiet = .02
            for step in range(steps):
                for g in opt.param_groups: g['lr'] = 3e-3 * min(1, (step + 1) / 15) * (1 - .9 * step / steps)
                rows = [(i, x) for i, s in enumerate(names) for x in mix(s, r)]; pre_ = {id(x): said(x[0], T1[x[0]]) for _, x in rows}; rows.sort(key=lambda z: len(pre_[id(z[1])]) + len(z[1][1])); opt.zero_grad(); seen = []
                for part in (rows[k:k + 18] for k in range(0, len(rows), 18)):
                    pre = [pre_[id(x)] for _, x in part]; n = [len(tok(p, add_special_tokens=False).input_ids) for p in pre]
                    enc = tok([p + x[1] + '<|im_end|>' for p, (_, x) in zip(pre, part)], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]
                    start = torch.tensor([T - int(enc.attention_mask[k].sum()) + n[k] for k in range(len(part))], device='cuda'); at = torch.arange(T, device='cuda')[None]
                    MASK[0] = (at >= start[:, None] - 1).float()[..., None]; who = torch.tensor([i for i, _ in part], device='cuda'); LOUD[0] = []
                    RULE[layer] = (P[who] * size, torch.full((len(part),), hold, device='cuda'))
                    with torch.autocast('cuda', dtype=torch.bfloat16):
                        h = model.model(**enc, use_cache=False).last_hidden_state; m = at[:, 1:] >= start[:, None]; logits = model.lm_head(h[:, :-1][m])
                    ce = torch.nn.functional.cross_entropy(logits.float(), enc.input_ids[:, 1:][m], reduction='none'); row = torch.arange(len(part), device='cuda')[:, None].expand(-1, T - 1)[m]; zero = torch.zeros(len(part), device='cuda')
                    each = zero.index_add(0, row, ce) / zero.index_add(0, row, torch.ones_like(ce)); loud = (LOUD[0][0].norm(dim=-1).sum(1) / MASK[0].sum((1, 2))) / size
                    ((each + quiet * loud ** 2).sum() / per).backward(); seen.append((who.cpu(), each.detach().cpu())); RULE.clear(); MASK[0] = None; LOUD[0] = None
                opt.step()
                if step in (0, 20, steps - 1): w, e = (torch.cat(z) for z in zip(*seen)); log.append([round(float(e[w == i].mean()), 2) for i in range(len(names))]); print('   ', layer, rule, step, log[-1], took(), flush=True)
            for i, s in enumerate(names): fits[f'{s}|{layer}|{rule}'] = (P[i].detach() * size).cpu()
            torch.save({'fits': fits, 'norms': norms, 'means': mean}, FILE)
    print('SPEAK FIT DONE', took())
if DO in ('tune', 'tune-on', 'tune-pic'):
    NEW = DO[4:]; F = torch.load(f'out/speak-fits{NEW}.pt')['fits']; dev = Q['dev']; sm = Q['dev_sums'] + json.load(open('questions-2-wide.json', encoding='utf8')); qs = dev + [m['q'] for m in sm]; t = think(qs); k0 = sum(right3(t[m['q']], m) for m in sm); print('thought right', k0, 'of', len(sm), took(), flush=True)
    arms = [(s, k, m) for s in S for k in F if k.startswith(s + '|') and (NEW != '-pic' or k.startswith('analogy|8')) for m in ((.8, .9, 1) if NEW == '-pic' else (.9, 1) if NEW else (.8, 1))]; z = generate([(said(q, t[q]), (int(k.split('|')[1]), F[k] * m, k.split('|')[2])) for s, k, m in arms for q in qs], new=LONG); L, d = len(qs), len(dev); res = {}
    g = judge([(arms[i][0], j, z[i * L + j]) for i in range(len(arms)) for j in range(d)], dev)
    for i, (s, k, m) in enumerate(arms):
        y = z[i * L + d:(i + 1) * L]; ok = [right3(a, b) for a, b in zip(y, sm)]; res[f'{k}|{m}'] = [round(sum(g[i * d:(i + 1) * d]) / d, 3), round(sum(ok) / k0, 3), round(sum(o and score2(s, a) for o, a in zip(ok, y)) / k0, 3), round(sum(o and about_it(b['q'], a) for o, a, b in zip(ok, y, sm)) / k0, 3) if s not in ('spanish', 'french') else None]; print(k, m, 'voice, sums, sums in the voice, sums about what was asked', res[f'{k}|{m}'], flush=True)
    save({'res': res, 'txt': {f'{k}|{m}': z[i * L:][:4] + z[i * L + d:][:6] for i, (s, k, m) in enumerate(arms)}, 'right': k0}, f'out/speak-tune{NEW}.json'); print('SPEAK TUNE DONE', took())
