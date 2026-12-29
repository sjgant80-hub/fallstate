// think.mjs: how a finished thought is handed to the skill. The AI thinks first with the file out. Its own plain answer is
// then put beside the question, and the skill writes the reply. Not one word of this says what the skill is.
//   beside(question, thought)  → the question with the thought beside it, or the question alone when there is no thought
// The words are the ones the files practised on and sat their exam with (tools/exam3.py), so they must not drift.
// Pure and total.
const text = (x) => (typeof x === 'string' ? x : '');
export const THOUGHT = 200;   // the longest thought, in the AI's own pieces of words, in the practice, the exam and the page
export function beside(question, thought) {
  const q = text(question), t = text(thought).trim();
  return t === '' ? q : `${q}\n\nNotes, already checked:\n${t}`;
}
export default { THOUGHT, beside };
