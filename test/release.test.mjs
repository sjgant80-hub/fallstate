// release.test.mjs: the first good try is said, a bad one never is, and the record can be checked by anyone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAN, FAR, VERSION, name, alike, judge, bones, remind, release, receipt, again } from '../src/release.mjs';
const C = 'The Customer shall pay each invoice within thirty days of receipt.', P = ['Supplier', 'Customer'], GOOD = 'You must pay each invoice within 30 days of getting it.';
test('the plan of tries is fixed: a strength and two nudges each, and the exam used this one', () => { assert.deepEqual(JSON.parse(readFileSync(new URL('../data/choice-6.json', import.meta.url), 'utf8')).plan, PLAN); assert.ok(PLAN.length > 1 && PLAN.every((p) => p.length === 3 && p[0] > 0.5 && p[0] <= 1.2 && p[1] >= 0 && p[2] >= 0)); });
test('a fact is named the way a person says it', () => {
  for (const [f, w] of [['money GBP 4.95', '£4.95'], ['money EUR 89', '€89'], ['money USD 5', '$5'], ['percent 5', '5%'], ['number 30', '30'], ['number 5 working day', '5 working days'], ['number 2 times', '2 times'], ['day monday', 'Monday'], ['month may', 'May'], ['time 14:00', '14:00'], ['address a@b.c', 'a@b.c'], ['reference AB1', 'AB1'], ['condition', 'a condition (if, unless, until)'], ['customer must not', '“customer must not”'], ['before', '“before”'], ['at most', 'a limit (within, no more than)'], ['at least', 'a minimum (at least)'], ['more than', '“more than”'], ['not', 'the word “not”'], ['toString', '“toString”']]) assert.equal(name(f), w);
});
test('the reason is the fact that moved, before any matter of style', () => {
  const why = (t, m = 'letter', c = C, y = 'Customer') => { const { swap, ...r } = judge(m, c, P, y, t); assert.equal(typeof swap, 'boolean'); return r; };
  assert.deepEqual(why(GOOD), { ok: true, seen: 3, why: '' }); assert.deepEqual(why('You must pay each invoice within 60 days'), { ok: false, seen: 3, why: 'it lost 30 days' }); assert.deepEqual(why(`${GOOD} It costs £5.`), { ok: false, seen: 3, why: 'it added £5' }); assert.deepEqual(why('The Customer must pay within 30 days of getting it.'), { ok: false, seen: 3, why: 'the client is not called you' });
  assert.deepEqual(why('You may pay within 30 days.'), { ok: false, seen: 3, why: 'it lost “customer must”' }); assert.deepEqual(why('- Customer must pay within 30 days of receipt', 'note'), { ok: true, seen: 3, why: '' }); assert.equal(why('You must pay within 30 days.', 'plain').ok, false);
  assert.deepEqual(why('Fine.', 'plain', 'All is well.', ''), { ok: false, seen: 0, why: 'there is no fact in this clause the checker can read, so it vouches for nothing' });
});
test('how alike two texts are, and what counts as only swapping the names', () => {
  assert.equal(alike('a b c d', 'A, b x d!'), 0.75); assert.equal(alike('a b', 'c d'), 0); assert.equal(alike('a b c', 'c a b'), 2 / 3); assert.equal(alike('a a', 'a'), 2 / 3); assert.equal(alike('', ''), 1); assert.equal(alike('a', ''), 0); assert.equal(alike(null, 7), 1);
  assert.equal(judge('letter', C, P, 'Customer', 'You must pay each invoice within thirty days of receipt.').swap, true); assert.equal(judge('letter', C, P, 'Customer', GOOD).swap, false);
  const ten = 'The Customer must pay one two three four five six.', nine = ten.replace('six', 'red'); assert.equal(alike(ten, nine), 0.9); assert.equal(judge('plain', ten, P, '', nine).swap, false); assert.equal(judge('plain', ten.replace('one', 'one zero'), P, '', nine.replace('one', 'one zero')).swap, true);
});
test('the first good rewrite is said, then the swap, and when neither will do the clause itself is shown', () => {
  assert.deepEqual(release('letter', C, P, 'Customer', ['Pay.', ` ${GOOD} `, 'x']), { said: true, by: 'ai', text: GOOD, tries: 2, seen: 3, why: ['it lost a limit (within, no more than), “customer must”, 30 days'], read: null });
  const swap = 'You must pay each invoice within thirty days of receipt.'; assert.deepEqual(release('letter', ` ${C} `, P, 'Customer', [swap, 'You may pay within 30 days.']), { said: true, by: 'swap', text: swap, tries: 2, seen: 3, why: ['it only swapped the names', 'it lost “customer must”'], read: null });
  assert.deepEqual(release('note', ` ${C} `, P, 'Customer', ['Customer may pay within 30 days.', null]), { said: false, by: '', text: C, tries: 2, seen: 3, why: ['it lost “customer must”', 'it lost a limit (within, no more than), “customer must”, 30 days'], read: null });
  for (const x of [null, []]) assert.deepEqual(release('letter', C, P, 'Customer', x), { said: false, by: '', text: C, tries: 0, seen: 0, why: [], read: null }); assert.deepEqual(release(null, null, null, null, null), { said: false, by: '', text: '', tries: 0, seen: 0, why: [], read: null });
});
test('with a reader, a rewrite must also read as the same thing', () => {
  const r = (read, bar) => release('letter', C, P, 'Customer', [{ text: GOOD, read }], bar); assert.deepEqual([r(0.5, 0.5).by, r(0.5, 0.5).read], ['ai', 0.5]); assert.deepEqual([r(0.49, 0.5).by, r(0.49, 0.5).why, r(0.49, 0.5).read], ['swap', ['on a second reading it may not say the same thing'], null]); assert.equal(r(undefined, 0).by, 'swap'); assert.equal(r(undefined, null).by, 'ai'); assert.equal(release('letter', C, P, 'Customer', [GOOD], 0).by, 'swap'); assert.equal(receipt({ out: r(0.5, 0.5) }).read, 0.5); assert.equal(release('letter', C, P, 'Customer', [null, {}], 0).tries, 2);
});
test('the bones are the fewest words that keep every fact', () => {
  assert.equal(bones('letter', C, P, 'Customer'), 'you must within thirty days of'); assert.equal(bones('note', C, P, 'Customer'), 'Customer must within thirty days of'); assert.equal(bones('plain', 'The Supplier shall not charge more than £5.', P, ''), 'Supplier must not charge more than £5'); assert.equal(bones(null, null, null, null), '');
});
test('the record is checked again from the record alone', () => {
  const out = release('letter', C, P, 'Customer', [GOOD]), r = receipt({ clause: C, cite: ' p3 line 4 ', parties: P, you: 'Customer', mode: 'letter', file: 'abc', brain: 'def', out });
  assert.deepEqual(r, { v: VERSION, clause: C, cite: 'p3 line 4', parties: P, you: 'Customer', mode: 'letter', file: 'abc', brain: 'def', said: true, by: 'ai', text: GOOD, tries: 1, facts: ['at most', 'customer must', 'number 30 day'], why: [], read: null });
  assert.deepEqual(again(r), { ok: true, why: '3 facts checked again, none moved' }); assert.deepEqual(again({ ...r, text: GOOD.replace('30', '60') }), { ok: false, why: 'it lost 30 days' }); assert.deepEqual(again({ ...r, clause: 'The Customer shall pay.', text: 'You must pay.' }), { ok: true, why: '1 fact checked again, none moved' });
  const held = receipt({ clause: C, parties: P, you: 'Customer', mode: 'note', out: release('note', C, P, 'Customer', ['No.']) }); assert.equal(held.said, false); assert.equal(held.why.length, 1); assert.deepEqual(again(held), { ok: true, why: 'held back: it shows the clause as approved' }); assert.deepEqual(again({ ...held, text: 'You owe nothing.' }), { ok: false, why: 'it was held back, and what it shows is not the clause' }); assert.equal(again({ ...held, text: '', clause: '' }).ok, false);
  for (const x of [null, 7, 'x', {}, [], { ...r, v: 'other' }]) assert.deepEqual(again(x), { ok: false, why: 'this is not an answer’s record' }); assert.deepEqual(receipt(), { v: VERSION, clause: '', cite: '', parties: [], you: '', mode: '', file: '', brain: '', said: false, by: '', text: '', tries: 0, facts: [], why: [], read: null });
});
test('it may not wander, and may not leave half the clause out', () => {
  assert.deepEqual({ ...FAR }, { fresh: 3, gone: 0.5, alike: 0.9 }); const B = 'The Customer shall pay for red paint, blue glue and green string.', j = (text, m = 'plain') => judge(m, B, P, '', text);
  assert.equal(j('The Customer must pay for red paint, blue glue and green string, cups, plates and forks.').ok, true); assert.deepEqual(j('The Customer must pay for red paint, blue glue and green string, cups, plates, spoons and forks.'), { ok: false, seen: 1, swap: false, why: 'it wandered: too many words the clause does not have' });
  assert.equal(j('The Customer must pay for red paint and glue.').ok, true); assert.deepEqual(j('The Customer must pay for red paint.'), { ok: false, seen: 1, swap: false, why: 'it left too much of the clause out' });
  assert.equal(judge('letter', 'The Customer shall pay.', P, 'Customer', 'You must pay.').ok, true);
  assert.equal(judge('plain', 'The Customer must send brown paper boxes.', P, '', 'The Customer must send boxes.').ok, true); assert.equal(judge('plain', 'The Customer must send large brown paper boxes.', P, '', 'The Customer must send boxes.').why, 'it left too much of the clause out');   // half may go, and not a word more
});
test('it is told the piece of the clause that held what it lost', () => {
  const B = 'The Customer may cancel on seven days’ written notice; if the Supplier agrees, the Customer shall pay £5 before June.', r = (text, m = 'note', b = B) => remind(m, b, P, 'Customer', text);
  assert.equal(r('Customer may cancel on 7 days’ written notice if Supplier agrees. Customer must pay before June.'), 'Keep these in: "the Customer must pay £5".'); assert.equal(r('Customer may cancel. Customer must pay £5 before June.', 'letter').startsWith('Keep these in: "'), true); assert.equal(remind('letter', C, P, 'Customer', 'You must pay each invoice within thirty days of receipt.'), 'Say it in your own words.'); assert.equal(remind('letter', C, P, 'Customer', C.replace('shall', 'must')), '');
  assert.equal(r('You may cancel on 7 days’ written notice if the Supplier agrees. You must pay before June.', 'letter'), 'Keep these in: "you must pay £5".'); assert.equal(r('Pay £5 after June.', 'note', 'Pay £5 before June.'), 'Keep these in: "before June".'); assert.equal(r('Pay £5 before June.', 'note', 'Pay £5 after June.'), 'Keep these in: "after June".');
  assert.equal(r('Nothing.', 'note', 'Pay £5 above it.'), 'Keep these in: "Pay £5 above it".'); assert.equal(r('Pay £5 below it.', 'note', 'Pay £5 above it.'), 'Keep these in: "Pay £5 above it.".'); assert.equal(remind(null, null, null, null, null), '');
  const D = 'The Customer shall pay for red paint, blue glue and green string.', d = (text) => remind('plain', D, P, '', text); assert.equal(d('The Customer must pay for red paint, blue glue and green string, cups, plates, spoons and forks.'), 'Add nothing.'); assert.equal(d('The Customer must pay for red paint.'), 'Leave nothing out.'); assert.equal(d('The Customer must pay for red paint and glue.'), ''); assert.equal(d('- Customer must pay for red paint, blue glue and green string'), '');
});
