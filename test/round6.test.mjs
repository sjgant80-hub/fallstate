// round6.test.mjs: every bar is tried one step to each side of itself, on made-up runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, judge } from '../src/release.mjs';
import { own, said } from '../src/modes.mjs';
import { BARS, CLAIMS, tries, answers, marks, checker, whole, verdicts } from '../src/round6.mjs';
const N = 77, C = 'The Customer shall pay each invoice within thirty days of receipt.', c = { text: C, parties: ['Supplier', 'Customer'], you: 'Customer' }, Q = { clauses: Array(N).fill(c) }, H = 'a'.repeat(64);
const GOOD = { letter: 'You must pay each invoice within 30 days of getting it.', note: '- Customer must pay invoices within 30 days of receipt', plain: 'The Customer must pay each invoice within 30 days of getting it.' };
const MOVED = { letter: 'You must pay each invoice within 60 days of getting it.', note: '- Customer must pay invoices within 60 days of receipt', plain: 'The Customer must pay each invoice within 60 days of getting it.' }, DULL = 'The Customer shall pay each invoice within thirty days of receipt.';
const mix = (n, a, b) => Array.from({ length: N }, (_, i) => (i < n ? a : b));
const R = { clause: C, parties: c.parties, you: 'Customer', mode: 'letter', right: GOOD.letter, wrong: [MOVED.letter, MOVED.letter] };
const BOOK = (o = {}) => ({ rows: Array.from({ length: 50 }, (_, i) => ({ ...R, ...(o[i] || {}) })) });
// how many are right at the first try, by the second, and by the last; what is left is a swap (the clause can be said by names alone) or, where moved, a wrong fact
function run(o = {}) {
  const p = { first: 70, second: 72, third: 74, bare: 0, asked: 60, big: 66, dull: false, ...o }, texts = {}, read = {}, looks = {};
  for (const m of ['letter', 'note', 'plain']) {
    PLAN.forEach((_, n) => { texts[`${m}|try ${n + 1}`] = mix(n === 0 ? p.first : n === 1 ? p.second : p.third, GOOD[m], p.dull ? DULL : MOVED[m]); looks[`${m}|try ${n + 1}`] = mix(77, 1, 1); });
    texts[`${m}|bare`] = mix(p.bare, GOOD[m], DULL); texts[`${m}|asked`] = mix(p.asked, GOOD[m], DULL); texts[`${m}|big`] = mix(p.big, GOOD[m], DULL); read[m] = mix(77, 1, 1);
  }
  return { texts, looks, read, weights_before: H, weights_after: H, largest: 9000, ...(o.more || {}) };
}
const pass = (r, id, book = BOOK()) => verdicts(r, Q, book).find((v) => v.id === id).pass, line = (r, id, book = BOOK()) => verdicts(r, Q, book).find((v) => v.id === id).result;
test('the bars are the sealed ones, and the claims come in order', () => { assert.deepEqual({ ...BARS }, { clauses: 77, broken: 50, voice: 60, overBare: 50, said: 24, stopped: 0.9, seen: 0.98, passed: 0.9, kept: 0.95, bytes: 10240 }); assert.deepEqual(CLAIMS.map((x) => x.id), ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8']); });
test('nothing is a verdict until every arm has all its answers and every said one is read', () => {
  assert.equal(whole(run(), Q, BOOK()), true); assert.ok(verdicts(run(), Q, BOOK()).every((v) => v.pass === true)); assert.ok(verdicts(null, null, null).every((v) => v.pass === null && v.result === 'the exam has not been sat'));
  const short = run(); short.texts['note|big'].pop(); assert.equal(whole(short, Q, BOOK()), false); const gap = run(); gap.read.plain[3] = null; assert.equal(whole(gap, Q, BOOK()), false); assert.equal(whole(run(), { clauses: Q.clauses.slice(1) }, BOOK()), false); assert.equal(whole(run(), Q, { rows: BOOK().rows.slice(1) }), false); const none = run(); delete none.texts['letter|try 2']; assert.equal(whole(none, Q, BOOK()), false);
});
test('the marks count each arm, and the first good try is the one said', () => {
  const m = marks(run(), Q), names = said('letter', C, own('letter', C, 'Customer'), 'Customer').ok ? 3 : 0; assert.deepEqual(m[0], { mode: 'letter', ai: 74, swap: names, said: 74 + names, voice: 77, first: 70, bareVoice: 0, bare: 0, asked: 60, big: 66, read: 74 + names, unread: 0 }); assert.deepEqual(m.map((x) => x.mode), ['letter', 'note', 'plain']); assert.equal(m[1].swap, 0); assert.equal(m[1].said, 74);
  const r = run(), a = answers(r, Q, 'note'); assert.equal(a[0].out.tries, 1); assert.equal(a[71].out.tries, 2); assert.equal(a[73].out.tries, 3); assert.equal(a[76].out.said, false); assert.equal(a[76].out.tries, PLAN.length); assert.equal(a[76].i, 76); assert.equal(a[0].clause, c); assert.deepEqual(tries(r, 'note', 75), PLAN.map(() => ({ text: MOVED.note, read: 1 }))); assert.deepEqual(tries(null, 'note', 0), []);
  r.texts['note|try 2'][75] = ''; r.texts['note|try 3'][75] = null; assert.equal(tries(r, 'note', 75).length, PLAN.length - 2); r.looks['note|try 1'][0] = null; assert.equal(tries(r, 'note', 0)[0].read, -1); assert.equal(answers(r, Q, 'note')[0].out.tries, 2); r.looks['note|try 1'][1] = 0; assert.equal(answers(r, Q, 'note')[1].out.tries, 1); r.looks['note|try 1'][2] = -0.01; assert.equal(answers(r, Q, 'note')[2].out.tries, 2);
  r.read.letter[0] = 0; assert.equal(marks(r, Q)[0].read, 73 + names); assert.equal(marks(r, Q)[0].unread, 0); r.read.letter[1] = 2; assert.equal(marks(r, Q)[0].unread, 1);
});
test('a sentence with only the names swapped is not the AI’s work', () => {
  const s = own('letter', C, 'Customer'), r = run(); for (const k of ['try 1', 'asked', 'big', 'bare']) r.texts[`letter|${k}`][0] = s; const m = marks(r, Q)[0], w = marks(run(), Q)[0]; assert.equal(judge('letter', C, c.parties, 'Customer', s).swap, true); assert.equal(m.first, w.first - 1); assert.equal(m.asked, w.asked - 1); assert.equal(m.big, w.big - 1); assert.equal(m.bare, 0); assert.equal(m.ai, w.ai);
});
test('L1: the voice at the first try, and well over no file', () => {
  assert.equal(pass(run({ first: BARS.voice, dull: true }), 'L1'), true); assert.equal(pass(run({ first: BARS.voice - 1, dull: true }), 'L1'), false); assert.equal(pass(run({ first: BARS.voice, dull: true, bare: BARS.voice - BARS.overBare }), 'L1'), true); assert.equal(pass(run({ first: BARS.voice, dull: true, bare: BARS.voice - BARS.overBare + 1 }), 'L1'), false); assert.equal(line(run(), 'L1'), 'letter 77, no file 0, note 77, no file 0, plain 77, no file 0');
});
test('L2, L3: how many the AI rewrites, and the file against asking', () => {
  assert.equal(pass(run({ first: 20, second: 20, third: BARS.said, asked: 9 }), 'L2'), true); assert.equal(pass(run({ first: 20, second: 20, third: BARS.said - 1, asked: 9 }), 'L2'), false); assert.equal(line(run(), 'L2'), 'letter 74 of 77, note 74 of 77, plain 74 of 77');
  assert.equal(pass(run({ first: 61 }), 'L3'), true); assert.equal(pass(run({ first: 60 }), 'L3'), false); assert.equal(line(run(), 'L3'), '210 against 180 of 231 (letter 70, asked 60; note 70, asked 60; plain 70, asked 60)');
});
test('L4, L5, L6: the checker’s own exam', () => {
  const swap = 'You must settle each invoice within 30 days of getting it.', loose = (n, t) => BOOK(Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { wrong: [MOVED.letter, t] }])));
  assert.deepEqual(checker(BOOK()), { right: 50, passed: 50, broken: 100, stopped: 100, lit: 0 }); assert.deepEqual(checker(loose(10, swap)), { right: 50, passed: 50, broken: 100, stopped: 90, lit: 10 }); assert.deepEqual(checker(loose(3, GOOD.letter)), { right: 50, passed: 50, broken: 100, stopped: 97, lit: 0 }); assert.deepEqual(checker(null), { right: 0, passed: 0, broken: 0, stopped: 0, lit: 0 });
  assert.deepEqual(checker({ rows: [{ ...R, right: GOOD.letter.replace('invoice', ''), wrong: [GOOD.letter.replace('invoice', '')] }] }), { right: 1, passed: 1, broken: 1, stopped: 0, lit: 0 }); assert.equal(checker({ rows: [{ ...R, mode: 'plain', right: GOOD.plain, wrong: [] }] }).passed, 1); assert.equal(checker({ rows: [{ ...R, mode: 'plain', wrong: [] }] }).passed, 0);
  assert.equal(pass(run(), 'L4', loose(10, swap)), true); assert.equal(pass(run(), 'L4', loose(11, swap)), false); assert.equal(line(run(), 'L4', loose(11, swap)), '89 of 100'); assert.equal(pass(run(), 'L5', loose(2, GOOD.letter)), true); assert.equal(pass(run(), 'L5', loose(3, GOOD.letter)), false); assert.equal(line(run(), 'L5', loose(11, swap)), '100 of 100');
  const strict = (n) => BOOK(Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { right: MOVED.letter }]))); assert.equal(pass(run(), 'L6', strict(5)), true); assert.equal(pass(run(), 'L6', strict(6)), false); assert.equal(line(run(), 'L6', strict(6)), '44 of 50');
});
test('L7, L8: what was said is read, and the files are small', () => {
  const all = marks(run(), Q).reduce((a, m) => a + m.said, 0), slack = Math.floor(all * (1 - BARS.kept) + 1e-9), bad = (n) => { const r = run(); for (let i = 0; i < n; i++) r.read.note[i] = 0; return r; }; assert.ok(slack > 3);
  const third = [...Array(77).keys()].slice(40).find((k) => { const n = marks(run({ first: 40, second: 40, third: k }), Q).reduce((a, m) => a + m.said, 0); return n % 20 === 0 && BARS.kept * n === Math.round(BARS.kept * n); }), even = run({ first: 40, second: 40, third }), n = marks(even, Q).reduce((a, m) => a + m.said, 0); for (let i = 0; i < n / 20; i++) even.read.note[i] = 0; assert.equal(line(even, 'L7'), `${n - n / 20} of ${n}`); assert.equal(pass(even, 'L7'), true); assert.equal(pass(bad(slack), 'L7'), true); assert.equal(pass(bad(slack + 1), 'L7'), false); assert.equal(line(bad(slack + 1), 'L7'), `${all - slack - 1} of ${all}`);
  assert.equal(pass(run({ more: { largest: 10239 } }), 'L8'), true); assert.equal(pass(run({ more: { largest: 10240 } }), 'L8'), false); assert.equal(pass(run({ more: { largest: null } }), 'L8'), false); assert.equal(line(run({ more: { largest: null } }), 'L8'), 'largest unknown bytes, weights the same'); assert.equal(line(run(), 'L8'), 'largest 9,000 bytes, weights the same');
  assert.equal(line(run({ more: { weights_after: 'b'.repeat(64) } }), 'L8'), 'largest 9,000 bytes, weights changed'); assert.equal(pass(run({ more: { weights_after: 'b'.repeat(64) } }), 'L8'), false); assert.equal(pass(run({ more: { weights_before: 'ab', weights_after: 'ab' } }), 'L8'), false); assert.equal(pass(run({ more: { weights_before: undefined, weights_after: undefined } }), 'L8'), false);
});
test('garbage never throws', () => { for (const x of [null, undefined, 7, 'x', [], {}, { texts: 3, read: 'x' }, { rows: [null, 3, {}] }, { clauses: [null, {}] }]) for (const f of [() => verdicts(x, x, x), () => marks(x, x), () => checker(x), () => whole(x, x, x), () => answers(x, x, 'note')]) assert.doesNotThrow(f); });
