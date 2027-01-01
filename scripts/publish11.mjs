// publish11.mjs: from the eleventh round's recorded exam to what the studio reads. Nothing is typed in.
//   node scripts/publish11.mjs [folder with exam11-home.json, exam11-other.json, exam11-little.json, exam11-home-places.json and page11.json] [2, for the second sitting]
// The second sitting has the same claims and bars. Its frame is the second edition, and its files end in 12
// writes data/exam-11.json (every answer, marked) and data/results-11.json (what the gated rules made of them)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import * as FORM from '../src/form.mjs'; import { AIS, ARMS, mark, sums, verdicts, receipts } from '../src/round11.mjs'; import { pack } from '../src/dock.mjs'; import { finish as first } from '../src/frame.mjs'; import { finish as second } from '../src/frame2.mjs'; import { odd } from '../src/sense.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8')), cos = (a, b) => { let x = 0, y = 0, z = 0; a.forEach((v, i) => { x += v * b[i]; y += v * v; z += b[i] * b[i]; }); return x / Math.sqrt(y * z); };
// does the page's own place for each job lie nearest to the exam machine's place for that same job, out of every job in the exam?
export const agree = (page, exam) => page.filter((p, i) => exam.map((e) => cos(p.place, e)).reduce((best, v, j, all) => (v > all[best] ? j : best), 0) === i).length;
export function gather(parts, Q, page, places, seal, finish = first) {
  for (const k of AIS) if (parts[k].seal !== seal) throw new Error('these answers do not carry its seal: the exam machine writes it in, after checking every sealed file it holds');
  const jobs = Q.jobs.map(({ name, who, rule, check, examples, fresh }) => ({ name, who, rule, check, examples, fresh })), ais = Object.fromEntries(AIS.map((k) => { const arms = Object.fromEntries(Object.entries(parts[k].arms).map(([a, rows]) => [(ARMS.find((x) => x[1] === a) || [a])[0], a.includes('+') ? rows.map((r) => ({ ...r, text: finish(Q.jobs[r.job].frame, r.text) })) : rows])); for (const [a] of ARMS) if (!arms[a] || arms[a].length !== jobs.length * jobs[0].fresh.length) throw new Error(`${k} did not sit all of ${a}`); return [k, { name: parts[k].ai, sha: parts[k].sha, arms }]; }));
  const bytes = Math.max(...page.map((p, i) => { const f = pack({ name: jobs[i].name, job: jobs[i].name, space: 'fallstate-space/1', place: Float32Array.from(p.place), words: [], opens: FORM.opens(FORM.learn(jobs[i].examples).form) }); if (!f.ok) throw new Error(f.why); return JSON.stringify({ ...f.file, form: { ...FORM.learn(jobs[i].examples).form, frame: Q.jobs[i].frame } }).length; }));
  return mark({ seal, jobs, ais, page: { same: agree(page, places), of: page.length, seconds: page.map((p) => p.ms / 1000), bytes } }, FORM);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const two = process.argv[3] === '2', n = two ? 12 : 11, from = process.argv[2] || `out/exam${n}`, sheet = `SEAL-${n + 1}.json`, seal = createHash('sha256').update(readFileSync(sheet)).digest('hex');
  if (existsSync(`${from}/exam${n}-home.json`)) { const P = read(`${from}/exam${n}-home-places.json`); writeFileSync(`data/exam-${n}.json`, `${JSON.stringify(gather(Object.fromEntries(AIS.map((k) => [k, read(`${from}/exam${n}-${k}.json`)])), read(`data/questions-${n}.json`), read(`${from}/page${n}.json`), P[Object.keys(P).find((k) => k.startsWith('made'))], seal, two ? second : first))}\n`); }
  const run = read(`data/exam-${n}.json`); if (run.seal !== seal) throw new Error('these answers do not carry its seal'); const v = verdicts(run), S = sums(run), rows = AIS.flatMap((k) => run.ais[k].arms.made.filter((r) => r.ok));
  writeFileSync(`data/results-${n}.json`, `${JSON.stringify({ verdicts: v, receipts: receipts(run), sums: S }, null, 1)}\n`); for (const c of v) console.log(`${c.pass ? 'pass' : 'FAIL'}  ${c.id} ${c.name}: ${c.result}`);
  for (const [a, , n] of ARMS) console.log(a.padEnd(10), AIS.map((k) => `${k} ${S.ais[k].arms[a].form}/${S.ais[k].arms[a].ok}`).join('  '), n); console.log('passing answers the sense rules call odd', rows.filter((r) => odd(r.text).length).length, 'of', rows.length);
}
