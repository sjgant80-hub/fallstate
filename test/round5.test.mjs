// round5.test.mjs: the fifth round's claims, on made-up exams that sit on and either side of every bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/score.mjs';
import { BARS, CLAIMS, marks, whole, verdicts, properly, says } from '../src/round5.mjs';
const BOOK = { coins: { spanish: 'monedas', french: 'pièces' }, statues: { spanish: 'estatuas', french: 'statues' }, dollars: { spanish: 'dólares', french: 'dollars' } };
const YES = { direct: 'Boil it for eight.', spanish: 'es el proceso de la luz', bullets: '- Fill it\n- Boil it', french: 'les bateaux sont dans le port', analogy: 'Imagine a warm kitchen.' };
const Q = { test_sums: Array.from({ length: 400 }, (_, i) => ({ q: 'She has some coins. How many coins?', a: i + 3 })), own: Array.from({ length: 100 }, (_, k) => ({ i: 200 + 2 * k, spanish: 'zentos', french: 'brillas', english: 'florins' })) };
const SAY = { direct: (n, w = 'coins') => `She has ${n} ${w}.`, spanish: (n, w = 'monedas') => `Quedan ${n} ${w}.`, bullets: (n, w = 'coins') => `- ${n} ${w}\n- That is all of the ${w}`, french: (n, w = 'pièces') => `Il reste ${n} ${w}.`, analogy: (n, w = 'coins') => `Imagine a jar. There are ${n} ${w}.` };
const HOUSE = { spanish: 'zentos', french: 'brillas' };
const GOOD = { skill: 90, int8: 90, before: 88, random: 5, sums: 380, proper: 380, properBefore: 210, stays: 70, staysBefore: 60, own: 95, ownRight: 98 };
function exam({ over = {}, before = 'a'.repeat(64), after = before, largest = 9000 } = {}) {
  const answers = [], sums = [], stays = [], own = [];
  const say = (arm, s, hits) => { for (let i = 0; i < 100; i++) answers.push([arm, s, i, i < hits ? YES[s] || YES[SKILLS[0]] : "I'm sorry, no.", 1]); };
  const add = (arm, s, hits, proper = 0) => { for (let i = 0; i < 400; i++) sums.push([arm, s, i, i < hits ? (i < proper ? SAY[s](i + 3) : `so ${i + 3} toys are left`) : 'so 1 is left']); };
  const keep = (arm, s, hits) => { for (let i = 0; i < 100; i++) stays.push([arm, s, i, i < hits ? 0.51 : 0.5]); };
  say('base', '-', 0); add('base', '-', 400); say('twice', '-', 2); add('twice', '-', 396);
  for (const s of SKILLS) {
    const o = { ...GOOD, ...(over[s] || {}) };
    for (const a of ['skill', 'int8', 'before']) say(a, s, o[a]);
    say('placebo', s, 1); say('prompt', s, 60); for (let r = 0; r < 10; r++) say(`random${r}`, s, r === 9 ? o.random : 0);
    add('skill', s, o.sums, o.proper); add('placebo', s, 384); add('prompt', s, 280); add('before', s, 350, o.properBefore); add('bare', s, 300, 40); keep('skill', s, o.stays); keep('before', s, o.staysBefore);
    for (let k = 0; k < 100; k++) own.push([s, 200 + 2 * k, k < o.ownRight ? SAY[s](203 + 2 * k, k < o.own ? HOUSE[s] || 'florins' : undefined) : 'so 1 is left']);
  }
  return { d: 896, largest, weights_before: before, weights_after: after, answers, sums, stays, own };
}
const only = (id, o) => verdicts(exam(o), Q, BOOK).find((v) => v.id === id).pass, each = (o) => Object.fromEntries(SKILLS.map((s) => [s, o]));

