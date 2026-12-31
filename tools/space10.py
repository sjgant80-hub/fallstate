# space10.py: round 10. One shared skill space. A skill is a place z in it, K numbers. Each AI has one dock, a table that turns a place into a push at three of its
# layers. The docks and the places of the practice skills are learned together, from what the skill makes each AI WRITE, so a place comes to mean the same in all of them.
# Then everything is locked, and a job nobody practised is given a place through ONE AI only. What the other AIs do with that place is the bridge.
#   python space10.py learn <tag> <K> <steps>        out/space-<tag>.pt    docks and places, with the kept-back skills tried every so often
#   python space10.py mint <tag> <which AIs>         out/mint-<tag>-<AIs>.pt   a place for each job, through those AIs' docks only
#   python space10.py full <tag>                     what an AI can do with a push of its own at the same layers, no space at all: the re-mint control
import sys, os
from space10_core import *
#   python space10.py learn <tag> <K> <steps> <lrE,lrZ> <from tag>     goes on from a space already learned
#   python space10.py follow <tag> <from tag> <steps> [lrE] [updates]     the first AI's dock is locked. Every practice skill is given its place again, through that AI alone, the way a
#                                                    real cartridge gets one, and each guest's dock learns to read places made that way. A new AI joins the same way: a dock for it, and no file changes
JOB, TAG = sys.argv[1], sys.argv[2]
if JOB == 'learn':
    K, STEPS = int(sys.argv[3]), int(sys.argv[4]); lrE, lrZ = [float(x) for x in (sys.argv[5:] or ['2e-4,2e-2'])[0].split(',')]; ais = [AI(k) for k in ALL]; S = load('skills-10.json'); P = practice(); SAVED = 'out/start.pt'; old = torch.load(SAVED, weights_only=False) if os.path.exists(SAVED) else {}; rows = old.get('rows') or rows_of(ais, P); keys = [k for k in P if not S[k]['kept'] and len(rows['home'][k]) >= 6]; kept = [k for k in P if S[k]['kept'] and len(rows['home'][k]) >= 16]; print(len(keys), 'practice skills,', len(kept), 'kept back', took(), flush=True)
    X = old.get('X') or {}
    for a in ais:   # the start: how each skill's answers sit apart from all the others, in all three at once
        if a.key in X: a.size = old['size'][a.key].cuda(); continue
        a.size, s = sizes(a, [x for k in keys + kept for x in rows[a.key][k][:4]]); a.size = a.size.cuda(); s = s.view(len(keys) + len(kept), -1, 3, a.d).mean(1) if all(len(rows[a.key][k][:4]) == 4 for k in keys + kept) else torch.stack([y.mean(0) for y in s.split([len(rows[a.key][k][:4]) for k in keys + kept])]); X[a.key] = (s - s[:len(keys)].mean(0)) / a.size.cpu()[None, :, None]; print('states', a.key, took(), flush=True)
    if not old: torch.save({'rows': rows, 'X': X, 'size': {a.key: a.size.cpu() for a in ais}}, SAVED)
    M = torch.cat([X[a.key][:len(keys)].flatten(1) for a in ais], 1); U, s, _ = torch.linalg.svd(M, full_matrices=False); K = min(K, U.shape[1]); print('the first places explain', [round(float(s[:k].pow(2).sum() / s.pow(2).sum()), 2) for k in (32, 64, 128, K)])
    Z0 = U[:, :K] * math.sqrt(len(keys)); E0 = {a.key: torch.linalg.lstsq(Z0, X[a.key][:len(keys)].flatten(1)).solution.view(K, 3, a.d) for a in ais}   # the arithmetic docks: states lined up, nothing learned
    Z = torch.nn.Parameter(Z0.cuda().float()); E = {k: torch.nn.Parameter(v.cuda().float()) for k, v in E0.items()}; opt = torch.optim.Adam([{'params': [Z], 'lr': lrZ}, {'params': list(E.values()), 'lr': lrE}], betas=(.9, .98)); base = [g['lr'] for g in opt.param_groups]; r = random.Random(10); keep = {}
    if len(sys.argv) > 6:   # goes on from a space already learned. Skills it never met start where the arithmetic puts them, moved the way learning moved the ones it knows
        W = torch.load(f'out/space-{sys.argv[6]}.pt', weights_only=False); E = {k: torch.nn.Parameter(v.cuda().float()) for k, v in W['E'].items()}; now = {k: i for i, k in enumerate(keys)}; both = [k for k in W['keys'] if k in now]; flat = lambda D: torch.cat([D[k].float().flatten(1) for k in ALL], 1); at = torch.linalg.lstsq(flat(W['E0']).T, flat({k: x[:len(keys)] for k, x in X.items()}).T).solution.T
        A, B = at[[now[k] for k in both]], W['Z'][[W['keys'].index(k) for k in both]].float(); M = torch.linalg.solve(A.T @ A + .1 * A.pow(2).sum() / A.shape[1] * torch.eye(A.shape[1]), A.T @ B); Z = torch.nn.Parameter((at @ M).cuda()); Z.data[[now[k] for k in both]] = B.cuda(); K = Z.shape[1]; E0, Z0 = W['E0'], at; print('goes on from', len(both), 'skills to', len(keys), 'places of size', round(float(Z.data.norm(dim=1).mean()), 1)); opt = torch.optim.Adam([{'params': [Z], 'lr': lrZ}, {'params': list(E.values()), 'lr': lrE}], betas=(.9, .98))
    bare = {a.key: surprise(a, None, None, rows, kept, skip=8) for a in ais}
    def look(step):
        F = {k: v.detach() for k, v in E.items()}; own = {}
        zs = places(ais[:1], F, {a.key: {k: v[:8] for k, v in rows[a.key].items() if k in kept} for a in ais}, kept, steps=70, per=2, lr=.05); line = {}
        for a in ais[1:]: own[a.key] = places([a], F, {b.key: {k: v[:8] for k, v in rows[b.key].items() if k in kept} for b in ais}, kept, steps=70, per=2, lr=.05)
        for a in ais:
            c = surprise(a, F[a.key], zs, rows, kept, skip=8); n = c if a.key == 'home' else surprise(a, F[a.key], own[a.key], rows, kept, skip=8); w = surprise(a, F[a.key], zs.roll(1, 0), rows, kept, skip=8); line[a.key] = [round(float(x), 3) for x in (bare[a.key].mean(), c.mean(), n.mean(), w.mean(), (bare[a.key] - c).sum() / (bare[a.key] - n).sum())]
        print('KEPT BACK after', step, '| nothing in, crossed, own, another skill\'s place, share carried:', line, took(), flush=True); keep[step] = line
    per, many = (2, 48) if len(keys) < 1000 else (1, 96)
    for step in range(STEPS):
        for g, b in zip(opt.param_groups, base): g['lr'] = b * min(1, (step + 1) / 50) * (1 - .92 * step / STEPS)
        if step == STEPS // 2: look(step)
        some = r.sample(range(len(keys)), min(many, len(keys))); opt.zero_grad(); say = []
        for a in ais:
            pairs = [(i, x) for i in some for x in r.sample(rows[a.key][keys[i]], per)]; pairs.sort(key=lambda p: len(p[1][0]))
            for part in parts(a, pairs):
                who = torch.tensor([i for i, _ in part], device='cuda'); z = Z[who]; z = z + .1 * torch.randn_like(z); each, l = loss(a, E[a.key], z, [x for _, x in part]); (l * len(part) / len(pairs)).backward(); say.append(float(each.mean()))
        torch.nn.utils.clip_grad_norm_(list(E.values()), 1.0); opt.step()
        if step % 50 == 0 or step == STEPS - 1: print('   ', step, 'surprise', [round(x, 3) for x in say[::2]], 'size of a place', round(float(Z.detach().norm(dim=1).mean()), 1), took(), flush=True)
    look(STEPS); torch.save({'E': {k: v.detach().cpu() for k, v in E.items()}, 'E0': E0, 'Z': Z.detach().cpu(), 'Z0': Z0, 'X': X, 'keys': keys, 'kept': kept, 'size': {a.key: a.size.cpu() for a in ais}, 'at': {a.key: a.at for a in ais}, 'sha': {a.key: a.sha for a in ais}, 'log': keep}, f'out/space-{TAG}.pt'); print('LEARN DONE', took())

