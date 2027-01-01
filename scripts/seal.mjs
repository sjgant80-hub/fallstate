// seal.mjs — freeze everything that can change a result before the sealed run is made: the rules, the bars, the
// run script, the questions and the chosen settings. Writes SEAL.json (a SHA-256 of each file's bytes). A run counts only when it records this seal's own hash.
//   node scripts/seal.mjs            make the seal
//   node scripts/seal.mjs --check    CI: every sealed file still has the bytes it froze
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha = (b) => createHash('sha256').update(b).digest('hex');
export const sealed = () => ['src/score.mjs', 'src/claims.mjs', 'CLAIMS.md', 'tools/steer.py', 'data/questions.json', 'data/skills.json', 'data/choice.json'];   // the rules, the bars, the script, the questions, and the settings the tuning run chose
// the second seal: the sixth claim, made after the first exam and before its own
export const sealed2 = () => ['src/copy.mjs', 'src/score.mjs', 'src/claims.mjs', 'CLAIMS-2.md', 'tools/steer.py', 'tools/steer4.py', 'data/questions.json', 'data/skills.json', 'data/choice-copy.json'];
// the third seal: round 2, with fresh questions and sums, new rules, and skills trained on practice answers
export const sealed3 = () => ['src/round2.mjs', 'src/score2.mjs', 'src/score.mjs', 'CLAIMS-3.md', 'tools/practice.py', 'tools/steer.py', 'tools/steer4.py', 'data/questions-2.json', 'data/questions-2-wide.json', 'data/questions-2-more.json', 'data/skills.json', 'data/choice-2.json'];
// the fourth seal: round 3, where the AI thinks first with the file out and speaks with the file in
export const sealed4 = () => ['src/round3.mjs', 'src/score3.mjs', 'src/score2.mjs', 'src/score.mjs', 'src/think.mjs', 'CLAIMS-4.md', 'tools/exam3.py', 'tools/choose3.py', 'tools/speak.py', 'tools/practice.py', 'tools/steer.py', 'tools/steer4.py', 'data/questions-3.json', 'data/questions-2.json', 'data/skills.json', 'data/choice-3.json'];
// the fifth seal: round 4, clean practice, a language rule, and a judge of whether the reply stays with the thought
export const sealed5 = () => ['src/round4.mjs', 'src/tongue.mjs', 'src/round3.mjs', 'src/score3.mjs', 'src/score2.mjs', 'src/score.mjs', 'src/think.mjs', 'CLAIMS-5.md', 'tools/exam4.py', 'tools/stay.py', 'tools/pure.py', 'tools/choose4.py', 'tools/speak.py', 'tools/practice.py', 'tools/steer.py', 'tools/steer4.py', 'data/questions-4.json', 'data/practice-4.json', 'data/questions-2.json', 'data/skills.json', 'data/choice-3.json', 'data/choice-4.json'];
// the sixth seal: round 5, where a skill brings its word list, and 64 things no practice has held
export const sealed6 = () => ['src/round5.mjs', 'src/words.mjs', 'src/tongue.mjs', 'src/round3.mjs', 'src/score3.mjs', 'src/score2.mjs', 'src/score.mjs', 'src/think.mjs', 'CLAIMS-6.md', 'tools/exam5.py', 'tools/learn5.py', 'tools/choose5.py', 'tools/list5.py', 'tools/stay.py', 'tools/pure.py', 'tools/speak.py', 'tools/practice.py', 'tools/steer.py', 'tools/steer4.py', 'data/questions-5.json', 'data/practice-5.json', 'data/words-5.json', 'data/practice-4.json', 'data/questions-2.json', 'data/skills.json', 'data/choice-4.json', 'data/choice-5.json'];
// the seventh seal: round 6, one checked clause in three voices, with a checker, a second reading and six kernels the page runs too
export const sealed7 = () => ['src/facts.mjs', 'src/modes.mjs', 'src/redline.mjs', 'src/release.mjs', 'src/reader.mjs', 'src/round6.mjs', 'CLAIMS-7.md', 'tools/law6.py', 'tools/judge6.mjs', 'tools/read6.py', 'tools/steer4.py', 'data/questions-6.json', 'data/broken-6.json', 'data/choice-6.json', 'data/files-6.json'];
// the eighth seal: round 7, one set of notes and five jobs, a checker turned over, and an examiner that never saw its rules
export const sealed8 = () => ['src/facts.mjs', 'src/truth.mjs', 'src/jobs.mjs', 'src/round7.mjs', 'CLAIMS-8.md', 'tools/jobs7.py', 'tools/judge7.mjs', 'tools/steer4.py', 'data/words-7.json', 'data/choice-7.json', 'data/files-7.json', 'data/questions-7.json'];
// the ninth seal: round 8, eight cartridges on one shelf, with a driver, a firewall and a clash card, and an examiner that never saw them
export const sealed9 = () => ['src/facts.mjs', 'src/truth.mjs', 'src/jobs.mjs', 'src/modes.mjs', 'src/release.mjs', 'src/redline.mjs', 'src/score3.mjs', 'src/habits.mjs', 'src/pulse.mjs', 'src/wall.mjs', 'src/clash.mjs', 'src/round8.mjs', 'CLAIMS-9.md', 'tools/console8.py', 'tools/judge8.mjs', 'tools/jobs7.py', 'tools/steer4.py', 'data/words-7.json', 'data/files-6.json', 'data/files-7.json', 'data/files-8.json', 'data/graph-8.json', 'data/questions-8.json'];
// the tenth seal: round 9, eight cartridges in eight lanes, sat on the page itself. The page that sat it is named by its hash in the record
export const sealed10 = () => ['src/facts.mjs', 'src/truth.mjs', 'src/jobs.mjs', 'src/modes.mjs', 'src/release.mjs', 'src/redline.mjs', 'src/lanes.mjs', 'src/round9.mjs', 'CLAIMS-10.md', 'tools/exam9.mjs', 'tools/lanes.py', 'vendor/model/lanes-1.5B.onnx', 'data/words-7.json', 'data/choice-7.json', 'data/graph-9.json', 'data/questions-9.json'];
export const sealed11 = () => ['src/facts.mjs', 'src/truth.mjs', 'src/jobs.mjs', 'src/modes.mjs', 'src/release.mjs', 'src/dock.mjs', 'src/opens.mjs', 'src/watcher.mjs', 'src/bpe.mjs', 'src/round10.mjs', 'CLAIMS-11.md', 'tools/ais10.py', 'tools/space10_core.py', 'tools/bridge10.py', 'tools/judge10.mjs', 'vendor/model/steer-llama-1B.onnx', 'data/words-10.json', 'data/shown-10.json', 'data/opens-10.json', 'data/watch-10.json', 'data/choice-10.json', 'data/questions-10.json',
  ...['home', 'little', 'other'].flatMap((k) => [`skills/dock-${k}.json`, `skills/dock-${k}.bin`]), ...['reply', 'complaint', 'text', 'board', 'todo', 'letter', 'note', 'plain'].map((j) => `skills/place-${j}.json`)];
