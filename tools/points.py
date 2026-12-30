# points.py: round 5's first look. The thought is cut into its points, and the file says them one at a time, as an interpreter
# does, in place of the whole thought in one go. Asked on round 3's exam questions, which are used up and public.
#   python points.py <model> copy probe     then   python stay.py <teacher> big judge points
import re, sys, json
def points(t, most=4):
    """a thought -> its points, in order: list items and sentences, without the marks, the lead-ins or a last piece cut short"""
    out = []
    for line in t.replace('**', '').split('\n'):
        line = re.sub(r'^\s*(?:[-*•#]+|\d+[.)])\s*', '', line).strip()
        for s in re.split(r'(?<=[.!?])\s+(?=[A-Z])', line):
            if len(s.split()) >= 4 and re.search(r'[.!?]["\')]?$', s): out.append(s)
    return out[:most] or [t.strip()]
if __name__ == '__main__':
    ME = sys.argv[3]; sys.argv = ['stay.py', sys.argv[1], sys.argv[2], 'none']; exec(open('stay.py', encoding='utf8').read())
    F, c = torch.load('out/stay-chosen.pt')['fits'], json.load(open('out/stay-choice.json')); qs = json.load(open('questions-3.json', encoding='utf8'))['test']; t = think(qs); cut = [points(t[q]) for q in qs]
    print('points each', round(sum(map(len, cut)) / len(cut), 2), took(), flush=True); x = {s: (c[s]['layer'], F[f"{s}|{c[s]['layer']}|{c[s]['rule']}"] * c[s]['strength'], c[s]['rule']) for s in S}; rows = []
    for name in ('whole', 'lead', 'points'):   # lead: the same few points, but all at once, so cutting alone is told from taking turns
        job = [(s, i, p) for s in S for i, q in enumerate(qs) for p in (cut[i] if name == 'points' else ['\n'.join(cut[i])] if name == 'lead' else [t[q]])]
        z = generate([(said(qs[i], p), x[s]) for s, i, p in job], new=LONG); got = {}
        for (s, i, _), y in zip(job, z): got.setdefault((s, i), []).append(y.strip())
        for s in S:
            a = [(' ' if s != 'bullets' else '\n').join(got[(s, i)]) for i in range(len(qs))]; on = sum(score2(s, y) for y in a); print(name, s, 'voice', on, 'words', round(sum(len(y.split()) for y in a) / len(a)), took(), flush=True); rows += [[f'{name}|{s}|{i}', q, t[q], y] for i, (q, y) in enumerate(zip(qs, a))]
    save({'rows': rows}, 'out/points.json'); print('POINTS DONE', took())