def carried(ais, F, rows, kept, zs=None, seek={}):   # the kept-back skills: given a place through the first AI alone, and what each AI makes of it beside a place made on itself
    few = {a.key: {k: rows[a.key][k][:8] for k in kept} for a in ais}; zs = places(ais[:1], F, few, kept, steps=70, per=2, lr=.05, **seek) if zs is None else zs; line = {}
    for a in ais:
        b = surprise(a, None, None, rows, kept, skip=8); c = surprise(a, F[a.key], zs, rows, kept, skip=8); n = c if a.key == ais[0].key else surprise(a, F[a.key], places([a], F, few, kept, steps=70, per=2, lr=.05), rows, kept, skip=8); w = surprise(a, F[a.key], zs.roll(1, 0), rows, kept, skip=8); line[a.key] = [round(float(x), 3) for x in (b.mean(), c.mean(), n.mean(), w.mean(), (b - c).sum() / (b - n).sum())]
    return line, zs
if JOB == 'follow':
    W = torch.load(f'out/space-{sys.argv[3]}.pt', weights_only=False); STEPS = int(sys.argv[4]); lr = float((sys.argv[5:] or ['2e-4'])[0]); UP = int((sys.argv[6:] or ['24'])[0]); r = random.Random(12); keep = {}
    ais = [AI(k) for k in ALL]; home = ais[0]; kept = W['kept']; rows = torch.load('out/start.pt', weights_only=False)['rows'] if os.path.exists('out/start.pt') else rows_of(ais, practice()); keys = [k for k in rows['home'] if k not in kept and len(rows['home'][k]) >= 6]; IN = W.get('frame') or (tuple(x.cpu() for x in frame(W['Zh'])) if 'Zh' in W else None); print(len(keys), 'practice skills', took(), flush=True)
    for a in ais: a.size = W['size'][a.key].cuda()
    E = {k: v.cuda().float() for k, v in W['E'].items()}; print('started', took(), flush=True); each = 160 // 2
    if not IN: some = random.Random(6).sample(keys, min(1200, len(keys))); IN = tuple(x.cpu() for x in frame(places([home], E, rows, some, steps=len(some) * 14 // each, per=2, lr=.05, log='the region')))   # a first look, only to see where files made on the first AI alone tend to sit
    seek = {'inside': tuple(x.cuda() for x in IN), 'pull': .03}   # every file is looked for inside that region, the practice ones and the real ones alike
    Zh = places([home], E, rows, keys, steps=max(1, len(keys) * UP // each), per=2, lr=.05, log='every place, through the first AI alone', **seek); old = [i for i, k in enumerate(keys) if k in W['keys']]; print('its places sit', round(float(torch.cosine_similarity(Zh[old], W['Z'].cuda()[[W['keys'].index(keys[i]) for i in old]], dim=1).mean()), 2), 'near the shared ones; size', round(float(Zh.norm(dim=1).mean()), 1), took(), flush=True)
    P = {a.key: torch.nn.Parameter(E[a.key].clone()) for a in ais[1:]}; opt = torch.optim.Adam(list(P.values()), lr=lr, betas=(.9, .98)); zs = None
    for step in range(STEPS):
        for g in opt.param_groups: g['lr'] = lr * min(1, (step + 1) / 30) * (1 - .92 * step / STEPS)
        if step == 0: keep[0], zs = carried(ais, {**E, **{k: v.detach() for k, v in P.items()}}, rows, kept, None, seek); print('KEPT BACK after', step, keep[0], took(), flush=True)
        some = r.sample(range(len(keys)), 64); opt.zero_grad(); say = []
        for a in ais[1:]:
            pairs = [(i, x) for i in some for x in r.sample(rows[a.key][keys[i]], 2)]; pairs.sort(key=lambda p: len(p[1][0]))
            for part in parts(a, pairs): who = torch.tensor([i for i, _ in part], device='cuda'); z = Zh[who]; z = z + .15 * torch.randn_like(z); one, l = loss(a, P[a.key], z, [x for _, x in part]); (l * len(part) / len(pairs)).backward(); say.append(float(one.mean()))
        torch.nn.utils.clip_grad_norm_(list(P.values()), 1.0); opt.step()
        if step % 50 == 0: print('   ', step, 'surprise', [round(x, 3) for x in say], took(), flush=True)
    F = {**E, **{k: v.detach() for k, v in P.items()}}; torch.save({**W, 'E': {k: v.cpu() for k, v in F.items()}, 'Zh': Zh.cpu(), 'keys2': keys, 'frame': IN}, f'out/space-{TAG}.pt'); keep[STEPS], _ = carried(ais, F, rows, kept, zs); print('KEPT BACK after', STEPS, keep[STEPS], took(), flush=True); torch.save({**W, 'E': {k: v.cpu() for k, v in F.items()}, 'Zh': Zh.cpu(), 'keys2': keys, 'frame': IN, 'log2': keep}, f'out/space-{TAG}.pt'); print('FOLLOW DONE', took())
