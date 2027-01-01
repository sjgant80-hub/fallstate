import { test } from 'node:test'; import assert from 'node:assert/strict'; import { VERSION, parts, maker, one, bend, place } from '../src/make.mjs';
const head = { v: VERSION, space: 's/1', home: 'an AI', K: 2, d: 8, wide: 3, at: [0, 1], size: [2, 4] };
const T = { mid: [1, 0, 0, 0, 0, 0, 0, 0], c: [0.5, -1], e: [0, 1, -2], stepL: [0.5, 2], stepD: [1, 0.5, 0.25], stepU: [1, 0.1], L: [1, 2, 0, 0, 0, 0, 0, 3, 0, 0, 1, 0, -1, 0, 0, 0], D: [1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0], U: [1, 2, 3, -10, 0, 5] };
const bytes = (t = T, h = head) => { const out = []; for (const [k, kind] of parts(h)) out.push(...(kind === 'f' ? new Uint8Array(Float32Array.from(t[k]).buffer) : new Uint8Array(Int8Array.from(t[k]).buffer))); return Uint8Array.from(out); };
const M = maker(head, bytes()), f = (...x) => Float32Array.from(x), near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
test('the smooth step is right to six places, both sides and far out', () => {
  for (const [x, y] of [[0, 0], [1, 0.8413447], [-1, -0.1586553], [0.5, 0.3457312], [2, 1.9544997], [-2, -0.0455003], [3.5, 3.4991858], [3.6, 3.5994272], [-3.6, -0.0005728], [5, 4.9999986], [-4, -0.0001267], [9, 9], [-9, 0]]) near(bend(x), y, 2e-7);
});
test('an example is put to scale, each layer by its own size, the answer first and the question after', () => {
  const r = one(M, { said: f(2, 4, 4, 8), asked: f(-2, 0, 0, 12) }); assert.equal(r.ok, true); assert.deepEqual([...r.x], [1, 2, 1, 2, -1, 0, 0, 3]); assert.deepEqual([...one(M, { said: [2, 4, 4, 8], asked: [-2, 0, 0, 12] }).x], [1, 2, 1, 2, -1, 0, 0, 3]);
});
test('a place is the sum worked by hand', () => {
  const x = f(3, 1, 2, 0, 1, 0, 0.5, 1), r = place(M, [x, x, x]); assert.equal(r.ok, true); const h = [2, 2, -1.5].map(bend);   // x less the middle = 2 1 2 0 1 0 .5 1
  near(r.place[0], 0.5 * (2 + 2 + 3) + (h[0] + 2 * h[1] + 3 * h[2]) + 0.5); near(r.place[1], 2 * (2 - 1) + 0.1 * (-10 * h[0] + 5 * h[2]) - 1);
});
test('several examples count as their average, in any order', () => {
  const a = f(0, 1, 0, 0, 2, 0, 0, 0), b = f(3, 0, 0, 1, 0, 0, 1, 0), c = f(0, 2, 3, 2, 1, 3, 2, 3), mean = f(1, 1, 1, 1, 1, 1, 1, 1), p = place(M, [a, b, c]).place, q = place(M, [mean, mean, mean]).place, s = place(M, [c, a, b]).place;
  for (const i of [0, 1]) { near(p[i], q[i]); near(p[i], s[i]); }
});
test('three to twelve examples, and every one of them read', () => {
  const x = f(1, 1, 1, 1, 1, 1, 1, 1), many = (n) => Array(n).fill(x); assert.match(place(M, many(2)).why, /at least 3/); assert.equal(place(M, many(3)).ok, true); assert.equal(place(M, many(12)).ok, true); assert.match(place(M, many(13)).why, /12 examples/);
  for (const bad of [null, [...x], f(1, 2), undefined]) assert.match(place(M, [x, x, bad]).why, /not read/); for (const bad of [null, 'x', 4, {}]) assert.match(place(M, bad).why, /at least/);
  const big = f(3e38, 3e38, 3e38, 3e38, 3e38, 3e38, 3e38, 3e38); assert.match(place(M, [big, big, big]).why, /cannot be used/);
});
test('an example that was not read whole is refused', () => { for (const r of [null, 3, {}, { said: f(1, 2, 3, 4) }, { said: f(1, 2, 3), asked: f(1, 2, 3, 4) }, { said: f(1, 2, 3, NaN), asked: f(1, 2, 3, 4) }, { said: f(1, 2, 3, 4), asked: 'abcd' }]) assert.match(one(M, r).why, /not read/); for (const m of [null, {}, { ok: true }, { ok: false, L: new Int8Array(1), mid: f(1) }, { ok: true, L: new Int8Array(1) }, { ok: true, mid: f(1) }]) { assert.match(one(m, {}).why, /no maker/); assert.match(place(m, []).why, /no maker/); } });
test('a maker that does not check out is refused, with the reason', () => {
  assert.equal(M.ok, true); assert.equal(M.space, 's/1'); assert.equal(M.home, 'an AI'); const b = bytes();
  for (const h of [null, [], 'x', { ...head, v: 'x' }, { ...head, space: '' }, { ...head, home: ' ' }, { ...head, home: 'x'.repeat(81) }, { ...head, space: 3 }]) assert.match(maker(h, b).why, /not a maker/); assert.equal(maker({ ...head, home: 'x'.repeat(80) }, b).ok, true);
  for (const h of [{ ...head, K: 0 }, { ...head, K: 1025 }, { ...head, d: 1.5 }, { ...head, d: 65537 }, { ...head, wide: '3' }, { ...head, wide: 8193 }]) assert.match(maker(h, b).why, /how large it is/);
  for (const size of [null, [], [1, 0], [1, NaN], [1, '2'], [1, 2, 3], Array(9).fill(1), [-1, 2]]) assert.match(maker({ ...head, size }, b).why, /own state/);
  for (const x of [null, [...b], b.slice(1), new Uint8Array(b.length + 1), new Int8Array(b.length)]) assert.match(maker(head, x).why, /wrong size/); assert.match(maker(head, bytes({ ...T, c: [NaN, 0] })).why, /number that cannot/);
});
test('it keeps its own copy: changing the bytes afterwards changes nothing', () => { const b = bytes(), m = maker(head, b), x = f(3, 1, 2, 0, 1, 0, 0.5, 1), was = [...place(m, [x, x, x]).place]; b.fill(0); assert.deepEqual([...place(m, [x, x, x]).place], was); });
test('the largest sizes it says it takes are taken, and no more', () => { const h = { ...head, K: 1024, d: 16, wide: 8192, at: [0, 1, 2, 3, 4, 5, 6, 7], size: [1, 1, 1, 1, 1, 1, 1, 1] }, n = parts(h).reduce((s, [, k, r, c]) => s + r * c * (k === 'f' ? 4 : 1), 0); assert.equal(maker(h, new Uint8Array(n)).ok, true); });
test('it looks only at its own layers, in its own order, of however many the AI has', () => {
  const m = maker({ ...head, at: [3, 1] }, bytes()), v = f(9, 9, 4, 8, 9, 9, 2, 6), q = f(0, 0, 4, 4, 0, 0, 2, 2); assert.deepEqual([...one(m, { said: v, asked: q }).x], [1, 3, 1, 2, 1, 1, 1, 1]); assert.equal(one(m, { said: f(...v, 7, 7), asked: q }).ok, true); assert.equal(one(m, { said: f(...v, 7), asked: q }).ok, false); assert.equal(one(m, { said: v.slice(0, 6), asked: q }).ok, false);
  for (const at of [null, [1], [0, 1, 2], [0, -1], [0, 1.5], ['0', 1]]) assert.match(maker({ ...head, at }, bytes()).why, /which layers/);
});
