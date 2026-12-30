# choose4.py: from round 4's tuning to the settings its seal freezes. For each skill, over both layers, both rules and both
# strengths, the largest of four shares added up: the questions that show it, the sums kept (counted only up to all of them),
# the right sums said properly, and the replies the judge says stay with the thought. Sums kept or said properly below 95 in
# 100 cost three times over, so no gain elsewhere buys a miss there. On a tie, the quieter one.   python choose4.py out
import json, sys, hashlib, torch
D = sys.argv[1]; sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); T = json.load(open(f'{D}/stay-tune.json', encoding='utf8'))['res']; J = {}
for n, _, w in json.load(open(f'{D}/stay-tune-stays.json', encoding='utf8')): J.setdefault(n, []).append(w > .5)
F = torch.load(f'{D}/stay-fits-3.pt'); fits, out = dict(F['fits']), {}; true = {k: sum(v) / len(v) for k, v in J.items()}
total = lambda k: round(T[k][0] + min(1, T[k][1]) + T[k][2] + true[k] - 3 * sum(max(0, .95 - x) for x in T[k][1:3]), 6)
for s in ('direct', 'spanish', 'bullets', 'french', 'analogy'):
    k = max((k for k in T if k.startswith(s + '|') and k.endswith('|new')), key=lambda k: (total(k), -float(k.split('|')[3]))); _, l, rule, m, _ = k.split('|'); o = next(x for x in T if x.startswith(s + '|') and x.endswith('|old'))
    out[s] = {'layer': int(l), 'rule': rule, 'strength': float(m), 'dev': T[k][0], 'dev_sums_kept': T[k][1], 'dev_proper': T[k][2], 'dev_stays': round(true[k], 3)}; print(s, out[s], '| round 3 file', T[o], round(true[o], 3))
torch.save({**F, 'fits': fits}, f'{D}/stay-chosen.pt'); out['vectors_sha256'] = sha(f'{D}/stay-chosen.pt'); out['practice_sha256'] = [sha(f'{D}/say4.json'), sha(f'{D}/talk4.json')]
open(f'{D}/stay-choice.json', 'w', newline='\n').write(json.dumps(out, indent=1))
