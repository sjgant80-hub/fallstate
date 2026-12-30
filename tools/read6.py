# read6.py: a file that reads. A bigger AI marks thousands of rewrites (does it keep the same meaning?), and the marks are
# folded into one vector for the small AI: its state after reading clause and rewrite, times the vector, says keep or hold back.
#   read6.py mark <big model> <pairs.json,...> <out.json>          the bigger AI's marks
#   read6.py fit  <small model> <marks.json> <labels.json> <tag>   the reader, tried on marks made by hand that it never saw
import json, sys, time, re, torch
from transformers import AutoTokenizer, AutoModelForCausalLM
JOB, NAME = sys.argv[1:3]; t0 = time.time(); load = lambda f: json.load(open(f, encoding='utf8')); tok = AutoTokenizer.from_pretrained(NAME); tok.padding_side = 'left'; tok.pad_token = tok.pad_token or tok.eos_token
model = AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float16).cuda().eval()
if JOB in ('fit', 'try'):   # the reader is made on the very weights the page runs
    size = re.search(r'([\d.]+B)', NAME).group(1); src = open('steer4.py', encoding='utf8').read(); src = src[:src.index("if sys.argv[1] == 'check'")]; src = src.replace('q4f16.onnx', f'q4f16-{size}.onnx').replace('model_q4f16-' + size, 'model_q4f16').replace('q4f16.tmp', f'q4f16-{size}.tmp'); held_name = NAME
    exec(src); swap(model); NAME = held_name
chat = lambda q: tok.apply_chat_template([{'role': 'system', 'content': 'You are a helpful assistant.'}, {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)
def back(r):   # a letter is read with the client's name put back
    return re.sub(r'\b[Yy]ou\b', 'the ' + r['you'], re.sub(r'\b[Yy]our\b', 'the ' + r['you'] + "'s", r['text'])) if r['mode'] == 'letter' else r['text']
SAME = lambda r: f"Clause: {r['clause']}\nRewrite: {back(r)}\n\nDoes the rewrite keep exactly the same legal meaning: the same people doing the same things, on the same conditions? Answer Yes or No."
CHANGE = lambda r: f"Clause: {r['clause']}\nRewrite: {back(r)}\n\nDoes the rewrite change who must do something, drop a condition, or add something the clause does not say? Answer Yes or No."
def batches(qs, bs):
    order = sorted(range(len(qs)), key=lambda i: len(qs[i]))
    for a in range(0, len(order), bs): ix = order[a:a + bs]; yield ix, tok([chat(qs[i]) for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda')
@torch.no_grad()
def yes(qs, bs=48):
    Y, N = tok('Yes', add_special_tokens=False).input_ids[0], tok('No', add_special_tokens=False).input_ids[0]; out = [0.] * len(qs)
    for ix, e in batches(qs, bs):
        h = model.model(**e).last_hidden_state[:, -1]; z = model.lm_head(h).float()
        for i, v in zip(ix, (z[:, Y] - z[:, N]).tolist()): out[i] = v
    return out
@torch.no_grad()
def states(rows, layers, bs=48):   # the state at the last place of the question, after each layer
    out = torch.zeros(len(rows), len(layers), model.config.hidden_size)
    for ix, e in batches([SAME(r) for r in rows], bs):
        h = model.model(**e, output_hidden_states=True).hidden_states; out[ix] = torch.stack([h[k + 1][:, -1] for k in layers], 1).float().cpu()
    return out
def auc(s, y): p, n = s[y > .5], s[y < .5]; return ((p[:, None] > n).float().mean() + .5 * (p[:, None] == n).float().mean()).item()
if JOB == 'mark':
    R = [r for f in sys.argv[3].split(',') for r in load(f)]; a = yes([SAME(r) for r in R]); print('one', round(time.time() - t0), flush=True); b = yes([CHANGE(r) for r in R])
    for r, x, z in zip(R, a, b): r['same'] = x; r['change'] = z
    json.dump(R, open(sys.argv[4], 'w')); print('MARK DONE', len(R), round(time.time() - t0))
if JOB == 'fit':
    R, H, TAG = [r for f in sys.argv[3].split(',') for r in load(f)], load(sys.argv[4]), sys.argv[5]; raw = torch.tensor([r['same'] - r['change'] for r in R]).cuda(); held = sorted({r['clause'] for r in R}); held = set(held[::10]); test = torch.tensor([r['clause'] in held for r in R]).cuda()
    layers = list(range(14, model.config.num_hidden_layers - 1, 2)); X = states(R, layers).cuda(); Z = states(H, layers).cuda(); h = torch.tensor([float(r['right']) for r in H]); print('states', tuple(X.shape), 'made from', len({r['clause'] for r in R}), 'clauses', round(time.time() - t0), flush=True); best = {}
    for soft in (4., 8., 16., 1e6):   # how far a mark counts: a sure wrong is not ten times a wrong
        y = torch.tanh(raw / soft) if soft < 1e5 else raw; y = (y - y[~test].mean()) / y[~test].std()
        for j, k in enumerate(layers):
            m, s = X[~test, j].mean(0), X[~test, j].std(0) + 1e-3; A, B, C = ((v[:, j] - m) / s for v in (X[~test], X[test], Z)); G = A.T @ A / len(A)
            for lam in (.01, .03, .1, .3, 1.):
                w = torch.linalg.solve(G + lam * torch.eye(len(G), device='cuda'), A.T @ y[~test] / len(A)); o = B @ w; best[soft, k, lam] = (auc(o, (raw[test] > 0).float()), (w / s).cpu(), (m @ (w / s)).item(), (C @ w).cpu(), o.cpu())
            l = max((v[0], q) for q, v in best.items() if q[:2] == (soft, k)); o = best[l[1]][3]; n = o.argsort(descending=True); print('soft', soft, 'layer', k, 'lam', l[1][2], 'on clauses it never saw, auc', round(l[0], 3), '| by hand auc', round(auc(o, h), 3), {q: round(100 * h[n[:int(q * len(n) / 100)]].mean().item()) for q in (90, 80, 70, 60, 50)}, flush=True)
    torch.save({'best': best, 'test_marks': raw[test].cpu(), 'by_hand': h}, f'out/read6-{TAG}.pt'); print('FIT DONE', round(time.time() - t0))
