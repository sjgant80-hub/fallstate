// redline.test.mjs: a word that changed is lit, and one that only looks different is not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redline } from '../src/redline.mjs';
const P = ['Supplier', 'Customer'], see = (b, a, you = 'Customer') => { const r = redline(b, a, P, you); return [r.fresh.map(([s, e]) => a.slice(s, e)), r.gone]; };
test('a swap no fact rule can read is lit on both sides', () => {
  assert.deepEqual(see('The Supplier shall replace any faulty unit.', 'The Supplier must repair any faulty unit.'), [['repair'], ['replace']]); assert.deepEqual(see('Pay all private fees, private or not.', 'Pay all fees or not.'), [[], ['private']]); assert.deepEqual(see('Sell bread.', 'Sell bread, milk and milk.'), [['milk', 'milk'], []]);
  assert.deepEqual(see('It may start then.', 'It may only start then.'), [['only'], []]); assert.deepEqual(see('Paint the fence.', 'Paint the Café’s fence.'), [['Café'], []]);
});
test('the same word in another form, a plain swap, a party, a number or a small word is not', () => {
  for (const [b, a] of [['if the Supplier misses it', 'if you miss it'], ['the fee is paid', 'pay the fee'], ['on payment', 'when paying'], ['the studies', 'the study'], ['it carried goods', 'it carries goods'], ['stopped', 'stopping'], ['made monthly', 'make monthly'], ['commence', 'started'], ['terminate', 'end'], ['notified', 'told'], ['twenty-one days', '21 days'], ['The Customer shall pay', 'You must pay'], ['advertising', 'advertisement'], ['commencement of it', 'when it begins'], ['a', 'x']]) assert.deepEqual(see(b, a), [[], []], `${b} | ${a}`);
  assert.deepEqual(see('the red bus', 'the bed bug'), [['bed', 'bug'], ['red', 'bus']]); assert.deepEqual(see('the glasses', 'the glass'), [[], []]); assert.deepEqual(see('the grand plan', 'the granite plan'), [['granite'], ['grand']]); assert.deepEqual(see('the pact', 'the paction'), [['paction'], ['pact']]);
});
test('one "not" more than the clause has is lit, in its place', () => {
  assert.deepEqual(see('must not remove what is listed', 'must not remove what is not listed'), [['not'], []]); assert.deepEqual(redline('must not remove what is listed', 'must not remove what is not listed', P, '').fresh, [[24, 27]]); assert.deepEqual(see('must not go unless told', 'must not go if not told'), [[], []]); assert.deepEqual(see('go', 'don’t go swimming'), [['n’t', 'swimming'], []]); assert.deepEqual(see('go', 'never go swimming'), [['never', 'swimming'], []]);
});
test('garbage never throws', () => { for (const x of [null, undefined, 7, {}, [], NaN, '\u0000', '((', 'ss', 'xx '.repeat(9)]) assert.doesNotThrow(() => redline(x, x, [x], x)); assert.deepEqual(redline(null, null, null, null), { fresh: [], gone: [], of: 0 }); assert.equal(redline('Red bus, red van.', '', P, '').of, 3); });
