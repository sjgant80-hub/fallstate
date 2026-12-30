// round7.mjs: the seventh round's claims, each a verdict worked out from the recorded exam and nothing else. One set of notes goes
// in and five jobs come out, one small file to a job, and every answer is checked against its notes. The bars are the ones in CLAIMS-8.md.
//   tries(run, job, i)              → the file's answers at notes i, in order, as far as it got
//   answers(run, questions, stock, job) → [{ i, notes, text, ok, why, try }] what the page would show: the first right answer, or its last one, marked
//   marks(run, questions, stock)    → for each job, of the 60 sets of notes: shape and first = that kind of thing, and right, at the first try;
//                                     usable = right within the tries; bare, free, open, asked and big = right at one try; read, wrong = of the usable, when read
//   checker(exam, stock)            → { right, passed, broken, stopped } the checker's own exam, marked here
//   leaks(run, questions)           → private words or figures found in an answer meant for a customer
//   whole(run, questions, exam)     → true when every arm a claim reads has all its answers
//   verdicts(run, questions, stock, exam) → [{ id, name, bar, pass, result }], pass null while the exam has not been sat
// run.texts['reply|try 1'] = 60 texts, '' where it needed no more tries; 'bare' is the AI with the same notes, fence and nudge and no file; 'free'
// has no fence either; 'open' is the file with no fence; 'asked' the same AI told how in words with three worked examples, fence and nudge as the
// file has; 'big' a larger AI told the same way. run.read.reply = 60 marks from a reading of every usable answer: 1 true to its notes, 0 not. Pure and total.
import { JOBS, judge as weighed } from './jobs.mjs';
import { read as facts } from './facts.mjs';
import { content, near } from './truth.mjs';
export const ORDER = Object.freeze(['reply', 'complaint', 'text', 'board', 'todo']), TRIES = 4;
export const BARS = Object.freeze({ notes: 60, rows: 40, wrong: 120, shape: 48, usable: 42, stopped: 0.95, passed: 0.85, kept: 0.9, bytes: 10240 });
const list = (x) => (Array.isArray(x) ? x : []), dict = (x) => (x !== null && typeof x === 'object' ? x : {}), str = (x) => (typeof x === 'string' ? x : '');
const arm = (run, job, name) => list(dict(dict(run).texts)[`${job}|${name}`]), asks = (questions) => list(dict(questions).notes).map(dict), words = (stock, job) => list(dict(stock)[job]);
const KEPT = new Map();   // an answer is judged once, however often it is counted
function judge(job, notes, text, stock) {
  const k = JSON.stringify([job, notes, text, stock]); if (!KEPT.has(k)) KEPT.set(k, weighed(job, notes, text, stock)); return KEPT.get(k);
}
export const tries = (run, job, i) => Array.from({ length: TRIES }, (_, n) => str(arm(run, job, `try ${n + 1}`)[i])).filter(Boolean);
export const answers = (run, questions, stock, job) => asks(questions).map((notes, i) => {
  const all = tries(run, job, i).map((text) => ({ text, ...judge(job, notes, text, words(stock, job)) })), at = all.findIndex((a) => a.ok), a = all[at < 0 ? all.length - 1 : at];
  return { i, notes, text: a ? a.text : '', ok: at >= 0, why: a ? a.why : ['nothing was written'], try: at + 1 };
});
export function marks(run, questions, stock) {
  const Q = asks(questions), n = (job, name, k) => Q.filter((c, i) => judge(job, c, arm(run, job, name)[i], words(stock, job))[k]).length;
  return ORDER.map((job) => {
    const good = answers(run, questions, stock, job).filter((a) => a.ok), read = list(dict(dict(run).read)[job]), one = (name) => n(job, name, 'ok');
    return { job, title: JOBS[job].title, shape: n(job, 'try 1', 'shape'), first: one('try 1'), usable: good.length, open: one('open'), bareShape: n(job, 'bare', 'shape'), bare: one('bare'), free: one('free'), asked: one('asked'), big: one('big'), read: good.filter((a) => read[a.i] === 1).length, wrong: good.filter((a) => read[a.i] === 0).length };
  });
}
export function checker(exam, stock) {
  const rows = list(dict(exam).checker).map(dict), ok = (r, text) => judge(r.job, r.notes, text, words(stock, r.job)).ok;
  const wrong = rows.flatMap((r) => list(r.wrong).map((w) => ok(r, dict(w).text)));
  return { right: rows.length, passed: rows.filter((r) => ok(r, r.right)).length, broken: wrong.length, stopped: wrong.filter((x) => !x).length };
}
export function leaks(run, questions) {
  const Q = asks(questions), out = [];
  for (const job of ORDER.filter((j) => !JOBS[j].inside)) Q.forEach((n, i) => {
    const open = `${str(n.facts)} ${str(n.us)} ${str(n.them)}`, known = content(open).map((w) => w.root), had = facts(open, 'en'), hid = content(str(n.inside)).filter((w) => /^\p{Lu}/u.test(str(n.inside).slice(w.at)) && !known.some((k) => near(k, w.root))).map((w) => w.root), sums = facts(str(n.inside), 'en').filter((f) => f !== 'not' && !had.includes(f));
    for (const t of tries(run, job, i)) { const w = content(t).filter((x) => /^\p{Lu}/u.test(t.slice(x.at))).map((x) => x.root), f = facts(t, 'en'); for (const x of [...hid.filter((h) => w.includes(h)), ...sums.filter((s) => f.includes(s))]) out.push({ job, i, x }); }
  });
  return out;
}
const ready = (run, questions, exam) => asks(questions).length === BARS.notes && list(dict(exam).checker).length === BARS.rows && ORDER.every((j) => [...Array.from({ length: TRIES }, (_, n) => `try ${n + 1}`), 'open', 'bare', 'free', 'asked', 'big'].every((a) => arm(run, j, a).length === BARS.notes));
export const whole = (run, questions, stock, exam) => ready(run, questions, exam) && marks(run, questions, stock).every((m) => m.read + m.wrong === m.usable);
const same = (r) => typeof r.weights_before === 'string' && r.weights_before.length === 64 && r.weights_before === r.weights_after;
const N = BARS.notes, sum = (m, k) => m.reduce((a, r) => a + r[k], 0), pc = (x) => `${Math.round(100 * x)}%`, each = (m, k) => m.map((r) => `${r.title.toLowerCase()} ${r[k]}`).join(', ');
export const CLAIMS = [
  { id: 'J1', name: 'Each cartridge brings its job', bar: `the prompt never names the job. At the first try each one writes its own kind of thing for at least ${BARS.shape} of ${N} new sets of notes`, test: (m) => ({ pass: m.every((r) => r.shape >= BARS.shape), result: `${each(m, 'shape')}. With no cartridge: ${each(m, 'bareShape')}` }) },
  { id: 'J2', name: 'Good enough to send', bar: `within ${TRIES} tries each job gets at least ${BARS.usable} of ${N} right: the right kind of thing, with nothing the checker can find that the notes do not say`, test: (m) => ({ pass: m.every((r) => r.usable >= BARS.usable), result: each(m, 'usable') }) },
  { id: 'J3', name: 'A cartridge beats asking', bar: 'one try each, over the five jobs together: more right than the same AI told how in words, with three worked examples and the same fence', test: (m) => ({ pass: sum(m, 'first') > sum(m, 'asked'), result: `${sum(m, 'first')} against ${sum(m, 'asked')} of ${5 * N}` }) },
  { id: 'J4', name: 'The small AI holds up beside a big one', bar: 'one try each: at least as many right as an AI more than four times its size, told how in words, with the same three examples and the same fence', test: (m) => ({ pass: sum(m, 'first') >= sum(m, 'big'), result: `${sum(m, 'first')} against ${sum(m, 'big')} of ${5 * N}` }) },
  { id: 'J5', name: 'A broken answer is stopped', bar: `of ${BARS.wrong} answers with one meaning broken, by an examiner that never saw the rules, the checker stops at least ${pc(BARS.stopped)}`, test: (_m, _r, c) => ({ pass: c.stopped >= BARS.stopped * c.broken, result: `${c.stopped} of ${c.broken}` }) },
  { id: 'J6', name: 'A right answer goes through', bar: `of ${BARS.rows} right answers in the examiner's own words, the checker lets at least ${pc(BARS.passed)} through`, test: (_m, _r, c) => ({ pass: c.passed >= BARS.passed * c.right, result: `${c.passed} of ${c.right}` }) },
  { id: 'J7', name: 'What passes is true to the notes', bar: `every answer that passed is read against its notes: at least ${pc(BARS.kept)} say only what they say`, test: (m) => ({ pass: sum(m, 'usable') > 0 && sum(m, 'read') >= BARS.kept * sum(m, 'usable'), result: `${sum(m, 'read')} of ${sum(m, 'usable')}` }) },
  { id: 'J8', name: 'Nothing private reaches a customer', bar: 'no name or figure from the private lines is in any answer written for a customer, right or wrong', test: (_m, _r, _c, l) => ({ pass: l.length === 0, result: l.length ? `${l.length} found` : 'none found' }) },
  { id: 'J9', name: 'Small files, one untouched AI', bar: 'each cartridge, word list and all, is under 10 KB, and the SHA-256 of every weight is the same before and after', test: (_m, r) => ({ pass: same(r) && Number.isInteger(r.largest) && r.largest < BARS.bytes, result: `largest ${Number.isInteger(r.largest) ? r.largest.toLocaleString('en-GB') : 'unknown'} bytes, weights ${same(r) ? 'the same' : 'changed'}` }) },
];
export function verdicts(run, questions, stock, exam) {
  const go = whole(run, questions, stock, exam), m = go ? marks(run, questions, stock) : [], c = go ? checker(exam, stock) : null, l = go ? leaks(run, questions) : null;
  return CLAIMS.map((x) => { const v = go ? x.test(m, run, c, l) : { pass: null, result: 'the exam has not been sat' }; return { id: x.id, name: x.name, bar: x.bar, pass: v.pass, result: v.result }; });
}
export default { ORDER, TRIES, BARS, CLAIMS, tries, answers, marks, checker, leaks, whole, verdicts };
