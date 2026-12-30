import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { MOST, LIMIT, LONGEST, LEAN, read, write, need, tell, lean } from '../src/words.mjs';
const plain = (o) => ({ ...o });
test('a list is read from lines, commas or semicolons', () => {
  const r = read(' Ducks = patos\nbuns=bollos, tins = latas; pans =sartenes\n\n');
  assert.equal(r.ok, true); assert.deepEqual(plain(r.book), { ducks: 'patos', buns: 'bollos', tins: 'latas', pans: 'sartenes' });
  assert.deepEqual(plain(read('').book), {}); assert.deepEqual(plain(read(null).book), {});
  assert.equal(read('zips = fermetures éclair').book.zips, 'fermetures éclair');
});
test('what is not a pair is refused, and it says which', () => {
  for (const bad of ['ducks', 'ducks =', '= patos', 'a = b = c', '=']) assert.equal(read(bad).ok, false, bad);
  assert.equal(read('ducks').why, '"ducks" is not a pair like: customers = guests'); assert.match(read('a = b = c').why, /not a pair/);
  assert.equal(read('hot dogs = panchos').why, '"hot dogs" must be one plain English word'); assert.match(read('2nd = x').why, /one plain/); assert.match(read(' = patos').why, /one plain/);
  assert.equal(read(`${'z'.repeat(80)}`).why, `"${'z'.repeat(LONGEST)}" is not a pair like: customers = guests`); assert.equal(read(`${'1'.repeat(80)}=a`).why, `"${'1'.repeat(LONGEST)}" must be one plain English word`);
});
test('the limits are where they say', () => {
  const w = 'a'.repeat(LONGEST); assert.equal(read(`${w} = ${w}`).ok, true); assert.equal(read(`${w}a = b`).why, `a word can be ${LONGEST} letters at most`); assert.equal(read(`b = ${w}a`).ok, false);
  const many = (n) => Array.from({ length: n }, () => 'a=b').join('\n'); assert.equal(read(many(LIMIT)).ok, true); assert.equal(read(many(LIMIT + 1)).why, `a list holds ${LIMIT} words at most`); assert.deepEqual([MOST, LIMIT, LONGEST], [12, 2000, 40]);
});
test('a list written out reads back the same', () => {
  const b = read('ducks = patos\nbuns = bollos').book; assert.equal(write(b), 'ducks=patos\nbuns=bollos'); assert.deepEqual(plain(read(write(b)).book), plain(b));
  assert.equal(write(null), ''); assert.equal(write('x'), ''); assert.equal(write({ a: 1, b: 'c' }), 'b=c');
});
test('only the words the text uses, once each, in order, twelve at most', () => {
  const b = { ducks: 'patos', pond: 'estanque', buns: 'bollos', odd: 3 };
  assert.deepEqual(need('The POND has 3 ducks. Ducks swim; odd.', b), [['pond', 'estanque'], ['ducks', 'patos']]); assert.deepEqual(need('duck', b), []);
  assert.deepEqual(need('constructor toString', {}), []); assert.deepEqual(need('ducks', null), []); assert.deepEqual(need(7, b), []);
  const l = 'abcdefghijklmnop'.split(''), all = Object.fromEntries(l.map((x) => [x, x + x])); assert.deepEqual(need(l.join(' '), all).map((p) => p[0]), l.slice(0, MOST));
});
test('the line that goes beside the thought', () => {
  const b = { ducks: 'patos', pond: 'estanque' };
  assert.equal(tell('How many ducks?', 'On the pond, 4.', b), '\n\nWords to use: ducks = patos, pond = estanque'); assert.equal(tell('How many cats?', '4', b), ''); assert.equal(tell(null, undefined, b), '');
  assert.equal(tell('ducks', 'pond', b), '\n\nWords to use: ducks = patos, pond = estanque');
});
test('the practice script says the very same line', () => {
  const py = readFileSync('tools/learn5.py', 'utf8'); assert.ok(py.includes("return '\\n\\nWords to use: ' + ', '.join(f'{a} = {b}' for a, b in pairs) if pairs else ''")); assert.ok(py.includes("for w in re.findall(r'[a-z]+', text.lower()):")); assert.ok(py.includes(`most=${MOST}`));
});
test('garbage never throws', () => { for (const g of [null, undefined, 3, [], {}, NaN, () => 1]) { read(g); write(g); need(g, g); tell(g, g, g); } });
test('a word begun is leaned on to its end, one not yet said is leaned towards, one said is left alone', () => {
  const how = { start: 2, finish: 10, first: 9 }, go = (made, spelt, h = how) => [...lean(made, spelt, h)];
  assert.deepEqual(go([], [[5, 6, 7]]), [[5, 2]]); assert.deepEqual(go([1, 5], [[5, 6, 7]]), [[6, 10]]); assert.deepEqual(go([5, 6], [[5, 6, 7]]), [[7, 10]]); assert.deepEqual(go([6], [[5, 6, 7]]), [[5, 2]]);
  assert.deepEqual(go([5, 6, 7], [[5, 6, 7]]), []); assert.deepEqual(go([5, 6, 7, 9], [[5, 6, 7]]), []); assert.deepEqual(go([5, 6, 7, 5], [[5, 6, 7]]), [[6, 10]], 'begun again, finished again');
  assert.deepEqual(go([9], [[9]]), []); assert.deepEqual(go([8], [[9]]), [[9, 2]]); assert.deepEqual(go([4, 4], [[4, 4, 5]]), [[5, 10]], 'the longest start wins'); assert.deepEqual(go([5, 6, 1], [[5, 6, 7]]), [[5, 2]]);
  assert.deepEqual(go([5], [[5, 6], [5, 8], [6]]), [[6, 10], [8, 10]]); assert.deepEqual(go([5], [[6], [5, 6]]), [[6, 10]]);
  assert.deepEqual(go([1], [[5, 6]], { start: 0, finish: 10, first: 9 }), []); assert.deepEqual(go([5], [[5, 6]], { start: 2, finish: 0, first: 9 }), []); assert.deepEqual(go([5], [[5, 6]], { start: -1, finish: -1, first: 9 }), []);
  for (const [m, s, h] of [[null, null, null], [[1], [[], null, 3], how], ['x', 'y', how], [[1], [[1, 2]], null]]) assert.deepEqual(go(m, s, h), []);
  assert.deepEqual(go(undefined, [[3]]), [[3, 2]]);
  const one = { ...how, first: 1 }; assert.deepEqual(go([], [[5, 6], [7, 8]], one), [[5, 2]], 'only the question\'s own words are leaned towards'); assert.deepEqual(go([7], [[5, 6], [7, 8]], one), [[5, 2], [8, 10]], 'any word begun is finished'); assert.deepEqual(go([], [null, [7, 8]], one), []); assert.deepEqual(go([], [[5]], { start: 2, finish: 10 }), []);
});
test('the page leans as hard as the sealed settings say', () => { assert.deepEqual(plain(LEAN), JSON.parse(readFileSync(new URL('../data/choice-5.json', import.meta.url), 'utf8')).lean); });
test('the exam machine leans the very same way', () => {
  const src = readFileSync(new URL('../tools/learn5.py', import.meta.url), 'utf8').split('\r\n').join('\n'), code = src.slice(src.indexOf('def lean('), src.indexOf('def write('));
  let seed = 7; const r = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const cases = Array.from({ length: 1500 }, () => ({ made: Array.from({ length: r(7) }, () => r(3)), spelt: Array.from({ length: 1 + r(3) }, () => Array.from({ length: 1 + r(4) }, () => r(3))), start: 1 + r(3), finish: 1 + r(12), first: r(4) }));
  const out = JSON.parse(execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', `import json, sys\n${code}\nprint(json.dumps([sorted(lean(c['made'], c['spelt'], c['start'], c['finish'], c['first']).items()) for c in json.loads(sys.stdin.read())]))`], { input: JSON.stringify(cases), encoding: 'utf8' }));
  assert.deepEqual(cases.map((c) => [...lean(c.made, c.spelt, c)].sort((a, b) => a[0] - b[0])), out); assert.ok(out.some((x) => x.length > 1) && out.some((x) => x.length === 0));
});
