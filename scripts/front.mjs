// front.mjs: what the first screen shows, taken from the recorded exams and from nothing else: the same notes given to the same AI with
// no skill in (the exam's 'bare' arm: same notes, same fence, no file) and with one, and the numbers beside them. test/front.test.mjs
// makes it again and checks that the file is this, exactly.
//   node scripts/front.mjs        writes data/front.json
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ROUND9 from '../src/round9.mjs';
import { JOBS } from '../src/jobs.mjs';

// which recorded set of notes stands beside each job on the first screen: one where that job has work to do
export const SHOWS = { complaint: 54, board: 1, todo: 1, reply: 0, text: 54 };
export function front(root = '.') {
  const read = (p) => JSON.parse(readFileSync(`${root}/data/${p}`, 'utf8'));
  const exam = read('exam-7.json'), sample = read('sample-7.json'), M = read('results-7.json').marks, wide = read('results-8.json').marks, lane = ROUND9.sums(read('exam-9.json')), of = exam.texts['reply|try 1'].length;
  const sum = (k) => M.reduce((t, r) => t + r[k], 0);
  if (exam.weights_before !== exam.weights_after) throw new Error('the AI changed');
  return {
    jobs: M.map((r) => ({ job: r.job, title: r.title, before: r.bareShape, after: r.shape, of })),
    all: { before: sum('bareShape'), after: sum('shape'), ours: sum('first'), told: sum('asked'), big: sum('big'), of: of * M.length },
    lanes: { most: lane.most, faster: lane.faster.toFixed(1), same: lane.same, pairs: lane.pairs },
    calls: { right: wide.calls.right, all: wide.calls.all },
    shows: Object.entries(SHOWS).map(([job, i]) => { const n = sample.notes.find((x) => x.i === i); return { job, i, them: n.notes.them, us: n.notes.us, facts: n.notes.facts, inside: JOBS[job].inside ? n.notes.inside : '', before: exam.texts[`${job}|bare`][i].trim(), after: n.answers[job].text }; }),
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const f = front(); writeFileSync('data/front.json', JSON.stringify(f, null, 1) + '\n'); console.log(JSON.stringify(f.all), JSON.stringify(f.lanes), JSON.stringify(f.jobs.map((j) => [j.job, j.before, j.after]))); }
