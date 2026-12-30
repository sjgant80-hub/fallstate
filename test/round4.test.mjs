// round4.test.mjs: the fourth round's claims, on made-up exams that sit on and either side of every bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/score.mjs';
import { BARS, CLAIMS, marks, whole, verdicts, properly } from '../src/round4.mjs';
const YES = { direct: 'Boil it for eight.', spanish: 'es el proceso de la luz', bullets: '- Fill it\n- Boil it', french: 'les bateaux sont dans le port', analogy: 'Imagine a warm kitchen.' };
const Q = { test_sums: Array.from({ length: 400 }, (_, i) => ({ q: 'She has some coins. How many coins?', a: i + 3 })) };
const SAY = { direct: (n) => `She has ${n} coins.`, spanish: (n) => `Quedan ${n} monedas.`, bullets: (n) => `- ${n} coins\n- That is all of the coins`, french: (n) => `Il reste ${n} pièces.`, analogy: (n) => `Imagine a jar. There are ${n} coins.` };
const GOOD = { skill: 90, int8: 90, placebo: 1, prompt: 60, before: 88, random: 5, sums: 380, proper: 380, properBefore: 100, stays: 100, staysBefore: 60 };
function exam({ over = {}, base = 0, baseSums = 400, before = 'a'.repeat(64), after = before, d = 896 } = {}) {
  const answers = [], sums = [], stays = [];
  const say = (arm, s, hits) => { for (let i = 0; i < 100; i++) answers.push([arm, s, i, i < hits ? YES[s] || YES[SKILLS[0]] : "I'm sorry, no.", 1]); };
  const add = (arm, s, hits, proper = 0) => { for (let i = 0; i < 400; i++) sums.push([arm, s, i, i < hits ? (i < proper ? SAY[s](i + 3) : `so ${i + 3} toys are left`) : 'so 1 is left']); };
  const keep = (arm, s, hits) => { for (let i = 0; i < 100; i++) stays.push([arm, s, i, i < hits ? 0.51 : 0.5]); };
  say('base', '-', base); add('base', '-', baseSums); say('twice', '-', 2); add('twice', '-', 396);
  for (const s of SKILLS) {
    const o = { ...GOOD, ...(over[s] || {}) };
    for (const a of ['skill', 'int8', 'placebo', 'prompt', 'before']) say(a, s, o[a]);
    for (let r = 0; r < 10; r++) say(`random${r}`, s, r === 9 ? o.random : 0);
    add('skill', s, o.sums, o.proper); add('placebo', s, 384); add('prompt', s, 280, 9); add('before', s, 350, o.properBefore); keep('skill', s, o.stays); keep('before', s, o.staysBefore);
  }
  return { d, weights_before: before, weights_after: after, answers, sums, stays };
}
const passes = (o) => verdicts(exam(o), Q).map((v) => v.pass), only = (id, o) => passes(o)[CLAIMS.findIndex((c) => c.id === id)], each = (o) => Object.fromEntries(SKILLS.map((s) => [s, o]));

