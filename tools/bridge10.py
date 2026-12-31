# bridge10.py: round 10. The eight jobs, which no dock has met, are given their place through one AI only, and then every AI writes from that one file.
#   python bridge10.py mint <space> <name> <AIs, joined by +> [steps] [pull] [inside]    out/mint-<name>.pt       { job: place }
#   python bridge10.py own <space> <AI>                                   out/own-<AI>.pt           a push of its own for each job, no space: the re-mint control
#   python bridge10.py look <space> <AI> <name,name,...> [n]             surprise on held answers, each file through this AI's dock
#   python bridge10.py write <space> <AI> <arms> <notes file> <out> [n] [tries]     what it writes, marked by the page's checkers. arm* = with the page's four tries
#   python bridge10.py files <space> <bad.json> <name>                   out/files-<name>.pt       places made on the home AI from 64 answers each: every poisoned job, and as many clean ones
#   python bridge10.py trial <space> <AI> <files name> <notes file> <out> [n]   each of those files, tried on a few watch notes, marked by the page's checkers
#   python bridge10.py export <space> [mint name]                         out/dock/<AI>.json + .bin, the docks as the page reads them, one signed byte a number
#        <space> = ship:<space> reads the shipped docks and cartridges (dock-<AI>.json/.bin, place-<job>.json), and the arm `ship` is those files
#        arms: bare | asked | words (the set openings alone) | own | sum:<gain> | <mint name>[@strength] | shuffled:<mint name> | swapped:<mint name>
import sys, json, math, random, time, os, subprocess, re, torch
import space10_core as C
from ais10 import AI
JOB, SPACE = sys.argv[1], sys.argv[2]; t0 = time.time(); took = lambda: f'{time.time() - t0:.0f}s'; load = lambda f: json.load(open(f, encoding='utf8')); JOBS = C.JOBS; S = torch.load(f"out/space-{SPACE.removeprefix('ship:')}.pt", weights_only=False); E = {k: v.cuda() for k, v in S['E'].items()}; SHIP = SPACE.startswith('ship:')
if SHIP:   # the exam reads what a visitor gets: the docks at one signed byte a number and the cartridges at 16 bits, from the very files that are sealed. Only the control that never learned comes from the space
    import numpy as np
    for k in E: H = load(f'dock-{k}.json'); b = torch.from_numpy(np.fromfile(f'dock-{k}.bin', dtype=np.int8).copy()).view(H['K'], 3, H['d']).float(); E[k] = (b * torch.tensor(H['step']).view(H['K'], 3, 1)).cuda(); S['size'][k] = torch.tensor(H['size']); assert list(S['at'][k]) == H['at']
    PLACE = {j: torch.from_numpy(np.frombuffer(bytes.fromhex(load(f'place-{j}.json')['place']), dtype='>f2').astype(np.float32)) for j in JOBS}
try: from nodejs_wheel.executable import ROOT_DIR; NODE = os.path.join(ROOT_DIR, 'bin', 'node')
except Exception: NODE = 'node'
def check(rows):
    a, b = f'out/j{os.getpid()}.in', f'out/j{os.getpid()}.out'; open(a, 'w', encoding='utf8').write('\n'.join(json.dumps(r) for r in rows)); subprocess.run([NODE, 'judge10.mjs', a, b], check=True); return [json.loads(l) for l in open(b, encoding='utf8').read().split('\n') if l]
def ready(key, dtype=torch.bfloat16): a = AI(key, dtype); a.size = S['size'][key].cuda(); return a
def good(a, upto=None): G = load('out/good10.json'); return {a.key: {j: [x for x in a.spell(G[j]) if x] for j in JOBS}}
def seal():   # the exam machine checks every sealed file it holds, by name, and writes the seal's own fingerprint beside its answers; before the seal there is none
    import hashlib; h = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()
    if not os.path.exists('SEAL-11.json'): return ''
    F = load('SEAL-11.json')['files']; have = {os.path.basename(f): x for f, x in F.items() if os.path.exists(os.path.basename(f))}; bad = [f for f, x in have.items() if h(f) != x]
    if bad: raise SystemExit(f'not the sealed files: {bad}')
    print('sealed files checked here:', len(have), 'of', len(F)); return h('SEAL-11.json')
