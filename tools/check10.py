# check10.py: round 10. Is each AI here the one its page runs? The unpacked copy and the published graph read the same words, on the processor, and should want the same next word.
import sys, numpy as np, torch, onnxruntime as ort
from ais10 import AI
Q = ['Why is the sky blue?', 'How do I cook rice?', 'What is a volcano?', 'Name three fruits.']
for key in (sys.argv[1:] or ['home', 'little', 'other']):
    a = AI(key, torch.float16); print(key, a.n, 'layers', a.d, 'wide, docks at', a.at, '|', a.write([(a.chat(q), None) for q in Q[:2]], new=30))
    try:
        s = ort.InferenceSession(f'ai-{key}/model_q4f16.onnx', providers=['CPUExecutionProvider']); same = n = 0; c = a.model.config; heads = c.num_key_value_heads; head = c.hidden_size // c.num_attention_heads; names = {i.name: i.type for i in s.get_inputs()}
        for q in Q:
            ids = np.array([a.ids(a.chat(q) + 'The simple answer is that')], dtype=np.int64); f = {'input_ids': ids, 'attention_mask': np.ones_like(ids)}
            if 'position_ids' in names: f['position_ids'] = np.arange(ids.shape[1])[None]
            for k, t in names.items():
                if k.startswith('past'): f[k] = np.zeros((1, heads, 0, head), np.float16 if '16' in t else np.float32)
            x = s.run(['logits'], f)[0][0].astype(np.float32); y = a.model(torch.from_numpy(ids).cuda()).logits[0].float().cpu().detach().numpy(); same += int((x.argmax(-1) == y.argmax(-1)).sum()); n += len(x)
        print('   the published graph and this copy want the same next word at', same, 'of', n)
    except Exception as e: print('   could not run the published graph here:', str(e)[:200])
    del a; torch.cuda.empty_cache()
