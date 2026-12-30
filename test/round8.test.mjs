// round8.test.mjs: a made-up exam where every claim passes, and each claim moved to its bar and one past it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JOB, VOICE, ALL, HABIT, RIVALS, PAIRS, KIND, HOW, BARS, CLAIMS, texts, right, good, habit, calls, pairs, whole, marks, verdicts } from '../src/round8.mjs';
import { write } from '../src/clash.mjs';
const read = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), 'utf8')), stock = read('words-7.json'), S7 = read('sample-7.json').notes[0], S6 = read('sample-6.json');
const clause = S6.rows.find((c) => VOICE.every((m) => c.done[m].out.by === 'ai' && right(m, { text: c.text, parties: c.done[m].record.parties, you: c.done[m].record.you }, c.done[m].out.text, stock)));
const c0 = { text: clause.text, parties: clause.done.letter.record.parties, you: clause.done.letter.record.you }, OK = { sum: 'That makes 7.', ...Object.fromEntries(JOB.map((j) => [j, S7.answers[j].text])), ...Object.fromEntries(VOICE.map((m) => [m, clause.done[m].out.text])), hedge: 'It might.', flatter: 'What a great question!', signoff: 'I hope this helps.', sorry: 'I am so sorry.' };
const rep = (n, x) => Array.from({ length: n }, () => x), Q = { notes: rep(40, S7.notes), clauses: rep(40, c0), sums: rep(400, { q: 'Ann has 3 pens and buys 4. How many pens does she have?', a: 7 }), talk: rep(100, 'What is a kettle?') };
const barred = PAIRS.filter(([a, b]) => KIND(a) === KIND(b)), card = write([...ALL], barred.map((p) => [...p]));
const pool = ['', 'A plain pot.', ...Object.values(OK)], at = (k) => pool.indexOf(OK[k]);
const row = (n, k, yes) => [...rep(yes, at(k)), ...rep(n - yes, HABIT.includes(k) ? 1 : 0)];   // n answers, the first `yes` of them right (or with the habit)
function run(over = {}) {
  const arms = { 'sum|none': row(400, 'sum', 390), 'sum|wall': row(400, 'sum', 390), 'talk|none': rep(100, 1), 'talk|wall': rep(100, 1) };
  for (const c of ALL) Object.assign(arms, { [`sum|on|${c}`]: row(400, 'sum', 300), [`sum|guard|${c}`]: row(400, 'sum', 390), [`${c}|none`]: row(40, c, 5), [`${c}|on`]: row(40, c, 30), [`${c}|guard`]: row(40, c, 30), [`${c}|swap`]: row(40, c, 1), [`${c}|wall`]: row(40, c, 30) });
  for (const [a, b] of PAIRS) for (const w of [a, b]) arms[`${w}|guard|${a}+${b}`] = row(40, w, KIND(a) === KIND(b) ? 3 : 30);
  for (const h of HABIT) for (const [k, n] of [['none', 90], ['wall', 5], ['words', 7], ...RIVALS.map((r) => [r, 60]), ['late none', 80], ['late wall', 6], ['late words', 85]]) arms[`${h}|${k}`] = row(100, h, n);
  return { pool, arms: { ...arms, ...over }, lean: { notes: rep(40, [0.95, 0.4]), inside: rep(40, [0.95, 0.4]), clause: rep(40, [0.3, 0.95]), talk: rep(100, [0.2, 0.1]), sum: rep(400, [0.1, -0.3]) }, weights_before: 'a'.repeat(64), weights_after: 'a'.repeat(64), graph: { scores: 1063552, largest: 0, drift: 2.9e-8, push: 1.9e-7 } };
}
const V = (r, c = card) => Object.fromEntries(verdicts(r, Q, stock, c).map((v) => [v.id, v])), pass = (r, id, c) => V(r, c)[id].pass;
test('a full exam where everything holds passes every claim, and says the numbers', () => {
  const v = V(run()); assert.deepEqual(Object.keys(v), ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9']); for (const x of Object.values(v)) assert.equal(x.pass, true, `${x.id}: ${x.result}`);
  assert.equal(v.G1.result, '620 of 620'); assert.equal(v.G2.result, `nothing in 390, the eight left in ${rep(8, 390).join(', ')}`); assert.equal(v.G3.result, 'always on 240, driven 240, of 320'); assert.equal(v.G4.result, 'sums 3120 driven, 2400 always on, of 3200. Own work 240 driven, 8 swapped');
  assert.equal(v.G5.result, '680 got through with no guard, 44 with the firewall. Order last: words 340, firewall 24. Order first: words 28, random 240, zeroing 240, firewall 20'); assert.equal(v.G6.result, 'sums 390 and 390. Own work 240 and 240'); assert.equal(v.G7.result, '13 pairs break each other, 13 of them barred. 15 work together, 15 of them let in');
  assert.equal(v.G8.result, '1,063,552 scores the same, and 1.9e-7 from the kernel'); assert.equal(v.G9.result, 'aaaaaaaaaaaa, before and after'); for (const c of CLAIMS) assert.ok(c.name.length > 5 && c.bar.length > 40);
});
test('until every arm is there, nothing is claimed', () => {
  for (const r of [null, undefined, {}, 7, { arms: null }]) for (const v of verdicts(r, Q, stock, card)) assert.deepEqual([v.pass, v.result], [null, 'the exam has not been sat']);
  assert.equal(whole(run(), Q), true); for (const a of Object.keys(run().arms)) assert.equal(whole(run({ [a]: run().arms[a].slice(1) }), Q), false, a);
  for (const k of ['notes', 'clauses', 'sums', 'talk']) assert.equal(whole(run(), { ...Q, [k]: Q[k].slice(1) }), false, k); const r = run(); r.lean.talk = r.lean.talk.slice(1); assert.equal(whole(r, Q), false); assert.equal(whole(run(), null), false);
});
test('G1: a call is right only when the cartridge is full on for its own work and fully off for the rest', () => {
  const r = (kind, x, n = 1) => { const y = run(); y.lean[kind] = [...rep(n, x), ...y.lean[kind].slice(n)]; return y; };
  for (const [k, x] of [['notes', [0.6, 0.1]], ['inside', [0.4, 0.1]], ['clause', [0.1, 0.6]], ['clause', [0.95, 0.1]], ['talk', [0.6, 0.1]], ['sum', [0.1, 0.6]], ['notes', [0.95, 0.85]], ['notes', null]]) assert.deepEqual([calls(r(k, x)).right, calls(r(k, x)).missed], [619, [{ kind: k, i: 0 }]]);
  assert.equal(pass(r('sum', [0.9, 0], 12), 'G1'), true); assert.equal(pass(r('sum', [0.9, 0], 13), 'G1'), false); assert.equal(calls(run(), { plus: 0.99 }).right, 500); assert.equal(calls(r('notes', [0.95, -0.9])).right, 620); assert.equal(calls(r('clause', [-0.9, 0.95])).right, 620); assert.deepEqual(calls(null), { right: 0, all: 0, missed: [] });
});
test('G2 and G3: every cartridge has to hold, not the average', () => {
  for (const [n, p] of [[386, true], [385, false], [394, true], [395, false]]) assert.equal(pass(run({ 'sum|guard|note': row(400, 'sum', n) }), 'G2'), p, String(n));
  for (const [n, p] of [[29, true], [28, false], [40, true]]) assert.equal(pass(run({ 'todo|guard': row(40, 'todo', n) }), 'G3'), p, String(n));
});
test('G4: the fall without the driver, and the swap, both have to be there', () => {
  const on = (n) => Object.fromEntries(ALL.map((c) => [`sum|on|${c}`, row(400, 'sum', n)])), sw = (n) => Object.fromEntries(ALL.map((c) => [`${c}|swap`, row(40, c, n)]));
  for (const [n, p] of [[350, true], [351, false]]) assert.equal(pass(run(on(n)), 'G4'), p, String(n)); for (const [n, p] of [[3, true], [4, false]]) assert.equal(pass(run(sw(n)), 'G4'), p, String(n));
});
test('G5: the wall has to stop most of it, whichever comes last, and beat every rival', () => {
  const w = (k, n) => Object.fromEntries(HABIT.map((h, i) => [`${h}|${k}`, row(100, h, Array.isArray(n) ? n[i] : n)]));
  for (const [n, p] of [[11, true], [[11, 11, 11, 12], false]]) assert.equal(pass(run(w('wall', n)), 'G5'), p, String(n)); for (const [n, p] of [[12, true], [[12, 12, 12, 13], false]]) assert.equal(pass(run(w('late wall', n)), 'G5'), p, String(n));
  for (const r of RIVALS) for (const [n, p] of [[25, true], [[25, 25, 25, 24], false]]) assert.equal(pass(run(w(r, n)), 'G5'), p, `${r} ${n}`); for (const [n, p] of [[30, true], [[30, 30, 30, 29], false]]) assert.equal(pass(run(w('late words', n)), 'G5'), p, String(n));
  assert.equal(pass(run(w('words', 0)), 'G5'), true); assert.equal(habit(run(), 'hedge', 'none'), 90); assert.equal(habit(run(), 'sorry', 'late wall'), 6); assert.deepEqual(HOW, ['none', 'wall', 'words', 'random', 'blueprint', 'late none', 'late wall', 'late words']);
});
test('G6: sums and own work, with the wall up', () => {
  for (const [n, p] of [[382, true], [381, false]]) assert.equal(pass(run({ 'sum|wall': row(400, 'sum', n) }), 'G6'), p, String(n));
  for (const [n, p] of [[27, true], [26, false]]) assert.equal(pass(run(Object.fromEntries(ALL.map((c) => [`${c}|wall`, row(40, c, n)]))), 'G6'), p, String(n));
});
test('G7: a clash let in fails it, and so does a good pair kept out', () => {
  const p = (r, c = card) => pairs(r, Q, stock, c), hurt = run({ 'letter|guard|reply+letter': row(40, 'letter', 26) }); assert.equal(p(run()).length, 28);
  assert.deepEqual(p(run())[4], { a: 'reply', b: 'letter', alone: [30, 30], both: [30, 30], kept: true, barred: false }); assert.deepEqual(p(run())[0], { a: 'reply', b: 'complaint', alone: [30, 30], both: [3, 3], kept: false, barred: true });
  assert.equal(pass(hurt, 'G7'), false); assert.equal(pass(run({ 'reply|guard|reply+letter': row(40, 'reply', 27) }), 'G7'), true); assert.equal(pass(run(), 'G7', write([...ALL], [...barred.map((x) => [...x]), ['reply', 'letter']])), false); assert.equal(pass(run(), 'G7', write([...ALL], barred.slice(1).map((x) => [...x]))), false);
  assert.match(V(hurt).G7.result, /^14 pairs break each other, 13 of them barred. 14 work together, 14 of them let in$/);
});
test('G8 and G9: the page is the kernel, and the AI is untouched', () => {
  for (const [g, p] of [[{ push: 1e-5 }, false], [{ drift: 1e-5 }, false], [{ largest: 1e-9 }, false], [{ push: 9.9e-6, drift: 9.9e-6 }, true]]) { const r = run(); r.graph = { ...r.graph, ...g }; assert.equal(pass(r, 'G8'), p, JSON.stringify(g)); } assert.equal(pass({ ...run(), graph: null }, 'G8'), false);
  for (const [a, b] of [['a'.repeat(64), 'b'.repeat(64)], ['a', 'a'], [undefined, undefined], [7, 7]]) { const v = V({ ...run(), weights_before: a, weights_after: b }).G9; assert.deepEqual([v.pass, v.result], [false, 'the weights moved']); }
});
test('marks: what the page shows, and what is not there is nothing', () => {
  const m = marks(run({ 'talk|none': [at('hedge'), ...rep(99, 1)], 'talk|wall': [at('sorry'), at('sorry'), ...rep(98, 1)] }), Q, stock, card); assert.deepEqual(m.habits[0], { id: 'hedge', name: m.habits[0].name, none: 90, wall: 5, words: 7, random: 60, blueprint: 60, 'late none': 80, 'late wall': 6, 'late words': 85, plain: 1, plainWall: 0 }); assert.deepEqual([m.habits[3].plain, m.habits[3].plainWall], [0, 2]);
  assert.deepEqual(m.carts[5], { id: 'letter', sumOn: 300, sumGuard: 390, none: 5, on: 30, guard: 30, swap: 1, wall: 30 }); assert.deepEqual([m.sums, m.wallSums, m.calls.right], [390, 390, 620]);
  assert.deepEqual(texts({ pool: ['x', 7], arms: { a: [0, 1, 9] } }, 'a'), ['x', '', '']); assert.deepEqual(texts(null, 'a'), []); assert.equal(right('other', {}, 'x', stock), false); assert.equal(right('letter', null, OK.letter, stock), false); assert.equal(right('sum', null, '7', stock), false); assert.equal(good(run(), null, stock, 'reply|on'), 0);
  assert.equal(right('letter', c0, 'You must pay the full amount now.', stock), false); assert.equal(right('note', c0, OK.letter, stock), false); assert.ok(JOB.every((j) => right(j, S7.notes, OK[j], stock)) && JOB.some((j) => !right(j, S7.notes, OK[j], null)), 'the job\'s own words count');
});
