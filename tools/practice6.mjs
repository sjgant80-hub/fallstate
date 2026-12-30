// practice6.mjs: the checker's practice and the dress rehearsal. 77 clauses the files never practised on: 17 from the sample contracts of Privilege, the matter
// reader inside Sovereign Law, and 60 written by another hand than the practice, between parties it never met.
//   node tools/practice6.mjs     -> data/practice-6.json
// They were first meant as the exam. The checker was then practised on them (tools/planted6.mjs), so the exam is a fresh set: tools/exam6.mjs
import { writeFileSync } from 'node:fs';
const REAL = { 'Landlord|Tenant': `The Tenant shall pay rent of £950 on the first day of each month by standing order.
The Landlord holds the deposit of £1,100 in a government-approved scheme and shall give the Tenant the prescribed information within thirty days.
The Landlord shall keep the structure, the heating and the plumbing in repair.
The Tenant shall report any defect within seven days of finding it.`, 'Supplier|Customer': `The Supplier shall invoice each milestone listed in the Schedule when it is reached, and the Customer shall pay each invoice within thirty days of receipt.
The Customer shall not withhold or set off any sum due unless it has given written notice of the withholding at least five working days before the due date, stating the amount and the reason.
The Supplier shall complete the Works by 30 April 2026.
If the Supplier fails to complete by that date the Customer may deduct liquidated damages of 0.5% of the price for each full week of delay.
The date for completion is extended by any period of delay caused by the Customer or its architect, including late access to the premises or late approval of drawings.
The Supplier shall give a written quotation for a variation within five working days of a request, and the variation price is added to the price once the quotation is signed.
The Customer may retain 5% of each invoice until twelve months after Completion.
The Customer shall release the retention within fourteen days of the end of that twelve months, less any sum properly claimed for defects notified in writing.
The Supplier shall make good at its own cost any defect in the Works notified in writing within twelve months of Completion.
The Supplier shall begin the work of making good within ten working days of the notice.
The Supplier shall maintain public liability insurance of not less than £5,000,000 for each claim during the Works.
The Supplier’s total liability under or in connection with this Agreement shall not exceed the price.
The Supplier may suspend the Works on seven days’ written notice if any undisputed sum remains unpaid after its due date.` };
const NEW = { 'Venue|Promoter': `The Promoter shall pay a booking fee of £2,750 within ten days of signing this Agreement.
The Venue may cancel the event if fewer than 80 tickets have been sold by 1 September 2027.
The Promoter shall not admit more than 450 people to the main hall at any time.
The Venue shall return the damage deposit within fourteen days of the event unless repairs are needed.
The Promoter shall clear the premises by midnight on the day of the event.
Neither party shall advertise the event before the Venue has confirmed the date in writing.`, 'Clinic|Dentist': `The Dentist shall give the Clinic at least six weeks’ written notice of any planned absence.
The Clinic shall pay the Dentist 45% of the fees received for private treatment.
The Dentist shall not treat patients of the Clinic elsewhere for nine months after this Agreement ends.
The Clinic may inspect the Dentist’s clinical records on two working days’ notice.
The Dentist shall hold professional indemnity cover of not less than £10,000,000.
The Clinic shall provide a nurse on every day the Dentist attends, except on Saturdays.`, 'University|Sponsor': `The Sponsor shall pay £60,000 in three equal instalments, the first of which is due on 1 October 2026.
The University shall send the Sponsor a written report within sixty days of the end of each academic year.
The University may publish the results once the Sponsor has had thirty days to comment.
The Sponsor shall not use the name of the University in advertising without its written consent.
The Sponsor may withdraw its funding on three months’ notice if the lead researcher leaves.
The University shall keep the Sponsor’s confidential information secret for seven years.`, 'Council|Operator': `The Operator shall empty every public bin at least twice a week between May and September.
The Council may deduct £150 for each collection the Operator misses.
The Operator shall answer any complaint within three working days of receiving it.
The Council shall not reduce the service area without giving the Operator ninety days’ notice.
The Operator shall not start work before 7am or finish after 9pm.
The Council’s deductions in any year shall not exceed 8% of the annual charge.`, 'Manufacturer|Distributor': `The Distributor shall order at least 1,200 units in each calendar year.
The Manufacturer may raise its prices once a year by no more than 4%.
The Distributor shall not sell competing products in the Territory during the Term.
The Manufacturer shall replace any faulty unit reported within twenty-one days of delivery.
If the Distributor misses the minimum order for two years running, the Manufacturer may end its exclusive rights.
The Manufacturer shall deliver each order within six weeks of accepting it.`, 'Trustees|Settlor': `The Trustees may lend money to a beneficiary up to a limit of £25,000.
The Trustees shall meet at least twice in every calendar year.
The Settlor shall not take any benefit from the Trust Fund.
The Trustees shall not sell the Property while the Settlor is alive unless the Settlor agrees in writing.
The Settlor may remove a trustee by giving twenty-eight days’ written notice.
The Trustees shall keep accounts and send a copy to the Settlor by 31 July each year.`, 'Insurer|Policyholder': `The Policyholder shall tell the Insurer about any theft within forty-eight hours of finding it.
The Insurer shall not pay the first £350 of any claim.
The Insurer may cancel this Policy by giving seven days’ notice if the premium is not paid.
The Policyholder may cancel within fourteen days of the start date and receive a full refund.
The Insurer shall pay no more than £1,500 for any single item unless it is listed in the Schedule.
The Policyholder shall not admit liability for an accident without the Insurer’s written consent.`, 'Host|Guest': `The Guest shall leave the property by 10am on the day of departure.
The Host may keep up to £200 of the deposit to cover extra cleaning.
The Guest shall not bring any pet to the property unless the Host has agreed in writing.
The Host shall refund half of the price if the Guest cancels at least thirty days before arrival.
The Guest shall not smoke anywhere in the property.
The Host shall give the Guest the entry code at least 24 hours before arrival.`, 'Vendor|Purchaser': `The Purchaser shall pay a deposit of 10% of the purchase price on exchange of contracts.
The Vendor shall give vacant possession on 14 February 2027.
If completion is late, the Purchaser shall pay interest at 5% a year above the base rate until the price is paid.
The Vendor shall not remove any fixture listed in the inventory.
The Purchaser may inspect the property twice before completion on 24 hours’ notice.
The Vendor shall pay all outgoings up to and including the completion date.`, 'Studio|Performer': `The Performer shall attend rehearsals from 9.30am on Monday to Thursday.
The Studio shall pay the Performer £480 for each day of filming within twenty-eight days.
The Performer shall not cut or colour their hair until filming has finished.
The Studio may extend filming by up to five days at the same daily rate.
The Studio shall pay for travel when the Performer has to travel more than 20 miles.
The Performer may not end this Agreement during filming except for a serious breach by the Studio.` };
const rows = []; let n = 0;
for (const [from, set] of [['sample contract', REAL], ['written by hand', NEW]]) for (const [p, text] of Object.entries(set)) for (const s of text.split('\n')) { const parties = p.split('|'), here = parties.filter((x) => s.includes(`the ${x}`) || s.includes(`The ${x}`) || s.includes(`the ${x}’s`)); rows.push({ text: s, parties, you: here[n++ % here.length], from }); }
if (rows.length !== 77 || rows.some((r) => !r.you)) throw new Error('the set is not whole');
writeFileSync('data/practice-6.json', JSON.stringify({ note: 'Round 6. One clause at a time, each said in three modes. The checker was practised on these, so none of them is in the exam.', clauses: rows }, null, 1) + '\n'); console.log(rows.length, 'clauses');
