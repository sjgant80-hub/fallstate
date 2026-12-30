# jobs7.py: round 7. The same notes, five jobs, one locked AI. Every set of notes here is made up for practice; the exam's are not among them.
#   python jobs7.py notes <teacher>            the bigger AI writes business notes: many trades, many things gone wrong or right
#   python jobs7.py say <teacher>              it does each job from them, told how in words with three worked examples
#   python jobs7.py fit <model> <tag>          practise one file for each job on the page's own 4-bit copy, on what src/jobs.mjs passed
#   python jobs7.py tune <model> <tag> [jobs]  every file, and simply asking, on notes kept back for tuning
#   (fit <model> <tag> <steps> <jobs> <layer|rule,...> practises some jobs again: text and to-do were, once the checker noticed a job left off the list)
#   python jobs7.py exam <model> <tag> [dry]   the sealed exam, once
#   python jobs7.py ask <teacher> big [dry]    a bigger AI, simply asked, on the same exam notes
import sys, re, json, time, random, os, subprocess
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
JOB, NAME, TAG = sys.argv[1], sys.argv[2], (sys.argv[3:] or [''])[0]
JOBS = ('reply', 'complaint', 'text', 'board', 'todo'); t0 = time.time(); took = lambda: f'{time.time() - t0:.0f}s'
torch.manual_seed(7); R = random.Random(7)
def save(x, f): json.dump(x, open(f, 'w', encoding='utf8'), ensure_ascii=False)
def load(f): return json.load(open(f, encoding='utf8'))
tok = AutoTokenizer.from_pretrained(NAME, padding_side='left')
model = AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float16).cuda().eval()
if TAG and TAG != 'big':   # practise on the very weights the page runs
    size = re.search(r'([\d.]+B)', NAME).group(1); src = open('steer4.py', encoding='utf8').read(); src = src[:src.index("if sys.argv[1] == 'check'")]
    src = src.replace('q4f16.onnx', f'q4f16-{size}.onnx').replace('model_q4f16-' + size, 'model_q4f16').replace('q4f16.tmp', f'q4f16-{size}.tmp')
    if size != '0.5B': src = re.sub(r"URL = '.*'", f"URL = 'https://huggingface.co/onnx-community/Qwen2.5-{size}-Instruct/resolve/main/onnx/model_q4f16.onnx'", src)
    exec(src); swap(model)
for p in model.parameters(): p.requires_grad_(False)
LAYERS = model.model.layers; NL, D, V = len(LAYERS), model.config.hidden_size, model.config.vocab_size

RULE, MASK, LOUD = {}, [None], [None]   # the hook of rounds 2 to 6: a file acts from the last place of the question on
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
SPELT = {}
def ids(text):
    if text not in SPELT: SPELT[text] = tok(text, add_special_tokens=False).input_ids + tok(' ' + text, add_special_tokens=False).input_ids
    return SPELT[text]
class Desk:   # what the page does to the scores: the fence shuts out every other word, and the nudge leans to words of the notes until each is said
    def __init__(self, rows, start):
        self.start = start; self.add = torch.zeros(len(rows), V, device='cuda'); self.shut = torch.zeros(len(rows), V, dtype=torch.bool, device='cuda')
        for r, o in enumerate(rows):
            for text, by in (o or {}).get('lean') or []:
                if by and text: self.add[r, torch.tensor(sorted(set(ids(text))), device='cuda')] += by
            if (o or {}).get('fence'):
                self.shut[r] = True; self.shut[r, torch.tensor(sorted({i for w in o['fence'] for i in ids(w)} | {tok.convert_tokens_to_ids(x) for x in ('<|im_end|>', '<|endoftext|>')}), device='cuda')] = False
    def __call__(self, seq, scores):
        add = self.add.clone(); done = seq[:, self.start:]
        if done.shape[1]: add.scatter_(1, done, 0.)
        return (scores + add[:, :scores.shape[1]]).masked_fill(self.shut[:, :scores.shape[1]], float('-inf'))
