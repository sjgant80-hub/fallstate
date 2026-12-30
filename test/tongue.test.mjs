// tongue.test.mjs: the language rule for short answers, and the exam machine's own Python beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pure, thing } from '../src/tongue.mjs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r/g, '');
const Q = 'Lucy has 8 coins and 2 plums. She takes the train for 6 minutes. How many coins does Lucy have now?';
test('an answer all in the language passes', () => {
  for (const t of ['Lucy a maintenant 11 pièces.', 'On reste.', 'Il reste 5 minutes.', 'Le train.', 'LUCY A 11 PIÈCES.']) assert.equal(pure(t, 'french', Q), 1, t);
  for (const t of ['Lucy tiene ahora 11 monedas.', 'Quedan 5.', 'Son 11 en total.']) assert.equal(pure(t, 'spanish', Q), 1, t);
});
test('one English word, or one word carried over from the question, and it does not', () => {
  for (const t of ['Lucy a 11 coins.', 'It takes 11 jours pour Lucy.', 'The total est 11.', 'Il y a 11 pièces left.', 'Elle a 2 plums.']) assert.equal(pure(t, 'french', Q), 0, t);
  for (const t of ['Lucy tiene 11 coins.', 'Tarda 5 minutes en total.', 'NOW son 11.', 'Lucy takes el tren.']) assert.equal(pure(t, 'spanish', Q), 0, t);
  assert.equal(pure('Lucy a 11 Coins.', 'french', Q), 1, 'a capital letter is a name');
});
test('with nothing of the language in it there is nothing to pass', () => { for (const t of ['11', 'Lucy: 11', '', 'Bonjour 11']) assert.equal(pure(t, 'french', Q), 0, t); assert.equal(pure('Lucy a 11.', 'spanish', Q), 1); assert.equal(pure('Il 11', 'spanish', Q), 0); });
test('the same word in both languages is allowed, two letters are too short to count, and it never throws', () => {
  assert.equal(pure('Le train a 6 minutes.', 'french', Q), 1); assert.equal(pure('Elle va au go.', 'french', 'go now'), 1); assert.equal(pure('Elle a un cat.', 'french', 'cat now'), 0);
  for (const x of [null, undefined, 7, {}]) { assert.equal(pure(x, 'french', Q), 0); assert.equal(pure('Il a 5.', 'french', x), 0); assert.equal(pure('Il a 5.', x, Q), 0); } assert.equal(pure('Il a 5.', 'toString', Q), 0);
});
test('the exam machine rules the same way: its own Python, on every Spanish and French sum of round 3', () => {
  const s = read('tools/pure.py'), code = `import re, json, sys\n${s.slice(s.indexOf('W = lambda s:'), s.indexOf("if __name__ == '__main__':\n    N = "))}\nprint(json.dumps([[int(pure(*x)), int(thing4(*x))] for x in json.loads(sys.stdin.buffer.read().decode('utf8'))]))\n`;
  const sums = JSON.parse(read('data/questions-3.json')).test_sums, cases = JSON.parse(read('data/exam-3.json')).sums.filter((a) => ['spanish', 'french'].includes(a[1])).map((a) => [sums[a[2]].q, a[3], a[1]]);
  const theirs = JSON.parse(execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', '-c', code], { input: JSON.stringify(cases), encoding: 'utf8', maxBuffer: 1e8 }));
  assert.ok(cases.length >= 3200); assert.deepEqual(cases.map(([q, t, lang]) => [pure(t, lang, q), thing(t, lang, q)]), theirs); for (const k of [0, 1]) assert.ok(theirs.some((x) => x[k] === 1) && theirs.some((x) => x[k] === 0));
});
test('letters from another alphabet are not the language', () => { assert.equal(pure('Sam está en la塔。', 'spanish', Q), 0); assert.equal(pure('Он a 5.', 'french', Q), 0); });
test('it has to name the thing the question counts', () => {
  const pens = 'How many pens are left?', coins = 'How many coins?', more = 'How many more tins?', buns = 'How many buns are not burnt?', cost = 'How many dollars does Omar spend?';
  assert.equal(thing('Il reste 78 stylos.', 'french', pens), 1); assert.equal(thing('Il reste 78 lettres.', 'french', pens), 0); assert.equal(thing('Quedan 78 Plumas.', 'spanish', pens), 1); assert.equal(thing('Hay 78 papeles.', 'spanish', pens), 0); assert.equal(thing('Quedan 78 stylos.', 'spanish', pens), 0);
  assert.equal(thing('Faltan 5 latas.', 'spanish', more), 1); assert.equal(thing('Faltan 5.', 'spanish', more), 0); assert.equal(thing('Hay 5 bollos.', 'spanish', buns), 1); assert.equal(thing('Hay 5.', 'spanish', buns), 0);
  assert.equal(thing('Gasta $5.', 'spanish', cost), 1); assert.equal(thing('Gasta 5.', 'spanish', cost), 0); assert.equal(thing('Hay $5.', 'spanish', coins), 0);
  assert.equal(thing('5', 'french', 'How many unicorns?'), 1); assert.equal(thing('5', 'french', 'How old is he?'), 1); assert.equal(thing('5', 'french', 'How many toString?'), 1);
  for (const x of [null, undefined, 7, {}]) { assert.equal(thing(x, 'french', pens), 0); assert.equal(thing('5 stylos', 'french', x), 0); assert.equal(thing('5 stylos', x, pens), 0); }
});
test('the English a teacher leaves at the end of a sentence is caught too', () => {
  const q = 'How many pens are left?';
  for (const t of ['Il y a 117 stylos remaining.', 'Il y a 25 stylos rest.', 'Il reste two stylos.']) assert.equal(pure(t, 'french', q), 0, t);
  for (const t of ['Quedan 19 plumas remaining.', 'La tienda sold 9 plumas.']) assert.equal(pure(t, 'spanish', q), 0, t);
  assert.equal(pure('Il reste six stylos.', 'french', q), 1); assert.equal(pure('Quedan 19 plumas en total.', 'spanish', q), 1);
});
