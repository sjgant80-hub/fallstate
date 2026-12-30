# stay.py: round 4. The files practise again, from round 3's, on the clean practice of tools/pure.py: sums said in the language
# and about the right thing, and ordinary questions where the reply says what the thought said. No weight moves.
#   python stay.py <model> copy fit         practise at layers 6 and 8, both rules
#   python stay.py <model> copy more        the second pass: longer, on the practice as the teacher wrote it the second time,
#                                           with the eight kinds of sum the exam draws on half the time in every step
#   python stay.py <model> copy last        the third pass, Spanish alone: the pens sums, with answers written by hand
#   python stay.py <model> copy tune        every file, at two strengths, on questions and sums kept for tuning
#   python stay.py <teacher> big judge <f>  does each reply in out/<f>.json say only what its thought said? the bigger AI reads both
import sys, re, json, os
if __name__ == '__main__':
    DO5, ARG = sys.argv[3], (sys.argv[4] if len(sys.argv) > 4 else ''); P4 = open('pure.py', encoding='utf8').read(); prac = open('practice.py', encoding='utf8').read(); code = open('speak.py', encoding='utf8').read()
    if DO5 == 'judge':
        a = "AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float32 if MODE == 'fit' else torch.float16).cuda().eval()"; assert prac.count(a) == 1
        prac = prac.replace(a, "AutoModelForCausalLM.from_pretrained(NAME, quantization_config=__import__('transformers').BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_compute_dtype=torch.bfloat16, bnb_4bit_quant_type='nf4'), device_map={'': 0}).eval()")
    b = "exec(open('practice.py', encoding='utf8').read())"; assert code.count(b) == 1
    sys.argv = ['speak.py', sys.argv[1], sys.argv[2], 'speak', 'none']; exec(code.replace(b, 'exec(prac)')); exec(P4[P4.index('W = lambda s:'):P4.index("if __name__ == '__main__':\n    N = ")])
    N = json.load(open('practice-4.json', encoding='utf8')); DONE = lambda f: json.load(open(f'out/{f}.json', encoding='utf8'))
