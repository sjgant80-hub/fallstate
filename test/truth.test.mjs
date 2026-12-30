// truth.test.mjs: a word that is not in the notes stops the answer, and so does a right word in the wrong place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMALL, root, near, content, strange, acts, sides, moods, clauses, weigh } from '../src/truth.mjs';
const N = 'Order 4417 arrived on 12 March with a cracked kettle.\nWe will refund £38 by 19 March.\nMrs Patel does not need to send the kettle back.', at = { source: N, stock: ['thank', 'sorry'], need: N, us: 'Harbour Home', them: 'Mrs Patel' };
const why = (text, more = {}) => weigh({ ...at, need: '', ...more, text }).why;
test('a word keeps its root through its endings', () => {
  for (const [a, b] of [['refunded', 'refund'], ['refunds', 'refund'], ['stopping', 'stop'], ['calling', 'call'], ['passes', 'pass'], ['glass', 'glass'], ['tries', 'try'], ['tried', 'try'], ['pays', 'paid'], ['carried', 'carry'], ['quickly', 'quick'], ['shipment', 'ship'], ['paid', 'pay'], ['broke', 'broken'], ['Sent', 'send'], ['replacements', 'replace'], ['paving', 'pave'], ['leaves', 'left'], ['settling', 'settle'], ['Patel’s', 'patel'], ["shop's", 'shop']]) assert.equal(root(a), root(b), `${a} ${b}`);
  for (const [a, b] of [['red', 'read'], ['ring', 'r'], ['king', 'kin'], ['bed', 'be'], ['kettle', 'toaster'], ['less', 'les']]) assert.notEqual(root(a), root(b), `${a} ${b}`);
  assert.equal(root('constructor'), 'constructor'); assert.equal(root(null), ''); assert.equal(root('ring'), 'ring'); assert.equal(root('sing'), 'sing');
});
test('near is the same word, a pair on the list, or one word grown from another', () => {
  for (const [a, b] of [['refund', 'repay'], ['call', 'phone'], ['kettle', 'kettle'], ['begin', 'start'], ['collection', 'collect'], ['cancellation', 'cancel']]) assert.ok(near(root(a), root(b)), `${a} ${b}`);
  assert.equal(near('abcde', 'abcdefgh'), true); assert.equal(near('abcdefgh', 'abcde'), true); assert.equal(near('abcde', 'abcdefghi'), false); assert.equal(near('abcd', 'abcde'), false); assert.equal(near('abcde', 'xabcde'), false);
  assert.equal(near('refund', 'call'), false); assert.equal(near('zzz', 'yyy'), false); assert.equal(near('refund', 'zzz'), false);
});
test('content leaves out the small words, the counts and single letters, and says where each word is', () => {
  assert.deepEqual(content('We will refund the kettle’s twenty pounds').map((x) => [x.w, x.at, x.end]), [['refund', 8, 14], ['kettle', 19, 25]]);
  assert.deepEqual(content("They don't x café"), [{ w: 'café', at: 13, end: 17, root: 'café' }]); assert.deepEqual(content(null), []); assert.ok(SMALL.has('would') && !SMALL.has('refund'));
});
test('strange finds the words of the answer the notes do not have', () => {
  assert.deepEqual(strange(N, 'We will repay you for the toaster.', []), [[26, 33]]); assert.deepEqual(strange(N, 'Thank you for the kettles.', ['thank']), []); assert.deepEqual(strange(N, 'Thank you.', null), [[0, 5]]);
});
test('acts reads who does what, and whether it is done', () => {
  const see = (t) => acts(t, 'Harbour Home', 'Mrs Patel').map((a) => `${a.who || '-'} ${a.word} ${a.when || '-'}`);
  assert.deepEqual(see('We will refund it.'), ['us refund todo']); assert.deepEqual(see('We have refunded it.'), ['us refunded done']); assert.deepEqual(see('We refunded it.'), ['us refunded done']); assert.deepEqual(see('We’ll refund it.'), ['us refund todo']);
  assert.deepEqual(see('You must return it.'), ['them return todo']); assert.deepEqual(see('Patel returned it.'), ['them returned done']); assert.deepEqual(see('The customer called.'), ['them called done']); assert.deepEqual(see('Harbour refunds it.'), ['us refunds -']);
  assert.deepEqual(see('She will call.'), ['- call todo']); assert.deepEqual(see('It was refunded.'), ['- refunded done']); assert.deepEqual(see('Then Sam will call them.'), ['sam call todo']); assert.deepEqual(see('- Sam: call them'), ['sam call todo']); assert.deepEqual(see('Sam broke it.'), ['sam broke done']);
  assert.deepEqual(see('We is it.'), []); assert.deepEqual(see('We sent it.'), ['us sent done']); assert.deepEqual(see('I left.'), ['us left done']); assert.deepEqual(see('It leaves.'), ['- leaves -']); assert.deepEqual(acts(null, null, null), []); assert.deepEqual(acts('Dr Shaw paid (a+b', '(', '*').map((a) => a.who), ['shaw']);
  assert.deepEqual(see('You will be refunded.'), ['- refunded todo']); assert.deepEqual(see('We will then also refund it.'), ['us refund todo']);
});
test('sides reads what stands before a date', () => {
  const see = (t) => [...sides(t)].map(([k, s]) => `${k}: ${[...s]}`);
  assert.deepEqual(see('by 19 March'), ['number 19: by']); assert.deepEqual(see('on Friday 9 May, and at 9am'), ['number 9: on', 'time 9:00: on']); assert.deepEqual(see('after Friday'), ['day friday: after']); assert.deepEqual(see('before 3 May or from 3 May'), ['number 3: by,after']);
  assert.deepEqual(see('in the box'), []); assert.deepEqual(see(null), []); assert.deepEqual(see('within the 5 days'), ['number 5: by']); assert.deepEqual(see('no later than 3 May'), ['number 3: by']);
});
test('moods tells certain from possible', () => {
  const see = (t) => moods(t).map((m) => `${m.word} ${m.mood}`);
  assert.deepEqual(see('It will take a week and may then cost more. You can not keep it. We’ll call. He has to be told.'), ['take sure', 'cost maybe', 'keep maybe', 'call sure', 'told sure']); assert.deepEqual(see('It may take, it will take.'), ['take maybe', 'take sure']); assert.deepEqual(see('On 6 May because'), []); assert.deepEqual(see(null), []);
});
test('certain and possible are not swapped, nor is an if or an only dropped', () => {
  const s = 'The money can take five days.\nWe will call.'; assert.deepEqual(why('The money will take five days.', { source: s }), ['sure: take']); assert.deepEqual(why('We may call.', { source: s }), ['maybe: call']); assert.deepEqual(why('The money may take five days.', { source: s }), []);
  assert.deepEqual(why('We will refund it.', { need: 'We will refund it if the kettle breaks.' }), ['lost “if”']); assert.deepEqual(why('We will refund it unless the kettle arrived.'), ['added “if”']); assert.deepEqual(why('We will refund it.', { need: 'We only refund it.' }), ['lost “only”']); assert.deepEqual(why('We only refund it.', { stock: ['only'] }), ['added “only”']);
});
test('two sums, or two dates, that change places are seen', () => {
  const s = 'The repair costs £80 and the part costs £25.\nThe kettle comes on 3 May, and the lid comes on 9 May.', stock = [];
  assert.deepEqual(clauses('The repair, 1,200 screws, costs £80 and so on.').map((c) => c.f), [['number 1200'], ['money GBP 80']]); assert.deepEqual(why('The repair costs £80 and the part costs £25.', { source: s }), []); assert.deepEqual(why('The repair costs £25 and the part costs £80.', { source: s }), ['moved money GBP 25', 'moved money GBP 80']);
  assert.deepEqual(why('The lid comes on 3 May, and the kettle comes on 9 May.', { source: s }), ['moved number 3', 'moved number 9']); assert.deepEqual(why('It costs £25.', { source: s }), []); assert.deepEqual(why('The repair costs £80, the part £25.', { source: s, stock }), []);
});
test('an answer true to its notes goes through', () => {
  for (const t of ['Thank you. Order 4417 arrived on 12 March with a cracked kettle. We will refund you £38 by 19 March, and you do not need to send the kettle back.', 'Sorry. Your kettle arrived cracked on 12 March, order 4417. We will repay £38 by 19 March. You do not need to post the kettle back.']) assert.deepEqual(weigh({ ...at, text: t }), { ok: true, why: [], lit: [] }, t);
});
test('and one that is not is stopped, with the reason', () => {
  assert.deepEqual(why('We will refund £38 with a voucher.'), ['“voucher” is not in your notes']); assert.deepEqual(weigh({ ...at, need: '', text: 'A voucher.' }).lit, [[2, 9]]); assert.deepEqual(why('A voucher or voucher.'), ['“voucher” is not in your notes']);
  assert.deepEqual(why('We will refund £40.'), ['added money GBP 40']); assert.deepEqual(why('We will refund £38 on 19 March.'), ['on, not by: number 19']); assert.deepEqual(why('We have refunded £38.'), ['when: refunded']); assert.deepEqual(why('You will refund £38.'), ['who: refund']);
  assert.deepEqual(why('The kettle does not arrive.', { source: 'The kettle will arrive.' }), ['added not']); assert.deepEqual(why('The kettle back.', { need: 'The kettle did not go back.' }), ['lost not']); assert.deepEqual(why('The kettle back.', { need: 'The kettle did not go back.', keepsNot: false }), []);
  assert.deepEqual(why('We will refund it.', { need: 'We will refund £38.' }), ['lost money GBP 38']); assert.deepEqual(why('The cracked kettle cost £38.', { source: 'The kettle cracked.\nWe will refund £38.', stock: ['cost'] }), ['moved money GBP 38']); assert.deepEqual(why('It is £38.'), []);
  assert.deepEqual(weigh({ ...at, text: ' ' }), { ok: false, why: ['nothing was written'], lit: [] }); assert.deepEqual(weigh(), { ok: false, why: ['nothing was written'], lit: [] });
});
test('who does it is only called wrong when the notes say who', () => {
  const s = 'Sam will call the courier.\nThe van was booked.'; assert.deepEqual(why('We will call the courier.', { source: s }), []); assert.deepEqual(why('You will call the courier.', { source: s }), ['who: call']); assert.deepEqual(why('Leah will call the courier.', { source: `${s}\nLeah is here.` }), ['who: call']);
  assert.deepEqual(why('We booked the van.', { source: s }), []); assert.deepEqual(why('We will call.', { source: 'Mrs Patel will call.' }), ['who: call']); assert.deepEqual(why('We will call.', { source: 'Mrs Patel will call.\nSam called.' }), []); assert.deepEqual(why('It will be called.', { source: s }), []);
  assert.deepEqual(why('Sam called the courier.', { source: 'Sam will call the courier.\nSam called the van.' }), []);
});
test('garbage never throws', () => { for (const x of [null, undefined, 7, {}, [], '((', '\u0000', 'a '.repeat(50)]) assert.doesNotThrow(() => { weigh({ source: x, text: x, stock: x, need: x, us: x, them: x }); strange(x, x, x); acts(x, x, x); sides(x); }); });
test('a short word is not cut to nothing much', () => { for (const w of ['used', 'shed', 'owing']) assert.equal(root(w), w); assert.equal(root('try'), root('tries')); });
test('a figure is held against others of its own kind only', () => {
  const s = 'The repair cost £45.\nThe kettle arrived on 3 May.', see = (text) => weigh({ source: s, text, need: '' }).why.filter((w) => w.startsWith('moved'));
  assert.deepEqual(see('The kettle arrived cost £45.'), []); assert.deepEqual(weigh({ source: `${s}\nThe kettle courier cost £9.`, text: 'The kettle courier cost £45.', need: '' }).why, ['moved money GBP 45']);
});
test('a 2-hour wait is a 2 hour wait', () => {
  const see = (source, text) => weigh({ source, text, need: source }).why; for (const u of ['minute', 'hour', 'day', 'week', 'month', 'year']) { assert.deepEqual(see(`We offer a 2-${u} stay.`, `We offer a 2 ${u} stay.`), [], u); assert.deepEqual(see(`We offer a 2 ${u} stay.`, `We offer a 2-${u} stay.`), [], u); }
  assert.notDeepEqual(see('We offer a 2-hour stay.', 'We offer a 3 hour stay.'), []); assert.notDeepEqual(see('We offer a 2-hour stay.', 'We offer a 2 day stay.'), []);
});
test('a figure stays with its own thing, and what was asked is not promised', () => {
  const at = (source, text, more = {}) => weigh({ source, text, need: '', them: 'Ann Patel', us: 'Harbour Home', stock: ['gift', 'part'], ...more }).why;
  const s = 'We are sorry for the delay and offer a 10% discount on the next job.'; assert.deepEqual(at(s, 'The delay was 10%.'), ['moved percent 10']); assert.deepEqual(at(s, 'We offer a 10% discount for the delay.'), []); assert.deepEqual(at('The part is 10% of the job.', 'The job is 10%.'), []); assert.deepEqual(at('We give 10% credit and 20% discount.', 'We give 10% and a discount of 20%.'), ['moved percent 10']);
  assert.deepEqual(at('The proofs will be ready in 3 days.', 'The proofs and 3 days will be ready.'), ['moved 3 days will']); assert.deepEqual(at('It is fine that 3 days will pass.', 'We say 3 days will pass.').filter((x) => /days/.test(x)), []);
  const q = 'Ann asked if the lids would arrive by 13 June. We will call on 3 May.'; assert.deepEqual(at(q, 'We will bring the lids by 13 June.', { stock: ['bring'] }), ['lost “if”: month june', 'lost “if”: number 13']); assert.deepEqual(at(q, 'You asked about the lids by 13 June.'), []); assert.deepEqual(at(q, 'We will call on 3 May.'), []); assert.deepEqual(at(`${q} The lids arrive by 13 June.`, 'The lids arrive by 13 June.'), []);
  assert.deepEqual(at('Ann asked about the slot on 9 May.', 'The slot is on 9 May.'), ['lost “if”: month may', 'lost “if”: number 9']);
});
test('what the customer has is not what we have', () => {
  const at = (source, text, she = '') => weigh({ source, text, need: '', them: 'Mrs Ann Patel', us: 'Harbour Home', stock: [], she }).why.filter((x) => /^who/.test(x));
  assert.deepEqual(at('Ann has a question about the pot.', 'We have a question about the pot.'), ['who: have question']); assert.deepEqual(at('Ann has a question.', "We've a question."), ['who: have question']); assert.deepEqual(at('Ann has a question.', 'You have a question.'), []);
  assert.deepEqual(at('She has a question.', 'We have a question.'), []); assert.deepEqual(at('She has a question.', 'We have a question.', 'them'), ['who: have question']); assert.deepEqual(at('Ann has a question. We have a question too.', 'We have a question.'), []);
  assert.deepEqual(at('Ann wants a refund.', 'We have refunded it.'), []); assert.deepEqual(at('Ann has a lid that was sent.', 'We have sent a lid.'), []); assert.deepEqual(at('The shop has a lid.', 'We have a lid.'), []); assert.deepEqual(at('Mrs Smith has a lid.', 'We have a lid.'), []); assert.deepEqual(weigh({ source: 'Dr Smith has a lid.', text: 'We have a lid.', them: 'Dr Patel', stock: [] }).why, []);
  assert.deepEqual(at('She has not received the album.', 'We received the album.'), []); assert.deepEqual(at('She received the album.', 'We received the album.', 'them'), ['who: received']);
});

