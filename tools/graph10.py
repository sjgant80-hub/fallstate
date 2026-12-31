# graph10.py: round 10. The small graph file for the second AI, Llama 3.2 1B. Its published graph is wired another way: the sum that ends a layer happens
# inside the next layer's norm, so the push goes in with the second half of that sum. The inputs are the ones our other graphs take:
#     steer, sense [layers x slots x d]   level, hold [layers x slots]      add = steer * max(0, level - hold * (state . sense))
# and `state` [layers x d] comes out. The weights stay in the published data file and are read from there.
#   python tools/graph10.py <model_q4f16.onnx> vendor/model/steer-llama-1B.onnx
import sys, re, json, hashlib, onnx
from onnx import helper, TensorProto
SRC, DST = sys.argv[1:3]; m = onnx.load(SRC, load_external_data=False); g = m.graph; FP = TensorProto.FLOAT16; W32 = TensorProto.FLOAT
D = next(t.dims[1] for t in g.initializer if t.name == 'model.embed_tokens.weight'); ends = {}
for n in g.node:
    if n.op_type == 'SkipSimplifiedLayerNormalization' and (x := re.search(r'layers\.(\d+)[./](input_layernorm|final_norm_layernorm)', n.name + ' ' + n.input[2])): ends[int(x.group(1)) - 1] = n.name
L = len(ends); assert sorted(ends) == list(range(L)) and L > 0, ends
for name, shape in (('steer', [L, 'slots', D]), ('sense', [L, 'slots', D]), ('level', [L, 'slots']), ('hold', [L, 'slots'])): g.input.append(helper.make_tensor_value_info(name, W32, shape))
g.initializer.append(helper.make_tensor('steer_words', TensorProto.INT64, [1], [1])); at = {v: k for k, v in ends.items()}; nodes = list(g.node); del g.node[:]; rows = []
for n in nodes:
    if n.name in at:
        k = at[n.name]; a, b = n.input[0], n.input[1]; T = lambda o: f'steer_{o}_{k}'; N = lambda op, i, o, **kw: helper.make_node(op, i, [T(o)], name=f'steer/{o}_{k}', **kw); g.initializer.append(helper.make_tensor(f'steer_{k}', TensorProto.INT64, [], [k]))
        g.node.extend([N('Cast', [a], 'first', to=W32), N('Cast', [b], 'second', to=W32), N('Add', [T('first'), T('second')], 'wide'),
            N('Gather', ['steer', f'steer_{k}'], 'way', axis=0), N('Gather', ['sense', f'steer_{k}'], 'sense', axis=0), N('Gather', ['level', f'steer_{k}'], 'level', axis=0), N('Gather', ['hold', f'steer_{k}'], 'hold', axis=0),
            N('Transpose', [T('sense')], 'turned', perm=[1, 0]), N('MatMul', [T('wide'), T('turned')], 'along'), N('Mul', [T('along'), T('hold')], 'there'), N('Sub', [T('level'), T('there')], 'short'), N('Relu', [T('short')], 'gap'), N('MatMul', [T('gap'), T('way')], 'add'),
            N('Cast', [T('add')], 'narrow', to=FP), N('Add', [b, T('narrow')], 'in'), N('Add', [T('wide'), T('add')], 'after'), N('ReduceMean', [T('after'), 'steer_words'], 'state', keepdims=0)]); n.input[1] = T('in'); rows.append((k, T('state')))
    g.node.append(n)
g.node.append(helper.make_node('Concat', [r for _, r in sorted(rows)], ['state'], name='state/Concat', axis=0)); g.output.append(helper.make_tensor_value_info('state', W32, [L, D]))
o = next(x for x in g.output if x.name == 'logits'); half = o.type.tensor_type.elem_type == FP
if half:   # the scores leave as 32-bit numbers, as they do from the other graphs
    for n in g.node:
        for i, x in enumerate(n.output):
            if x == 'logits': n.output[i] = 'logits_half'
    g.node.append(helper.make_node('Cast', ['logits_half'], ['logits'], name='logits/wide', to=W32)); o.type.tensor_type.elem_type = W32
del g.value_info[:]; b = m.SerializeToString(); open(DST, 'wb').write(b); past = next(i for i in g.input if i.name.startswith('past')).type.tensor_type.elem_type
print(json.dumps({'graph_bytes': len(b), 'graph_sha256': hashlib.sha256(b).hexdigest(), 'layers': L, 'd': D, 'logits_were_half': half, 'memory_is_half': past == FP, 'reads': sorted({e.value for t in g.initializer for e in t.external_data if e.key == 'location'})}))
