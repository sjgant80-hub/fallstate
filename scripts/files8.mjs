// files8.mjs: from what the practice machine measured (raw8.json) to what the page and the exam both load: the firewall's sensors and
// the driver's directions, rounded to 16 bits as a skill file holds them, and the clash card written from the measured pairs.
//   node scripts/files8.mjs <raw8.json> <shelf8.json>    → data/files-8.json (the exam's numbers) and skills/guard.json (the same, as the page loads them)
import { readFileSync, writeFileSync } from 'node:fs';
import { pack, unpack } from '../src/skill.mjs';
import { HABITS } from '../src/habits.mjs';
import { write } from '../src/clash.mjs';
import { ALL, BARS } from '../src/round8.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8')), raw = read(process.argv[2]), shelf = read(process.argv[3]), MODEL = 'Qwen2.5-1.5B-Instruct';
const file = (name, layer, vector) => { const p = pack({ name, model: MODEL, layer, rule: 'push', thinks: false, vector, words: {} }); if (!p.ok) throw new Error(`${name}: ${p.why}`); return p.file; }, numbers = (f) => [...unpack(f).vector];
const lay = (walls) => walls.map((w) => ({ layer: w.layer, ceilings: w.ceilings.map((c) => Math.fround(c)), sensors: w.sensors.map((v, i) => file(HABITS[i].id, w.layer, v)) })), plain = (walls) => walls.map((w) => ({ ...w, sensors: w.sensors.map(numbers) }));
// a clash is a pair where, together and driven, either one keeps less than nine tenths of what it gets alone
const clashes = Object.entries(shelf.pairs).filter(([k]) => k.endsWith('|True')).map(([k, got]) => [k.split('|')[0].split('+'), got]).filter(([[a, b], got]) => got[0] < BARS.kept * shelf.alone[a] || got[1] < BARS.kept * shelf.alone[b]).map(([p]) => p);
const card = write([...ALL], clashes); if (!card.ok) throw new Error(card.why);
const own = Object.fromEntries(Object.entries(raw.own).map(([c, rows]) => [c, rows.map((r) => r.map((x) => Math.fround(x)))])), wall = lay(raw.wall), base = file('ordinary', raw.layer, raw.base), keys = { notes: file('notes', raw.layer, raw.keys.notes), clause: file('clause', raw.layer, raw.keys.clause) };
writeFileSync('data/files-8.json', JSON.stringify({ layer: raw.layer, how: raw.how, base: numbers(base), keys: { notes: numbers(keys.notes), clause: numbers(keys.clause) }, wall: plain(wall), own, random: plain(lay(raw.random)), card, measured: { alone: shelf.alone, pairs: shelf.pairs } }) + '\n');
const text = JSON.stringify({ v: 'fallstate-guard/1', model: MODEL, driver: { base, keys }, wall, own, card }) + '\n'; writeFileSync('skills/guard.json', text);
console.log(clashes.length, 'clashes in', card.rules.length, 'rules of', card.n, 'parts:', JSON.stringify(card.rules), '· guard file', Math.round(text.length / 1024), 'KB');
