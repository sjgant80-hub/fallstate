// facts.test.mjs: what the checker reads, what it lets through, and what it holds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { split, read, check, law, clause } from '../src/facts.mjs';
const reads = (t, want, l = 'en') => assert.deepEqual(read(t, l), want, t);
test('numbers, in digits and in words, with their unit', () => {
  reads('thirty days', ['number 30 day']); reads('30 Days', ['number 30 day']); reads('twelve months', ['number 12 month']); reads('3 to 5 working days', ['number 3', 'number 5 working day']); reads('five business days', ['number 5 working day']); reads('2 hrs, 45 mins', ['number 2 hour', 'number 45 minute']); reads('6 weeks 2 years', ['number 2 year', 'number 6 week']);
  reads('one hour', []); reads('1 day', []); reads('1.5 hours', ['number 1.5 hour']); reads('1,250 items', ['number 1250']); reads('7dayshift', ['number 7']); reads('ten', ['number 10']); reads('attend tenders', []);
  reads('soixante-dix jours', ['number 70 day'], 'fr'); reads('dix-sept ans', ['number 17 year'], 'fr'); reads('cinq jours ouvrés', ['number 5 working day'], 'fr'); reads('cinco días hábiles', ['number 5 working day'], 'es'); reads('dos semanas', ['number 2 week'], 'es');
});
test('money keeps its currency, and a number written three ways is one number', () => {
  reads('£1,250.50', ['money GBP 1250.5']); reads('1.250,50 £', ['money GBP 1250.5'], 'es'); reads('85 000 euros', ['money EUR 85000'], 'fr'); reads('£85,000', ['money GBP 85000']); reads('85.000 libras esterlinas', ['money GBP 85000'], 'es'); reads('GBP 4.95', ['money GBP 4.95']); reads('$20', ['money USD 20']); reads('20 dollars', ['money USD 20']); reads('4,95 £', ['money GBP 4.95'], 'fr'); reads('twenty pounds', ['money GBP 20']);
  reads('5%', ['percent 5']); reads('0.5 per cent', ['percent 0.5']); reads('5 por ciento', ['percent 5'], 'es'); reads('5 pour cent', ['percent 5'], 'fr');
});
test('days, months and times', () => {
  reads('Monday to Wednesday', ['day monday', 'day tuesday', 'day wednesday']); reads('Friday - Monday', ['day friday', 'day monday', 'day saturday', 'day sunday']); reads('Mondays', ['day monday']); reads('at the weekend', ['day saturday', 'day sunday']); reads('de lunes a miércoles', ['day monday', 'day tuesday', 'day wednesday'], 'es'); reads('du lundi au mardi', ['day monday', 'day tuesday'], 'fr');
  reads('14 March', ['month march', 'number 14']); reads('you may march', []); reads('en mayo', ['month may'], 'es'); reads('EN MAYO', ['month may'], 'es'); reads('en août', ['month august'], 'fr');
  reads('2pm', ['time 14:00']); reads('2.30 p.m.', ['time 14:30']); reads('12am', ['time 0:00']); reads('12 pm', ['time 12:00']); reads('14:30', ['time 14:30']); reads('noon and midnight', ['time 0:00', 'time 12:00']); reads('14h30', ['time 14:30'], 'fr'); reads('14 h', ['time 14:00'], 'fr'); reads('las 2 de la tarde', ['time 14:00'], 'es'); reads('las 8:15 de la mañana', ['time 8:15'], 'es'); reads('24:00', ['time 0:00']);
});
test('addresses, references and not', () => {
  reads('Write to a.b@c.co.uk.', ['address a.b@c.co.uk']); reads('See www.a.com.', ['address www.a.com']); reads('See HTTPS://a.com/x?y=1!', ['address https://a.com/x?y=1']); reads('case AB-123', ['reference AB-123']); reads('VAT and UK', []);
  for (const t of ['do not', "don't", 'don’t', 'never', 'no', 'none', 'nothing', 'without', 'cannot', 'nor', 'neither']) reads(t, ['not']);
  for (const t of ['note', 'another', 'know']) reads(t, []); reads('sin coste', ['not'], 'es'); reads('n’est', ['not'], 'fr'); reads('ne vient', ['not'], 'fr'); reads('nota', [], 'es');
});
test('the same facts in another language pass, and a moved one is named', () => {
  const ok = (b, a, l) => assert.deepEqual(check(b, a, l), { ok: true, lost: [], added: [] }, a);
  ok('We are open Monday to Friday from 8am to 6pm.', 'Nous sommes ouverts du lundi au vendredi, de 8 heures à 18 heures.', 'fr'); ok('Reply within 24 hours.', 'Répondez dans les 24 heures.', 'fr'); ok('You may leave at noon.', 'Puede salir al mediodía.', 'es');
  assert.deepEqual(check('It costs £89.', 'Un poco más de 89 euros.', 'es'), { ok: false, lost: ['money GBP 89'], added: ['money EUR 89'] });
  assert.deepEqual(check('Open at 8am for 8 hours.', 'Ouvert 8 heures.', 'fr'), { ok: false, lost: ['time 8:00'], added: [] });
  assert.deepEqual(check('Yes.', '  ', 'en'), { ok: false, lost: [], added: [] }); assert.deepEqual(check(null, undefined, 'xx'), { ok: false, lost: [], added: [] });
  const w = [['parcel', 'paquete'], ['a.b', 'c'], [null, 'x'], 7]; assert.deepEqual(check('Your parcel is here.', 'La parcela está aquí.', 'es', w), { ok: false, lost: ['word paquete'], added: [] }); ok2('Your parcel is here.', 'Su Paquete está aquí.', w); ok2('Your axb is here.', 'Aquí.', w);
  function ok2(b, a, l) { assert.equal(check(b, a, 'es', l).ok, true, a); }
});
const P = ['Supplier', 'Customer'], laws = (t, want, y = '', p = P) => assert.deepEqual(law(t, p, y), want, t);
test('who must, who may, who must not', () => {
  for (const w of ['shall', 'must', 'has to', 'needs to', 'is required to']) laws(`The Customer ${w} pay.`, ['customer must']);
  for (const w of ['may', 'can', 'is entitled to', 'is allowed to']) laws(`The Customer ${w} pay.`, ['customer may']);
  for (const w of ['shall not', 'must never', 'may not', 'cannot', "can't", 'can’t']) assert.ok(law(`The Customer ${w} pay.`, P).includes('customer must not'), w);
  laws('You must pay the Supplier.', ['customer must'], 'Customer'); laws('You must pay.', []); laws('If the Supplier is late the Customer may stop.', ['condition', 'customer may']); laws('The Supplier’s staff must leave. They may return.', ['supplier must']);
  laws('Neither party may assign.', ['not', 'party must not']); laws('No party shall pay.', ['not', 'party must not']); laws('Each party shall pay.', ['party must']); laws('Neither party may assign, and the Customer shall pay.', ['customer must', 'not', 'party must not']); laws('Neither party is bound but either party may go.', ['not', 'party may']); laws('The Co. (UK) must pay.', ['co. (uk) must'], '', ['Co. (UK)']); laws('The customers must pay.', []);
});
test('a ceiling is a ceiling however it is worded, and so is a floor', () => {
  for (const t of ['It shall not exceed 5.', 'It is capped at 5.', 'No more than 5.', 'Up to 5.', 'A maximum of 5.', 'It is limited to 5.', 'It cannot be more than 5.', "It can't go over 5."]) laws(t, ['at most']);
  for (const t of ['At least 5.', 'Not less than 5.', 'A minimum of 5.', '5 or more.']) laws(t, ['at least']); for (const t of ['Within 5 days.', 'No later than 5 days.', 'Not later than May.']) laws(t, ['at most']);
  laws('Up to the end of May.', []); laws('Up to and including May.', []); laws('The minimum order is late.', []); laws('It is not less than 5 and not free.', ['at least', 'not']);
  for (const w of ['if', 'unless', 'until', 'provided that', 'except', 'once', 'when', 'where', 'as long as', 'subject to']) laws(`Free ${w} late.`, ['condition']); laws('Free if not late.', ['condition']); laws('Free without cost.', ['condition', 'not']);
});
test('a clause passes when nothing it turns on has moved', () => {
  const C = 'The Customer shall not withhold any sum unless it has given at least five working days’ notice.';
  assert.deepEqual(clause(C, 'You must not hold back money unless you have given at least 5 working days’ notice.', P, 'Customer'), { ok: true, seen: 5, lost: [], added: [] });
  assert.deepEqual(clause(C, 'You may hold back money if you have given 5 days’ notice.', P, 'Customer'), { ok: false, seen: 5, lost: ['at least', 'customer must not', 'not', 'number 5 working day'], added: ['customer may', 'number 5 day'] });
  assert.deepEqual(clause('Damages shall not exceed 10%.', 'Damages are capped at 10%.', P, ''), { ok: true, seen: 2, lost: [], added: [] }); assert.deepEqual(clause('Pay £5.', ' ', P, ''), { ok: false, seen: 1, lost: ['money GBP 5'], added: [] }); assert.deepEqual(clause('Pay.', 'Pay.', null, null), { ok: false, seen: 0, lost: [], added: [] }); assert.deepEqual(clause('Once a year.', ' ', P, ''), { ok: false, seen: 1, lost: ['per year'], added: [] }); assert.deepEqual(clause('No.', 'No £5.', P, ''), { ok: false, seen: 1, lost: [], added: ['money GBP 5'] });
});
test('numbers said as two words, and counts said as one', () => {
  reads('twenty-eight days', ['number 28 day']); reads('Forty eight hours', ['number 48 hour']); reads('twenty-one', ['number 21']); reads('ninety-nine', ['number 99']); reads('twice a week', ['number 2 times']); reads('2 times', ['number 2 times']); reads('half of the price', ['percent 50']); reads('half an hour', []); reads('vingt-et-un', ['number 20'], 'fr');
});
test('the month of May is not may, once a year is no condition, and more is not less', () => {
  laws('The Customer must pay between May and June.', ['customer must']); laws('May the Customer pay?', []); laws('The Customer may pay once a year.', ['customer may', 'per year']); laws('The Customer may pay once every year.', ['customer may', 'per year']); laws('The Customer may pay once it is done.', ['condition', 'customer may']);
  for (const w of ['more than 5', 'exceeds 5', 'over £5']) laws(w, ['more than']); for (const w of ['less than 5', 'fewer than 5', 'under 5']) laws(w, ['less than']); laws('under this lease, all over', []);
});
test('before and after are not swapped', () => {
  const lost = (b, a) => clause(b, a, P, '').lost; assert.deepEqual(lost('Pay £5 before June.', 'Pay £5 after June.'), ['before']); assert.deepEqual(lost('Pay £5 following June.', 'Pay £5 prior to June.'), ['after']);
  for (const [b, a] of [['Pay £5 before June.', 'Pay £5 by June.'], ['Pay £5 before June.', 'Pay £5 before June, after lunch.'], ['Pay £5 before, not after June.', 'Do not pay £5 after June.'], ['Pay £5 by June.', 'Pay £5 before June.'], ['Pay £5 in June.', 'Pay £5 after June.'], ['Pay £5 after June.', 'Pay £5 in June.'], ['Pay £5 after June, before lunch.', 'Pay £5 before June.'], ['Pay £5 after June.', 'Pay £5 after June, before lunch.'], ['Pay £5 before June.', 'Pay £5 by June, after lunch.'], ['Pay £5 by lunch after 5 June.', 'Pay £5 before lunch after 5 June.']]) assert.deepEqual(lost(b, a), [], `${b} ${a}`);
});
test('a text splits into its sentences, and garbage never throws', () => {
  assert.deepEqual(split('Hi there. We pay £4.95 a day! See www.a.com. 3 items e.g. this.\nDone'), ['Hi there.', 'We pay £4.95 a day!', 'See www.a.com.', '3 items e.g. this.', 'Done']); assert.deepEqual(split('He said “no.” Then left.'), ['He said “no.” Then left.']); assert.deepEqual(split(null), []);
  for (const x of [null, undefined, 7, {}, [], NaN, '\u0000', '((', '£'.repeat(50)]) for (const f of [() => split(x), () => read(x, x), () => check(x, x, x, x), () => law(x, x, x), () => clause(x, x, [x], x)]) assert.doesNotThrow(f);
});
test('a number written twice is one fact, and a sign is read as its words', () => {
  assert.deepEqual(read('within fifteen (15) days', 'en'), ['number 15 day']); assert.deepEqual(read('30 (30) days', 'en'), ['number 30 day']); assert.deepEqual(read('fifteen (50) days', 'en'), ['number 15', 'number 50']); assert.deepEqual(read('2.15 (15) days', 'en'), ['number 15', 'number 2.15']);
  for (const [sign, fact] of [['>', 'more than'], ['<', 'less than'], ['>=', 'at least'], ['≥', 'at least'], ['<=', 'at most'], ['≤', 'at most']]) assert.deepEqual(law(`delay ${sign} 45 days`, [], ''), [fact]);
});
test('how often, in writing, at whose cost, and "even if" are each read', () => {
  const laws = (x, want) => assert.deepEqual(law(x, P, ''), want, x);
  for (const [x, w] of [['£5 a day', 'day'], ['£5 per full week', 'week'], ['£5/month', 'month'], ['£5 hourly', 'hour'], ['£5 daily', 'day'], ['£5 nightly', 'night'], ['£5 weekly', 'week'], ['£5 monthly', 'month'], ['£5 yearly', 'year'], ['the annual charge', 'year'], ['£5 annually', 'year'], ['5% per annum', 'year'], ['in any given year', 'year'], ['every calendar Year', 'year']]) laws(x, [`per ${w}`]);
  laws('a month’s notice', []); laws('a few days', []); laws('at its own cost', ['own cost']); laws('at your own expense', ['own cost']); laws('its own car', []); laws('written notice', ['in writing']); laws('it writes to them', ['in writing']); laws('in writing', ['in writing']); laws('even if it rains', ['even if']); laws('Exception: rain', ['condition']);
});
test('"must not pay more than" is "must pay at most", however far apart', () => {
  for (const x of ['The Customer must not pay more than £5.', 'The Customer may not pay for any of the goods over £5.', 'The Customer shall pay no more than £5.', 'The Customer must not take goods exceeding £5.']) assert.deepEqual(law(x, P, ''), ['at most', 'customer must'], x);
  for (const x of ['The Customer must not order fewer than 5.', 'The Customer must not pay less than £5.']) assert.deepEqual(law(x, P, ''), ['at least', 'customer must'], x);
  assert.deepEqual(law('The Customer must not go over £5.', P, ''), ['at most']); assert.deepEqual(law('The Customer must not stay. It paid more than £5.', P, ''), ['customer must not', 'more than', 'not']);
});
test('a turn in time, place or person is a change', () => {
  const lost = (b, a, you = '') => clause(b, a, P, you).lost, same = (b, a, you = '') => { assert.deepEqual(clause(b, a, P, you).lost, [], `${b} | ${a}`); assert.deepEqual(clause(b, a, P, you).added, [], `${b} | ${a}`); };
  assert.deepEqual(lost('Pay £5 during the Term.', 'Pay £5 after the Term.'), ['during']); assert.deepEqual(lost('Pay £5 while it lasts.', 'Pay £5 before it lasts.'), ['during']); assert.deepEqual(lost('Pay 5% above the rate.', 'Pay 5% below the rate.'), ['above']); assert.deepEqual(lost('Pay 5% below the rate.', 'Pay 5% above the rate.'), ['below']); assert.deepEqual(lost('Pay £5 including tax.', 'Pay £5 excluding tax.'), ['including']);
  assert.deepEqual(lost('Pay £5 by 1 June.', 'Pay £5 after 1 June.'), ['before']); assert.deepEqual(lost('Pay £5 until June.', 'Pay £5 once June.'), ['before']); same('Pay £5 paid by the Customer.', 'Pay £5 after the Customer.');
  assert.deepEqual(lost('Open before 7am and shut after 9pm.', 'Open after 7am and shut before 9pm.'), ['after', 'before']); same('Open before 7am, shut after 9pm.', 'Shut after 9pm, open by 7am.'); same('Open before 7am after 5 June.', 'After 5 June open until 7am.');
  assert.deepEqual(clause('Pay £5 unless the Supplier agrees.', 'Pay £5 unless the Customer agrees.', P, ''), { ok: false, seen: 2, lost: ['supplier agrees'], added: ['customer agrees'] }); same('Pay £5 unless the Supplier’s prior written consent is given.', 'Pay £5 unless the Supplier has agreed in writing.'); same('Pay £5 without the consent of the Supplier.', 'Pay £5 if no approval from the Supplier, without it.'); same('Pay £5 without its consent.', 'Pay £5 without the Supplier agreeing.');
  same('Pay £5 unless the Supplier agrees.', 'Pay £5 unless you agree.', 'Supplier'); assert.deepEqual(clause('The Supplier’s total liability is £5.', 'The Customer’s liability is £5.', P, ''), { ok: false, seen: 1, lost: ['supplier liability'], added: ['customer liability'] }); same('The liability of the Supplier is £5.', 'Your total liability is £5.', 'Supplier');
  same('The Supplier may pay £5 on two days’ notice.', 'The Supplier may pay £5 if it gives two days’ notice.'); assert.deepEqual(clause('The Supplier may pay £5.', 'The Supplier may pay £5 if it rains.', P, '').added, ['condition']); same('Pay £5 without notice.', 'Pay £5 with no notice, without delay.'); assert.deepEqual(clause('Pay £5.', 'Do not pay £5.', P, '').added, ['not']);
});
test('asked twice, it answers the same, and nobody can change the answer it keeps', () => {
  const a = clause('Pay £5.', 'Pay £6.', P, ''); a.lost.push('x'); a.added.pop(); a.ok = true; assert.deepEqual(clause('Pay £5.', 'Pay £6.', P, ''), { ok: false, seen: 1, lost: ['money GBP 5'], added: ['money GBP 6'] }); assert.equal(clause('Pay £5.', 'Pay £5.', P, '').ok, true);
});
test('the one who may is the one who must, and "except" is not "only when"', () => {
  const laws = (x, want) => assert.deepEqual(law(x, P, ''), want, x);
  laws('The Supplier may return it to the Customer, but must say so.', ['supplier may', 'supplier must']); laws('The Supplier may return it to the Customer and also must say so.', ['supplier may', 'supplier must']); laws('The Supplier may return it to the Customer. The Customer, or whoever, must say so.', ['customer must', 'supplier may']); laws('The Supplier may return it and the Customer must say so.', ['customer must', 'supplier may']); laws('Either party may pay the Customer, and must say so.', ['party may', 'party must']);
  assert.deepEqual(clause('Pay £5 except if it rains.', 'Pay £5. This applies only when it rains.', P, '').lost, ['unless']); assert.deepEqual(clause('Pay £5 only if it rains.', 'Pay £5 unless it rains.', P, '').lost, ['only if']);
});
test('what is owned stops at a small word', () => {
  const C = 'The Customer must check the Supplier’s work before payment.', P = ['Supplier', 'Customer']; assert.deepEqual(clause(C, 'The Customer must check the Supplier’s work before the Customer’s payment.', P).why ?? [], []); assert.equal(clause(C, 'The Customer must check the Supplier’s work before the Customer’s payment.', P).ok, true); assert.equal(clause(C, 'The Customer must check the Customer’s work before payment.', P).ok, false);
});
test('words that weigh: each is missed when it goes, and each has its other ways of being said', () => {
  const P = ['Buyer', 'Seller'], r = (a, b) => clause(a, b, P, ''), gone = (a, b, w) => assert.ok(r(a, b).lost.includes(w), `${b}: ${JSON.stringify(r(a, b))}`), fine = (a, b) => assert.deepEqual(r(a, b).lost.concat(r(a, b).added), [], b);
  const now = 'The Seller shall tell the Buyer immediately if any goods are damaged.'; gone(now, 'The Seller must tell the Buyer if any goods are damaged.', 'immediately'); fine(now, 'The Seller must tell the Buyer at once if any goods are damaged.'); fine(now, 'The Seller must tell the Buyer without delay if any goods are damaged.');
  gone('The parties may end this by mutual consent.', 'The parties may end this by consent.', 'mutual'); fine('The parties may end this by mutual consent.', 'The parties may end this if both consent.'.replace('if ', 'when ').replace('when both consent', 'jointly by consent'));
  gone('The Buyer may return goods in original packaging.', 'The Buyer may return goods in good packaging.', 'original'); fine('The Buyer may read the original contract.', 'The Buyer may read the contract.'); gone('The Seller shall pay it in full.', 'The Seller must pay it.', 'in full'); fine('The Seller shall pay it in full.', 'The Seller must pay all of it.');
  gone('The Buyer shall take reasonable care.', 'The Buyer must take care.', 'reasonable'); fine('The Buyer shall take reasonable care.', 'The Buyer must take proper care.'); gone('The Buyer has an exclusive right to sell.', 'The Buyer has a right to sell.', 'exclusive'); fine('The Buyer has an exclusive right to sell.', 'The Buyer has the sole right to sell.');
  gone('The Buyer shall not sell elsewhere.', 'The Buyer must not sell.', 'elsewhere'); gone('The Seller shall ship each order on accepting it.', 'The Seller must ship each order on receiving it.', 'accepting'); gone('The price is due when the form is signed.', 'The price is due when the form is sent.', 'signing'); gone('The Seller shall replace a faulty part.', 'The Seller must repair a faulty part.', 'replacing');
  gone('The cost in any year shall not exceed 8% of the annual charge.', 'The cost must not exceed 8% of the annual charge.', 'in any one period'); fine('The cost in any year shall not exceed 8% of the annual charge.', 'The cost each year must not exceed 8% of the annual charge.'); assert.ok(r('The Buyer shall pay.', 'The Buyer must pay. The Seller should say so.').added.includes('should')); assert.ok(!r('The Buyer shall pay if it should win.', 'The Buyer must pay should it win.').added.includes('should'));
  assert.ok(r('The Buyer shall pay a bonus.', 'The Buyer must decide whether to pay a bonus.').added.includes('choice')); assert.ok(!r('The Buyer may choose the bonus.', 'The Buyer may decide the bonus.').added.includes('choice')); assert.ok(r('The Buyer may extend the hire.', 'The Buyer may ask to extend the hire.').added.includes('asking first')); assert.ok(!r('The Buyer may request a longer hire.', 'The Buyer may ask for a longer hire.').added.includes('asking first'));
});
test('which ones, what is handed over, when the clock starts, and the day itself', () => {
  const P = ['Buyer', 'Seller'], lost = (a, b) => clause(a, b, P, '').lost;
  assert.deepEqual(lost('The Buyer shall not run shops that compete with the Seller.', 'The Buyer must not run shops.'), ['that compete with the Seller']); assert.deepEqual(lost('The Buyer shall not run shops that compete with the Seller.', 'The Buyer must not run competing shops.'), []); assert.deepEqual(lost('The Buyer shall not run shops that compete with the Seller.', 'The Buyer must not run shops near the Seller.'), ['that compete with the Seller']);
  assert.deepEqual(lost('The Seller shall help the person who is the Buyer.', 'The Seller must help the Buyer.'), []); assert.deepEqual(lost('The Seller shall ensure that goods arrive.', 'The Seller must get them there.'), []); assert.deepEqual(lost('The Seller shall repair any unit reported within ten days.', 'The Seller must repair any unit within ten days.'), ['reported within']); assert.deepEqual(lost('The Seller has listed within ten days.', 'The Seller did so in ten days.').filter((x) => /listed/.test(x)), []);
  assert.deepEqual(lost('The Seller shall give the Buyer the entry code.', 'The Seller must give the Buyer something.'), ['shall give the Buyer the entry code']); assert.deepEqual(lost('The Seller shall give the Buyer the entry code.', 'The Seller must hand the Buyer the code.'), []); assert.deepEqual(lost('The Seller shall supply 5 of it to me.', 'The Seller must supply 5.'), []);
  const clock = 'The Seller shall pay within ten days of the sale.'; assert.deepEqual(lost(clock, 'The Seller must pay within ten days.'), ['when the time starts']); assert.deepEqual(lost(clock, 'The Seller must pay within ten days after the sale.'), []); assert.deepEqual(lost(clock, 'The Seller must pay within nine days.'), ['number 10 day']); assert.deepEqual(lost('The Seller shall pay within ten days.', 'The Seller must pay within ten days.'), []);
  assert.deepEqual(lost('The Seller shall leave on 14 May 2027.', 'The Seller must leave by 14 May 2027.'), ['on that day']); assert.deepEqual(lost('The Seller shall leave on 14 May 2027.', 'The Seller must leave by May 14, 2027.'), ['on that day']); assert.deepEqual(lost('The Seller shall leave on 14 May 2027.', 'On 14 May 2027 the Seller must leave.'), []);
  assert.deepEqual(lost('The Seller shall leave by 1 May 2027.', 'The Seller must leave by May 2027.'), ['date 1']); assert.deepEqual(lost('The Seller shall leave by 1 May 2027.', 'The Seller must leave by May 1, 2027.'), []); assert.deepEqual(lost('The Seller shall leave by 11 May 2027.', 'The Seller must leave by 11 May 2027.'), []);
});
