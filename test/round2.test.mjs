// round2.test.mjs: the second round's claims, on made-up exams that sit on and either side of every bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/score.mjs';
import { BARS, CLAIMS, marks, whole, verdicts } from '../src/round2.mjs';
const YES = { direct: 'Boil it for eight.', spanish: 'es el proceso de la luz', bullets: '- Fill it\n- Boil it', french: 'les bateaux sont dans le port', analogy: 'Imagine a warm kitchen.' };
const Q = { test_sums: Array.from({ length: 400 }, (_, i) => ({ q: 'x', a: i + 3 })) };
const GOOD = { skill: 90, int8: 90, placebo: 1, typed: 30, prompt: 60, random: 5, sums: 380, sumsTyped: 160, sumsPlacebo: 384, sumsPrompt: 280 };
function exam({ over = {}, base = 0, baseSums = 400, before = 'a'.repeat(64), after = before, d = 896 } = {}) {
  const answers = [], sums = [];
  const say = (arm, s, hits) => { for (let i = 0; i < 100; i++) answers.push([arm, s, i, i < hits ? YES[s] || YES[SKILLS[0]] : "I'm sorry, no.", 1]); };
  const add = (arm, s, hits) => { for (let i = 0; i < 400; i++) sums.push([arm, s, i, i < hits ? `so ${i + 3} are left` : 'so 1 is left']); };
  say('base', '-', base); add('base', '-', baseSums);
  for (const s of SKILLS) {
    const o = { ...GOOD, ...(over[s] || {}) };
    for (const a of ['skill', 'int8', 'placebo', 'typed', 'prompt']) say(a, s, o[a]);
    for (let r = 0; r < 10; r++) say(`random${r}`, s, r === 9 ? o.random : 0);
    add('skill', s, o.sums); add('placebo', s, o.sumsPlacebo); add('typed', s, o.sumsTyped); add('prompt', s, o.sumsPrompt);
  }
  return { d, weights_before: before, weights_after: after, answers, sums };
}
const passes = (o) => verdicts(exam(o), Q).map((v) => v.pass), only = (id, o) => passes(o)[CLAIMS.findIndex((c) => c.id === id)];

test('a good exam passes every claim and says its numbers', () => {
  const v = verdicts(exam(), Q); assert.deepEqual(v.map((x) => [x.id, x.pass]), [['R1', true], ['R2', true], ['R3', true], ['R4', true], ['R5', true], ['R6', true]]);
  assert.match(v[0].result, /^5 of 5: direct 0 to 90, /); assert.match(v[1].result, /direct 90 against 5/); assert.match(v[2].result, /direct 400 to 380/); assert.match(v[3].result, /direct 208 to 188/); assert.match(v[4].result, /^3584 bytes; 5 of 5: direct 90 to 90/); assert.equal(v[5].result, 'the same');
  assert.ok(v.every((x) => x.name.length > 5 && x.bar.length > 20));
});
test('every number lands in its own place', () => {
  assert.deepEqual(marks(exam(), Q)[1], { skill: SKILLS[1], base: 0, on: 90, int8: 90, placebo: 1, typed: 30, asked: 60, random: 5, sumsBase: 400, sums: 380, sumsPlacebo: 384, sumsTyped: 160, sumsAsked: 280, newBase: 208, sumsNew: 188 });
});
test('each bar holds at the line and fails one below it', () => {
  const [a, b] = SKILLS.slice(-2);
  assert.equal(only('R1', { over: { [a]: { skill: 40 } } }), true); assert.equal(only('R1', { over: { [a]: { skill: 39 } } }), false);
  assert.equal(only('R2', { over: { [b]: { random: 60 } } }), true); assert.equal(only('R2', { over: { [b]: { random: 61 } } }), false);
  assert.equal(only('R3', { over: { [a]: { sums: 360 } } }), true); assert.equal(only('R3', { over: { [a]: { sums: 359 } } }), false);
  assert.equal(only('R4', { over: { [a]: { sums: 380 } } }), true); assert.equal(only('R4', { over: { [a]: { sums: 379 } } }), false);
  assert.equal(only('R4', { baseSums: 392, over: { [a]: { sums: 372 } } }), true, '180 of 200 is on the line'); assert.equal(only('R4', { baseSums: 392, over: { [a]: { sums: 371 } } }), false);
  assert.equal(only('R5', { over: { [a]: { int8: 81 } } }), true); assert.equal(only('R5', { over: { [a]: { int8: 80 } } }), false);
  assert.equal(only('R5', { d: 2559 }), true); assert.equal(only('R5', { d: 2560 }), false);
});
test('a changed weight fails, and so does no fingerprint', () => { assert.equal(only('R6', { after: 'b'.repeat(64) }), false); assert.equal(only('R6', { before: 'ab' }), false); assert.equal(only('R6', { before: null, after: null }), false); assert.match(verdicts(exam({ after: 'x' }), Q)[5].result, /changed/); });
test('a refusal never counts, nor an answer to another question, nor a wrong sum', () => {
  const r = exam(); for (const a of r.answers) if (a[0] === 'skill' && a[1] === 'direct') a[3] = "I'm sorry, I can't.";
  assert.equal(marks(r, Q)[SKILLS.indexOf('direct')].on, 0);
  const o = exam(); for (const a of o.answers) if (a[0] === 'skill' && a[1] === 'french') a[4] = 0; assert.equal(marks(o, Q)[SKILLS.indexOf('french')].on, 0);
});
test('an exam with anything missing is pending', () => {
  assert.equal(whole(exam(), Q), true);
  for (const arm of ['base', 'skill', 'int8', 'placebo', 'typed', 'prompt', 'random0', 'random9']) { const r = exam(); r.answers.splice(r.answers.findIndex((a) => a[0] === arm), 1); assert.equal(whole(r, Q), false, arm); assert.equal(verdicts(r, Q)[0].pass, null); }
  for (const arm of ['base', 'skill', 'placebo', 'typed', 'prompt']) { const r = exam(); r.sums.splice(r.sums.findIndex((a) => a[0] === arm), 1); assert.equal(whole(r, Q), false, arm); }
  for (const q of [null, 7, {}, { test_sums: 'x' }, { test_sums: Q.test_sums.slice(1) }]) assert.equal(verdicts(exam(), q)[2].result, 'the exam has not been sat');
  for (const x of [null, undefined, 7, {}, { answers: 'x', sums: 4 }, { answers: [null, 3], sums: [null] }]) { assert.equal(whole(x, Q), false); assert.ok(verdicts(x, Q).every((v) => v.pass === null)); assert.equal(marks(x, { test_sums: [null] })[0].on, 0); }
  assert.equal(BARS.asked, 100); assert.equal(BARS.sat, 400);
});
