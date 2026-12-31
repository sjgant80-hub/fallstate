import { test } from 'node:test'; import * as D10 from '../src/dock.mjs'; import assert from 'node:assert/strict';
import { VERSION, DOCK, MOST, check, pack, read, dock, press } from '../src/dock.mjs'; import { rack, add } from '../src/rack.mjs';
const cart = (over = {}) => ({ name: 'Board summary', job: 'board', space: 'one', place: [1, -2, 0.5], words: ['money'], opens: ['Money:'], ...over });
const head = (over = {}) => ({ v: DOCK, ai: 'An AI', space: 'one', K: 3, d: 2, layers: 5, at: [1, 3], size: [10, 20], step: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], ...over });
const table = Int8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
test('a cartridge goes out and comes back the same, as a file and as text', () => {
  const p = pack(cart()); assert.equal(p.ok, true); assert.equal(p.file.v, VERSION); assert.equal(p.file.place, '3c00c0003800');
  for (const x of [p.file, JSON.stringify(p.file)]) assert.deepEqual(read(x), { ok: true, name: 'Board summary', job: 'board', space: 'one', words: ['money'], opens: ['Money:'], place: Float32Array.from([1, -2, 0.5]) });
  assert.deepEqual(read(pack(cart({ words: undefined })).file).words, []); assert.deepEqual(read(pack(cart({ opens: undefined })).file).opens, []); assert.equal(pack(cart({ place: Float32Array.from([1]) })).ok, true); assert.equal(pack(cart({ place: Float64Array.from([1]) })).ok, true);
});
test('it names no AI: nothing in the file says which one made it', () => assert.deepEqual(Object.keys(pack(cart()).file), ['v', 'name', 'job', 'space', 'words', 'opens', 'place', 'check']));
test('what cannot be packed is refused with the reason', () => {
  for (const p of [undefined, null, [], [NaN], ['1'], [Infinity], [65520], [-65520], new Array(MOST + 1).fill(1), 'abc']) assert.equal(pack(cart({ place: p })).why, 'there is no place to pack', String(p).slice(0, 20));
  assert.equal(pack(cart({ place: new Array(MOST).fill(1) })).ok, true); assert.equal(pack(cart({ place: [65519] })).ok, true); assert.equal(pack(null).ok, false); assert.equal(pack([1]).ok, false);
  assert.match(pack(cart({ place: [0, -0, 1e-9] })).why, /empty one/); assert.equal(pack(cart({ place: [0, 1] })).ok, true);
  for (const o of [{ name: '' }, { name: ' ' }, { name: 7 }, { name: 'x'.repeat(81) }, { job: '' }]) assert.match(pack(cart(o)).why, /which job/); assert.equal(pack(cart({ name: 'x'.repeat(80) })).ok, true);
  assert.match(pack(cart({ space: '' })).why, /which skill space/);
  for (const words of ['money', ['1'], [''], ['a b'], [3], ['x'.repeat(32)], new Array(401).fill('a')]) assert.match(pack(cart({ words })).why, /word list/); assert.equal(pack(cart({ words: new Array(400).fill('a') })).ok, true); assert.equal(pack(cart({ words: ["o'clock", 'x'.repeat(31)] })).ok, true);
});
test('openings that do not read are refused', () => {
  for (const opens of ['Hi', [''], [' Hi'], ['Hi '], ['a\nb'], [3], ['x'.repeat(41)], new Array(7).fill('a'), {}]) assert.match(pack(cart({ opens })).why, /openings do not read/, String(opens));
  for (const opens of [[], ['-'], ['We are sorry that'], ['x'.repeat(40)], new Array(6).fill('a')]) assert.deepEqual(read(pack(cart({ opens })).file).opens, opens);
});
test('a damaged or foreign file is refused', () => {
  const f = pack(cart()).file;
  for (const x of [null, undefined, 3, [], '{', 'null', '[]', {}, { ...f, v: 'fallstate-place/2' }]) assert.equal(read(x).why, 'this is not a cartridge');
  for (const [k, v] of [['name', 'Other'], ['job', 'todo'], ['space', 'two'], ['words', ['due']], ['opens', ['Cash:']], ['opens', []], ['place', '3c00c0003801'], ['check', '00000000']]) assert.match(read({ ...f, [k]: v }).why, /damaged/, k);
  for (const place of ['', '3c0', '3C00', 'zzzz', 5, '3c00'.repeat(MOST + 1)]) assert.equal(read({ ...f, place }).why, 'there is no place in it');
  assert.equal(read({ ...f, words: 'x' }).ok, false); assert.equal(read({ ...f, name: '' }).ok, false);
  const inf = { ...f, place: '7c00' }; assert.match(read({ ...inf, check: check(inf) }).why, /cannot be used/); const big = { ...f, place: 'fbff'.repeat(MOST) }; assert.equal(read({ ...big, check: check(big) }).ok, true);
  assert.equal(check(f).length, 8); assert.equal(check(f), '217da24b');
});
test('a dock opens only when all of it is there', () => {
  const D = dock(head(), table); assert.equal(D.ok, true); assert.deepEqual([D.ai, D.space, D.K, D.d, D.layers, D.at, D.size, D.step], ['An AI', 'one', 3, 2, 5, [1, 3], [10, 20], head().step]); assert.deepEqual(D.table, table);
  const wide = new Uint8Array(14); wide.set([255], 1); assert.deepEqual(dock(head(), wide.subarray(1, 13)).table[0], -1);
  for (const h of [null, [], 'x', head({ v: 'x' }), head({ ai: '' }), head({ space: '' })]) assert.equal(dock(h, table).why, 'this is not a dock');
  for (const o of [{ K: 0 }, { K: 1.5 }, { K: MOST + 1 }, { d: 0 }, { d: 8193 }, { layers: 0 }, { layers: 513 }]) assert.match(dock(head(o), table).why, /how large it is/);
  for (const at of [undefined, 'ab', [], [1, 1], [1, 5], [-1, 2], [0.5, 1], [0, 1, 2, 3, 4, 5, 6, 7, 8]]) assert.match(dock(head({ at, layers: at?.length === 9 ? 20 : 5 }), table).why, /which layers/); assert.equal(dock(head({ at: [0, 4] }), table).ok, true);
  for (const size of [undefined, 'ab', [1], [1, 0], [1, -1], [1, NaN]]) assert.match(dock(head({ size }), table).why, /own state/);
  for (const step of [undefined, [1], [1, 1, 1, 1, 1, -1], [1, 1, 1, 1, 1, 'x']]) assert.match(dock(head({ step }), table).why, /scales/); assert.equal(dock(head({ step: [0, 0, 0, 0, 0, 0] }), table).ok, true);
  for (const t of [undefined, null, [...table], table.subarray(1), new Float32Array(12)]) assert.match(dock(head(), t).why, /table/);
  const one = (o, t) => dock(head(o), t).ok; assert.equal(one({ K: MOST, step: new Array(MOST * 2).fill(1) }, new Int8Array(MOST * 4)), true); assert.equal(one({ d: 8192 }, new Int8Array(6 * 8192)), true); assert.equal(one({ layers: 512 }, table), true); assert.equal(one({ K: 1, at: [0, 1, 2, 3, 4, 5, 6, 7], layers: 8, size: new Array(8).fill(1), step: new Array(8).fill(1) }, new Int8Array(16)), true);
});
test('pressed into a dock, a place becomes one push at each layer, in that AI’s own size', () => {
  const c = read(pack(cart()).file), D = dock(head(), table), p = press(c, D); assert.equal(p.ok, true); assert.deepEqual(p.carts.map((x) => [x.name, x.layer, x.rule, x.strength]), [['Board summary', 1, 'push', 1], ['Board summary', 3, 'push', 1]]);
  const want = [[0, 1], [2, 3]].map(([lo, hi], q) => [lo, hi].map((_, i) => [1, -2, 0.5].reduce((t, z, k) => t + z * head().step[k * 2 + q] * head().size[q] * table[(k * 2 + q) * 2 + i], 0)));
  p.carts.forEach((x, q) => x.vector.forEach((y, i) => assert.ok(Math.abs(y - want[q][i]) < 1e-9))); assert.ok(want.flat().every((x) => Math.abs(x) > 1));
  press(c, D, 0.5).carts.forEach((x, q) => x.vector.forEach((y, i) => assert.ok(Math.abs(y - want[q][i] / 2) < 1e-9))); assert.deepEqual(press(c, D, 0), { ok: true, carts: [] }); assert.equal(press(c, D, 2).ok, true);
  const r = rack({ carts: p.carts }, 2, 5); assert.equal(r.ok, true); add([1, 1], r, 3, 2).forEach((y, i) => assert.ok(Math.abs(y - 1 - want[1][i]) < 1e-4)); assert.deepEqual([...add([1, 1], r, 2, 2)], [1, 1]);
});
test('a push that is nothing at one layer is left out, and the others stay', () => { const t = Int8Array.from(table); [0, 1, 4, 5, 8, 9].forEach((i) => { t[i] = 0; }); assert.deepEqual(press(read(pack(cart()).file), dock(head(), t)).carts.map((x) => x.layer), [3]); const u = new Int8Array(12); u[3] = 1; assert.deepEqual(press(read(pack(cart()).file), dock(head(), u)).carts.length, 1); });
test('the wrong space, the wrong size and garbage are refused, never half loaded', () => {
  const c = read(pack(cart()).file), D = dock(head(), table);
  assert.match(press(c, { ...D, space: 'two' }).why, /another skill space/); assert.match(press(read(pack(cart({ place: [1, 2] })).file), D).why, /not the size/);
  for (const x of [null, undefined, {}, [], { ok: true }, { ...c, ok: false }, { ...c, place: [1, 2, 3] }]) assert.equal(press(x, D).why, 'that is not a cartridge'); for (const x of [null, undefined, {}, [], { ok: true }, { ...D, ok: false }]) assert.equal(press(c, x).why, 'that is not a dock');
  for (const s of [-0.1, 2.1, NaN, '1', null]) assert.match(press(c, D, s).why, /strength/);
});

