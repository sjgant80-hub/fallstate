// exam6.mjs: round 6's exam. 77 clauses written after every rule, file, try and mark was chosen, between parties that neither the
// practice nor the checker ever met. Nothing was run on them before the seal.   node tools/exam6.mjs     -> data/questions-6.json
import { writeFileSync } from 'node:fs';
const NEW = { 'Designer|Retailer': `The Retailer shall pay the Designer a royalty of 6% of net sales within thirty days of the end of each quarter.
The Retailer shall not grant any sub-licence without the prior written consent of the Designer.
The Designer may inspect the Retailer’s accounts once in any calendar year on fourteen days’ notice.
If the Retailer’s sales fall below £40,000 in any year, the Designer may make the licence non-exclusive.
The Retailer shall mark every product with the Designer’s name.
The Designer shall defend any claim that the design infringes the rights of another person.
The Retailer shall stop using the design within sixty days of the end of this Agreement.`, 'Roaster|Cafe': `The Cafe shall pay an initial fee of £18,500 on signing this Agreement.
The Roaster shall train up to three of the Cafe’s staff at no charge.
The Cafe shall keep the shop open from 8am to 6pm, Monday to Saturday.
The Cafe shall buy its coffee only from the Roaster.
The Roaster shall not open another shop within two miles of the Cafe’s shop.
The Cafe may sell the business if the Roaster has approved the buyer in writing.
The Cafe shall refit the shop at least once every five years.`, 'Press|Translator': `The Translator shall deliver the finished translation by 15 March 2027.
The Press shall pay half of the fee on signing and the rest within twenty-one days of accepting the translation.
The Press shall not change the translation without showing the changes to the Translator.
The Translator’s name shall appear on the title page, and the Press shall not leave it out.
If the Press has not published the book within two years, the Translator may take back the rights.
The Translator shall correct the proofs within ten days of receiving them.
The Press shall give the Translator six free copies of the book.`, 'Haulier|Merchant': `The Merchant shall pack the goods so that they can be carried safely.
The Haulier shall deliver the goods within 72 hours of collecting them.
The Haulier’s liability for lost goods shall not exceed £800 per tonne.
The Merchant shall tell the Haulier in writing before sending any dangerous goods.
The Haulier may sell the goods if the Merchant has not paid within ninety days of the invoice.
The Merchant shall report any damage within three days of delivery.
The Haulier shall not hand the goods to a subcontractor unless the Merchant agrees.`, 'Brewery|Publican': `The Publican shall buy at least 200 barrels of beer from the Brewery in each year.
The Brewery shall keep the roof and the outside walls in repair, and the Publican shall keep the inside in repair.
The Publican may sell guest beers on Fridays and Saturdays only.
The Brewery may raise the rent once every three years.
The Publican shall not make any alteration to the bar without the Brewery’s consent.
The Brewery shall collect empty barrels within five working days of being asked.
The Publican shall pay the Brewery by direct debit on the last day of each month.`, 'Festival|Trader': `The Trader shall pay £375 for a pitch no later than 1 May 2027.
The Trader shall not sell alcohol at the pitch.
The Festival shall provide electricity from 7am until midnight on each day of the event.
The Trader shall take away all of its rubbish before leaving the site.
The Festival may move the Trader to another pitch if safety requires it.
If the Festival is cancelled because of the weather, the Trader shall receive a refund of 60% of the pitch fee.
The Trader shall hold a food hygiene certificate that is less than two years old.`, 'Firm|Apprentice': `The Apprentice shall work 37.5 hours each week.
The Firm shall pay the Apprentice £2,900 on the 28th day of each month.
The Apprentice may take 25 days of paid holiday in each year, in addition to public holidays.
Either party may end the employment on eight weeks’ written notice.
The Apprentice shall not work for a competitor for six months after leaving.
The Firm may ask the Apprentice to work overtime, but not more than ten hours in any week.
The Apprentice shall return the laptop and the keys on the last day of work.`, 'Auctioneer|Consignor': `The Auctioneer may charge a commission of 12.5% of the hammer price.
The Auctioneer shall not sell any lot below the reserve price.
The Consignor shall not bid on its own lots.
The Auctioneer shall pay the Consignor within twenty-eight days of the sale, provided that the buyer has paid.
The Consignor may withdraw a lot up to seven days before the auction on payment of £90.
The Consignor confirms that it owns every lot and that no one else has a claim to it.
The Auctioneer shall insure each lot from collection until the sale.`, 'Library|Reader': `The Reader may keep a book for up to four weeks.
The Reader may renew a loan twice, unless another person has asked for the book.
The Library may charge 25p for each day a book is late, up to a maximum of £10.
The Reader shall pay for any book that is lost or damaged.
The Library shall not tell anyone what the Reader has read, except where the law requires it.
The Reader shall not lend the card to anyone else.
The Library shall send a reminder two days before a loan is due.`, 'Warehouse|Depositor': `The Warehouse shall keep the goods at a temperature below 5 degrees.
The Depositor shall pay storage charges weekly in advance.
The Warehouse may refuse to release the goods until all charges have been paid.
The Depositor may visit the goods between 9am and 4pm on any working day.
The Warehouse shall tell the Depositor immediately if any goods are damaged.
The Depositor shall remove the goods within fifteen days of the end of this Agreement.
The Warehouse shall not be liable for damage caused by flood or fire unless it was careless.`, 'Club|Coach': `The Coach shall run at least three training sessions each week during the season.
The Club shall pay the Coach a bonus of £5,000 if the team finishes in the top four.
The Coach shall not speak to the newspapers about a player without the Club’s written permission.
The Club may end this Agreement immediately if the Coach is banned from the sport.
The Club shall pay the Coach’s travel costs for every away match.
The Coach shall hold a valid first aid certificate throughout this Agreement.
The Coach may bring one assistant, whose wages the Club shall pay.` };
const rows = []; let n = 0;
for (const [p, text] of Object.entries(NEW)) for (const s of text.split('\n').filter(Boolean)) { const parties = p.split('|'), here = parties.filter((x) => new RegExp(`\\b[Tt]he ${x}\\b`, 'u').test(s)); rows.push({ text: s, parties, you: (here.length ? here : parties)[n++ % (here.length || 2)], from: 'written for the exam' }); }
if (rows.length !== 77 || rows.some((r) => !r.you)) throw new Error('the exam is not whole');
writeFileSync('data/questions-6.json', JSON.stringify({ note: 'Round 6. One clause at a time, each said in three modes. Written last, and run by nothing before the seal.', clauses: rows }, null, 1) + '\n'); console.log(rows.length, 'clauses');
