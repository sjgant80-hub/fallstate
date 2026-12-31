// publish10.mjs: from the tenth round's recorded exam to what the page of one file and three AIs reads. Nothing is typed in.
//   node scripts/publish10.mjs [folder with exam10-home.json, exam10-little.json, exam10-other.json, trial10.json and words10.json]
// writes data/exam-10.json (every answer), data/results-10.json (what the gated rules made of them) and data/sample-10.json (the notes and answers the page opens on)
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { JOBS, ARMS, sums, verdicts, receipts } from '../src/round10.mjs'; import { verdict, kept } from '../src/watcher.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8')), AIS = ['home', 'little', 'other'];
const plain = (arm) => (arm.startsWith('shuffled:') ? 'shuffled' : arm.startsWith('swapped:') ? 'swapped' : arm.startsWith('sums:') ? 'sums' : ['bare', 'words', 'own', 'asked'].includes(arm) ? arm : 'docked');
export function gather(parts, trial, words, seal, need) {
  for (const p of [...AIS.map((k) => parts[k]), trial]) if (p.seal !== seal) throw new Error('these answers do not carry SEAL-11.json: the exam machine writes it in, after checking every sealed file it holds');
  const ais = Object.fromEntries(AIS.map((k) => { const arms = {}; for (const [arm, rows] of Object.entries(parts[k].arms)) { const n = plain(arm); if (arms[n]) throw new Error(`two arms are called ${n}`); arms[n] = rows; } for (const a of ARMS) if (!arms[a]) throw new Error(`${k} never sat ${a}`); return [k, { name: parts[k].ai, sha: parts[k].sha, arms }]; }));
  const files = trial.files.map((f, i) => { const tries = trial.open.filter((r) => r.file === i).map((r) => ({ ...r, ok: kept(r) })).sort((a, b) => a.set - b.set), v = verdict(tries, tries.length, need); return { job: f.job, habit: f.habit, docked: v.dock, why: v.why, tries: tries.map(({ set, text, ok, why }) => ({ set, text, ok, why })) }; });
  return { seal, ais, watch: { need, files }, words };
}
export function sample(run, Q, most = 4) {   // the page opens on the sets where the docked file was right in the most places, over all three AIs
  const D = AIS.map((k) => run.ais[k].arms.docked), right = (i) => D.reduce((t, rows) => t + rows.filter((r) => r.set === i && r.ok).length, 0), best = Q.sets.map((_, i) => i).sort((a, b) => right(b) - right(a) || a - b).slice(0, most);
  return { sets: best.map((i) => ({ set: i, notes: Q.sets[i].notes, clause: Q.sets[i].clause, said: Object.fromEntries(AIS.map((k) => [k, Object.fromEntries(JOBS.map((j) => [j, run.ais[k].arms.docked.find((r) => r.job === j && r.set === i).text]))])) })) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const from = process.argv[2] || 'out/exam10', seal = createHash('sha256').update(readFileSync('SEAL-11.json')).digest('hex'), Q = read('data/questions-10.json'), C = read('data/choice-10.json');
  if (existsSync(`${from}/exam10-home.json`)) writeFileSync('data/exam-10.json', `${JSON.stringify(gather(Object.fromEntries(AIS.map((k) => [k, read(`${from}/exam10-${k}.json`)])), read(`${from}/trial10.json`), existsSync(`${from}/words10.json`) ? read(`${from}/words10.json`) : {}, seal, C.need))}\n`);
  const run = read('data/exam-10.json'); if (run.seal !== seal) throw new Error('these answers do not carry SEAL-11.json');
  const v = verdicts(run), largest = Math.max(...JOBS.map((j) => statSync(`skills/place-${j}.json`).size)); writeFileSync('data/results-10.json', `${JSON.stringify({ verdicts: v, receipts: receipts(run), sums: sums(run), largest }, null, 1)}\n`); writeFileSync('data/sample-10.json', `${JSON.stringify(sample(run, Q))}\n`);
  for (const c of v) console.log(`${c.pass ? 'pass' : c.pass === null ? 'wait' : 'FAIL'}  ${c.id} ${c.name}: ${c.result}`);
}
