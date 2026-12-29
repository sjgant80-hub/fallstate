// skill.test.mjs: a skill survives the trip into a file and back, and a bad file is refused with its reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, half, whole, check, pack, unpack, stack } from '../src/skill.mjs';

const skill = (over = {}) => ({ name: 'Spanish', model: 'tiny', layer: 3, vector: [0.5, -1.25, 0, 2], ...over });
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
    const u = unpack(p.file); assert.deepEqual([u.ok, u.name, u.model, u.layer, [...u.vector]], [true, 'Spanish', 'tiny', 3, vector]);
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
  for (const [k, val] of [['name', 'French'], ['model', 'other'], ['layer', 4], ['d', 5], ['data', file().data.replace(/^./, 'B')], ['check', '00000000'], ['check', undefined]]) assert.match(why(unpack({ ...file(), [k]: val })), /checksum/, k);
  assert.match(why(unpack(signed({ ...file(), d: 5 }))), /wrong length/);
  assert.match(why(unpack(signed({ ...file(), data: Buffer.from([0, 0x7c, 0, 0, 0, 0, 0, 0]).toString('base64') }))), /cannot carry/);
  assert.equal(unpack(signed({ ...file({ vector: new Float32Array(8192).fill(1) }) })).ok, true);
  assert.equal(unpack(file({ vector: [1] })).ok, true);
});
test('the checksum is eight hex letters and moves with every field', () => {
  const f = file(), all = [f, { ...f, v: 'x' }, { ...f, name: 'x' }, { ...f, model: 'x' }, { ...f, layer: 9 }, { ...f, d: 9 }, { ...f, data: 'x' }].map(check);
  assert.equal(new Set(all).size, 7); assert.ok(all.every((c) => /^[0-9a-f]{8}$/.test(c)));
  assert.equal(check({ v: 'a', name: 'b', model: 'c', layer: 1, d: 2, data: 'd' }), '09c58b88', 'worked out separately, in Python');
});
test('stack puts each skill in its own layer, adds two in the same one, and minds the strength', () => {
  const a = { name: 'a', layer: 1, vector: [1, 2] }, b = { name: 'b', layer: 1, vector: [10, 20] }, c = { name: 'c', layer: 2, vector: [5, 5], strength: 0.5 };
  assert.deepEqual([...stack([a, b, c], 2, 3).steer], [0, 0, 11, 22, 2.5, 2.5]);
  assert.deepEqual([...stack([], 2, 2).steer], [0, 0, 0, 0]);
  assert.deepEqual([...stack([{ ...a, strength: 0 }], 2, 2).steer], [0, 0, 0, 0]);
  for (const strength of [NaN, '2', null, Infinity]) assert.deepEqual([...stack([{ ...a, strength }], 2, 2).steer], [0, 0, 1, 2]);
  assert.equal(stack([{ ...a, vector: new Float32Array([1, 2]) }], 2, 2).ok, true);
});
test('stack refuses the wrong model, and garbage', () => {
  const a = { name: 'a', layer: 1, vector: [1, 2] };
  assert.match(why(stack([a], 3, 3)), /^a was made for a different model/); assert.match(why(stack([a], 2, 1)), /different model/);
  assert.match(why(stack([{ ...a, name: '' }], 3, 3)), /^this skill was/);
  for (const s of [null, 7, {}, { ...a, vector: 'ab' }, { ...a, layer: -1 }]) assert.match(why(stack([s], 2, 2)), /not a skill/);
  for (const [s, d, l] of [[null, 2, 2], ['x', 2, 2], [[], 1.5, 2], [[], 2, 1.5], [[], 0, 2], [[], 2, 0], [[], 8193, 2], [[], 2, 513]]) assert.match(why(stack(s, d, l)), /no model/);
  assert.equal(stack([], 1, 1).ok, true); assert.equal(stack([], 8192, 1).ok, true); assert.equal(stack([], 1, 512).ok, true);
});
