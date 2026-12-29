// claims.mjs: this build's claims, each a verdict worked out from the recorded run and nothing else. A claim with no
// run behind it is PENDING (pass: null). The bars are the ones in CLAIMS.md, and the seal freezes both.
//
//   table(run)      → { skill: { arm: { hits, n } } } from the saved answers: a hit shows the skill
//                   (src/score.mjs) AND was found to be about its own question (the flag the run saved beside it)
//   CLAIMS          the claims, each with its bar in words and the test that rules on the runs
//   verdicts(runs)  → [{ id, name, bar, pass, result }]      runs = { small, large }
//   receipts(runs)  → the page's receipts: [{ was, now, label }], or [] while nothing is measured
// Pure and total.
import { SKILLS, score } from './score.mjs';

export const BARS = Object.freeze({ lift: 40, overRandom: 30, bytes: 10240, kept: 0.9, asked: 100, random: 10 });
const obj = (x) => x !== null && typeof x === 'object';

export function table(run) {
  const out = Object.fromEntries(SKILLS.map((s) => [s, {}]));
  const answers = obj(run) && Array.isArray(run.answers) ? run.answers : [];
  for (const a of answers) {
    if (!Array.isArray(a)) continue;
    const [arm, skill, , text, about] = a;
    for (const s of arm === 'base' ? SKILLS : SKILLS.filter((x) => x === skill)) {
      const cell = out[s][arm] || (out[s][arm] = { hits: 0, n: 0 });
      cell.hits += about === 1 ? score(s, text) : 0; cell.n += 1;
    }
  }
  return out;
}

const randoms = (row) => Array.from({ length: BARS.random }, (_, i) => row[`random${i}`]);
// a run is whole when every arm a claim reads has all its answers, for every skill
export function whole(run) {
  const t = table(run);
  return SKILLS.every((s) => [t[s].base, t[s].skill, t[s].int8, ...randoms(t[s])].every((c) => c !== undefined && c.n === BARS.asked));
}

// every number a claim reads, in points out of 100
export function points(run) {
  const t = table(run);
  return SKILLS.map((s) => ({ skill: s, base: t[s].base.hits, on: t[s].skill.hits, int8: t[s].int8.hits, random: Math.max(...randoms(t[s]).map((c) => c.hits)) }));
}

const all = (rows, ok, say) => ({ pass: rows.every(ok), result: `${rows.filter(ok).length} of ${rows.length}: ${rows.map(say).join(', ')}` });
const lifted = (run) => all(points(run), (r) => r.on - r.base >= BARS.lift, (r) => `${r.skill} ${r.base} to ${r.on}`);
const kept = (r) => r.int8 - r.base >= BARS.kept * (r.on - r.base);
const frozen = (run) => typeof run.weights_before === 'string' && run.weights_before.length === 64 && run.weights_before === run.weights_after;

export const CLAIMS = [
  { id: 'S1', name: 'The skill switches on', bar: 'every skill gains at least 40 points on 100 held-out questions (0.5B)', test: (r) => lifted(r.small) },
  { id: 'S2', name: 'It is the skill, not a nudge', bar: 'every skill beats the best of ten random vectors by at least 30 points (0.5B)',
    test: (r) => all(points(r.small), (p) => p.on - p.random >= BARS.overRandom, (p) => `${p.skill} ${p.on} against ${p.random}`) },
  { id: 'S3', name: 'It works in a second brain', bar: 'every skill gains at least 40 points on 100 held-out questions (1.5B)', test: (r) => lifted(r.large) },
  { id: 'S4', name: 'No weight is touched', bar: 'the SHA-256 of every weight is the same before and after, on both models',
    test: (r) => ({ pass: frozen(r.small) && frozen(r.large), result: `0.5B ${frozen(r.small) ? 'the same' : 'changed'}, 1.5B ${frozen(r.large) ? 'the same' : 'changed'}` }) },
  { id: 'S5', name: 'A skill is a small file', bar: 'under 10 KB at full precision on both models, and at one byte a number every skill keeps 90% of its lift (0.5B)',
    test: (r) => { const rows = points(r.small), size = Math.max(r.small.d, r.large.d) * 4, v = all(rows, kept, (p) => `${p.skill} ${p.on} to ${p.int8}`); return { pass: v.pass && size < BARS.bytes, result: `largest ${size} bytes; ${v.result}` }; } },
];

const ready = (runs) => obj(runs) && whole(runs.small) && whole(runs.large);
export function verdicts(runs) {
  const go = ready(runs);
  return CLAIMS.map((c) => { const r = go ? c.test(runs) : { pass: null, result: 'the run has not been made' }; return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result }; });
}

export function receipts(runs) {
  if (!ready(runs)) return [];
  const p = points(runs.small), mean = (k) => Math.round(p.reduce((a, r) => a + r[k], 0) / p.length);
  return [
    { was: `${mean('base')}%`, now: `${mean('on')}%`, label: 'of answers show the skill, before and after the file is loaded' },
    { was: `${mean('random')}%`, now: `${mean('on')}%`, label: 'the best random file, against the skill file' },
    { was: '0', now: String(runs.small.d * 4), label: 'bytes in a skill file, with no weight changed' },
  ];
}

export default { BARS, CLAIMS, table, whole, points, verdicts, receipts };
