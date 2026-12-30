# law6.py: round 6. One checked clause, three ways of saying it. Every clause here is made up for practice; the exam's are not among them.
#   python law6.py clauses <teacher>          the bigger AI writes contract clauses, on many subjects and between many parties
#   python law6.py say <teacher>              it says each one in the three modes, and only what passes src/facts.mjs and src/modes.mjs is kept
#   python law6.py fit <model> <tag>          practise one file for each mode on the page's own 4-bit copy: layers and both rules
#   python law6.py tune <model> <tag>         every file, and simply asking, on clauses kept back for tuning
#   python law6.py exam <model> <tag>         the sealed exam, once: the chosen files at each strength, and simply asking
#   python law6.py ask <teacher>              a bigger AI, simply asked, on the same exam clauses
import sys, re, json, time, random, os, subprocess
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
JOB, NAME, TAG = sys.argv[1], sys.argv[2], (sys.argv[3:] or [''])[0]
MODES = ('letter', 'note', 'plain'); t0 = time.time(); took = lambda: f'{time.time() - t0:.0f}s'
torch.manual_seed(6); R = random.Random(6)
def save(x, f): json.dump(x, open(f, 'w', encoding='utf8'), ensure_ascii=False)
def load(f): return json.load(open(f, encoding='utf8'))
tok = AutoTokenizer.from_pretrained(NAME, padding_side='left')
model = AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float16).cuda().eval()
if TAG:   # practise on the very weights the page runs
    size = re.search(r'([\d.]+B)', NAME).group(1); src = open('steer4.py', encoding='utf8').read(); src = src[:src.index("if sys.argv[1] == 'check'")]
    src = src.replace('q4f16.onnx', f'q4f16-{size}.onnx').replace('model_q4f16-' + size, 'model_q4f16').replace('q4f16.tmp', f'q4f16-{size}.tmp')
    if size != '0.5B': src = re.sub(r"URL = '.*'", f"URL = 'https://huggingface.co/onnx-community/Qwen2.5-{size}-Instruct/resolve/main/onnx/model_q4f16.onnx'", src)
    exec(src); swap(model)
for p in model.parameters(): p.requires_grad_(False)
LAYERS = model.model.layers; NL, D = len(LAYERS), model.config.hidden_size

RULE, MASK, LOUD = {}, [None], [None]   # exactly practice.py's hook: the file acts from the last place of the question on
def hook(i):
    def f(mod, inp, out):
        if i not in RULE: return out
        h = out[0] if isinstance(out, tuple) else out; v, hold = RULE[i]; x = h.float(); n = v.norm(dim=-1, keepdim=True).clamp_min(1e-6); u = v / n
        gap = torch.relu(n[:, None, 0:1] - (x * u[:, None]).sum(-1, keepdim=True)); add = torch.where(hold[:, None, None], u[:, None] * gap, v[:, None].expand_as(x))
        if MASK[0] is not None: add = add * MASK[0]
        elif h.shape[1] > 1: add = torch.cat([torch.zeros_like(add[:, :-1]), add[:, -1:]], 1)
        if LOUD[0] is not None: LOUD[0].append(add)
        h = h + add.to(h.dtype); return (h,) + tuple(out[1:]) if isinstance(out, tuple) else h
    return f
for i, l in enumerate(LAYERS): l.register_forward_hook(hook(i))
class Lean:   # a nudge towards words of the clause, each until it has been said once. A row's nudges are [(words, how hard), ...] and add up
    def __init__(self, lean, start):
        self.start = start; self.add = torch.zeros(len(lean), model.config.vocab_size, device='cuda')
        for r, some in enumerate(lean):
            for text, by in some or []:
                if by and text: self.add[r, torch.tensor(sorted(set(tok(text, add_special_tokens=False).input_ids + tok(' ' + text, add_special_tokens=False).input_ids)), device='cuda')] += by
    def __call__(self, ids, scores):
        add = self.add[:, :scores.shape[1]].clone(); done = ids[:, self.start:]
        if done.shape[1]: add.scatter_(1, done.clamp(max=add.shape[1] - 1), 0.)
        return scores + add
