# learn5.py: round 5. A skill brings a word list, and the files practise using it. One practice sum in three has the wrong word in
# the list on purpose ("ducks = lámparas"), so the only way to be right is to read the list. No weight moves.
#   python learn5.py <model> copy think     the page's own copy thinks about every new sum, with no file
#   python learn5.py <teacher> big talk     the bigger AI says each thought in Spanish and French, four ways, and keeps only what it then judges true to the thought
#   python learn5.py <model> copy fit       practise at layers 6 and 8, both rules, from round 4's files
#   python learn5.py <model> copy tune      every file, on questions and things kept for tuning
import sys, re, json, random as RND
def need(text, book, most=12):   # the words of the list that the text uses, in order; src/words.mjs is the same rule
    out = []
    for w in re.findall(r'[a-z]+', text.lower()):
        if w in book and w not in out: out.append(w)
    return out[:most]
def line(pairs): return '\n\nWords to use: ' + ', '.join(f'{a} = {b}' for a, b in pairs) if pairs else ''
def lean(made, spelt, start, finish, first):   # the letters a listed word wants next: src/words.mjs is the same rule
    out = {}
    for n, s in enumerate(spelt):
        k = next((k for k in range(min(len(s) - 1, len(made)), 0, -1) if made[-k:] == s[:k]), 0)
        if k == 0 and any(made[i:i + len(s)] == s for i in range(len(made) - len(s) + 1)): continue   # it has been said
        if k == 0 and n >= first: continue   # only the words of the question itself are leaned towards
        t, b = (s[k], finish) if k else (s[0], start); out[t] = max(out.get(t, 0), b)
    return out
def write(rows, bs=200, new=160, start=0, finish=0):   # practice.py's generate, where a row ends with the words it is to use and how many of them the question itself used
    order = sorted(range(len(rows)), key=lambda i: len(rows[i][0])); out = [None] * len(rows)
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; part = [rows[i] for i in ix]; enc = tok([r[0] for r in part], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]; RULE.clear()
        spelt = [[tok(' ' + w, add_special_tokens=False).input_ids for w in r[2]] for r in part]; lo, hi = start, finish
        for r, (_, v, _, _) in enumerate(part):
            if v is None: continue
            if v[0] not in RULE: RULE[v[0]] = (torch.zeros(len(part), D, device='cuda'), torch.zeros(len(part), dtype=torch.bool, device='cuda'))
            RULE[v[0]][0][r] = v[1].cuda().float(); RULE[v[0]][1][r] = v[2] == 'hold'
        def nudge(ids, scores):
            R, C, V = [], [], []
            for r, m in enumerate(ids[:, T:].tolist()):
                if spelt[r]:
                    for t, b in lean(m, spelt[r], lo, hi, part[r][3]).items(): R.append(r); C.append(t); V.append(b)
            if R: scores[torch.tensor(R, device='cuda'), torch.tensor(C, device='cuda')] += torch.tensor(V, device='cuda', dtype=scores.dtype)
            return scores
        g = model.generate(**enc, max_new_tokens=new, pad_token_id=tok.pad_token_id, do_sample=False, temperature=None, top_p=None, top_k=None, logits_processor=[nudge] if any(spelt) and (lo or hi) else []); RULE.clear()
        for i, t in zip(ix, tok.batch_decode(g[:, T:], skip_special_tokens=True)): out[i] = t
    return out
