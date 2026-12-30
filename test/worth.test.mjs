// worth.test.mjs: the saving, worked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { worth, hours } from '../src/worth.mjs';
const size = { model: 1000, skill: 3 };
test('a year of instructions, their cost, and the room the voices take', () => {
  assert.deepEqual(worth({ voices: 5, questions: 1000, tokens: 400, price: 2 }, size), { ok: true, yearTokens: 146000000, yearMoney: 292, copies: 5000, files: 1015, times: 333 });
});
test('nought is a number, and so is the most a box takes', () => {
  assert.deepEqual(worth({ voices: 0, questions: 0, tokens: 0, price: 0 }, size), { ok: true, yearTokens: 0, yearMoney: 0, copies: 0, files: 1000, times: 333 });
  assert.equal(worth({ voices: 1e9, questions: 1, tokens: 1, price: 0 }, size).ok, true); assert.equal(worth({ voices: 1e9 + 1, questions: 1, tokens: 1, price: 0 }, size).ok, false);
});
test('a box left empty, below nought or not a number is turned back', () => {
  const good = { voices: 1, questions: 1, tokens: 1, price: 1 };
  for (const k of Object.keys(good)) for (const bad of [-1, NaN, Infinity, '7', null, undefined]) assert.deepEqual(worth({ ...good, [k]: bad }, size), { ok: false, why: 'Every box needs a number, nought or more.' });
});
test('no sizes, no answer, and nothing throws', () => {
  const good = { voices: 1, questions: 1, tokens: 1, price: 1 };
  for (const z of [null, undefined, 7, {}, { model: 5 }, { skill: 5 }, { model: 0, skill: 5 }, { model: 5, skill: 0 }]) assert.deepEqual(worth(good, z), { ok: false, why: 'The sizes are not on file.' });
  for (const u of [null, undefined, 7, 'x', []]) assert.equal(worth(u, size).ok, false);
});
test('hours back in a year, worked by hand', () => {
  assert.deepEqual(hours({ clauses: 40, write: 12, read: 2, hour: 100 }), { ok: true, year: 320, money: 32000 }); assert.deepEqual(hours({ clauses: 40, write: 2, read: 12, hour: 9 }), { ok: true, year: 0, money: 0 }); assert.deepEqual(hours({ clauses: 0, write: 0, read: 0, hour: 0 }), { ok: true, year: 0, money: 0 });
  for (const k of ['clauses', 'write', 'read', 'hour']) for (const bad of [-1, NaN, '7', null]) assert.deepEqual(hours({ clauses: 1, write: 1, read: 1, hour: 1, [k]: bad }), { ok: false, why: 'Every box needs a number, nought or more.' }); for (const u of [null, undefined, 7, 'x']) assert.equal(hours(u).ok, false);
});
