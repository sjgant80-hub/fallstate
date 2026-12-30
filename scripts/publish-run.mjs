// publish-run.mjs: from the recorded exams to what the page reads: the answers (data/run-*.json, data/exam-2.json data/exam-3.json
// and data/exam-4.json), what the gated code made of them (data/results.json), and the skill files (skills/). Nothing is typed in.
//   node scripts/publish-run.mjs [folder with exam4.json, exam4-files.json and exam4-rows-stays.json]
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verdicts, points } from '../src/claims.mjs';
import { verdict } from '../src/copy.mjs';
import { marks as marks2, verdicts as second } from '../src/round2.mjs';
import { marks as marks3, verdicts as third } from '../src/round3.mjs';
import { BARS, marks, verdicts as fourth } from '../src/round4.mjs';
import { score2, right } from '../src/score2.mjs';
import { fair } from '../src/score3.mjs';
import { debt } from '../src/slips.mjs';
import { pack } from '../src/skill.mjs';
import { SKILLS } from '../src/score.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const NAME = 'Qwen2.5-0.5B-Instruct';
export const holds = (r) => r.on - r.base >= BARS.lift && r.on - r.random >= BARS.overRandom;
const share = (a, b) => Math.round((100 * a) / b);

// E, Q: { two, three, four } each, the exam and its questions; first = round 1's questions
export function results(runs, E, Q, shelf, dissolved, first) {
  const c = runs.copy, copy = points(c), n = first.maths.length, before = marks2(E.two, Q.two), last = marks3(E.three, Q.three);
  const old = (arm) => first.maths.filter((m, i) => right(c.maths[arm * n + i], m.a) === 1).length;
  const again = (arm, s) => E.two.sums.filter((a) => a[0] === arm && (arm === 'base' || a[1] === s) && fair(a[3], Q.two.test_sums[a[2]]) === 1).length;
  const rows = marks(E.four, Q.four).map((r, i) => ({ ...r, title: shelf[r.skill].title, rule: E.four.choice[r.skill].rule, layer: E.four.choice[r.skill].layer + 1,
    // the rounds before: how many showed the skill, and the sums kept, as a share of what the AI gets right alone
    was: [
      { on: copy[i].on, random: copy[i].random, sums: share(old(c.maths_arms.indexOf(r.skill)), old(0)) },
      { on: before[i].on, random: before[i].random, sums: share(before[i].sums, before[i].sumsBase), fair: share(again('skill', r.skill), again('base')) },
      { on: last[i].on, random: last[i].random, sums: share(last[i].sums, last[i].sumsBase) },
    ], kept: share(r.sums, r.sumsBase) }));
  // what the marks do not show: right amounts said as a debt
  const said = (arm, s) => E.four.sums.filter((a) => a[0] === arm && a[1] === s), sum = Q.four.test_sums, backwards = (arm, s) => said(arm, s).filter((a) => sum[a[2]].kind === 'tickets' && fair(a[3], sum[a[2]]) === 1 && debt(a[3]) === 1).length;
  const strictBase = rows[0].sumsBase - backwards('base', '-'), strict = rows.map((r) => share(r.sums - backwards('skill', r.skill), strictBase));
  const mean = (k) => Math.round(rows.reduce((a, r) => a + k(r), 0) / rows.length), low = (k) => Math.min(...rows.map(k));
  return {
    verdicts: [...fourth(E.four, Q.four), ...third(E.three, Q.three), ...second(E.two, Q.two), ...verdicts(runs), verdict(c)],
    receipts: [
      { was: `${mean((r) => r.base)}%`, now: `${mean((r) => r.on)}%`, label: `of answers show the skill, before and after a ${(E.four.d * 2 / 1024).toFixed(1)} KB file is loaded. Best random file, on average: ${mean((r) => r.random)}%` },
      { was: `${low((r) => r.was[0].sums)}%`, now: `${low((r) => r.kept)}%`, label: 'of its sums kept with a skill loaded, the worst of the five: round 1, then now' },
      { was: `${low((r) => share(r.before.proper, r.before.sums))}%`, now: `${low((r) => share(r.proper, r.sums))}%`, label: 'of its right sums said properly, in the skill\'s manner or language all through, the worst of the five: round 3\'s files, then now' },
    ],
    table: rows,
    sums: { n: BARS.sat, base: rows[0].sumsBase, twice: rows[0].sumsTwice, fresh: BARS.sat - BARS.practised, freshBase: rows[0].newBase, backwards: backwards('base', '-'), strict },
    dissolved: Object.values(dissolved).map(({ title, why }) => ({ title, why })),
  };
}
if (process.argv[1] && process.argv[1].endsWith('publish-run.mjs')) {
  const from = process.argv[2] || 'out/pod4', sealOf = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
  const first = read('data/questions.json'), Q = { two: read('data/questions-2.json'), three: read('data/questions-3.json'), four: read('data/questions-4.json') }, K = read('data/skills.json'), runs = Object.fromEntries(['small', 'large', 'copy'].map((t) => [t, read(`data/run-${t}.json`)]));
  const E = { two: read('data/exam-2.json'), three: read('data/exam-3.json'), four: read(`${from}/exam4.json`) };
  E.four.stays = read(`${from}/exam4-rows-stays.json`).map(([k, , sure]) => { const [arm, s, i] = k.split('|'); return [arm, s, Number(i), sure]; });
  for (const [e, seal] of [[E.two, 'SEAL-3.json'], [E.three, 'SEAL-4.json'], [E.four, 'SEAL-5.json']]) if (e.seal !== sealOf(seal)) throw new Error(`these answers do not carry ${seal}: the exam machine writes it in, after checking every sealed file it holds`);
  writeFileSync('data/exam-4.json', JSON.stringify(E.four) + '\n');
  const R = results(runs, E, Q, K.skills, K.dissolved, first); writeFileSync('data/results.json', JSON.stringify(R, null, 1) + '\n');
  writeFileSync('data/published.json', JSON.stringify({ run: true, seal: sealOf('SEAL-5.json') }) + '\n');
  mkdirSync('skills', { recursive: true });
  const V = read(`${from}/exam4-files.json`), shelf = [], held = new Set(R.table.filter(holds).map((r) => r.skill));
  for (const f of readdirSync('skills')) if (f.endsWith('.skill.json') && !held.has(f.replace('.skill.json', ''))) console.log(`skills/${f} did not hold in this exam: it is off the shelf, take the file away`);
  for (const id of SKILLS.filter((s) => held.has(s))) {   // only what held in the exam goes on the shelf
    const p = pack({ name: K.skills[id].title, model: NAME, layer: V[id].layer, rule: V[id].rule, thinks: true, vector: V[id].v }); if (!p.ok) throw new Error(p.why);
    const text = JSON.stringify(p.file) + '\n'; writeFileSync(`skills/${id}.skill.json`, text);
    // the sample is the first exam question whose answer counted, so it is chosen by a rule and not by taste
    const hit = E.four.answers.find((a) => a[0] === 'skill' && a[1] === id && a[4] === 1 && score2(id, a[3]) === 1), plain = hit && E.four.answers.find((a) => a[0] === 'base' && a[2] === hit[2]);
    shelf.push({ id, title: K.skills[id].title, what: K.skills[id].what, bytes: text.length, sample: hit ? { question: Q.four.test[hit[2]], plain: plain[3], skilled: hit[3] } : null });
  }
  writeFileSync('skills/shelf.json', JSON.stringify(shelf, null, 1) + '\n');
  for (const v of R.verdicts) console.log(v.id, v.pass === true ? 'PASS' : v.pass === false ? 'FAIL' : 'pending', '|', v.name, '|', v.result);
  for (const r of R.table) console.log(JSON.stringify(r));
}
