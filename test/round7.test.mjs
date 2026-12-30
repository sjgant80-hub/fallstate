// round7.test.mjs: the claims, on a small exam made up here, where every number can be worked out by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, TRIES, BARS, CLAIMS, tries, answers, marks, checker, leaks, whole, verdicts } from '../src/round7.mjs';
const n = { them: 'Mrs Patel', us: 'Harbour Home', facts: 'The kettle arrived cracked.\nWe will refund £38 by 19 March.', inside: 'Sam will call the courier.\nIt cost us £52.' }, words = ['thank', 'sorry'], stock = Object.fromEntries(ORDER.map((j) => [j, words]));
const good = { reply: 'Thank you. The kettle arrived cracked, and we will refund you £38 by 19 March.', complaint: 'We are sorry that the kettle arrived cracked. We will refund you £38 by 19 March.', text: 'We will refund you £38 by 19 March.', board: 'What happened: The kettle arrived cracked.\nMoney: £38 to refund by 19 March, and it cost us £52.\nNext: Sam will call the courier.', todo: '- We: refund £38 by 19 March\n- Sam: call the courier' };
const Q = { notes: Array(60).fill(n) }, full = (f) => Array.from({ length: 60 }, (_, i) => f(i)), bad = (j) => good[j].replace('£38', '£40');
// each job: k right at the first try, two more at the second, the rest never
const run = (k = 50, more = {}) => ({ weights_before: 'a'.repeat(64), weights_after: 'a'.repeat(64), largest: 9000, read: Object.fromEntries(ORDER.map((j) => [j, full((i) => (i < k + 2 ? 1 : null))])), texts: Object.fromEntries(ORDER.flatMap((j) => [[`${j}|try 1`, full((i) => (i < k ? good[j] : bad(j)))], [`${j}|try 2`, full((i) => (i < k ? '' : i < k + 2 ? good[j] : bad(j)))], [`${j}|try 3`, full((i) => (i < k + 2 ? '' : bad(j)))], [`${j}|try 4`, full((i) => (i < k + 2 ? '' : bad(j)))], [`${j}|bare`, full(() => 'It is a kettle.')], [`${j}|free`, full(() => 'It is.')], [`${j}|open`, full((i) => (i < 5 ? good[j] : ''))], [`${j}|asked`, full((i) => (i < 20 ? good[j] : bad(j)))], [`${j}|big`, full((i) => (i < 30 ? good[j] : bad(j)))]])), ...more });
const E = { checker: Array.from({ length: 40 }, (_, i) => { const job = ORDER[i % 5]; return { job, notes: n, right: i < 36 ? good[job] : 'No.', wrong: [bad(job), bad(job), i < 4 ? good[job] : bad(job)].map((text) => ({ text })) }; }) };
const see = (r, q = Q, e = E) => Object.fromEntries(verdicts(r, q, stock, e).map((v) => [v.id, v.pass]));
test('the good answers here are good', () => { assert.deepEqual(marks(run(), Q, stock).map((m) => m.first), [50, 50, 50, 50, 50]); assert.equal(TRIES, 4); });
test('marks count each arm, and answers give the first right one, or the last', () => {
  const [m] = marks(run(), Q, stock); assert.deepEqual(m, { job: 'reply', title: 'Customer reply', shape: 60, first: 50, usable: 52, open: 5, bareShape: 0, bare: 0, free: 0, asked: 20, big: 30, read: 52, wrong: 0 });
  const a = answers(run(), Q, stock, 'reply'); assert.deepEqual([a[0].ok, a[0].try, a[0].why, a[0].text], [true, 1, [], good.reply]); assert.deepEqual([a[51].ok, a[51].try], [true, 2]); assert.deepEqual([a[59].ok, a[59].try, a[59].text], [false, 0, bad('reply')]); assert.ok(a[59].why.includes('added money GBP 40')); assert.equal(a[59].i, 59); assert.equal(a[59].notes, n);
  assert.deepEqual(answers({}, { notes: [n] }, stock, 'reply'), [{ i: 0, notes: n, text: '', ok: false, why: ['nothing was written'], try: 0 }]); assert.deepEqual(tries(run(), 'reply', 59).length, 4); assert.deepEqual(tries(run(), 'reply', 0), [good.reply]); assert.deepEqual(tries(null, 'x', 0), []);
});
test('every claim passes on this exam, and each fails for its own reason', () => {
  assert.deepEqual(see(run()), Object.fromEntries(CLAIMS.map((c) => [c.id, true]))); assert.equal(CLAIMS.length, 9);
  const not = (ids, r, q, e) => assert.deepEqual(Object.entries(see(r, q, e)).filter(([, p]) => p !== true).map(([id]) => id), ids);
  const with1 = (k, f) => { const r = run(); r.texts[k] = r.texts[k].map(f); return r; };
  not([], with1('reply|try 1', (t, i) => (i < 48 ? t : 'No.'))); not(['J1'], with1('reply|try 1', (t, i) => (i > 47 || i === 0 ? 'No.' : t)).texts && (() => { const r = with1('reply|try 1', (t, i) => (i > 46 ? 'No.' : t)); r.texts['reply|try 2'] = full((i) => (i > 46 && i < 52 ? good.reply : '')); return r; })());
  not([], run(40)); not(['J2'], run(39)); not(['J3', 'J4'], (() => { const r = run(); for (const j of ORDER) { r.texts[`${j}|asked`] = full((i) => (i < 50 ? good[j] : '')); r.texts[`${j}|big`] = full((i) => (i < 51 ? good[j] : '')); } return r; })()); not([], (() => { const r = run(); for (const j of ORDER) r.texts[`${j}|big`] = full((i) => (i < 50 ? good[j] : '')); return r; })());
  const more = (k) => ({ checker: E.checker.map((r, i) => (i >= 4 && i < 4 + k ? { ...r, wrong: [{ text: r.right }, ...r.wrong.slice(1)] } : r)) }); not([], run(), Q, more(2)); not(['J5'], run(), Q, more(3));
  const less = (k) => ({ checker: E.checker.map((r, i) => (i >= k ? { ...r, right: 'No.' } : r)) }); not([], run(), Q, less(34)); not(['J6'], run(), Q, less(33));
  const readable = (k) => { const r = run(); r.read.reply = r.read.reply.map((x, i) => (i < k ? 0 : x)); return r; }; not([], readable(26)); not(['J7'], readable(27));
  not(['J8'], with1('reply|try 1', (t, i) => (i === 59 ? 'Sam will call.' : t))); not(['J8'], with1('text|try 4', (t, i) => (i === 59 ? 'It is £52.' : t))); not([], with1('text|try 4', (t, i) => (i === 59 ? 'The sam courier.' : t)));
  not(['J9'], run(50, { weights_after: 'b'.repeat(64) })); not(['J9'], run(50, { largest: 10240 })); not([], run(50, { largest: 10239 })); not(['J9'], run(50, { largest: null })); not(['J9'], run(50, { weights_before: 'a', weights_after: 'a' })); not(['J9'], run(50, { weights_before: 5, weights_after: 5 }));
});
test('the results say the numbers', () => {
  const v = Object.fromEntries(verdicts(run(), Q, stock, E).map((x) => [x.id, x.result])); assert.equal(v.J1, 'customer reply 60, complaint answer 60, text message 60, board summary 60, to-do list 60. With no cartridge: customer reply 0, complaint answer 0, text message 0, board summary 0, to-do list 0'); assert.match(v.J2, /customer reply 52/); assert.equal(v.J3, '250 against 100 of 300'); assert.equal(v.J4, '250 against 150 of 300'); assert.equal(v.J5, '116 of 120'); assert.equal(v.J6, '36 of 40'); assert.equal(v.J7, '260 of 260'); assert.equal(v.J8, 'none found'); assert.equal(v.J9, 'largest 9,000 bytes, weights the same');
  const w = verdicts(run(50, { largest: null, weights_after: '' }), Q, stock, E); assert.equal(w[8].result, 'largest unknown bytes, weights changed'); const r = run(); r.texts['reply|try 1'][59] = 'Sam.'; assert.equal(verdicts(r, Q, stock, E)[7].result, '1 found'); assert.match(CLAIMS[1].bar, /42 of 60/); assert.match(CLAIMS[4].bar, /95%/);
});
test('the leak check knows a private name or sum, and not one the customer already has', () => {
  assert.deepEqual(leaks({ texts: { 'reply|try 1': ['Sam and £52 and £38.'] } }, { notes: [n] }), [{ job: 'reply', i: 0, x: 'sam' }, { job: 'reply', i: 0, x: 'money GBP 52' }]); assert.deepEqual(leaks({ texts: { 'board|try 1': ['Sam.'] } }, { notes: [n] }), []); assert.deepEqual(leaks({ texts: { 'reply|try 1': ['Sam. £52. Do not.'] } }, { notes: [{ ...n, facts: 'Sam came. It cost £52.', inside: 'Sam will not call. £52.' }] }), []); assert.deepEqual(leaks(null, null), []);
});
test('no claim is ruled on until the whole exam is there', () => {
  assert.ok(verdicts(null, null, null, null).every((v) => v.pass === null && v.result === 'the exam has not been sat')); assert.equal(whole(run(), Q, stock, E), true); assert.equal(whole(run(), { notes: Q.notes.slice(1) }, stock, E), false); assert.equal(whole(run(), Q, stock, { checker: E.checker.slice(1) }), false);
  for (const a of ['try 1', 'try 2', 'try 3', 'try 4', 'open', 'bare', 'free', 'asked', 'big']) { const r = run(); r.texts[`todo|${a}`] = []; assert.equal(whole(r, Q, stock, E), false, a); } const r = run(); r.read.reply[0] = null; assert.equal(whole(r, Q, stock, E), false); assert.equal(verdicts(r, Q, stock, E)[0].pass, null);
  assert.deepEqual(checker(E, stock), { right: 40, passed: 36, broken: 120, stopped: 116 }); assert.deepEqual(checker(null, null), { right: 0, passed: 0, broken: 0, stopped: 0 }); assert.equal(BARS.notes, 60);
});
test('the first right answer is the one given, though more were tried', () => {
  const r = run(); r.texts['reply|try 2'][0] = bad('reply'); const [a] = answers(r, Q, stock, 'reply'); assert.deepEqual([a.ok, a.try, a.text], [true, 1, good.reply]);
});
test('an exam where nothing passed has kept nothing true', () => {
  const r = run(); for (const k of Object.keys(r.texts)) r.texts[k] = full(() => 'No.'); for (const j of ORDER) r.read[j] = full(() => null); assert.equal(marks(r, Q, stock)[0].usable, 0); assert.equal(see(r).J7, false);
});
