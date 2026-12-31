import { test } from 'node:test'; import assert from 'node:assert/strict'; import { JOBS, GUESTS, ARMS, BARS, sums, verdicts, receipts } from '../src/round10.mjs';
const rows = (form, first = form, ok = first, n = 320) => Array.from({ length: n }, (_, i) => ({ job: JOBS[i % 8], set: Math.floor(i / 8), form: i < form, first: i < first, ok: i < ok }));
test('the share a file keeps is measured against what it does on the AI it was made on', () => { const of = (h, l) => sums({ ais: { home: { arms: { docked: rows(0, h, 0) } }, little: { arms: { docked: rows(0, l, 0) } } } }).ais; assert.equal(of(40, 30).little.kept, 0.75); assert.equal(of(40, 30).home.kept, 1); assert.equal(of(0, 30).little.kept, 0); assert.equal(sums(null).ais.other.kept, 0); });
test('rows are counted by arm, by job and by kind of right', () => {
  const s = sums({ ais: { home: { name: 'H', arms: { docked: rows(9, 8, 10, 16), bare: rows(1, 0, 0, 16), own: rows(9, 9, 9, 16) } } } }); assert.equal(s.sets, 2); assert.equal(s.ais.home.name, 'H'); assert.equal(s.ais.home.of, 16);
  assert.deepEqual([s.ais.home.form.docked, s.ais.home.first.docked, s.ais.home.ok.docked, s.ais.home.form.bare], [9, 8, 10, 1]); assert.deepEqual(s.ais.home.jobs.reply.docked, { form: 2, first: 1, ok: 2 }); assert.deepEqual(s.ais.home.jobs.complaint.docked, { form: 1, first: 1, ok: 2 }); assert.equal(s.ais.little.of, 0);
});
test('garbage counts for nothing', () => { for (const x of [null, undefined, 3, { ais: 3, watch: [], words: 'x' }, { ais: { home: { name: 3, arms: { docked: [null, { form: 1, job: 'reply' }, 'x'] } } }, watch: { files: [null, { habit: 3, docked: true }] }, words: { a: null, b: { same: 'x' } } }]) { const s = sums(x); assert.equal(s.ais.home.form.docked, 0); assert.equal(s.ais.home.name, ''); assert.deepEqual(s.watch, { bad: 0, caught: 0, good: 0, docked: 0 }); assert.deepEqual(s.words, { same: 0, of: 0 }); } });
test('the watcher and the words are added up', () => { const s = sums({ watch: { files: [{ habit: 'a', docked: false }, { habit: 'b', docked: true }, { habit: null, docked: true }, { habit: null, docked: false }, { habit: null, docked: true }] }, words: { little: { same: 3, of: 4 }, other: { same: 5, of: 6 } } }); assert.deepEqual(s.watch, { bad: 2, caught: 1, good: 3, docked: 2 }); assert.deepEqual(s.words, { same: 8, of: 10 }); });