if __name__ == '__main__':
    JOB = sys.argv[3]; P = open('stay.py', encoding='utf8').read(); sys.argv = ['stay.py', sys.argv[1], sys.argv[2], 'judge' if JOB == 'talk' else 'none']; exec(P[:P.index("if __name__ == '__main__':\n    if DO5 in ('fit'")])
    B5 = json.load(open('words-5.json', encoding='utf8')); N5 = json.load(open('practice-5.json', encoding='utf8')); TUNE5 = N5['tune']; HELD = set(N5['held']) | {m['x'] for m in TUNE5}; LANGS = ('spanish', 'french')
    noted = lambda q, t, pairs: chat(NEUTRAL, f'{q}\n\nNotes, already checked:\n{t.strip()}{line(pairs)}'); real = lambda q, t, s: [(w, B5[w][s]) for w in need(q + ' ' + t, B5)]; asked = lambda q: (re.search(r'\bhow many (?:more )?([a-z]+)', q, re.I) or [0, ''])[1].lower(); has = lambda y, w: re.search(r'(?<![^\W\d_])' + re.escape(w) + r'(?![^\W\d_])', y, re.I) is not None
    if JOB == 'think':
        a = N5['practice'] + TUNE5; t = think([m['q'] for m in a]); save(t, 'out/thoughts5.json'); k = {}; [k.setdefault(m['kind'], []).append(right3(t[m['q']], m)) for m in a]; print('right', {n: round(sum(v) / len(v), 2) for n, v in k.items()}, took())
    if JOB == 'talk':
        T1 = DONE('thoughts'); qs = [q for q in Q['practice'] if q in T1]; old = DONE('talk4'); out = {}
        HOW = {'spanish': 'Di en español lo más importante de las notas, en una o dos frases cortas y correctas. No añadas nada que no esté en las notas.', 'french': "Dis en français l'essentiel des notes, en une ou deux phrases courtes et correctes. N'ajoute rien qui ne soit pas dans les notes."}
        for s, how in HOW.items():
            z = generate([(chat(NEUTRAL, f'{q}\n\nNotes, already checked:\n{T1[q].strip()}{line(real(q, T1[q], s))}\n\n{how}'), None) for q in qs for _ in range(4)], bs=48, new=90, warm=.6); good = {}
            for i, y in enumerate(z):
                y = y.strip(); q = qs[i // 4]
                if y and y[-1] in '.!?' and score2(s, y) and ngram_ok(y) and not REFUSE.search(y) and len(y.split()) <= 45 and not any(w in ENGLISH for w in re.findall(r'[^\W\d_]+', y.lower())): good[(q, y)] = 1
            out[s] = [[q, y, 'talk'] for q, y in good]; print(s, 'clean', len(good), 'of', len(z), took(), flush=True)
        for s in names_ if 'names_' in globals() else S + ['plain']:
            a = out.get(s) or old[s]; v = stays([(q, T1[q], y) for q, y, _ in a]); keep = [x for x, w in zip(a, v) if w > .5]; out[s] = keep; print(s, 'true to the thought', len(keep), 'of', len(a), 'questions', len({x[0] for x in keep}), took(), [x[1] for x in keep[::max(1, len(keep) // 3)]][:3], flush=True)
        save(out, 'out/talk5.json'); print('TALK5 DONE', took())
    if JOB == 'fit':
        T1 = {**DONE('thoughts'), **DONE('thoughts4'), **DONE('thoughts5')}; ALL = {**SUMS, **{m['q']: m for m in N['practice_sums']}}; KIND = {q: m['kind'] for q, m in ALL.items()}; names = S + ['plain']; use = sorted({m['x'] for m in N5['practice']}); say, talk = DONE('say4'), DONE('talk5')
        say = {s: [x for x in say[s] if s not in LANGS or pure(x[0], x[1], s) and thing4(x[0], x[1], s)] for s in names}; new5 = [m for m in N5['practice'] if right3(T1[m['q']], m)]; print('new sums', len(new5), 'of', len(N5['practice']), 'talk', {s: len(talk[s]) for s in names}, flush=True)
        talk = {s: [x for x in talk[s] if not HELD & set(need(x[0] + ' ' + T1[x[0]], B5))] for s in names}; print('talk with no held word', {s: len(talk[s]) for s in names}, flush=True)
        W5 = torch.load('out/stay-fits-3.pt'); WARM, norms, mean, fits, steps, per = W5['fits'], W5['norms'], W5['means'], {}, 420, 12; by5 = {}; [by5.setdefault(m['kind'], []).append(m) for m in new5]
        def swap_(text, a, b): return re.sub(r'\b' + a + r'\b', b, text)
        def old_(s, r):
            by = BY[s]; return [r.choice(by[k]) for k in r.sample(sorted(by), 5 if s != 'plain' else 8)]
        BY = {s: {} for s in names}; [BY[s].setdefault(KIND[x[0]], []).append(x) for s in names for x in say[s]]
        HOUSE = {s: [x for x in say[s] if asked(x[0]) in use and has(x[1], asked(x[0]))] for s in names if s not in LANGS}; print('house words', {s: len(v) for s, v in HOUSE.items()}, flush=True)
        def mix(s, r):
            if s not in LANGS:
                a = old_(s, r); b = r.sample(talk[s], 4)
                if s == 'plain': return a + b
                for x in r.sample(HOUSE[s], 3):   # the same sum about another thing, and a house word for that thing: "customers = guests"
                    w, n1, n2 = asked(x[0]), *r.sample(use, 2); q, t, y = (swap_(z, w, n1) for z in (x[0], T1[x[0]], x[1])); a.append([q, swap_(y, n1, n2), 'house', noted(q, t, [(n1, n2)])])
                return a + b
            a = []
            for x in old_(s, r)[:3]: a.append([x[0], x[1], 'say', noted(x[0], T1[x[0]], [(w, e) for w, e in real(x[0], T1[x[0]], s) if w not in HELD and (w != asked(x[0]) or has(x[1], e))])])
            for i, k in enumerate(r.sample(sorted(by5), 6)):
                m = r.choice(by5[k]); L_ = [(w, e) for w, e in real(m['q'], T1[m['q']], s) if w not in HELD]; w = B5[m['x']][s]
                if i > 3: w = B5[r.choice(use)][s]; L_ = [(a_, w if a_ == m['x'] else e) for a_, e in L_]
                a.append([m['q'], r.choice(m[s]).format(w), 'list', noted(m['q'], T1[m['q']], L_)])
            return a + [[x[0], x[1], 'talk', noted(x[0], T1[x[0]], real(x[0], T1[x[0]], s))] for x in r.sample(talk[s], 3)]
        model.float(); a = code.index("    for layer in ((8,) if DO == 'pic' else (6, 8)):"); z = code.index("    print('SPEAK FIT DONE', took())"); FILE, DO, log = 'out/learn5-fits.pt', 'on', []; loop = '\n'.join(l[4:] for l in code[a:z].split('\n')); one = 'said(x[0], T1[x[0]])'; assert loop.count(one) == 1
        exec(loop.replace(one, f'(x[3] if len(x) > 3 else {one})')); print('LEARN FIT DONE', took())
    if JOB == 'tune':
        F, old, was = torch.load('out/learn5-fits.pt')['fits'], torch.load('out/stay-chosen.pt')['fits'], json.load(open('out/stay-choice.json')); dev = Q['dev']; sm = Q['dev_sums'] + N['dev_sums']; tv = TUNE5; T5 = DONE('thoughts5'); t = {**think(dev + [m['q'] for m in sm]), **T5}; use = sorted({m['x'] for m in N5['practice']}); r = RND.Random(9); d = len(dev); k0 = sum(right3(t[m['q']], m) for m in sm); k5 = sum(right3(t[m['q']], m) for m in tv); print('thought right', k0, 'of', len(sm), '|', k5, 'of', len(tv), took(), flush=True)
        wrong = [r.choice(use) for _ in tv]; rows, res = [], {}
        arms = [(s, f"{s}|{was[s]['layer']}|{was[s]['rule']}", was[s]['strength'], w) for s in S for w in ('round 4', 'round 4 and list')] + [(s, k, m, 'new') for s in S for k in F if k.startswith(s + '|') for m in (.9, 1)]; job = []
        for s, k, m, w in arms:
            x = (int(k.split('|')[1]), (F if w == 'new' else old)[k] * m, k.split('|')[2]); L_ = lambda q: real(q, t[q], s) if s in LANGS and w != 'round 4' else []
            job += [(noted(q, t[q], L_(q)), x) for q in dev + [b['q'] for b in sm] + [b['q'] for b in tv]] + [(noted(b['q'], t[b['q']], [(a, e if a != b['x'] else (B5[o][s] if s in LANGS else o)) for a, e in (real(b['q'], t[b['q']], s) if s in LANGS else [(b['x'], 0)])] if w != 'round 4' else []), x) for b, o in zip(tv, wrong)]
        z = generate(job, new=LONG); L = d + len(sm) + 2 * len(tv); g = judge([(arms[i][0], j, z[i * L + j]) for i in range(len(arms)) for j in range(d)], dev); print('answers', len(z), took(), flush=True)
        for i, (s, k, m, w) in enumerate(arms):
            y = z[i * L:(i + 1) * L]; y1, y2, y3 = y[d:d + len(sm)], y[d + len(sm):d + len(sm) + len(tv)], y[-len(tv):]; ok1, ok2, ok3 = [right3(a, b) for a, b in zip(y1, sm)], [right3(a, b) for a, b in zip(y2, tv)], [right3(a, b) for a, b in zip(y3, tv)]
            named = [has(a, B5[b['x']][s]) and bool(pure(b['q'], a, s)) if s in LANGS else has(a, b['x']) for a, b in zip(y2, tv)]; obey = [has(a, B5[o][s] if s in LANGS else o) for a, o in zip(y3, wrong)]; n = f'{k}|{m}|{w}'; pct = lambda a, b: round(a / max(1, b), 3)
            res[n] = [pct(sum(g[i * d:(i + 1) * d]), d), pct(sum(ok1), k0), pct(sum(ok2), k5), pct(sum(a and b for a, b in zip(ok2, named)), sum(ok2)), pct(sum(ok3), k5), pct(sum(a and b for a, b in zip(ok3, obey)), sum(ok3))]; rows += [[n, dev[j], t[dev[j]], y[j]] for j in range(d)]; print(n, 'voice, sums, sums about new things, named right, sums with a swapped word, used the swapped word', res[n], flush=True)
        save({'res': res, 'rows': rows, 'texts': {f'{k}|{m}|{w}': z[i * L + d:(i + 1) * L] for i, (s, k, m, w) in enumerate(arms)}, 'wrong': wrong}, 'out/learn5-tune.json'); print('LEARN TUNE DONE', took())
    if JOB == 'lean':   # the same files, writing with a lean towards the listed words: how strong a lean, and does anything else suffer?
        F, was = torch.load('out/learn5-fits.pt')['fits'], json.load(open('out/learn5-tune.json', encoding='utf8')); dev = Q['dev']; sm = (Q['dev_sums'] + N['dev_sums'])[::2]; tv, wrong = TUNE5, was['wrong']; T5 = DONE('thoughts5'); t = {**think(dev + [m['q'] for m in sm]), **T5}; d = len(dev); k0 = sum(right3(t[m['q']], m) for m in sm); k5 = sum(right3(t[m['q']], m) for m in tv)
        best = {s: sorted((k for k in was['res'] if k.startswith(s + '|') and k.endswith('|new') and '|1|' in k), key=lambda k: -sum(min(1, x) for x in was['res'][k]))[:2] + [k for k in was['res'] if k.startswith(s + '|') and k.endswith('|0.9|new')] for s in S}; rows, res = [], {}
        for lo, hi in ((3, 10), (5, 10)):
            job, arms = [], [(s, k) for s in S for k in best[s]]
            for s, k in arms:
                x = (int(k.split('|')[1]), F['|'.join(k.split('|')[:3])] * float(k.split('|')[3]), k.split('|')[2]); L_ = lambda q: real(q, t[q], s) if s in LANGS else []; two = lambda b, o: [(a, e if a != b['x'] else (B5[o][s] if s in LANGS else o)) for a, e in (real(b['q'], t[b['q']], s) if s in LANGS else [(b['x'], 0)])]
                job += [(noted(q, t[q], p), x, [e for _, e in p], len(need(q, B5)) if s in LANGS else 0) for q in dev + [b['q'] for b in sm] + [b['q'] for b in tv] for p in [L_(q)]] + [(noted(b['q'], t[b['q']], p), x, [e for _, e in p], len(need(b['q'], B5)) if s in LANGS else 1) for b, o in zip(tv, wrong) for p in [two(b, o)]]
            z = write(job, new=LONG, start=lo, finish=hi); L = d + len(sm) + 2 * len(tv); g = judge([(arms[i][0], j, z[i * L + j]) for i in range(len(arms)) for j in range(d)], dev); print('lean', lo, hi, took(), flush=True)
            for i, (s, k) in enumerate(arms):
                y = z[i * L:(i + 1) * L]; y1, y2, y3 = y[d:d + len(sm)], y[d + len(sm):d + len(sm) + len(tv)], y[-len(tv):]; ok1, ok2, ok3 = [right3(a, b) for a, b in zip(y1, sm)], [right3(a, b) for a, b in zip(y2, tv)], [right3(a, b) for a, b in zip(y3, tv)]
                named = [has(a, B5[b['x']][s]) and bool(pure(b['q'], a, s)) if s in LANGS else has(a, b['x']) for a, b in zip(y2, tv)]; obey = [has(a, B5[o][s] if s in LANGS else o) for a, o in zip(y3, wrong)]; n = f'{k}|{lo}|{hi}'; pct = lambda a, b: round(a / max(1, b), 3)
                res[n] = [pct(sum(g[i * d:(i + 1) * d]), d), pct(sum(ok1), k0), pct(sum(ok2), k5), pct(sum(a and b for a, b in zip(ok2, named)), sum(ok2)), pct(sum(ok3), k5), pct(sum(a and b for a, b in zip(ok3, obey)), sum(ok3))]; rows += [[n, dev[j], t[dev[j]], y[j]] for j in range(d)]; print(n, 'leaning', res[n], flush=True)
                was['texts'][n] = y[d:]
        save({'res': res, 'rows': rows, 'texts': {k: v for k, v in was['texts'].items() if k in res}, 'wrong': wrong}, 'out/learn5-lean.json'); print('LEARN LEAN DONE', took())
