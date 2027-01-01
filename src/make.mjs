// make.mjs: the maker. A cartridge used to be practised into being, hundreds of steps on a big graphics card for each new job. The maker was taught once, on thousands of
// practice skills, where in the shared skill space a skill lies when you have read a few examples of it. So a new job is read once and its place comes out. No training happens here.
//   maker(head, bytes)             → { ok, space, home, K, d, wide, ... } | { ok: false, why }
//        head = { v, space, home, K, d, wide, at: [the layers it looks at], size: [the home AI's own size at each of them] }, bytes = the tables, in the order `parts` gives
//   one(maker, { said, asked })    → { ok, x } one example: the AI's own state over the answer, and over the question, every layer after the last; the ones it looks at, put to scale
//   place(maker, [example, ...])   → { ok, place } | { ok: false, why }   place = c + L x + U g(D x + e), x = the examples' average, less the practice skills' own
//   parts(head)                    → [[name, kind, rows, columns], ...]   how the bytes are laid out: 'f' is a 32-bit number, 'b' is one signed byte with a scale for each row
// Pure and total: garbage in gives a reason, never a throw.
export const VERSION = 'fallstate-maker/1', LEAST = 3, MOST = 12;
const no = (why) => ({ ok: false, why }), obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x), real = (x) => typeof x === 'number' && Number.isFinite(x), count = (x, most) => Number.isInteger(x) && x > 0 && x <= most, name = (x) => typeof x === 'string' && /\S/u.test(x) && x.length <= 80;
export const parts = ({ K, d, wide }) => [['mid', 'f', 1, d], ['c', 'f', 1, K], ['e', 'f', 1, wide], ['stepL', 'f', 1, K], ['stepD', 'f', 1, wide], ['stepU', 'f', 1, K], ['L', 'b', K, d], ['D', 'b', wide, d], ['U', 'b', K, wide]];
export function maker(head, bytes) {
  if (!obj(head) || head.v !== VERSION || !name(head.space) || !name(head.home)) return no('this is not a maker');
  const { K, d, wide, at: where, size } = head; if (!count(K, 1024) || !count(d, 65536) || !count(wide, 8192)) return no('the maker does not say how large it is');
  if (!Array.isArray(size) || !size.length || size.length > 8 || d % (2 * size.length) || !size.every((x) => real(x) && x > 0)) return no('the maker does not say how large the AI’s own state is');
  if (!Array.isArray(where) || where.length !== size.length || !where.every((l) => Number.isInteger(l) && l >= 0)) return no('the maker does not say which layers it looks at');
  if (!(bytes instanceof Uint8Array) || bytes.length !== parts(head).reduce((n, [, kind, r, c]) => n + r * c * (kind === 'f' ? 4 : 1), 0)) return no('the maker’s tables are missing or the wrong size');
  const out = { ok: true, space: head.space, home: head.home, K, d, wide, at: where, size }, own = bytes.slice(); let at = 0;
  for (const [k, kind, r, c] of parts(head)) { const n = r * c * (kind === 'f' ? 4 : 1); out[k] = kind === 'f' ? new Float32Array(own.buffer, at, r * c) : new Int8Array(own.buffer, at, r * c); at += n; if (kind === 'f' && !out[k].every(Number.isFinite)) return no('the maker holds a number that cannot be used'); }
  return out;
}
const good = (M) => obj(M) && M.ok === true && M.L instanceof Int8Array && M.mid instanceof Float32Array, numbers = (x) => x instanceof Float32Array || x instanceof Float64Array || Array.isArray(x);
export function one(M, r) {
  if (!good(M)) return no('there is no maker'); const wide = M.d / 2 / M.size.length, least = (Math.max(...M.at) + 1) * wide;
  if (!obj(r) || ![r.said, r.asked].every((x) => numbers(x) && x.length >= least && x.length % wide === 0 && Array.prototype.every.call(x, real))) return no('that example was not read');
  const scaled = (v) => M.at.flatMap((l, k) => Array.from(v.slice(l * wide, (l + 1) * wide), (y) => y / M.size[k])); return { ok: true, x: Float32Array.from([...scaled(r.said), ...scaled(r.asked)]) };
}
// the smooth step between a number and nothing: x times how much of a bell curve lies below it
function erf(x) {   // every term is above nought, so nothing cancels. Past 6 it is 1 to the last place
  const a = Math.min(6, Math.abs(x)); let t = a, s = a; for (let n = 1; t > s * 1e-17; n += 1) { t *= (2 * a * a) / (2 * n + 1); s += t; } return Math.sign(x) * s * Math.exp(-a * a) * 2 / Math.sqrt(Math.PI);
}
export const bend = (x) => (x * (1 + erf(x / Math.SQRT2))) / 2;
const times = (T, step, x, rows) => Float64Array.from({ length: rows }, (_, r) => { let s = 0; const at = r * x.length; for (let i = 0; i < x.length; i += 1) s += T[at + i] * x[i]; return s * step[r]; });
export function place(M, examples) {
  if (!good(M)) return no('there is no maker'); const X = Array.isArray(examples) ? examples : [];
  if (X.length < LEAST) return no(`it needs at least ${LEAST} examples`); if (X.length > MOST) return no(`${MOST} examples are the most it reads`);
  if (!X.every((x) => x instanceof Float32Array && x.length === M.d)) return no('one of the examples was not read');
  const x = Float64Array.from(M.mid, (m, i) => X.reduce((s, e) => s + e[i], 0) / X.length - m);
  const h = times(M.D, M.stepD, x, M.wide).map((v, i) => bend(v + M.e[i])), a = times(M.L, M.stepL, x, M.K), b = times(M.U, M.stepU, h, M.K), out = Float32Array.from(a, (v, i) => v + b[i] + M.c[i]);
  return out.every(Number.isFinite) ? { ok: true, place: out } : no('the examples gave a place that cannot be used');
}
export default { VERSION, LEAST, MOST, parts, maker, one, bend, place };
