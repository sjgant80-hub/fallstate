# choose3.py: from round 3's tuning to the settings its seal freezes. For each skill, over the practice that says the thought
# and the extra practice paint a picture had, both layers, both rules and every strength, the largest of three shares added up:
# the questions that show it, the sums kept (counted only up to all of them), and, for the skills that answer in English, the
# right sums that name the thing asked. On a tie, the quieter one.   python choose3.py out
import json, sys, hashlib, os, torch
D = sys.argv[1]; sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); FILES = {'-on': 'second', '-pic': 'third'}; W, F = {}, {}
for tag, name in FILES.items():
    if os.path.exists(f'{D}/speak-tune{tag}.json'): F[name] = torch.load(f'{D}/speak-fits{tag}.pt'); W.update({(name, *k.split('|')): v for k, v in json.load(open(f'{D}/speak-tune{tag}.json', encoding='utf8'))['res'].items()})
last = F['second']; chosen, out = dict(last['fits']), {}
for s in ('direct', 'spanish', 'bullets', 'french', 'analogy'):
    k = max((k for k in W if k[1] == s), key=lambda k: (round(W[k][0] + min(1, W[k][1]) + (1 if W[k][3] is None else W[k][3] / W[k][1]), 6), -float(k[4]))); run, _, l, rule, m = k
    out[s] = {'layer': int(l), 'rule': rule, 'strength': float(m), 'practice': run, 'dev': W[k][0], 'dev_sums_kept': W[k][1], 'dev_named': W[k][3]}; chosen[f'{s}|{l}|{rule}'] = F[run]['fits'][f'{s}|{l}|{rule}']; print(s, out[s])
torch.save({**last, 'fits': chosen}, f'{D}/speak-chosen.pt'); out['vectors_sha256'] = sha(f'{D}/speak-chosen.pt'); out['practice_sha256'] = sha(f'{D}/say-clean.json')
open(f'{D}/speak-choice.json', 'w', newline='\n').write(json.dumps(out, indent=1))
