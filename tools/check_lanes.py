# check_lanes.py: the graph with lanes against the published one, on the processor. One lane with nothing in it gives every score the published
# file gives. Three lanes with different cartridges each give what that cartridge gives alone.   → data/graph-9.json
#   python tools/check_lanes.py out/onnx15/onnx/model_q4f16.onnx vendor/model/steer-1.5B.onnx vendor/model/lanes-1.5B.onnx
import sys, os, json, shutil, numpy as np, onnxruntime as ort
SRC, ONE, G = sys.argv[1:4]; tmp = os.path.dirname(SRC) + '/check'; os.makedirs(tmp, exist_ok=True)
if not os.path.exists(f'{tmp}/model_q4f16.onnx'): os.link(SRC, f'{tmp}/model_q4f16.onnx')
L, D = 28, 1536; o = ort.SessionOptions(); o.log_severity_level = 3; o.graph_optimization_level = ort.GraphOptimizationLevel.ORT_DISABLE_ALL; r = np.random.default_rng(9)
ids = np.array([[785, 6722, 315, 9625, 374, 264, 3283]], dtype=np.int64); n = ids.shape[1]
def run(path, feeds):
    s = ort.InferenceSession(path, o, providers=['CPUExecutionProvider']); out = []
    for b, more in feeds: out.append(s.run(['logits'], {'input_ids': ids.repeat(b, 0), 'attention_mask': np.ones((b, n), np.int64), 'position_ids': np.arange(n)[None].repeat(b, 0), **{i.name: np.zeros((b, 2, 0, 128), np.float32) for i in s.get_inputs() if i.name.startswith('past')}, **more})[0])
    return out
pub = run(SRC, [(1, {})])[0]
def cart(k):   # a made-up cartridge: one direction at one layer, a push or a balance point
    v = r.standard_normal(D).astype(np.float32); v /= np.linalg.norm(v); s, l, h = np.zeros((L, 1, D), np.float32), np.zeros((L, 1), np.float32), np.zeros((L, 1), np.float32); s[10 + k] = v; l[10 + k] = 20 + 5 * k; h[10 + k] = k % 2; return s, l, h
C = [cart(k) for k in range(3)]; lane = lambda cs: {'steer': np.stack([c[0] for c in cs], 1), 'sense': np.stack([c[0] for c in cs], 1), 'level': np.stack([c[1] for c in cs], 1)[:, :, None], 'hold': np.stack([c[2] for c in cs], 1)[:, :, None]}
zero = [tuple(np.zeros_like(x) for x in C[0])]; shutil.copy(G, f'{tmp}/lanes.onnx'); shutil.copy(ONE, f'{tmp}/one.onnx')
none, three = run(f'{tmp}/lanes.onnx', [(1, lane(zero)), (3, lane(C))]); alone = run(f'{tmp}/one.onnx', [(1, {'steer': s, 'sense': s, 'level': l, 'hold': h}) for s, l, h in C])
gap = float(np.abs(pub - none).max()); apart = [float(np.abs(three[k] - alone[k][0]).max()) for k in range(3)]; moved = [float(np.abs(alone[k][0] - pub[0]).max()) for k in range(3)]
print('one lane, nothing in: largest difference in', pub.size, 'scores', gap); print('three lanes, each against its cartridge alone:', apart, '· what the cartridge itself moved:', moved)
json.dump({'scores': int(pub.size), 'largest': gap, 'apart': apart, 'moved': moved}, open('data/graph-9.json', 'w')); assert gap == 0 and max(apart) < 0.02 * min(moved); print('GRAPH OK')
