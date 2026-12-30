// pulse.mjs: when a cartridge acts, and how hard. Before a word is written, the AI's own state says what kind of work it has been
// handed. Two things are read from it and neither can buy the other off: for = how much it looks like this cartridge's work,
// against = how much it looks like something else's (ordinary talk, or the work of another cartridge that is in).
//   centre(states, base)              → the direction a kind of work leans, from states read on practice. null when there are none
//   like(state, base, key)            → how much a state looks like that work, -1 to 1
//   decide(plus, minus, bars)         → { verdict: 'PASS' | 'PENDING' | 'BLOCK', strength }     PASS 1, PENDING half, BLOCK 0
//   rule(state, base, keys, shelf, bars) → [{ name, plus, minus, verdict, strength }]     shelf = [{ name, key }], keys = { key: direction }
// The two maps that never average are Gary W. Floyd's Dual-Map; the strength that follows the state is his Guided Entropy Principle. Pure and total.
export const BARS = Object.freeze({ plus: 0.8, gap: 0.15, block: 0.5 });
const list = (x) => Array.isArray(x) || x instanceof Float32Array || x instanceof Float64Array, num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0), dict = (x) => (x !== null && typeof x === 'object' ? x : {});
export function centre(states, base) {
  if (!Array.isArray(states) || !states.length || !list(base) || !states.every((s) => list(s) && s.length === base.length)) return null;
  const v = Float64Array.from(base, (b, i) => states.reduce((t, s) => t + num(s[i]), 0) / states.length - num(b)), n = Math.sqrt(v.reduce((t, x) => t + x * x, 0));
  return n > 0 ? v.map((x) => x / n) : null;
}
export function like(state, base, key) {
  if (!list(state) || !list(base) || !list(key) || state.length !== base.length || key.length !== base.length) return 0;
  let a = 0, s = 0, k = 0; base.forEach((b, i) => { const x = num(state[i]) - num(b), y = num(key[i]); a += x * y; s += x * x; k += y * y; });
  return s > 0 && k > 0 ? a / Math.sqrt(s * k) : 0;
}
export function decide(plus, minus, bars = BARS) {
  const p = num(plus), m = num(minus), b = { ...BARS, ...dict(bars) };
  if (p < b.block || p - m <= 0) return { verdict: 'BLOCK', strength: 0 };
  return p >= b.plus && p - m >= b.gap ? { verdict: 'PASS', strength: 1 } : { verdict: 'PENDING', strength: 0.5 };
}
export function rule(state, base, keys, shelf, bars = BARS) {
  const K = dict(keys), S = (Array.isArray(shelf) ? shelf : []).map(dict), at = Object.fromEntries(Object.keys(K).map((k) => [k, like(state, base, K[k])]));
  return S.map((c) => { const has = Object.hasOwn(at, String(c.key)), plus = has ? at[c.key] : 0, minus = Object.keys(at).filter((k) => k !== c.key).reduce((m, k) => Math.max(m, at[k]), 0); return { name: c.name, plus, minus, ...decide(plus, minus, bars) }; });
}
export default { BARS, centre, like, decide, rule };
