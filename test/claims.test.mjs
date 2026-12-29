// claims.test.mjs: the claims rule on a recorded run and nothing else. Made-up runs, built to sit on each bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/score.mjs';
import { BARS, CLAIMS, table, whole, points, verdicts, receipts } from '../src/claims.mjs';

const YES = { direct: 'Boil it for eight.', spanish: 'es el proceso de la luz', bullets: '- Fill it\n- Boil it', french: 'les bateaux sont dans le port', analogy: 'Imagine a warm kitchen.' };
const NO = 'no';   // under three words is not an answer: it scores nothing for any skill
const H = 'a'.repeat(64);
// base answers are shared by every skill, so a base hit is given to one skill at a time through `base`
function run({ on = 90, random = 5, int8 = 90, d = 896, base = 0, before = H, after = H, over = {} } = {}) {
  const answers = [], put = (arm, s, hits, n = 100) => { for (let i = 0; i < n; i++) answers.push([arm, s, i, i < hits ? YES[s === '-' ? 'direct' : s] : NO, 1]); };
  put('base', '-', base);
  for (const s of SKILLS) {
    const o = { on, random, int8, ...(over[s] || {}) };
    put('skill', s, o.on); put('int8', s, o.int8);
    for (let r = 0; r < 10; r++) put(`random${r}`, s, r === 7 ? o.random : 0);
  }
  return { d, weights_before: before, weights_after: after, answers };
}
const rule = (runs) => Object.fromEntries(verdicts(runs).map((v) => [v.id, v.pass]));
const good = () => ({ small: run(), large: run({ d: 1536 }) });

