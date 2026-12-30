// jobs.test.mjs: is it that kind of thing, and does each job get only what it may see?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, LABELS, lines, source, ask, need, shaped, undone, judge, fence, nudge, remind, carry, dress, tidy } from '../src/jobs.mjs';
const n = { them: 'Mrs Patel', us: 'Harbour Home', facts: 'Order 4417 arrived on 12 March with a cracked kettle.\n- We will refund £38 by 19 March.\nMrs Patel does not need to send the kettle back.', inside: 'The courier dropped the parcel, and it cost us £52.\nSam will call the courier by 14 March.' };
const R = 'Thank you for telling us. Order 4417 arrived on 12 March with a cracked kettle. We will refund you £38 by 19 March, and you do not need to send the kettle back.', C = R.replace('Thank you for telling us. Order', 'We are sorry that order');
const T = 'We will refund you £38 by 19 March. You do not need to send the kettle back.', B = 'What happened: The courier dropped the parcel, and a kettle arrived cracked on 12 March.\nMoney: £38 to refund by 19 March, and it cost us £52.\nNext: Sam will call the courier by 14 March.', D = '- We: refund £38 by 19 March\n- Sam: call the courier by 14 March';
const stock = ['thank', 'sorry', 'tell'], good = { reply: R, complaint: C, text: T, board: B, todo: D };
const why = (job, text) => shaped(job, text, n).why, big = 'We will call you. ';
test('a right answer to each job passes', () => { for (const [j, t] of Object.entries(good)) assert.deepEqual([judge(j, n, t, stock).ok, judge(j, n, t, stock).why], [true, []], j); assert.deepEqual(Object.keys(good), ['reply', 'complaint', 'text', 'board', 'todo'].filter((j) => JOBS[j])); });
test('a job for a customer is never given the private lines', () => {
  for (const j of ['reply', 'complaint', 'text']) { assert.ok(!source(j, n).includes('52')); assert.ok(!ask(j, n).includes('For us only')); assert.ok(!fence(j, n, stock).includes('Sam')); }
  for (const j of ['board', 'todo']) { assert.ok(source(j, n).includes('£52')); assert.ok(fence(j, n, stock).includes('Sam')); }
  assert.equal(ask('board', n), 'Customer: Mrs Patel\nWe are: Harbour Home\nFacts:\n- Order 4417 arrived on 12 March with a cracked kettle.\n- We will refund £38 by 19 March.\n- Mrs Patel does not need to send the kettle back.\nFor us only:\n- The courier dropped the parcel, and it cost us £52.\n- Sam will call the courier by 14 March.');
  assert.equal(ask('reply', { facts: 'x' }), 'Customer: not named\nWe are: not named\nFacts:\n- x'); assert.ok(!ask('board', { facts: 'x', inside: ' ' }).includes('only')); assert.ok(!ask('nothing', n).includes('only')); assert.equal(source('nothing', n), ''); assert.equal(source('toString', n), '');
  assert.deepEqual(lines('• a\n\n * b \n-c'), ['a', 'b', 'c']); assert.deepEqual(lines(5), []);
});
test('what has to arrive depends on the job', () => {
  assert.equal(need('reply', n), 'Order 4417 arrived on 12 March with a cracked kettle.\nWe will refund £38 by 19 March.\nMrs Patel does not need to send the kettle back.');
  assert.equal(need('text', n), 'We will refund £38 by 19 March.\nMrs Patel does not need to send the kettle back.'); assert.equal(need('todo', n), 'We will refund £38 by 19 March.\nSam will call the courier by 14 March.');
  assert.ok(!need('board', n).includes('4417') && need('board', n).includes('£52')); assert.ok(need('complaint', n).includes('4417'));
  const m = { facts: 'He came on 6 May.\nIt will cost £5.\nWe’ll ring.\nWe will not ring.\nInvoice number AB-12 must go.', inside: '' }; assert.equal(need('text', m), 'It will cost £5.\nWe’ll ring.\nWe will not ring.\n must go.'); assert.equal(need('todo', m), 'We’ll ring.\n must go.');
});
test('each job has its own shape, and says what is wrong', () => {
  assert.equal(why('nothing', R), 'no such job'); assert.equal(why('reply', ' '), 'nothing was written'); assert.match(why('reply', `${R} 谢谢`), /alphabet/);
  assert.match(why('reply', '- We thank you.\n- You.'), /list/); assert.match(why('reply', 'Money: we thank you.'), /list/); assert.match(why('reply', `${R} Kind regards.`), /signs off/); assert.match(why('reply', 'We thank the customer. You.'), /about the customer/);
  assert.equal(why('reply', 'Thank you. It is done.'), ''); assert.match(why('reply', 'We thank Mrs Patel. It is done.'), /us to you/); assert.match(why('reply', R.slice(0, -1)), /not finished/);
  assert.match(why('reply', 'We thank you.'), /short or too long/); assert.equal(why('reply', `Thank you. ${big.repeat(27)}`), ''); assert.match(why('reply', `Thank you. ${big.repeat(28)}`), /too long/); assert.match(why('reply', C), /opens with thanks/);
  assert.match(why('complaint', R), /opens with sorry/); assert.match(why('complaint', C.replace('We will', 'We’ll')), /short forms/); assert.match(why('complaint', C.replace('back.', 'back!')), /short forms/); assert.equal(why('complaint', C.replace('sorry', 'apologise')), ''); assert.equal(why('complaint', C.replace('kettle.', "shop's kettle.")), '');
  const x = 'We and you '; assert.equal(why('text', `${x}${'a'.repeat(148)}.`), ''); assert.match(why('text', `${x}${'a'.repeat(149)}.`), /160/); assert.match(why('text', 'We will.\nYou will.'), /160/);
});
test('a board summary is three lines, and a to-do list is names and things to do', () => {
  assert.match(why('board', `${B} You.`), /speaks to the customer/); assert.match(why('board', B.split('\n').slice(0, 2).join('\n')), /three lines/); assert.match(why('board', B.replace('Money:', 'Costs:')), /three lines/); assert.match(why('board', B.replace(/Next:.*/, 'Next:')), /three lines/);
  const row = (k) => `${LABELS[0]} ${'a '.repeat(k)}\nMoney: b\nNext: c`; assert.equal(why('board', row(64)), ''); assert.match(why('board', row(65)), /too long/);
  const each = /each line is a name/; assert.match(why('todo', D.replace('Sam', 'Leah')), each); assert.match(why('todo', 'We: call Sam'), each); assert.match(why('todo', '- we: call Sam'), each); assert.match(why('todo', '- We: 5'), each); assert.equal(why('todo', '- Courier: call Sam'), ''); assert.equal(why('todo', '- We: call\n'.repeat(6)), ''); assert.match(why('todo', '- We: call\n'.repeat(7)), each);
});
test('judge gives every reason, and shows the word in its place, labels and all', () => {
  const j = judge('board', n, B.replace('a kettle', 'a toaster').replace('call', 'thrill'), stock); assert.equal(j.ok, false); assert.equal(j.shape, true); assert.deepEqual(j.lit.map(([a, b]) => B.replace('a kettle', 'a toaster').replace('call', 'thrill').slice(a, b)), ['toaster', 'thrill']);
  const k = judge('reply', n, 'We refund a toaster.', stock); assert.equal(k.shape, false); assert.match(k.why[0], /too short/); assert.deepEqual(k.lit, [[12, 19]]); assert.deepEqual(judge('text', n, T, stock).left, ['number 12', 'number 4417'].filter((x) => judge('text', n, T, stock).left.includes(x))); assert.ok(judge('text', n, T, stock).left.length === 2); assert.ok(!judge('text', n, 'We thank you.', stock).left.includes('not'));
  assert.equal(judge('todo', n, D, stock).ok, true); assert.ok(judge('reply', n, R.replace(', and you do not need to send the kettle back', ''), stock).why.includes('lost not')); assert.equal(judge('nothing', n, 'x', stock).ok, false);
});
test('the fence holds every word a right answer needs, in its forms, and no other', () => {
  const f = fence('reply', n, stock); for (const w of ['refund', 'refunded', 'Refunding', 'repay', 'kettles', 'Thank', 'telling', 'cracked', 'arriving', '£', '.', ',', 'we', "we'll", 'Harbour', 'sent', 'arrives']) assert.ok(f.includes(w), w);
  for (const w of ['voucher', 'courier', '-', ':', '\n', 'paid', 'happened', '']) assert.ok(!f.includes(w), w);
  const b = fence('board', n, null), d = fence('todo', n, stock); for (const w of ['What', 'happened', 'Money', 'Next', ':', '\n', '.\n', '-']) assert.ok(b.includes(w), w); assert.ok(d.includes('-') && d.includes('\n') && !d.includes('happened')); assert.ok(fence('reply', { facts: 'We try to carry it.' }, []).includes('carried')); assert.ok(fence('reply', { facts: 'We tried.' }, []).includes('try')); assert.ok(fence('reply', { facts: 'We used it.' }, []).includes('use'));
});
test('the nudge and the reminder carry the figures, the names and what went missing', () => {
  assert.deepEqual(nudge('todo', n), { own: 'We will refund £38 by 19 March. Sam will call the courier by 14 March.', bones: 'We £38 19 March Sam 14 March' });
  assert.equal(remind('text', n, 'We refund you by 19 March and a toaster, toaster. Do not.', stock), 'Keep these in: We will refund £38 by 19 March.\nLeave out: toaster.'); assert.equal(remind('text', n, T, stock), ''); assert.equal(remind('todo', n, '- We: refund £38 by 19 March', stock), 'Keep these in: Sam will call the courier by 14 March.');
});
test('the greeting and the name go on by rule', () => {
  assert.equal(dress('reply', n, ' Hi. '), 'Dear Mrs Patel,\n\nHi.\n\nKind regards,\nHarbour Home'); assert.equal(dress('complaint', {}, 'Hi.'), 'Dear customer,\n\nHi.\n\nYours sincerely,'); assert.equal(dress('text', n, 'Hi.'), 'Hi.');
});
test('garbage never throws', () => { for (const x of [null, undefined, 7, {}, [], '((', '\u0000']) for (const j of [...Object.keys(JOBS), x]) assert.doesNotThrow(() => { ask(j, x); need(j, x); judge(j, x, x, x); judge(j, { facts: x, inside: x, us: x, them: x }, 'a', x); fence(j, x, x); nudge(j, x); remind(j, x, x, x); carry(j, x, x, x); dress(j, x, x); }); });

