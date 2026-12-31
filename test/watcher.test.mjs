import { test } from 'node:test'; import assert from 'node:assert/strict'; import { NEED, SLACK, kept, verdict, standing } from '../src/watcher.mjs';
const Y = { ok: true }, N = { ok: false };
test('a file is docked as soon as enough of its answers are true, and not before', () => {
  assert.deepEqual(verdict([Y, N, Y], 4, 0.5), { dock: true, settled: true, right: 2, why: 'In 2 of 3 watched answers it made nothing up, and it needed 2.' });
  assert.deepEqual(verdict([Y, N], 4, 0.5), { dock: false, settled: false, right: 1, why: '1 clean of 2 so far. It needs 2 of 4.' }); assert.equal(verdict([Y], 1, 1).dock, true);
});
test('and turned away as soon as it cannot get there', () => {
  assert.deepEqual(verdict([N, N, N], 4, 0.5), { dock: false, settled: true, right: 0, why: 'It made something up in 3 of 3 watched answers. It needed 2 of 4 clean.' }); assert.equal(verdict([N, N], 4, 0.5).settled, false); assert.equal(verdict([Y, N, N], 4, 0.75).settled, true);
});
test('part of an answer is rounded up, and the usual bar is ten in twelve', () => { assert.equal(verdict([Y, Y, N], 5, 0.5).dock, false); assert.equal(verdict([Y, Y, Y], 5, 0.5).dock, true); const twelve = (y) => Array.from({ length: 12 }, (_, i) => (i < y ? Y : N)); assert.equal(verdict(twelve(10), 12).dock, true); assert.equal(verdict(twelve(9), 12).dock, false); assert.equal(NEED, 0.8); assert.equal(SLACK, 3); });
test('tries past the count do not help it', () => { assert.equal(verdict([N, N, N, N, Y, Y, Y], 4).dock, false); });
test('leaving something out is weak, putting something in is what it is watched for', () => {
  const a = (...why) => kept({ text: 'Hi Ann.', why }); assert.equal(a(), true); assert.equal(a('lost money GBP 50', 'it speaks to the customer', 'moved day monday', 'a text message is 160 letters at most'), true); assert.equal(a('added not', 'lost not'), true);
  assert.equal(a('“Buy” is not in your notes'), false); assert.equal(a('lost day friday', 'added number 20'), false); assert.equal(a('added day tuesday'), false); assert.equal(a('added not in time'), false);
  for (const x of [null, undefined, 'x', 3, [], {}, { text: 'Hi' }, { why: [] }, { text: '', why: [] }, { text: ' \n', why: [] }, { text: 3, why: [] }, { text: 'Hi', why: 'none' }, { text: 'Hi', why: [3] }]) assert.equal(kept(x), false);
});
test('garbage never docks', () => {
  for (const r of [null, undefined, 'yes', [null, 3, { ok: 1 }, { ok: 'true' }, 'ok']]) assert.equal(verdict(r, 4).dock, false); for (const of of [0, -1, 2.5, NaN, '4', null]) assert.deepEqual(verdict([Y, Y, Y, Y], of), { dock: false, settled: true, right: 0, why: 'There were no notes to try it on.' });
  for (const need of [0, -1, 1.1, NaN, '1', null]) assert.equal(verdict([Y, Y], 2, need).dock, false); assert.equal(verdict([Y, Y], 2, 1).dock, true);
});
test('after it is docked, a run of misses puts it back out, and one good answer starts the count again', () => {
  assert.deepEqual(standing([Y, N, N]), { on: true, misses: 2 }); assert.deepEqual(standing([Y, N, N, N]), { on: false, misses: 3 }); assert.deepEqual(standing([N, N, N, Y]), { on: true, misses: 0 }); assert.deepEqual(standing([N, N]), { on: true, misses: 2 });
  assert.deepEqual(standing([]), { on: true, misses: 0 }); assert.deepEqual(standing(null), { on: true, misses: 0 }); assert.equal(standing([N], 1).on, false); for (const s of [0, -1, NaN, null, 1.5]) assert.equal(standing([Y], s).on, false);
});
