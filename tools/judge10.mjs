// judge10.mjs: the page's own check (page/anyai.js check()), step for step, for the exam machine. Lines of JSON in, lines of JSON out: node judge10.mjs <in> <out>
//   {is:'job', job, notes, text, set} → {ok, shape, why, text}       {is:'voice', mode, clause, parties, you, text, set} → {ok, shape, why, text}      text = as the page shows it, tidied
//   set: also what the AI is asked, what it may write and what it leans to. The word list is this build's own, whatever a file brings
import { readFileSync, writeFileSync } from 'node:fs';
const J = await import('./jobs.mjs'), M = await import('./modes.mjs'), R = await import('./release.mjs'), stock = JSON.parse(readFileSync('words-10.json', 'utf8'));
const DO = {
  job: ({ job, notes, text: raw, set }) => { const w = stock[job] || [], text = J.tidy(job, raw), j = J.judge(job, notes, text, w); return { ok: j.ok, shape: j.shape, why: j.why, text, ...(set ? { ask: J.ask(job, notes), fence: J.fence(job, notes, w), ...J.nudge(job, notes) } : {}) }; },
  voice: ({ mode, clause, parties, you, text: raw, set }) => { const text = R.clean(clause, raw), v = M.said(mode, clause, text, you), j = R.judge(mode, clause, parties, you, text); return { ok: v.ok && j.ok, shape: v.ok, why: [j.why || v.why].filter(Boolean), text, ...(set ? { ask: M.ask(clause, you), own: M.own(mode, clause, you), bones: R.bones(mode, clause, parties, you) } : {}) }; },
};
writeFileSync(process.argv[3], readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return JSON.stringify(DO[r.is](r)); }).join('\n') + '\n');
