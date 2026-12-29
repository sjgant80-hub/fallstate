# typed3.py: should a file made on the page from typed answers speak from a thought too, or at once? On tuning questions only.
#   python typed3.py <model> <tag>
import sys; sys.argv = ['speak.py', *sys.argv[1:3], 'typed3', 'none']; exec(open('speak.py', encoding='utf8').read())
c = json.load(open(f'out/{TAG}-choice.json'))['typed']; tl, trule, tk = c['layer'], c['rule'], c['strength']; ts = typed_states(json.load(open('out/book.json', encoding='utf8'))); dev = Q['dev']; sm = Q['dev_sums'][::2]; qs = dev + [m['q'] for m in sm]; t = think(qs); res = {}
arms = []
for s in S:
    a, b = ts[s]; u = (a - b)[:, tl].mean(0); u = u / u.norm()
    for k in (tk, .3, .5): arms.append((s, k, u * (float((a[:, tl] @ u).mean()) + k * float(b[:, tl].norm(dim=-1).mean()))))
k0 = sum(right3(t[m['q']], m) for m in sm); L, d = len(qs), len(dev)
for way, f in (('at once', lambda q: plain(q)), ('from a thought', lambda q: said(q, t[q]))):
    z = generate([(f(q), (tl, v, trule)) for s, k, v in arms for q in qs], new=160); g = judge([(arms[i][0], j, z[i * L + j]) for i in range(len(arms)) for j in range(d)], dev)
    for i, (s, k, _) in enumerate(arms): print(way, s, k, 'voice', round(sum(g[i * d:(i + 1) * d]) / d, 2), 'sums', round(sum(right3(x, m) for x, m in zip(z[i * L + d:(i + 1) * L], sm)) / k0, 2), flush=True)
print('TYPED3 DONE', took())
