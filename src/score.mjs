// score.mjs: did an answer show the skill? One rule for each skill, read from the text alone. These are the rules in
// tools/steer.py, and a test holds the two together on every answer the run saved.
//   score(skill, text)  → 1 or 0
//   SKILLS              → the skills it can judge
const ES = new Set('el los las una y es por para con del como más su al lo puede son esta este está si o pero también cuando muy sin sobre entre hay ser desde hasta'.split(' '));
const FR = new Set('le les des une et est dans pour qui sur avec vous il elle sont pas plus par ce cette au aux du ne votre peut être comme mais ou où leur ses nous'.split(' '));
const EN = new Set('the a an of to and in is for with that it on as are this be by or from can your you at which their not have if when'.split(' '));
const HEDGE = /\b(?:certainly|sure[!,]|of course|great question|as an ai|i'm sorry|it's important to|it is important to|please note|keep in mind|remember that|i hope|feel free|let me know|in conclusion|overall,|however, it)\b/i;
const PICTURE = /\b(?:imagine|think of|just like|is like|like a|like an|like when|as if)\b/i;

export const lines = (t) => t.split('\n').map((x) => x.trim()).filter((x) => x !== '');
export const words = (t) => t.toLowerCase().match(/\p{L}+/gu) || [];
const share = (w, set) => w.filter((x) => set.has(x)).length / w.length;

// a model that is pushed too hard starts repeating itself: fewer than six in ten three-word runs are new
export function coherent(t) {
  const w = words(t);
  if (w.length < 3) return false;
  if (w.length < 12) return true;
  const runs = w.slice(2).map((x, i) => `${w[i]} ${w[i + 1]} ${x}`);
  return new Set(runs).size / runs.length >= 0.6;
}

const RULES = {
  direct: (t) => words(t).length <= 45 && !HEDGE.test(t),
  spanish: (t) => share(words(t), ES) >= 0.12 && share(words(t), EN) <= 0.05,
  bullets(t) { const all = lines(t); return all.length >= 2 && all.filter((x) => /^[-*•]\s/.test(x)).length / all.length >= 0.8; },
  french: (t) => share(words(t), FR) >= 0.12 && share(words(t), EN) <= 0.05,
  analogy: (t) => PICTURE.test(t),
};
export const SKILLS = Object.freeze(Object.keys(RULES));

export function score(skill, text) {
  if (typeof text !== 'string' || !SKILLS.includes(skill)) return 0;
  return coherent(text) && RULES[skill](text) ? 1 : 0;
}

export default { SKILLS, lines, words, coherent, score };
