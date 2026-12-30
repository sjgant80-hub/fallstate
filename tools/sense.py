# sense.py: give the graph a fourth input, `sense` [layers x slots x d]: how far along is read on `sense`, and the push still goes
# along `steer`. A cartridge gives the same direction for both, so nothing about it changes; a firewall's lever is not its sensor.
#     add = steer * max(0, level - hold * (state . sense))
#   python tools/sense.py vendor/model/steer-1.5B.onnx        (after tools/graph.py; running it twice changes nothing)
import sys, re, hashlib, onnx
from onnx import helper, TensorProto
P = sys.argv[1]; m = onnx.load(P, load_external_data=False); g = m.graph
if any(i.name == 'sense' for i in g.input): sys.exit('it has it already')
d = next(i for i in g.input if i.name == 'steer').type.tensor_type.shape.dim; g.input.append(helper.make_tensor_value_info('sense', TensorProto.FLOAT, [d[0].dim_value, 'slots', d[2].dim_value]))
nodes = list(g.node); del g.node[:]; n = 0
for x in nodes:
    k = re.fullmatch(r'steer/turned_(\d+)', x.name)
    if k: k = k.group(1); g.node.append(helper.make_node('Gather', ['sense', f'steer_{k}'], [f'steer_sense_{k}'], name=f'steer/sense_{k}', axis=0)); x.input[0] = f'steer_sense_{k}'; n += 1
    g.node.append(x)
assert n == d[0].dim_value, n
b = m.SerializeToString(); open(P, 'wb').write(b); print(n, 'layers', len(b), hashlib.sha256(b).hexdigest())
