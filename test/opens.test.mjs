import { test } from 'node:test'; import assert from 'node:assert/strict'; import { SHARE, LINES, found, wants } from '../src/opens.mjs';
const many = (n, a, b = []) => [...new Array(n).fill(a), ...b];
test('the opening every answer shares is found, line by line, in whole words', () => {
  assert.deepEqual(found(['What happened: a\nMoney: 5\nNext: go', ' What happened: b \n\n Money: None.\nNext: stop']), ['What happened:', 'Money:', 'Next:']);
  assert.deepEqual(found(['We are sorry that a', 'We are sorry that b']), ['We are sorry that']); assert.deepEqual(found(['Your box', 'You may']), []); assert.deepEqual(found(['- a: b', '- c: d']), ['-']);
});
test('99 in 100 is enough, and one more miss is not', () => { assert.equal(SHARE, 0.99); assert.deepEqual(found(many(99, 'Hi there Ann', ['No'])), ['Hi there Ann']); assert.deepEqual(found(many(98, 'Hi Ann', ['No', 'Bye'])), []); });
test('it stops at the first line that has none, and after six', () => { assert.deepEqual(found(['A: x\nq\nB: y', 'A: z\nw\nB: v']), ['A:']); assert.equal(LINES, 6); assert.equal(found(['a\nb\nc\nd\ne\nf\ng', 'a\nb\nc\nd\ne\nf\ng']).length, 6); });
test('an answer with fewer lines counts against a line, and empty ones do not count at all', () => { assert.deepEqual(found(['A: x\nB: y', 'A: z']), ['A:']); assert.deepEqual(found(['A: x', '', '  ', 7, null, 'A: y']), ['A:']); });
test('garbage is no opening', () => { for (const x of [undefined, null, 3, 'abc', {}, [], ['', ' '], [1, 2]]) assert.deepEqual(found(x), []); });
const NL = 9, cut = (i) => i === NL, O = [[1, 2, 3], [4], [5, 6]];
test('it leans to the next piece of the opening, and to nothing once that is said or left', () => {
  assert.equal(wants(O, [], cut), 1); assert.equal(wants(O, [1], cut), 2); assert.equal(wants(O, [1, 2], cut), 3); assert.equal(wants(O, [1, 2, 3], cut), -1); assert.equal(wants(O, [1, 2, 3, 8], cut), -1); assert.equal(wants(O, [7], cut), -1); assert.equal(wants(O, [1, 7], cut), -1); assert.equal(wants(O, [7, 2], cut), -1);
});
test('each line has its own, blank lines are not lines, and past the last there is none', () => {
  assert.equal(wants(O, [1, 2, 3, 8, NL], cut), 4); assert.equal(wants(O, [8, NL, NL], cut), 4); assert.equal(wants(O, [NL], cut), 1); assert.equal(wants(O, [8, NL, 4, NL], cut), 5); assert.equal(wants(O, [8, NL, 4, NL, 5], cut), 6); assert.equal(wants(O, [8, NL, 8, NL, 8, NL], cut), -1);
});
test('nothing to say is nothing', () => { for (const x of [undefined, null, 3, [], [[]], ['ab'], [null]]) assert.equal(wants(x, [], cut), -1); assert.equal(wants(O, null, cut), 1); });
