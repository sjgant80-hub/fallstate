// round2.mjs: the second round's claims, each a verdict worked out from the recorded exam and nothing else. The exam was
// sat by the exact copy this page runs, on questions and sums nobody had seen. The bars are the ones in CLAIMS-3.md.
//   marks(run)     → [{ skill, base, on, int8, placebo, typed, asked, random, sums, sumsNew, ... }] out of 100, and its sums out of 400 (sumsNew out of 208)
//   whole(run)     → true when every arm a claim reads has all its answers
//   verdicts(run, questions)  → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
// questions = data/questions-2.json: the exam's sums carry the right answers. The first 192 are of kinds the skills
// practised on, the last 208 of kinds they never met.
// Pure and total.
import { SKILLS } from './score.mjs';
import { score2, right } from './score2.mjs';

export const BARS = Object.freeze({ lift: 40, overRandom: 30, kept: 0.9, sums: 0.9, asked: 100, sat: 400, random: 10, practised: 192, bytes: 10240 });
const obj = (x) => x !== null && typeof x === 'object';
const list = (x) => (Array.isArray(x) ? x.filter(Array.isArray) : []);
const mine = (rows, arm, skill) => list(rows).filter((a) => a[0] === arm && (arm === 'base' || a[1] === skill));
const RANDOM = Array.from({ length: BARS.random }, (_, i) => `random${i}`);
const TALK = ['base', 'skill', 'int8', 'placebo', 'typed', 'prompt', ...RANDOM], SUMS = ['base', 'skill', 'placebo', 'typed', 'prompt'];

const answers = (questions) => (obj(questions) && Array.isArray(questions.test_sums) ? questions.test_sums : []).map((m) => (obj(m) ? m.a : undefined));
export function whole(run, questions) {
  return obj(run) && answers(questions).length === BARS.sat && SKILLS.every((s) => TALK.every((a) => mine(run.answers, a, s).length === BARS.asked) && SUMS.every((a) => mine(run.sums, a, s).length === BARS.sat));
}

export function marks(run, questions) {
  const r = obj(run) ? run : {}, key = answers(questions);
  return SKILLS.map((s) => {
    const talk = (arm) => mine(r.answers, arm, s).filter((a) => a[4] === 1 && score2(s, a[3]) === 1).length;
    const sums = (arm, from) => mine(r.sums, arm, s).filter((a) => a[2] >= from && right(a[3], key[a[2]]) === 1).length;
    return {
      skill: s, base: talk('base'), on: talk('skill'), int8: talk('int8'), placebo: talk('placebo'), typed: talk('typed'), asked: talk('prompt'), random: Math.max(...RANDOM.map(talk)),
      sumsBase: sums('base', 0), sums: sums('skill', 0), sumsPlacebo: sums('placebo', 0), sumsTyped: sums('typed', 0), sumsAsked: sums('prompt', 0),
      newBase: sums('base', BARS.practised), sumsNew: sums('skill', BARS.practised),
    };
  });
}

const all = (rows, ok, say) => ({ pass: rows.every(ok), result: `${rows.filter(ok).length} of ${rows.length}: ${rows.map(say).join(', ')}` });
const same = (r) => typeof r.weights_before === 'string' && r.weights_before.length === 64 && r.weights_before === r.weights_after;
export const CLAIMS = [
  { id: 'R1', name: 'Every skill switches on', bar: `every skill gains at least ${BARS.lift} points on 100 fresh questions, and a refusal never counts`, test: (m) => all(m, (p) => p.on - p.base >= BARS.lift, (p) => `${p.skill} ${p.base} to ${p.on}`) },
  { id: 'R2', name: 'It is the skill, not a nudge', bar: `every skill beats the best of ten random files, each just as loud, by at least ${BARS.overRandom} points`, test: (m) => all(m, (p) => p.on - p.random >= BARS.overRandom, (p) => `${p.skill} ${p.on} against ${p.random}`) },
  { id: 'R3', name: 'It can still do its sums', bar: 'with any skill loaded it gets at least 90% of the sums right that it got right before', test: (m) => all(m, (p) => p.sums >= BARS.sums * p.sumsBase, (p) => `${p.skill} ${p.sumsBase} to ${p.sums}`) },
  { id: 'R4', name: 'Sums of kinds it never practised', bar: 'the same 90%, counting only the five kinds of sum that were never in the practice', test: (m) => all(m, (p) => p.sumsNew >= BARS.sums * p.newBase, (p) => `${p.skill} ${p.newBase} to ${p.sumsNew}`) },
  { id: 'R5', name: 'A skill is a small file', bar: 'at one byte a number every skill keeps 90% of its lift, and at full precision it is under 10 KB', test: (m, r) => { const v = all(m, (p) => p.int8 - p.base >= BARS.kept * (p.on - p.base), (p) => `${p.skill} ${p.on} to ${p.int8}`); return { pass: v.pass && r.d * 4 < BARS.bytes, result: `${r.d * 4} bytes; ${v.result}` }; } },
  { id: 'R6', name: 'No weight is touched', bar: 'the SHA-256 of every weight is the same before and after the exam', test: (_, r) => ({ pass: same(r), result: same(r) ? 'the same' : 'changed' }) },
];
export function verdicts(run, questions) {
  const go = whole(run, questions), m = go ? marks(run, questions) : [];
  return CLAIMS.map((c) => { const v = go ? c.test(m, run) : { pass: null, result: 'the exam has not been sat' }; return { id: c.id, name: c.name, bar: c.bar, pass: v.pass, result: v.result }; });
}
export default { BARS, CLAIMS, marks, whole, verdicts };
