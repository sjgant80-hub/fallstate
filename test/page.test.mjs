import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { page, PAGES, body } from '../scripts/make-page.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { judge, inLane } from '../genome/cell.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, '');
const read = (p) => readFileSync(new URL(p, root), 'utf8').split('\r\n').join('\n');
const NAMES = Object.keys(PAGES), html = Object.fromEntries(NAMES.map((n) => [n, read(n)])), seed = JSON.parse(read('seed.json'));

test('each page is exactly the build of page/ and the kernels, baked from the recorded runs', async () => {
  for (const n of NAMES) assert.ok(html[n] === await page(ROOT, n), `${n}: run node scripts/make-page.mjs`);
});

test('every kernel is inlined byte for byte', () => {
  for (const n of NAMES) for (const [ns, file] of PAGES[n].kernels) assert.ok(html[n].includes(`const ${ns} = (() => {\n${body(read(file), file).code}\n`), `${file} is not inlined in ${n} as built`);
});

test('each page meets the house standard: the ship gate', () => {
  for (const n of NAMES) { const r = STANDARD.check(html[n]); assert.equal(r.pass, true, `${n}: ${r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | ')}`); }
});

test('nothing on the page is dead: every button is wired, every link on the page has somewhere to go', () => {
  for (const n of NAMES) {
  const template = read(PAGES[n].template), app = read(PAGES[n].app) + read('page/law.js'), ids = [...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of template.matchAll(/<button[^>]*\sid="([^"]+)"/g)) assert.ok(app.includes(`$('${m[1]}').addEventListener('click'`), `the button #${m[1]} does nothing`);
  for (const m of template.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}, which is not on the page`);
  const visible = html[n].slice(html[n].indexOf('<body>'), html[n].indexOf('<script type="module">'));
  for (const m of visible.matchAll(/href="([^"#][^"]*)"/g)) if (!/^https?:/.test(m[1])) assert.ok(existsSync(new URL(m[1].split('#')[0], root)), `a link goes to ${m[1]}, which is not in the repository`);
  }
});

test('a link to where the law desk used to be goes to where it is now', () => {
  const ids = [...read('page/template.html').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]), moved = /\^#\(\?:([a-z|]+)\)\$/.exec(read('page/console.js'))[1].split('|');
  assert.ok(moved.includes('law')); for (const id of moved) assert.ok(ids.includes(id), id); for (const m of `${read('page/console.html')}${read('page/shelf.html')}`.matchAll(/desk\.html#(\w+)/g)) assert.ok(ids.includes(m[1]), m[1]);
});

test('the genome cell tells the seed\'s good run from its bad one', async () => {
  assert.equal(await judge(seed.judge.cases.good), 'verified'); assert.equal(await judge(seed.judge.cases.bad), 'unverified');
  assert.equal(await judge(null), 'refused'); assert.equal(await inLane(seed.boundary.inLane), true); assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.ok(seed.purpose.length >= 20 && seed.purpose.length <= 400);
});

test('the page picks its words by the rule the exam machine used: a word already used counts for a little less', () => {
  const brain = readFileSync(new URL('../page/brain.js', import.meta.url), 'utf8');
  assert.match(brain, /const AGAIN = 1\.1;/); assert.match(brain, /heard = new Set\(asked\)/); assert.match(brain, /heard\.add\(best\)/);
  assert.ok(brain.indexOf('of heard)') < brain.indexOf('if (lean) for'), 'the nudge comes after it, as in the exam');
});