// the twelfth seal: round 11, skills read from six examples. The exam's jobs and questions are in data/questions-11.json
export const sealed12 = () => ['src/facts.mjs', 'src/truth.mjs', 'src/form.mjs', 'src/sense.mjs', 'src/frame.mjs', 'src/make.mjs', 'src/opens.mjs', 'src/dock.mjs', 'src/bpe.mjs', 'src/round11.mjs', 'CLAIMS-12.md', 'tools/ais10.py', 'tools/space10_core.py', 'tools/maker11.py', 'tools/write11.py', 'tools/frame11.py', 'tools/maker_out.py', 'skills/maker.json', 'skills/maker.bin', 'data/questions-11.json', ...['home', 'little', 'other'].flatMap((k) => [`skills/dock-${k}.json`, `skills/dock-${k}.bin`])];
// the thirteenth seal: the second sitting. The same claims and bars, the frame's second edition, and sixteen jobs nobody had seen
export const sealed13 = () => [...sealed12().filter((f) => !['src/frame.mjs', 'CLAIMS-12.md', 'tools/write11.py', 'tools/frame11.py', 'data/questions-11.json'].includes(f)), 'src/frame2.mjs', 'CLAIMS-13.md', 'tools/write12.py', 'tools/frame12.py', 'data/small-12.json', 'data/questions-12.json'];
if (process.argv[1] && process.argv[1].endsWith('seal.mjs')) {
  const two = process.argv.includes('--two'), three = process.argv.includes('--three'), four = process.argv.includes('--four'), five = process.argv.includes('--five'), six = process.argv.includes('--six'), seven = process.argv.includes('--seven'), eight = process.argv.includes('--eight');
  if (process.argv[2] === '--check') {
    let bad = 0;
    for (const name of ['SEAL.json', 'SEAL-2.json', 'SEAL-3.json', 'SEAL-4.json', 'SEAL-5.json', 'SEAL-6.json', 'SEAL-7.json', 'SEAL-8.json', 'SEAL-9.json', 'SEAL-10.json', 'SEAL-11.json', 'SEAL-12.json', 'SEAL-13.json']) {
      if (!existsSync(name)) { console.log(`${name}: no seal yet`); continue; }
      const seal = JSON.parse(readFileSync(name, 'utf8')), changed = Object.entries(seal.files).filter(([f, h]) => !existsSync(f) || sha(readFileSync(f)) !== h).map(([f]) => f);
      console.log(changed.length ? `${name}: changed after the seal: ${changed.join(', ')}` : `${name}: every sealed file has the bytes it froze (${Object.keys(seal.files).length} files)`); bad += changed.length;
    }
    process.exit(bad ? 1 : 0);
  }
  const thirteen = process.argv.includes('--thirteen'), twelve = process.argv.includes('--twelve'), eleven = process.argv.includes('--eleven'), ten = process.argv.includes('--ten'), nine = process.argv.includes('--nine'), name = thirteen ? 'SEAL-13.json' : twelve ? 'SEAL-12.json' : eleven ? 'SEAL-11.json' : ten ? 'SEAL-10.json' : nine ? 'SEAL-9.json' : eight ? 'SEAL-8.json' : seven ? 'SEAL-7.json' : six ? 'SEAL-6.json' : five ? 'SEAL-5.json' : four ? 'SEAL-4.json' : three ? 'SEAL-3.json' : two ? 'SEAL-2.json' : 'SEAL.json';
  if (existsSync(name)) { console.error(`${name} is already made: a seal is made once`); process.exit(1); }
  const files = Object.fromEntries((thirteen ? sealed13() : twelve ? sealed12() : eleven ? sealed11() : ten ? sealed10() : nine ? sealed9() : eight ? sealed8() : seven ? sealed7() : six ? sealed6() : five ? sealed5() : four ? sealed4() : three ? sealed3() : two ? sealed2() : sealed()).map((f) => { const b = readFileSync(f); if (!/\.(onnx|bin)$/.test(f) && b.includes(13)) throw new Error(`${f} has a carriage return: the seal hashes LF bytes only`); return [f, sha(b)]; }));
  writeFileSync(name, JSON.stringify({ v: 'fallstate-seal/1', note: 'every file that can change a result, frozen before the sealed run', files }, null, 1) + '\n');
  console.log(`${name}: ${Object.keys(files).length} files · seal sha256 ${sha(readFileSync(name)).slice(0, 12)}`);
}
