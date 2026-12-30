// skill.mjs: a skill as a file. One vector, the layer it goes in at, the model it was made from, and a checksum, in
// a few kilobytes of JSON. A file that does not check out is refused with the reason, never half loaded.
//   pack({ name, model, layer, vector, rule, thinks, words })  → { ok, file } | { ok: false, why }      numbers kept to 16 bits
//   unpack(file)                          → { ok, name, model, layer, rule, thinks, words, vector } | { ok: false, why }
//       rule 'push'   the vector is added at every word the model writes
//       rule 'hold'   the vector is a balance point: its direction, and how far along it to be. Only what is missing is added
//       thinks        true when the file practised speaking from a finished thought (src/think.mjs), false when it speaks at once
//       words         the list the skill brings, { ducks: 'patos' } (src/words.mjs), empty when it brings none
//       files from versions 1 to 3 still open: they bring no words, 1 and 2 speak at once, and those from version 1 are all pushes
//   stack(skills, d, layers)              → { ok, slots, steer, level, hold } what the model is given, one slot for each skill:
//       steer [layers × slots × d] the direction, level [layers × slots] how far, hold [layers × slots] 1 for a balance point
//   half(x) / whole(h)                    a number to 16 bits and back (IEEE 754 half precision)
// Pure and total: garbage in gives { ok: false, why }, never a throw.
import { read, write } from './words.mjs';
export const VERSION = 'fallstate-skill/4', THIRD = 'fallstate-skill/3', SECOND = 'fallstate-skill/2', FIRST = 'fallstate-skill/1';
const RULES = ['push', 'hold'];
const MAX_D = 8192, MAX_LAYER = 512;
const no = (why) => ({ ok: false, why });
const obj = (x) => x !== null && typeof x === 'object';
const name = (x) => typeof x === 'string' && /\S/.test(x) && x.length <= 80;