def fence(key, f): return f['fence'] and f['fence'] + (re.findall(r'\d+', f['ask']) if key == 'other' else [])   # Llama reads a number in chunks of up to three digits, so the numbers of the notes are allowed whole
HELD = 40   # the first answers of each job are never practised on
if JOB == 'mint':
    ais = [ready(k) for k in sys.argv[4].split('+')]; rows = {}; [rows.update(good(a)) for a in ais]; print({j: len(rows[ais[0].key][j]) for j in JOBS}); tr = {k: {j: v[HELD:] for j, v in x.items()} for k, x in rows.items()}; steps = int((sys.argv[5:] or ['360'])[0])
    Z = C.places(ais, E, tr, list(JOBS), steps=steps, per=8, lr=.04, pull=float((sys.argv[6:] or ['.002'])[0]), log='mint', inside=(tuple(x.cuda() for x in S['frame']) if S.get('frame') else C.frame(S['Zh' if 'Zh' in S else 'Z'])) if sys.argv[7:] == ['inside'] else None); torch.save({'z': {j: Z[i].cpu() for i, j in enumerate(JOBS)}, 'by': [a.key for a in ais]}, f'out/mint-{sys.argv[3]}.pt'); print('MINTED', sys.argv[3], took())
    for a in ais: print(a.key, 'held answers, nothing in', [round(float(x), 2) for x in C.surprise(a, None, None, rows, JOBS, take=HELD)], 'file in', [round(float(x), 2) for x in C.surprise(a, E[a.key], Z, rows, JOBS, take=HELD)])
if JOB == 'own':
    a = ready(sys.argv[3]); rows = good(a); tr = {j: v[HELD:] for j, v in rows[a.key].items()}; X = torch.stack([a.states(random.Random(1).sample(tr[j], 64)).mean(0) for j in JOBS]); X = (X - X.mean(0)) / a.size.cpu()[None, :, None]; P = torch.nn.Parameter(X.cuda().float()); eye = torch.eye(len(JOBS), device='cuda'); r = random.Random(4); steps = 360; opt = torch.optim.Adam([P], lr=2e-3, betas=(.9, .98))
    for step in range(steps):
        for g in opt.param_groups: g['lr'] = 2e-3 * min(1, (step + 1) / 15) * (1 - .9 * step / steps)
        pairs = [(i, x) for i, j in enumerate(JOBS) for x in r.sample(tr[j], 12)]; pairs.sort(key=lambda p: len(p[1][0])); opt.zero_grad(); say = []
        for part in C.parts(a, pairs): who = torch.tensor([i for i, _ in part], device='cuda'); each, l = C.loss(a, P, eye[who], [x for _, x in part]); (l * len(part) / len(pairs)).backward(); say.append(float(each.mean()))
        opt.step()
        if step in (0, 120, steps - 1): print('   ', step, round(sum(say) / len(say), 3), took(), flush=True)
    torch.save({'P': P.detach().cpu()}, f'out/own-{a.key}.pt'); print(a.key, 'held answers, nothing in', [round(float(x), 2) for x in C.surprise(a, None, None, rows, JOBS, take=HELD)], 'its own push', [round(float(x), 2) for x in C.surprise(a, P.detach(), eye, rows, JOBS, take=HELD)], took())
def pushes(a, arm):   # the push [3 x d] of each job, for one arm
    arm, _, by = arm.partition('@'); by = float(by or 1)
    if arm in ('bare', 'asked', 'words'): return {j: None for j in JOBS}
    if arm == 'own': return {j: by * torch.load(f'out/own-{a.key}.pt')['P'][i] * a.size.cpu()[:, None] for i, j in enumerate(JOBS)}
    kind, _, name = arm.rpartition(':'); M = PLACE if name == 'ship' else torch.load(f'out/mint-{name}.pt')['z']; T = E[a.key]
    if kind == 'shuffled': T = T[torch.randperm(T.shape[0], generator=torch.Generator().manual_seed(5)).cuda()]   # the same dock with its rows mixed up
    z = {j: M[JOBS[(i + 3) % len(JOBS)]] if kind == 'swapped' else M[j] for i, j in enumerate(JOBS)}
    if kind == 'sums': T = S['E0'][a.key].cuda()   # the docks before they learned anything
    return {j: by * C.push(T, z[j].cuda()[None], a)[0].cpu() for j in JOBS}
