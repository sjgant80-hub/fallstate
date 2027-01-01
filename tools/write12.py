# write11.py: round 11. New jobs, each known only by a few finished examples. Every way of handing the AI that job writes the same fresh notes.
#   python write11.py <jobs.json> <maker.pt> <AI> <out.json> <arms, by comma>
#     bare: nothing · rule: told the form in one sentence · shown-N: the N examples put in front of every question · made-N: the maker's file, read off N examples
#     polish-N: the maker's file, then 40 steps of practice on those N · practised-N: 220 steps of practice on those N, and no maker · swapped-N: the next job's made file
#   <maker> is the trained maker (.pt), or the very file the page reads (maker.json beside maker.bin)
#   With SEAL-13.json beside it, it first checks every sealed file it holds, and writes the seal's own hash beside the answers.
#     noopen-N: made-N, without its set openings · openonly-N: the set openings and no skill
import sys, json, os, hashlib, torch
import space10_core as C, ais10
from frame12 import Frame
from space10_core import took, load
from maker11 import Maker, read, ready, place, E, m, A
src, mk, key, out, arms = sys.argv[1:6]; J = load(src)['jobs']; h = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); SEAL = ''
if os.path.exists('SEAL-13.json'):
    F = load('SEAL-13.json')['files']; have = {os.path.basename(f): x for f, x in F.items() if os.path.exists(os.path.basename(f))}; bad = [f for f, x in have.items() if h(f) != x]; assert not bad and os.path.basename(src) in have and os.path.basename(mk) in have, ('not the sealed file', bad); print('sealed files checked here:', len(have), 'of', len(F)); SEAL = h('SEAL-13.json')
if mk.endswith('.pt'): D = torch.load(mk, weights_only=False); M = Maker(D['M']['line.weight'].shape[1]).cuda(); M.load_state_dict(D['M']); M.scale = D['scale']; spot = lambda x: m + M(x) @ A.T
else:
    H = load(mk); raw = bytearray(open(mk.replace('.json', '.bin'), 'rb').read()); assert hashlib.sha256(raw).hexdigest() == H['sha256']; K, d, w = H['K'], H['d'], H['wide']; at = 0
    def take(n, t, shape): global at; x = torch.frombuffer(raw, dtype=t, count=n, offset=at).clone().view(shape).cuda().float(); at += n * (4 if t == torch.float32 else 1); return x
    mid, c, e, sl, st, su = [take(n, torch.float32, (n,)) for n in (d, K, w, K, w, K)]; L, T, U = take(K * d, torch.int8, (K, d)) * sl[:, None], take(w * d, torch.int8, (w, d)) * st[:, None], take(K * w, torch.int8, (K, w)) * su[:, None]; spot = lambda x: c + (x - mid) @ L.T + torch.nn.functional.gelu((x - mid) @ T.T + e) @ U.T
home = ready('home'); ids = list(range(len(J))); rows = {'home': {i: home.spell([(x['in'], x['out']) for x in J[i]['examples']]) for i in ids}}; X = [read(home, rows['home'][i]).flatten(1).float().cuda() for i in ids]; Z = {}
def made(n, f=None):
    with torch.no_grad(): return (f or spot)(torch.stack([x[:n].mean(0) for x in X]))
for arm in arms.split(','):
    kind, _, n = arm.split('+')[0].partition('-'); n, _, loud = n.partition('x'); n, loud = int(n or 0), float(loud or 1); few = {'home': {i: rows['home'][i][:n] for i in ids}}
    if kind in ('made', 'noopen'): Z[arm] = made(n)
    if kind == 'swapped': Z[arm] = made(n).roll(1, 0)
    if kind.startswith('polish'): Z[arm] = C.places([home], E, few, ids, steps=int(kind[6:] or 40), per=min(6, n), lr=.04, pull=.03, inside=(m, A), prior=made(n, M))
    if kind == 'practised': Z[arm] = C.places([home], E, few, ids, steps=220, per=min(6, n), lr=.04, pull=.03, inside=(m, A))
print('places', took(), flush=True); json.dump({k: [[round(float(v), 5) for v in r] for r in z.cpu()] for k, z in Z.items()}, open(out.replace('.json', '-places.json'), 'w'))
if key == 'home': a = home
else: del home; torch.cuda.empty_cache(); a = ready(key)
res = {}; LEAN, SOFT, desk0 = float(os.environ.get('LEAN', 1)), float(os.environ.get('SOFT', 4)), ais10.Desk
class Both(desk0):   # the desk as it was, then the frame
    def __init__(self, ai, rows, start): super().__init__(ai, rows, start); self.frame = Frame(ai, [(o or {}).get('frame') for o in rows], start, SOFT, [((o or {}).get('lean') or [('', 0)])[0][0] for o in rows])
    def __call__(self, seq, scores): return self.frame(seq, super().__call__(seq, scores))
ais10.Desk = Both
for arm in arms.split(','):
    kind, _, n = arm.split('+')[0].partition('-'); n, _, loud = n.partition('x'); n, loud = int(n or 0), float(loud or 1); who = [(i, f) for i in ids for f in range(len(J[i]['fresh']))]
    framed, n_own = arm.endswith('+f') or arm.endswith('+o'), arm.endswith('+o')
    def prompt(i, q):
        if kind == 'rule': return a.chat(f"{q}\n\n{J[i]['rule']}")
        if kind == 'shown': return a.chat(q, [(x['in'], x['out']) for x in J[i]['examples'][:n]])
        return a.chat(q)
    v = None if arm not in Z else C.push(E[a.key], Z[arm].cuda().float(), a).cpu() * loud; op = lambda i: (J[(i - 1) % len(J)] if kind == 'swapped' else J[i]).get('opens') or None
    fr = lambda i: (J[(i - 1) % len(J)] if kind == 'swapped' and not n_own else J[i]).get('frame') if framed else None
    desk = lambda i, q: {'lean': [(q, LEAN)], 'frame': fr(i), 'fence': None, 'opens': (op(i), float(os.environ.get('OPEN', 6))) if kind not in ('bare', 'rule', 'shown', 'noopen') and op(i) and not framed else None} if framed or kind not in ('bare', 'rule', 'shown') else None
    t = a.write([(prompt(i, J[i]['fresh'][f]['in']), None if v is None else v[i], desk(i, J[i]['fresh'][f]['in'])) for i, f in who], bs=32 if kind == 'shown' else 96, again=1.0)
    res[arm] = [{'job': i, 'fresh': f, 'text': x} for (i, f), x in zip(who, t)]; print(a.key, arm, took(), flush=True); json.dump({'seal': SEAL, 'ai': a.name, 'sha': a.sha, 'arms': res}, open(out, 'w', encoding='utf8'), ensure_ascii=False)
