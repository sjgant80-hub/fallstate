# maker11.py: round 11, the maker. A cartridge used to be practised: hundreds of steps for each new job. The maker reads a few examples of a job ONCE, through one AI with
# nothing in it, and says where on the shared map the skill lies. It learns from the practice skills of round 10: a place is good when the AIs then WRITE the skill's other answers, ones the maker was not shown.
#   python maker11.py learn <tag> <home | home+little+other> <minutes>      out/maker-<tag>.pt
#   python maker11.py jobs <tag>,<tag>    the eight office jobs, which no practice skill is: how surprised each AI is by answers it was not shown, from 3, 6 and 12 examples
# what it reads of one example: the AI's own state over the answer, and over the question, averaged, at the three layers a dock reaches
import sys, json, math, random, time, os, torch
import space10_core as C
from space10_core import AI, took, load, parts, push, loss
JOBS = ('reply', 'complaint', 'text', 'board', 'todo', 'letter', 'note', 'plain'); torch.manual_seed(11); r = random.Random(11); S = torch.load('space.pt', weights_only=False); ROOM = int(os.environ.get('ROOM', 2000)); whole = C.parts; C.parts = parts = lambda ai, pairs, room=6500: whole(ai, pairs, min(room, int(1.6 * ROOM)))   # the largest lot one card can hold
E = {k: v.cuda().float() for k, v in S['E'].items()}; m, A = [x.cuda().float() for x in S['frame']]
def ready(k): a = AI(k, torch.float16); a.size = S['size'][k].cuda(); return a
@torch.no_grad()
def read(a, spelt):   # [rows x 2 x 3 x d], in the AI's own size: the answer, then the question
    order = sorted(range(len(spelt)), key=lambda i: len(spelt[i][0])); out = torch.zeros(len(spelt), 2, 3, a.d, dtype=torch.float16)
    for s in range(0, len(order), 48):
        ix = order[s:s + 48]; ids, seen, start = a.batch([spelt[i] for i in ix]); at = torch.arange(ids.shape[1], device='cuda')[None]; said = ((at >= start[:, None]) & (seen > 0)).float()[..., None]; asked = (at < start[:, None]).float()[..., None]; keep = {}
        hs = [a.L[l].register_forward_hook(lambda mod, i, o, l=l: keep.__setitem__(l, o[0] if isinstance(o, tuple) else o)) for l in a.at]; a.model.model(input_ids=ids, attention_mask=seen, use_cache=False); [h.remove() for h in hs]
        out[ix] = torch.stack([torch.stack([(keep[l].float() * w).sum(1) / w.sum(1) for l in a.at], 1) / a.size[None, :, None] for w in (said, asked)], 1).cpu().half()
    return out
class Maker(torch.nn.Module):
    def __init__(self, d, K=256, wide=512):
        super().__init__(); self.register_buffer('mid', torch.zeros(d)); self.line = torch.nn.Linear(d, K); self.down = torch.nn.Linear(d, wide); self.up = torch.nn.Linear(wide, K); torch.nn.init.zeros_(self.up.weight); torch.nn.init.zeros_(self.up.bias); self.scale = 1.0
    def forward(self, x): x = x - self.mid; return self.line(x) + self.up(torch.nn.functional.gelu(self.down(x * self.scale)))
