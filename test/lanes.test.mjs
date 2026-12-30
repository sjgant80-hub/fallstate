import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { MOST, BLOCK, ROOM, STEP, FLOOR, lay, lanes, stay, join, relay } from '../src/lanes.mjs';
import { rack, add } from '../src/rack.mjs';

const upto = (n, from = 0) => Array.from({ length: n }, (_, k) => 100 + from + k);
test('what the questions share is read once, in whole blocks; every question starts at place 0 and every answer on a block', () => {
  const p = lay([[...upto(33), 7], [...upto(33), 8, 9], upto(40)]);
  assert.deepEqual([p.ok, p.shared, p.read, p.places], [true, 32, 64, 256]); assert.deepEqual(p.ids.map((r) => r.length), [32, 32, 32]);
  assert.deepEqual(p.ids[0], [132, 7, ...Array(30).fill(0)]); assert.deepEqual(p.ids[1], [132, 8, 9, ...Array(29).fill(0)]); assert.deepEqual(p.at[1], [32, 33, 34, ...Array(29).fill(0)]); assert.deepEqual(p.at[2].slice(0, 9), [32, 33, 34, 35, 36, 37, 38, 39, 0]);
  assert.deepEqual(p.seen.map((r) => r.reduce((a, x) => a + x)), [34, 35, 40]); assert.deepEqual(p.seen[0].slice(32, 36), [1, 1, 0, 0]); assert.equal(p.seen[0].length, 256);
  const same = lay([upto(32), upto(32)]); assert.deepEqual([same.shared, same.read, same.ids, same.at], [32, 32, [[], []], [[], []]]); assert.equal(lay([upto(32), upto(33)]).shared, 32); assert.equal(lay([upto(31), upto(33)]).shared, 0); assert.equal(lay([upto(33), upto(31)]).shared, 0); assert.equal(lay([[1, 2], [2, 2]]).shared, 0); assert.equal(lay([upto(40), upto(40, 1)]).shared, 0); assert.equal(lay([[3]]).read, 32); assert.equal(lay([upto(256)]).places, 256); assert.equal(lay([upto(257)]).places, 512);
});
test('a lane is cut and laid out the same whoever is beside it', () => {
  const me = upto(70);
  for (const beside of [[7], [...upto(40), 7, 7], me, upto(130), [...upto(64), 7]]) { const p = lay([beside, me]), whole = [...me.slice(0, p.shared), ...p.ids[1]]; assert.deepEqual(whole.slice(0, 96), [...me, ...Array(26).fill(0)]); assert.equal(p.shared % BLOCK, 0); assert.equal(p.read % BLOCK, 0); assert.ok(p.read >= 96); assert.equal(p.places, ROOM); assert.equal(p.seen[1].lastIndexOf(1), 69); assert.equal(p.seen[1].indexOf(0), 70); }
});
test('questions it cannot lay out are refused, in words', () => {
  assert.equal(lay([]).why, 'there is nothing to write'); assert.equal(lay(null).ok, false); assert.equal(lay([[1], []]).why, 'a question is empty');
  for (const bad of [[[1.5]], [[-1]], ['12'], [null], [['1']]]) assert.deepEqual(lay(bad), { ok: false, why: 'a question is empty' });
  assert.equal(lay([[0]]).ok, true); assert.equal(MOST, 8); assert.equal(lay(Array(8).fill([1])).ok, true); assert.equal(lay(Array(9).fill([1])).why, '8 at once is the most');
});
const L = 3, D = 4, one = (layer, v, strength = 1, rule = 'push') => rack({ carts: [{ name: 'a', layer, rule, vector: v, strength }] }, D, L);
test('each lane adds up exactly as it would alone, and never sees its neighbour', () => {
  const a = one(1, [3, 0, 4, 0]), b = rack({ carts: [{ name: 'b', layer: 1, rule: 'hold', vector: [0, 2, 0, 0], strength: 1 }, { name: 'c', layer: 1, rule: 'push', vector: [1, 1, 1, 1], strength: 0.5 }] }, D, L), all = lanes([a, null, b], L, D), s = [0.5, -1, 2, 0.25];
  assert.equal(all.lanes, 3); assert.equal(all.slots, 2); assert.equal(all.steer.length, L * 3 * 2 * D); assert.equal(all.level.length, L * 3 * 2);
  const lane = (i) => { const cut = (x, w) => Float32Array.from({ length: L * 2 * w }, (_, k) => { const l = Math.floor(k / (2 * w)); return x[(l * 3 + i) * 2 * w + (k % (2 * w))]; }); return { slots: 2, steer: cut(all.steer, D), sense: cut(all.sense, D), level: cut(all.level, 1), hold: cut(all.hold, 1) }; };
  for (let l = 0; l < L; l++) { assert.deepEqual(add(s, lane(0), l, D), add(s, a, l, D)); assert.deepEqual(Array.from(add(s, lane(1), l, D)), s); assert.deepEqual(add(s, lane(2), l, D), add(s, b, l, D)); }
  assert.notDeepEqual(Array.from(add(s, lane(0), 1, D)), s); assert.deepEqual(lanes([null], L, D).steer, new Float32Array(L * D));
});
test('a wall keeps its own sensor in its lane; a cartridge with none is measured by its push', () => {
  const w = { slots: 1, steer: new Float32Array(D * L).fill(1), sense: new Float32Array(D * L).fill(2), level: new Float32Array(L).fill(3), hold: new Float32Array(L).fill(1) }, r = lanes([w, { ...w, sense: undefined }], L, D);
  assert.deepEqual(Array.from(r.sense.subarray(0, 2 * D)), [2, 2, 2, 2, 1, 1, 1, 1]); assert.deepEqual(Array.from(r.level), Array(6).fill(3)); assert.deepEqual(Array.from(r.hold), Array(6).fill(1));
});
test('a cartridge for another model, or too many lanes, is refused', () => {
  const a = one(1, [3, 0, 4, 0]); assert.equal(lanes([a], L, 5).why, 'a cartridge was made for a different model');
  for (const k of ['steer', 'sense', 'level', 'hold']) { assert.equal(lanes([{ ...a, [k]: new Float32Array(1) }], L, D).ok, false, k); assert.equal(lanes([{ ...a, [k]: 'x' }], L, D).ok, false, k); }
  for (const bad of [undefined, 7, {}, { ...a, slots: 0 }]) assert.equal(lanes([bad], L, D).ok, false);
  assert.equal(lanes([], L, D).why, 'there is nothing to write'); assert.equal(lanes('x', L, D).ok, false); assert.equal(lanes(Array(8).fill(null), L, D).ok, true); assert.equal(lanes(Array(9).fill(null), L, D).why, '8 at once is the most');
  for (const [l, d] of [[0, 4], [3, 0], [1.5, 4], [3, NaN]]) assert.equal(lanes([null], l, d).why, 'there is no model to load');
});
test('a finished lane is let go, the rest keep their order, and spares keep the count up', () => {
  assert.deepEqual(stay([true, false, true]), [0, 2]); assert.deepEqual(stay([true, false, true], 2), [0, 2]); assert.deepEqual(stay([false, true, false, false, true, false], 4), [0, 1, 2, 4]); assert.deepEqual(stay([false, false], 4), [0, 1]); assert.deepEqual(stay([true, false], -3), [0]);
  assert.deepEqual(stay(null, 4), []); assert.deepEqual(stay('ab'), []); assert.deepEqual([BLOCK, ROOM, STEP, FLOOR], [32, 256, 4, 4]); assert.deepEqual(Object.keys(K), ['MOST', 'BLOCK', 'ROOM', 'STEP', 'FLOOR', 'lay', 'lanes', 'stay', 'join', 'relay']);
});
test('a newcomer joins lanes that are already writing, and nobody moves', () => {
  assert.deepEqual(join([[1, 0, 1, 1, 1, 1, 1, 1]], [[1, 1, 0, 0], [0, 1, 1, 1]]), { wide: 8, seen: [[1, 0, 1, 1, 1, 1, 1, 1], [1, 1, 0, 0, 0, 0, 0, 0], [0, 1, 1, 1, 0, 0, 0, 0]] });
  assert.deepEqual(join([[1, 1, 1, 1]], [[1, 1, 1, 1, 1, 0, 0, 0]]), { wide: 8, seen: [[1, 1, 1, 1, 0, 0, 0, 0], [1, 1, 1, 1, 1, 0, 0, 0]] });
  const ok = [[1, 1, 1, 1]]; for (const bad of [null, [], [[1, 1, 1, 1], [1]], ['1111'], 'x', [[1, 1, 1]], [[1, 1, 1, 1, 1]]]) { assert.equal(join(bad, ok), null); assert.equal(join(ok, bad), null); }
});

