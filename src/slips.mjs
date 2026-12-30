// slips.mjs: three things the marks do not show, counted from the recorded answers. Neither changes a verdict.
//   debt(text)     → 1 when the sentence that gives the number says it as money lost or owed. "Reza loses $82" has the right
//                    number for "how many dollars does Reza get back?" and says it the wrong way round
//   english(text)  → 1 when an answer that should be in another language has a plain English word in it
//   short(text, lang, sum, book)  → 1 when round 5's rule takes the answer, or would have but for being short. That rule takes the
//                    listed word out before it looks for everyday words, so "Reza trouve 27 flèches." has none left and
//                    fails, though it is perfect French. One everyday word is given back here, and nothing else changes
// Pure and total.
import { properly } from './round5.mjs';
const DEBT = /\b(?:lose|loses|lost|loss|losing|owe|owes|owed|spend|spends|pay|pays|short|debe|doit)\b|\b(?:pierd|perd)|[-−]\s?\\?\$?\s?\d/i;
const ENGLISH = /\b(?:the|it takes|takes|has|have|for|there|are|is|left|now|gets|each|will|with|and)\b/i;
export function debt(text) {
  if (typeof text !== 'string') return 0;
  const last = text.split(/(?<=[.!?])\s+|\n+/).filter((x) => /\d/.test(x)).pop();
  return last && DEBT.test(last.replace(/^\s*- /, '')) ? 1 : 0;
}
export function english(text) { return typeof text === 'string' && ENGLISH.test(text) ? 1 : 0; }
const GIVEN = { spanish: 'el', french: 'le' };
export function short(text, lang, sum, book) {
  return typeof text === 'string' && Object.hasOwn(GIVEN, lang) && properly(lang, `${text} ${GIVEN[lang]}`, sum, book) ? 1 : 0;
}
export default { debt, english, short };
