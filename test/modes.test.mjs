// modes.test.mjs: each mode takes what is in it, and refuses each thing that is not, for the reason it gives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, OLD, said, clauses, parties, own, ask } from '../src/modes.mjs';
const C = 'The Customer shall pay each invoice within thirty days of receipt.';
const yes = (m, a, y = 'Customer', b = C) => assert.deepEqual(said(m, b, a, y), { ok: true, why: '' }, `${m}: ${a}`);
const no = (m, a, why, y = 'Customer', b = C) => assert.deepEqual(said(m, b, a, y), { ok: false, why }, `${m}: ${a}`);
test('there are three modes and no other', () => {
  assert.deepEqual(MODES, ['letter', 'note', 'plain']);
  for (const m of ['', 'poem', null, 0, 'toString']) no(m, 'You must pay.', 'no such mode');
  for (const m of MODES) for (const t of ['', '  \n ', null, 7, ['You must pay.']]) no(m, t, 'nothing was written');
});
test('no mode keeps an old legal word', () => {
  for (const w of ['shall', 'hereby', 'hereinafter', 'hereto', 'hereof', 'hereunder', 'thereof', 'thereto', 'therein', 'thereunder', 'thereafter', 'whereas', 'whereby', 'pursuant', 'notwithstanding', 'aforesaid', 'aforementioned', 'forthwith', 'deemed', 'prior to', 'in respect of', 'in accordance with', 'save that', 'save for', 'save where', 'save as', 'SHALL']) { assert.ok(OLD.test(`x ${w} y`), w); for (const m of MODES) no(m, `You ${w} pay.`, 'an old legal word is still there'); }
  for (const w of ['marshall', 'shallow', 'save money', 'prior', 'in respect']) assert.ok(!OLD.test(`x ${w} y`), w);
});
test('a letter calls the client you, in whole sentences', () => {
  yes('letter', 'You must pay each invoice within 30 days.'); yes('letter', 'Please pay YOUR invoices within 30 days!'); yes('letter', 'Is it yours?'); yes('letter', 'You must pay (within 30 days.)'); yes('letter', 'He said “you must pay.”'); yes('letter', 'You must pay each customer invoice.\nPlease do so within 30 days.');
  no('letter', 'The invoice must be paid.', 'the client is not called you'); no('letter', 'Young people must pay.', 'the client is not called you');
  no('letter', 'You, the customer, must pay.', 'the client is still called by the contract’s name'); no('letter', 'You must pay', 'the last sentence is not finished'); no('letter', '- You must pay.', 'this is a list'); no('letter', 'You must:\n* pay.', 'this is a list');
  yes('letter', 'The Supplier must pay.', 'Agent'); yes('letter', 'The Supplier must pay.', ''); yes('letter', 'The Supplier must pay.', '  '); yes('letter', 'The Supplier must pay.', null); no('letter', 'The Supplier must pay.', 'the client is not called you', ' customer ');
});
test('a note is one to four short lines that never say you', () => {
  yes('note', '- Customer must pay in 30 days'); yes('note', '• Customer must pay\n\n* In 30 days'); yes('note', '- a\n- b\n- c\n- d');
  no('note', '- a\n- b\n- c\n- d\n- e', 'a note is a list of one to four lines'); no('note', 'Customer must pay', 'a note is a list of one to four lines'); no('note', '- Customer must pay\nin 30 days', 'a note is a list of one to four lines'); no('note', '-30 days', 'a note is a list of one to four lines');
  for (const w of ['you', 'your', 'Yours']) no('note', `- ${w} pay`, 'a note never says you');
  yes('note', '- one two three four five six seven eight nine ten'); no('note', '- one two three four five six seven eight nine ten eleven', 'a note is shorter than the clause'); no('note', '- a', 'a note is shorter than the clause', '', null);
});
test('plain English is short sentences that name the parties', () => {
  const n = (k) => `${Array(k).fill('word').join(' ')}.`;
  yes('plain', 'The Customer must pay each invoice within 30 days.'); yes('plain', n(25)); yes('plain', `${n(25)} ${n(25)}`); no('plain', n(26), 'a sentence is too long'); no('plain', `Yes. ${n(26)}`, 'a sentence is too long');
  no('plain', 'You must pay.', 'it speaks to one reader'); yes('plain', 'You must pay.', '', 'You shall pay.'); no('plain', '- The Customer must pay.', 'this is a list'); no('plain', 'The Customer must pay', 'the last sentence is not finished');
});
test('the brain is given the same words for every mode', () => {
  assert.equal(ask(` ${C} `, ' Customer '), `${C}\n\nOur client: the Customer.`); assert.equal(ask(C, ''), `${C}\n\nOur client: not named here.`); assert.equal(ask(null, null), '\n\nOur client: not named here.');
});
test('the parties are the capitals that are not things, the ones that act first', () => {
  assert.deepEqual(parties(C), ['Customer']); assert.deepEqual(parties('Notice to the Landlord ends the Agreement. The Tenant may leave the Premises.'), ['Tenant', 'Landlord']); assert.deepEqual(parties('The Landlord’s agent may call. the Landlord, the Élan and the UK.'), ['Landlord', 'Élan']);
  assert.deepEqual(parties('The Aa, the Bb, the Cc, the Dd and the Ee must pay.'), ['Ee', 'Aa', 'Bb', 'Cc']); for (const x of [null, '', 7, 'the customer shall pay']) assert.deepEqual(parties(x), []);
});
test('clauses come one to a line, each with its number', () => {
  assert.deepEqual(clauses('2.2 The Customer shall pay.\n\n Clause 7: The Supplier may stop. \n3.1(a) No smoking.\nThe Tenant shall go.\n30 days are given.'), [{ cite: 'clause 2.2', text: 'The Customer shall pay.' }, { cite: 'clause 7', text: 'The Supplier may stop.' }, { cite: 'clause 3.1(a)', text: 'No smoking.' }, { cite: '', text: 'The Tenant shall go.' }, { cite: '', text: '30 days are given.' }]); assert.deepEqual(clauses('4. It ends.\n5) It starts.\n6: It stays.\n1.5 hours is short.\n£5.50 is due.\n4.\n2.2\n8 “Works” means it.'), [{ cite: 'clause 4', text: 'It ends.' }, { cite: 'clause 5', text: 'It starts.' }, { cite: 'clause 6', text: 'It stays.' }, { cite: '', text: '1.5 hours is short.' }, { cite: '', text: '£5.50 is due.' }, { cite: 'clause 8', text: '“Works” means it.' }]); for (const x of [null, '', ' \n ', 7, '2.2', 'x']) assert.deepEqual(clauses(x), []);
});
test('another alphabet is not let through, unless the clause has it', () => {
  assert.deepEqual(said('note', C, '- Customer must pay 未经', 'Customer'), { ok: false, why: 'it slipped into another alphabet' }); assert.equal(said('letter', 'Pay the Café Ω £5.', 'Pay the Café Ω £5.', '').ok, true); assert.equal(said('letter', 'Pay the cafe £5.', 'Pay the café £5.', '').ok, true);
});
test('own gives the clause in the words the mode wants', () => {
  assert.equal(own('letter', ' The Customer shall hereby pay the Customer’s bill. ', 'Customer'), 'you must pay your bill.'); assert.equal(own('note', 'The Customer shall pay the Customer’s bill.', 'Customer'), 'The Customer must pay the Customer’s bill.'); assert.equal(own('letter', 'The Customer shall pay.', ''), 'The Customer must pay.'); assert.equal(own('letter', 'The A+ shall pay.', 'A+'), 'The A+ must pay.'); assert.equal(own(null, null, null), '');
});
test('the plain swap speaks properly: you miss, you have, your own cost, and only when it is surely the client', () => {
  const o = (t, c) => own('letter', t, c); assert.equal(o('If the Shop misses a day it shall pay.', 'Shop'), 'If you miss a day it must pay.'); assert.equal(o('The Shop shall pay unless it has given notice.', 'Shop'), 'you must pay unless you have given notice.'); assert.equal(o('The Shop shall repair it at its own cost.', 'Shop'), 'you must repair it at your own cost.');
  assert.equal(o('If the Shop fails, the Baker may end its rights.', 'Shop'), 'If you fail, the Baker may end its rights.'); assert.equal(o('its rights go to the Shop.', 'Shop'), 'its rights go to you.'); assert.equal(o('The Baker may use the name of the Shop.', 'Shop'), 'The Baker may use your name.'); assert.equal(o('The Shop has a key and is open, and the Shop is late.', 'Shop'), 'you have a key and is open, and you are late.');
  assert.equal(o('The Shop does it. The Shop carries it. The Shop pushes it. The Shop was there. If it is late, it was me.', 'Shop'), 'you do it. you carry it. you push it. you were there. If you are late, you were me.'); assert.equal(o('Tell the Shop always, and give the Shop its key.', 'Shop'), 'Tell you always, and give you your key.'); assert.equal(own('plain', 'The Shop misses it.', 'Shop'), 'The Shop misses it.');
  assert.equal(said('letter', 'The Shop shall mark its goods.', 'You must mark its goods.', 'Shop').why, 'it says “its” where it means “your”'); assert.equal(said('letter', 'The Baker shall pay once the Shop delivers.', 'The Baker must pay after you deliver.', 'Shop').ok, true); assert.equal(said('letter', 'The Baker shall pay once the Shop delivers.', 'The Baker must pay you after you leave.', 'Shop').why, 'it has the client doing what the clause does not say the client does');
});
test('it keeps to the clause, and does not chat about the client', () => { assert.equal(said('plain', 'The Shop shall pay.', 'The Shop must pay. The client is our company.', '').why, 'it talks about the client'); assert.equal(said('plain', 'The Shop shall call each client.', 'The Shop must call every client.', '').ok, true); });
