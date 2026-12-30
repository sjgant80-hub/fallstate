// judge7.mjs: the page's own kernels, for the training machine and the exam. One JSON row to a line: node judge7.mjs <in> <out>
import { readFileSync, writeFileSync } from 'node:fs';
const at = process.argv[4] || './', { JOBS, ask, judge, fence, nudge, remind, carry, tidy } = await import(`${at}jobs.mjs`);
const stock = JSON.parse(readFileSync(process.argv[5] || 'words-7.json', 'utf8'));
writeFileSync(process.argv[3], readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => {
  const { job, notes, text: raw, set } = JSON.parse(l), text = tidy(job, raw), w = stock[job] || [], j = judge(job, notes, text, w);
  return JSON.stringify({ ...j, text, lit: j.lit.map(([a, b]) => text.slice(a, b)), ask: ask(job, notes), inside: JOBS[job].inside, ...(set ? { fence: fence(job, notes, w), ...nudge(job, notes) } : { remind: remind(job, notes, text, w), carry: carry(job, notes, text, w) }) });
}).join('\n') + '\n');
