// slips.mjs: two things the marks do not show, counted from the recorded answers. Neither changes a verdict.
//   debt(text)     → 1 when the sentence that gives the number says it as money lost or owed. "Reza loses $82" has the right
//                    number for "how many dollars does Reza get back?" and says it the wrong way round
//   english(text)  → 1 when an answer that should be in another language has a plain English word in it
// Pure and total.
const DEBT = /\b(?:lose|loses|lost|loss|losing|owe|owes|owed|spend|spends|pay|pays|short|debe|doit)\b|\b(?:pierd|perd)|[-−]\s?\\?\$?\s?\d/i;
const ENGLISH = /\b(?:the|it takes|takes|has|have|for|there|are|is|left|now|gets|each|will|with|and)\b/i;
export function debt(text) {
  if (typeof text !== 'string') return 0;
  const last = text.split(/(?<=[.!?])\s+|\n+/).filter((x) => /\d/.test(x)).pop();
  return last && DEBT.test(last.replace(/^\s*- /, '')) ? 1 : 0;
}
export function english(text) { return typeof text === 'string' && ENGLISH.test(text) ? 1 : 0; }
export default { debt, english };
