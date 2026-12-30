// sift7.mjs: from what the bigger AI wrote to what the small one practises on.
//   node tools/sift7.mjs words <notes.json> <say.json>              the words each job used that its notes do not have, by how many sets of notes. A person picks from these: data/words-7.json
//   node tools/sift7.mjs good <notes.json> <say.json> <good.json>   only the answers the page's own checker passes
//   node tools/sift7.mjs why <notes.json> <say.json>                what stopped the rest
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { JOBS, judge, source, undone } from '../src/jobs.mjs';
import { content, near } from '../src/truth.mjs';
const [, , what, a, b, out] = process.argv, read = (p) => JSON.parse(readFileSync(p, 'utf8')), notes = read(a).practice, said = read(b), tidy = (job, t) => (job === 'board' ? t.replace(/^Money: (?:No|Not|None)\b.*$/mu, 'Money: None.') : t), stock = existsSync('data/words-7.json') ? read('data/words-7.json') : {}, good = {};
// a practice to-do list that left out something "we" will do gets that line, in the notes' own words
const mend = (n, t) => [t, ...undone(n, t).map((s) => /^We (?:will|must|need to|have to) (.+?)\.?$/u.exec(s.trim())).filter(Boolean).map((m) => `- We: ${m[1]}`)].join('\n');
for (const job of Object.keys(JOBS)) {
  const rows = (said[job] || []).map((text, i) => ({ text: tidy(job, text.trim()), n: notes[i], j: judge(job, notes[i], tidy(job, text.trim()), stock[job]) })), tally = new Map();
  if (job === 'todo') for (const r of rows) if (!r.j.ok) { const text = mend(r.n, r.text), j = judge(job, r.n, text, stock[job]); if (j.ok) { r.text = text; r.j = j; } }
  const count = (k) => tally.set(k, (tally.get(k) || 0) + 1), top = (k) => [...tally].sort((x, y) => y[1] - x[1]).slice(0, k).map(([w, c]) => `${w} ${c}`).join(', ');
  if (what === 'words') { for (const r of rows) { const known = content(`${source(job, r.n)} ${r.n.us} ${r.n.them} ${(stock[job] || []).join(' ')}`).map((x) => x.root), body = job === 'board' ? r.text.replace(/^(?:What happened|Money|Next):/gmu, '') : r.text; new Set(content(body).filter((x) => !known.some((k) => near(k, x.root))).map((x) => x.w)).forEach(count); } console.log(`${job} (${rows.length}): ${top(90)}\n`); }
  if (what === 'why') { for (const r of rows.filter((x) => !x.j.ok)) new Set(r.j.why.map((w) => w.replace(/^(\w+(?:, not \w+)?):? .*(?:money|number|day|month|time|percent).*$/u, '$1 a figure'))).forEach(count); console.log(`${job}: ${rows.filter((r) => r.j.ok).length} of ${rows.length} pass. ${top(24)}\n`); }
  if (what === 'good') good[job] = rows.filter((r) => r.j.ok).map((r) => [r.n, r.text]);
}
if (what === 'good') { writeFileSync(out, JSON.stringify(good)); console.log(Object.entries(good).map(([j, g]) => `${j} ${g.length}`).join(', ')); }
