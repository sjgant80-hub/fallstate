# check_sense.py: the page's larger graph against the published one, and against src/rack.mjs. With nothing in, every score is the
# same number. With a wall of four and two cartridges in one layer, the graph's own sum is the kernel's.   python tools/check_sense.py <published weights> vendor/model/steer-1.5B.onnx
import sys, os, json, subprocess, numpy as np, onnxruntime as ort, onnx
SRC, G = sys.argv[1:3]; tmp = os.path.dirname(SRC) + '/check'; os.makedirs(tmp, exist_ok=True); W = f'{tmp}/model_q4f16.onnx'
if not os.path.exists(W): os.link(SRC, W)
L, D, K = 28, 1536, 8; m = onnx.load(G, load_external_data=False); B = f'steer_wide_{K}'   # the state as the sum reads it
m.graph.output.append(onnx.helper.make_tensor_value_info(B, onnx.TensorProto.FLOAT, None)); m.graph.output.append(onnx.helper.make_tensor_value_info(f'steer_add_{K}', onnx.TensorProto.FLOAT, None)); onnx.save(m, f'{tmp}/g.onnx')
o = ort.SessionOptions(); o.log_severity_level = 3; o.graph_optimization_level = ort.GraphOptimizationLevel.ORT_DISABLE_ALL
ids = np.array([[785, 6722, 315, 9625, 374, 264, 3283]], dtype=np.int64); n = ids.shape[1]
def run(path, outs, more):
    s = ort.InferenceSession(path, o, providers=['CPUExecutionProvider']); base = {'input_ids': ids, 'attention_mask': np.ones((1, n), np.int64), 'position_ids': np.arange(n)[None], **{i.name: np.zeros((1, 2, 0, 128), np.float32) for i in s.get_inputs() if i.name.startswith('past')}}
    return [s.run(outs, {**base, **x}) for x in more]
pub = run(SRC, ['logits'], [{}])[0][0]
js = """import R from './src/rack.mjs'; import W from './src/wall.mjs'; import fs from 'node:fs'; let s=7; const r=()=>{ s=(s*16807)%2147483647; return s/2147483647-0.5; }, v=()=>Array.from({length:1536},r), unit=(a)=>{ const n=Math.hypot(...a); return a.map(x=>x/n); };
const k=R.rack({walls:[{layer:8,slots:W.wall([0,1,2,3].map((i)=>({sensor:unit(v()),ceiling:i/2-1}))).slots}],carts:[{name:'a',layer:8,rule:'hold',vector:unit(v()).map(x=>x*7),strength:1},{name:'b',layer:8,rule:'push',vector:unit(v()).map(x=>x*6),strength:0.5}]},1536,28);
if(process.argv[2]==='make') fs.writeFileSync(process.argv[3], JSON.stringify(Object.fromEntries(Object.entries(k).map(([a,x])=>[a,ArrayBuffer.isView(x)?Array.from(x):x])))); else { const st=JSON.parse(fs.readFileSync(process.argv[3])); fs.writeFileSync(process.argv[3]+'.out', JSON.stringify(st.map(x=>{ const y=R.add(x,k,8,1536); return Array.from(y,(a,i)=>a-x[i]); }))); }"""
open('out/check_sense.mjs', 'w').write(js.replace("'./src/", "'../src/")); node = lambda *a: subprocess.run(['node', 'out/check_sense.mjs', *a], check=True)
node('make', f'{tmp}/rack.json'); r = json.load(open(f'{tmp}/rack.json')); S = r['slots']; f = lambda k, *s: np.array(r[k], np.float32).reshape(L, S, *s)
Z = {'steer': np.zeros((L, 1, D), np.float32), 'sense': np.zeros((L, 1, D), np.float32), 'level': np.zeros((L, 1), np.float32), 'hold': np.zeros((L, 1), np.float32)}
none, full = run(f'{tmp}/g.onnx', ['logits', B, f'steer_add_{K}'], [Z, {'steer': f('steer', D), 'sense': f('sense', D), 'level': f('level'), 'hold': f('hold')}])
gap = float(np.abs(pub - none[0]).max()); print('nothing in: largest difference in any of', pub.size, 'scores', gap)
json.dump(full[1][0].astype(float).tolist(), open(f'{tmp}/st.json', 'w')); node('add', f'{tmp}/st.json'); want = np.array(json.load(open(f'{tmp}/st.json.out'))); got = full[2][0].astype(np.float64); first = float(np.linalg.norm(got[0] - want[0]) / np.linalg.norm(want[0])); got, want = got[1:], want[1:]   # the very first word is a special one, a hundred times larger than the rest, and nothing ever acts on it
push = float((np.linalg.norm(got - want, axis=1) / np.linalg.norm(want, axis=1)).max()); state = full[1][0].astype(np.float64)[1:]; drift = float((np.linalg.norm(got - want, axis=1) / np.linalg.norm(state, axis=1)).max()); print('a wall of four and two cartridges in one layer: the sum is', round(float(np.linalg.norm(want, axis=1).max()), 2), 'long in a state of', round(float(np.linalg.norm(state, axis=1).mean())), '. The graph lands', f'{drift:.1e}', 'of the state from the kernel, which is', f'{push:.1e}', 'of the push; on the first word, where nothing acts,', f'{first:.1e}')
assert gap == 0 and drift < 1e-5; print('GRAPH OK'); json.dump({'scores': int(pub.size), 'largest': gap, 'drift': drift, 'push': push, 'first': first}, open('data/graph-8.json', 'w'))
