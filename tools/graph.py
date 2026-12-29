# graph.py: make the small graph file the page runs. It is the public model's own graph with one input added, `steer`
# [layers x d], and one Add after each layer. Every weight is READ FROM the public file, at the byte offset where it
# already sits, so that file is used as published and never rewritten.
#   python tools/graph.py out/onnx/model_q4f16.onnx vendor/model/steer.onnx
import sys, hashlib, json, re
import numpy as np, onnx
from onnx import helper, TensorProto
SRC, DST = sys.argv[1:3]
raw = open(SRC, 'rb').read()
m = onnx.load_model_from_string(raw)
g = m.graph
D = 896
layers = sorted(int(x.group(1)) for n in g.node if (x := re.fullmatch(r'/model/layers\.(\d+)/Add_1', n.name)))
assert layers == list(range(24)), layers

moved = kept = 0
at = 0
for t in g.initializer:
    if len(t.raw_data) < 1024: kept += len(t.raw_data); continue
    i = raw.find(t.raw_data, at)
    if i < 0: i = raw.find(t.raw_data)
    assert i >= 0 and raw[i:i + len(t.raw_data)] == t.raw_data, t.name
    n = len(t.raw_data); at = i + n; moved += n
    t.ClearField('raw_data'); t.data_location = TensorProto.EXTERNAL; del t.external_data[:]
    for k, v in (('location', 'model_q4f16.onnx'), ('offset', str(i)), ('length', str(n))):
        e = t.external_data.add(); e.key, e.value = k, v

fp = TensorProto.FLOAT16 if 'f16' in SRC else TensorProto.FLOAT   # what the layers work in (the inputs stay 32-bit)
g.input.append(helper.make_tensor_value_info('steer', TensorProto.FLOAT, [len(layers), D]))
nodes = list(g.node); del g.node[:]
g.node.append(helper.make_node('Cast', ['steer'], ['steer_cast'], name='steer/Cast', to=fp))
for n in nodes:
    x = re.fullmatch(r'/model/layers\.(\d+)/Add_1', n.name)
    if not x: g.node.append(n); continue
    k, out = int(x.group(1)), n.output[0]
    n.output[0] = out + '_before'
    g.initializer.append(helper.make_tensor(f'steer_{k}', TensorProto.INT64, [], [k]))
    g.node.extend([n, helper.make_node('Gather', ['steer_cast', f'steer_{k}'], [f'steer_row_{k}'], name=f'steer/Gather_{k}', axis=0),
                   helper.make_node('Add', [out + '_before', f'steer_row_{k}'], [out], name=f'steer/Add_{k}')])
# the size of each layer's state is worked out by squaring it. In 16 bits that overflows past 256, and this model's state
# goes past 256: a processor quietly uses 32 bits there, a graphics card does not. So that one step is done in 32 bits.
norms = 0
if fp == TensorProto.FLOAT16:
    made = {o: n for n in g.node for o in n.output}; fresh = []; nodes = list(g.node); del g.node[:]
    for n in nodes:
        x = re.fullmatch(r'(.*(?:layernorm|/norm))/(Pow|ReduceMean|Add|Sqrt|Div)', n.name)
        if x:
            base, op = x.groups()
            for k, i in enumerate(n.input):
                if made.get(i) is not None and made[i].name.startswith(base + '/') and made[i].op_type != 'Constant': continue
                if op == 'ReduceMean' and k > 0 or not i: continue
                c = f'{n.name}/wide_{k}'; g.node.append(helper.make_node('Cast', [i], [c], name=c, to=TensorProto.FLOAT)); n.input[k] = c
            if op == 'Div':
                o = n.output[0]; n.output[0] = o + '_wide'; g.node.append(n); g.node.append(helper.make_node('Cast', [o + '_wide'], [o], name=f'{n.name}/narrow', to=fp)); norms += 1; continue
        g.node.append(n)
    assert norms == 2 * len(layers) + 1, norms
# and the way skills are made: `state` [layers x d], the average state after each layer over the words just read. It is
# worked out only when it is asked for.
rows = []
for k in layers:
    g.node.extend([helper.make_node('Cast', [f'/model/layers.{k}/Add_1_output_0'], [f'state_wide_{k}'], name=f'state/Cast_{k}', to=TensorProto.FLOAT),
                   helper.make_node('ReduceMean', [f'state_wide_{k}'], [f'state_{k}'], name=f'state/Mean_{k}', axes=[1], keepdims=0)]); rows.append(f'state_{k}')
g.node.append(helper.make_node('Concat', rows, ['state'], name='state/Concat', axis=0))
g.output.append(helper.make_tensor_value_info('state', TensorProto.FLOAT, [len(layers), D]))
del g.value_info[:]
b = m.SerializeToString()
open(DST, 'wb').write(b)
print(json.dumps({'graph_bytes': len(b), 'graph_sha256': hashlib.sha256(b).hexdigest(), 'weights_bytes': len(raw), 'weights_sha256': hashlib.sha256(raw).hexdigest(), 'read_in_place': moved, 'left_in_graph': kept, 'inside': fp, 'norms_in_32_bits': norms}))
