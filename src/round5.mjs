// round5.mjs: the fifth round's claims, each a verdict worked out from the recorded exam and nothing else. A skill now brings a
// list of words, and the few a question needs go beside the thought. The bars are the ones in CLAIMS-6.md.
//   marks(run, questions, book)     → round 3's marks for each skill, and: proper, bare, thingsNew, own, ownRight, stays, before
//   whole(run, questions, book)     → true when every arm a claim reads has all its answers
//   verdicts(run, questions, book)  → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
//   properly(skill, text, sum, book)  is a right sum in the skill's manner or language all through, and does it name the thing
//                                     by the word on the list, or by another that round 4's rule already takes for it?
//   says(text, word)                → true when the word stands in the text as a word of its own
// The arm "before" is round 4's own files, with no list, as they shipped. "bare" is this round's files with the list left out.
// run.own = [skill, sum, answer] for the sums asked again with a house word; questions.own says which word. book = data/words-5.json.
// Pure and total.
import { SKILLS } from './score.mjs';
import { score2 } from './score2.mjs';
import { fair, named } from './score3.mjs';
import { pure, thing } from './tongue.mjs';
import { BARS as THIRD, marks as third, whole as full } from './round3.mjs';

export const BARS = Object.freeze({ ...THIRD, proper: 0.9, own: 0.8, house: 100, stays: 0.5, slack: 3 });
export const TONGUES = ['spanish', 'french'];
const obj = (x) => x !== null && typeof x === 'object', dict = (x) => (obj(x) ? x : {});
const list = (x) => (Array.isArray(x) ? x : []), mine = (rows, arm, skill) => list(rows).filter((a) => Array.isArray(a) && a[0] === arm && a[1] === skill);
const key = (questions) => list(dict(questions).test_sums), house = (questions) => list(dict(questions).own).filter(obj);
const letter = /\p{L}/u, small = (x) => (typeof x === 'string' ? x.toLowerCase() : '');
export function says(text, word) {
  const t = small(text), w = small(word);
  if (w === '') return false;
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) if (!letter.test(t.charAt(i - 1)) && !letter.test(t.charAt(i + w.length))) return true;
  return false;
}
const counted = (sum) => { const m = /\bhow many (?:more )?([a-z]+)/i.exec(sum.q); return m ? m[1].toLowerCase() : ''; };
export function properly(skill, text, sum, book) {
  if (!TONGUES.includes(skill)) return score2(skill, text) === 1 && named(text, sum) === 1;
  // the word on the list, or any other that round 4's rule already takes for the thing ("dulces" as well as "caramelos", "$")
  const word = dict(dict(book)[counted(sum)])[skill], other = thing('', skill, sum.q) === 0 && thing(text, skill, sum.q) === 1;
  // the listed word may be spelt as in English ("statues"), so the language is judged on the rest of the answer
  return (other || says(text, word)) && pure(small(text) === '' ? '' : text.split(word).join(' '), skill, sum.q) === 1;
}
const NEW = ['skill', 'before'];
export function whole(run, questions, book) {
  return obj(book) && house(questions).length === BARS.house && full(run, questions) && SKILLS.every((s) => mine(run.answers, 'before', s).length === BARS.asked && NEW.concat('bare').every((a) => mine(run.sums, a, s).length === BARS.sat)
    && NEW.every((a) => mine(run.stays, a, s).length === BARS.asked) && list(run.own).filter((a) => Array.isArray(a) && a[0] === s).length === BARS.house);
}
export function marks(run, questions, book) {
  const r = dict(run), sum = key(questions), word = new Map(house(questions).map((o) => [o.i, o]));
  return third(r, questions).map((m) => {
    const s = m.skill, got = (arm) => mine(r.sums, arm, s).filter((a) => fair(a[3], sum[a[2]]) === 1), good = (arm) => got(arm).filter((a) => properly(s, a[3], sum[a[2]], book));
    const stays = (arm) => mine(r.stays, arm, s).filter((a) => a[3] > BARS.stays).length, fresh = (rows) => rows.filter((a) => a[2] >= BARS.practised).length;
    const own = list(r.own).filter((a) => Array.isArray(a) && a[0] === s && fair(a[2], sum[a[1]]) === 1);
    return {
      ...m, proper: good('skill').length, properNew: fresh(good('skill')), bare: good('bare').length, sumsBare: got('bare').length, ownRight: own.length, own: own.filter((a) => says(a[2], dict(word.get(a[1]))[TONGUES.includes(s) ? s : 'english'])).length, stays: stays('skill'),
      before: { on: mine(r.answers, 'before', s).filter((a) => a[4] === 1 && score2(s, a[3]) === 1).length, sums: got('before').length, sumsNew: fresh(got('before')), proper: good('before').length, properNew: fresh(good('before')), stays: stays('before') },
    };
  });
}

