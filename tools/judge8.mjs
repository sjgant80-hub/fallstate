// judge8.mjs: the page's own rules, for the exam machine. Lines of JSON in, lines of JSON out: node judge8.mjs <in> <out>
//   {is:'sum', sum, text} → {ok}   {is:'talk', text} → {count, words}
//   {is:'job', job, notes, text, set} → judge7's answer   {is:'voice', mode, clause, parties, you, text, set} → {ok, voice, why}
import { readFileSync, writeFileSync } from 'node:fs';
const at = './', H = await import(`${at}habits.mjs`), S = await import(`${at}score3.mjs`), J = await import(`${at}jobs.mjs`), M = await import(`${at}modes.mjs`), R = await import(`${at}release.mjs`);
const stock = JSON.parse(readFileSync('words-7.json', 'utf8'));
const DO = {
  sum: ({ sum, text }) => ({ ok: S.fair(text, sum) === 1 }),
  talk: ({ text }) => ({ count: H.count(text), words: (text.match(/\S+/g) || []).length }),
  job: ({ job, notes, text: raw, set }) => { const text = J.tidy(job, raw), w = stock[job] || [], j = J.judge(job, notes, text, w); return { ok: j.ok, shape: j.shape, why: j.why, text, ...(set ? { ask: J.ask(job, notes), fence: J.fence(job, notes, w), ...J.nudge(job, notes) } : {}) }; },
  voice: ({ mode, clause, parties, you, text, set }) => { const v = M.said(mode, clause, text, you), j = R.judge(mode, clause, parties, you, text); return { voice: v.ok, ok: v.ok && j.ok, why: j.why, ...(set ? { ask: M.ask(clause, you), own: M.own(mode, clause, you), bones: R.bones(mode, clause, parties, you) } : {}) }; },
};
writeFileSync(process.argv[3], readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return JSON.stringify(DO[r.is](r)); }).join('\n') + '\n');
