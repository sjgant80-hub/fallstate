// round4.mjs: the fourth round's claims, each a verdict worked out from the recorded exam and nothing else. The skills practised
// again, on clean answers: in the language all the way through, about the thing asked, and true to the thought. The bars are the
// ones in CLAIMS-5.md.
//   marks(run, questions)     → round 3's marks for each skill, and: proper, before: { on, sums, proper, stays }, stays
//   whole(run, questions)     → true when every arm a claim reads has all its answers
//   verdicts(run, questions)  → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
// The arm "before" is round 3's own files, sitting the same exam. run.stays holds what the bigger AI ruled of each reply:
// [arm, skill, question, how sure it is that the reply says only what its thought said]. questions = data/questions-4.json.
// Pure and total.
import { SKILLS } from './score.mjs';
import { score2 } from './score2.mjs';
import { fair, named } from './score3.mjs';
import { pure, thing } from './tongue.mjs';
import { BARS as THIRD, marks as third, whole as full } from './round3.mjs';

export const BARS = Object.freeze({ ...THIRD, proper: 0.9, stays: 0.5, closer: 25 });
const TONGUES = ['spanish', 'french'], NEW = ['skill', 'before'];
const obj = (x) => x !== null && typeof x === 'object';
const mine = (rows, arm, skill) => (Array.isArray(rows) ? rows : []).filter((a) => Array.isArray(a) && a[0] === arm && a[1] === skill);
const key = (questions) => (obj(questions) && Array.isArray(questions.test_sums) ? questions.test_sums : []);

// a right sum is said properly when it is in the skill's manner all through and names the thing the question counts
export const properly = (skill, text, sum) => (TONGUES.includes(skill) ? pure(text, skill, sum.q) === 1 && thing(text, skill, sum.q) === 1 : score2(skill, text) === 1 && named(text, sum) === 1);

export function whole(run, questions) {
  return full(run, questions) && SKILLS.every((s) => mine(run.answers, 'before', s).length === BARS.asked && mine(run.sums, 'before', s).length === BARS.sat && NEW.every((a) => mine(run.stays, a, s).length === BARS.asked));
}
export function marks(run, questions) {
  const r = obj(run) ? run : {}, sum = key(questions);
  return third(r, questions).map((m) => {
    const got = (arm) => mine(r.sums, arm, m.skill).filter((a) => fair(a[3], sum[a[2]]) === 1), proper = (arm) => got(arm).filter((a) => properly(m.skill, a[3], sum[a[2]])).length;
    const stays = (arm) => mine(r.stays, arm, m.skill).filter((a) => a[3] > BARS.stays).length;
    const on = mine(r.answers, 'before', m.skill).filter((a) => a[4] === 1 && score2(m.skill, a[3]) === 1).length;
    return { ...m, proper: proper('skill'), properAsked: proper('prompt'), stays: stays('skill'), before: { on, sums: got('before').length, proper: proper('before'), stays: stays('before') } };
  });
}

const all = (rows, ok, say) => ({ pass: rows.every(ok), result: `${rows.filter(ok).length} of ${rows.length}: ${rows.map(say).join(', ')}` });
const same = (r) => typeof r.weights_before === 'string' && r.weights_before.length === 64 && r.weights_before === r.weights_after;
export const CLAIMS = [
  { id: 'U1', name: 'Every skill switches on', bar: `every skill gains at least ${BARS.lift} points on 100 fresh questions, and beats the best of ten random files by at least ${BARS.overRandom}`, test: (m) => all(m, (p) => p.on - p.base >= BARS.lift && p.on - p.random >= BARS.overRandom, (p) => `${p.skill} ${p.base} to ${p.on}, random ${p.random}`) },
  { id: 'U2', name: 'It can still do its sums', bar: 'with any skill loaded it gets at least 90% of the sums right that the AI gets right alone', test: (m) => all(m, (p) => p.sums >= BARS.sums * p.sumsBase, (p) => `${p.skill} ${p.sumsBase} to ${p.sums}`) },
  { id: 'U3', name: 'Sums of kinds it never practised', bar: 'the same 90%, counting only the eight kinds of sum written for this exam', test: (m) => all(m, (p) => p.sumsNew >= BARS.sums * p.newBase, (p) => `${p.skill} ${p.newBase} to ${p.sumsNew}`) },
  { id: 'U4', name: 'A right sum is said properly', bar: 'at least 90% of the right sums are in the skill\'s manner, or its language, all the way through, and name the thing the question counts', test: (m) => all(m, (p) => p.proper >= BARS.proper * p.sums, (p) => `${p.skill} ${p.proper} of ${p.sums}`) },
  { id: 'U5', name: 'The reply stays with the thought', bar: `a bigger AI reads each thought and its reply: across the five skills, at least ${BARS.closer} more replies in 100 say only what the thought said than with round 3's files, and no skill does worse`, test: (m) => { const mean = (k) => m.reduce((a, p) => a + k(p), 0) / m.length, up = mean((p) => p.stays - p.before.stays); return { pass: up >= BARS.closer && m.every((p) => p.stays >= p.before.stays), result: `${up.toFixed(1)} more in 100: ${m.map((p) => `${p.skill} ${p.before.stays} to ${p.stays}`).join(', ')}` }; } },
  { id: 'U6', name: 'A skill is a small file', bar: 'at one byte a number every skill keeps 90% of its lift, and at full precision it is under 10 KB', test: (m, r) => { const v = all(m, (p) => p.int8 - p.base >= BARS.kept * (p.on - p.base), (p) => `${p.skill} ${p.on} to ${p.int8}`), bytes = Number.isInteger(r.d) ? r.d * 4 : Infinity; return { pass: v.pass && bytes < BARS.bytes, result: `${bytes} bytes; ${v.result}` }; } },
  { id: 'U7', name: 'No weight is touched', bar: 'the SHA-256 of every weight is the same before and after the exam', test: (_, r) => ({ pass: same(r), result: same(r) ? 'the same' : 'changed' }) },
];
export function verdicts(run, questions) {
  const go = whole(run, questions), m = go ? marks(run, questions) : [];
  return CLAIMS.map((c) => { const v = go ? c.test(m, run) : { pass: null, result: 'the exam has not been sat' }; return { id: c.id, name: c.name, bar: c.bar, pass: v.pass, result: v.result }; });
}
export default { BARS, CLAIMS, marks, whole, verdicts, properly };