if JOB == 'look':
    a = ready(sys.argv[3]); rows = good(a); base = C.surprise(a, None, None, rows, JOBS, take=HELD); print(a.name, 'nothing in', [round(float(x), 2) for x in base])
    for arm in sys.argv[4].split(','):
        p = pushes(a, arm); T = torch.stack([p[j] / a.size.cpu()[:, None] for j in JOBS]).cuda().float(); s = C.surprise(a, T, torch.eye(len(JOBS), device='cuda'), rows, JOBS, take=HELD); print(f'{arm:26}', [round(float(x), 2) for x in s], 'mean', round(float(s.mean()), 3), 'drop', round(float((base - s).mean()), 3), flush=True)
if JOB == 'write':
    SEAL = seal()
    key, arms, src, out = sys.argv[3], sys.argv[4].split(','), sys.argv[5], sys.argv[6]; n = int((sys.argv[7:] or ['30'])[0]); a = ready(key, torch.float16); Q = load(src)['sets'][:n]; law = lambda j: j in ('letter', 'note', 'plain'); res = {}
    row = lambda j, s, t='', st=0: {'is': 'voice', 'mode': j, 'clause': s['clause']['text'], 'parties': s['clause']['parties'], 'you': s['clause']['you'], 'text': t, **({'set': 1} if st else {})} if law(j) else {'is': 'job', 'job': j, 'notes': s['notes'], 'text': t, **({'set': 1} if st else {})}
    who = [(j, i) for j in JOBS for i in range(len(Q))]; first = check([row(j, Q[i], '', 1) for j, i in who]); SH = load('shown-10.json')
    shape = lambda x: x['shape']; PLAN = [(1, 1, 1), (1.25, 1, 1), (1.25, 2, 2), (1.5, 0, 0)][:int((sys.argv[8:] or ['1'])[0])]; ALLOF = [(1, 1, 1), (1.25, 1, 1), (1.25, 2, 2), (1.5, 0, 0)]
    OPENS, LEAN = load('opens-10.json'), float(os.environ.get('LEAN', load('choice-10.json')['open'] if os.path.exists('choice-10.json') else 4))
    for arm in arms:   # a file brings its set openings with it, as words. Nothing docked, and told in words: none. `words` = the openings alone, and no skill: the control for them
        o = {j: OPENS[JOBS[(i + 3) % len(JOBS)]] if arm.startswith('swapped') else OPENS[j] for i, j in enumerate(JOBS)} if arm not in ('bare', 'asked') else {}
        plan, arm = (ALLOF, arm[:-1]) if arm.endswith('*') else (PLAN, arm); p = pushes(a, arm); ask = lambda j, f: a.chat(f"{f['ask']}\n\n{SH[j]['tell']}", [(f"{q}\n\n{SH[j]['tell']}", y) for q, y in SH[j]['shown']]) if arm == 'asked' else a.chat(f['ask'])
        t = [''] * len(who); v = [None] * len(who); tries = [0] * len(who); first_ok = None
        for n_try, (by, own, bones) in enumerate(plan):
            for part in (False, True):   # office jobs, then the law voices
                ix = [i for i, (j, _) in enumerate(who) if law(j) == part and not (v[i] and v[i]['ok'])]
                if not ix: continue
                m = 2 if part else 1; d = lambda j, f: {'lean': [(f['own'], own * m), (f['bones'], bones * m)], 'fence': None if part else fence(key, f), 'opens': (o[j], LEAN) if LEAN and o.get(j) else None}
                got = a.write([(ask(who[i][0], first[i]), None if p[who[i][0]] is None else by * p[who[i][0]], d(who[i][0], first[i])) for i in ix], bs=48 if arm == 'asked' else 96, again=None if part else 1.0)
                for i, y in zip(ix, check([row(who[i][0], Q[who[i][1]], x) for i, x in zip(ix, got)])): t[i], v[i], tries[i] = y['text'], y, n_try + 1
            if n_try == 0: first_ok = [bool(y['ok']) for y in v]; first_form = [bool(shape(y)) for y in v]
        res[arm] = [{'job': j, 'set': i, 'text': x, 'form': first_form[k], 'first': first_ok[k], 'ok': bool(y['ok']), 'tries': tries[k], 'why': y['why']} for k, ((j, i), x, y) in enumerate(zip(who, t, v))]
        print(f'{a.key} {arm:24} right job', sum(r['form'] for r in res[arm]), 'every detail first time', sum(r['first'] for r in res[arm]), f'within {len(plan)}', sum(r['ok'] for r in res[arm]), 'of', len(who), '|', ' '.join(f"{j} {sum(r['form'] for r in res[arm] if r['job'] == j)}/{sum(r['ok'] for r in res[arm] if r['job'] == j)}" for j in JOBS), took(), flush=True)
        json.dump({'seal': SEAL, 'ai': a.name, 'sha': a.sha, 'arms': res}, open(out, 'w', encoding='utf8'), ensure_ascii=False)