test('what did not happen, what only can happen, and whose it is', () => {
  const say = (source, text, them = 'Sarah Johnson') => weigh({ source, text, stock: ['thank'], us: 'Bright Shine', them }).why.join('; ');
  const album = 'Sarah paid us £150 for the album on 15 March. She has not yet received the album.';
  assert.match(say(album, "You paid £150 for the album. We've received it on 15 March."), /lost not: received/);
  assert.doesNotMatch(say(album, 'You paid £150 for the album on 15 March and you have not received it.'), /lost not/);
  assert.doesNotMatch(say(album + ' We received the money.', 'We received £150 for the album on 15 March.'), /lost not/);
  assert.doesNotMatch(say('The drawer did not reach Sarah. Mike will send it.', 'Mike will send Sarah the drawer.'), /lost not: sarah/);
  assert.doesNotMatch(say('The studio is open on 22 July, no added cost.', 'We will open on 22 July.'), /lost not/);
  for (const no of ['We never booked it.', 'We cannot book it.', "We don't book it.", 'We don’t book it.']) assert.match(say(no, 'We booked it.'), /lost not: booked/, no);
  assert.match(say('We can confirm the change by 12 July.', 'We confirm the change by 12 July.'), /sure: confirm/);
  assert.match(say('We can confirm the change by 12 July.', 'We confirmed the change by 12 July.'), /sure: confirmed/);
  assert.doesNotMatch(say('We can confirm the change by 12 July.', 'We can confirm the change by 12 July.'), /sure/);
  assert.doesNotMatch(say('We can confirm the change. We will confirm it by 12 July.', 'We confirm the change by 12 July.'), /sure/);
  assert.doesNotMatch(say('Mike can call. The change can wait.', 'The change is waiting. Mike: call.'), /sure/);
  assert.doesNotMatch(say('Mike can call. We sent the change.', 'We sent the change.'), /sure/); assert.doesNotMatch(say('We can confirm the change.', 'The change: confirm it.'), /sure/);
  assert.match(say('A discount on her next booking.', 'We: a discount on our next booking'), /who: our book/);
  assert.match(say('A discount on his booking.', 'A discount on our booking'), /who: our book/); assert.match(say('A discount on your last booking.', 'A discount on our booking'), /who: our book/); assert.match(say('A discount on their own booking.', 'A discount on our new booking'), /who: our book/);
  assert.doesNotMatch(say('A discount on her next booking.', 'A discount on her next booking'), /who/);
  assert.doesNotMatch(say('A discount on her booking. It is in our first booking.', 'A discount on our booking'), /who/);
  assert.doesNotMatch(say('A discount on the booking.', 'A discount on our booking'), /who/);
});