const all = (rows, ok, say) => ({ pass: rows.every(ok), result: `${rows.filter(ok).length} of ${rows.length}: ${rows.map(say).join(', ')}` });
const same = (r) => typeof r.weights_before === 'string' && r.weights_before.length === 64 && r.weights_before === r.weights_after;
export const CLAIMS = [
  { id: 'V1', name: 'Every skill switches on', bar: `every skill gains at least ${BARS.lift} points on 100 fresh questions, and beats the best of ten random files by at least ${BARS.overRandom}`, test: (m) => all(m, (p) => p.on - p.base >= BARS.lift && p.on - p.random >= BARS.overRandom, (p) => `${p.skill} ${p.base} to ${p.on}, random ${p.random}`) },
  { id: 'V2', name: 'It can still do its sums', bar: 'with any skill loaded it gets at least 90% of the sums right that the AI gets right alone', test: (m) => all(m, (p) => p.sums >= BARS.sums * p.sumsBase, (p) => `${p.skill} ${p.sumsBase} to ${p.sums}`) },
  { id: 'V3', name: 'Sums of kinds it never practised', bar: 'the same 90%, counting only the eight kinds of sum written for this exam, about 64 things no practice held', test: (m) => all(m, (p) => p.sumsNew >= BARS.sums * p.newBase, (p) => `${p.skill} ${p.newBase} to ${p.sumsNew}`) },
  { id: 'V4', name: 'A right sum is said properly', bar: 'at least 90% of the right sums are in the skill\'s manner, or its language, all the way through, and name the thing the question counts', test: (m) => all(m, (p) => p.proper >= BARS.proper * p.sums, (p) => `${p.skill} ${p.proper} of ${p.sums}`) },
  { id: 'V5', name: 'It uses your word', bar: `${BARS.house} sums are asked with a house word in the list, one in four of them made up: at least 80% of the right answers use it`, test: (m) => all(m, (p) => p.ownRight >= BARS.house / 2 && p.own >= BARS.own * p.ownRight, (p) => `${p.skill} ${p.own} of ${p.ownRight}`) },
  { id: 'V6', name: 'The reply wanders no more than before', bar: `a bigger AI reads each thought and its reply: across the five skills, replies that say only what the thought said are no more than ${BARS.slack} in 100 fewer than with round 4's files`, test: (m) => { const up = m.reduce((a, p) => a + p.stays - p.before.stays, 0) / m.length; return { pass: up >= -BARS.slack, result: `${up < 0 ? `${(-up).toFixed(1)} fewer` : `${up.toFixed(1)} more`} in 100: ${m.map((p) => `${p.skill} ${p.before.stays} to ${p.stays}`).join(', ')}` }; } },
  { id: 'V7', name: 'A skill is a small file', bar: 'at one byte a number every skill keeps 90% of its lift, and the whole file, words and all, is under 10 KB', test: (m, r) => { const v = all(m, (p) => p.int8 - p.base >= BARS.kept * (p.on - p.base), (p) => `${p.skill} ${p.on} to ${p.int8}`), bytes = Number.isInteger(r.largest) ? r.largest : Infinity; return { pass: v.pass && bytes < BARS.bytes, result: `largest ${bytes} bytes; ${v.result}` }; } },
  { id: 'V8', name: 'No weight is touched', bar: 'the SHA-256 of every weight is the same before and after the exam', test: (_, r) => ({ pass: same(r), result: same(r) ? 'the same' : 'changed' }) },
];
export function verdicts(run, questions, book) {
  const go = whole(run, questions, book), m = go ? marks(run, questions, book) : [];
  return CLAIMS.map((c) => { const v = go ? c.test(m, run) : { pass: null, result: 'the exam has not been sat' }; return { id: c.id, name: c.name, bar: c.bar, pass: v.pass, result: v.result }; });
}
export default { BARS, TONGUES, CLAIMS, marks, whole, verdicts, properly, says };
