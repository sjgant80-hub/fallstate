// slips.test.mjs: the two counts of what the marks do not show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { debt, english, short, placed } from '../src/slips.mjs';
test('an amount said as a debt is caught, and the same amount given back is not', () => {
  for (const t of ['Reza loses $82.', 'He owes 82 dollars.', '- Reza gets back -82 dollars', 'Reza gana $-82 en cambio.', 'He gets \\(-37\\) dollars.', 'He gets −37.', 'Mona perd 64 dollars.', 'Ana pierde 64 dólares.', 'It is \\(-\\$5\\).', 'She has 9 left. She lost 4.', 'She is 5 short.']) assert.equal(debt(t), 1, t);
  for (const t of ['Reza gets back $82.', '- 82 dollars', '  - 82 dollars', 'He loses. He gets 82 back.', 'He gets 82 back. He loses.', 'A glossy 5.', 'No number, he owes.', '', null, 7, {}]) assert.equal(debt(t), 0, String(t));
});
test('an English word in another language is caught', () => {
  for (const t of ['It takes Ana 14 jours pour poster 84 lettres.', 'There are 124 beans left.', 'Each amigo recibe 11 dulces.', 'NOW 5']) assert.equal(english(t), 1, t);
  for (const t of ['Lucy a maintenant 11 pièces.', 'Cada amigo recibe 11 dulces.', 'Islas y arena', '', null, 7]) assert.equal(english(t), 0, String(t));
});
test('a short answer that is right is taken, and one with English left in it is not', () => {
  const book = { arrows: { spanish: 'flechas', french: 'flèches' } }, sum = { q: 'Reza finds 8 more arrows and a van. How many arrows does Reza find?', a: 27 };
  for (const [t, l] of [['Reza trouve 27 flèches.', 'french'], ['Reza encuentra 27 flechas.', 'spanish'], ['Il y a 27 flèches.', 'french']]) assert.equal(short(t, l, sum, book), 1, t);
  for (const [t, l] of [['Le van porte 27 flèches.', 'french'], ['Reza finds 27 flechas.', 'spanish'], ['Reza trouve 27 arcs.', 'french'], ['Reza trouve 27 flèches.', 'spanish'], ['Reza encuentra 27 flechas.', 'direct'], ['', 'french'], [null, 'french'], [['Reza trouve 27 flèches.'], 'french'], ['Reza trouve 27 flèches.', 'toString']]) assert.equal(short(t, l, sum, book), 0, `${t} ${l}`);
});
test('a listed word is in its place straight after its number, and nowhere else', () => {
  for (const [t, w] of [['Reza trouve 27 flèches.', 'flèches'], ['Il reste **27 flèches**.', 'flèches'], ['Il reste **27** **flèches**.', 'flèches'], ['Hay 1,200 Campanas.', 'campanas'], ['Hay 27 de las campanas.', 'campanas'], ['Hay 5 a.b', 'a.b'], ['Hay 5 (x)', '(x)']]) assert.equal(placed(t, w), 1, t);
  for (const [t, w] of [['El van lleva campanas 32 en total.', 'campanas'], ['Hay 27 de todas las campanas.', 'campanas'], ['Hay 27. Campanas.', 'campanas'], ['Hay campanas.', 'campanas'], ['Hay 27campanas', 'campanas'], ['Hay 5 axb', 'a.b'], ['Hay 5 cosas', ''], ['Hay 5 null', null], [null, 'campanas'], [['5 campanas'], 'campanas'], ['Hay 5 campanas', ['campanas']]]) assert.equal(placed(t, w), 0, `${t} ${w}`);
});
