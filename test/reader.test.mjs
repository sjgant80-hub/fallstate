// reader.test.mjs: the question is word for word the one the reader was made on, and the sum is checked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { back, question, score } from '../src/reader.mjs';
test('a letter is read with the client’s name put back', () => {
  assert.equal(back('You must pay. Your bill, not yours, is what you owe on your $& youth.', 'Customer'), "the Customer must pay. the Customer's bill, not yours, is what the Customer owe on the Customer's $& youth."); assert.equal(back('You pay', '$&'), 'the $& pay'); assert.equal(back('You pay', ''), 'You pay'); assert.equal(back(null, 'X'), '');
});
test('the question, to the letter', () => {
  const tail = '\n\nDoes the rewrite keep exactly the same legal meaning: the same people doing the same things, on the same conditions? Answer Yes or No.';
  assert.equal(question('letter', 'C.', 'Customer', 'You pay.'), `Clause: C.\nRewrite: the Customer pay.${tail}`); assert.equal(question('plain', 'C.', 'Customer', 'You pay.'), `Clause: C.\nRewrite: You pay.${tail}`); assert.equal(question('note', null, null, null), `Clause: \nRewrite: ${tail}`);
});
test('the score is the file times the state of its own layer, less its mark', () => {
  const S = Float32Array.from([1, 2, 3, 4, 5, 6]); assert.equal(score(S, { layer: 0, v: [1, 1], at: 0 }), 3); assert.equal(score(S, { layer: 1, v: [2, -1], at: 1.5 }), 0.5); assert.equal(score([...S], { layer: 2, v: [1, 0], at: 5 }), 0);
});
test('what does not fit has no score', () => {
  const S = [1, 2, 3, 4]; for (const f of [null, {}, { layer: 0, v: [], at: 0 }, { layer: 2, v: [1, 1], at: 0 }, { layer: -1, v: [1, 1], at: 0 }, { layer: 0.5, v: [1, 1], at: 0 }, { layer: 0, v: [1, 1] }, { layer: 0, v: [1, 1], at: NaN }, { layer: 0, v: [NaN, 1], at: 0 }, { layer: 0, v: 'ab', at: 0 }, { v: [1, 1], at: 0 }, 7, 'x']) assert.equal(score(S, f), null); for (const s of [null, 7, 'abcd', [], [1]]) assert.equal(score(s, { layer: 0, v: [1, 1], at: 0 }), null);
});
