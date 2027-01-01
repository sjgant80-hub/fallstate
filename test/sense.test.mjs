import { test } from 'node:test'; import assert from 'node:assert/strict'; import { bad, odd } from '../src/sense.mjs';
const SAD = 'it says sorry for something that is not bad news';
test('sorry for good news is odd, sorry for bad news is not', () => {
  for (const t of ['We are sorry that your gallery will be ready on Friday 18 June.', 'We are sorry that the repair at 14 Sorrel Close is booked.', 'We apologise that your test is at 10am.', 'Hello. We are sorry to say the boat is serviced. It was late.', 'We are sorry for the medals.']) assert.deepEqual(odd(t), [SAD], t);
  for (const t of ['We are sorry that your order was late.', 'We are sorry that you need to send the photos.', 'We are sorry that the pool will be closed.', "We are sorry that it didn't fit.", 'We are sorry for the inconvenience.', 'Your gallery is ready.', 'Sorry about the wax.', 'We are sorry.']) assert.deepEqual(odd(t), [], t);
});
test('what comes before the sorry does not excuse it', () => assert.deepEqual(odd('It was late and we are sorry that your coat is ready.'), [SAD]));
test('a title needs a name', () => { for (const t of ['We saw Mr. 500 cards.', 'Mrs. Mrs. We will cut it.', 'Ask Mr G. P. today.', 'Dr 24 May.', 'For Mrs Mr']) assert.deepEqual(odd(t), ['a title with no name after it'], t); for (const t of ['Mr Patel came.', 'Mrs. Adeyemi came.', 'Dr G. Patel came.', 'Mr and Mrs Kirk came.']) assert.deepEqual(odd(t), [], t); });
test('the reader is not somebody else, and nothing is said twice', () => {
  assert.deepEqual(odd("You're Theo's piano lessons."), ['it tells the reader they are somebody else']); assert.deepEqual(odd("You're welcome."), []);
  assert.deepEqual(odd('We will call on Monday. It is free. We will call on Monday.'), ['it says the same sentence twice']); assert.deepEqual(odd('It is free. Come in. It is free.'), []); assert.deepEqual(odd('We will call you\nwe will call you'), ['it says the same sentence twice']);
  assert.deepEqual(odd('We we will call.'), ['a word is written twice']); assert.deepEqual(odd('She had had it. I see that that is so.'), []); assert.deepEqual(odd('It is a a b.'), []);
});
test('bad news is found, and garbage is never odd', () => { assert.equal(bad('The pool is closed.'), true); assert.equal(bad('Your coat is ready at Mill Close.'), false); for (const x of [null, undefined, 3, {}, [], '']) { assert.equal(bad(x), false); assert.deepEqual(odd(x), []); } });
