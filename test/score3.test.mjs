// score3.test.mjs: the fairer rule for sums, on real answers from round 2's exam and on made-up ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settled, fair, named } from '../src/score3.mjs';
const eggs = { q: 'A hen lays 8 eggs every day. How many eggs does it lay in 15 days?', a: 120 }, bus = { q: 'There are 25 people on a bus. 9 get off and 7 get on. How many people are on the bus now?', a: 23 };
test('a right answer that ends on a number from the question is right', () => {
  assert.equal(fair('8 x 15 = 120. The hen lays 120 eggs in 15 days.', eggs), 1); assert.equal(fair('La hembra construye 8 x 15 = 120 huevos en 15 días.', eggs), 1); assert.equal(fair('- 8 x 15 = 120\n- 120 eggs in 15 days', eggs), 1);
});
test('a wrong one is still wrong', () => {
  assert.equal(fair('8 + 15 = 23. The hen lays 23 eggs in 15 days.', eggs), 0); assert.equal(settled('8 + 15 = 23. The hen lays 23 eggs in 15 days.', eggs), 23);
  assert.equal(fair('It is 120. No, it is 130.', eggs), 0); assert.equal(fair('25 - 9 = 16. 16 people are left.', bus), 0); assert.equal(fair('The answer is 8.', eggs), 0); assert.equal(settled('The answer is 8, not 15.', eggs), 15);
});
test('the working may end the answer', () => { assert.equal(fair('25 - 9 = 16. 16 + 7 = 23', bus), 1); assert.equal(fair('25 - 9 = 16! 16 + 7 = 23?', bus), 1); });
test('an answer that is also in the question can be right', () => { const s = { q: 'Nell is 4 years old and needs 4 more plums than 0.', a: 4 }; assert.equal(fair('She needs 4.', s), 1); assert.equal(fair('She needs 4, so 5.', s), 0); });
test('thousands and decimals are read whole', () => {
  const t = { q: 'How far?', a: 1440 }; for (const x of ['1,440', '1.440', '1 440', '1\u00a0440', '1440']) assert.equal(settled(`It is ${x} miles`, t), 1440, x);
  assert.equal(settled('It is 1,234,567', t), 1234567); assert.equal(settled('It is 14,400', t), 14400); assert.equal(settled('It is 2.5', t), 2.5); assert.equal(settled('It is 1,4400', t), 4400);
});
test('what is not an answer never throws and never counts', () => {
  for (const x of [null, undefined, 7, {}, '', 'none', 'no numbers. at all']) { assert.equal(settled(x, eggs), null); assert.equal(fair(x, eggs), 0); }
  for (const s of [null, undefined, 7, {}, { q: 'x' }, { q: 3, a: 3 }, { q: 'x', a: NaN }, { a: 3 }]) { assert.equal(settled('it is 3', s), null); assert.equal(fair('it is 3', s), 0); }
});
test('the number has to be about what was asked', () => {
  const coins = { q: 'Lucy has 10 coins. Lucy finds 3 more. How many coins does Lucy have now?', a: 13 }, rope = { q: 'A rope is 9 metres long. How long is it now, in metres?', a: 9 }, tins = { q: 'How many more tins does Karl need?', a: 5 }, cost = { q: 'How many dollars does Omar spend?', a: 23 }, age = { q: 'How old is the cousin?', a: 9 };
  assert.equal(named('Imagine a pile of toys. Lucy has 13 coins now.', coins), 1); assert.equal(named('Imagine a pile of coins. Lucy has 13 toys now.', coins), 0); assert.equal(named('- 13 coins\n- That is all', coins), 1); assert.equal(named('She has 13.', coins), 0);
  assert.equal(named('It is 9 meters long.', rope), 1); assert.equal(named('It is 9 Metres long.', rope), 1); assert.equal(named('It is 9 long.', rope), 0); assert.equal(named('He needs 5 tins.', tins), 1); assert.equal(named('He needs 5 more.', tins), 0);
  assert.equal(named('It comes to $23.', cost), 1); assert.equal(named('It comes to 23 dollars.', cost), 1); assert.equal(named('It comes to 23.', cost), 0); assert.equal(named('$ is not coins: 13', coins), 1); assert.equal(named('It is $13 now.', coins), 0); assert.equal(named('9.', age), 1);
  assert.equal(named('One box is 3 boxes.', { q: 'How many boxes?', a: 3 }), 1);
});
test('and that check never throws', () => { for (const x of [null, undefined, 7, {}, '', 'no number, only coins']) assert.equal(named(x, { q: 'How many coins?', a: 1 }), 0); for (const s of [null, 7, {}, { q: 'How many coins?' }]) assert.equal(named('1 coin', s), 0); });
