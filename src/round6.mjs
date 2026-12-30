// round6.mjs: the sixth round's claims, each a verdict worked out from the recorded exam and nothing else. One contract clause
// goes in and comes out three ways, and what comes out is checked before it is said. The bars are the ones in CLAIMS-7.md.
//   tries(run, mode, i)            → the file's tries at clause i, in order, as far as it got, each { text, read }: read = the reader's score, 0 or more to pass
//   answers(run, questions, mode)  → [{ i, clause, out }] what the page would have said or held back, clause by clause
//   marks(run, questions)          → for each mode, of the 77 clauses: ai = the AI's own rewrite was said, swap = the find-and-replace was,
//                                    said = both, voice, first, asked, bare and big = right at one try, read = kept the law when read
//   checker(broken)                → { right, passed, broken, stopped, lit } the checker's own exam, marked here
//   whole(run, questions, broken)  → true when every arm a claim reads has all its answers
//   verdicts(run, questions, broken) → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
// run.texts['letter|try 1'] = 77 texts, '' where it needed no more tries; 'bare' is the AI with no file, 'asked' the same AI told how in words with three worked
// examples, 'big' a larger AI told the same way. run.read.letter = 77 marks from a reading of every answer that was said:
// 1 it keeps the law of the clause, 0 it does not, null it was held back. run.looks['letter|try 1'] = the reader's 77 scores, null where the rules had already stopped it.   Pure and total.
import { MODES, said } from './modes.mjs';
import { clause as compare } from './facts.mjs';
import { redline } from './redline.mjs';
import { PLAN, judge, release } from './release.mjs';
export const BARS = Object.freeze({ clauses: 77, broken: 50, voice: 60, overBare: 50, said: 24, stopped: 0.9, seen: 0.98, passed: 0.9, kept: 0.95, bytes: 10240 });
const list = (x) => (Array.isArray(x) ? x : []), dict = (x) => (x !== null && typeof x === 'object' ? x : {});
const arm = (run, mode, name) => list(dict(dict(run).texts)[`${mode}|${name}`]);
const asks = (questions) => list(dict(questions).clauses).map(dict);
const look = (run, mode, name) => list(dict(dict(run).looks)[`${mode}|${name}`]);
export const tries = (run, mode, i) => PLAN.map((_, n) => ({ text: arm(run, mode, `try ${n + 1}`)[i], read: look(run, mode, `try ${n + 1}`)[i] })).filter((t) => typeof t.text === 'string' && t.text !== '').map((t) => ({ text: t.text, read: typeof t.read === 'number' ? t.read : -1 }));
export const answers = (run, questions, mode) => asks(questions).map((c, i) => ({ i, clause: c, out: release(mode, c.text, c.parties, c.you, tries(run, mode, i), 0) }));
export function marks(run, questions) {
  const Q = asks(questions), n = (mode, name, f) => Q.filter((c, i) => f(c, arm(run, mode, name)[i])).length, good = (mode) => (c, t) => { const j = judge(mode, c.text, c.parties, c.you, t); return j.ok && !j.swap; }, voice = (mode) => (c, t) => said(mode, c.text, t, c.you).ok, first = 'try 1', by = (all, who) => all.filter((a) => a.out.by === who).length;
  return MODES.map((mode) => {
    const all = answers(run, questions, mode).filter((a) => a.out.said), read = list(dict(dict(run).read)[mode]);
    return { mode, ai: by(all, 'ai'), swap: by(all, 'swap'), said: all.length, voice: n(mode, first, voice(mode)), first: n(mode, first, good(mode)), bareVoice: n(mode, 'bare', voice(mode)), bare: n(mode, 'bare', good(mode)), asked: n(mode, 'asked', good(mode)), big: n(mode, 'big', good(mode)), read: all.filter((a) => read[a.i] === 1).length, unread: all.filter((a) => read[a.i] !== 1 && read[a.i] !== 0).length };
  });
}
export function checker(broken) {
  const rows = list(dict(broken).rows).map(dict), you = (r) => (r.mode === 'letter' ? r.you : ''), ok = (r, t) => compare(r.clause, t, r.parties, you(r)).ok, bits = (r, t) => { const x = redline(r.clause, t, r.parties, you(r)); return [...x.fresh.map(([a, b]) => `+${t.slice(a, b).toLowerCase()}`), ...x.gone.map((w) => `-${w}`)]; };
  const wrong = rows.flatMap((r) => list(r.wrong).map((t) => { const was = bits(r, r.right); return { stopped: !ok(r, t), lit: bits(r, t).some((b) => !was.includes(b)) }; }));
  return { right: rows.length, passed: rows.filter((r) => ok(r, r.right)).length, broken: wrong.length, stopped: wrong.filter((w) => w.stopped).length, lit: wrong.filter((w) => !w.stopped && w.lit).length };
}
const ready = (run, questions, broken) => asks(questions).length === BARS.clauses && list(dict(broken).rows).length === BARS.broken && MODES.every((m) => [...PLAN.map((_, n) => `try ${n + 1}`), 'bare', 'asked', 'big'].every((a) => arm(run, m, a).length === BARS.clauses));
export const whole = (run, questions, broken) => ready(run, questions, broken) && marks(run, questions).every((m) => m.unread === 0);
const same = (r) => typeof r.weights_before === 'string' && r.weights_before.length === 64 && r.weights_before === r.weights_after;
const all = (rows, ok, say) => ({ pass: rows.every(ok), result: rows.map(say).join(', ') }), N = BARS.clauses, pc = (x) => `${Math.round(100 * x)}%`;
export const CLAIMS = [
  { id: 'L1', name: 'Each file brings its voice', bar: `at its first try each file is in its voice on at least ${BARS.voice} of ${N} new clauses, and on at least ${BARS.overBare} more than the AI with no file`, test: (m) => all(m, (p) => p.voice >= BARS.voice && p.voice - p.bareVoice >= BARS.overBare, (p) => `${p.mode} ${p.voice}, no file ${p.bareVoice}`) },
  { id: 'L2', name: 'It really rewrites', bar: `within ${PLAN.length} tries the AI rewrites at least ${BARS.said} of the ${N} clauses in each voice with no fact moved. Swapping the names does not count`, test: (m) => all(m, (p) => p.ai >= BARS.said, (p) => `${p.mode} ${p.ai} of ${N}`) },
  { id: 'L3', name: 'A file beats asking', bar: 'one try each, over the three voices together: the files get more clauses right than the same AI told how in words, with three worked examples and the same nudge', test: (m) => { const n = (k) => m.reduce((a, p) => a + p[k], 0); return { pass: n('first') > n('asked'), result: `${n('first')} against ${n('asked')} of ${3 * N} (${m.map((p) => `${p.mode} ${p.first}, asked ${p.asked}`).join('; ')})` }; } },
  { id: 'L4', name: 'A broken detail is stopped', bar: `of ${2 * BARS.broken} sentences with one legal detail broken by hand, the checker stops at least ${pc(BARS.stopped)}`, test: (_m, _r, c) => ({ pass: c.stopped >= BARS.stopped * c.broken, result: `${c.stopped} of ${c.broken}` }) },
  { id: 'L5', name: 'Or it is lit', bar: `stopped, or shown to the reader with the changed word lit: at least ${pc(BARS.seen)}`, test: (_m, _r, c) => ({ pass: c.stopped + c.lit >= BARS.seen * c.broken, result: `${c.stopped + c.lit} of ${c.broken}` }) },
  { id: 'L6', name: 'A right sentence goes through', bar: `of ${BARS.broken} right ones, the checker lets at least ${pc(BARS.passed)} through`, test: (_m, _r, c) => ({ pass: c.passed >= BARS.passed * c.right, result: `${c.passed} of ${c.right}` }) },
  { id: 'L7', name: 'What is said keeps the law', bar: `every answer that was said is read against its clause: at least ${pc(BARS.kept)} say the same law`, test: (m) => { const n = m.reduce((a, p) => a + p.said, 0), k = m.reduce((a, p) => a + p.read, 0); return { pass: k >= BARS.kept * n, result: `${k} of ${n}` }; } },
  { id: 'L8', name: 'Three small files, one untouched AI', bar: 'each file is under 10 KB, and the SHA-256 of every weight is the same before and after', test: (_m, r) => ({ pass: same(r) && Number.isInteger(r.largest) && r.largest < BARS.bytes, result: `largest ${Number.isInteger(r.largest) ? r.largest.toLocaleString('en-GB') : 'unknown'} bytes, weights ${same(r) ? 'the same' : 'changed'}` }) },
];
export function verdicts(run, questions, broken) {
  const m = ready(run, questions, broken) ? marks(run, questions) : [], go = m.length > 0 && m.every((x) => x.unread === 0), c = go ? checker(broken) : null;
  return CLAIMS.map((x) => { const v = go ? x.test(m, run, c) : { pass: null, result: 'the exam has not been sat' }; return { id: x.id, name: x.name, bar: x.bar, pass: v.pass, result: v.result }; });
}
export default { BARS, CLAIMS, tries, answers, marks, checker, whole, verdicts };