def chat(q, examples=()):
    turns = [x for a, b in examples for x in ({'role': 'user', 'content': a}, {'role': 'assistant', 'content': b})]
    return tok.apply_chat_template([{'role': 'system', 'content': 'You are a helpful assistant.'}, *turns, {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)
@torch.no_grad()
def generate(rows, bs=64, new=150, warm=0, again=1.1):   # a row = (prompt, file or None, {'lean': [...], 'fence': [...]} or None)
    order = sorted(range(len(rows)), key=lambda i: len(rows[i][0])); out = [None] * len(rows)
    for a in range(0, len(order), bs):
        ix = order[a:a + bs]; enc = tok([rows[i][0] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); RULE.clear()
        for r, i in enumerate(ix):
            s = rows[i][1]
            if s is None: continue
            if s[0] not in RULE: RULE[s[0]] = (torch.zeros(len(ix), D, device='cuda'), torch.zeros(len(ix), dtype=torch.bool, device='cuda'))
            RULE[s[0]][0][r] = s[1].cuda().float(); RULE[s[0]][1][r] = s[2] == 'hold'
        kw = dict(do_sample=True, temperature=warm, top_p=.95) if warm else dict(do_sample=False, temperature=None, top_p=None, top_k=None); desk = [rows[i][2] if len(rows[i]) > 2 else None for i in ix]
        if any(desk): kw['logits_processor'] = [Desk(desk, enc.input_ids.shape[1])]
        g = model.generate(**enc, max_new_tokens=new, pad_token_id=tok.pad_token_id, repetition_penalty=again, **kw); RULE.clear()
        for i, t in zip(ix, tok.batch_decode(g[:, enc.input_ids.shape[1]:], skip_special_tokens=True)): out[i] = t.strip()
        del g, enc
        if a // bs % 10 == 0: print('   ', a + len(ix), 'of', len(rows), took(), flush=True)
    return out
try: from nodejs_wheel.executable import ROOT_DIR; NODE = os.path.join(ROOT_DIR, 'bin', 'node')
except Exception: NODE = 'node'
def check(rows):   # the page's own kernels, in node, 12 at once
    from concurrent.futures import ThreadPoolExecutor
    P = min(12, max(1, len(rows) // 40)); out = [None] * len(rows)
    def part(k):
        a, b = f'out/j{os.getpid()}-{k}.in', f'out/j{os.getpid()}-{k}.out'; open(a, 'w', encoding='utf8').write('\n'.join(json.dumps(r) for r in rows[k::P])); subprocess.run([NODE, 'judge7.mjs', a, b], check=True); return [json.loads(l) for l in open(b, encoding='utf8').read().split('\n') if l]
    with ThreadPoolExecutor(P) as pool:
        for k, some in enumerate(pool.map(part, range(P))): out[k::P] = some
    return out

TRADES = 'a kettle shop|a plumber|a dentist|a gym|a letting agent|a bakery|a garage|a hotel|a furniture shop|a broadband company|a nursery|a hairdresser|a coach company|an online bookshop|a roofing firm|a vet|a dry cleaner|a caterer|a language school|a garden centre|a removals firm|a phone repair shop|an estate agent|a theatre|a window cleaner|a bike shop|a florist|an energy company|a printer|a care agency|a driving school|a wine merchant|a carpet fitter|a pharmacy|a music teacher|a caravan park|a software company|a locksmith|a toy shop|a swimming pool'.split('|')
KEPT = 'an optician|a boat hire firm|a photographer|a kitchen fitter'.split('|')   # for tuning only
EVENTS = 'something arrived broken|a delivery is late|a customer was charged twice|an appointment has to move|the wrong thing was sent|a repair took longer than promised|a customer is owed money|a job is finished and one thing is left to do|a member of staff was rude|a customer asked to cancel|a price is going up|something was lost|a booking was missed|the customer found a fault|a part is out of stock|the customer sent a kind message and a question|an invoice was wrong|the work must stop for a few days|a customer wants to change an order|a safety check is due'.split('|')
N1 = {'them': 'Mrs Patel', 'us': 'Harbour Home', 'facts': 'Order 4417 arrived on 12 March with a cracked kettle.\nWe will refund £38 by 19 March.\nMrs Patel does not need to send the kettle back.', 'inside': 'The courier dropped the parcel, and it cost us £52.\nSam will call the courier by 14 March.'}
N2 = {'them': 'Tom Reed', 'us': 'Bright Boilers', 'facts': 'Our engineer missed the visit on Tuesday 6 May because his van broke down.\nThe engineer will come on Friday 9 May between 9am and 11am.\nWe have taken £25 off the bill.', 'inside': 'The van needs a new clutch, which will cost us £640.\nPriya must book the van repair by 8 May.'}
N3 = {'them': 'Dr Okoro', 'us': 'Lantern Books', 'facts': 'We charged the card twice for invoice 208 on 3 June.\nWe refunded £64.50 on 5 June.\nThe money can take five working days to arrive.', 'inside': 'Eleven other customers were charged twice.\nLeah will check the payment system by 10 June.'}
HOW = {'reply': ('Write the body of a friendly email from us to this customer. Start by thanking them. Call the customer "you" and call us "we". Say every fact, with every figure and date. Add nothing that is not in the notes. No greeting and no sign-off. Two to five sentences.',
   'Thank you for letting us know. Order 4417 arrived on 12 March with a cracked kettle, and we are sorry about that. We will refund you £38 by 19 March, and you do not need to send the kettle back.', 'Thank you for waiting for us. Our engineer missed your visit on Tuesday 6 May because his van broke down. He will come on Friday 9 May between 9am and 11am, and we have taken £25 off your bill.', 'Thank you for getting in touch. We charged your card twice for invoice 208 on 3 June, and we refunded £64.50 on 5 June. The money can take five working days to arrive.'),
 'complaint': ('Write the body of a formal answer from us to this customer\'s complaint. Start with "We are sorry that". Call the customer "you" and call us "we". Say every fact, with every figure and date. Add nothing that is not in the notes. Use no short forms such as "we\'ll". No greeting and no sign-off. Two to five sentences.',
   'We are sorry that order 4417 arrived on 12 March with a cracked kettle. We will refund £38 to you by 19 March. You do not need to send the kettle back.', 'We are sorry that our engineer missed your visit on Tuesday 6 May. His van broke down. The engineer will come on Friday 9 May between 9am and 11am, and we have taken £25 off your bill.', 'We are sorry that we charged your card twice for invoice 208 on 3 June. We refunded £64.50 to you on 5 June. The money can take five working days to arrive.'),
 'text': ('Write one short text message from us to this customer, 160 characters at most. Call the customer "you" and call us "we". Say what we will do next, with every figure and date. Add nothing that is not in the notes. No greeting, no name and no sign-off.',
   'Sorry about the cracked kettle. We will refund you £38 by 19 March. You do not need to send it back.', 'Sorry we missed your visit. Our engineer will come on Friday 9 May between 9am and 11am.', 'Sorry we charged you twice. We refunded £64.50 on 5 June. It can take five working days to arrive.'),
 'board': ('Write a summary for our board in exactly three lines. The first line starts with "What happened:", the second with "Money:" and the third with "Next:". Never say "you". Say every figure and date once. Add nothing that is not in the notes. Write only the three lines.',
   'What happened: The courier dropped a parcel, and a kettle arrived cracked on 12 March.\nMoney: £38 to refund by 19 March, and it cost us £52.\nNext: Sam will call the courier by 14 March.', 'What happened: Our engineer missed a visit on Tuesday 6 May because his van broke down.\nMoney: £25 taken off the bill, and a new clutch will cost us £640.\nNext: Priya must book the van repair by 8 May. The engineer will come on Friday 9 May between 9am and 11am.', 'What happened: We charged a card twice on 3 June, and eleven other customers were charged twice.\nMoney: £64.50 refunded on 5 June. It can take five working days to arrive.\nNext: Leah will check the payment system by 10 June.'),
 'todo': ('Write the to-do list for our team: one line for each thing still to be done, and nothing that is already done. Each line starts with "- ", then the name of the person who will do it, or "We" when nobody is named, then ": ", then the thing to do with its date and figures. Add nothing that is not in the notes. Write only the lines.',
   '- We: refund £38 by 19 March\n- Sam: call the courier by 14 March', '- Engineer: come on Friday 9 May between 9am and 11am\n- Priya: book the van repair by 8 May', '- Leah: check the payment system by 10 June')}
def show(n, inside=True): return f"Customer: {n['them']}\nWe are: {n['us']}\nFacts:\n" + '\n'.join('- ' + x for x in n['facts'].split('\n')) + ('\nFor us only:\n' + '\n'.join('- ' + x for x in n['inside'].split('\n')) if inside and n['inside'] else '')
PRIVATE = ('board', 'todo'); asks = lambda j, n: show(n, j in PRIVATE)
asked = lambda j, n: chat(f'{asks(j, n)}\n\n{HOW[j][0]}', [(f'{asks(j, e)}\n\n{HOW[j][0]}', y) for e, y in zip((N1, N2, N3), HOW[j][1:])])
def parse(t):
    m = re.match(r'^Customer: (.{3,30})\nWe are: (.{3,40})\nFacts:\n((?:- .+\n){2,4})For us only:\n((?:- .+(?:\n|$)){1,2})$', t.strip() + '\n')
    if not m: return None
    facts, inside = ('\n'.join(x[2:].strip() for x in m.group(k).strip().split('\n')) for k in (3, 4)); return {'them': m.group(1).strip(), 'us': m.group(2).strip(), 'facts': facts, 'inside': inside}
if JOB == 'notes':
    TELL = 'Write notes a person in the office would jot down. The business is {}. What happened: {}. Follow the same form exactly: the customer\'s name, our name, two to four facts for the customer, then one or two lines for us only. Short plain sentences. Use a different date, sum of money, name and order or booking number each time. Say who will do what by when. The lines for us only hold a cost, a cause or a job for one named member of staff.'
    ex = [(TELL.format(b, e), show(n)) for b, e, n in (('a kitchen shop', 'something arrived broken', N1), ('a boiler repair firm', 'a booking was missed', N2), ('a bookshop', 'a customer was charged twice', N3))]; got = {}
    for name, trades, copies in (('practice', TRADES, 3), ('tune', KEPT, 2)):
        jobs = [(b, e) for b in trades for e in EVENTS for _ in range(copies)]; z = [parse(t) for t in generate([(chat(TELL.format(b, e), ex), None) for b, e in jobs], bs=40, new=190, warm=1.0, again=1.0)]
        seen = set(); keep = []
        for n in z:
            if n and re.search(r'\d', n['facts']) and re.search(r'\b(will|must)\b', n['facts'] + n['inside']) and n['facts'] not in seen and not re.search(r'\byou\b', n['facts'], re.I): seen.add(n['facts']); keep.append(n)
        got[name] = keep; print(name, len(keep), 'of', len(jobs), took(), flush=True)
    save(got, 'out/notes7.json'); [print(show(n), '\n') for n in got['practice'][::max(1, len(got['practice']) // 6)]]
if JOB == 'say':
    N = load('out/notes7.json')['practice'][:1000]; out = {}
    for j in JOBS:
        got = generate([(asked(j, n), None) for n in N], bs=40, new=170, warm=.6, again=1.0); out[j] = got; save(out, 'out/say7.json'); print('SAID', j, took(), flush=True); [print('   ', t.replace('\n', ' / ')) for t in got[::max(1, len(got) // 5)]]
@torch.no_grad()
def means(prompts, answers, bs=24):
    res = []
    for a in range(0, len(prompts), bs):
        pre = prompts[a:a + bs]; n = [len(tok(p, add_special_tokens=False).input_ids) for p in pre]; enc = tok([p + t for p, t in zip(pre, answers[a:a + bs])], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); hs = model(**enc, output_hidden_states=True, use_cache=False).hidden_states[1:]; T = enc.input_ids.shape[1]
        for r in range(len(pre)): res.append(torch.stack([h[r, T - int(enc.attention_mask[r].sum()) + n[r]:].float().mean(0) for h in hs]).cpu())
    return torch.stack(res)
if JOB == 'fit':   # out/good7.json: { job: [[notes, answer], ...] }, only what the kernels passed
    S = load('out/good7.json'); steps = int((sys.argv[4:] or [360])[0]); only = (sys.argv[5:] or [','.join(JOBS)])[0].split(','); per = 12 if len(only) == len(JOBS) else 24; combos = [tuple(x.split('|')) for x in (sys.argv[6:] or [','.join(f'{round(NL * f)}|{r}' for f in (.25, .36, .5) for r in ('push', 'hold'))])[0].split(',')]; model.float(); fits = {}
    sm = torch.stack([means([chat(asks(j, n)) for n, _ in x], [t for _, t in x]) for j, x in ((j, random.Random(1).sample(S[j], 48)) for j in JOBS)]); norms = sm.norm(dim=-1).mean((0, 1)); base = sm.mean((0, 1)); print('norms', took(), flush=True)
    for layer in dict.fromkeys(int(l) for l, _ in combos):
        for rule in [r for l, r in combos if int(l) == layer]:
            hold = rule == 'hold'; size = float(norms[layer]); init = []
            for i in range(len(JOBS)):
                d = sm[i].mean(0)[layer] - base[layer]
                if hold: u = d / d.norm(); d = u * max(float(sm[i].mean(0)[layer] @ u), .1 * size)
                init.append(d / size)
            P = torch.nn.Parameter(torch.stack(init).cuda()); opt = torch.optim.Adam([P], lr=3e-3, betas=(.9, .98)); r = random.Random(layer)
            for step in range(steps):
                for g in opt.param_groups: g['lr'] = 3e-3 * min(1, (step + 1) / 15) * (1 - .9 * step / steps)
                rows = [(i, chat(asks(j, n)), t) for i, j in enumerate(JOBS) if j in only for n, t in r.sample(S[j], per)]; rows.sort(key=lambda z: len(z[1]) + len(z[2])); opt.zero_grad(); seen = []
                for part in (rows[k:k + 20] for k in range(0, len(rows), 20)):
                    n = [len(tok(p, add_special_tokens=False).input_ids) for _, p, _ in part]; enc = tok([p + t + '<|im_end|>' for _, p, t in part], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); T = enc.input_ids.shape[1]
                    start = torch.tensor([T - int(enc.attention_mask[k].sum()) + n[k] for k in range(len(part))], device='cuda'); at = torch.arange(T, device='cuda')[None]; who = torch.tensor([i for i, _, _ in part], device='cuda')
                    MASK[0] = (at >= start[:, None] - 1).float()[..., None]; LOUD[0] = []; RULE[layer] = (P[who] * size, torch.full((len(part),), hold, device='cuda'))
                    with torch.autocast('cuda', dtype=torch.bfloat16): h = model.model(**enc, use_cache=False).last_hidden_state; m = at[:, 1:] >= start[:, None]; logits = model.lm_head(h[:, :-1][m])
                    ce = torch.nn.functional.cross_entropy(logits.float(), enc.input_ids[:, 1:][m], reduction='none'); row = torch.arange(len(part), device='cuda')[:, None].expand(-1, T - 1)[m]; zero = torch.zeros(len(part), device='cuda')
                    each = zero.index_add(0, row, ce) / zero.index_add(0, row, torch.ones_like(ce)); loud = (LOUD[0][0].norm(dim=-1).sum(1) / MASK[0].sum((1, 2))) / size
                    ((each + .02 * loud ** 2).sum() / per).backward(); seen.append((who.cpu(), each.detach().cpu())); RULE.clear(); MASK[0] = None; LOUD[0] = None
                opt.step()
                if step in (0, 60, 200, steps - 1): w, e = (torch.cat(z) for z in zip(*seen)); print('   ', layer, rule, step, [round(float(e[w == i].mean()), 2) for i, j in enumerate(JOBS) if j in only], took(), flush=True)
            for i, j in enumerate(JOBS):
                if j in only: fits[f'{j}|{layer}|{rule}'] = (P[i].detach() * size).cpu()
            torch.save({'fits': fits, 'norms': norms}, f'out/jobs7-fits-{TAG}' + ('.pt' if len(only) == len(JOBS) else '-again.pt'))   # a job practised again takes the place of its first files
    print('FIT DONE', took())
desk = lambda x, a, b, fence=True: {'lean': [(x['own'], a), (x['bones'], b)], 'fence': x['fence'] if fence else None}
if JOB == 'tune':
    N = random.Random(3).sample(load('out/notes7.json')['tune'], 50); F = torch.load(f'out/jobs7-fits-{TAG}.pt')['fits']; new = torch.load(f'out/jobs7-fits-{TAG}-again.pt')['fits'] if os.path.exists(f'out/jobs7-fits-{TAG}-again.pt') else {}; done = {k.split('|')[0] for k in new}; F = {**{k: v for k, v in F.items() if k.split('|')[0] not in done}, **new}; J7 = (sys.argv[4:] or [','.join(JOBS)])[0].split(','); first = {j: check([{'job': j, 'notes': n, 'text': '', 'set': 1} for n in N]) for j in JOBS}; res, texts = [], {}
    for again in (1.0, 1.1):
        arms = [(j, k, a, b, fn) for j in J7 for k in ['asked', 'bare'] + [x for x in F if x.startswith(j + '|')] for a, b, fn in ((0, 0, True), (1, 1, True), (2, 2, True), (0, 0, False))]
        z = generate([(asked(j, n) if k == 'asked' else chat(asks(j, n)), None if k in ('asked', 'bare') else (int(k.split('|')[1]), F[k], k.split('|')[2]), desk(first[j][i], a, b, fn)) for j, k, a, b, fn in arms for i, n in enumerate(N)], bs=96, again=again)
        v = check([{'job': j, 'notes': n, 'text': z[c * len(N) + i]} for c, (j, *_) in enumerate(arms) for i, n in enumerate(N)])
        for c, (j, k, a, b, fn) in enumerate(arms): x = v[c * len(N):(c + 1) * len(N)]; key = f'{j} {k} {a} {b} {fn} {again}'; res.append([key, sum(y['shape'] for y in x), sum(y['ok'] for y in x)]); texts[key] = z[c * len(N):(c + 1) * len(N)]; print(*res[-1], took(), flush=True)
        save({'res': res, 'notes': N, 'texts': texts}, f'out/jobs7-tune-{TAG}' + ('.json' if len(J7) == len(JOBS) else '-again.json'))
    print('TUNE DONE', took())
def weight_hash():
    import hashlib
    h = hashlib.sha256()
    for k, p in sorted(model.state_dict().items()): h.update(k.encode()); h.update(p.detach().cpu().contiguous().view(torch.uint8).numpy().tobytes())
    return h.hexdigest()
def sealed(files):   # the exam opens only when every file here is the one that was sealed
    import hashlib
    raw = open('SEAL-8.json', 'rb').read(); want = json.loads(raw)['files']; sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest(); wrong = [n for n, f in files if want.get(n) != sha(f)]
    if wrong: sys.exit('Error: not what was sealed: ' + ', '.join(wrong))
    return hashlib.sha256(raw).hexdigest()
if JOB in ('exam', 'ask'):   # with 'dry' it is a rehearsal, on notes kept for tuning
    SCRIPTS = [('src/facts.mjs', 'facts.mjs'), ('src/truth.mjs', 'truth.mjs'), ('src/jobs.mjs', 'jobs.mjs'), ('data/words-7.json', 'words-7.json'), ('data/choice-7.json', 'choice-7.json'), ('tools/judge7.mjs', 'judge7.mjs'), ('tools/jobs7.py', 'jobs7.py'), ('tools/steer4.py', 'steer4.py'), ('data/files-7.json', 'files-7.json'), ('data/questions-7.json', 'questions-7.json')]
    dry = 'dry' in sys.argv; seal = None if dry else sealed(SCRIPTS); N = load('tries-7.json' if 'tries' in sys.argv else 'rehearsal-7.json')['notes'] if dry else load('questions-7.json')['notes']; K = load('choice-7.json'); before = weight_hash(); again = K['again']; out = {}
    jobs = [(j, i) for j in JOBS for i in range(len(N))]; first = check([{'job': j, 'notes': N[i], 'text': '', 'set': 1} for j, i in jobs]); _, a0, b0 = K['plan'][0]
    def put(name, z):   # a line said twice is dropped, for the rivals too
        z = [x['text'] for x in check([{'job': j, 'notes': N[i], 'text': t} for (j, i), t in zip(jobs, z)])]
        for j in JOBS: out[f'{j}|{name}'] = [t for (x, _), t in zip(jobs, z) if x == j]
    if JOB == 'exam':
        F = load('files-7.json'); left = list(range(len(jobs))); say, go = {}, {}; rule = lambda k, e: (F[jobs[k][0]]['layer'], torch.tensor(F[jobs[k][0]]['v']) * e, F[jobs[k][0]]['rule'])
        for t, (e, a, b) in enumerate(K['plan'], 1):
            got = generate([(chat(first[k]['ask'] + ('\n\n' + go[k]['told'] if go[k].get('told') else '')) + go[k]['begun'], rule(k, e), desk({**first[k], 'own': go[k]['own'] or first[k]['own']}, a, b)) if go.get(k) else (chat(first[k]['ask'] + ('\n\n' + say[k] if say.get(k) else '')), rule(k, e), desk(first[k], a, b)) for k in left], again=again); z = [''] * len(jobs)
            for k, x in zip(left, got): z[k] = go[k]['begun'] + ' ' + x if go.get(k) else x   # a list that stopped early is carried on, not written again
            v = check([{'job': jobs[k][0], 'notes': N[jobs[k][1]], 'text': z[k]} for k in left]); say = {k: x['remind'] for k, x in zip(left, v)} if K.get('remind', True) else {}; go = {k: x['carry'] for k, x in zip(left, v)}; left = [k for k, x in zip(left, v) if not x['ok']]; put(f'try {t}', z); print('   try', t, 'passed', {j: len(N) - sum(jobs[k][0] == j for k in left) for j in JOBS}, took(), flush=True)
        if 'tries' in sys.argv: sys.exit()   # choosing the tries, on tuning notes
        put('open', generate([(chat(x['ask']), rule(k, 1), None) for k, x in enumerate(first)], again=again))   # the file with no fence and no nudge
        put('bare', generate([(chat(x['ask']), None, desk(x, a0, b0)) for x in first], again=again)); put('free', generate([(chat(x['ask']), None, None) for x in first], again=again))
    put('asked' if JOB == 'exam' else 'big', generate([(asked(j, N[i]), None, desk(first[k], a0, b0)) for k, (j, i) in enumerate(jobs)], bs=32, again=again))   # the rival has the same fence and the same nudge
    save({'seal': seal, 'model': NAME, 'weights_before': before, 'weights_after': weight_hash(), 'texts': out, 'seconds': round(time.time() - t0)}, f"out/{'dry' if dry else 'exam'}7-{TAG}.json"); print('EXAM DONE', took())
