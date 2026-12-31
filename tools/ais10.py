# ais10.py: round 10. Three AIs, each unpacked from the very file its page runs (4-bit weights, checked by fingerprint), and one way to put a push into any of them.
#   ai = AI('home' | 'little' | 'other', dtype)     ai.push(vecs [rows x 3 x d], from which place)     ai.nll(rows, vecs)     ai.write(rows, vecs, desks)
import os, re, json, hashlib, urllib.request, time
import numpy as np, onnx, torch
from transformers import AutoConfig, AutoModelForCausalLM, AutoTokenizer
HUB = 'https://huggingface.co/onnx-community/'
SPEC = {
 'home': {'name': 'Qwen2.5-1.5B-Instruct', 'repo': HUB + 'Qwen2.5-1.5B-Instruct/resolve/d54957e3af1be04546436e874a60fe386041b244/', 'files': [('onnx/model_q4f16.onnx', '19dec9f63488016185ba997d5e4492b5ac5b4f7ef1abb45243a91de958838dcd')], 'again': 1.1},
 'little': {'name': 'Qwen2.5-0.5B-Instruct', 'repo': HUB + 'Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e/', 'files': [('onnx/model_q4f16.onnx', 'b11c1dd99efd57e6c6e5bc4443a019931a5fbd5dd500d48644d8225f5ce0b2cb')], 'again': 1.1},
 'other': {'name': 'Llama-3.2-1B-Instruct', 'repo': HUB + 'Llama-3.2-1B-Instruct-ONNX/resolve/82ac69368916173bad498ad390290faab92d4fb0/', 'files': [('onnx/model_q4f16.onnx', 'fccc573530dbefac92a36797262e4228dc6fb474734d80f6781e37744550333c'), ('onnx/model_q4f16.onnx_data', '3f11fd184cd0b34f359cc2696c898026dfc0e169e56c3a2505ae964948a873f1')], 'again': 1.0},
}
AT = (.2, .36, .52)   # the three places a dock reaches, as a share of the way up
def fetch(key):
    s = SPEC[key]; d = f'ai-{key}'; os.makedirs(d, exist_ok=True); got = {}
    for f in ('config.json', 'tokenizer.json', 'tokenizer_config.json'):
        if not os.path.exists(f'{d}/{f}'): urllib.request.urlretrieve(s['repo'] + f, f'{d}/{f}')
    for f, want in s['files']:
        p = f'{d}/{os.path.basename(f)}'
        if not os.path.exists(p): urllib.request.urlretrieve(s['repo'] + f, p + '.tmp'); os.rename(p + '.tmp', p)
        h = hashlib.sha256()
        with open(p, 'rb') as x:
            for b in iter(lambda: x.read(1 << 24), b''): h.update(b)
        got[os.path.basename(f)] = h.hexdigest(); assert want is None or want == h.hexdigest(), (p, 'is not the published file')
    return d, got
