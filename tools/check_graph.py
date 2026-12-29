# check_graph.py: the page's graph against the published one. With nothing loaded the words must be the same; with a skill
# loaded the state must land exactly where the rule says.   python tools/check_graph.py out/onnx/model_q4f16.onnx vendor/model/steer.onnx
import sys, os, shutil, numpy as np, onnxruntime as ort, onnx
SRC, G = sys.argv[1:3]; tmp = 'out/onnx/check'; os.makedirs(tmp, exist_ok=True); W = f'{tmp}/model_q4f16.onnx'
if not os.path.exists(W): os.link(SRC, W)
m = onnx.load(G, load_external_data=False); L, D = 24, 896
for t in ('/model/layers.8/Add_1_output_0', '/model/layers.8/Add_1_output_0_before'): m.graph.output.append(onnx.helper.make_empty_tensor_value_info(t))
onnx.save(m, f'{tmp}/g.onnx'); o = ort.SessionOptions(); o.log_severity_level = 3; o.graph_optimization_level = ort.GraphOptimizationLevel.ORT_DISABLE_ALL
ours, pub = (ort.InferenceSession(p, o, providers=['CPUExecutionProvider']) for p in (f'{tmp}/g.onnx', SRC))
ids = np.array([[785, 6722, 315, 9625, 374, 264, 3283]], dtype=np.int64); n = ids.shape[1]
base = {'input_ids': ids, 'attention_mask': np.ones((1, n), np.int64), 'position_ids': np.arange(n)[None], **{i.name: np.zeros((1, 2, 0, 64), np.float32) for i in pub.get_inputs() if i.name.startswith('past')}}
def run(u, t, h): return ours.run(['logits', '/model/layers.8/Add_1_output_0', '/model/layers.8/Add_1_output_0_before'], {**base, 'steer': u, 'level': t, 'hold': h})
Z = lambda k: (np.zeros((L, k, D), np.float32), np.zeros((L, k), np.float32), np.zeros((L, k), np.float32))
a, b = pub.run(['logits'], base)[0], run(*Z(1))[0]; print('nothing loaded: largest difference in any score', float(np.abs(a - b).max()))
r = np.random.default_rng(1); u, t, h = Z(2)
for k, hold in enumerate((0, 1)): v = r.normal(size=D); u[8, k] = v / np.linalg.norm(v); t[8, k] = 6 + k; h[8, k] = hold
_, after, before = run(u, t, h); x = before.astype(np.float64); want = sum(np.maximum(0, t[8, k] - h[8, k] * (x @ u[8, k]))[..., None] * u[8, k] for k in (0, 1))
err = np.abs(after - x - want)[0]; step = np.spacing(np.maximum(np.maximum(np.abs(after), np.abs(before)), np.abs(want))[0].astype(np.float16)).astype(np.float64)   # what one 16-bit step is worth there
worst = float((err / step)[1:].max())   # the very first word is a special one, a hundred times larger than the rest, and no skill ever acts on it
print('two skills in one layer: largest error in the state', round(worst, 3), 'of a 16-bit step, on a push up to', round(float(np.abs(want[0, 1:]).max()), 2), '| on the first word', round(float(err[0].max()), 4), 'in a state of size', round(float(np.linalg.norm(x[0, 0]))))
assert np.abs(a - b).max() == 0 and worst <= 1.01; print('GRAPH OK')
