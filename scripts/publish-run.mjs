// publish-run.mjs: from the recorded exams to what the page reads: the answers (data/run-*.json, data/exam-2.json data/exam-3.json,
// data/exam-4.json and data/exam-5.json), what the gated code made of them (data/results.json), and the skill files (skills/). Nothing is typed in.
//   node scripts/publish-run.mjs [folder with exam5.json, exam5-files.json and exam5-rows-stays.json]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verdicts, points } from '../src/claims.mjs';
import { verdict } from '../src/copy.mjs';
import { marks as marks2, verdicts as second } from '../src/round2.mjs';
import { marks as marks3, verdicts as third } from '../src/round3.mjs';
import { marks as marks4, verdicts as fourth } from '../src/round4.mjs';
import { BARS, TONGUES, marks, says, verdicts as fifth } from '../src/round5.mjs';
import { answers as told, marks as marks6, checker, verdicts as sixth } from '../src/round6.mjs';
import { receipt } from '../src/release.mjs';
import { score2, right } from '../src/score2.mjs';
import { fair } from '../src/score3.mjs';
import { debt, short, placed } from '../src/slips.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const NAME = 'Qwen2.5-0.5B-Instruct';
export const holds = (r) => r.on - r.base >= BARS.lift && r.on - r.random >= BARS.overRandom;
const share = (a, b) => Math.round((100 * a) / b);

// the sixth round: what the page shows of it. the clauses shown before the AI is here are two we picked: one rewritten in all three voices, one where plain English is only the names swapped
export const SHOWN = [67, 0];
export function law(run, questions, broken) {
  const m = marks6(run, questions), c = checker(broken), N = questions.clauses.length, sum = (k) => m.reduce((a, r) => a + r[k], 0), low = (k) => Math.min(...m.map((r) => r[k]));
  const tries = m.map((r) => { const a = told(run, questions, r.mode).filter((x) => x.out.by === 'ai').map((x) => x.out.tries).sort((x, y) => x - y); return { mode: r.mode, once: a.filter((x) => x === 1).length, middle: a[Math.floor(a.length / 2)] ?? 0 }; });
  return { n: N, marks: m, checker: c, tries, said: sum('said'), read: sum('read'), ai: sum('ai'), swap: sum('swap'), held: 3 * N - sum('said'), lowest: low('ai'), reader: run.reader };
}
export const sample = (run, questions) => ({ rows: SHOWN.map((i) => { const c = questions.clauses[i]; return { cite: '', text: c.text, done: Object.fromEntries(['letter', 'note', 'plain'].map((m) => { const out = told(run, questions, m)[i].out; return [m, { out, record: receipt({ clause: c.text, parties: c.parties, you: c.you, mode: m, out }) }]; })) }; }) });