def weights(d):   # every weight in the file, under the name the maths library uses
    g = onnx.load(f'{d}/model_q4f16.onnx').graph; T = {t.name: t for t in g.initializer}; arr = lambda n: onnx.numpy_helper.to_array(T[n]); out = {}
    for n in g.node:
        if n.op_type != 'MatMulNBits': continue
        a = {x.name: x.i for x in n.attribute}; K, N, B = a['K'], a['N'], a['block_size']; assert a['bits'] == 4
        q = arr(n.input[1]).reshape(N, -1, B // 2); q = np.stack([q & 15, q >> 4], -1).reshape(N, -1, B).astype(np.float32); s = arr(n.input[2]).astype(np.float32).reshape(N, -1, 1); z = 8.0
        if len(n.input) > 3 and n.input[3]: z = arr(n.input[3]).reshape(N, -1); z = np.stack([z & 15, z >> 4], -1).reshape(N, -1)[:, :q.shape[1], None].astype(np.float32)
        out[re.sub(r'/MatMul_Q4$', '', n.name).strip('/').replace('/', '.').replace('.attn.', '.self_attn.') + '.weight'] = ((q - z) * s).reshape(N, -1)[:, :K]
    for n in T:
        if re.search(r'(embed_tokens|layernorm|norm)\.weight$', n): out[re.sub(r'layers\.\d+\.final_norm_layernorm', 'norm', n)] = arr(n).astype(np.float32)
        elif re.search(r'_proj.*bias$', n, re.I): out[re.sub(r'\.MatMul|\.Add', '', n).replace('.attn.', '.self_attn.')] = arr(n).astype(np.float32)
    return out, sorted(set(T))
class AI:
    def __init__(self, key, dtype=torch.bfloat16):
        s = SPEC[key]; self.key, self.name, self.again = key, s['name'], s['again']; d, self.sha = fetch(key); cfg = AutoConfig.from_pretrained(d); cfg._attn_implementation = 'sdpa'
        if key == 'other': cfg.rope_scaling = {'factor': 32.0, 'high_freq_factor': 4.0, 'low_freq_factor': 1.0, 'original_max_position_embeddings': 8192, 'rope_type': 'llama3'}; cfg.rope_theta = 500000.0
        W, names = weights(d)
        if key == 'other': model = AutoModelForCausalLM.from_config(cfg, torch_dtype=torch.float32)
        else: model = AutoModelForCausalLM.from_pretrained('Qwen/' + self.name, torch_dtype=torch.float32, attn_implementation='sdpa')
        P = dict(model.named_parameters()); done = set()
        for n, w in W.items():
            if n in P: assert tuple(P[n].shape) == w.shape, (n, P[n].shape, w.shape); P[n].data = torch.from_numpy(np.array(w)); done.add(n)
        left = [n for n in P if n not in done]; print(self.name, len(done), 'weights from the published file,', 'not in it by name:', left[:4], len(left), flush=True); assert key != 'other' or not left, (left, names[:40])
        if 'lm_head.weight' in W: model.lm_head.weight = torch.nn.Parameter(torch.from_numpy(np.array(W['lm_head.weight'])))   # it reads words from its full table and writes them from the 4-bit one
        self.model = model.to('cuda', dtype).eval(); [p.requires_grad_(False) for p in self.model.parameters()]
        self.tok = AutoTokenizer.from_pretrained(d); self.tok.padding_side = 'left'; self.end = '<|eot_id|>' if key == 'other' else '<|im_end|>'; self.ends = [self.tok.convert_tokens_to_ids(x) for x in ((self.end, '<|end_of_text|>') if key == 'other' else (self.end, '<|endoftext|>'))]; self.pad = self.ends[1]; self.tok.pad_token = self.tok.convert_ids_to_tokens(self.pad)
        self.L = self.model.model.layers; self.n = len(self.L); self.d = self.model.config.hidden_size; self.V = self.model.config.vocab_size; self.at = [round(self.n * f) for f in AT]; self.vec = None; self.mask = None; self.loud = []; self.size = None; self.cut = {}; self.spelt = {}; self.many = None
        for j, l in enumerate(self.at): self.L[l].register_forward_hook(self.hook(j))
    def hook(self, j):
        def f(mod, inp, out):
            if self.vec is None: return out
            h = out[0] if isinstance(out, tuple) else out; add = self.vec[:, j][:, None].to(h.dtype)
            if self.mask is not None: add = add * self.mask.to(h.dtype)
            elif h.shape[1] > 1: add = torch.cat([torch.zeros_like(h[:, :-1]), add.expand(-1, 1, -1)], 1)
            h = h + add; return (h,) + tuple(out[1:]) if isinstance(out, tuple) else h
        return f
    def chat(self, q, shown=()):   # exactly what the page writes round a question
        T = [('system', 'You are a helpful assistant.')] + [x for a, b in shown for x in (('user', a), ('assistant', b))] + [('user', q)]
        if self.key == 'other': return '<|begin_of_text|>' + ''.join(f'<|start_header_id|>{r}<|end_header_id|>\n\n{t}<|eot_id|>' for r, t in T) + '<|start_header_id|>assistant<|end_header_id|>\n\n'
        return ''.join(f'<|im_start|>{r}\n{t}<|im_end|>\n' for r, t in T) + '<|im_start|>assistant\n'
    def ids(self, t):
        return self.tok(t, add_special_tokens=False).input_ids
    def spell(self, rows, most=420):   # rows = (question, answer) → (ids, where the answer starts)
        a = self.tok([self.chat(q) for q, _ in rows], add_special_tokens=False).input_ids; b = self.tok([t + self.end for _, t in rows], add_special_tokens=False).input_ids; return [(x + y, len(x)) if len(x) + len(y) <= most else None for x, y in zip(a, b)]
    def batch(self, spelt):
        T = max(len(x) for x, _ in spelt); T = -(-T // 16) * 16; ids = torch.full((len(spelt), T), self.pad); seen = torch.zeros((len(spelt), T), dtype=torch.long)
        for i, (x, _) in enumerate(spelt): ids[i, :len(x)] = torch.tensor(x); seen[i, :len(x)] = 1
        return ids.cuda(), seen.cuda(), torch.tensor([s for _, s in spelt], device='cuda')
    def nll(self, spelt, vecs=None):   # how surprised it is by each answer, a word at a time, on average. The push acts from the last place of the question on
        ids, seen, start = self.batch(spelt); at = torch.arange(ids.shape[1], device='cuda')[None]; self.vec = vecs; self.mask = (at >= start[:, None] - 1).float()[..., None]
        try: h = self.model.model(input_ids=ids, attention_mask=seen, use_cache=False).last_hidden_state
        finally: self.vec = None; self.mask = None
        m = (at[:, 1:] >= start[:, None]) & (seen[:, 1:] > 0); lo = self.model.lm_head(h[:, :-1][m]).float(); ce = torch.nn.functional.cross_entropy(lo, ids[:, 1:][m], reduction='none'); row = torch.arange(len(spelt), device='cuda')[:, None].expand_as(m)[m]; z = torch.zeros(len(spelt), device='cuda')
        return z.index_add(0, row, ce) / z.index_add(0, row, torch.ones_like(ce)).clamp_min(1)
    @torch.no_grad()
    def states(self, spelt, bs=64):   # its own state over each answer, at the three places [rows x 3 x d]
        out = []
        for a in range(0, len(spelt), bs):
            some = spelt[a:a + bs]; ids, seen, start = self.batch(some); at = torch.arange(ids.shape[1], device='cuda')[None]; m = ((at >= start[:, None]) & (seen > 0)).float()[..., None]; keep = {}
            hs = [self.L[l].register_forward_hook(lambda mod, i, o, l=l: keep.__setitem__(l, o[0] if isinstance(o, tuple) else o)) for l in self.at]; self.model.model(input_ids=ids, attention_mask=seen, use_cache=False); [h.remove() for h in hs]
            out.append(torch.stack([(keep[l].float() * m).sum(1) / m.sum(1) for l in self.at], 1).cpu())
        return torch.cat(out)
    def breaks(self, i):
        if i not in self.cut: self.cut[i] = '\n' in self.tok.decode([i])
        return self.cut[i]
    def forms(self, t):
        if t not in self.spelt: self.spelt[t] = self.ids(t) + self.ids(' ' + t)
        return self.spelt[t]
    @torch.no_grad()
    def write(self, rows, bs=64, new=150, again=None, warm=0):   # rows = (prompt text, vec [3 x d] or None, desk or None); desk = {'lean': [(text, by)], 'fence': [words] or None, 'opens': ([a line's opening], by)}
        order = sorted(range(len(rows)), key=lambda i: len(rows[i][0])); out = [None] * len(rows); t0 = time.time()
        for a in range(0, len(order), bs):
            ix = order[a:a + bs]; enc = self.tok([rows[i][0] for i in ix], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); kw = dict(do_sample=True, temperature=warm, top_p=.95) if warm else dict(do_sample=False, temperature=None, top_p=None, top_k=None)
            self.vec = torch.stack([rows[i][1].cuda().float() if rows[i][1] is not None else torch.zeros(3, self.d, device='cuda') for i in ix]) if any(rows[i][1] is not None for i in ix) else None; desks = [rows[i][2] if len(rows[i]) > 2 else None for i in ix]
            if any(desks): kw['logits_processor'] = [Desk(self, desks, enc.input_ids.shape[1])]
            try: g = self.model.generate(**enc, max_new_tokens=new, pad_token_id=self.pad, eos_token_id=self.ends, repetition_penalty=again or self.again, **kw)
            finally: self.vec = None
            for i, t in zip(ix, self.tok.batch_decode(g[:, enc.input_ids.shape[1]:], skip_special_tokens=True)): out[i] = t.strip()
        print('   ', self.name, 'wrote', len(rows), f'in {time.time() - t0:.0f}s', flush=True); return out
class Desk:   # what the page does to the scores: the fence shuts out every other word, and the nudge leans to words of the notes until each is said
    def __init__(self, ai, rows, start):
        self.start = start; self.add = torch.zeros(len(rows), ai.V, device='cuda'); self.shut = torch.zeros(len(rows), ai.V, dtype=torch.bool, device='cuda')
        self.ai = ai; self.opens = [([ai.ids(t) for t in o['opens'][0]], o['opens'][1]) if (o or {}).get('opens') else None for o in rows]
        for r, o in enumerate(rows):
            for text, by in (o or {}).get('lean') or []:
                if by and text: self.add[r, torch.tensor(sorted(set(ai.forms(text))), device='cuda')] += by
            if (o or {}).get('fence'): self.shut[r] = True; self.shut[r, torch.tensor(sorted({i for w in o['fence'] for i in ai.forms(w)} | set(ai.ends)), device='cuda')] = False
    def __call__(self, seq, scores):
        add = self.add.clone(); done = seq[:, self.start:]
        if done.shape[1]: add.scatter_(1, done, 0.)
        if any(self.opens):   # the words a job always opens a line with: src/opens.mjs, wants(), the same steps
            for r, o in enumerate(self.opens):
                if not o: continue
                line, here = 0, []
                for i in done[r].tolist():
                    if self.ai.breaks(i): line, here = line + bool(here), []
                    else: here.append(i)
                w = o[0][line] if line < len(o[0]) else []
                if len(here) < len(w) and here == w[:len(here)]: add[r, w[len(here)]] += o[1]
        return (scores + add[:, :scores.shape[1]]).masked_fill(self.shut[:, :scores.shape[1]], float('-inf'))
