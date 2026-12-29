// learn.test.mjs: small enough to check on paper, two layers of two numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { learn } from '../src/learn.mjs';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const ask = (o = {}) => ({ styled: [[9, 9, 3, 8]], plain: [[7, 7, 3, 4]], d: 2, layer: 1, strength: 0.5, rule: 'push', ...o });

test('the skill is the difference at the chosen layer, as loud as asked beside the model\'s own state', () => {
  const r = learn(ask()); assert.equal(r.ok, true);          // the difference is [0, 4]; the plain state [3, 4] has size 5
  near(r.vector[0], 0); near(r.vector[1], 2.5); near(r.agree, 1); assert.equal(r.vector.length, 2);
  const first = learn(ask({ layer: 0 })); near(first.vector[0], first.vector[1]); near(Math.hypot(...first.vector), 0.5 * Math.hypot(7, 7));
  near(Math.hypot(...learn(ask({ strength: 2 })).vector), 10);
});
test('examples are averaged, and agree says how far they pull the same way', () => {
  const r = learn(ask({ styled: [[0, 0, 3, 7], [0, 0, 6, 4]], plain: [[0, 0, 3, 4], [0, 0, 3, 4]] }));   // [0,3] and [3,0]
  near(r.vector[0], r.vector[1]); near(Math.hypot(...r.vector), 2.5); near(r.agree, Math.SQRT1_2);
  near(learn(ask({ styled: [[0, 0, 3, 7], [0, 0, 3, 5]], plain: [[0, 0, 3, 4], [0, 0, 3, 4]] })).agree, 1);
  const homes = learn(ask({ styled: [[0, 0, 3, 5], [0, 0, 0, 2]], plain: [[0, 0, 3, 4], [0, 0, 0, 1]], strength: 1 })); near(homes.vector[1], 3);   // sizes 5 and 1 average to 3
});
test('a balance point sits where your answers sit, and as far past it as asked', () => {
  const r = learn(ask({ rule: 'hold', strength: 0 })); assert.equal(r.rule, 'hold'); near(r.vector[0], 0); near(r.vector[1], 8);   // along [0, 1] your answer is at 8
  near(learn(ask({ rule: 'hold' })).vector[1], 10.5); assert.equal(learn(ask()).rule, 'push');
  near(learn(ask({ rule: 'hold', strength: 0, styled: [[0, 0, 3, 8], [0, 0, 3, 6]], plain: [[0, 0, 3, 4], [0, 0, 3, 4]] })).vector[1], 7);
  const slant = learn(ask({ rule: 'hold', strength: 0, styled: [[0, 0, 6, 8]], plain: [[0, 0, 3, 4]] })); near(slant.vector[0], 6); near(slant.vector[1], 8);
  assert.match(learn(ask({ rule: 'hold', strength: 0, styled: [[0, 0, 3, -1]], plain: [[0, 0, 3, -4]] })).why, /nothing to hold/); assert.match(learn(ask({ strength: 0 })).why, /nothing to hold/);
  for (const rule of [undefined, 'pull']) assert.match(learn(ask({ rule })).why, /push or hold/);
});
test('typed arrays are states too, and a longer state is read at its layer', () => {
  assert.equal(learn(ask({ styled: [new Float32Array([9, 9, 3, 8])], plain: [new Float32Array([7, 7, 3, 4])] })).ok, true);
  near(learn(ask({ styled: [[9, 9, 3, 8, 5, 5]], plain: [[7, 7, 3, 4, 1, 1]] })).vector[1], 2.5);
});
test('what cannot make a skill is refused with the reason', () => {
  for (const x of [null, undefined, 7, {}, ask({ styled: [] }), ask({ styled: [], plain: [] }), ask({ styled: 'x' }), ask({ plain: 'xx' }), ask({ plain: [[1, 1, 1, 1], [1, 1, 1, 1]] })]) assert.match(learn(x).why, /your answer and the plain one/);
  for (const o of [{ d: 0 }, { d: 1.5 }, { layer: -1 }, { layer: 0.5 }, { strength: -1 }, { strength: NaN }, { strength: '1' }, { strength: Infinity }]) assert.match(learn(ask(o)).why, /not a number that can be used/);
  for (const o of [{ layer: 2 }, { styled: [null] }, { styled: ['abcd'] }, { styled: [[1, 1, 1]] }, { plain: [[1, 1, 1]] }, { styled: [[1, 1, NaN, 1]] }, { plain: [[1, 1, 1, '1']] }, { styled: [{ length: 'x' }] }]) assert.match(learn(ask(o)).why, /did not give a state/);
  assert.match(learn(ask({ styled: [[0, 0, 3, 4]] })).why, /read the same/); assert.match(learn(ask({ plain: [[7, 7, 0, 0]] })).why, /read the same/);
  assert.equal(learn(ask({ styled: [[1, 2]], plain: [[2, 1]], d: 1, layer: 0 })).ok, true);
});
