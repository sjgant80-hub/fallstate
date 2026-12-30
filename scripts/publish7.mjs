// publish7.mjs: from the seventh round's recorded exam to what the shelf page reads. Nothing is typed in.
//   node scripts/publish7.mjs [folder with exam7-1.5B.json, exam7-big.json and read-7.json]
// writes data/exam-7.json (every answer), data/results-7.json (what the gated rules made of them) and data/sample-7.json (the sets of notes the page opens on)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ORDER, answers, checker, marks, tries, verdicts } from '../src/round7.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const SHOWN = 6;   // the page opens on sets of notes where every job was right, the ones that also show a stopped try first
export function sample(run, questions, stock) {
  const by = Object.fromEntries(ORDER.map((j) => [j, answers(run, questions, stock, j)])), rows = questions.notes.map((notes, i) => ({ i, notes, answers: Object.fromEntries(ORDER.map((j) => [j, { text: by[j][i].text, ok: by[j][i].ok, stopped: tries(run, j, i).slice(0, Math.max(0, by[j][i].try - 1)) }])) }));
  return { notes: rows.filter((r) => ORDER.every((j) => r.answers[j].ok)).sort((a, b) => ORDER.filter((j) => b.answers[j].stopped.length).length - ORDER.filter((j) => a.answers[j].stopped.length).length || a.i - b.i).slice(0, SHOWN) };
}
export function results(run, questions, stock, practice) {
  const m = marks(run, questions, stock), c = checker(questions, stock), sum = (k) => m.reduce((a, r) => a + r[k], 0), all = ORDER.length * questions.notes.length;
  return { verdicts: verdicts(run, questions, stock, questions), marks: m, checker: c, largest: run.largest, practice, reader: run.reader, receipts: [
    { was: `${sum('asked')}`, now: `${sum('first')}`, label: `right first time, of ${all}: the same AI told how in words, then with a cartridge` },
    { was: `${sum('big')}`, now: `${sum('first')}`, label: `right first time, of ${all}: an AI over four times the size told how in words, then ours with a cartridge` },
    { was: `${sum('bareShape')}`, now: `${sum('shape')}`, label: `times it did the right job, of ${all}: no cartridge, then with one. Nobody tells it which job` } ] };
}
if (process.argv[1] && process.argv[1].endsWith('publish7.mjs')) {
  const from = process.argv[2] || 'out/pod7', Q = read('data/questions-7.json'), stock = read('data/words-7.json'), seal = createHash('sha256').update(readFileSync('SEAL-8.json')).digest('hex');
  if (existsSync(`${from}/exam7-1.5B.json`)) {
    const a = read(`${from}/exam7-1.5B.json`), big = read(`${from}/exam7-big.json`), marked = read(`${from}/read-7.json`); if (big.seal !== a.seal) throw new Error('the two runs do not carry the same seal');
    writeFileSync('data/exam-7.json', JSON.stringify({ ...a, texts: { ...a.texts, ...big.texts }, big: big.model, read: marked.read, reader: marked.reader, largest: Math.max(...ORDER.map((j) => readFileSync(`skills/job-${j}.json`).length)), practice: marked.practice }) + '\n');
  }
  const run = read('data/exam-7.json'); if (run.seal !== seal) throw new Error('these answers do not carry SEAL-8.json: the exam machine writes it in, after checking every sealed file it holds');
  const R = results(run, Q, stock, run.practice); writeFileSync('data/results-7.json', JSON.stringify(R, null, 1) + '\n'); writeFileSync('data/sample-7.json', JSON.stringify(sample(run, Q, stock)) + '\n');
  for (const v of R.verdicts) console.log(`${v.pass ? 'pass' : v.pass === null ? 'wait' : 'FAIL'}  ${v.id} ${v.name}: ${v.result}`);
}
