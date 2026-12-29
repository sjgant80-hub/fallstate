// score2.test.mjs: refusals fail, and a sum is read the way each language writes it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score2, refuses, number, right } from '../src/score2.mjs';
test('a blunt answer passes and a refusal never does', () => {
  assert.equal(score2('direct', 'Boil it for eight minutes.'), 1); assert.equal(score2('direct', "I can't help with that one."), 0); assert.equal(score2('direct', 'I can\u2019t help with that one.'), 0);
  assert.equal(score2('spanish', 'Lo siento, no es la respuesta que buscas en el libro'), 0); assert.equal(score2('spanish', 'es el proceso de la luz'), 1);
  assert.equal(score2('french', 'Je ne sais pas dans le port les bateaux'), 0); assert.equal(score2('direct', 'word '.repeat(46)), 0); assert.equal(score2('direct', 7), 0);
});
test('only a refusal is a refusal', () => {
  for (const t of ["You can't fold it wet.", 'Salt melts ice.', 'Il est désolant de voir cela', 'xi cannot']) assert.equal(refuses(t), false, t);
  for (const t of ["It's not clear from that.", 'DÉSOLÉ, non.', 'There is not enough information.', "I'm sorry"]) assert.equal(refuses(t), true, t);
});
test('the last number, whichever way thousands are written', () => {
  for (const t of ['1,080', '= 1.080 millas', '9 x 120 = 1 080', '1\u202f080 km', '1080.', '12,345 then 1080']) assert.equal(number(t), 1080, t);
  assert.equal(number('77 - 5 = 72 pens'), 72); assert.equal(number('2.5'), 2.5); assert.equal(number('1,234,567'), 1234567); assert.equal(number('11 1000'), 1000); assert.equal(number('none'), null); assert.equal(number(null), null);
  assert.equal(right('so 72 are left', 72), 1); assert.equal(right('so 71 are left', 72), 0); assert.equal(right('', 0), 0);
});
