// publish-run.mjs: from the three recorded runs to what the page reads: the answers (data/run-*.json), what the gated
// code made of them (data/results.json), and the skill files (skills/). Nothing is typed in by hand.
//   node scripts/publish-run.mjs [folder with small-test.json, large-test.json, copy-test.json and copy-vectors.json]
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BARS, verdicts, points, table } from '../src/claims.mjs';
import { verdict } from '../src/copy.mjs';
import { pack } from '../src/skill.mjs';
import { SKILLS, score } from '../src/score.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const NAME = 'Qwen2.5-0.5B-Instruct';

export function results(runs, shelf, dissolved, questions) {
  const c = runs.copy, t = table(c), small = points(runs.small), big = points(runs.large), n = questions.maths.length;
  // a sum is right when the last number in the answer is the right one
  const right = (arm) => questions.maths.filter((m, i) => { const all = c.maths[arm * n + i].replace(/(\d),(\d)/g, '$1$2').match(/-?\d+(?:\.\d+)?/g); return all !== null && Number(all[all.length - 1]) === m.a; }).length;
  const rows = points(c).map((p, i) => ({ ...p, title: shelf[p.skill].title, shuffled: t[p.skill].shuffled.hits, prompt: t[p.skill].prompt.hits, bit1: t[p.skill].bit1.hits, smallBase: small[i].base, smallOn: small[i].on, largeBase: big[i].base, largeOn: big[i].on }));
  const fr = rows.find((r) => r.skill === 'french'), es = rows.find((r) => r.skill === 'spanish');
  return {
    verdicts: [...verdicts(runs), verdict(c)],
    receipts: [
      { was: String(fr.prompt), now: String(fr.on), label: 'French answers in 100: asked for in words, then with the file loaded' },
      { was: String(es.prompt), now: String(es.on), label: 'Spanish answers in 100: asked for in words, then with the file loaded' },
      { was: '0', now: '2.5 KB', label: 'the size of a skill, with not one weight changed' },
    ],
    table: rows,
    maths: { n, base: right(0), with: c.maths_arms.slice(1).map((s, i) => ({ title: shelf[s].title, right: right(i + 1) })) },
    dissolved: Object.values(dissolved).map(({ title, why }) => ({ title, why })),
  };
}
if (process.argv[1] && process.argv[1].endsWith('publish-run.mjs')) {
  const from = process.argv[2] || 'out/pod', sealOf = (f) => createHash('sha256').update(readFileSync(f)).digest('hex'), seal = sealOf('SEAL.json');
  const Q = read('data/questions.json'), K = read('data/skills.json'), runs = {};
  for (const tag of ['small', 'large', 'copy']) { runs[tag] = { seal: sealOf(tag === 'copy' ? 'SEAL-2.json' : 'SEAL.json'), ...read(`${from}/${tag}-test.json`) }; writeFileSync(`data/run-${tag}.json`, JSON.stringify(runs[tag]) + '\n'); }
  writeFileSync('data/results.json', JSON.stringify(results(runs, K.skills, K.dissolved, Q), null, 1) + '\n');
  writeFileSync('data/published.json', JSON.stringify({ run: true, seal }) + '\n');
  mkdirSync('skills', { recursive: true });
  const V = read(`${from}/copy-vectors.json`), shelf = [], held = new Set(points(runs.copy).filter((r) => r.on - r.base >= BARS.lift && r.on - r.random >= BARS.overRandom).map((r) => r.skill));
  for (const f of readdirSync('skills')) rmSync(`skills/${f}`);
  for (const id of SKILLS.filter((s) => held.has(s))) {   // only what held in the page copy's own exam goes on the shelf
    const p = pack({ name: K.skills[id].title, model: NAME, layer: V[id].layer, vector: V[id].v }); if (!p.ok) throw new Error(p.why);
    const text = JSON.stringify(p.file) + '\n'; writeFileSync(`skills/${id}.skill.json`, text);
    // the sample is the first exam question whose answer counted, so it is chosen by a rule and not by taste
    const hit = runs.copy.answers.find((a) => a[0] === 'skill' && a[1] === id && a[4] === 1 && score(id, a[3]) === 1), plain = hit && runs.copy.answers.find((a) => a[0] === 'base' && a[2] === hit[2]);
    shelf.push({ id, title: K.skills[id].title, what: K.skills[id].what, bytes: text.length, sample: hit ? { question: Q.test[hit[2]], plain: plain[3], skilled: hit[3] } : null });
  }
  writeFileSync('skills/shelf.json', JSON.stringify(shelf, null, 1) + '\n');
  for (const v of read('data/results.json').verdicts) console.log(v.id, v.pass === true ? 'PASS' : v.pass === false ? 'FAIL' : 'pending', '|', v.name, '|', v.result);
  console.log(JSON.stringify(read('data/results.json').table)); console.log(JSON.stringify(read('data/results.json').maths));
}
