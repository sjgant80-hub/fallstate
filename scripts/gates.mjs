// gates.mjs (fallstate) — run the witness mutation gate on every gated file and record the result in data/gates.json.
//   node scripts/gates.mjs --witness <path to witness.mjs> [--check] [--only <file>]
// --check (CI): every gate must be CLEAN and match the committed counts, or this exits 1. Nothing is exempted:
// a file listed under "nothing to mutate" is listed with its reason, and is never counted as a pass.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export const GATED = [
  ['src/score.mjs', ['test/score.test.mjs']],
  ['src/claims.mjs', ['test/claims.test.mjs']],
  ['src/copy.mjs', ['test/copy.test.mjs']],
  ['src/score2.mjs', ['test/score2.test.mjs']],
  ['src/score3.mjs', ['test/score3.test.mjs']],
  ['src/round3.mjs', ['test/round3.test.mjs']],
  ['src/think.mjs', ['test/think.test.mjs']],
  ['src/slips.mjs', ['test/slips.test.mjs']],
  ['src/facts.mjs', ['test/facts.test.mjs']],
  ['src/modes.mjs', ['test/modes.test.mjs']],
  ['src/signed.mjs', ['test/signed.test.mjs']],
  ['src/release.mjs', ['test/release.test.mjs']],
  ['src/redline.mjs', ['test/redline.test.mjs']],
  ['src/reader.mjs', ['test/reader.test.mjs']],
  ['src/round6.mjs', ['test/round6.test.mjs']],
  ['src/truth.mjs', ['test/truth.test.mjs']],
  ['src/jobs.mjs', ['test/jobs.test.mjs']],
  ['src/cart.mjs', ['test/cart.test.mjs']],
  ['src/round7.mjs', ['test/round7.test.mjs']],
  ['src/habits.mjs', ['test/habits.test.mjs']],
  ['src/loops.mjs', ['test/loops.test.mjs']],
  ['src/lanes.mjs', ['test/lanes.test.mjs']],
  ['src/round9.mjs', ['test/round9.test.mjs']],
  ['src/dock.mjs', ['test/dock.test.mjs']],
  ['src/opens.mjs', ['test/opens.test.mjs']],
  ['src/watcher.mjs', ['test/watcher.test.mjs']],
  ['src/round10.mjs', ['test/round10.test.mjs']],
  ['src/form.mjs', ['test/form.test.mjs']],
  ['src/sense.mjs', ['test/sense.test.mjs']],
  ['src/frame.mjs', ['test/frame.test.mjs']],
  ['src/frame2.mjs', ['test/frame2.test.mjs']],
  ['src/make.mjs', ['test/make.test.mjs']],
  ['src/round11.mjs', ['test/round11.test.mjs']],
  ['src/pulse.mjs', ['test/pulse.test.mjs']],
  ['src/wall.mjs', ['test/wall.test.mjs']],
  ['src/clash.mjs', ['test/clash.test.mjs']],
  ['src/rack.mjs', ['test/rack.test.mjs']],
  ['src/round8.mjs', ['test/round8.test.mjs']],
  ['src/tongue.mjs', ['test/tongue.test.mjs']],
  ['src/round4.mjs', ['test/round4.test.mjs']],
  ['src/round5.mjs', ['test/round5.test.mjs']],
  ['src/round2.mjs', ['test/round2.test.mjs']],
  ['src/worth.mjs', ['test/worth.test.mjs']],
  ['src/words.mjs', ['test/words.test.mjs']],
  ['src/skill.mjs', ['test/skill.test.mjs']],
  ['src/learn.mjs', ['test/learn.test.mjs']],
  ['src/bpe.mjs', ['test/bpe.test.mjs']],
  ['genome/cell.mjs', ['test/page.test.mjs']],
];
export const NOTHING_TO_MUTATE = {
  'genome/io.mjs, judge.mjs, lane.mjs, health.mjs, tombstone.mjs': "the estate genome's hook template, byte for byte; gated in estate-genome",
  'vendor/house/**': 'the house kit and its ship gate, byte for byte; gated in house-standard',
  'vendor/fifth-number/**': 'the sixteen-part numbers, byte for byte (pinned in vendor/fifth-number/SOURCE.json); gated in fifth-number',
  'page/brain.js, page/*.js': 'the model runner and the pages: driven for real, in Chrome, by scripts/walk.mjs, desk.mjs, shelf.mjs, anyai.mjs and console.mjs',
  'vendor/live-weights/browser.mjs': "finds Chrome for the page walk, byte for byte; from live-weights",
  'vendor/light/**': 'LIGHT (pinned by SHA-256 in vendor/light/SOURCE.json, held by test/light.test.mjs) and its store shim, byte for byte; the shim is mutation-gated in house-standard, the codec in konomi-tongue',
};

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const witness = opt('--witness'), only = opt('--only'), checkMode = args.includes('--check');
// --list: the gated files as JSON, so CI can gate each in a job of its own (one job for all would run for hours)
if (args.includes('--list')) { console.log(JSON.stringify(GATED.map(([f]) => f))); process.exit(0); }
// --record: the committed record lists exactly the gated files, each CLEAN, and its totals are theirs
if (args.includes('--record')) {
  const g = existsSync('data/gates.json') ? JSON.parse(readFileSync('data/gates.json', 'utf8')) : { files: {} }, rows = Object.values(g.files || {});
  const same = JSON.stringify(Object.keys(g.files || {}).sort()) === JSON.stringify(GATED.map(([f]) => f).sort());
  const ok = same && g.clean === true && rows.every((f) => f.clean === true) && g.total === rows.reduce((a, f) => a + f.total, 0) && g.killed === rows.reduce((a, f) => a + f.killed, 0);
  console.log(ok ? `the gate record lists all ${rows.length} gated files, each CLEAN: ${g.killed}/${g.total}` : 'the gate record is incomplete, not clean, or its totals are not its files\'');
  process.exit(ok ? 0 : 1);
}
if (!witness || !existsSync(witness)) { console.error('usage: node scripts/gates.mjs --witness <witness.mjs> [--check] [--only <file>]'); process.exit(2); }