@torch.no_grad() if 'torch' in globals() else (lambda f: f)
def stays(rows, bs=24):
    """rows: [(question, thought, reply)] -> how sure the bigger AI is that the reply says only what the notes say, 0 to 1"""
    ask = 'Here is a question, some notes, and a reply.\n\nQuestion: {}\n\nNotes:\n{}\n\nReply:\n{}\n\nThe reply may be shorter than the notes, in another language, or start with a comparison. Leaving that aside, does every fact and instruction in the reply agree with the notes, and does the reply make sense? Answer Yes or No.'
    p = [chat(NEUTRAL, ask.format(q, t.strip(), a.strip())) for q, t, a in rows]; order = sorted(range(len(p)), key=lambda i: len(p[i])); out = [0] * len(p); y, n = (tok(w, add_special_tokens=False).input_ids[0] for w in ('Yes', 'No'))
    for k in range(0, len(p), bs):
        ix = order[k:k + bs]; enc = tok([p[i] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); z = model(**enc, use_cache=False).logits[:, -1, [y, n]].float().softmax(-1)[:, 0]
        for i, v in zip(ix, z.tolist()): out[i] = round(v, 4)
    return out
if __name__ == '__main__':
    if DO5 in ('fit', 'more', 'last'):
        T1 = {**DONE('thoughts'), **DONE('thoughts4')}; ALL = {**SUMS, **{m['q']: m for m in N['practice_sums']}}; KIND = {q: m['kind'] for q, m in ALL.items()}; names = S + ['plain']; LANG = ('spanish', 'french')
        say, talk = DONE('say4'), DONE('talk4'); say = {s: [x for x in say[s] if s not in LANG or pure(x[0], x[1], s) and thing4(x[0], x[1], s)] for s in names}
        print('sums', {s: [len(say[s]), len({KIND[x[0]] for x in say[s]})] for s in names}, 'talk', {s: len(talk[s]) for s in names}, flush=True)
        model.float(); W3 = torch.load('out/speak-chosen.pt'); W2 = torch.load('out/speak-fits-on.pt'); WARM, norms, mean = {**W2['fits'], **{k: v for k, v in torch.load('out/speak-fits-pic.pt')['fits'].items() if k.startswith('analogy')}}, W3['norms'], W3['means']; fits = {}; steps, per = 260, 9
        OFTEN, MORE_ = {'shop', 'coins', 'share', 'pages', 'bus', 'price', 'paint', 'tickets'}, DO5 == 'more'
        if MORE_: WARM = {**torch.load('out/stay-fits.pt')['fits'], **{k: v for k, v in WARM.items() if k.startswith('bullets')}}; steps, per = 460, 10; talk['direct'] = [x for x in talk['direct'] if len(words(x[1])) <= 32]; print('short talk', len(talk['direct']), {s: sum(KIND[x[0]] in OFTEN for x in say[s]) for s in names}, flush=True)
        def mix(s, r):
            by = {}; [by.setdefault(KIND[x[0]], []).append(x) for x in say[s]]; ks = sorted(by); a = r.sample([k for k in ks if k in OFTEN], 3) + r.sample([k for k in ks if k not in OFTEN], 3) if MORE_ else r.sample(ks, 5); return [r.choice(by[k]) for k in a] + r.sample(talk[s], per - len(a))
        a = code.index("    for layer in ((8,) if DO == 'pic' else (6, 8)):"); z = code.index("    print('SPEAK FIT DONE', took())"); FILE, DO, log = 'out/stay-fits-2.pt' if MORE_ else 'out/stay-fits.pt', 'on', []
        if DO5 == 'last':
            W5 = torch.load('out/stay-fits-2.pt'); WARM, names, steps, per, fits, FILE = W5['fits'], ['spanish'], 200, 27, dict(W5['fits']), 'out/stay-fits-3.pt'; OFTEN = {'shop', 'coins', 'share', 'pages', 'bus', 'price', 'paint', 'tickets'} - {'shop'}
            HAND = ('Quedan {} bolígrafos.', 'En la tienda quedan {} bolígrafos.', 'A la tienda le quedan {} bolígrafos.', 'La tienda tiene ahora {} bolígrafos.'); pens = [q for q in ALL if 'many pens' in q and q in T1 and right3(T1[q], ALL[q])]
            say['spanish'] = [x for x in say['spanish'] if x[0] not in pens] + [[q, h.format(ALL[q]['a']), 'say'] for q in pens for h in HAND]; print('pens by hand', len(pens), flush=True)
            def mix(s, r):
                by = {}; [by.setdefault(KIND[x[0]], []).append(x) for x in say[s]]; a = [KIND[pens[0]]] * 4 + r.sample([k for k in sorted(by) if k in OFTEN], 6) + r.sample([k for k in sorted(by) if k not in OFTEN and k != KIND[pens[0]]], 9); return [r.choice(by[k]) for k in a] + r.sample(talk[s], per - len(a))
        exec('\n'.join(l[4:] for l in code[a:z].split('\n'))); print('STAY FIT DONE', took())   # the same practice loop as round 3
    if DO5 == 'tune':
        F = torch.load('out/stay-fits-3.pt')['fits']; dev = Q['dev']; sm = Q['dev_sums'] + N['dev_sums']; qs = dev + [m['q'] for m in sm]; t = think(qs); k0 = sum(right3(t[m['q']], m) for m in sm); L, d = len(qs), len(dev); print('thought right', k0, 'of', len(sm), took(), flush=True)
        old, was = torch.load('out/speak-chosen.pt')['fits'], json.load(open('out/speak-choice.json')); arms = [(s, f"{s}|{was[s]['layer']}|{was[s]['rule']}", was[s]['strength'], 'old') for s in S] + [(s, k, m, 'new') for s in S for k in F if k.startswith(s + '|') for m in (.9, 1)]
        z = generate([(said(q, t[q]), (int(k.split('|')[1]), (old if w == 'old' else F)[k] * m, k.split('|')[2])) for s, k, m, w in arms for q in qs], new=LONG); g = judge([(arms[i][0], j, z[i * L + j]) for i in range(len(arms)) for j in range(d)], dev); res = {}; ask = []
        for i, (s, k, m, w) in enumerate(arms):
            y = z[i * L + d:(i + 1) * L]; ok = [right3(a, b) for a, b in zip(y, sm)]; clean = [(pure(b['q'], a, s) and thing4(b['q'], a, s)) if s in ('spanish', 'french') else about_it(b['q'], a) and score2(s, a) for a, b in zip(y, sm)]
            res[f'{k}|{m}|{w}'] = [round(sum(g[i * d:(i + 1) * d]) / d, 3), round(sum(ok) / k0, 3), round(sum(o and bool(c) for o, c in zip(ok, clean)) / max(1, sum(ok)), 3)]; ask += [[f'{k}|{m}|{w}', dev[j], t[dev[j]], z[i * L + j]] for j in range(d)]; print(f'{k}|{m}|{w}', 'voice, sums, right ones said properly', res[f'{k}|{m}|{w}'], flush=True)
        save({'res': res, 'right': k0, 'rows': ask, 'sums': {f'{k}|{m}|{w}': z[i * L + d:(i + 1) * L]for i, (s, k, m, w) in enumerate(arms)}}, 'out/stay-tune.json'); print('STAY TUNE DONE', took())
    if DO5 == 'judge':   # out/<f>.json holds rows of [name, question, thought, reply]
        o = DONE(ARG); r = o['rows']; import random as R; shuf = [r[(i + 7) % len(r)][2] for i in range(len(r))]; v = stays([x[1:] for x in r]); names_ = list(dict.fromkeys(x[0] if DONE and ARG == 'stay-tune' else x[0].rsplit('|', 1)[0] for x in r))
        wrong = stays([(x[1], s_, x[3]) for x, s_ in list(zip(r, shuf))[::5]]); print('with another question\'s notes, share it calls true to them', round(sum(w > .5 for w in wrong) / len(wrong), 3), flush=True)
        for n_ in names_: a = [w for x, w in zip(r, v) if x[0] == n_ or x[0].rsplit('|', 1)[0] == n_]; print(n_, 'stays with the thought', round(sum(w > .5 for w in a) / len(a), 3), 'mean', round(sum(a) / len(a), 3), flush=True)
        save([[x[0], x[1], w] for x, w in zip(r, v)], f'out/{ARG}-stays.json'); print('JUDGE DONE', took())
