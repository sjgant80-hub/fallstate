# space10_core.py: round 10. The sums that space10.py and bridge10.py share.
# One shared skill space. A skill is a place z in it, K numbers. Each AI has one dock, a table that turns a place into a push at three of its
# layers. The docks and the places of the practice skills are learned together, from what the skill makes each AI WRITE, so a place comes to mean the same in all of them.
# Then everything is locked, and a job nobody practised is given a place through ONE AI only. What the other AIs do with that place is the bridge.
#   python space10.py learn <tag> <K> <steps>        out/space-<tag>.pt    docks and places, with the kept-back skills tried every so often
#   python space10.py mint <tag> <which AIs>         out/mint-<tag>-<AIs>.pt   a place for each job, through those AIs' docks only
#   python space10.py full <tag>                     what an AI can do with a push of its own at the same layers, no space at all: the re-mint control
import sys, json, math, random, time, torch
from ais10 import AI
t0 = time.time(); took = lambda: f'{time.time() - t0:.0f}s'; torch.manual_seed(10); R = random.Random(10); load = lambda f: json.load(open(f, encoding='utf8'))
ALL = ('home', 'little', 'other'); JOBS = ('reply', 'complaint', 'text', 'board', 'todo', 'letter', 'note', 'plain')
def practice(): return {int(k): v for k, v in load('out/said10.json').items() if len(v) >= (12 if int(k) < 640 else 6)}
def rows_of(ais, sets):   # every answer, spelt the way each AI spells: { AI: { skill: [(ids, start)] } }, the same rows in the same order for all
    out = {a.key: {} for a in ais}
    flat = [x for some in sets.values() for x in some]; spelt = [[] for _ in ais]; at = 0   # spelt in big batches: a word table is quick when it is asked once
    for c in range(0, len(flat), 4000): [z.extend(a.spell(flat[c:c + 4000])) for a, z in zip(ais, spelt)]
    for k, some in sets.items():
        got = [z[at:at + len(some)] for z in spelt]; at += len(some); keep = [i for i in range(len(some)) if all(g[i] for g in got)]
        for a, g in zip(ais, got): out[a.key][k] = [g[i] for i in keep]
    return out
def sizes(ai, rows): s = ai.states(rows); return s.norm(dim=-1).mean(0), s
def parts(ai, pairs, room=6500):   # pairs = [(who, (ids, start))], shortest first, in groups of about as many words as this card can hold for this AI, so none runs out of room
    room = room * 1536 * 28 // (ai.d * ai.n); out = [[]]
    for p in pairs:
        if out[-1] and (len(out[-1]) + 1) * -(-len(p[1][0]) // 16) * 16 > room: out.append([])
        out[-1].append(p)
    return out
def push(E, z, ai): return torch.einsum('bk,kjd->bjd', z, E) * ai.size[None, :, None]   # rows x 3 x d, in the AI's own size at each place
def loss(ai, E, z, rows, dull=.02):
    v = push(E, z, ai); each = ai.nll(rows, v); loud = (v.norm(dim=-1) / ai.size[None]).pow(2).sum(1); return each, (each + dull * loud).mean()
def frame(Z, least=.05):   # the region the practice skills live in: its middle, and how far they spread each way. A place is looked for in this frame, so a way nobody practised is dear to go
    Z = Z.float(); m = Z.mean(0); C = torch.cov(Z.T); w, V = torch.linalg.eigh(C); return m.cuda(), (V * w.clamp_min(least * w.mean()).sqrt() @ V.T).cuda()
def places(ais, E, rows, keys, steps=240, per=3, lr=.03, prior=None, pull=.002, log='', inside=None):   # a place for each skill, through the docks of `ais`, which stay as they are. inside = a frame: looked for there, and `pull` is the price of going far from its middle
    K = E[ais[0].key].shape[0]; Z = torch.nn.Parameter(torch.zeros(len(keys), K, device='cuda') if prior is None else prior.clone().cuda()); opt = torch.optim.Adam([Z], lr=lr, betas=(.9, .98)); r = random.Random(3); top = max(1, 160 // per); at = (lambda x: x) if inside is None else (lambda x: inside[0] + x @ inside[1])
    for step in range(steps):
        for g in opt.param_groups: g['lr'] = lr * min(1, (step + 1) / 10) * (1 - .9 * step / steps)
        some = list(range(len(keys))) if len(keys) <= top else r.sample(range(len(keys)), top); opt.zero_grad(); say = []
        for a in ais:
            pairs = [(i, x) for i in some for x in r.sample(rows[a.key][keys[i]], min(per, len(rows[a.key][keys[i]])))]; pairs.sort(key=lambda p: len(p[1][0]))
            for part in parts(a, pairs):
                who = torch.tensor([i for i, _ in part], device='cuda'); each, l = loss(a, E[a.key], at(Z[who]), [x for _, x in part]); (l * len(part) / len(pairs)).backward(); say.append(float(each.mean()))
        (pull * Z[some].pow(2).mean()).backward(); opt.step()
        if log and step in (0, steps // 3, steps - 1): print('   ', log, step, round(sum(say) / len(say), 3), took(), flush=True)
    return at(Z.detach())
@torch.no_grad()
def surprise(ai, E, Z, rows, keys, take=8, skip=0):   # for each skill, with its place in and with nothing in
    out = []
    pairs = [(i, x) for i, k in enumerate(keys) for x in rows[ai.key][k][skip:skip + take]]; z = torch.zeros(len(keys), device='cuda'); n = z.clone()
    pairs.sort(key=lambda p: len(p[1][0]))
    for part in parts(ai, pairs, 13000):
        who = torch.tensor([i for i, _ in part], device='cuda'); each = ai.nll([x for _, x in part], None if Z is None else push(E, Z[who], ai)); z.index_add_(0, who, each); n.index_add_(0, who, torch.ones_like(each))
    return z / n
