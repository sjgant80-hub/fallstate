# choose.py: from the tuning to the settings the seal freezes. For each skill, over every round of practice and five
# strengths: the share of questions that show it plus its share of the 192 tuning sums must be the best; on a tie, the
# quieter one.   python choose.py <folder>   writes the settings, and one file with the chosen numbers in it
import json, sys, hashlib, torch
D = sys.argv[1]; FILES = {'1': 'copy-fits-b', '2': 'copy-fits-c', '3': 'copy-fits-d', '4': 'copy-fits-e'}
W = json.load(open(f'{D}/copy-fine.json', encoding='utf8'))['res']; sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); F = {k: torch.load(f'{D}/{f}.pt') for k, f in FILES.items()}
out = {'typed': {'layer': 10, 'rule': 'hold', 'strength': .15}}; chosen = dict(F['1']['fits'])
for s in ('direct', 'spanish', 'bullets', 'french', 'analogy'):
    k = max((k for k in W if k.split('|')[1] == s), key=lambda k: (round(sum(W[k]), 6), -float(k.split('|')[4]))); run, _, l, rule, m = k.split('|')
    out[s] = {'layer': int(l), 'rule': rule, 'strength': float(m), 'practice': int(run), 'dev': W[k][0], 'dev_sums': W[k][1]}; chosen[f'{s}|{l}|{rule}'] = F[run]['fits'][f'{s}|{l}|{rule}']; print(s, out[s])
torch.save({**F['1'], 'fits': chosen}, f'{D}/copy-fits.pt'); out['base_sums'] = W['base|base'][1]; out['vectors_sha256'] = sha(f'{D}/copy-fits.pt'); out['practice_sha256'] = sha(f'{D}/book.json')
open(f'{D}/copy-choice.json', 'w', newline='\n').write(json.dumps(out, indent=1)); print('no skill, sums', out['base_sums'])
