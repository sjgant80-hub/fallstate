// score3.mjs: a fairer rule for marking a sum, written after round 2's exam showed the sealed one was hard on right answers.
// "The hen lays 120 eggs in 15 days" is right, and the old rule read its last number, 15.
//   settled(text, sum) → the number an answer settles on, or null.   sum = { q, a }
//   fair(text, sum)    → 1 when that is the right one, else 0
// The rule: take the last sentence with a number in it, set aside the numbers the question gave (unless one of them is the
// right answer), and read the last number left. When nothing is left, read the last number there is.
//   named(text, sum)   → 1 when the sentence that gives the number also names the thing the question counts, else 0
// "Lucy has 11 toys" has the right number and is still no answer to how many coins. The thing is the word after "How many",
// or the unit the question ends on; a question that names neither asks for the number alone. For answers in English.
// Pure and total.
const NUMBER = /\d+(?:\.\d+)?/g, GROUPED = /(?<![\d.,])(\d{1,3})((?:[,.\u00a0\u202f ]\d{3})+)(?!\d)/g;
const numbers = (t) => (t.match(NUMBER) || []).map(Number);
const known = (s) => s !== null && typeof s === 'object' && typeof s.q === 'string' && Number.isFinite(s.a);
export function settled(text, sum) {
  if (typeof text !== 'string' || !known(sum)) return null;
  const said = text.replace(GROUPED, (_, a, b) => a + b.replace(/\D/g, '')).split(/(?<=[.!?])\s+|\n+/).map(numbers).filter((n) => n.length).pop();
  if (!said) return null;
  const given = numbers(sum.q), left = said.filter((x) => x === sum.a || !given.includes(x));
  return (left.length ? left : said).pop();
}
export const fair = (text, sum) => (known(sum) && settled(text, sum) === sum.a ? 1 : 0);
const root = (w) => w.toLowerCase().replace(/(met|lit)er/, '$1re').replace(/(?:es|s)$/, '');
export function named(text, sum) {
  if (typeof text !== 'string' || !known(sum)) return 0;
  const last = text.split(/(?<=[.!?])\s+|\n+/).filter((x) => numbers(x).length).pop();
  if (!last) return 0;
  const m = /\bhow many (?:more )?([a-z]+)/i.exec(sum.q) || /\bin ([a-z]+)\?$/i.exec(sum.q);
  if (!m) return 1;
  const thing = root(m[1]);
  return (last.match(/\p{L}+/gu) || []).some((w) => root(w) === thing) || (thing === 'dollar' && last.includes('$')) ? 1 : 0;
}
export default { settled, fair, named };
