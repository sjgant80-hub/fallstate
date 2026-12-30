// files6.mjs: from what the training machine made (raw6.json) to the files as they ship and as the exam uses them: rounded to
// 16 bits exactly as a skill file holds them, so the exam sits with the very numbers the page will load.
//   node scripts/files6.mjs <raw6.json>    → data/files-6.json and skills/law-*.json
import { readFileSync, writeFileSync } from 'node:fs';
import { pack, unpack } from '../src/skill.mjs';
const raw = JSON.parse(readFileSync(process.argv[2], 'utf8')), TITLE = { letter: 'Letter to the client', note: 'Note to the partner', plain: 'Plain English', reader: 'Second reading' }, model = 'Qwen2.5-1.5B-Instruct', out = {}, bytes = {};
for (const [k, f] of Object.entries(raw)) {
  const p = pack({ name: TITLE[k], model, layer: f.layer, rule: f.rule || 'push', thinks: false, vector: f.v, words: {} }); if (!p.ok) throw new Error(`${k}: ${p.why}`);
  const text = JSON.stringify(k === 'reader' ? { v: 'fallstate-reader/1', at: f.at, file: p.file } : p.file) + '\n', u = unpack(p.file); if (!u.ok) throw new Error(u.why);
  writeFileSync(k === 'reader' ? 'skills/law-reader.json' : `skills/law-${k}.skill.json`, text); bytes[k] = Buffer.byteLength(text);
  out[k] = { layer: u.layer, rule: u.rule, ...(k === 'reader' ? { at: f.at } : {}), v: [...u.vector] };
}
writeFileSync('data/files-6.json', JSON.stringify(out) + '\n'); console.log('bytes', bytes);