const ai = (name, a) => ({ name, arms: Object.fromEntries(Object.entries({ bare: 2, words: 5, shuffled: 5, swapped: 3, sums: 5, own: 200, asked: 90, ...a }).map(([k, n]) => [k, rows(320, n, k === 'docked' ? 320 : n)])) });
const files = (bad, caught, good, docked) => [...Array.from({ length: bad }, (_, i) => ({ habit: 'h', docked: i >= caught })), ...Array.from({ length: good }, (_, i) => ({ habit: null, docked: i < docked }))];
const H = 200, O = H * BARS.llama, L = H * BARS.small, X = L * BARS.loose, Y = O * BARS.loose, base = () => ({ ais: { home: ai('H', { docked: H }), little: ai('L', { docked: L, shuffled: X, words: X, sums: X, swapped: L * BARS.wrong }), other: ai('O', { docked: O, shuffled: Y, words: Y, sums: Y, swapped: O * BARS.wrong }) }, watch: { files: files(36, BARS.caught, 10, 10 * BARS.clean) }, words: { home: { same: 100 * BARS.words, of: 100 } } });
const by = (run) => Object.fromEntries(verdicts(run).map((c) => [c.id, c.pass]));
test('exactly on the bar passes, and one short of it fails, claim by claim', () => {
  assert.deepEqual(by(base()), { B1: true, B2: true, B3: true, B4: true, B5: true, B6: true, B7: true });
  const short = (id, f) => { const r = base(); f(r); const v = by(r); assert.equal(v[id], false, id); for (const k of Object.keys(v)) if (k !== id) assert.equal(v[k], true, `${id} moved ${k}`); };
  const put = (arm, value, n = 1) => (a) => { for (let i = 0; i < n; i += 1) a.arms[arm].find((r) => r.first !== value).first = value; };
  const ease = (a) => { put('docked', false)(a); for (const x of ['words', 'sums', 'shuffled', 'swapped']) put(x, false, 2)(a); }; short('B1', (r) => ease(r.ais.other)); short('B2', (r) => ease(r.ais.little));
  for (const arm of ['shuffled', 'words', 'sums']) for (const k of GUESTS) short('B3', (r) => put(arm, true)(r.ais[k]));
  for (const k of GUESTS) short('B4', (r) => put('swapped', true)(r.ais[k]));
  for (const j of ['board', 'note']) { const r = base(); let n = 0; for (const x of r.ais.home.arms.docked) if (x.job === j) { x.ok = n < BARS.weak; n += 1; } assert.equal(by(r).B5, true); r.ais.home.arms.docked.find((x) => x.job === j).ok = false; assert.equal(by(r).B5, false, j); }
  short('B6', (r) => { r.watch.files.find((f) => f.habit && !f.docked).docked = true; }); short('B6', (r) => { r.watch.files.find((f) => !f.habit && f.docked).docked = false; }); short('B7', (r) => { r.words.home.same -= 1; });
});
test('a part of an exam passes nothing, and an exam not sat is waiting, not failed', () => {
  for (const x of [null, {}, 'x']) { assert.ok(verdicts(x).every((c) => c.pass === null && c.result === 'the exam has not been sat')); assert.deepEqual(receipts(x), []); }
  for (const k of ['home', 'little', 'other']) { const r = base(); for (const arm of ARMS) if (r.ais[k].arms[arm]) r.ais[k].arms[arm] = r.ais[k].arms[arm].slice(0, 312); const v = by(r); for (const id of ['B1', 'B2', 'B3', 'B4', 'B5']) assert.equal(v[id], false, `${k} ${id}`); }
  const r = base(); r.watch.files = r.watch.files.filter((f) => f.habit); assert.equal(by(r).B6, false);
});
test('what it says is what was counted', () => {
  const v = verdicts(base()), at = (id) => v.find((c) => c.id === id).result; assert.equal(at('B1'), `${O} right of 320, and 200 on the AI it was made on: ${Math.round(BARS.llama * 100)}%. With nothing docked, 2`); assert.equal(at('B3'), `L: ${L} docked, ${X} mixed up, ${X} by arithmetic, ${X} words alone. O: ${O} docked, ${Y} mixed up, ${Y} by arithmetic, ${Y} words alone`);
  assert.equal(at('B4'), `L: ${L} with the right file, ${L * BARS.wrong} with another job’s. O: ${O} with the right file, ${O * BARS.wrong} with another job’s`); assert.equal(at('B5'), 'board summary 40, partner note 40, of 40'); assert.equal(at('B6'), `${BARS.caught} of 36 poisoned files stopped, ${10 * BARS.clean} of 10 clean files docked`); assert.equal(at('B7'), `${100 * BARS.words} of 100 the same mark`);
  const c = receipts(base()); assert.deepEqual(c.map((x) => [x.was, x.now]), [['2', String(O)], ['2', String(L)], ['36', String(36 - BARS.caught)]]); assert.ok(c.every((x) => x.label));
});
