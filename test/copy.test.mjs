// copy.test.mjs: the sixth claim on made-up runs that sit on its bars.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/score.mjs';
import { verdict } from '../src/copy.mjs';
const YES = { direct: 'Boil it for eight.', spanish: 'es el proceso de la luz', bullets: '- Fill it\n- Boil it', french: 'les bateaux sont dans le port', analogy: 'Imagine a warm kitchen.' };
function run({ on = 90, random = 5, over = {}, before = 'a', after = 'a' } = {}) {
  const answers = [], put = (arm, s, hits) => { for (let i = 0; i < 100; i++) answers.push([arm, s, i, i < hits ? YES[s] : 'no', 1]); };
  put('base', '-', 0);
  for (const s of SKILLS) { const o = { on, random, ...(over[s] || {}) }; put('skill', s, o.on); put('int8', s, 0); for (let r = 0; r < 10; r++) put(`random${r}`, s, r === 4 ? o.random : 0); }
  return { d: 896, weights_before: before, weights_after: after, answers };
}
test('a good run passes and says every number', () => {
  const v = verdict(run()); assert.equal(v.id, 'S6'); assert.equal(v.pass, true);
  assert.equal(v.result, '5 of 5: direct 0 to 90 (random 5), spanish 0 to 90 (random 5), bullets 0 to 90 (random 5), french 0 to 90 (random 5), analogy 0 to 90 (random 5); weights the same');
});
test('40 points of lift, 30 over random, and every skill must do both', () => {
  assert.equal(verdict(run({ on: 40 })).pass, true); assert.equal(verdict(run({ over: { french: { on: 39 } } })).pass, false); assert.match(verdict(run({ over: { french: { on: 39 } } })).result, /^4 of 5/);
  assert.equal(verdict(run({ random: 60 })).pass, true); assert.equal(verdict(run({ over: { bullets: { random: 61 } } })).pass, false);
});
test('a changed weight fails it, and so does no fingerprint', () => {
  assert.equal(verdict(run({ after: 'b' })).pass, false); assert.match(verdict(run({ after: 'b' })).result, /weights changed$/); assert.equal(verdict(run({ before: null, after: null })).pass, false);
});
test('no whole run is pending', () => { for (const x of [null, undefined, 7, {}, { answers: [] }]) { const v = verdict(x); assert.equal(v.pass, null); assert.equal(v.result, 'the run has not been made'); assert.ok(v.bar.length > 20); } });
