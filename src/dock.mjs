// dock.mjs: one cartridge, any AI. A cartridge holds a skill's place in one shared skill space: a short list of numbers that names no AI.
// Each AI has one dock, a table made once, that turns a place into pushes at three of that AI's own layers. So a file made on one AI
// works in every AI that has a dock, and a new AI needs a dock, never a new file.
//   pack({ name, job, space, place, words, opens }) → { ok, file } | { ok: false, why } numbers kept to 16 bits. opens = the words it always starts a line with, line by line
//   read(file or its text)                      → { ok, name, job, space, place, words, opens } | { ok: false, why }
//   same(a, b)                                  → are these two files the same cartridge, letter for letter: a checksum can be forged, so it is never asked
//   dock(head, bytes)                           → { ok, ai, space, K, d, layers, at, size, step, table } | { ok: false, why }
//        head = { v, ai, space, K, d, layers, at: [3 layers], size: [the AI's own size at each], step: [K x 3 scales] }, bytes = K x 3 x d signed bytes
//   press(cartridge, dock, strength)            → { ok, carts } what src/rack.mjs takes, one push a layer | { ok: false, why }
// A file that does not check out, or a dock for another space, is refused with the reason. Pure and total: garbage in never throws.
import { half, whole } from './skill.mjs';
export const VERSION = 'fallstate-place/1', DOCK = 'fallstate-dock/1', MOST = 1024;
const no = (why) => ({ ok: false, why }), obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x), real = (x) => typeof x === 'number' && Number.isFinite(x), count = (x, most) => Number.isInteger(x) && x > 0 && x <= most;
const list = (x) => Array.isArray(x) || x instanceof Float32Array || x instanceof Float64Array, label = (x) => typeof x === 'string' && /\S/u.test(x) && x.length <= 80, word = (w) => typeof w === 'string' && /^\p{L}[\p{L}'’-]{0,30}$/u.test(w);
const HEX = '0123456789abcdef', hex = (v) => Array.from(v, (x) => { const h = half(x); return HEX[h >> 12] + HEX[(h >> 8) & 15] + HEX[(h >> 4) & 15] + HEX[h & 15]; }).join('');
export function check(f) {   // FNV-1a over everything that changes what it does: it catches damage, it is not a signature
  let h = 0x811c9dc5;
  for (const c of [f.v, f.name, f.job, f.space, f.words.join(' '), f.opens.join('\n'), f.place].join('\n')) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
function wrong(f) {
  if (!label(f.name) || !label(f.job)) return 'it does not say what it is called or which job it does';
  if (!label(f.space)) return 'it does not say which skill space it is a place in';
  if (!Array.isArray(f.words) || f.words.length > 400 || !f.words.every(word)) return 'its word list does not read';
  if (!Array.isArray(f.opens) || f.opens.length > 6 || !f.opens.every((o) => typeof o === 'string' && /^\S(?:[^\n]{0,38}\S)?$/u.test(o))) return 'its openings do not read';
  if (typeof f.place !== 'string' || !/^(?:[0-9a-f]{4})+$/u.test(f.place) || f.place.length > MOST * 4) return 'there is no place in it';
  return '';
}
export function pack(c) {
  if (!obj(c) || !list(c.place) || !c.place.length || c.place.length > MOST || !Array.prototype.every.call(c.place, (x) => real(x) && Math.abs(x) < 65520)) return no('there is no place to pack');
  const f = { v: VERSION, name: c.name, job: c.job, space: c.space, words: c.words ?? [], opens: c.opens ?? [], place: hex(c.place) }, bad = wrong(f); if (bad) return no(bad);
  if (/^(?:[08]000)+$/u.test(f.place)) return no('the place is the empty one: it would do nothing');
  return { ok: true, file: { ...f, check: check(f) } };
}
export function read(input) {
  let f = input;
  if (typeof f === 'string') { try { f = JSON.parse(f); } catch { return no('this is not a cartridge'); } }
  if (!obj(f) || f.v !== VERSION) return no('this is not a cartridge');
  const bad = wrong(f); if (bad) return no(bad);
  if (f.check !== check(f)) return no('the cartridge is damaged: its checksum does not match');
  const place = Float32Array.from(f.place.match(/.{4}/gu), (h) => whole(parseInt(h, 16)));
  return place.every((x) => Math.abs(x) < 65536) ? { ok: true, name: f.name, job: f.job, space: f.space, words: f.words, opens: f.opens, place } : no('the cartridge holds a number that cannot be used');
}
const whole6 = (f) => JSON.stringify([f.v, f.name, f.job, f.space, f.words, f.opens, f.place]);
export function same(a, b) { return read(a).ok && read(b).ok && whole6(typeof a === 'string' ? JSON.parse(a) : a) === whole6(typeof b === 'string' ? JSON.parse(b) : b); }
export function dock(head, bytes) {
  if (!obj(head) || head.v !== DOCK || !label(head.ai) || !label(head.space)) return no('this is not a dock');
  const { K, d, layers, at, size, step } = head;
  if (!count(K, MOST) || !count(d, 8192) || !count(layers, 512)) return no('the dock does not say how large it is');
  if (!Array.isArray(at) || !at.length || at.length > 8 || new Set(at).size !== at.length || !at.every((l) => Number.isInteger(l) && l >= 0 && l < layers)) return no('the dock does not say which layers it reaches');
  if (!Array.isArray(size) || size.length !== at.length || !size.every((x) => real(x) && x > 0)) return no('the dock does not say how large this AI’s own state is');
  if (!Array.isArray(step) || step.length !== K * at.length || !step.every((x) => real(x) && x >= 0)) return no('the dock’s scales do not read');
  const table = bytes instanceof Int8Array ? bytes : bytes instanceof Uint8Array ? new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length) : null;
  return table && table.length === K * at.length * d ? { ok: true, ai: head.ai, space: head.space, K, d, layers, at, size, step, table } : no('the dock’s table is missing or the wrong size');
}
export function press(c, D, strength = 1) {
  if (!obj(c) || c.ok !== true || !(c.place instanceof Float32Array)) return no('that is not a cartridge');
  if (!obj(D) || D.ok !== true || !(D.table instanceof Int8Array)) return no('that is not a dock');
  if (c.space !== D.space) return no(`${c.name} belongs to another skill space, and this dock cannot read it`);
  if (c.place.length !== D.K) return no(`${c.name} is not the size this dock takes`);
  if (!real(strength) || strength < 0 || strength > 2) return no('the strength must be from 0 to 2');
  const n = D.at.length, carts = D.at.map((layer, p) => {
    const v = new Float64Array(D.d);
    c.place.forEach((z, k) => { const by = z * D.step[k * n + p] * D.size[p] * strength, from = (k * n + p) * D.d; if (by) D.table.subarray(from, from + D.d).forEach((t, i) => { v[i] += by * t; }); });
    return { name: c.name, layer, rule: 'push', vector: v, strength: 1 };
  }).filter((x) => x.vector.some((y) => y !== 0));
  return { ok: true, carts };
}
export default { VERSION, DOCK, MOST, check, pack, read, same, dock, press };
