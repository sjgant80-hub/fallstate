# choose5.py: from round 5's tuning to the settings its seal freezes. First the lean towards the listed words, one for all five
# skills, then a layer and a rule for each. The score is six shares added up: the questions that show the skill, the sums kept,
# the sums about new things kept (each counted only up to all of them), those said properly, the swapped word used when the list
# swaps one, and the replies the judge says stay with the thought. Below 95 in 100 sums kept or said properly, or 90 in 100
# swapped words used, each missing share costs three times over. On a tie, the gentler lean.   python choose5.py out
import json, sys, hashlib, torch
D = sys.argv[1]; sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); T = json.load(open(f'{D}/learn5-lean.json', encoding='utf8'))['res']; J = {}
for n, _, w in json.load(open(f'{D}/learn5-lean-stays.json', encoding='utf8')): J.setdefault(n, []).append(w > .5)
F = torch.load(f'{D}/learn5-fits.pt'); out = {}; true = {k: sum(v) / len(v) for k, v in J.items()}; low = lambda x, bar: 3 * max(0, bar - x); S = ('direct', 'spanish', 'bullets', 'french', 'analogy')
total = lambda k: round(T[k][0] + min(1, T[k][1]) + min(1, T[k][2]) + T[k][3] + T[k][5] + true[k] - sum(low(x, .95) for x in T[k][1:4]) - low(T[k][5], .9), 6)
pick = lambda s, lean: max((k for k in T if k.startswith(s + '|') and k.endswith(lean)), key=total)
leans = sorted({'|' + '|'.join(k.split('|')[-2:]) for k in T}, key=lambda x: [int(y) for y in x[1:].split('|')]); sums = {x: round(sum(total(pick(s, x)) for s in S), 3) for x in leans}; lean = max(leans, key=lambda x: sums[x]); print('leans', sums)
for s in S:
    k = pick(s, lean); _, l, rule, m = k.split('|')[:4]
    out[s] = {'layer': int(l), 'rule': rule, 'strength': float(m), 'dev': T[k][0], 'dev_sums_kept': T[k][1], 'dev_new_kept': T[k][2], 'dev_proper': T[k][3], 'dev_own': T[k][5], 'dev_stays': round(true[k], 3)}; print(s, out[s])
start, finish = (int(x) for x in lean[1:].split('|')); out['lean'] = {'start': start, 'finish': finish}
torch.save({**F, 'fits': dict(F['fits'])}, f'{D}/learn5-chosen.pt'); out['vectors_sha256'] = sha(f'{D}/learn5-chosen.pt'); out['practice_sha256'] = [sha(f'{D}/say4.json'), sha(f'{D}/talk5.json')]
open(f'{D}/learn5-choice.json', 'w', newline='\n').write(json.dumps(out, indent=1))
