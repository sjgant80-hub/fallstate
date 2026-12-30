// skill.test.mjs: a skill survives the trip into a file and back, and a bad file is refused with its reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, THIRD, SECOND, FIRST, half, whole, check, pack, unpack, stack } from '../src/skill.mjs';

const skill = (over = {}) => ({ name: 'Spanish', model: 'tiny', layer: 3, rule: 'hold', vector: [0.5, -1.25, 0, 2], ...over });
const file = (over = {}) => pack(skill(over)).file;
const signed = (f) => ({ ...f, check: check(f) });
const why = (r) => { assert.equal(r.ok, false); assert.equal(typeof r.why, 'string'); return r.why; };

test('half: the known patterns, both signs, rounding to even, and the ends of the range', () => {
  const known = [[0, 0], [1, 0x3c00], [-2, 0xc000], [0.5, 0x3800], [65504, 0x7bff], [65519, 0x7bff], [65520, 0x7c00], [-70000, 0xfc00], [2 ** -14, 0x0400], [2 ** -24, 1], [2 ** -25, 0], [3 * 2 ** -25, 2], [1 + 1 / 1024, 0x3c01], [1 + 1 / 2048, 0x3c00], [1 + 3 / 2048, 0x3c02], [1 + 1.2 / 2048, 0x3c01], [2047.9 / 1024, 0x4000], [1023.9 * 2 ** -24, 0x0400]];
  for (const [x, h] of known) assert.equal(half(x), h, String(x));
});
test('whole undoes half for every finite 16-bit pattern', () => {
  for (let h = 0; h < 0x7c00; h++) { assert.equal(half(whole(h)), h); if (h) assert.equal(half(whole(h | 0x8000)), h | 0x8000); }
  assert.equal(whole(0x3c00), 1); assert.equal(whole(0xc500), -5); assert.equal(whole(1), 2 ** -24); assert.equal(whole(0x0400), 2 ** -14);
});
test('a skill goes into a file and comes back, at every length', () => {
  for (let n = 1; n < 9; n++) {
    const vector = Array.from({ length: n }, (_, i) => (i + 1) * (i % 2 ? -0.375 : 1.5));
    const p = pack(skill({ vector })); assert.equal(p.ok, true);
    assert.equal(p.file.d, n); assert.equal(p.file.v, VERSION);
    const u = unpack(p.file); assert.deepEqual([u.ok, u.name, u.model, u.layer, u.rule, [...u.vector]], [true, 'Spanish', 'tiny', 3, 'hold', vector]);
    assert.deepEqual([...unpack(JSON.stringify(p.file)).vector], vector);
    assert.equal(p.file.data, Buffer.from(Uint16Array.from(vector.map(half)).buffer).toString('base64'));
  }
  assert.equal(pack(skill({ vector: new Float32Array([1, 2]) })).ok, true); assert.equal(pack(skill({ vector: new Float64Array([1, 2]) })).ok, true);
  assert.ok(JSON.stringify(pack(skill({ vector: new Float32Array(1536).fill(0.123) })).file).length < 10240, 'the larger model still fits in 10 KB');
});
test('pack refuses what cannot be a skill', () => {
  for (const x of [null, undefined, 7, 'x']) assert.match(why(pack(x)), /no skill/);
  for (const o of [{ name: '' }, { name: '  ' }, { name: 7 }, { name: 'x'.repeat(81) }, { model: '' }, { model: null }]) assert.match(why(pack(skill(o))), /name and the model/);
  assert.equal(pack(skill({ name: 'x'.repeat(80) })).ok, true);
  for (const layer of [-1, 1.5, '3', 512, NaN, undefined]) assert.match(why(pack(skill({ layer }))), /layer/);
  assert.equal(pack(skill({ layer: 0 })).ok, true); assert.equal(pack(skill({ layer: 511 })).ok, true);
  for (const rule of [undefined, 'pull', '', 1]) assert.match(why(pack(skill({ rule }))), /push or hold/);
  assert.equal(unpack(pack(skill({ rule: 'push' })).file).rule, 'push');
  for (const vector of [null, [], 'abc', {}, new Float32Array(8193).fill(1)]) assert.match(why(pack(skill({ vector }))), /missing, empty or too long/);
  assert.equal(pack(skill({ vector: new Float32Array(8192).fill(1) })).ok, true);
  for (const vector of [[1, NaN], [Infinity], [65520], [-65520], ['1'], [null]]) assert.match(why(pack(skill({ vector }))), /not a number/);
  assert.equal(pack(skill({ vector: [65519] })).ok, true);
  for (const vector of [[0, 0], [-0], [1e-9]]) assert.match(why(pack(skill({ vector }))), /all zeros/);
  assert.equal(pack(skill({ vector: [0, 2 ** -24] })).ok, true); assert.equal(pack(skill({ vector: [0, -1] })).ok, true);
});
test('unpack refuses a file that is not one, or has been damaged', () => {
  for (const x of [null, undefined, 7, '', '{', 'null', '[]', {}, { v: 'other' }]) assert.match(why(unpack(x)), /not a skill file/);
  for (const o of [{ name: '' }, { model: 7 }, { layer: -1 }]) assert.match(why(unpack(signed({ ...file(), ...o }))), /no name, model or layer/);
  for (const o of [{ d: 0 }, { d: 1.5 }, { d: 8193 }, { data: 7 }, { data: 'a b' }, { data: 'AAA===' }, { data: '=AAA' }]) assert.match(why(unpack(signed({ ...file(), ...o }))), /no vector/);
  for (const [k, val] of [['name', 'French'], ['model', 'other'], ['layer', 4], ['d', 5], ['rule', 'push'], ['data', file().data.replace(/^./, 'B')], ['check', '00000000'], ['check', undefined]]) assert.match(why(unpack({ ...file(), [k]: val })), /checksum/, k);
  for (const rule of [undefined, 'pull']) assert.match(why(unpack(signed({ ...file(), rule }))), /how it works/);
  assert.match(why(unpack(signed({ ...file(), d: 5 }))), /wrong length/);
  assert.match(why(unpack(signed({ ...file(), data: Buffer.from([0, 0x7c, 0, 0, 0, 0, 0, 0]).toString('base64') }))), /cannot carry/);
  assert.equal(unpack(signed({ ...file({ vector: new Float32Array(8192).fill(1) }) })).ok, true);
  assert.equal(unpack(file({ vector: [1] })).ok, true);
});
test('a file from the first version still opens, as a push', () => {
  const { rule, ...rest } = file(), old = signed({ ...rest, v: FIRST });
  assert.equal(rule, 'hold'); assert.deepEqual([unpack(old).ok, unpack(old).rule, [...unpack(old).vector]], [true, 'push', [0.5, -1.25, 0, 2]]);
  assert.equal(unpack({ ...old, rule: 'hold' }).rule, 'push'); assert.equal(FIRST, 'fallstate-skill/1'); assert.notEqual(VERSION, FIRST);
});
test('the checksum is eight hex letters and moves with every field', () => {
  const f = file(), all = [f, { ...f, v: 'x' }, { ...f, name: 'x' }, { ...f, model: 'x' }, { ...f, layer: 9 }, { ...f, d: 9 }, { ...f, data: 'x' }, { ...f, rule: 'push' }].map(check);
  assert.equal(new Set(all).size, 8); assert.ok(all.every((c) => /^[0-9a-f]{8}$/.test(c)));
  assert.equal(check({ v: FIRST, name: 'b', model: 'c', layer: 1, d: 2, data: 'd' }), 'bd0fefd5', 'worked out separately, in Python');
});
const near = (got, want) => { assert.equal(got.length, want.length); want.forEach((x, i) => assert.ok(Math.abs(got[i] - x) < 1e-6, `${i}: ${got[i]} is not ${x}`)); };
test('stack gives each skill its own slot: a direction, how far, and which rule', () => {
  const a = { name: 'a', layer: 1, rule: 'push', vector: [3, 4] }, b = { name: 'b', layer: 1, rule: 'hold', vector: [0, -20] }, c = { name: 'c', layer: 2, rule: 'push', vector: [5, 0], strength: 0.5 };
  const s = stack([a, b, c], 2, 3); assert.equal(s.slots, 3);
  near(s.steer, [0, 0, 0, 0, 0, 0, 0.6, 0.8, 0, -1, 0, 0, 0, 0, 0, 0, 1, 0]); near(s.level, [0, 0, 0, 5, 20, 0, 0, 0, 2.5]); near(s.hold, [0, 0, 0, 0, 1, 0, 0, 0, 0]);
  const none = stack([], 2, 2); assert.deepEqual([none.ok, none.slots, [...none.steer], [...none.level], [...none.hold]], [true, 1, [0, 0, 0, 0], [0, 0], [0, 0]]);
  near(stack([{ ...a, strength: 0 }], 2, 2).level, [0, 0]);
  for (const strength of [NaN, '2', null, Infinity, -1, undefined]) near(stack([{ ...a, strength }], 2, 2).level, [0, 5]);
  assert.equal(stack([{ ...a, vector: new Float32Array([1, 2]) }], 2, 2).ok, true);
});
test('stack refuses the wrong model, and garbage', () => {
  const a = { name: 'a', layer: 1, rule: 'push', vector: [1, 2] };
  assert.match(why(stack([a], 3, 3)), /^a was made for a different model/); assert.match(why(stack([a], 2, 1)), /different model/);
  assert.match(why(stack([{ ...a, name: '' }], 3, 3)), /^this skill was/);
  for (const vector of [[0, 0], [NaN, 1], [Infinity, 1]]) { assert.match(why(stack([{ ...a, vector }], 2, 2)), /^a has no direction/); assert.match(why(stack([{ ...a, name: '', vector }], 2, 2)), /^this skill has/); }
  for (const s of [null, 7, {}, { ...a, vector: 'ab' }, { ...a, layer: -1 }, { ...a, rule: 'pull' }]) assert.match(why(stack([s], 2, 2)), /not a skill/);
  for (const [s, d, l] of [[null, 2, 2], ['x', 2, 2], [[], 1.5, 2], [[], 2, 1.5], [[], 0, 2], [[], 2, 0], [[], 8193, 2], [[], 2, 513]]) assert.match(why(stack(s, d, l)), /no model/);
  assert.equal(stack([], 1, 1).ok, true); assert.equal(stack([], 8192, 1).ok, true); assert.equal(stack([], 1, 512).ok, true);
});
test('a file says whether it speaks from a thought, and an old one speaks at once', () => {
  assert.equal(unpack(file({ thinks: true })).thinks, true); assert.equal(unpack(file({ thinks: false })).thinks, false); assert.equal(unpack(file({ thinks: 'yes' })).thinks, false); assert.equal(file({ thinks: true }).thinks, true);
  assert.match(why(unpack({ ...file({ thinks: true }), thinks: false })), /checksum/); for (const thinks of [undefined, 'yes', 1]) assert.match(why(unpack(signed({ ...file(), thinks }))), /when it speaks/);
  const { thinks, ...rest } = file({ thinks: true }); assert.equal(thinks, true);
  const two = signed({ ...rest, v: SECOND }); assert.deepEqual([unpack(two).ok, unpack(two).rule, unpack(two).thinks], [true, 'hold', false]); assert.equal(unpack({ ...two, thinks: true }).thinks, false);
  assert.deepEqual([SECOND, THIRD, VERSION], ['fallstate-skill/2', 'fallstate-skill/3', 'fallstate-skill/4']);
});
test('a skill brings its words, in the same file', () => {
  const f = file({ words: { ducks: 'patos', buns: 'bollos' } }), u = unpack(f);
  assert.equal(f.words, 'ducks=patos\nbuns=bollos'); assert.deepEqual({ ...u.words }, { ducks: 'patos', buns: 'bollos' }); assert.equal(file().words, ''); assert.deepEqual({ ...unpack(file()).words }, {});
  assert.match(why(unpack({ ...f, words: 'ducks=gatos' })), /checksum/); for (const words of [undefined, 7, null]) assert.match(why(unpack(signed({ ...f, words }))), /which words it brings/);
  assert.match(why(unpack(signed({ ...f, words: 'ducks' }))), /^the skill file's word list does not read: "ducks" is not a pair/);
  assert.match(why(pack(skill({ words: { 'hot dogs': 'x' } }))), /one plain English word/);
});
test('a file from version 3 still opens: it knows when it speaks and brings no words', () => {
  const { words, ...rest } = file({ thinks: true, words: { ducks: 'patos' } }); assert.equal(words, 'ducks=patos');
  const three = signed({ ...rest, v: THIRD }), u = unpack(three); assert.deepEqual([u.ok, u.thinks, { ...u.words }], [true, true, {}]); assert.match(why(unpack({ ...three, thinks: false })), /checksum/); assert.match(why(unpack(signed({ ...three, thinks: 1 }))), /when it speaks/);
  assert.deepEqual({ ...unpack({ ...three, words: 'a=b' }).words }, {}); assert.equal(unpack({ ...three, words: 'junk' }).ok, true);
});