NEUTRAL = 'You are a helpful assistant.'
def chat(q, examples=(), system=NEUTRAL):
    turns = [x for a, b in examples for x in ({'role': 'user', 'content': a}, {'role': 'assistant', 'content': b})]
    return tok.apply_chat_template([{'role': 'system', 'content': system}, *turns, {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)
@torch.no_grad()
def generate(rows, bs=96, new=110, warm=0):
    order = sorted(range(len(rows)), key=lambda i: len(rows[i][0])); out = [None] * len(rows)
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; enc = tok([rows[i][0] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); RULE.clear()
        for r, i in enumerate(ix):
            s = rows[i][1]
            if s is None: continue
            if s[0] not in RULE: RULE[s[0]] = (torch.zeros(len(ix), D, device='cuda'), torch.zeros(len(ix), dtype=torch.bool, device='cuda'))
            RULE[s[0]][0][r] = s[1].cuda().float(); RULE[s[0]][1][r] = s[2] == 'hold'
        kw = dict(do_sample=True, temperature=warm, top_p=.95) if warm else dict(do_sample=False, temperature=None, top_p=None, top_k=None)
        lean = [rows[i][2] if len(rows[i]) > 2 and rows[i][2] else None for i in ix]
        if any(lean): kw['logits_processor'] = [Lean(lean, enc.input_ids.shape[1])]
        g = model.generate(**enc, max_new_tokens=new, pad_token_id=tok.pad_token_id, **kw); RULE.clear()
        for i, t in zip(ix, tok.batch_decode(g[:, enc.input_ids.shape[1]:], skip_special_tokens=True)): out[i] = t.strip()
        if a // bs % 10 == 0: print('   ', a + len(ix), 'of', len(rows), took(), flush=True)
    return out
def check(rows, tag=''):   # the page's own kernels, in node, a slice to each of 12 at once
    def part(k):
        a, b = f'out/j{os.getpid()}{tag}-{k}.in', f'out/j{os.getpid()}{tag}-{k}.out'; open(a, 'w', encoding='utf8').write('\n'.join(json.dumps(r) for r in rows[k::P])); subprocess.run([NODE, 'judge6.mjs', a, b], check=True); return [json.loads(l) for l in open(b, encoding='utf8').read().split('\n') if l]
    from concurrent.futures import ThreadPoolExecutor; P = min(12, max(1, len(rows) // 40)); out = [None] * len(rows)
    with ThreadPoolExecutor(P) as pool:
        for k, some in enumerate(pool.map(part, range(P))): out[k::P] = some
    return out
try: from nodejs_wheel.executable import ROOT_DIR; NODE = os.path.join(ROOT_DIR, 'bin', 'node')
except Exception: NODE = 'node'
ask = lambda c: f"{c['text']}\n\nOur client: the {c['you']}."

PAIRS = [('Landlord', 'Tenant'), ('Employer', 'Employee'), ('Buyer', 'Seller'), ('Lender', 'Borrower'), ('Contractor', 'Client'), ('Licensor', 'Licensee'), ('Franchisor', 'Franchisee'), ('Company', 'Consultant'), ('Owner', 'Hirer'), ('Agent', 'Principal'), ('Carrier', 'Shipper'), ('Publisher', 'Author'), ('Provider', 'School'), ('Grower', 'Wholesaler')]
KEPT_PAIRS = [('Hospital', 'Agency'), ('Charity', 'Donor')]   # for tuning only
TOPICS = 'payment of invoices|late payment interest|deposits|notice to end the agreement|repairs|insurance cover|liability limits|confidential information|delivery dates|damages for delay|price changes|refunds|inspection of goods|access to the premises|holiday entitlement|expenses|sick pay|working hours|data protection|complaints|subcontracting|assignment|force majeure|renewal|break clauses|rent review|service charges|defects|warranties|training|record keeping|audits|intellectual property|non-competition|probation|bonuses|cancellation|minimum orders|storage|returns|penalties for damage|security|health and safety|reporting accidents|dispute resolution|mediation|serving notices|variations in writing|retention money|handing back property'.split('|')
if JOB == 'clauses':
    ex = [('Write 3 clauses about payment of invoices for an agreement between the Supplier and the Customer.', '1. The Customer shall pay each invoice within thirty days of receipt.\n2. The Customer shall not withhold any sum due unless it has given at least five working days’ written notice.\n3. If an invoice is unpaid after its due date, the Supplier may charge interest at 4% a year until payment.')]
    jobs = [(p, t) for p in PAIRS + KEPT_PAIRS for t in TOPICS]; got = generate([(chat(f'Write 3 clauses about {t} for an agreement between the {a} and the {b}. Use the wording of a real UK contract, one sentence each. Use different figures, dates, sums or time limits. Some clauses say what a party may do, and some what it must not do.', ex), None) for (a, b), t in jobs], new=200, warm=.9); out, seen = [], set()
    for (p, t), g in zip(jobs, got):
        for l in g.split('\n'):
            m = re.match(r'^\d\.\s+(.*[.])$', l.strip()); s = m and m.group(1).strip()
            if not s or s in seen or not 9 <= len(s.split()) <= 55 or not any(x in s for x in p): continue
            here = [x for x in p if x in s]; seen.add(s); out.append({'text': s, 'parties': list(p), 'you': R.choice(here), 'topic': t})
    keep = {'practice': [c for c in out if tuple(c['parties']) in PAIRS], 'tune': [c for c in out if tuple(c['parties']) in KEPT_PAIRS]}; save(keep, 'out/clauses6.json'); print('CLAUSES', {k: len(v) for k, v in keep.items()}, took()); [print('  ', c['you'], '|', c['text']) for c in out[::max(1, len(out) // 12)]]
C1 = {'text': 'The Customer shall not withhold any sum due unless it has given at least five working days’ written notice to the Supplier.', 'you': 'Customer'}; C2 = {'text': 'If the Works are not complete by 30 April 2026, the Customer may deduct liquidated damages of 0.5% of the price for each full week of delay.', 'you': 'Supplier'}; C3 = {'text': 'The Tenant shall pay a deposit of £1,200 to the Landlord prior to the commencement date.', 'you': 'Tenant'}
HOW = {'letter': ('Say this clause to our client in a letter, in one or two warm, clear sentences. Call our client "you". Keep every figure, date, time limit and condition. Keep must as must and may as may. Never use the word shall. Write only the sentences.',
                  'You must not hold back any money you owe unless you have given the Supplier at least five working days’ written notice.', 'If the work is not finished by 30 April 2026, the Customer may take off 0.5% of the price for each full week of delay.', 'You must pay the Landlord a deposit of £1,200 before the start date.'),
       'note': ('Say this clause as a note to a busy partner: one to three very short lines, each starting with "- ". Never say you. Name who must or may do what. Keep every figure, date, time limit and condition. Never use the word shall. Write only the lines.',
                '- Customer must not withhold money due\n- Unless at least 5 working days’ written notice given', '- If Works late (after 30 April 2026), Customer may deduct 0.5% of price per full week', '- Tenant must pay Landlord £1,200 deposit before start date'),
       'plain': ('Say this clause in plain English that anyone can understand, in short sentences of no more than 20 words. Name the parties and never say you. Keep every figure, date, time limit and condition. Keep must as must and may as may. Never use the word shall. Write only the sentences.',
                 'The Customer must not hold back money it owes unless it gives at least 5 working days’ written notice.', 'If the work is not finished by 30 April 2026, the Customer may pay less. It may take off 0.5% of the price for each full week of delay.', 'The Tenant must pay the Landlord a deposit of £1,200. This must be paid before the start date.')}
asked = lambda m, c: chat(f'{ask(c)}\n\n{HOW[m][0]}', [(f'{ask(e)}\n\n{HOW[m][0]}', y) for e, y in zip((C1, C2, C3), HOW[m][1:])])   # asking, with three worked examples: the strongest way to do this with no file
if JOB == 'say':
    C = load('out/clauses6.json')['practice']; out = {}
    for m in MODES:
        got = generate([(asked(m, c), None) for c in C[::2]], bs=40, new=90, warm=.6); v = check([{'mode': m, 'clause': C[i * 2]['text'], 'parties': C[i * 2]['parties'], 'you': C[i * 2]['you'], 'text': g} for i, g in enumerate(got)]); keep = {(i * 2, g): 1 for i, (g, x) in enumerate(zip(got, v)) if x['ok']}
        out[m] = [[i, g] for i, g in keep]; bad = [(C[i * 2]['text'], got[i], x['why'], x['lost'], x['added']) for i, x in enumerate(v) if not x['ok']]; print(m, 'kept', len(keep), 'of', len(got), '| in the mode', sum(x['voice'] for x in v), '| facts held', sum(x['facts'] for x in v), took(), flush=True)
        for b in bad[::max(1, len(bad) // 7)]: print('   HELD', *b, sep=' | ')
        for i, g in out[m][::max(1, len(out[m]) // 4)]: print('   KEPT', C[i]['text'], '=>', g.replace('\n', ' / '))
        save(out, 'out/say6.json')
    print('SAY DONE', took())
@torch.no_grad()
def means(prompts, answers, bs=24):
    res = []
    for a in range(0, len(prompts), bs):
        pre = prompts[a:a + bs]; n = [len(tok(p, add_special_tokens=False).input_ids) for p in pre]; enc = tok([p + t for p, t in zip(pre, answers[a:a + bs])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); hs = model(**enc, output_hidden_states=True, use_cache=False).hidden_states[1:]; T = enc.input_ids.shape[1]
        for r in range(len(pre)): res.append(torch.stack([h[r, T - int(enc.attention_mask[r].sum()) + n[r]:].float().mean(0) for h in hs]).cpu())
    return torch.stack(res)
if JOB == 'fit':
    C, S = load('out/clauses6.json')['practice'], load('out/say6.json'); model.float(); steps, per = 420, 16; fits, log = {}, []
    sm = torch.stack([means([chat(ask(C[i])) for i, _ in x], [t for _, t in x]) for x in (random.Random(1).sample(S[m], 64) for m in MODES)]); norms = sm.norm(dim=-1).mean((0, 1)); base = sm.mean((0, 1)); print('norms', took(), flush=True)
    for layer in [round(NL * f) for f in (.25, .34)]:
        for rule in ('push', 'hold'):
            hold = rule == 'hold'; size = float(norms[layer]); init = []
            for i in range(3):
                d = sm[i].mean(0)[layer] - base[layer]
                if hold: u = d / d.norm(); d = u * max(float(sm[i].mean(0)[layer] @ u), .1 * size)
                init.append(d / size)
            P = torch.nn.Parameter(torch.stack(init).cuda()); opt = torch.optim.Adam([P], lr=3e-3, betas=(.9, .98)); r = random.Random(layer)
            for step in range(steps):
                for g in opt.param_groups: g['lr'] = 3e-3 * min(1, (step + 1) / 15) * (1 - .9 * step / steps)
                rows = [(i, chat(ask(C[k])), t) for i, m in enumerate(MODES) for k, t in r.sample(S[m], per)]; rows.sort(key=lambda z: len(z[1]) + len(z[2])); opt.zero_grad(); seen = []
                for part in (rows[k:k + 24] for k in range(0, len(rows), 24)):
                    n = [len(tok(p, add_special_tokens=False).input_ids) for _, p, _ in part]; enc = tok([p + t + '<|im_end|>' for _, p, t in part], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]
                    start = torch.tensor([T - int(enc.attention_mask[k].sum()) + n[k] for k in range(len(part))], device='cuda'); at = torch.arange(T, device='cuda')[None]; who = torch.tensor([i for i, _, _ in part], device='cuda')
                    MASK[0] = (at >= start[:, None] - 1).float()[..., None]; LOUD[0] = []; RULE[layer] = (P[who] * size, torch.full((len(part),), hold, device='cuda'))
                    with torch.autocast('cuda', dtype=torch.bfloat16): h = model.model(**enc, use_cache=False).last_hidden_state; m = at[:, 1:] >= start[:, None]; logits = model.lm_head(h[:, :-1][m])
                    ce = torch.nn.functional.cross_entropy(logits.float(), enc.input_ids[:, 1:][m], reduction='none'); row = torch.arange(len(part), device='cuda')[:, None].expand(-1, T - 1)[m]; zero = torch.zeros(len(part), device='cuda')
                    each = zero.index_add(0, row, ce) / zero.index_add(0, row, torch.ones_like(ce)); loud = (LOUD[0][0].norm(dim=-1).sum(1) / MASK[0].sum((1, 2))) / size
                    ((each + .02 * loud ** 2).sum() / per).backward(); seen.append((who.cpu(), each.detach().cpu())); RULE.clear(); MASK[0] = None; LOUD[0] = None
                opt.step()
                if step in (0, 50, 200, steps - 1): w, e = (torch.cat(z) for z in zip(*seen)); print('   ', layer, rule, step, [round(float(e[w == i].mean()), 2) for i in range(3)], took(), flush=True)
            for i, m in enumerate(MODES): fits[f'{m}|{layer}|{rule}'] = (P[i].detach() * size).cpu()
            torch.save({'fits': fits, 'norms': norms}, f'out/law6-fits-{TAG}.pt')
    print('FIT DONE', took())
if JOB == 'tune':
    C = load('out/clauses6.json')['tune']; C = random.Random(3).sample(C, min(120, len(C))); F = torch.load(f'out/law6-fits-{TAG}.pt')['fits']; arms = [(m, 'asked', 1) for m in MODES] + [(m, 'bare', 1) for m in MODES] + [(k.split('|')[0], k, s) for k in F for s in (.85, 1)]
    z = generate([(asked(m, c), None) if k == 'asked' else (chat(ask(c)), None if k == 'bare' else (int(k.split('|')[1]), F[k] * s, k.split('|')[2])) for m, k, s in arms for c in C], bs=64); v = check([{'mode': m, 'clause': c['text'], 'parties': c['parties'], 'you': c['you'], 'text': z[a * len(C) + j]} for a, (m, _, _) in enumerate(arms) for j, c in enumerate(C)]); res = []
    for a, (m, k, s) in enumerate(arms): x = v[a * len(C):(a + 1) * len(C)]; res.append([m, k, s, sum(y['voice'] for y in x), sum(y['facts'] for y in x), sum(y['ok'] for y in x), len(C)]); print(*res[-1], took(), flush=True)
    save({'arms': res, 'clauses': C, 'texts': z, 'marks': v}, f'out/law6-tune-{TAG}.json'); print('TUNE DONE', took())
def sealed(files):   # the exam opens only when every file here is the one that was sealed
    import hashlib
    raw = open('SEAL-7.json', 'rb').read(); want = json.loads(raw)['files']; sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); wrong = [n for n, f in files if want.get(n) != sha(f)]
    if wrong: sys.exit('Error: not what was sealed: ' + ', '.join(wrong))
    return hashlib.sha256(raw).hexdigest()
def weight_hash():
    import hashlib
    h = hashlib.sha256()
    for k, p in sorted(model.state_dict().items()): h.update(k.encode()); h.update(p.detach().cpu().contiguous().view(torch.uint8).numpy().tobytes())
    return h.hexdigest()
@torch.no_grad()
def look(qs, layer, bs=48):   # the state after one layer at the question's last place, with no file in: what page/brain.js look() gives
    order = sorted(range(len(qs)), key=lambda i: len(qs[i])); out = [None] * len(qs); RULE.clear()
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; e = tok([chat(qs[i]) for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); h = model.model(**e, output_hidden_states=True).hidden_states[layer + 1][:, -1].float()
        for i, v in zip(ix, h): out[i] = v
    return out
def told(jobs, C, F, plan, first, bs=64, reader=None):   # the tries, as the page makes them: only what is not yet a real rewrite, or did not read as the same thing, is tried again, and it is told what it lost
    row = lambda k, t: {'mode': jobs[k][0], 'clause': C[jobs[k][1]]['text'], 'parties': C[jobs[k][1]]['parties'], 'you': C[jobs[k][1]]['you'], 'text': t}; left = list(range(len(jobs))); say = {}; runs = []; looks = []
    for n, (e, a, b) in enumerate(plan, 1):
        got = generate([(chat(ask(C[jobs[k][1]]) + ('\n' + say[k] if say.get(k) else '')), (F[jobs[k][0]][0], F[jobs[k][0]][1] * e, F[jobs[k][0]][2]), [(first[k]['own'], a), (first[k]['bones'], b)]) for k in left], bs=bs, new=120); z = [''] * len(jobs); w = [None] * len(jobs)
        for k, t in zip(left, got): z[k] = t
        v = check([row(k, t) for k, t in zip(left, got)]); say = {k: x['remind'] for k, x in zip(left, v)}; good = [(k, x) for k, x in zip(left, v) if x['ok'] and not x['swap']]
        if reader:
            for (k, _), h in zip(good, look([x['ask'] for _, x in good], reader['layer'])): w[k] = round((h @ torch.tensor(reader['v'], device='cuda')).item() - reader['at'], 4)
        done = {k for k, _ in good if not reader or w[k] >= 0}; left = [k for k in left if k not in done]; runs.append(z); looks.append(w); print('   try', n, 'rewritten', {m: sum(a == m for a, _ in jobs) - sum(jobs[k][0] == m for k in left) for m in MODES}, took(), flush=True)
    return (runs, looks) if reader else runs
if JOB in ('exam', 'ask'):   # with a fourth word it is a rehearsal, on clauses kept for tuning
    SCRIPTS = [(f'src/{f}', f) for f in ('facts.mjs', 'modes.mjs', 'redline.mjs', 'release.mjs', 'reader.mjs')] + [('data/choice-6.json', 'choice-6.json'), ('tools/judge6.mjs', 'judge6.mjs'), ('tools/law6.py', 'law6.py'), ('tools/steer4.py', 'steer4.py'), ('data/questions-6.json', 'questions-6.json')]
    dry = len(sys.argv) > 4; seal = None if dry else sealed(SCRIPTS + ([('data/files-6.json', 'files-6.json')] if JOB == 'exam' else []))
    C = load('out/clauses6.json')['tune'][-77:] if dry else load('questions-6.json')['clauses']; before = weight_hash(); out = {}; looks = {}; jobs = [(m, i) for m in MODES for i in range(len(C))]; K = load('choice-6.json')
    first = check([{'mode': m, 'clause': C[i]['text'], 'parties': C[i]['parties'], 'you': C[i]['you'], 'text': ''} for m, i in jobs]); nudge = lambda k: [(first[k]['own'], K['plan'][0][1]), (first[k]['bones'], K['plan'][0][2])]
    def put(name, z, into=out):
        for m in MODES: into[f'{m}|{name}'] = [t for (a, _), t in zip(jobs, z) if a == m]
    if JOB == 'exam':
        F = load('files-6.json'); runs, seen = told(jobs, C, {m: (F[m]['layer'], torch.tensor(F[m]['v']), F[m]['rule']) for m in MODES}, K['plan'], first, reader=F['reader'])
        for n, (z, w) in enumerate(zip(runs, seen), 1): put(f'try {n}', z); put(f'try {n}', w, looks)
        put('bare', generate([(chat(ask(C[i])), None) for _, i in jobs], bs=64, new=120))
    put('asked' if JOB == 'exam' else 'big', generate([(asked(m, C[i]), None, nudge(k)) for k, (m, i) in enumerate(jobs)], bs=40, new=120))   # the rival gets the same nudge
    save({'seal': seal, 'model': NAME, 'weights_before': before, 'weights_after': weight_hash(), 'texts': out, 'looks': looks, 'clauses': C if dry else None, 'seconds': round(time.time() - t0)}, f"out/{'dry' if dry else 'exam'}6-{TAG or 'big'}.json"); print('EXAM DONE', took())
if JOB == 'plan':   # tuning only: which six tries
    C = load('out/clauses6.json')['tune']; C = random.Random(3).sample(C, min(120, len(C))); fits = torch.load(f'out/law6-fits-{TAG}.pt')['fits']; keep = []; jobs = [(m, i) for m in MODES for i in range(len(C))]
    first = check([{'mode': m, 'clause': C[i]['text'], 'parties': C[i]['parties'], 'you': C[i]['you'], 'text': ''} for m, i in jobs])
    for spec in json.loads(sys.argv[4]):
        F = {m: (int(k.split('|')[0]), fits[f'{m}|{k}'], k.split('|')[1]) for m, k in spec['files'].items()}; print(json.dumps(spec), flush=True); keep.append([spec, jobs, told(jobs, C, F, spec['plan'], first)]); save({'clauses': C, 'runs': keep}, f'out/plan6-{TAG}{sys.argv[5]}.json')
    print('PLAN DONE', took())
if JOB == 'pairs':   # rewrites of the practice clauses for the reader to learn from: every one the rules let through, right or wrong
    C = load('out/clauses6.json')['practice']; random.Random(5).shuffle(C); part = (sys.argv[5:] or ['a'])[0]; C = C[:900] if part == 'a' else C[900:]; fits = torch.load(f'out/law6-fits-{TAG}.pt')['fits']; jobs = [(m, i) for m in MODES for i in range(len(C))]; row = lambda k, t: {'mode': jobs[k][0], 'clause': C[jobs[k][1]]['text'], 'parties': C[jobs[k][1]]['parties'], 'you': C[jobs[k][1]]['you'], 'text': t}
    first = check([row(k, '') for k in range(len(jobs))]); got = {}
    for key, e, a, b in json.loads(sys.argv[4]):
        z = generate([(chat(ask(C[i])), (int(key.split('|')[0]), fits[f'{m}|{key}'] * e, key.split('|')[1]), [(first[k]['own'], a), (first[k]['bones'], b)]) for k, (m, i) in enumerate(jobs)], bs=128, new=100); v = check([row(k, t) for k, t in enumerate(z)])
        for k, (t, x) in enumerate(zip(z, v)):
            if x['ok'] and not x['swap']: got[(jobs[k], t)] = row(k, t)
        print('   ', key, e, a, b, 'kept so far', len(got), took(), flush=True); save(list(got.values()), f'out/pairs6{part}-{TAG}.json')
    print('PAIRS DONE', took())
