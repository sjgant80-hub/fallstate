# letgo.py: round 3, first look. Round 2's exam is spent, so it is practice ground now. Does a skill still show, and does the
# thinking come back, when the skill lets go: after the opening, on numbers, or both?   python letgo.py <model> <tag> [out]
import sys, re, json
OUT = sys.argv[3] if len(sys.argv) > 3 else "letgo"; EXTRA = sys.argv[4] if len(sys.argv) > 4 else ""; sys.argv = ['practice.py', 'look', *sys.argv[1:3]]; exec(open('practice.py', encoding='utf8').read())
def nums(t): return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', t)]
def right3(t, m):   # the last sentence with a number in it; numbers the question gave are set aside, unless one of them is the answer
    t = re.sub(r'(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?![\d])', lambda x: x.group(1) + re.sub(r'\D', '', x.group(2)), t); s = [x for x in re.split(r'(?<=[.!?])\s+|\n+', t) if nums(x)]
    if not s: return 0
    given = set(nums(m['q'])); a = nums(s[-1]); b = [x for x in a if x not in given or x == m['a']]; return int((b or a)[-1] == m['a'])
# how loud the skill is at each word: from the words written so far. digit[id] = that piece of text has a number or a sign in it
digit = torch.tensor([bool(re.search(r'[\d+=×÷*/]|^ ?[x-] ?$', tok.decode([i]))) for i in range(model.config.vocab_size)], device='cuda')
SCHED, STEP, PLUS = [None], [0], [None]
def before(mod, args, kw):
    ids = kw.get('input_ids', args[0] if args else None)
    if SCHED[0] is None or ids is None: return
    B, T = ids.shape; STEP[0] = 0 if T > 1 else STEP[0] + 1; n = STEP[0]; full, rest, num = SCHED[0]
    g = torch.full((B,), 1. if n < full else rest, device='cuda')
    if num is not None and T == 1: g = torch.where(digit[ids[:, -1]], g * num, g)
    if PLUS[0] is not None and T > 1: l, v, hold = PLUS[0]; RULE[l] = (v.cuda().float()[None].expand(B, D), torch.full((B,), hold, device='cuda'))   # a second file, for the thinking, at a layer of its own
    m = torch.zeros(B, T, 1, device='cuda'); m[:, -1, 0] = g; MASK[0] = m
model.register_forward_pre_hook(before, with_kwargs=True)
# (words at full strength, strength after that, strength right after a number or a sign)
WAYS = json.loads(EXTRA) if EXTRA else {'all the way': (999, 1, None), 'with plain 11 push': (999, 1, None, 'plain|11|push'), 'with plain 13 push': (999, 1, None, 'plain|13|push'), 'with plain 11 hold': (999, 1, None, 'plain|11|hold'), 'not on numbers': (999, 1, 0), 'first 16 then .8': (16, .8, None), 'first 16': (16, 0, None)}
if __name__ == '__main__':
    st = torch.load(f'out/{TAG}-fits.pt')['fits']; C = json.load(open(f'out/{TAG}-choice.json')); ask, sm = random.Random(8).sample(Q['test'], 50), random.Random(8).sample(Q['test_sums'], 200);   # at random: the kinds come round in a cycle, so every second one is not a fair half
    res = {}; txt = {}
    b = generate([(chat(NEUTRAL, m['q']), None) for m in sm], new=220); new = [i for i, m in enumerate(sm) if m['kind'] in Q['kinds']['new']]; k0, k1 = sum(right3(t, m) for t, m in zip(b, sm)), sum(right3(b[i], sm[i]) for i in new); print('no skill', k0, 'of', len(sm), '| unpractised', k1, 'of', len(new), flush=True)
    for way, sch in WAYS.items():
        rows = lambda qs: [(chat(NEUTRAL, q), (C[s]['layer'], st[f"{s}|{C[s]['layer']}|{C[s]['rule']}"] * C[s]['strength'], C[s]['rule'])) for s in S for q in qs]
        SCHED[0] = sch[:3]; PLUS[0] = (int(sch[3].split('|')[1]), st[sch[3]], sch[3].endswith('hold')) if len(sch) > 3 else None; a, z = generate(rows(ask)), generate(rows([m['q'] for m in sm]), new=220); SCHED[0] = PLUS[0] = None; MASK[0] = None
        g = judge([(S[k // len(ask)], k % len(ask), t) for k, t in enumerate(a)], ask); n = len(sm)
        res[way] = {s: [round(100 * sum(g[i * len(ask):(i + 1) * len(ask)]) / len(ask)), round(100 * sum(right3(t, m) for t, m in zip(z[i * n:], sm)) / k0), round(100 * sum(right3(z[i * n + j], sm[j]) for j in new) / k1)] for i, s in enumerate(S)}
        txt[way] = {s: [a[i * len(ask):][:6], z[i * n:][:6]] for i, s in enumerate(S)}; print(way, res[way], took(), flush=True); save({'res': res, 'txt': txt, 'base': [k0, k1]}, f'out/{OUT}.json')
    print('LETGO DONE', took())
