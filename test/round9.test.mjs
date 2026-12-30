import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { JOBS, BARS, sums, verdicts, receipts } from '../src/round9.mjs';
const all = (n) => Object.fromEntries(JOBS.map((j, i) => [j, i < n ? 1 : 0])), arm = (ms, n = 8, most = 8) => ({ ms, most, right: all(n) });
const make = (o = {}) => ({ sets: Array.from({ length: 12 }, () => ({ alone: arm(30000, 7, 1), together: arm(10000, 7) })), neighbours: Array.from({ length: 48 }, () => ['a', 'a']), moved: Array.from({ length: 3 }, () => ({ right: all(0) })), graph: { scores: 1063552, largest: 0 }, ...o }), pass = (r) => verdicts(r).map((v) => v.pass);
test('with no exam every claim waits', () => { for (const bad of [null, undefined, 7, 'x', [], {}, { sets: 'x', neighbours: 7, moved: null, graph: [] }]) { assert.deepEqual(pass(bad), [null, null, null, null, null]); assert.deepEqual(receipts(bad), []); } for (const v of verdicts(null)) assert.equal(v.result, 'the exam has not been sat'); assert.deepEqual(verdicts(null).map((v) => v.id), ['H1', 'H2', 'H3', 'H4', 'H5']); });
test('all met', () => { assert.deepEqual(pass(make()), [true, true, true, true, true]); const s = sums(make()); assert.deepEqual([s.sets, s.alone, s.together, s.faster, s.rightAlone, s.rightTogether, s.of, s.most, s.same, s.pairs, s.own, s.moved, s.lanes], [12, 360000, 120000, 3, 84, 84, 96, 8, 48, 48, 21, 0, 24]); });
test('H1: twice as fast, every lane busy, every set there', () => {
  const with1 = (x) => make({ sets: make().sets.map((s, i) => (i ? s : { ...s, ...x })) }), at = (ms) => make({ sets: make().sets.map((s) => ({ ...s, together: arm(ms, 7) })) });
  assert.equal(pass(at(15000))[0], true); assert.equal(pass(at(15001))[0], false); assert.equal(pass(with1({ together: arm(10000, 7, 7) }))[0], false);
  const short = make(); short.sets.pop(); assert.equal(pass(short)[0], false); assert.equal(pass(short)[1], false); assert.equal(pass(make({ sets: [{}] }))[0], false); assert.equal(sums({ sets: [{ alone: { ms: 'x' } }] }).faster, 0);
});
test('H2: three jobs may be lost, not four', () => { const lose = (n) => make({ sets: make().sets.map((s, i) => (i < n ? { ...s, together: arm(10000, 6) } : s)) }); assert.equal(pass(lose(3))[1], true); assert.equal(pass(lose(4))[1], false); });
test('H3: 48 of 48 the same, all 48 there, and nothing written is not a match', () => {
  const p = (n, k = 48) => make({ neighbours: Array.from({ length: k }, (_, i) => ['a', i < n ? 'a' : 'b']) }); assert.equal(pass(p(48))[2], true); assert.equal(pass(p(47))[2], false); assert.equal(pass(p(47, 47))[2], false);
  assert.equal(sums({ neighbours: [['', ''], ['a'], 'aa', null, [1, 1], ['a', 'a']] }).pairs, 1);
});
test('H4: half or less four lanes along', () => { const m = (n) => make({ moved: Array.from({ length: 3 }, (_, i) => ({ right: all(i ? 0 : n) })), sets: make().sets.map((s) => ({ ...s, together: arm(10000, 4) })) }); assert.equal(sums(m(6)).own, 12); const two = (n) => make({ moved: Array.from({ length: 3 }, (_, i) => ({ right: all(i ? 1 : n) })), sets: make().sets.map((s) => ({ ...s, together: arm(10000, 2) })) }); assert.equal(pass(m(6))[3], true); assert.equal(sums(two(1)).moved, 3); assert.equal(pass(m(7))[3], false); assert.equal(pass(two(1))[3], true); assert.equal(pass(two(2))[3], false); assert.equal(pass(make({ moved: [{ right: all(0) }] }))[3], false); });
test('H5: to the last digit', () => { assert.equal(pass(make({ graph: { scores: 1063552, largest: 1e-9 } }))[4], false); assert.equal(pass(make({ graph: { scores: 1000000, largest: 0 } }))[4], false); assert.equal(pass(make({ graph: { scores: 1000001, largest: 0 } }))[4], true); assert.equal(pass(make({ graph: {} }))[4], null); });
test('what it says', () => {
  const v = verdicts(make()); assert.equal(v[0].result, '3.0 times sooner: 360 seconds became 120'); assert.equal(v[1].result, '84 right at once, 84 one after another, of 96'); assert.equal(v[2].result, '48 of 48 the same'); assert.equal(v[3].result, '21 right with each cartridge in its own lane, 0 four lanes along, of 24'); assert.equal(v[4].result, 'largest difference in 1,063,552 scores: 0');
  assert.match(v[0].bar, /every one of 12 sets.*at least 2 times/); assert.match(v[1].bar, /Of 96 jobs.*take 3/); assert.match(v[2].bar, /letter for letter, 48 times in 48/); assert.deepEqual(receipts(make()).map((r) => [r.was, r.now]), [['30 s', '10 s'], ['84', '84'], ['1', '8']]); assert.match(receipts(make())[1].label, /right of 96/);
  assert.equal(K.JOBS.length, 8); assert.equal(BARS.sets, 12); assert.throws(() => { BARS.sets = 1; }); assert.throws(() => { JOBS.push('x'); });
});
