# second6.py: can a second reader see what the rules cannot? Scores every hand-marked rewrite three ways, on the card.  second6.py <model> <tag>
import json, sys, torch
from transformers import AutoTokenizer, AutoModelForCausalLM
NAME, TAG = sys.argv[1:3]; tok = AutoTokenizer.from_pretrained(NAME); tok.padding_side = 'left'; tok.pad_token = tok.pad_token or tok.eos_token
model = AutoModelForCausalLM.from_pretrained(NAME, torch_dtype=torch.float16).cuda().eval(); R = json.load(open('labels6.json', encoding='utf8'))
chat = lambda q: tok.apply_chat_template([{'role': 'system', 'content': 'You are a helpful assistant.'}, {'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)
back = lambda r: __import__('re').sub(r'\b[Yy]ou\b', 'the ' + r['you'], __import__('re').sub(r'\b[Yy]our\b', 'the ' + r['you'] + "'s", r['text'])) if r['mode'] == 'letter' else r['text']
@torch.no_grad()
def yes(qs, bs=16):
    Y, N = tok('Yes', add_special_tokens=False).input_ids[0], tok('No', add_special_tokens=False).input_ids[0]; out = []
    for a in range(0, len(qs), bs):
        e = tok([chat(q) for q in qs[a:a + bs]], return_tensors='pt', padding=True, add_special_tokens=False).to('cuda'); z = model(**e).logits[:, -1].float(); out += (z[:, Y] - z[:, N]).tolist()
    return out
@torch.no_grad()
def surprise(pairs):   # how surprised it is by the second text after the first: the mean, and the worst word
    out = []
    for q, t in pairs:
        a = tok(chat(q), add_special_tokens=False).input_ids; b = tok(t, add_special_tokens=False).input_ids; lp = model(torch.tensor([a + b]).cuda()).logits[0, len(a) - 1:-1].float().log_softmax(-1); v = -lp[range(len(b)), b]; out.append((v.mean().item(), v.topk(min(3, len(b))).values.mean().item()))
    return out
def auc(s): p = [x for x, r in zip(s, R) if r['right']]; n = [x for x, r in zip(s, R) if not r['right']]; return round(sum((a > b) + .5 * (a == b) for a in p for b in n) / (len(p) * len(n)), 3)
S = {'same': yes([f"Clause: {r['clause']}\nRewrite: {back(r)}\n\nDoes the rewrite keep exactly the same legal meaning: the same people doing the same things, on the same conditions? Answer Yes or No." for r in R]),
     'change': [-x for x in yes([f"Clause: {r['clause']}\nRewrite: {back(r)}\n\nDoes the rewrite change who must do something, drop a condition, or add something the clause does not say? Answer Yes or No." for r in R])]}
w = surprise([(f"Write this out in full as a contract clause: {back(r)}", r['clause']) for r in R]); S['back mean'] = [-a for a, _ in w]; S['back worst'] = [-b for _, b in w]
w = surprise([(f"Put this contract clause in simple words: {r['clause']}", back(r)) for r in R]); S['on mean'] = [-a for a, _ in w]; S['on worst'] = [-b for _, b in w]
for k, v in S.items(): print(TAG, k, 'auc', auc(v), {m: None for m in []})
json.dump(S, open(f'out/second-{TAG}.json', 'w')); print('SECOND DONE')
