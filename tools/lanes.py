# lanes.py: give the graph lanes. Until now everything that was in acted on one answer. Here each answer in the batch has its own set:
#     steer, sense [layers x lanes x slots x d]     level, hold [layers x lanes x 1 x slots]
# so eight cartridges can write eight answers in one pass and no cartridge is ever in another's lane. The sum is the same one, and the
# weights are still read from the published file, in place. `state` comes out [layers x lanes, d], a layer's lanes side by side.
#   python tools/lanes.py vendor/model/steer-1.5B.onnx vendor/model/lanes-1.5B.onnx     (after tools/sense.py)
import sys, re, hashlib, onnx
from onnx import helper, TensorProto
SRC, DST = sys.argv[1:3]; m = onnx.load(SRC, load_external_data=False); g = m.graph; dims = lambda n: next(i for i in g.input if i.name == n).type.tensor_type.shape.dim
L, D = dims('steer')[0].dim_value, dims('steer')[2].dim_value; assert [i.name for i in g.input if i.name in ('steer', 'sense', 'level', 'hold')] and len(dims('steer')) == 3
for n, shape in (('steer', [L, 'lanes', 'slots', D]), ('sense', [L, 'lanes', 'slots', D]), ('level', [L, 'lanes', 1, 'slots']), ('hold', [L, 'lanes', 1, 'slots'])):
    k = next(k for k, i in enumerate(g.input) if i.name == n); g.input[k].CopyFrom(helper.make_tensor_value_info(n, TensorProto.FLOAT, shape))
turned = 0
for x in g.node:
    if re.fullmatch(r'steer/turned_\d+', x.name): del x.attribute[:]; x.attribute.append(helper.make_attribute('perm', [0, 2, 1])); turned += 1
assert turned == L, turned
k = next(k for k, o in enumerate(g.output) if o.name == 'state'); g.output[k].CopyFrom(helper.make_tensor_value_info('state', TensorProto.FLOAT, ['layers_x_lanes', D])); del g.value_info[:]
b = m.SerializeToString(); open(DST, 'wb').write(b); print(L, 'layers', len(b), hashlib.sha256(b).hexdigest())
