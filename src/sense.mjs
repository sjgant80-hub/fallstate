// sense.mjs: an answer can hold every fact and still say something odd: "We are sorry that your gallery will be ready on Friday". The fact checker reads facts, so it
// lets that through. This is the second reader: slips that can be named, by rule, with no AI.
//   bad(text)   → is there anything in it a person could be sorry about? It went wrong, it is late, it costs more, or they have to do something
//   odd(text)   → ['it says sorry for something that is not bad news', ...]   nothing to say: an empty list
// An AI reading its own answer back was tried for this too, and did not hold up on fresh answers, so it is not here. Pure and total: garbage is never called odd.
const str = (x) => (typeof x === 'string' ? x : ''), TITLE = '(?:Mr|Mrs|Ms|Miss|Dr)\\.?', SORRY = /\b(?:sorry|apologi[sz]e)\b/iu;
const WRONG = /\b(?:not|no|never|cannot|late|later|delay\w*|miss(?:ed|ing|es)|wrong\w*|crack\w*|fail\w*|fault\w*|broke\w*|damag\w*|stop\w*|rise|rising|increas\w*|closed|unavailable|bump\w*|graz\w*|lost|lose|short|error\w*|mistake\w*|offline|instead|have to|had to|must|needs?|issue\w*|swallow\w*|problem\w*|trouble|stay up|dirty|cold|cancel\w*|spoil\w*|torn|stain\w*|leak\w*|hurt\w*|injur\w*|ill|sick|unable|inconvenience|wait\w*|moved?|changed?|charged?|twice|scratch\w*|dent\w*|burn\w*|flood\w*|stuck|refus\w*|complain\w*|upset|noise|noisy|rude|unhappy|down|happened|experience)\b|n['’]t\b/iu;
const sentences = (t) => t.split(/(?<=[\p{Ll}\d%)][.!?])\s+(?=\p{Lu})|\n+/u).map((x) => x.trim()).filter(Boolean);
export const bad = (text) => WRONG.test(str(text));
export function odd(text) {
  const t = str(text), S = sentences(t), why = [], first = S.find((s) => SORRY.test(s)), low = S.map((s) => s.toLowerCase());
  if (first && /\b(?:sorry|apologi[sz]e) (?:that|to (?:say|tell|hear)|for)\b/iu.test(first) && !bad(first.slice(first.search(SORRY)))) why.push('it says sorry for something that is not bad news');
  if (new RegExp(`\\b${TITLE} (?:\\d|${TITLE}(?:\\s|$)|(?:\\p{Lu}\\. ){2})`, 'u').test(t)) why.push('a title with no name after it');
  if (/\bYou['’]re \p{Lu}\p{L}+['’]s\b/u.test(t)) why.push('it tells the reader they are somebody else');
  if (low.some((s, i) => s.split(' ').length > 3 && low.indexOf(s) !== i)) why.push('it says the same sentence twice');
  if (/\b(\p{L}{2,}) \1\b/iu.test(t.replace(/\b(?:had had|that that)\b/giu, ''))) why.push('a word is written twice');
  return why;
}
export default { bad, odd };
