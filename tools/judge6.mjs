// judge6.mjs: the same kernels the page runs, for the training scripts. Lines of JSON in, lines of JSON out.
//   {mode, clause, parties, you, text} → {ok, voice, facts, why, lost, added, own, bones, remind, ask}
import { clause } from './facts.mjs'; import { said, own } from './modes.mjs'; import { judge, remind, bones } from './release.mjs'; import { question } from './reader.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , from, to] = process.argv;
writeFileSync(to, readFileSync(from, 'utf8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l), v = said(r.mode, r.clause, r.text, r.you), f = clause(r.clause, r.text, r.parties, r.mode === 'letter' ? r.you : ''), j = judge(r.mode, r.clause, r.parties, r.you, r.text); return JSON.stringify({ ok: j.ok, voice: v.ok, facts: f.ok, why: j.why, swap: j.swap, bones: r.text ? '' : bones(r.mode, r.clause, r.parties, r.you), lost: f.lost, added: f.added, own: own(r.mode, r.clause, r.you), remind: remind(r.mode, r.clause, r.parties, r.you, r.text), ask: j.ok && !j.swap ? question(r.mode, r.clause, r.you, r.text) : '' }); }).join('\n'));
