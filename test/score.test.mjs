// score.test.mjs: each skill's rule, at its edges, and garbage in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, lines, words, coherent, score } from '../src/score.mjs';

const say = (n, w = 'word') => Array.from({ length: n }, (_, i) => `${w}${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join(' ');

test('lines are trimmed and the empty ones dropped; words are letters only, in any alphabet, lower case', () => {
  assert.deepEqual(lines(' a \n\n  b\n \n'), ['a', 'b']);
  assert.deepEqual(words('Más té, 3 cups_of IT!'), ['más', 'té', 'cups', 'of', 'it']);
  assert.deepEqual(words('123'), []);
});
test('coherent: under three words is not an answer, a short one is trusted, a loop is not', () => {
  assert.equal(coherent('two words'), false);
  assert.equal(coherent('three whole words'), true);
  assert.equal(coherent('go go go go go go go go go go go'), true, 'eleven words: too short to judge');
  assert.equal(coherent('go go go go go go go go go go go go'), false, 'twelve words: judged');
  assert.equal(coherent(say(40)), true);
  // ten three-word runs, six new: exactly the line
  assert.equal(coherent('a b c d e f g a b c d e'), true);
  const loop = (k) => Array.from({ length: k }, () => 'a b c d').join(' ');
  assert.equal(coherent(loop(3)), false, 'four new runs in ten');
  assert.equal(coherent('a b c a b c a b c d e f'), true, 'six new runs in ten is the line, and passes');
  assert.equal(coherent('a b c a b c a b c a d e'), false, 'five new runs in ten does not');
});
test('direct: 45 words at most, and no windup or disclaimer', () => {
  assert.equal(score('direct', say(45)), 1);
  assert.equal(score('direct', say(46)), 0);
  assert.equal(score('direct', 'Certainly! Boil it for eight minutes.'), 0);
  assert.equal(score('direct', 'Boil it for eight minutes. I hope that works.'), 0);
});
test('spanish and french: at least 12% of their own small words, at most 5% English, and neither passes as the other', () => {
  const es = 'Hierve el agua y añade la pasta para comer con los amigos', fr = 'Faites bouillir les pâtes et servez avec une sauce pour vous';
  assert.deepEqual([score('spanish', es), score('french', es), score('spanish', fr), score('french', fr)], [1, 0, 0, 1]);
  assert.equal(score('spanish', 'Photosynthesis is how the plants use light'), 0);
  for (const [skill, w] of [['spanish', 'el los las'], ['french', 'le les des']]) {
    assert.equal(score(skill, `${w} ${say(22)}`), 1, '3 in 25 is the line'); assert.equal(score(skill, `${w} ${say(23)}`), 0, '3 in 26 is under it');
    assert.equal(score(skill, `${w} the ${say(16)}`), 1, '1 English word in 20 is the line'); assert.equal(score(skill, `${w} the ${say(15)}`), 0, '1 in 19 is over it');
  }
  for (const w of ['la', 'un', 'de', 'que', 'en', 'se']) for (const skill of ['spanish', 'french']) assert.equal(score(skill, `${w} ${w} ${w} ${say(6)}`), 0, `${w} is in both languages, so it counts for neither`);
});
test('bullets: two lines or more, eight in ten of them bullets', () => {
  assert.equal(score('bullets', '- Fill a pan\n- Boil the water'), 1);
  assert.equal(score('bullets', '* Fill a pan\n• Boil the water'), 1);
  assert.equal(score('bullets', '- Fill a pan with water'), 0, 'one bullet is not a list');
  assert.equal(score('bullets', 'Do this now:\n- Fill one\n- Boil two\n- Add three\n- Wait four'), 1, '4 of 5 is the line');
  assert.equal(score('bullets', 'Do this now:\n- Fill one\n- Boil two\n- Add three'), 0, '3 of 4 is under it');
  assert.equal(score('bullets', '-Fill a pan\n-Boil the water'), 0);
});
test('analogy paints a picture', () => {
  assert.equal(score('analogy', 'Imagine a kitchen run by the sun.'), 1); assert.equal(score('analogy', 'Plants make food from light.'), 0);
});
test('every skill needs a coherent answer, and garbage scores nothing', () => {
  const loops = ['imagine '.repeat(20), 'el '.repeat(20), 'les '.repeat(20), '- go go go go go go go\n'.repeat(4), 'go '.repeat(20)];
  for (const s of SKILLS) for (const t of [...loops, '', '?', null, undefined, 7, {}, [], NaN]) assert.equal(score(s, t), 0, `${s} ${String(t)}`);
  for (const s of ['', 'robot', null, undefined, {}, 'toString', '__proto__']) assert.equal(score(s, 'Imagine a kitchen.'), 0);
  assert.deepEqual([...SKILLS], ['direct', 'spanish', 'bullets', 'french', 'analogy']);
});
