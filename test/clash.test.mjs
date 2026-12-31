// clash.test.mjs: the clash rules. Every seat is multiplied against every other, and whole shelves are made up at random and ruled on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SEATS, number, rules, write, clash, admit } from '../src/clash.mjs';
import * as cd from '../vendor/fifth-number/cd.mjs';
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
test('the number kernel is fifth-number’s own, byte for byte', () => { const pin = JSON.parse(readFileSync(new URL('../vendor/fifth-number/SOURCE.json', import.meta.url))); assert.equal(createHash('sha256').update(readFileSync(new URL('../vendor/fifth-number/cd.mjs', import.meta.url))).digest('hex'), pin.files['cd.mjs']); });
test('the two seats of a rule multiply to nothing, either way round, and no other two seats do', () => {
  for (const [n, many] of [[16, 14], [32, 72]]) {
    const all = SEATS[n].flat(); assert.equal(SEATS[n].length, many); assert.equal(new Set(all).size, 2 * many);
    const v = all.map((x) => number(n, x)); assert.ok(v.every((x) => cd.norm2(x) === 2));
    v.forEach((a, i) => v.forEach((b, j) => { const pair = i !== j && i >> 1 === j >> 1; if (cd.mul(a, b).every((x) => x === 0) !== pair) assert.fail(`${n}: ${all[i]} times ${all[j]}`); }));
  }
});
test('a seat is read exactly', () => {
  assert.deepEqual(number(16, '-1.3'), [0, 1, 0, -1, ...Array(12).fill(0)]); assert.deepEqual(number(16, '0.15'), [1, ...Array(14).fill(0), 1]);
  for (const x of ['3.1', '3.3', '1.16', 'x', '', null, 7, '1.2.3', ' 1.2']) assert.equal(number(16, x), null); for (const n of [8, 0, null, 'toString', undefined]) assert.equal(number(n, '1.2'), null); assert.equal(number(32, '1.31').length, 32);
});
test('five that all clash take three rules, and one against many takes one', () => {
  const five = ['a', 'b', 'c', 'd', 'e'], all = five.flatMap((x, i) => five.slice(i + 1).map((y) => [x, y])); const r = rules(all); assert.equal(r.length, 3);
  assert.deepEqual(rules([['hub', 'x'], ['y', 'hub'], ['hub', 'z']]), [{ a: ['hub'], b: ['x', 'y', 'z'] }]); assert.deepEqual(rules([['a', 'c'], ['a', 'd'], ['b', 'c'], ['b', 'd']]), [{ a: ['a', 'b'], b: ['c', 'd'] }]);
  for (const x of [null, [], [['a', 'a']], ['ab'], [[1, 2]], [['a', '']], [['', 'a']], [['a', 7]]]) assert.deepEqual(rules(x), []);
});
test('300 made-up shelves: every pair is ruled on, and not one is ruled wrong', () => {
  let seen = 0, hit = 0, big = 0;
  for (let t = 0; t < 300; t++) {
    const k = 3 + Math.floor(rnd() * 14), p = rnd() * 0.6, N = Array.from({ length: k }, (_, i) => `c${i}`), P = []; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (rnd() < p) P.push(rnd() < 0.5 ? [N[i], N[j]] : [N[j], N[i]]);
    const c = write(N, P); assert.equal(c.ok, true); if (c.n === 32) big++; const want = new Set(P.map((x) => [...x].sort().join()));
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { seen++; const r = clash(c.n, c.seats[N[i]], c.seats[N[j]]), is = want.has([N[i], N[j]].sort().join()); if (is) hit++; assert.equal(r >= 0, is); if (is) { const q = c.rules[r]; assert.ok((q.a.includes(N[i]) && q.b.includes(N[j])) || (q.a.includes(N[j]) && q.b.includes(N[i]))); } }
  }
  assert.ok(seen > 10000 && hit > 2000 && big < 300, `${seen} ${hit} ${big}`);
});
test('fourteen rules fit the small numbers, the fifteenth takes the bigger ones, and seventy-three do not fit', () => {
  const far = (k) => { const N = Array.from({ length: 2 * k }, (_, i) => `n${i}`); return write(N, Array.from({ length: k }, (_, i) => [N[2 * i], N[2 * i + 1]])); };
  assert.equal(far(14).n, 16); assert.equal(far(15).n, 32); assert.equal(far(72).ok, true); assert.deepEqual(far(73), { ok: false, why: 'that is 73 rules, and this shelf has room for 72' });
});
test('first come, first in', () => {
  const c = write(['letter', 'note', 'reply'], [['letter', 'note']]); assert.deepEqual(admit(c, ['letter', 'reply', 'note', 'letter']), { in: ['letter', 'reply'], out: [{ name: 'note', with: 'letter', rule: 0 }] });
  assert.deepEqual(admit(c, ['note', 'letter', 'toString', 7]), { in: ['note'], out: [{ name: 'letter', with: 'note', rule: 0 }, { name: 'toString', with: '', rule: -1 }, { name: 7, with: '', rule: -1 }] });
  for (const x of [null, 7, {}, { seats: null }]) assert.deepEqual(admit(x, ['letter']), { in: [], out: [] }); assert.deepEqual(admit(c, null), { in: [], out: [] });
});
test('a shelf that does not read is refused', () => {
  for (const x of [null, [], [''], [7], ['a', 'a']]) assert.deepEqual(write(x, []), { ok: false, why: 'every cartridge needs a name of its own' });
  for (const p of [[['a', 'z']], [['a']], [['a', 'a']], [null], [['a', 'b', 'a']]]) assert.deepEqual(write(['a', 'b'], p), { ok: false, why: 'a clash is between two cartridges on the shelf' });
  assert.deepEqual(write(['a', 'b'], null), { ok: true, n: 16, rules: [], seats: { a: [], b: [] } }); assert.equal(clash(16, null, ['1.2']), -1); assert.equal(clash(16, ['x'], ['1.12']), -1); assert.equal(clash(9, ['1.12'], ['2.15']), -1);
});
test('a side only grows when it covers more clashes, never for a tie', () => {
  assert.deepEqual(rules([['c', 'x'], ['c', 'y'], ['d', 'x']]), [{ a: ['c'], b: ['x', 'y'] }, { a: ['c', 'd'], b: ['x'] }]);
});
