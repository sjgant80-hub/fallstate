// files7.mjs: from what the training machine made (raw7.json) to the cartridges as they ship and as the exam uses them: rounded to
// 16 bits exactly as a skill file holds them, with each job's word list, so the exam sits with the very numbers the page will load.
//   node scripts/files7.mjs <raw7.json>    → data/files-7.json and skills/job-*.json
import { readFileSync, writeFileSync } from 'node:fs';
import { pack as skill } from '../src/skill.mjs';
import { pack, open } from '../src/cart.mjs';
import { JOBS } from '../src/jobs.mjs';
const raw = JSON.parse(readFileSync(process.argv[2], 'utf8')), words = JSON.parse(readFileSync('data/words-7.json', 'utf8')), files = {}, bytes = {};
for (const job of Object.keys(JOBS)) {
  const f = raw[job], s = skill({ name: JOBS[job].title, model: 'Qwen2.5-1.5B-Instruct', layer: f.layer, rule: f.rule, thinks: false, vector: f.v, words: {} }); if (!s.ok) throw new Error(`${job}: ${s.why}`);
  const p = pack({ job, words: words[job], skill: s.file }); if (!p.ok) throw new Error(`${job}: ${p.why}`);
  const text = JSON.stringify(p.file) + '\n', o = open(text); if (!o.ok) throw new Error(o.why);
  writeFileSync(`skills/job-${job}.json`, text); bytes[job] = Buffer.byteLength(text); files[job] = { layer: o.skill.layer, rule: o.skill.rule, v: [...o.skill.vector] };
}
writeFileSync('data/files-7.json', JSON.stringify(files) + '\n'); console.log('bytes', bytes);