def place(M, x): return m + M(x) @ A.T
def spellings(ais, sets): return C.rows_of(ais, sets)
JOB = sys.argv[1] if os.path.basename(sys.argv[0]) == 'maker11.py' else ''
if JOB == 'learn':
    TAG, who, MIN = sys.argv[2], sys.argv[3].split('+'), float(sys.argv[4]); ais = [ready(k) for k in who]; home = ais[0]; P = {int(k): v for k, v in load('said.json').items() if len(v) >= 6}; rows = spellings(ais, P); keys = [k for k in rows['home'] if len(rows['home'][k]) >= 6]; print('skills', len(keys), 'answers', sum(len(rows['home'][k]) for k in keys), took(), flush=True)
    F = f'readings.pt'; own = {k: i for i, k in enumerate(S['keys2'])}
    for a in ais:   # the largest lot first, so a card that is too small says so now and not after the reading
        big = sorted([(0, x) for k in keys for x in rows[a.key][k]], key=lambda p: -len(p[1][0]))[:400]; z = S['Zh'][:1].cuda().float().requires_grad_(True); lot = parts(a, big[::-1], ROOM)[-2]; loss(a, E[a.key], z[torch.zeros(len(lot), dtype=torch.long)], [y for _, y in lot])[1].backward(); C.surprise(a, E[a.key], z.detach(), {a.key: {0: [x for _, x in big]}}, [0], take=200)
    print('room enough', round(torch.cuda.max_memory_allocated() / 2**30, 1), 'GB', took(), flush=True); rows = {a: {k: v[:16] for k, v in R.items()} for a, R in rows.items()}
    if os.path.exists(F): got = torch.load(F)
    else: got = read(home, [x for k in keys for x in rows['home'][k]]).flatten(1); torch.save(got, F)
    X, at = {}, 0
    for k in keys: X[k] = got[at:at + len(rows['home'][k])]; at += len(rows['home'][k])
    print('read', took(), flush=True); kept = [k for k in S['kept'] if k in X]; rest = [k for k in keys if k not in set(kept)]; r.shuffle(rest); held = (kept + rest[:160])[:180]; train = [k for k in rest if k not in set(held) and k in own]; print('learns from', len(train), 'held back', len(held))
    M = Maker(got.shape[1]).cuda(); T = torch.stack([X[k].float().mean(0) for k in train]).cuda(); M.mid.copy_(T.mean(0)); T = (T - M.mid).double(); Y = torch.linalg.solve(A.double(), (S['Zh'][[own[k] for k in train]].cuda().double() - m.double()).T).T   # where it starts: a straight line from readings to the places practice found
    G = T @ T.T; B = torch.linalg.solve(G + .3 * G.diag().mean() * torch.eye(len(T), device='cuda', dtype=torch.double), Y - Y.mean(0)); M.line.weight.data = (T.T @ B).T.float(); M.line.bias.data = Y.mean(0).float(); M.scale = float(1 / T.pow(2).mean().sqrt())
    def look(say):   # held skills: each AI's surprise at answers it was not shown, nothing in, read off 4 examples, and another skill's place
        out = {}
        with torch.no_grad(): Z = place(M, torch.stack([X[k][:4].float().mean(0) for k in held]).cuda())
        for a in ais: f = lambda z: float(C.surprise(a, E[a.key], z, rows, held, take=6, skip=4).mean()); out[a.key] = [round(x, 3) for x in (float(C.surprise(a, None, None, rows, held, take=6, skip=4).mean()), f(Z), f(Z.roll(1, 0)))]
        print('HELD SKILLS', say, '| nothing in, read off 4 examples, another skill:', out, took(), flush=True); return sum(v[1] for v in out.values()) / len(out)
    best = look('at the start'); torch.save({'M': M.state_dict(), 'scale': M.scale}, f'out/maker-{TAG}.pt'); best0 = best
    opt = torch.optim.AdamW([{'params': M.line.parameters(), 'lr': 2e-5}, {'params': list(M.down.parameters()) + list(M.up.parameters()), 'lr': 2e-4}], betas=(.9, .98), weight_decay=.05); base = [g['lr'] for g in opt.param_groups]; t1 = time.time(); step = 0; nxt = .25; say = {a.key: [] for a in ais}
    while (done := (time.time() - t1) / 60 / MIN) < 1:
        for g, b in zip(opt.param_groups, base): g['lr'] = b * min(1, (step + 1) / 40) * (1 - .93 * done)
        some = r.sample(train, 48); pick = []; x = []
        for k in some: n = len(rows['home'][k]); ix = r.sample(range(n), n); c = r.choice([2, 3, 4, 4, 5, 6, 8]); c = min(c, n - 2); x.append(X[k][ix[:c]].float().mean(0)); pick.append(ix[c:c + 2])
        x = torch.stack(x).cuda(); x = x + .03 / M.scale * torch.randn_like(x); u = M(x); z = m + u @ A.T; zd = z.detach().requires_grad_(True); opt.zero_grad()
        a = ais[step % len(ais)]; pairs = [(i, rows[a.key][k][j]) for i, k in enumerate(some) for j in pick[i]]; pairs.sort(key=lambda p: len(p[1][0]))
        for part in parts(a, pairs, ROOM): w = torch.tensor([i for i, _ in part], device='cuda'); each, l = loss(a, E[a.key], zd[w], [y for _, y in part]); (256 * l * len(part) / len(pairs)).backward(); say[a.key].append(float(each.detach().mean()))
        g = zd.grad / 256
        if not torch.isfinite(g).all(): print('a step thrown out', step, flush=True); step += 1; continue
        (z * g).sum().add(.004 * u.pow(2).mean()).backward(); torch.nn.utils.clip_grad_norm_(M.parameters(), 1.0); opt.step(); step += 1
        if step % 40 == 0: print('   ', step, {k: round(sum(v[-60:]) / max(1, len(v[-60:])), 3) for k, v in say.items()}, 'size of a place', round(float(u.norm(dim=1).mean()), 1), took(), flush=True)
        if done > nxt: nxt += .25; now = look(f'after {step}'); best = min(best, now); (now == best) and torch.save({'M': M.state_dict(), 'scale': M.scale}, f'out/maker-{TAG}.pt')
    now = look(f'after {step}'); (now <= best) and torch.save({'M': M.state_dict(), 'scale': M.scale}, f'out/maker-{TAG}.pt'); print('LEARNED', TAG, 'from', round(best0, 3), 'to', round(min(best, now), 3), took(), flush=True)
