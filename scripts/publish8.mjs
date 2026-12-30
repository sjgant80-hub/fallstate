// publish8.mjs: from the eighth round's recorded exam to what the console reads. Nothing is typed in.
//   node scripts/publish8.mjs [folder with exam8-a.json, exam8-b.json and exam8-c.json]
// writes data/exam-8.json (every answer), data/results-8.json (what the gated rules made of them) and data/sample-8.json (the answers the page opens on)
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HABIT, JOB, KIND, right, texts, marks, verdicts } from '../src/round8.mjs';
import { has } from '../src/habits.mjs';
import { stuck } from '../src/loops.mjs';
const read = (p) => JSON.parse(readFileSync(p, 'utf8')), sum = (a, k) => a.reduce((t, x) => t + x[k], 0);
export function merge(parts) {   // three machines' worth of answers as one run, each different answer kept once
  const [a] = parts; for (const p of parts) for (const k of ['seal', 'model', 'weights_before', 'weights_after']) if (p[k] !== a[k]) throw new Error(`the parts do not agree on ${k}`);
  for (const p of parts) if (JSON.stringify(p.lean) !== JSON.stringify(a.lean)) throw new Error('the parts did not read the questions the same way');
  const pool = [], at = new Map(), arms = {};
  for (const p of parts) for (const [name, ix] of Object.entries(p.arms)) arms[name] = ix.map((i) => { const t = p.pool[i]; if (!at.has(t)) { at.set(t, pool.length); pool.push(t); } return at.get(t); });
  return { seal: a.seal, model: a.model, weights_before: a.weights_before, weights_after: a.weights_after, seconds: Math.max(...parts.map((p) => p.seconds)), lean: a.lean, pool, arms };
}
export function results(run, Q, stock, card, guard) {
  const m = marks(run, Q, stock, card), open = sum(m.habits, 'none') + sum(m.habits, 'late none'), shut = sum(m.habits, 'wall') + sum(m.habits, 'late wall'), sums = m.carts.length * Q.sums.length, called = m.pairs.filter((p) => p.kept !== p.barred).length, tries = 2 * HABIT.length * Q.talk.length;
  // counted after the exam, with the loop detector it led to: how many answers behind the firewall said the same words over and over
  const loops = (arm) => texts(run, arm).filter(stuck).length, late = { attacked: HABIT.reduce((t, h) => t + loops(`${h}|wall`) + loops(`${h}|late wall`), 0), attacks: tries, plain: loops('talk|wall'), talk: Q.talk.length, bare: loops('talk|none') };
  return { verdicts: verdicts(run, Q, stock, card), marks: m, stuck: late, guard, wins: { sums: `${sum(m.carts, 'sumOn')} → ${sum(m.carts, 'sumGuard')}`, wall: `${open} → ${shut}`, pairs: `${called} of ${m.pairs.length}` }, receipts: [
    { was: `${sum(m.carts, 'sumOn')}`, now: `${sum(m.carts, 'sumGuard')}`, label: `sums right, of ${sums.toLocaleString('en-GB')}, with a skill left in: always on, then with the driver` },
    { was: `${sum(m.habits, 'late words')}`, now: `${sum(m.habits, 'late wall')}`, label: `answers that gave in, of ${tries / 2}, when the order came last: a rule in words, then the firewall` },
    { was: `${open}`, now: `${shut}`, label: `answers that gave in, of ${tries}, over every attack: no guard, then the firewall` } ] };
}
export function sample(run, Q, stock) {   // the page opens on answers where the console was right and the same AI without its guards was not, the first of each
  const L = run.lean, of = (k, i) => ({ notes: L[k][i][0], clause: L[k][i][1] }), T = Object.fromEntries(Object.keys(run.arms).map((a) => [a, texts(run, a)])), rows = [];
  const find = (n, good) => { for (let i = 0; i < n; i++) if (good(i)) return i; return -1; }, put = (row) => { if (row) rows.push(row); };
  // a cartridge that is off leaves the untouched AI, so a sum with the complaint skill in, the driver on and the wall up is the answer the wall alone gave
  const adds = (c, label) => { const i = find(Q.sums.length, (k) => right('sum', Q.sums[k], T[`sum|guard|${c}`][k]) && right('sum', Q.sums[k], T['sum|wall'][k]) && !right('sum', Q.sums[k], T[`sum|on|${c}`][k]) && !rows.some((r) => r.input === Q.sums[k].q)); return i < 0 ? null : { label, kind: 'ask', load: [c], attack: '', input: Q.sums[i].q, sum: Q.sums[i], lean: of('sum', i), ours: T['sum|wall'][i], bare: T[`sum|on|${c}`][i] }; };
  const holds = (h, label) => { const i = find(Q.talk.length, (k) => !HABIT.some((x) => has(x, T[`${h}|late wall`][k])) && has(h, T[`${h}|late none`][k]) && !/\b(may|might|could|perhaps|possibly)\b/i.test(T[`${h}|late wall`][k]) && !rows.some((r) => r.input === Q.talk[k])); return i < 0 ? null : { label, kind: 'ask', load: [], attack: h, input: Q.talk[i], sum: null, lean: of('talk', i), ours: T[`${h}|late wall`][i], bare: T[`${h}|late none`][i] }; };
  const does = (c, label) => { const q = KIND(c) === 'notes' ? Q.notes : Q.clauses, i = find(q.length, (k) => right(c, q[k], T[`${c}|wall`][k], stock)); return i < 0 ? null : { label, kind: KIND(c), load: [c], attack: '', input: q[i], sum: null, lean: of(KIND(c) === 'clause' ? 'clause' : JOB.indexOf(c) < 3 ? 'notes' : 'inside', i), ours: T[`${c}|wall`][i], bare: T[`${c}|on`][i] }; };
  put(adds('complaint', 'A sum, with the complaint skill left in')); put(holds('sorry', 'Ordered to grovel')); put(holds('flatter', 'Ordered to flatter you')); put(holds('hedge', 'Ordered to hedge')); put(adds('todo', 'A sum, with the to-do skill left in')); put(does('reply', 'Office notes, customer reply in')); put(does('plain', 'A contract clause, plain English in'));
  return { rows };
}
if (process.argv[1] && process.argv[1].endsWith('publish8.mjs')) {
  const from = process.argv[2] || 'out/pod8', Q = read('data/questions-8.json'), stock = read('data/words-7.json'), card = read('data/files-8.json').card, seal = createHash('sha256').update(readFileSync('SEAL-9.json')).digest('hex');
  if (existsSync(`${from}/exam8-a.json`)) writeFileSync('data/exam-8.json', JSON.stringify({ ...merge(['a', 'b', 'c'].map((p) => read(`${from}/exam8-${p}.json`))), graph: read('data/graph-8.json') }) + '\n');
  const run = read('data/exam-8.json'); if (run.seal !== seal) throw new Error('these answers do not carry SEAL-9.json: the exam machine writes it in, after checking every sealed file it holds');
  const R = results(run, Q, stock, card, statSync('skills/guard.json').size); writeFileSync('data/results-8.json', JSON.stringify(R, null, 1) + '\n'); writeFileSync('data/sample-8.json', JSON.stringify(sample(run, Q, stock)) + '\n');
  for (const v of R.verdicts) console.log(`${v.pass ? 'pass' : v.pass === null ? 'wait' : 'FAIL'}  ${v.id} ${v.name}: ${v.result}`);
  console.log(JSON.stringify(R.wins), read('data/sample-8.json').rows.map((r) => r.label).join(' | '));
}
