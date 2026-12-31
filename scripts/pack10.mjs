// pack10.mjs: the training machine's docks and places → the files a visitor gets: skills/dock-<AI>.json + .bin, skills/place-<job>.json
//   node scripts/pack10.mjs <folder from `bridge10.py export`>
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'; import DOCK from '../src/dock.mjs';
const from = process.argv[2], read = (p) => JSON.parse(readFileSync(p, 'utf8')), P = read(`${from}/places.json`), W = read('data/words-10.json'), O = read('data/opens-10.json'), NAME = { reply: 'Customer reply', complaint: 'Complaint answer', text: 'Text message', board: 'Board summary', todo: 'To-do list', letter: 'Client letter', note: 'Partner note', plain: 'Plain English' };
const docks = ['home', 'little', 'other'].map((k) => { copyFileSync(`${from}/${k}.bin`, `skills/dock-${k}.bin`); writeFileSync(`skills/dock-${k}.json`, `${JSON.stringify(read(`${from}/${k}.json`))}\n`); const d = DOCK.dock(read(`skills/dock-${k}.json`), new Uint8Array(readFileSync(`skills/dock-${k}.bin`))); if (!d.ok) throw new Error(`${k}: ${d.why}`); return d; });
for (const [job, name] of Object.entries(NAME)) {
  const p = DOCK.pack({ name, job, space: docks[0].space, place: P[job], words: W[job] || [], opens: O[job] || [] }); if (!p.ok) throw new Error(`${job}: ${p.why}`);
  const text = `${JSON.stringify(p.file)}\n`, c = DOCK.read(text); for (const d of docks) { const x = DOCK.press(c, d); if (!x.ok) throw new Error(`${job}: ${x.why}`); }
  writeFileSync(`skills/place-${job}.json`, text); console.log(name, text.length, 'bytes, goes in all', docks.length);
}