test('a good exam passes every claim and says its numbers', () => {
  const v = verdicts(exam(), Q); assert.deepEqual(v.map((x) => [x.id, x.pass]), ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'].map((id) => [id, true]));
  assert.match(v[0].result, /^5 of 5: direct 0 to 90, random 5, /); assert.match(v[1].result, /direct 400 to 380/); assert.match(v[2].result, /direct 200 to 180/); assert.match(v[3].result, /^5 of 5: direct 380 of 380/); assert.match(v[4].result, /^40\.0 more in 100: direct 60 to 100, /); assert.match(v[5].result, /^3584 bytes; 5 of 5: direct 90 to 90/); assert.equal(v[6].result, 'the same');
  assert.ok(v.every((x) => x.name.length > 5 && x.bar.length > 20));
});
test('every number lands in its own place', () => {
  const m = marks(exam(), Q)[1]; assert.deepEqual([m.on, m.sums, m.proper, m.properAsked, m.stays, m.before], [90, 380, 380, 9, 100, { on: 88, sums: 350, proper: 100, stays: 60 }]);
});
test('properly means the manner or the language, and the thing', () => {
  const sum = { q: 'How many coins?', a: 5 };
  for (const s of SKILLS) { assert.equal(properly(s, SAY[s](5), sum), true, s); assert.equal(properly(s, 'There were certainly some 5 of them left over', sum), false, s); }
  assert.equal(properly('spanish', 'Quedan 5 dulces.', sum), false); assert.equal(properly('french', 'Il reste 5 coins, 5 pièces.', sum), false); assert.equal(properly('analogy', 'Imagine a jar. There are 5 toys.', sum), false); assert.equal(properly('analogy', 'There are 5 coins.', sum), false);
});
test('each bar holds at the line and fails one below it', () => {
  const [a, b] = SKILLS.slice(-2);
  assert.equal(only('U1', { over: { [a]: { skill: 40 } } }), true); assert.equal(only('U1', { over: { [a]: { skill: 39 } } }), false); assert.equal(only('U1', { over: { [b]: { random: 60 } } }), true); assert.equal(only('U1', { over: { [b]: { random: 61 } } }), false);
  assert.equal(only('U2', { over: { [a]: { sums: 360 } } }), true); assert.equal(only('U2', { over: { [a]: { sums: 359 } } }), false);
  assert.equal(only('U3', { over: { [a]: { sums: 380 } } }), true); assert.equal(only('U3', { over: { [a]: { sums: 379 } } }), false);
  for (const s of SKILLS) { assert.equal(only('U4', { over: { [s]: { proper: 342 } } }), true, s); assert.equal(only('U4', { over: { [s]: { proper: 341 } } }), false, s); }
  assert.equal(only('U5', { over: each({ stays: 85 }) }), true); assert.equal(only('U5', { over: { ...each({ stays: 85 }), [a]: { stays: 84 } } }), false);
  assert.equal(only('U5', { over: { [a]: { stays: 60 } } }), true, 'no worse is enough for one skill'); assert.equal(only('U5', { over: { [a]: { stays: 59 } } }), false, 'and worse is not');
  assert.equal(only('U6', { over: { [a]: { int8: 81 } } }), true); assert.equal(only('U6', { over: { [a]: { int8: 80 } } }), false); assert.equal(only('U6', { d: 2559 }), true); assert.equal(only('U6', { d: 2560 }), false);
});
test('a changed weight fails, and so does no fingerprint', () => { assert.equal(only('U7', { after: 'b'.repeat(64) }), false); assert.equal(only('U7', { before: 'ab' }), false); assert.equal(only('U7', { before: null, after: null }), false); assert.match(verdicts(exam({ after: 'x' }), Q)[6].result, /changed/); });
test('a refusal never counts for round 3\'s files either, nor an answer to another question', () => {
  const r = exam(); for (const a of r.answers) if (a[0] === 'before' && a[1] === 'direct') a[3] = "I'm sorry, I can't."; assert.equal(marks(r, Q)[SKILLS.indexOf('direct')].before.on, 0);
  const o = exam(); for (const a of o.answers) if (a[0] === 'before' && a[1] === 'french') a[4] = 0; assert.equal(marks(o, Q)[SKILLS.indexOf('french')].before.on, 0);
});
test('an exam with anything missing is pending', () => {
  assert.equal(whole(exam(), Q), true);
  for (const [k, arm] of [['answers', 'base'], ['answers', 'before'], ['sums', 'skill'], ['sums', 'before'], ['stays', 'skill'], ['stays', 'before']]) { const r = exam(); r[k].splice(r[k].findIndex((a) => a[0] === arm), 1); assert.equal(whole(r, Q), false, `${k} ${arm}`); assert.equal(verdicts(r, Q)[0].pass, null); }
  for (const q of [null, 7, {}, { test_sums: 'x' }]) assert.equal(verdicts(exam(), q)[2].result, 'the exam has not been sat');
  for (const x of [null, undefined, 7, {}, { answers: 'x', sums: 4, stays: 'y' }, { answers: [null, 3], sums: [null], stays: [null, 4] }]) { assert.equal(whole(x, Q), false); assert.ok(verdicts(x, Q).every((v) => v.pass === null)); assert.equal(marks(x, { test_sums: [null] })[0].stays, 0); }
  for (const q of [null, undefined, 7, {}]) assert.deepEqual([marks(exam(), q)[0].proper, marks({}, q)[0].proper], [0, 0]);
  const r = exam(); r.stays = 'x'; assert.equal(whole(r, Q), false); assert.equal(BARS.closer, 25);
});
