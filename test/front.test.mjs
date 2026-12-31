import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { front, SHOWS } from '../scripts/front.mjs';
import { PAGES } from '../scripts/make-page.mjs';
import * as WORK from '../src/jobs.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, ''), read = (p) => readFileSync(new URL(p, root), 'utf8');
const shown = (html) => html.slice(html.indexOf('<header'), html.indexOf('</header>')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the first screen shows the recorded exams and nothing else', () => {
  const F = JSON.parse(read('data/front.json')); assert.deepEqual(F, front(ROOT));
  assert.deepEqual(F.jobs.map((j) => j.job).sort(), Object.keys(SHOWS).sort()); for (const j of F.jobs) assert.ok(j.after > j.before, j.job);
});

test('each pair on the first screen is a true before and after: the checker turns one back and passes the other', () => {
  const F = JSON.parse(read('data/front.json'));
  for (const s of F.shows) { const n = { them: s.them, us: s.us, facts: s.facts, inside: s.inside }, stock = JSON.parse(read(`skills/job-${s.job}.json`)).words; assert.equal(WORK.judge(s.job, n, s.before, stock).ok, false, `${s.job} before`); assert.equal(WORK.judge(s.job, n, s.after, stock).ok, true, `${s.job} after: ${WORK.judge(s.job, n, s.after, stock).why}`); }
});

test('the first screen of every page says what it does: a skill, in the AI\'s mind, on your computer. Its parts wait further down', () => {
  for (const n of Object.keys(PAGES)) {
    const top = shown(read(n)); assert.match(top, /\bskill/i, n); assert.match(top, /\bAI's (?:mind|thoughts)/, n);
    for (const part of [/\bcartridge/i, /\bdriver\b/i, /\bfirewall\b/i, /\bclash card\b/i, /\bsealed\b/i, /\bfailed\b/i, /\bfence\b/i, /\bundefined\b/]) assert.doesNotMatch(top, part, `${n}: ${part} belongs below the first screen`);
  }
  assert.match(shown(read('index.html')), /latent space/);
});

test('no page prints a value its script could not find', () => {
  for (const n of Object.keys(PAGES)) { const h = read(n); assert.doesNotMatch(h.slice(h.indexOf('<body>'), h.indexOf('<script type="module">')), /\b(?:undefined|NaN)\b|\[object/, n); }
});