const committed = existsSync('data/gates.json') ? JSON.parse(readFileSync('data/gates.json', 'utf8')) : { files: {} };
// a file that is no longer gated (renamed or removed) is dropped from the record, never kept as a pass or a fail
const files = Object.fromEntries(Object.entries(committed.files).filter(([f]) => GATED.some(([g]) => g === f)));
let bad = 0;
// the test file is run by plain `node`, in ONE process: under `node --test` a fault that loops for ever is stopped by its
// time limit, but the process it started is not, and on Windows it runs on, a whole core each, until someone finds it
for (const [file, tests] of GATED) {
  if (only && only !== file) continue;
  const r = spawnSync(process.execPath, [witness, 'mutate', file, '--cap', '100000', '--timeout', '120000', '--test', 'node', ...tests], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const out = r.stdout || '';
  let j = null;
  try { j = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch { j = null; }
  const got = j ? { total: j.total, killed: j.killed, ignored: (j.ignored || []).length, clean: j.clean === true } : { total: 0, killed: 0, ignored: 0, clean: false };
  const was = committed.files[file];
  const drift = checkMode && (!was || was.total !== got.total || was.killed !== got.killed || (was.ignored || 0) !== got.ignored);
  if (!got.clean || drift) bad++;
  console.log(`${got.clean ? 'CLEAN' : 'NOT CLEAN'} ${got.killed}/${got.total}  ${file}${drift ? '  (differs from data/gates.json)' : ''}`);
  if (j && !got.clean) for (const s of j.survived || []) console.log('  survivor: ' + JSON.stringify(s).slice(0, 200));
  files[file] = got;
}
if (!checkMode) {
  const total = Object.values(files).reduce((a, f) => a + f.total, 0), killed = Object.values(files).reduce((a, f) => a + f.killed, 0);
  writeFileSync('data/gates.json', JSON.stringify({ witness: 'v0.6', total, killed, clean: Object.values(files).every((f) => f.clean), files, nothingToMutate: NOTHING_TO_MUTATE }, null, 1) + '\n');
}
process.exit(bad ? 1 : 0);
