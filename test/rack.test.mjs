// rack.test.mjs: the wall and the cartridges, laid out for the model, do exactly what each does alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rack, add } from '../src/rack.mjs';
import { wall, pass } from '../src/wall.mjs';
import { stack } from '../src/skill.mjs';
const near = (a, b, e = 1e-6) => { assert.equal(a.length, b.length); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < e, `${i}: ${x} and ${b[i]}`)); };
const W = wall([{ sensor: [1, 0.5, 0], ceiling: 1 }, { sensor: [0, 1, 1], ceiling: -0.5 }]).slots, hold = { name: 'Reply', layer: 1, rule: 'hold', vector: [0, 3, 4], strength: 1 }, push = { name: 'Text', layer: 0, rule: 'push', vector: [2, 0, 0], strength: 1 };
test('a cartridge at full strength is what it always was', () => {
  const r = rack({ carts: [push, hold] }, 3, 2), s = stack([push, hold], 3, 2); assert.equal(r.ok, true); assert.equal(r.slots, 1);
  near(r.steer.slice(0, 3), s.steer.slice(0, 3)); near(r.steer.slice(3), s.steer.slice(9)); near(r.sense, [...r.steer]); near(r.level, [2, 5]); near(r.hold, [0, 1]);
  near(add([1, 1, 1], r, 0, 3), [3, 1, 1]); near(add([1, 1, 1], r, 1, 3), [1, 1 + 0.6 * 3.6, 1 + 0.8 * 3.6]); near(add([0, 30, 40], r, 1, 3), [0, 30, 40]);
});
test('half strength does half, and none leaves nothing in', () => {
  const h = rack({ carts: [{ ...hold, strength: 0.5 }] }, 3, 2); near(h.level, [0, 2.5]); near(h.hold, [0, 0.5]); near(add([1, 1, 1], h, 1, 3), [1, 1 + 0.6 * 1.8, 1 + 0.8 * 1.8]);
  const n = rack({ carts: [{ ...hold, strength: 0 }, { ...push, strength: 0 }] }, 3, 2); assert.equal(n.slots, 1); for (const k of ['steer', 'sense', 'level', 'hold']) assert.ok(n[k].every((x) => x === 0));
});
test('the wall does what the wall does, beside a cartridge at the same layer', () => {
  const r = rack({ walls: [{ layer: 1, slots: W }], carts: [hold] }, 3, 2); assert.equal(r.slots, 3); assert.equal(r.steer.length, 18); assert.equal(r.level.length, 6);
  const x = [2, 3, -1], w = pass(x, W), c = add(x, rack({ carts: [hold] }, 3, 2), 1, 3); near(add(x, r, 1, 3), x.map((v, i) => w[i] + c[i] - v)); near(add(x, r, 0, 3), x);
  near(add(x, rack({ walls: [{ layer: 0, slots: W }] }, 3, 2), 0, 3), w); assert.notDeepEqual([...r.sense.slice(9, 12)], [...r.steer.slice(9, 12)]);
  near(add(x, rack({ walls: [{ layer: 0, slots: [W[0]] }, { layer: 0, slots: [W[1]] }] }, 3, 1), 0, 3), w);
});
test('nothing in is nothing, and vectors may be of any kind', () => {
  for (const e of [undefined, null, {}, { walls: [], carts: [] }]) { const r = rack(e, 3, 2); assert.deepEqual([r.ok, r.slots, r.steer.length, r.level.length], [true, 1, 6, 2]); }
  for (const K of [Float32Array, Float64Array]) assert.equal(rack({ carts: [{ ...hold, vector: K.from(hold.vector) }] }, 3, 2).ok, true); assert.equal(rack({ carts: [{ ...hold, vector: [1], layer: 0 }] }, 1, 1).ok, true);
});
test('what does not fit is refused, with the reason', () => {
  const why = (x, d = 3, l = 2) => { const r = rack(x, d, l); assert.equal(r.ok, false); return r.why; };
  for (const [d, l] of [[0, 2], [3, 0], [1.5, 2], [3, NaN], [-1, 2]]) assert.match(why({}, d, l), /no model/);
  for (const x of [{ walls: 7 }, { carts: 'x' }]) assert.match(why(x), /not a shelf/);
  for (const w of [null, { layer: 2, slots: W }, { layer: -1, slots: W }, { layer: 0 }, ...['push', 'sense', 'level', 'hold'].map((k) => ({ layer: 0, slots: [{ ...W[0], [k]: k === 'level' || k === 'hold' ? NaN : [1, 2] }] })), { layer: 0, slots: [null] }]) assert.match(why({ walls: [w] }), /wall was made for a different/);
  for (const o of [{ layer: 2 }, { layer: 'x' }, { vector: [1, 2] }, { vector: null }, { vector: [1, NaN, 2] }, { rule: 'pull' }]) assert.equal(why({ carts: [{ ...hold, ...o }] }), 'Reply was made for a different model');
  assert.match(why({ carts: [null] }), /^this cartridge was made/); assert.match(why({ carts: [{ ...hold, name: '', layer: 9 }] }), /^this cartridge/); assert.match(why({ carts: [{ ...hold, vector: [0, 0, 0] }] }), /Reply has no direction/);
  for (const strength of [undefined, -0.1, 1.1, NaN, '1']) assert.match(why({ carts: [{ ...hold, strength }] }), /no strength from the driver/);
});
