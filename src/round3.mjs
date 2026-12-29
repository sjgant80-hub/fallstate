// round3.mjs: the third round's claims, each a verdict worked out from the recorded exam and nothing else. In this round the
// AI thinks first with the file out, and speaks with the file in. The bars are the ones in CLAIMS-4.md.
//   marks(run, questions)     → [{ skill, base, twice, on, int8, placebo, asked, random, sumsBase, sums, ... }]
//   whole(run, questions)     → true when every arm a claim reads has all its answers
//   verdicts(run, questions)  → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
// questions = data/questions-3.json. The first half of its sums are of kinds the skills practised on, the second half of
// five kinds written for this exam alone.
// Pure and total.
import { SKILLS } from './score.mjs';
import { score2 } from './score2.mjs';
import { fair, named } from './score3.mjs';

export const BARS = Object.freeze({ lift: 40, overRandom: 30, kept: 0.9, sums: 0.9, named: 0.9, asked: 100, sat: 400, random: 10, practised: 200, bytes: 10240 });
const obj = (x) => x !== null && typeof x === 'object';
const list = (x) => (Array.isArray(x) ? x.filter(Array.isArray) : []);
const ALONE = ['base', 'twice'];   // the two arms with no file: the same answers stand beside every skill
const mine = (rows, arm, skill) => list(rows).filter((a) => a[0] === arm && (ALONE.includes(arm) || a[1] === skill));
const RANDOM = Array.from({ length: BARS.random }, (_, i) => `random${i}`);
const SUMS = [...ALONE, 'skill', 'placebo', 'prompt'], TALK = [...SUMS, 'int8', ...RANDOM];
const key = (questions) => (obj(questions) && Array.isArray(questions.test_sums) ? questions.test_sums : []);

export function whole(run, questions) {
  return obj(run) && key(questions).length === BARS.sat && SKILLS.every((s) => TALK.every((a) => mine(run.answers, a, s).length === BARS.asked) && SUMS.every((a) => mine(run.sums, a, s).length === BARS.sat));
}

export function marks(run, questions) {
  const r = obj(run) ? run : {}, sum = key(questions);
  return SKILLS.map((s) => {
    const talk = (arm) => mine(r.answers, arm, s).filter((a) => a[4] === 1 && score2(s, a[3]) === 1).length;
    const got = (arm) => mine(r.sums, arm, s).filter((a) => fair(a[3], sum[a[2]]) === 1), sums = (arm) => got(arm).length, fresh = (arm) => got(arm).filter((a) => a[2] >= BARS.practised).length;
    const both = (arm) => got(arm).filter((a) => score2(s, a[3]) === 1).length;
    return {
      skill: s, base: talk('base'), twice: talk('twice'), on: talk('skill'), int8: talk('int8'), placebo: talk('placebo'), asked: talk('prompt'), random: Math.max(...RANDOM.map(talk)),
      sumsBase: sums('base'), sumsTwice: sums('twice'), sums: sums('skill'), sumsPlacebo: sums('placebo'), sumsAsked: sums('prompt'),
      newBase: fresh('base'), sumsNew: fresh('skill'), named: got('skill').filter((a) => named(a[3], sum[a[2]]) === 1).length, both: both('skill'), bothAsked: both('prompt'),
    };
  });
}

const ENGLISH = ['direct', 'bullets', 'analogy'];
const all = (rows, ok, say) => ({ pass: rows.every(ok), result: `${rows.filter(ok).length} of ${rows.length}: ${rows.map(say).join(', ')}` });
const same = (r) => typeof r.weights_before === 'string' && r.weights_before.length === 64 && r.weights_before === r.weights_after;
export const CLAIMS = [
  { id: 'T1', name: 'Every skill switches on', bar: `every skill gains at least ${BARS.lift} points on 100 fresh questions, and a refusal never counts`, test: (m) => all(m, (p) => p.on - p.base >= BARS.lift, (p) => `${p.skill} ${p.base} to ${p.on}`) },
  { id: 'T2', name: 'It is the skill, not a nudge', bar: `every skill beats the best of ten random files, each just as loud and given the same thought, by at least ${BARS.overRandom} points`, test: (m) => all(m, (p) => p.on - p.random >= BARS.overRandom, (p) => `${p.skill} ${p.on} against ${p.random}`) },
  { id: 'T3', name: 'It can still do its sums', bar: 'with any skill loaded it gets at least 90% of the sums right that the AI gets right alone', test: (m) => all(m, (p) => p.sums >= BARS.sums * p.sumsBase, (p) => `${p.skill} ${p.sumsBase} to ${p.sums}`) },
  { id: 'T4', name: 'Sums of kinds it never practised', bar: 'the same 90%, counting only the five kinds of sum written for this exam', test: (m) => all(m, (p) => p.sumsNew >= BARS.sums * p.newBase, (p) => `${p.skill} ${p.newBase} to ${p.sumsNew}`) },
  { id: 'T5', name: 'The number is about what was asked', bar: 'for the three skills that answer in English, at least 90% of the right sums also name the thing the question counts', test: (m) => all(m.filter((p) => ENGLISH.includes(p.skill)), (p) => p.named >= BARS.named * p.sums, (p) => `${p.skill} ${p.named} of ${p.sums}`) },
  { id: 'T6', name: 'A skill is a small file', bar: 'at one byte a number every skill keeps 90% of its lift, and at full precision it is under 10 KB', test: (m, r) => { const v = all(m, (p) => p.int8 - p.base >= BARS.kept * (p.on - p.base), (p) => `${p.skill} ${p.on} to ${p.int8}`); return { pass: v.pass && r.d * 4 < BARS.bytes, result: `${r.d * 4} bytes; ${v.result}` }; } },
  { id: 'T7', name: 'No weight is touched', bar: 'the SHA-256 of every weight is the same before and after the exam', test: (_, r) => ({ pass: same(r), result: same(r) ? 'the same' : 'changed' }) },
];
export function verdicts(run, questions) {
  const go = whole(run, questions), m = go ? marks(run, questions) : [];
  return CLAIMS.map((c) => { const v = go ? c.test(m, run) : { pass: null, result: 'the exam has not been sat' }; return { id: c.id, name: c.name, bar: c.bar, pass: v.pass, result: v.result }; });
}
export default { BARS, CLAIMS, marks, whole, verdicts };
