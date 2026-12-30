// pulse.test.mjs: when a cartridge acts. What is for it and what is against it are read apart, and neither buys the other off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BARS, centre, like, decide, rule } from '../src/pulse.mjs';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} is not ${b}`);
test('a centre is the way a kind of work leans from the middle, one long', () => {
  assert.deepEqual([...centre([[4, 1], [2, 1]], [0, 1])], [1, 0]); const c = centre([[3, 4]], [0, 0]); near(c[0], 0.6); near(c[1], 0.8); assert.deepEqual([...centre([new Float32Array([1, 3]), [1, 1]], new Float64Array([1, 0]))], [0, 1]);
  assert.deepEqual([...centre([['x', 2]], [0, 0])], [0, 1]); for (const [s, b] of [[null, [1]], [[], [1]], [[[1]], null], [[[1, 2]], [1]], [[null], [1]], [[[1]], [1]]]) assert.equal(centre(s, b), null);
});
test('likeness runs from minus one to one, measured from the middle', () => {
  near(like([3, 1], [1, 1], [1, 0]), 1); near(like([-1, 1], [1, 1], [5, 0]), -1); near(like([1, 2], [1, 1], [1, 0]), 0); near(like([2, 2], [1, 1], [1, 0]), Math.SQRT1_2); near(like([2, 0], [0, 0], [1, 2]), 1 / Math.sqrt(5));
  for (const [a, b, c] of [[null, [1], [1]], [[1], null, [1]], [[1], [0], null], [[1, 2], [0], [1]], [[1], [0], [1, 2]], [[1], [1], [1]], [[1], [0], [0]], ['a', 'b', 'c']]) assert.equal(like(a, b, c), 0);
});
test('for and against are never averaged', () => {
  const is = (p, m, b) => { const r = decide(p, m, b); return [r.verdict, r.strength]; };
  assert.deepEqual(BARS, { plus: 0.8, gap: 0.15, block: 0.5 }); assert.deepEqual(is(0.95, 0.5), ['PASS', 1]); assert.deepEqual(is(0.95, 0.9), ['PENDING', 0.5]); assert.deepEqual(is(0.95, 0.96), ['BLOCK', 0]); assert.deepEqual(is(0.95, 0.95), ['BLOCK', 0]);
  assert.deepEqual(is(0.7, 0), ['PENDING', 0.5]); assert.deepEqual(is(0.8, 0), ['PASS', 1]); assert.deepEqual(is(0.5, 0), ['PENDING', 0.5]); assert.deepEqual(is(0.49, 0), ['BLOCK', 0]); assert.deepEqual(is(NaN, 0), ['BLOCK', 0]); assert.deepEqual(is(1, '9'), ['PASS', 1]); assert.deepEqual(is(undefined), ['BLOCK', 0]);
  assert.deepEqual(is(1, 0.75, { gap: 0.25 }), ['PASS', 1]); assert.deepEqual(is(0.6, 0, { plus: 0.6, block: 0.2 }), ['PASS', 1]); assert.deepEqual(is(0.6, 0, null), ['PENDING', 0.5]); assert.deepEqual(is(0.3, 0, { block: 0.25 }), ['PENDING', 0.5]);
});
test('each cartridge on the shelf is ruled on its own, against every other kind of work', () => {
  const keys = { notes: [1, 0], clause: [0, 1] }, shelf = [{ name: 'reply', key: 'notes' }, { name: 'letter', key: 'clause' }, { name: 'lost', key: 'none' }], r = rule([5, 1], [0, 0], keys, shelf);
  assert.deepEqual(r.map((x) => [x.name, x.verdict, x.strength]), [['reply', 'PASS', 1], ['letter', 'BLOCK', 0], ['lost', 'BLOCK', 0]]); near(r[0].plus, 5 / Math.sqrt(26)); near(r[0].minus, 1 / Math.sqrt(26)); near(r[1].minus, 5 / Math.sqrt(26)); assert.equal(r[2].plus, 0); near(r[2].minus, r[0].plus);
  assert.equal(rule([5, -1], [0, 0], keys, shelf)[0].minus, 0); assert.equal(rule([5, 1], [0, 0], keys, shelf, { gap: 0.9 })[0].verdict, 'PENDING');
  assert.deepEqual(rule([1, 1], [0, 0], null, [{ name: 'a', key: 'notes' }]), [{ name: 'a', plus: 0, minus: 0, verdict: 'BLOCK', strength: 0 }]); for (const x of [null, 'x', {}]) assert.deepEqual(rule([1], [0], keys, x), []); assert.equal(rule([1, 0], [0, 0], keys, [null])[0].strength, 0);
});
