// publish-run.mjs: from the recorded exams to what the page reads: the answers (data/run-*.json, data/exam-2.json), what
// the gated code made of them (data/results.json), and the skill files (skills/). Nothing is typed in by hand.
//   node scripts/publish-run.mjs [folder with copy-exam.json and copy-files.json]
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verdicts, points } from '../src/claims.mjs';
import { verdict } from '../src/copy.mjs';
import { BARS, marks, verdicts as second } from '../src/round2.mjs';
import { score2, right } from '../src/score2.mjs';
import { fair } from '../src/score3.mjs';
import { pack } from '../src/skill.mjs';
import { SKILLS } from '../src/score.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const NAME = 'Qwen2.5-0.5B-Instruct';
export const holds = (r) => r.on - r.base >= BARS.lift && r.on - r.random >= BARS.overRandom;

export function results(runs, exam, shelf, dissolved, first, Q) {
  const c = runs.copy, small = points(runs.small), big = points(runs.large), copy = points(c), n = first.maths.length;
  const old = (arm) => first.maths.filter((m, i) => right(c.maths[arm * n + i], m.a) === 1).length;
  const rows = marks(exam, Q).map((r, i) => ({ ...r, title: shelf[r.skill].title, rule: exam.choice[r.skill].rule, layer: exam.choice[r.skill].layer + 1,
    // round 1: its own exam and sums, and the same exam and sums sat again by the new files
    first: { copy: copy[i].on, random: copy[i].random, small: small[i].on, large: big[i].on, sums: old(c.maths_arms.indexOf(r.skill)),
      again: exam.frozen.filter((a) => a[0] === 'skill' && a[1] === r.skill && a[4] === 1 && score2(r.skill, a[3]) === 1).length,
      sumsAgain: exam.frozen_sums.filter((a) => a[0] === 'skill' && a[1] === r.skill && right(a[3], first.maths[a[2]].a) === 1).length } }));
  const mean = (k) => Math.round(rows.reduce((a, r) => a + k(r), 0) / rows.length), low = (k) => Math.min(...rows.map(k));
  return {
    verdicts: [...second(exam, Q), ...verdicts(runs), verdict(c)],
    receipts: [
      { was: `${mean((r) => r.base)}%`, now: `${mean((r) => r.on)}%`, label: `of answers show the skill, before and after the file is loaded. Best random file, on average: ${mean((r) => r.random)}%` },
      { was: `${Math.round((100 * low((r) => r.first.sums)) / n)}%`, now: `${Math.round((100 * low((r) => r.sums)) / BARS.sat)}%`, label: `sums right with a skill loaded, the worst of the five: last round, then this one. With no skill: ${Math.round((100 * rows[0].sumsBase) / BARS.sat)}%` },
      { was: '0', now: `${(exam.d * 2 / 1024).toFixed(1)} KB`, label: 'the numbers in a skill, with not one weight changed' },
    ],
    table: rows, // the same recorded sums under the fairer rule written after this exam: beside the sealed marks, never in place of them
    fair: Object.fromEntries(['-', ...rows.map((r) => r.skill)].map((s) => [s === '-' ? 'base' : s, exam.sums.filter((a) => a[0] === (s === '-' ? 'base' : 'skill') && a[1] === s && fair(a[3], Q.test_sums[a[2]]) === 1).length])),
    sums: { n: BARS.sat, base: rows[0].sumsBase, fresh: BARS.sat - BARS.practised, freshBase: rows[0].newBase, firstN: n, firstBase: old(0) },
    dissolved: Object.values(dissolved).map(({ title, why }) => ({ title, why })),
  };
}
if (process.argv[1] && process.argv[1].endsWith('publish-run.mjs')) {
  const from = process.argv[2] || 'out/pod2', sealOf = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
  const first = read('data/questions.json'), Q = read('data/questions-2.json'), K = read('data/skills.json'), runs = Object.fromEntries(['small', 'large', 'copy'].map((t) => [t, read(`data/run-${t}.json`)]));
  const exam = read(`${from}/copy-exam.json`); if (exam.seal !== sealOf('SEAL-3.json')) throw new Error('these answers do not carry this seal: the exam machine writes it in, after checking every sealed file it holds');
  writeFileSync('data/exam-2.json', JSON.stringify(exam) + '\n');
  const R = results(runs, exam, K.skills, K.dissolved, first, Q); writeFileSync('data/results.json', JSON.stringify(R, null, 1) + '\n');
  writeFileSync('data/published.json', JSON.stringify({ run: true, seal: sealOf('SEAL-3.json') }) + '\n');
  mkdirSync('skills', { recursive: true });
  const V = read(`${from}/copy-files.json`), shelf = [], held = new Set(R.table.filter(holds).map((r) => r.skill));
  for (const f of readdirSync('skills')) rmSync(`skills/${f}`);
  for (const id of SKILLS.filter((s) => held.has(s))) {   // only what held in the exam goes on the shelf
    const p = pack({ name: K.skills[id].title, model: NAME, layer: V[id].layer, rule: V[id].rule, vector: V[id].v }); if (!p.ok) throw new Error(p.why);
    const text = JSON.stringify(p.file) + '\n'; writeFileSync(`skills/${id}.skill.json`, text);
    // the sample is the first exam question whose answer counted, so it is chosen by a rule and not by taste
    const hit = exam.answers.find((a) => a[0] === 'skill' && a[1] === id && a[4] === 1 && score2(id, a[3]) === 1), plain = hit && exam.answers.find((a) => a[0] === 'base' && a[2] === hit[2]);
    shelf.push({ id, title: K.skills[id].title, what: K.skills[id].what, bytes: text.length, sample: hit ? { question: Q.test[hit[2]], plain: plain[3], skilled: hit[3] } : null });
  }
  writeFileSync('skills/shelf.json', JSON.stringify(shelf, null, 1) + '\n');
  for (const v of R.verdicts) console.log(v.id, v.pass === true ? 'PASS' : v.pass === false ? 'FAIL' : 'pending', '|', v.name, '|', v.result);
  for (const r of R.table) console.log(JSON.stringify(r));
}