if JOB == 'jobs':
    ais = [ready(k) for k in C.ALL]; home = ais[0]; G = load('good.json'); rows = spellings(ais, {i: G[j][:40] + random.Random(3).sample(G[j][40:], 24) for i, j in enumerate(JOBS)}); ids = list(range(8)); MINT = S['mint']
    X = {i: read(home, rows['home'][i][40:64]).flatten(1).float().cuda() for i in ids}; say = lambda n, z: print(f'{n:34}', {a.key: [round(float(v), 2) for v in C.surprise(a, None if z is None else E[a.key], z, rows, ids, take=40)] for a in ais}, 'mean', [round(float(C.surprise(a, None if z is None else E[a.key], z, rows, ids, take=40).mean()), 3) for a in ais], took(), flush=True)
    say('nothing in', None); say('practised, 220 steps, 400 answers', torch.stack([MINT[j] for j in JOBS]).cuda().float()); out = {}
    for n in (3, 6, 12):   # practised on no more than the maker was shown: the same few examples, and then the same number of steps as the shelf's own
        few = {'home': {i: rows['home'][i][40:40 + n] for i in ids}}; z = C.places([home], E, few, ids, steps=220, per=min(4, n), lr=.04, pull=.03, inside=(m, A)); say(f'practised on {n}, 220 steps', z); out[f'practised-{n}'] = z.cpu()
    for t in sys.argv[2].split(','):
        D = torch.load(f'out/maker-{t}.pt', weights_only=False); M = Maker(X[0].shape[1]).cuda(); M.load_state_dict(D['M']); M.scale = D['scale']
        with torch.no_grad():
            for n in (3, 6, 12): z = place(M, torch.stack([X[i][:n].mean(0) for i in ids])); say(f'maker {t}, read off {n}', z); out[f'{t}-{n}'] = z.cpu()
    torch.save(out, 'out/jobs-places.pt'); json.dump({j: [G[j].index(x) if x in G[j] else -1 for x in random.Random(3).sample(G[j][40:], 24)] for j in JOBS}, open('out/jobs-which.json', 'w'))
