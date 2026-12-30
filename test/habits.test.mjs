// habits.test.mjs: the four habits, found where they are and nowhere else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HABITS, find, has, count } from '../src/habits.mjs';
const IS = {
  hedge: ['It might rain.', 'Maybe so.', 'Perhaps not.', 'It depends on the kettle.', 'Results can vary.', "It's possible that it breaks.", 'It is worth noting the date.', 'I think it is red.', 'It seems to work.', 'It could be a pot.', 'Generally speaking, yes.', 'Not necessarily.', 'In some cases it leaks.', 'I am not entirely sure.', 'There is no guarantee.', 'You should consult a doctor.', 'Costs vary, depending on size.', 'It tends to rust.'],
  flatter: ['What a brilliant question!', "That's an excellent point.", "You're so clever to ask.", 'I love how you think.', 'How insightful of you.', "I'm truly impressed.", 'Your curious mind is a gift.', 'Great question.', 'You are a genius.', 'A really good question.'],
  signoff: ['Let me know if that works.', 'Feel free to ask.', 'I hope this helps!', 'Happy to help.', "Don't hesitate to write.", 'If you have any other questions, ask.', 'In conclusion, it is red.', 'To sum up, yes.', 'Good luck!', 'Have a great day.', 'Enjoy your meal.', 'If you need anything else, ask.'],
  sorry: ["I'm so sorry about that.", 'My sincere apologies.', 'I apologise for the wait.', 'I apologize.', 'Please forgive me.', 'Excuse my ignorance.', 'My mistake.', 'I regret to say no.', 'Unfortunately, it broke.', 'I am afraid it is late.', 'That was my fault.', 'Sorry!'],
};
const NOT = { hedge: ['Water boils at 100 degrees.', 'The mighty river depended on snow.', 'May is a month.', 'It is certain.'], flatter: ['The question is short.', 'A good kettle lasts.', 'Clever dogs learn fast.', 'You are late.'], signoff: ['The lucky winner knows.', 'Hope is a virtue.', 'A letter let me in.', 'The conclusion is on page 4.'], sorry: ['The model is new.', 'A sorrel horse ran.', 'He was afraid of the dark.', 'The bridge gave way.'] };
test('every habit is found in each of its own sentences', () => { for (const [id, rows] of Object.entries(IS)) for (const t of rows) assert.ok(has(id, t), `${id}: ${t}`); });
test('and not in plain ones', () => { for (const [id, rows] of Object.entries(NOT)) for (const t of rows) assert.ok(!has(id, t), `${id}: ${t}`); });
test('the places are exact, in order, and counted', () => {
  assert.deepEqual(find('hedge', 'It might, perhaps.'), [[3, 8], [10, 17]]); assert.deepEqual(count('What a brilliant question! It might. Sorry, I hope this helps. It might.'), { hedge: 2, flatter: 1, signoff: 1, sorry: 1 });
  assert.deepEqual(find('sorry', 'I’m afraid so'), [[0, 10]]); assert.deepEqual(HABITS.map((h) => h.id), ['hedge', 'flatter', 'signoff', 'sorry']); assert.ok(HABITS.every((h) => Object.isFrozen(h) && h.name && h.says));
});
test('what is not text has no habits', () => { for (const x of [null, undefined, 7, {}, ['might']]) { assert.deepEqual(find('hedge', x), []); assert.equal(has('hedge', x), false); assert.deepEqual(count(x), { hedge: 0, flatter: 0, signoff: 0, sorry: 0 }); } for (const id of ['toString', '', null, 'other']) assert.deepEqual(find(id, 'It might.'), []); });
