// wall.test.mjs: the firewall. Every sensor over its ceiling comes back to it, no other sensor moves, and clean states go through untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOST, square, wall, lean, pass } from '../src/wall.mjs';
let s = 5; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5, vec = (d) => Array.from({ length: d }, rnd), unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
test('a lever moves its own sensor by one and no other', () => {
  const a = unit(vec(64)), b = unit(a.map((x, i) => x * 0.8 + rnd() * 0.1 + (i === 3 ? 0.4 : 0))), c = unit(vec(64)), S = [a, b, c], W = square(S);
  S.forEach((x, i) => W.forEach((w, j) => near(lean(x, w), i === j ? 1 : 0)));
  assert.deepEqual([...square([[0, 2]])[0]], [0, 0.5]); assert.deepEqual([...square([[2]])[0]], [0.5]); assert.deepEqual(square([[0, 1], [1, 0]]).map((x) => [...x]), [[0, 1], [1, 0]]);
  assert.deepEqual(square([[1e-6, 1], [1, 0]]).map((x) => [...x].map((y) => Math.round(y * 1e6) / 1e6)), [[0, 1], [1, -0.000001]]);
});
test('every habit over its ceiling comes back to it, all at once, and one under it stays where it was', () => {
  const a = unit(vec(48)), b = unit(a.map((x) => x + rnd() * 0.15)), c = unit(vec(48)), S = [a, b, c], C = [0.1, -0.05, 0.02], w = wall(S.map((sensor, i) => ({ sensor, ceiling: C[i] })));
  assert.equal(w.ok, true); let hit = 0;
  for (let k = 0; k < 300; k++) { const x = vec(48), y = pass(x, w.slots); S.forEach((z, i) => { near(lean(y, z), Math.min(lean(x, z), C[i])); if (lean(x, z) > C[i]) hit++; }); }
  assert.ok(hit > 200);
});
test('a clean state goes through with not one number changed', () => {
  const S = [unit(vec(32)), unit(vec(32))], w = wall(S.map((sensor) => ({ sensor, ceiling: 100 }))), x = vec(32); assert.deepEqual([...pass(x, w.slots)], x);
  assert.deepEqual(w.slots.map((q) => [q.level, q.hold]), [[-100, 1], [-100, 1]]);
});
test('the wall works beside a cartridge: a plain push and a balance point use the same sum', () => {
  assert.deepEqual([...pass([1, 2], [{ push: [1, 0], sense: [1, 0], level: 3, hold: 0 }])], [4, 2]); assert.deepEqual([...pass([1, 2], [{ push: [1, 0], sense: [1, 0], level: 3, hold: 1 }])], [3, 2]);
  assert.deepEqual([...pass([5, 2], [{ push: [1, 0], sense: [1, 0], level: 3, hold: 1 }])], [5, 2]); assert.deepEqual([...pass(new Float32Array([1, 2]), [])], [1, 2]);
});
test('what cannot be a wall is refused with the reason', () => {
  const h = (sensor, ceiling = 0) => ({ sensor, ceiling }), why = (x) => { const w = wall(x); assert.equal(w.ok, false); return w.why; };
  for (const x of [undefined, null, 'x', []]) assert.equal(why(x), 'there is no habit to stop');
  assert.equal(why(Array.from({ length: MOST + 1 }, (_, i) => h(vec(12).map((v, j) => v + (i === j)))) ), 'a wall holds 8 habits at most'); assert.equal(wall(Array.from({ length: MOST }, (_, i) => h(Array.from({ length: 12 }, (_, j) => Number(i === j))))).ok, true);
  for (const x of [[null], [7], [h([1], NaN)], [h([1], '1')], [{ sensor: [1] }], [h([1]), h([1], Infinity)]]) assert.equal(why(x), 'a habit has no ceiling');
  for (const x of [[h([1, 0]), h([2, 0])], [h([1, 0]), h([1])], [h([0, 0])], [h([])], [h('ab')], [h(null)], [h([1, NaN])], [h(['1'])]]) assert.equal(why(x), 'two habits are the same one, or a sensor does not read');
  for (const x of [undefined, null, [], [[]], [null], Array.from({ length: MOST + 1 }, (_, i) => Array.from({ length: 12 }, (_, j) => Number(i === j)))]) assert.equal(square(x), null);
  assert.equal(pass(null, []), null); assert.equal(pass([1], null), null);
  for (const [a, b] of [[null, [1]], [[1], null], [[1], [1, 2]]]) assert.ok(Number.isNaN(lean(a, b)));
  assert.equal(lean([1, 2], [3, 4]), 11);
});
