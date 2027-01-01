# maker_out.py: the maker as the page reads it (src/make.mjs): one signed byte a number, a scale for each row, and the map's own stretch folded in.
#   python tools/maker_out.py <maker.pt> <space.pt> <out prefix>
import sys, json, hashlib, torch
D = torch.load(sys.argv[1], map_location='cpu', weights_only=False); S = torch.load(sys.argv[2], map_location='cpu', weights_only=False); W = {k: v.double() for k, v in D['M'].items()}; m, A = [x.double() for x in S['frame']]
L, U = A @ W['line.weight'], A @ W['up.weight']; T = W['down.weight'] * D['scale']; K, d = L.shape; wide = T.shape[0]
def byte(t): s = (t.abs().amax(1) / 127).clamp_min(1e-12); return (t / s[:, None]).round().clamp(-127, 127).to(torch.int8), s
(l, sl), (t, st), (u, su) = byte(L), byte(T), byte(U); c = m + A @ (W['line.bias'] + W['up.bias'])
raw = b''.join(x.float().numpy().tobytes() for x in (W['mid'], c, W['down.bias'], sl, st, su)) + b''.join(x.contiguous().numpy().tobytes() for x in (l, t, u))
open(sys.argv[3] + '.bin', 'wb').write(raw); json.dump({'v': 'fallstate-maker/1', 'space': 'fallstate-space/1', 'home': 'Qwen2.5-1.5B-Instruct', 'K': K, 'd': d, 'wide': wide, 'at': json.load(open('skills/dock-home.json'))['at'], 'size': [round(float(x), 4) for x in S['size']['home']], 'sha256': hashlib.sha256(raw).hexdigest()}, open(sys.argv[3] + '.json', 'w'))
x = torch.randn(64, d).double() / D['scale'] * .3; f = lambda l, t, u: c + x @ l.T + torch.nn.functional.gelu(x @ t.T + W['down.bias']) @ u.T; a, b = f(L, T, U), f(l * sl[:, None], t * st[:, None], u * su[:, None]); print('bytes', len(raw), 'off by', round(float((a - b).norm() / (a - c).norm()), 4))