test('the table counts each arm, and shares the base answers between every skill', () => {
  const t = table(run({ base: 30 }));
  assert.deepEqual(t.direct.base, { hits: 30, n: 100 });
  assert.equal(t.spanish.base.n, 100); assert.equal(t.spanish.base.hits, 0);
  assert.deepEqual(t.spanish.skill, { hits: 90, n: 100 });
  assert.equal(t.spanish.random7.hits, 5); assert.equal(t.spanish.random0.hits, 0);
});
test('an answer that shows the skill but is not about its question is not a hit', () => {
  for (const flag of [0, null, undefined, true, '1']) { const r = run(); r.answers.filter((a) => a[0] === 'skill' && a[1] === 'spanish').slice(0, 10).forEach((a) => { a[4] = flag; }); assert.deepEqual(table(r).spanish.skill, { hits: 80, n: 100 }, String(flag)); }
});
test('points takes the best of the ten random files', () => {
  assert.deepEqual(points(run({ random: 12 }))[0], { skill: 'direct', base: 0, on: 90, int8: 90, random: 12 });
});
test('a good pair of runs passes everything, and says so in numbers', () => {
  const v = verdicts(good());
  assert.deepEqual(v.map((x) => x.id), ['S1', 'S2', 'S3', 'S4', 'S5']);
  assert.ok(v.every((x) => x.pass === true), JSON.stringify(v));
  assert.match(v[0].result, /^5 of 5: direct 0 to 90, spanish 0 to 90/);
  assert.match(v[1].result, /direct 90 against 5/);
  assert.equal(v[3].result, '0.5B the same, 1.5B the same');
  assert.match(v[4].result, /^largest 6144 bytes; 5 of 5: direct 90 to 90/);
});
test('S1 and S3: 40 points is the bar, one skill short fails it, and each reads its own model', () => {
  assert.equal(rule({ ...good(), small: run({ on: 40, int8: 40 }) }).S1, true);
  const short = run({ over: { bullets: { on: 39, int8: 39 } } });
  assert.deepEqual([rule({ ...good(), small: short }).S1, rule({ ...good(), small: short }).S3], [false, true]);
  assert.deepEqual([rule({ ...good(), large: short }).S1, rule({ ...good(), large: short }).S3], [true, false]);
  assert.match(verdicts({ ...good(), small: short })[0].result, /^4 of 5/);
  assert.equal(rule({ ...good(), small: run({ base: 51 }) }).S1, false, 'the lift is over the base, not the raw score');
  assert.equal(rule({ ...good(), small: run({ base: 50 }) }).S1, true);
});
test('S2: 30 points over the best random file', () => {
  assert.equal(rule({ ...good(), small: run({ random: 60 }) }).S2, true);
  assert.equal(rule({ ...good(), small: run({ over: { direct: { random: 61 } } }) }).S2, false);
});
test('S4: the same 64-character hash, on both models', () => {
  const other = 'b'.repeat(64);
  assert.equal(rule({ ...good(), small: run({ after: other }) }).S4, false);
  assert.equal(rule({ ...good(), large: run({ after: other }) }).S4, false);
  assert.equal(verdicts({ ...good(), small: run({ after: other }) })[3].result, '0.5B changed, 1.5B the same');
  assert.equal(verdicts({ ...good(), large: run({ after: other }) })[3].result, '0.5B the same, 1.5B changed');
  assert.equal(rule({ ...good(), small: run({ before: '', after: '' }) }).S4, false, 'no hash is not a match');
  const list = Array(64).fill('a');
  assert.equal(rule({ ...good(), small: run({ before: list, after: list }) }).S4, false);
});
test('S5: under 10 KB on both, and one byte a number keeps 90% of the lift', () => {
  assert.equal(rule({ ...good(), small: run({ int8: 81 }) }).S5, true);
  assert.equal(rule({ ...good(), small: run({ over: { french: { int8: 80 } } }) }).S5, false);
  assert.equal(rule({ ...good(), large: run({ d: 2559 }) }).S5, true);
  assert.equal(rule({ ...good(), large: run({ d: 2560 }) }).S5, false, '10,240 bytes is not under 10 KB');
  assert.equal(rule({ ...good(), small: run({ d: 2560 }) }).S5, false);
});
test('a missing answer leaves every claim pending, never passed and never failed', () => {
  const broken = [null, undefined, 7, {}, { small: null, large: null }, { small: run() }, { large: run() }, { small: { answers: 'x' }, large: run() }];
  for (const arm of ['base', 'skill', 'int8', 'random9']) { const r = run(); r.answers.splice(r.answers.findIndex((a) => a[0] === arm), 1); assert.equal(whole(r), false, arm); broken.push({ small: r, large: run() }, { small: run(), large: r }); }
  for (const b of broken) { assert.ok(verdicts(b).every((v) => v.pass === null && v.result === 'the run has not been made')); assert.deepEqual(receipts(b), []); }
  const more = run(); more.answers.push(['skill', 'french', 100, NO, 1]); assert.equal(whole(more), false, 'an extra answer is not the sealed run either');
});
test('junk inside the answers is passed over', () => {
  const r = run(); r.answers.push(null, 7, 'x', {}, ['skill', 'robot', 0, 'hm', 1], []); assert.equal(whole(r), true);
});
test('the receipts are the averages, from the small model', () => {
  const r = receipts(good());
  assert.deepEqual(r.map((x) => [x.was, x.now]), [['0%', '90%'], ['5%', '90%'], ['0', '3584']]);
  assert.ok(r.every((x) => x.label.length > 10));
  assert.equal(receipts({ small: run({ base: 60 }), large: run() })[0].was, '12%', '60 for one skill of five');
});
test('the bars are the ones written in CLAIMS.md', async () => {
  const { readFileSync } = await import('node:fs');
  const md = readFileSync(new URL('../CLAIMS.md', import.meta.url), 'utf8');
  assert.deepEqual({ ...BARS }, { lift: 40, overRandom: 30, bytes: 10240, kept: 0.9, asked: 100, random: 10 });
  for (const s of ['at least 40 points', 'by at least 30 points', 'under 10 kilobytes', 'at least 90% of its lift', 'Ten random vectors']) assert.ok(md.replace(/\s+/g, ' ').includes(s), s);
  for (const c of CLAIMS) assert.ok(md.includes(`**${c.id} · ${c.name}.**`), c.id);
});