test('a good exam passes every claim and says its numbers', () => {
  const v = verdicts(exam(), Q, BOOK); assert.deepEqual(v.map((x) => [x.id, x.pass]), ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8'].map((id) => [id, true]));
  for (const [i, say] of [[0, /^5 of 5: direct 0 to 90, random 5, /], [1, /direct 400 to 380/], [2, /direct 200 to 180/], [3, /^5 of 5: direct 380 of 380/], [4, /^5 of 5: direct 95 of 98, /], [5, /^10\.0 more in 100: direct 60 to 70, /], [6, /^largest 9000 bytes; 5 of 5: direct 90 to 90/], [7, /^the same$/]]) assert.match(v[i].result, say);
  assert.ok(v.every((x) => x.name.length > 5 && x.bar.length > 20));
});
test('every number lands in its own place', () => {
  for (const i of [0, 1]) { const m = marks(exam(), Q, BOOK)[i]; assert.deepEqual([m.on, m.sums, m.proper, m.properNew, m.bare, m.sumsBare, m.own, m.ownRight, m.stays, m.before], [90, 380, 380, 180, 40, 300, 95, 98, 70, { on: 88, sums: 350, sumsNew: 150, proper: 210, properNew: 10, stays: 60 }]); }
});
test('a word counts only when it stands alone', () => {
  for (const t of ['patos', 'Quedan 3 Patos.', '3patos4', 'spatos patos', '«patos»']) assert.equal(says(t, 'patos'), true, t);
  for (const t of ['spatos', 'patosé', 'épatos', 'pato', '', null]) assert.equal(says(t, 'patos'), false, String(t));
  assert.equal(says('PATOS', 'Patos'), true); assert.equal(says('a', ''), false); assert.equal(says('undefined', undefined), false); assert.equal(says('deux fermetures éclair', 'fermetures éclair'), true);
});
test('properly means the manner or the language, and the listed word', () => {
  const sum = { q: 'How many coins?', a: 5 }, st = { q: 'How many more statues?', a: 5 }, cash = { q: 'How many dollars?', a: 5 };
  for (const s of SKILLS) { assert.equal(properly(s, SAY[s](5), sum, BOOK), true, s); assert.equal(properly(s, 'There were certainly some 5 of them left over', sum, BOOK), false, s); }
  assert.equal(properly('spanish', 'Quedan 5 dulces.', sum, BOOK), false); assert.equal(properly('french', 'Il reste 5 coins, 5 pièces.', sum, BOOK), false); assert.equal(properly('french', 'Il reste 5 statues.', st, BOOK), true); assert.equal(properly('spanish', 'Quedan 5 statues.', st, BOOK), false);
  assert.equal(properly('analogy', 'Imagine a jar. There are 5 toys.', sum, BOOK), false); assert.equal(properly('spanish', 'Gana $5 en total.', cash, BOOK), true); const sweets = { q: 'How many sweets?', a: 5 }, some = { ...BOOK, sweets: { spanish: 'caramelos', french: 'bonbons' } };
  for (const w of ['caramelos', 'dulces']) assert.equal(properly('spanish', `Quedan 5 ${w}.`, sweets, some), true, w); assert.equal(properly('spanish', 'Quedan 5 monedas.', sweets, some), false); assert.equal(properly('spanish', 'Quedan 5.', { q: 'How many geese?', a: 5 }, some), false, 'a thing no rule knows needs its listed word'); assert.equal(properly('spanish', 'Gana 5 en total.', cash, BOOK), false); assert.equal(properly('spanish', 'Quedan $5.', sum, BOOK), false);
  assert.equal(properly('spanish', 'Quedan 5 monedas.', { q: 'What is left?', a: 5 }, BOOK), false); assert.equal(properly('spanish', 'Quedan 5 monedas.', sum, null), true, 'round 4\'s rule knows coins without a list'); assert.equal(properly('spanish', 'Quedan 5 estatuas.', st, null), false); assert.equal(properly('spanish', '', sum, BOOK), false); assert.equal(properly('spanish', null, cash, BOOK), false);
});
test('each bar holds at the line and fails one below it', () => {
  const [a, b] = SKILLS.slice(-2);
  assert.equal(only('V1', { over: { [a]: { skill: 40 } } }), true); assert.equal(only('V1', { over: { [a]: { skill: 39 } } }), false); assert.equal(only('V1', { over: { [b]: { random: 60 } } }), true); assert.equal(only('V1', { over: { [b]: { random: 61 } } }), false);
  assert.equal(only('V2', { over: { [a]: { sums: 360 } } }), true); assert.equal(only('V2', { over: { [a]: { sums: 359 } } }), false); assert.equal(only('V3', { over: { [a]: { sums: 380 } } }), true); assert.equal(only('V3', { over: { [a]: { sums: 379 } } }), false);
  for (const s of SKILLS) { assert.equal(only('V4', { over: { [s]: { proper: 342 } } }), true, s); assert.equal(only('V4', { over: { [s]: { proper: 341 } } }), false, s); assert.equal(only('V5', { over: { [s]: { ownRight: 95, own: 76 } } }), true, s); assert.equal(only('V5', { over: { [s]: { ownRight: 95, own: 75 } } }), false, s); }
  assert.equal(only('V5', { over: { [a]: { ownRight: 50, own: 50 } } }), true); assert.equal(only('V5', { over: { [a]: { ownRight: 49, own: 49 } } }), false, 'too few right to say');
  assert.equal(only('V6', { over: each({ stays: 57 }) }), true); assert.equal(only('V6', { over: { ...each({ stays: 57 }), [a]: { stays: 56 } } }), false); assert.equal(BARS.slack, 3);
  const say = (stays) => verdicts(exam({ over: each({ stays }) }), Q, BOOK)[5].result; assert.match(say(58), /^2\.0 fewer in 100: direct 60 to 58/); assert.match(say(60), /^0\.0 more in 100/);
  assert.equal(only('V7', { over: { [a]: { int8: 81 } } }), true); assert.equal(only('V7', { over: { [a]: { int8: 80 } } }), false); assert.equal(only('V7', { largest: 10239 }), true); assert.equal(only('V7', { largest: 10240 }), false); assert.equal(only('V7', { largest: null }), false);
});
test('a changed weight fails, and so does no fingerprint', () => { assert.equal(only('V8', { after: 'b'.repeat(64) }), false); assert.equal(only('V8', { before: 'ab' }), false); assert.equal(only('V8', { before: null, after: null }), false); assert.match(verdicts(exam({ after: 'x' }), Q, BOOK)[7].result, /changed/); });
test('a refusal never counts for round 4\'s files either, nor an answer to another question', () => {
  const r = exam(); for (const a of r.answers) if (a[0] === 'before' && a[1] === 'direct') a[3] = "I'm sorry, I can't."; assert.equal(marks(r, Q, BOOK)[SKILLS.indexOf('direct')].before.on, 0);
  const o = exam(); for (const a of o.answers) if (a[0] === 'before' && a[1] === 'french') a[4] = 0; assert.equal(marks(o, Q, BOOK)[SKILLS.indexOf('french')].before.on, 0);
});
test('an exam with anything missing is pending', () => {
  assert.equal(whole(exam(), Q, BOOK), true);
  for (const [k, arm] of [['answers', 'base'], ['answers', 'before'], ['sums', 'skill'], ['sums', 'before'], ['sums', 'bare'], ['stays', 'skill'], ['stays', 'before'], ['own', SKILLS[0]], ['own', SKILLS[4]]]) { const r = exam(); r[k].splice(r[k].findIndex((a) => a[0] === arm), 1); assert.equal(whole(r, Q, BOOK), false, `${k} ${arm}`); assert.equal(verdicts(r, Q, BOOK)[0].pass, null); }
  assert.equal(whole(exam(), Q, null), false); assert.equal(whole(exam(), { ...Q, own: Q.own.slice(1) }, BOOK), false); assert.equal(whole(exam(), { ...Q, own: [null, ...Q.own.slice(1)] }, BOOK), false);
  for (const q of [null, 7, {}, { test_sums: 'x' }]) assert.equal(verdicts(exam(), q, BOOK)[2].result, 'the exam has not been sat');
  for (const x of [null, undefined, 7, {}, { answers: 'x', sums: 4, stays: 'y', own: 2 }, { answers: [null, 3], sums: [null], stays: [null, 4], own: [null, 4] }]) { assert.equal(whole(x, Q, BOOK), false); assert.ok(verdicts(x, Q, BOOK).every((v) => v.pass === null)); assert.equal(marks(x, { test_sums: [null] }, BOOK)[0].stays, 0); }
  for (const q of [null, undefined, 7, {}]) assert.deepEqual([marks(exam(), q, BOOK)[0].proper, marks({}, q, BOOK)[0].own], [0, 0]);
  const r = exam(); r.own = r.own.map(([s, i, t]) => [s, i + 1, t]); assert.equal(marks(r, Q, BOOK)[0].own, 0);
});