test('a forged checksum does not make a stranger’s file one of ours', () => {
  const F = (x) => D10.pack({ name: 'Customer reply', job: 'reply', space: 's/1', words: ['kindly'], place: [1, 0.5, -2], ...x }).file, ours = F({}), seen = new Map(), letters = 'abcdefghijklmnopqrstuvwxyz'; let pair = null;
  for (let i = 0; i < 400000 && !pair; i += 1) { let w = '', k = i + 1; for (let j = 0; j < 9; j += 1) { k = (k * 48271) % 2147483647; w += letters[k % 26]; } const f = { ...ours, words: [w] }, c = D10.check(f); if (seen.has(c)) pair = [{ ...ours, words: [seen.get(c)], check: c }, { ...f, check: c }]; seen.set(c, w); }
  assert.ok(pair, 'two files with one checksum'); assert.equal(pair[0].check, pair[1].check); assert.equal(D10.read(pair[0]).ok && D10.read(pair[1]).ok, true); assert.equal(D10.same(...pair), false);
  assert.equal(D10.same(ours, JSON.stringify({ ...ours, signed: { by: 'A' } })), true); assert.equal(D10.same(JSON.stringify(ours), ours), true);
  for (const x of [{ name: 'Other' }, { job: 'text' }, { space: 's/2' }, { words: ['kindly', 'ask'] }, { words: [] }, { opens: ['Hi'] }, { place: [1, 0.5, -1] }]) assert.equal(D10.same(ours, F(x)), false); for (const x of [null, 3, 'x', { ...ours, check: 'no' }]) { assert.equal(D10.same(x, ours), false); assert.equal(D10.same(ours, x), false); assert.equal(D10.same(x, x), false); }
});