const F = new Float32Array(1), I = new Uint32Array(F.buffer);
export function half(x) {
  F[0] = x;
  const sign = (I[0] >>> 16) & 0x8000, a = Math.min(Math.abs(F[0]), 65536);   // anything past the range lands on infinity
  const e = Math.max(-14, Math.floor(Math.log2(a)));                          // below 2^-14 the steps stop shrinking
  return sign | (((e + 14) << 10) + even((a / 2 ** e) * 1024));               // rounding up carries into the exponent, as it should
}
const even = (x) => { const f = Math.floor(x), r = x - f; return r > 0.5 || (r === 0.5 && f % 2 === 1) ? f + 1 : f; };
export function whole(h) {
  const sign = h & 0x8000 ? -1 : 1, e = (h >>> 10) & 31, m = h & 1023;
  return sign * (e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15));
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0), left = bytes.length - i;
    s += ABC[n >> 18] + ABC[(n >> 12) & 63] + (left > 1 ? ABC[(n >> 6) & 63] : '=') + (left > 2 ? ABC[n & 63] : '=');
  }
  return s;
}
function unb64(s) {
  const t = s.replace(/=+$/, ''), out = new Uint8Array(Math.floor(t.length * 3 / 4));
  let n = 0, bits = 0, k = 0;
  for (const c of t) { n = ((n << 6) | ABC.indexOf(c)) & 0xffffff; bits += 6; if (bits >= 8) { bits -= 8; out[k++] = (n >> bits) & 255; } }
  return out;
}
// FNV-1a over everything that changes what the skill does: it catches damage, it is not a signature
export function check(file) {
  let h = 0x811c9dc5;
  const parts = [file.v, file.name, file.model, file.layer, file.d, file.data];
  if (file.v !== FIRST) parts.push(file.rule);
  if (file.v === VERSION || file.v === THIRD) parts.push(file.thinks);
  if (file.v === VERSION) parts.push(file.words);
  for (const c of parts.join('\n')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

const list = (x) => Array.isArray(x) || x instanceof Float32Array || x instanceof Float64Array;
const layerOk = (x) => Number.isInteger(x) && x >= 0 && x < MAX_LAYER;
export function pack(skill) {
  if (!obj(skill)) return no('there is no skill to pack');
  if (!name(skill.name) || !name(skill.model)) return no('a skill needs a name and the model it was made from, 80 letters at most');
  if (!layerOk(skill.layer)) return no('the layer must be a whole number from 0');
  if (!RULES.includes(skill.rule)) return no('the rule must be push or hold');
  if (!list(skill.vector) || skill.vector.length === 0 || skill.vector.length > MAX_D) return no('the vector is missing, empty or too long');
  const v = Array.from(skill.vector);
  if (!v.every((x) => typeof x === 'number' && Math.abs(x) < 65520)) return no('the vector holds something that is not a number a skill can carry');
  if (v.every((x) => half(x) << 17 === 0)) return no('the vector is all zeros: it would do nothing');
  const bytes = new Uint8Array(v.length * 2);
  v.forEach((x, i) => { const h = half(x); bytes[2 * i] = h & 255; bytes[2 * i + 1] = h >> 8; });
  const words = write(skill.words), bring = read(words);
  if (!bring.ok) return no(bring.why);
  const file = { v: VERSION, name: skill.name, model: skill.model, layer: skill.layer, rule: skill.rule, thinks: skill.thinks === true, words, d: v.length, data: b64(bytes) };
  return { ok: true, file: { ...file, check: check(file) } };
}

export function unpack(input) {
  let f = input;
  if (typeof f === 'string') { try { f = JSON.parse(f); } catch { return no('this is not a skill file'); } }
  if (!obj(f) || ![VERSION, THIRD, SECOND, FIRST].includes(f.v)) return no('this is not a skill file');
  const rule = f.v === FIRST ? 'push' : f.rule;
  if (!RULES.includes(rule)) return no('the skill file does not say how it works');
  const latest = f.v === VERSION, late = latest || f.v === THIRD;
  if (late && typeof f.thinks !== 'boolean') return no('the skill file does not say when it speaks');
  const words = read(latest ? f.words : '');
  if (latest && typeof f.words !== 'string') return no('the skill file does not say which words it brings');
  if (!words.ok) return no(`the skill file's word list does not read: ${words.why}`);
  if (!name(f.name) || !name(f.model) || !layerOk(f.layer)) return no('the skill file has no name, model or layer');
  if (!Number.isInteger(f.d) || f.d < 1 || f.d > MAX_D || typeof f.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(f.data)) return no('the skill file has no vector in it');
  if (f.check !== check(f)) return no('the skill file is damaged: its checksum does not match');
  const bytes = unb64(f.data);
  if (bytes.length !== f.d * 2) return no('the skill file is damaged: its vector is the wrong length');
  const vector = Float32Array.from({ length: f.d }, (_, i) => whole(bytes[2 * i] | (bytes[2 * i + 1] << 8)));
  if (!vector.every((x) => Math.abs(x) < 65536)) return no('the skill file holds a number a skill cannot carry');
  return { ok: true, name: f.name, model: f.model, layer: f.layer, rule, thinks: late && f.thinks, words: words.book, vector };
}

export function stack(skills, d, layers) {
  if (!Array.isArray(skills) || !Number.isInteger(d) || !Number.isInteger(layers) || d < 1 || layers < 1 || d > MAX_D || layers > MAX_LAYER) return no('there is no model to load a skill into');
  const slots = Math.max(1, skills.length), steer = new Float32Array(layers * slots * d), level = new Float32Array(layers * slots), hold = new Float32Array(layers * slots);
  for (const [k, s] of skills.entries()) {
    if (!obj(s) || !list(s.vector) || !layerOk(s.layer) || !RULES.includes(s.rule)) return no('that is not a skill');
    if (s.vector.length !== d || s.layer >= layers) return no(`${s.name || 'this skill'} was made for a different model`);
    const size = Math.sqrt(s.vector.reduce((a, x) => a + x * x, 0)), at = s.layer * slots + k;
    if (!(size > 0 && size < Infinity)) return no(`${s.name || 'this skill'} has no direction in it`);
    for (let i = 0; i < d; i++) steer[at * d + i] = s.vector[i] / size;
    level[at] = size * (typeof s.strength === 'number' && s.strength >= 0 && s.strength < Infinity ? s.strength : 1);
    hold[at] = s.rule === 'hold' ? 1 : 0;
  }
  return { ok: true, slots, steer, level, hold };
}

export default { VERSION, THIRD, SECOND, FIRST, half, whole, check, pack, unpack, stack };
