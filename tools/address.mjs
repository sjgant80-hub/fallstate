// address.mjs: give each skill its address and find a skill from plain words, with the estate's own parts: the local
// embedding model (nothing leaves the laptop) and twelve-faces (768 numbers to 12 bytes, folded into one integer).
//   node tools/address.mjs        writes data/addresses.json: the addresses, and how often plain words found the right skill
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
const TF = '../../twelve-faces/src/';
const { SHAPE, encode, normalize } = await import(TF + 'pq.mjs'), { foldCode, unfoldCode } = await import(TF + 'fold12.mjs'), { table, scores } = await import(TF + 'search.mjs');
const raw = readFileSync(`${homedir()}/.si-didy/twelve-faces/books.f32`), flat = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), sub = SHAPE.dim / SHAPE.faces;
const model = { shape: { ...SHAPE }, books: Array.from({ length: SHAPE.faces }, (_, f) => flat.slice(f * SHAPE.k * sub, (f + 1) * SHAPE.k * sub)) };
const embed = async (t) => normalize(Float32Array.from((await (await fetch('http://localhost:11434/api/embeddings', { method: 'POST', body: JSON.stringify({ model: 'nomic-embed-text', prompt: t }) })).json()).embedding));
const K = JSON.parse(readFileSync('data/skills.json', 'utf8')).skills, ids = Object.keys(K);
// written before the first try, four ways of asking for each
const ASK = { direct: ['just give me the answer, no waffle', 'be brief and blunt', 'stop adding disclaimers', 'one short sentence please'], spanish: ['reply in Spanish', 'respóndeme en español', 'my customers are in Madrid', 'talk to me in Castilian'], bullets: ['put it in a list', 'give me the key points as dashes', 'I want something I can skim', 'bulleted summary'], analogy: ['explain it with a comparison', 'make it easy to picture', 'use an everyday example', 'tell me what it is like'], french: ['reply in French', 'réponds en français', 'my customers are in Paris', 'write it for a reader in Lyon'] };
const V = {}, code = {};
for (const id of ids) { V[id] = await embed(`${K[id].title}. ${K[id].what}`); code[id] = encode(V[id], model); }
const book = Uint8Array.from(ids.flatMap((id) => [...code[id]])), rows = [];
for (const id of ids) for (const q of ASK[id]) {
  const v = await embed(q), s = scores(table(v, model), book, SHAPE.faces), full = ids.map((k) => V[k].reduce((a, x, i) => a + x * v[i], 0));
  rows.push({ asked: q, want: id, byAddress: ids[s.indexOf(Math.max(...s))], byFull: ids[full.indexOf(Math.max(...full))] });
}
const out = { addresses: Object.fromEntries(ids.map((id) => { const n = foldCode(code[id]), back = unfoldCode(n); return [id, { address: String(n), exact: String([...(back.code ?? back)]) === String([...code[id]]) }]; })), found: { of: rows.length, byAddress: rows.filter((r) => r.byAddress === r.want).length, byFull: rows.filter((r) => r.byFull === r.want).length }, rows };
writeFileSync('data/addresses.json', JSON.stringify(out, null, 1) + '\n'); console.log(out.addresses, out.found, rows.filter((r) => r.byAddress !== r.want).map((r) => `${r.asked} -> ${r.byAddress}`));