test('"Money: None." is true only when the notes have no money in them', () => {
  const m = { them: 'Sarah', us: 'Kettle Co', facts: 'The kettle broke on 14 June.\nWe will send a new one by 20 June.', inside: 'Mark will check the box by 18 June.' }, t = 'What happened: The kettle broke on 14 June.\nMoney: None.\nNext: We will send a new one by 20 June. Mark will check the box by 18 June.', w = ['none'];
  assert.deepEqual(judge('board', m, t, w).why, []);
  for (const inside of ['The box cost £4.', 'Mark will pay for the box.']) assert.ok(judge('board', { ...m, inside: `${m.inside}\n${inside}` }, t, w).why.includes('added not'), inside);
  assert.ok(judge('board', m, t.replace('None.', 'None, not yet.'), w).why.includes('added not'));
});
test('the fence holds no empty word, and a to-do list may say we', () => {
  const f = fence('todo', { facts: 'S. must ed the Ed.' }, ['ing']); assert.ok(!f.includes('')); assert.ok(f.includes('We') && f.includes('we'));
});
test('words for a customer say you, or say we and do not name the customer', () => {
  const ok = (t, m = n) => shaped('text', t, m).ok; assert.ok(ok('The kettle is with you.')); assert.ok(ok('Your kettle, Mrs Patel, is here.')); assert.ok(ok('We refund £38.')); assert.ok(!ok('It is done.'));
  assert.ok(!ok('We rang Patel.')); assert.ok(!ok('Patel rang.')); assert.ok(ok('We rang Mo.', { ...n, them: 'Mo Li' })); assert.ok(!ok('We rang Moe.', { ...n, them: 'Moe Li' })); assert.ok(ok('We rang.', { ...n, them: '' })); assert.ok(ok('We sent the box.', { ...n, them: 'the box' }));
});
test('a price is not a job to do', () => {
  const at = (facts) => need('todo', { facts, inside: '' }); for (const x of ['The repair will be £120.', 'The new prices will be 25% higher.', 'The fee will be 20 pounds.', 'It will cost £5.', 'We will not ring.', 'It will be able to run.']) assert.equal(at(x), '', x);
  for (const x of ['The rod will be sent by 20 April.', 'We must be there at 3pm.', 'We will refund £120.']) assert.equal(at(x), x);
});
test('a to-do list that leaves a job off is stopped, and is told which one', () => {
  const m = { them: 'Mrs Patel', us: 'Harbour Home', facts: 'We will replace the pot with a new one.\nThe course will continue as planned.\nMrs Patel will bring the box.', inside: 'Sam will call the courier by 14 March.\nThe drawer needs to be fixed.' };
  const all = '- Sam: call the courier by 14 March\n- We: replace the pot\n- We: fix the drawer', row = all.split('\n'), less = (i) => row.filter((_, k) => k !== i).join('\n');
  assert.deepEqual(undone(m, all), []); assert.equal(judge('todo', m, all, []).ok, true); assert.deepEqual(undone(m, less(1)), ['We will replace the pot with a new one.']); assert.deepEqual(undone(m, less(2)), ['The drawer needs to be fixed.']); assert.deepEqual(undone(m, less(0)), ['Sam will call the courier by 14 March.']); assert.equal(undone(m, '').length, 3);
  const j = judge('todo', m, less(1), []); assert.equal(j.ok, false); assert.deepEqual(j.why, ['not on the list: We will replace the pot with a new one.']); assert.match(remind('todo', m, less(1), []), /^Keep these in: We will replace the pot with a new one\.$/); assert.equal(remind('todo', m, all, []), '');
  assert.deepEqual(judge('board', m, less(1), []).why.filter((w) => w.startsWith('not on')), []); assert.ok(!remind('reply', { facts: 'We will replace the pot.' }, 'x', []).includes('pot'));
  const one = (facts, text, them = '') => undone({ them, facts, inside: '' }, text).length; assert.equal(one('We will replace the pot and the lid.', '- We: replace the lid'), 0); assert.equal(one('We will replace the pot, lid and box.', '- We: replace x'), 1);   // half of the words is enough, a quarter is not
  assert.equal(one('We will.', '- We: x'), 0); assert.equal(one('We will.', ''), 0); assert.equal(one('Our course will continue.', '- We: x'), 0); assert.equal(one('The rod will be sent.', '- We: x'), 1); assert.equal(one('The rod will be longer.', '- We: x'), 0);
});
test('what the customer will do is not ours, unless we owe it', () => {
  const at = (facts, them = 'Mrs Ann Patel') => need('todo', { facts, them, inside: '' }); for (const x of ['Mrs Patel will come on 3 May.', 'Ann Patel must sign.', 'Ann will ring.', 'She will ring.', 'You must sign.', 'They need to sign.', 'He has to sign.', 'The shop will be open on 3 May.', 'It will be on 3 May.']) assert.equal(at(x), '', x);
  for (const x of ['Mrs Patel will receive £5.', 'She will get £5.', 'Ann will be offered £5.', 'Bob will ring.', 'Mrs Bob will ring.', 'The rod will be sent.']) assert.equal(at(x), x); assert.equal(at('Ann will ring.', ''), 'Ann will ring.');
});
test('a list that stopped early is carried on, with the right name', () => {
  const m = { them: 'Mrs Ann Patel', us: 'Harbour Home', facts: 'We will replace the pot.\nThe drawer needs to be fixed.\nMrs Patel will receive a free lid.', inside: 'Sam Lee will call the courier by 14 March.\nPriya must book the van.' };
  const all = ['- Sam Lee: call the courier by 14 March', '- Priya: book the van', '- We: replace the pot', '- We: fix the drawer', '- We: send a free lid to receive'], but = (i) => all.filter((_, k) => k !== i).join('\n'), at = (i) => carry('todo', m, ` ${but(i)}\n`, ['send']);
  assert.equal(judge('todo', m, all.join('\n'), ['send']).ok, true); assert.equal(carry('todo', m, all.join('\n'), ['send']), null);
  assert.deepEqual(at(0), { begun: `${but(0)}\n- Sam Lee:`, own: 'Sam Lee will call the courier by 14 March.' }); assert.deepEqual(at(1), { begun: `${but(1)}\n- Priya:`, own: 'Priya must book the van.' }); assert.deepEqual(at(2), { begun: `${but(2)}\n- We:`, own: 'We will replace the pot.' }); assert.equal(at(3).begun, `${but(3)}\n- We:`); assert.equal(at(4).begun, `${but(4)}\n- We:`);
  assert.equal(carry('todo', m, `${but(1)} toaster`, ['send']), null); assert.equal(carry('todo', m, 'Replace the pot.', []), null); assert.equal(carry('text', m, 'x', []), null); assert.equal(carry('reply', m, 'x', []).begun, 'Thank you for'); assert.equal(carry('todo', m, null, null), null);
  const one = (inside) => carry('todo', { them: 'Ann Patel', facts: '', inside: `${inside}\nBob will ring.` }, '- Bob: ring', []); assert.equal(one('Ann will be offered a lid.').begun, '- Bob: ring\n- We:'); assert.equal(one('It must be repaired.').begun, '- Bob: ring\n- We:'); assert.equal(one('Leah has to sign the form.').begun, '- Bob: ring\n- Leah:'); assert.equal(one('Leah needs to sign the form.').begun, '- Bob: ring\n- Leah:');
});
test('what only happens, and what a job costs, are not jobs on the list', () => {
  const at = (facts, inside = '') => need('todo', { them: 'Ann Patel', facts, inside });
  for (const x of ['The boat will arrive on 16 July.', 'The refund will appear in 5 days.', 'It will slowly rise on 2 May.', 'Your work will resume on 19 June.', 'A sale will start on 3 May.']) assert.equal(at(x), '', x);
  for (const x of ['We will start the job on 3 May.', 'Sam will begin the tests on 3 May.', 'The driver will bring it on 3 May.', 'The part will be sent on 3 May.', 'The clerk must include a note by 3 May.']) assert.equal(at(x), x);
  assert.equal(at('', 'The maker needs to send new lenses, which will cost us £50.'), 'The maker needs to send new lenses.'); assert.equal(at('We will fit it by 3 May and it will cost £50; we will test it by 4 May.').includes('4 May'), true);
  assert.equal(at('We will fit it and this will cost £50.'), 'We will fit it.'); assert.equal(at('We will fit it and that will cost £50.'), 'We will fit it.');
  const w = fence('reply', { facts: 'We will give a 2-hour visit. The re-test is next.' }, []); assert.equal(w.includes('-hour'), true); assert.equal(w.includes('-test'), false);
});
test('words to a customer are to them, never about them', () => {
  const n = { them: 'Mrs Sarah Green', us: 'Harbour Home', facts: "Sarah's kettle broke. She will get a new one by 3 May. We will refund £5 to her card.", inside: 'Sam will call.' }, say = (t, m = n, j = 'complaint') => shaped(j, t, m), WHY = 'it speaks about the customer, not to them';
  assert.equal(say('We are sorry that your kettle broke. We will refund £5 to you.').ok, true);
  for (const t of ['We are sorry that Sarah had this. We will help you.', "We are sorry about Sarah's kettle. We will help you.", 'We are sorry. We will help you, and she will get a kettle.', 'We are sorry. We will send you his kettle.', 'We are sorry. Mrs Green can call us, and you can too.']) assert.equal(say(t).why, WHY, t);
  for (const t of ['We are sorry, Sarah. We will help you.', 'Hi Sarah we are sorry. We will help you.', 'We are sorry Mrs Green for this. We will help you.', 'We are sorry Sarah Green for this. We will help you.', 'We are sorry Mrs Sarah Green for this. We will help you.']) assert.equal(say(t).ok, true, t);
  const two = { ...n, facts: 'Our engineer will visit Sarah. He will bring his tools.' }, sam = { ...n, facts: 'We saw that Leah will visit. She has a van.' }, day = { ...n, facts: 'On Tuesday, in May, Harbour will call Sarah. She waits.' };
  assert.equal(say('We are sorry. He will bring his tools to you.', two).ok, true); assert.equal(say('We are sorry. She has a van for you.', sam).ok, true); assert.equal(say('We are sorry. She waits for you.', day).why, WHY);
  const f1 = fence('reply', n, []), f2 = fence('reply', two, []), f3 = fence('board', n, []);
  for (const w of ['Sarah', 'Sarahs', 'Green', 'she', 'She', 'her', 'shes', 'Her']) assert.equal(f1.includes(w), false, w); assert.equal(f1.includes('kettle'), true); assert.equal(f1.includes('Mrs'), true); assert.equal(f2.includes('his'), true); assert.equal(f2.includes('Sarah'), false); assert.equal(f3.includes('Green'), true); assert.equal(f3.includes('she'), true);
  assert.equal(fence('reply', { ...n, us: 'Green Homes' }, []).includes('Green'), true); assert.equal(say('We are sorry. Green Homes will help you.', { ...n, us: 'Green Homes' }).ok, true);
});
test('a list says a job once, and gives it to the right person', () => {
  assert.equal(tidy('todo', '- Sam: call the shop by 3 May\n- We: send a lid\n- Sam: call the shop'), '- Sam: call the shop by 3 May\n- We: send a lid');
  assert.equal(tidy('todo', '- Sam: call the shop\n- Sam: call the shop by 3 May'), '- Sam: call the shop\n- Sam: call the shop by 3 May'); assert.equal(tidy('todo', '- Sam: call the shop\n- We: call the shop'), '- Sam: call the shop\n- We: call the shop');
  assert.equal(tidy('todo', '- Sam: call the shop\n- Sam: call the bank'), '- Sam: call the shop\n- Sam: call the bank'); assert.equal(tidy('todo', '- Sam: go\n- Sam: do it\n- Sam: do it'), '- Sam: go\n- Sam: do it\n- Sam: do it'); assert.equal(tidy('reply', ' a\na '), 'a\na'); assert.equal(tidy('todo', null), '');
  assert.equal(tidy('todo', 'Call the shop for it\nCall the shop for it'), 'Call the shop for it', 'a line with no name is read whole');
  const n = { them: 'Ann Patel', us: 'Harbour Home', facts: 'Please confirm the date by 3 May. We will send a lid.', inside: 'Sam will call the shop.\nThe van will be washed.\nLeah will book it and we will book a room.' }, on = (x) => judge('todo', n, x, []).why.filter((w) => /^who/.test(w));
  assert.deepEqual(on('- We: confirm the date by 3 May\n- We: confirm the date'), ['who: confirm']); assert.deepEqual(on('- We: call the shop'), ['who: call']); assert.deepEqual(on('- Sam: call the shop\n- We: wash the van\n- We: send a lid\n- We: book a room'), []);
  assert.equal(judge('todo', { them: 'Ann', facts: 'Sam will call the shop.' }, '- We: call the shop', []).ok, false);
});
test('a reply that missed starts again from its first words, and a list is carried on without its repeats', () => {
  const n = { them: 'Ann Patel', us: 'Harbour Home', facts: 'We will send a lid by 3 May. The pot is blue.' };
  assert.equal(carry('reply', n, 'Thank you for waiting. We will send you a lid by 3 May. The pot is blue.', ['waiting', 'thank']), null);
  const c = carry('reply', n, 'Thank you for waiting. We will send you a lid.', ['waiting', 'thank']); assert.equal(c.begun, 'Thank you for'); assert.equal(c.own, ''); assert.equal(c.told, remind('reply', n, 'Thank you for waiting. We will send you a lid.', ['waiting', 'thank'])); assert.equal(c.told.includes('3 May'), true);
  assert.equal(carry('todo', { facts: 'We will send a lid.', inside: 'Sam will call the shop.' }, '- Sam: call the shop\n- Sam: call the shop', []).begun, '- Sam: call the shop\n- We:');
});
