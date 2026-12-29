// publish-run.mjs: from the two recorded runs to what the page reads: the answers (data/run-*.json), what the gated
// code made of them (data/results.json), and the skill files (skills/). Nothing is typed in by hand.
//   node scripts/publish-run.mjs [folder with small-test.json, large-test.json and small-vectors.json]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { verdicts, receipts, points, table } from '../src/claims.mjs';
import { pack } from '../src/skill.mjs';
import { SKILLS, score } from '../src/score.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const NAME = 'Qwen2.5-0.5B-Instruct';

export function results(runs, shelf, dissolved, questions) {
  const t = table(runs.small), big = points(runs.large), n = questions.maths.length;
  // a sum is right when the last number in the answer is the right one
  const right = (arm) => questions.maths.filter((m, i) => { const all = runs.small.maths[arm * n + i].replace(/(\d),(\d)/g, '$1$2').match(/-?\d+(?:\.\d+)?/g); return all !== null && Number(all[all.length - 1]) === m.a; }).length;
  const arms = runs.small.maths_arms;
  return {
    verdicts: verdicts(runs), receipts: receipts(runs),
    table: points(runs.small).map((p, i) => ({ ...p, title: shelf[p.skill].title, shuffled: t[p.skill].shuffled.hits, prompt: t[p.skill].prompt.hits, bit1: t[p.skill].bit1.hits, top8: t[p.skill].top8.hits, largeBase: big[i].base, largeOn: big[i].on })),
    maths: { n, base: right(0), with: arms.slice(1).map((s, i) => ({ title: shelf[s].title, right: right(i + 1) })) },
    dissolved: Object.values(dissolved).map(({ title, why }) => ({ title, why })),
  };
}
if (process.argv[1] && process.argv[1].endsWith('publish-run.mjs')) {
  const from = process.argv[2] || 'out/pod', seal = createHash('sha256').update(readFileSync('SEAL.json')).digest('hex');
  const Q = read('data/questions.json'), K = read('data/skills.json'), runs = {};
  for (const tag of ['small', 'large']) { runs[tag] = { seal, ...read(`${from}/${tag}-test.json`) }; writeFileSync(`data/run-${tag}.json`, JSON.stringify(runs[tag]) + '\n'); }
  writeFileSync('data/results.json', JSON.stringify(results(runs, K.skills, K.dissolved, Q), null, 1) + '\n');
  writeFileSync('data/published.json', JSON.stringify({ run: true, seal }) + '\n');
  mkdirSync('skills', { recursive: true });
  const V = read(`${from}/small-vectors.json`), shelf = [];
  for (const id of SKILLS) {
    const p = pack({ name: K.skills[id].title, model: NAME, layer: V[id].layer, vector: V[id].v }); if (!p.ok) throw new Error(p.why);
    const text = JSON.stringify(p.file) + '\n'; writeFileSync(`skills/${id}.skill.json`, text);
    // the sample is the first exam question whose answer counted, so it is chosen by a rule and not by taste
    const hit = runs.small.answers.find((a) => a[0] === 'skill' && a[1] === id && a[4] === 1 && score(id, a[3]) === 1), plain = hit && runs.small.answers.find((a) => a[0] === 'base' && a[2] === hit[2]);
    shelf.push({ id, title: K.skills[id].title, what: K.skills[id].what, bytes: text.length, sample: hit ? { question: Q.test[hit[2]], plain: plain[3], skilled: hit[3] } : null });
  }
  writeFileSync('skills/shelf.json', JSON.stringify(shelf, null, 1) + '\n');
  for (const v of read('data/results.json').verdicts) console.log(v.id, v.pass === true ? 'PASS' : v.pass === false ? 'FAIL' : 'pending', '|', v.name, '|', v.result);
  console.log(JSON.stringify(read('data/results.json').table)); console.log(JSON.stringify(read('data/results.json').maths));
}