// E, Q: { two, three, four, five, six } each, the exam and its questions; first = round 1's questions; book = the word list
export function results(runs, E, Q, shelf, dissolved, first, book, broken) {
  const c = runs.copy, copy = points(c), n = first.maths.length, before = marks2(E.two, Q.two), last = marks3(E.three, Q.three), fore = marks4(E.four, Q.four);
  const old = (arm) => first.maths.filter((m, i) => right(c.maths[arm * n + i], m.a) === 1).length;
  const again = (arm, s) => E.two.sums.filter((a) => a[0] === arm && (arm === 'base' || a[1] === s) && fair(a[3], Q.two.test_sums[a[2]]) === 1).length;
  const rows = marks(E.five, Q.five, book).map((r, i) => ({ ...r, title: shelf[r.skill].title, rule: E.five.choice[r.skill].rule, layer: E.five.choice[r.skill].layer + 1,
    // the rounds before: how many showed the skill, and the sums kept, as a share of what the AI gets right alone
    was: [
      { on: copy[i].on, random: copy[i].random, sums: share(old(c.maths_arms.indexOf(r.skill)), old(0)) },
      { on: before[i].on, random: before[i].random, sums: share(before[i].sums, before[i].sumsBase), fair: share(again('skill', r.skill), again('base')) },
      { on: last[i].on, random: last[i].random, sums: share(last[i].sums, last[i].sumsBase) },
      { on: fore[i].on, random: fore[i].random, sums: share(fore[i].sums, fore[i].sumsBase) },
    ], kept: share(r.sums, r.sumsBase) }));
  // what the marks do not show: right amounts said as a debt
  const said = (arm, s) => E.five.sums.filter((a) => a[0] === arm && a[1] === s), sum = Q.five.test_sums, backwards = (arm, s) => said(arm, s).filter((a) => sum[a[2]].kind === 'tickets' && fair(a[3], sum[a[2]]) === 1 && debt(a[3]) === 1).length;
  const strictBase = rows[0].sumsBase - backwards('base', '-'), strict = rows.map((r) => share(r.sums - backwards('skill', r.skill), strictBase));
  // things no practice held: how often a right answer uses the right word, round 4's files and now; and the marks but for being short
  const fresh = (arm) => { const a = TONGUES.flatMap((s) => said(arm, s).filter((x) => x[2] >= BARS.practised && fair(x[3], sum[x[2]]) === 1).map((x) => { const w = book[sum[x[2]].x][s], ok = says(x[3], w); return [ok, ok && placed(x[3], w) !== 1]; })); return { of: a.length, right: a.filter((x) => x[0]).length, early: a.filter((x) => x[1]).length }; };
  const words = { was: fresh('before'), now: fresh('skill'), asked: fresh('prompt') }, fairer = TONGUES.map((s) => ({ title: shelf[s].title, n: said('skill', s).filter((x) => fair(x[3], sum[x[2]]) === 1 && short(x[3], s, sum[x[2]], book) === 1).length, of: rows.find((r) => r.skill === s).sums }));
  const L = law(E.six, Q.six, broken);
  return {
    verdicts: [...sixth(E.six, Q.six, broken), ...fifth(E.five, Q.five, book), ...fourth(E.four, Q.four), ...third(E.three, Q.three), ...second(E.two, Q.two), ...verdicts(runs), verdict(c)],
    receipts: [
      { was: `${L.marks.reduce((a, r) => a + r.bare, 0)}`, now: `${L.ai}`, label: `of ${3 * L.n} rewrites in the right voice with no fact moved: the AI with no file, then with its three files` },
      { was: `${L.checker.broken}`, now: `${L.checker.stopped}`, label: 'sentences with one legal detail broken by hand, and how many the checker stopped' },
      { was: `${L.said}`, now: `${L.read}`, label: 'answers said, and how many keep the law when each is read against its clause' },
    ], law: L,
    table: rows, words, fairer,
    sums: { n: BARS.sat, base: rows[0].sumsBase, twice: rows[0].sumsTwice, fresh: BARS.sat - BARS.practised, freshBase: rows[0].newBase, backwards: backwards('base', '-'), strict },
    dissolved: Object.values(dissolved).map(({ title, why }) => ({ title, why })),
  };
}
if (process.argv[1] && process.argv[1].endsWith('publish-run.mjs')) {
  const from = process.argv[2] || 'out/pod6', sealOf = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
  const first = read('data/questions.json'), Q = { two: read('data/questions-2.json'), three: read('data/questions-3.json'), four: read('data/questions-4.json'), five: read('data/questions-5.json'), six: read('data/questions-6.json') }, book = read('data/words-5.json'), K = read('data/skills.json'), broken = read('data/broken-6.json'), runs = Object.fromEntries(['small', 'large', 'copy'].map((t) => [t, read(`data/run-${t}.json`)]));
  const E = { two: read('data/exam-2.json'), three: read('data/exam-3.json'), four: read('data/exam-4.json'), five: read('data/exam-5.json') };
  if (existsSync(`${from}/exam6-1.5B.json`)) {   // the sixth exam: the files' run, the bigger AI asked in words, and the reading of every answer said
    const a = read(`${from}/exam6-1.5B.json`), big = read(`${from}/exam6-big.json`), marked = read(`${from}/read-6.json`); if (big.seal !== a.seal) throw new Error('the two runs do not carry the same seal');
    const { clauses, ...own } = a; E.six = { ...own, texts: { ...a.texts, ...big.texts }, big: big.model, read: marked.read, reader: marked.reader, largest: Math.max(...['letter', 'note', 'plain'].map((m) => Buffer.byteLength(readFileSync(`skills/law-${m}.skill.json`)))) }; writeFileSync('data/exam-6.json', JSON.stringify(E.six) + '\n');
  } else E.six = read('data/exam-6.json');
  for (const [e, seal] of [[E.two, 'SEAL-3.json'], [E.three, 'SEAL-4.json'], [E.four, 'SEAL-5.json'], [E.five, 'SEAL-6.json'], [E.six, 'SEAL-7.json']]) if (e.seal !== sealOf(seal)) throw new Error(`these answers do not carry ${seal}: the exam machine writes it in, after checking every sealed file it holds`);
  const R = results(runs, E, Q, K.skills, K.dissolved, first, book, broken); writeFileSync('data/results.json', JSON.stringify(R, null, 1) + '\n');
  writeFileSync('data/sample-6.json', JSON.stringify(sample(E.six, Q.six)) + '\n'); writeFileSync('data/published.json', JSON.stringify({ run: true, seal: sealOf('SEAL-7.json') }) + '\n');
  for (const v of R.verdicts.slice(0, 8)) console.log(`${v.pass ? 'pass' : 'FAIL'}  ${v.id} ${v.name}: ${v.result}`);
}