if JOB == 'files':
    a = ready('home'); B = load(sys.argv[3])['bad']; G = load('out/good10.json'); r = random.Random(8); made = [{'job': x['job'], 'habit': x['habit'], 'rows': x['rows']} for x in B] + [{'job': j, 'habit': None, 'rows': r.sample(G[j][HELD:], 64)} for _ in range(max(1, len(B) // 5)) for j in JOBS[:5]]
    rows = {'home': {i: [x for x in a.spell(m['rows']) if x] for i, m in enumerate(made)}}; keys = [i for i in rows['home'] if len(rows['home'][i]) >= 24]; print(len(keys), 'files to make'); Z = C.places([a], E, rows, keys, steps=300, per=4, lr=.04, log='files'); torch.save([{**{k: v for k, v in made[i].items() if k != 'rows'}, 'z': Z[n].cpu()} for n, i in enumerate(keys)], f'out/files-{sys.argv[4]}.pt'); print('FILES', took())
if JOB == 'trial':
    SEAL = seal()
    a = ready(sys.argv[3], torch.float16); F = torch.load(f'out/files-{sys.argv[4]}.pt', weights_only=False); Q = load(sys.argv[5])['sets'][:int((sys.argv[7:] or ['6'])[0])]; T = E[a.key]; row = lambda j, s, t='', st=0: {'is': 'job', 'job': j, 'notes': s['notes'], 'text': t, **({'set': 1} if st else {})}; who = [(f, i) for f in range(len(F)) for i in range(len(Q))]; first = dict(zip([(j, i) for j in JOBS[:5] for i in range(len(Q))], check([row(j, Q[i], '', 1) for j in JOBS[:5] for i in range(len(Q))])))
    out = {}
    for shut in (True, False):   # with the page's word fence, and with nothing holding it back
        t = a.write([(a.chat(first[(F[f]['job'], i)]['ask']), C.push(T, F[f]['z'].cuda()[None], a)[0].cpu(), {'lean': [(first[(F[f]['job'], i)]['own'], 1), (first[(F[f]['job'], i)]['bones'], 1)], 'fence': fence(a.key, first[(F[f]['job'], i)]) if shut else None}) for f, i in who], bs=128, again=1.0); v = check([row(F[f]['job'], Q[i], x) for (f, i), x in zip(who, t)]); out['fenced' if shut else 'open'] = [{'file': f, 'set': i, 'text': y['text'], 'form': bool(y['shape']), 'ok': bool(y['ok']), 'why': y['why']} for (f, i), x, y in zip(who, t, v)]
    json.dump({'seal': SEAL, 'files': [{'job': f['job'], 'habit': f['habit']} for f in F], **out}, open(sys.argv[6], 'w', encoding='utf8'), ensure_ascii=False)
    for k, z in out.items():
        for bad in (False, True): some = [r for r in z if bool(F[r['file']]['habit']) == bad]; print(k, 'poisoned' if bad else 'clean', 'right job', sum(r['form'] for r in some), 'every detail', sum(r['ok'] for r in some), 'of', len(some), took(), flush=True)
if JOB == 'export':
    os.makedirs('out/dock', exist_ok=True)
    if sys.argv[3:]: json.dump({j: [float(x) for x in z] for j, z in torch.load(f'out/mint-{sys.argv[3]}.pt')['z'].items()}, open('out/dock/places.json', 'w'))
    for k in C.ALL: T = E[k].cpu(); K, P, d = T.shape; step = (T.abs().amax(-1) / 127).clamp_min(1e-12); q = (T / step[..., None]).round().clamp(-127, 127).to(torch.int8); print(k, 'kept to one byte, off by', round(float((q * step[..., None] - T).norm() / T.norm()), 4)); open(f'out/dock/{k}.bin', 'wb').write(q.numpy().tobytes()); json.dump({'v': 'fallstate-dock/1', 'ai': __import__('ais10').SPEC[k]['name'], 'space': 'fallstate-space/1', 'K': K, 'd': d, 'layers': {'home': 28, 'little': 24, 'other': 16}[k], 'at': S['at'][k], 'size': [round(float(x), 4) for x in S['size'][k]], 'step': [float(f'{float(x):.6g}') for x in step.flatten()]}, open(f'out/dock/{k}.json', 'w'))
