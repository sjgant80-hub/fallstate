// reader.mjs: the second reading. When the rules find nothing wrong with a rewrite, the same AI is asked whether it says the
// same thing, and a small file made for that one question says what its state means: keep, or hold back. The AI's own Yes or
// No is not used. A bigger AI marked thousands of practice rewrites, and the file is those marks folded into one direction.
//   question(mode, clause, you, text) → what the AI is asked. A letter is read with the client's name put back
//   score(states, file)               → a number: 0 or more is keep. states = [layers × d], one row after each layer, at the
//                                       question's last place. file = { layer, v, at }: v · state − at. null if they do not fit
// Pure and total.
const str = (x) => (typeof x === 'string' ? x : ''), list = (x) => (x && typeof x.length === 'number' && typeof x !== 'string' ? x : []);
export const back = (text, you) => (str(you) ? str(text).replace(/\b[Yy]our\b/g, () => `the ${you}'s`).replace(/\b[Yy]ou\b/g, () => `the ${you}`) : str(text));
export const question = (mode, clause, you, text) => `Clause: ${str(clause)}\nRewrite: ${mode === 'letter' ? back(text, you) : str(text)}\n\nDoes the rewrite keep exactly the same legal meaning: the same people doing the same things, on the same conditions? Answer Yes or No.`;
export function score(states, file) {
  const v = list(file?.v), d = v.length, s = list(states), at = file?.layer * d;
  if (!d || !Number.isInteger(file.layer)) return null;
  let sum = -file.at;
  for (let i = 0; i < d; i++) sum += v[i] * s[at + i];
  return Number.isFinite(sum) ? sum : null;   // a state too short, or a mark that is missing, ends here
}
export default { back, question, score };
