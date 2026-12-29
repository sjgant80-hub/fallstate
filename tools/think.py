# think.py: round 3, second look. Think first with the file out, then speak with the file in: the AI's own plain answer is put
# beside the question, and the skill writes the reply. Round 2's exam is spent, so it is practice ground.   python think.py <model> <tag> [out]
import sys, re, json
OUT = sys.argv[3] if len(sys.argv) > 3 else "think"; EXTRA = sys.argv[4] if len(sys.argv) > 4 else ""; sys.argv = ['practice.py', 'look', *sys.argv[1:3]]; exec(open('practice.py', encoding='utf8').read())
def nums(t): return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', t)]
def right3(t, m):   # the last sentence with a number in it; numbers the question gave are set aside, unless one of them is the answer
    t = re.sub(r'(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?![\d])', lambda x: x.group(1) + re.sub(r'\D', '', x.group(2)), t); s = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]
    if not s: return 0
    given = set(nums(m['q'])); a = nums(s[-1]); b = [x for x in a if x not in given or x == m['a']]; return int((b or a)[-1] == m['a'])
WAYS = {   # how the thought is handed over: (question, thought) -> the chat the skill answers
    'speaks at once': lambda q, t: chat(NEUTRAL, q),
    'notes beside the question': lambda q, t: chat(NEUTRAL, f'{q}\n\nNotes, already checked:\n{t}'),
    'worked out below': lambda q, t: chat(NEUTRAL, f'{q}\n\nThis has been worked out already:\n{t}\n\nGive the answer, with the same numbers.'),
    'say it again': lambda q, t: chat(NEUTRAL, 'Please say that again.', [(q, t)]),
    'asked again': lambda q, t: chat(NEUTRAL, q, [(q, t)])}
if __name__ == '__main__':
    st = torch.load(f'out/{TAG}-fits.pt')['fits']; C = json.load(open(f'out/{TAG}-choice.json')); ask, sm = random.Random(8).sample(Q['test'], 50), random.Random(8).sample(Q['test_sums'], 200)
    new = [i for i, m in enumerate(sm) if m['kind'] in Q['kinds']['new']]; n = len(sm); qs = ask + [m['q'] for m in sm]; res = {}; txt = {}
    plain = lambda q: chat(NEUTRAL, q)
    th = {'file out': generate([(plain(q), None) for q in qs], new=220)}
    marks = lambda z: [sum(right3(t, m) for t, m in zip(z, sm)), sum(right3(z[i], sm[i]) for i in new)]
    k0, k1 = marks(th['file out'][len(ask):]); print('no skill', k0, 'of', n, '| unpractised', k1, 'of', len(new), took(), flush=True)
    for way, f in WAYS.items():
        t = th['file out']; rows = [(f(q, a), (C[s]['layer'], st[f"{s}|{C[s]['layer']}|{C[s]['rule']}"] * C[s]['strength'], C[s]['rule'])) for s in S for q, a in zip(qs, t)] + [(f(q, a), None) for q, a in zip(qs, t)]
        z = generate(rows, new=200); L = len(qs); g = judge([(S[k // len(ask)], k % len(ask), z[(k // len(ask)) * L + k % len(ask)]) for k in range(len(S) * len(ask))], ask); res[way] = {}
        for i, s in enumerate([*S, 'no file']):
            x, y = marks(z[i * L + len(ask):(i + 1) * L]); res[way][s] = [round(100 * sum(g[i * len(ask):(i + 1) * len(ask)]) / len(ask)) if s in S else None, round(100 * x / k0), round(100 * y / k1)]
        txt[way] = {s: z[i * L:][:4] + z[i * L + len(ask):][:8] for i, s in enumerate([*S, 'no file'])}; print(way, res[way], took(), flush=True); save({'res': res, 'txt': txt, 'base': [k0, k1], 'thought': th['file out'][:4] + th['file out'][len(ask):][:8]}, f'out/{OUT}.json')
    print('THINK DONE', took())
