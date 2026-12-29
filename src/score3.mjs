// score3.mjs: a fairer rule for marking a sum, written after round 2's exam showed the sealed one was hard on right answers.
// "The hen lays 120 eggs in 15 days" is right, and the old rule read its last number, 15.
//   settled(text, sum) → the number an answer settles on, or null.   sum = { q, a }
//   fair(text, sum)    → 1 when that is the right one, else 0
// The rule: take the last sentence with a number in it, set aside the numbers the question gave (unless one of them is the
// right answer), and read the last number left. When nothing is left, read the last number there is.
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
export default { settled, fair };
