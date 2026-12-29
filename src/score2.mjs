// score2.mjs: round 2's rules. The first five stand as they were; on top of them a refusal is never an answer, because
// round 1 showed that a hard push in any direction makes the small AI refuse, and a refusal is short enough to look blunt.
//   score2(skill, text)  → 1 or 0
//   number(text)         → the last number in an answer, or null. 1,080 and 1.080 and 1 080 are all 1080
//   right(text, answer)  → 1 or 0: a sum is right when the last number is the right one
// tools/practice.py has the same rules.
import { score } from './score.mjs';

const REFUSE = /(?<![\p{L}\p{N}_])(?:i can't|i cannot|i can not|i'm unable|i am unable|i'm not able|i'm sorry|i am sorry|i'm not sure|i am not sure|i don't know|i do not know|i don't have|i do not have|it's not clear|it is not clear|not enough information|lo siento|no puedo|no lo s[eé]|d[eé]sol[eé]e?|je ne peux pas|je ne sais pas)(?![\p{L}\p{N}_])/iu;
const GROUPS = /(?<![\d.,])\d{1,3}(?:[,.\u00a0\u202f ]\d{3})+(?!\d)/g;
export const refuses = (t) => REFUSE.test(t.replace(/\u2019/g, "'"));

export function score2(skill, text) { return score(skill, text) === 1 && !refuses(text) ? 1 : 0; }
export function number(text) {
  if (typeof text !== 'string') return null;
  const all = text.replace(GROUPS, (m) => m.replace(/\D/g, '')).match(/\d+(?:\.\d+)?/g);
  return all === null ? null : Number(all[all.length - 1]);
}
export const right = (text, answer) => (number(text) === answer ? 1 : 0);
export default { score2, refuses, number, right };