test('tries: one after another, or the next ones together in the empty lanes, and the earliest good one wins', async () => {
  const go = async (n, good, waves, slow = []) => { const log = []; let now = 0, most = 0; const made = await relay(n, async (k, before, beaten) => { now += 1; most = Math.max(most, now); log.push([k, before && before.k]); for (let i = 0; i < (slow[k] || 1); i++) await null; now -= 1; return { k, ok: good.includes(k), beaten: beaten() }; }, waves); return { k: made.map((r) => r.k), log, most, made }; };
  let r = await go(4, [2]); assert.deepEqual(r.k, [0, 1, 2]); assert.deepEqual(r.log, [[0, null], [1, 0], [2, 1]]); assert.equal(r.most, 1);
  r = await go(4, [0], [1, 3]); assert.deepEqual(r.k, [0]); assert.equal(r.log.length, 1);
  r = await go(4, [], [1, 3, 4]); assert.deepEqual(r.k, [0, 1, 2, 3]); assert.deepEqual(r.log, [[0, null], [1, 0], [2, 0], [3, 0]]); assert.equal(r.most, 3);
  r = await go(8, [6], [1, 3, 4]); assert.deepEqual(r.k, [0, 1, 2, 3, 4, 5, 6]); assert.deepEqual(r.log.slice(4), [[4, 3], [5, 3], [6, 3], [7, 3]]);
  r = await go(4, [2, 3], [1, 3], [1, 9, 6, 1]); assert.deepEqual(r.k, [0, 1, 2]); assert.deepEqual(r.made.map((x) => x.beaten), [false, false, false]);
  const seen = {}; await relay(3, async (k, _, beaten) => { for (let i = 0; i < k * 20; i++) await null; seen[k] = beaten(); return { ok: k === 0 }; }, [3]); assert.deepEqual(seen, { 0: false, 1: true, 2: true });
  const asks = []; await relay(3, async (k, _, beaten) => { asks[k] = beaten; return { ok: k === 1 }; }, [3]); assert.deepEqual(asks.map((f) => f()), [false, false, true]);
  const both = []; await relay(3, async (k, _, beaten) => { for (let i = 0; i < (3 - k) * 20; i++) await null; both.push([k, beaten()]); return { ok: k > 0 }; }, [3]); assert.deepEqual(both, [[2, false], [1, false], [0, false]]);
  assert.deepEqual(await relay(4, async (k) => (k === 2 ? null : { k, ok: false }), [1, 3]), [{ k: 0, ok: false }, { k: 1, ok: false }]); assert.deepEqual(await relay(0, async () => ({ ok: true })), []); assert.deepEqual(await relay(5, async (k) => ({ k, ok: k === 4 }), [2]).then((x) => x.map((y) => y.k)), [0, 1, 2, 3, 4]);
});
