# steer4.py: tools/steer.py, unchanged, on the copy of the small model that the page runs. Every weight of the 4-bit
# file is unpacked and put in place of the 16-bit one before anything is captured, so the skills are made from the brain
# they are loaded into.
#   python steer4.py check                 the unpacked copy says what the page's own file says
#   python steer4.py dev|test Qwen/Qwen2.5-0.5B-Instruct copy
import re, sys, urllib.request, os
import numpy as np, onnx, torch
URL = 'https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct/resolve/22942cb7d7ba4cc81bb4673549ca4d4614469b5e/onnx/model_q4f16.onnx'
if not os.path.exists('q4f16.onnx'): urllib.request.urlretrieve(URL, 'q4f16.tmp'); os.rename('q4f16.tmp', 'q4f16.onnx')

def unpack():
    g = onnx.load('q4f16.onnx').graph
    T = {t.name: t for t in g.initializer}; out = {}
    for n in g.node:
        if n.op_type != 'MatMulNBits': continue
        a = {x.name: x.i for x in n.attribute}; K, N, B = a['K'], a['N'], a['block_size']
        assert a['bits'] == 4
        q = onnx.numpy_helper.to_array(T[n.input[1]]).reshape(N, -1, B // 2)
        q = np.stack([q & 15, q >> 4], -1).reshape(N, -1, B).astype(np.float32)              # low half first
        s = onnx.numpy_helper.to_array(T[n.input[2]]).astype(np.float32).reshape(N, -1, 1)
        if len(n.input) > 3 and n.input[3]:
            z = onnx.numpy_helper.to_array(T[n.input[3]]).reshape(N, -1); z = np.stack([z & 15, z >> 4], -1).reshape(N, -1)[:, :q.shape[1], None].astype(np.float32)
        else: z = 8.0
        out[re.sub(r'/MatMul_Q4$', '', n.name).strip('/').replace('/', '.')] = ((q - z) * s).reshape(N, -1)[:, :K]
    return out

def swap(model):
    W, mods = unpack(), dict(model.named_modules()); far = []
    for name, w in W.items():
        m = mods[name]; new = torch.from_numpy(w.copy()).to(m.weight.device, m.weight.dtype)
        assert new.shape == m.weight.shape, (name, new.shape, m.weight.shape)
        far.append(float((new - m.weight).float().norm() / m.weight.float().norm())); m.weight = torch.nn.Parameter(new, requires_grad=False)
    linear = {k for k, m in mods.items() if isinstance(m, torch.nn.Linear)}
    print(f'{len(W)} layers of weights swapped for the 4-bit copy, {len(linear - set(W))} left at 16 bits; on average {np.mean(far):.1%} away, at most {max(far):.1%}', flush=True)

if sys.argv[1] == 'check':
    import onnxruntime as ort
    from transformers import AutoModelForCausalLM, AutoTokenizer
    name = 'Qwen/Qwen2.5-0.5B-Instruct'; tok = AutoTokenizer.from_pretrained(name); model = AutoModelForCausalLM.from_pretrained(name, torch_dtype=torch.float16).cuda().eval()
    s = ort.InferenceSession('q4f16.onnx', providers=['CPUExecutionProvider'])
    def page(ids):
        f = {'input_ids': ids, 'attention_mask': np.ones_like(ids), 'position_ids': np.arange(ids.shape[1])[None]}
        for i in range(24):
            for k in ('key', 'value'): f[f'past_key_values.{i}.{k}'] = np.zeros((1, 2, 0, 64), np.float32)
        return s.run(['logits'], f)[0][0].astype(np.float32)
    text = [tok.apply_chat_template([{'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True) + 'The simple answer is that' for q in ('Why is the sky blue?', 'How do I cook rice?', 'What is a volcano?', 'Can you tell me why cats purr?')]
    def gap():
        same = n = 0; d = []
        for t in text:
            ids = tok(t, return_tensors='np', add_special_tokens=False).input_ids.astype(np.int64); a = page(ids); b = model(torch.from_numpy(ids).cuda()).logits[0].float().detach().cpu().numpy()
            same += int((a.argmax(-1) == b.argmax(-1)).sum()); n += len(a); d.append(float(np.abs(a - b).mean()))
        return f'same next word at {same} of {n} places, scores {np.mean(d):.3f} apart'
    print('16-bit against the page:', gap()); swap(model); print('unpacked copy against the page:', gap())
else:
    src = open('steer.py', encoding='utf8').read(); mark = 'for p in model.parameters(): p.requires_grad_(False)\n'
    assert src.count(mark) == 1
    exec(compile(src.replace(mark, 'swap(model)\n' + mark), 'steer.py', 'exec'))
