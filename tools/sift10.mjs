// sift10.mjs: round 10. Of what the bigger AI wrote for the eight jobs, only what the page's own checkers pass is practised on.
//   node sift10.mjs <jobs10.json> <good10.json> [src folder]    { job: [[what is asked, the answer], ...] }, in the order the answers were written
import { readFileSync, writeFileSync } from 'node:fs';
const [, , from, to, at = './'] = process.argv, J = await import(`${at}jobs.mjs`), M = await import(`${at}modes.mjs`), R = await import(`${at}release.mjs`);
const D = JSON.parse(readFileSync(from, 'utf8')), stock = JSON.parse(readFileSync(process.argv[5] || 'words-7.json', 'utf8')), good = {}, said = [];
const mend = (n, t) => [t, ...J.undone(n, t).map((s) => /^We (?:will|must|need to|have to) (.+?)\.?$/u.exec(s.trim())).filter(Boolean).map((m) => `- We: ${m[1]}`)].join('\n');
for (const [job, texts] of Object.entries(D.said)) {
  const law = !J.JOBS[job], why = new Map(); good[job] = []; let spoken = 0;
  texts.forEach((raw, i) => {
    if (law) { const c = D.clauses[i], t = R.clean(c.text, raw), v = M.said(job, c.text, t, c.you), j = R.judge(job, c.text, c.parties, c.you, t); if (v.ok && j.ok && !j.swap) good[job].push([M.ask(c.text, c.you), t]); else why.set(j.why || v.why || 'only the names', (why.get(j.why || v.why || 'only the names') || 0) + 1); return; }
    const n = D.notes[i]; let t = J.tidy(job, job === 'board' ? raw.replace(/^Money: (?:No|Not|None)\b[^£$€\d]*$/mu, 'Money: None.') : raw), j = J.judge(job, n, t, stock[job]);
    if (!j.ok && job === 'todo') { const m = mend(n, t), k = J.judge(job, n, m, stock[job]); if (k.ok) { t = m; j = k; } }
    if (j.ok) { good[job].push([J.ask(job, n), t]); if (/\byou/iu.test(n.facts)) spoken++; } else for (const w of new Set(j.why.map((x) => x.replace(/:.*$/u, '').replace(/ (?:£|\d).*/u, ' a figure')))) why.set(w, (why.get(w) || 0) + 1);
  });
  said.push(`${job}: ${good[job].length} of ${texts.length} pass${law ? '' : `, ${spoken} from notes that speak to the customer`} · ${[...why].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => `${w} ${n}`).join(' | ')}`);
}
writeFileSync(to, JSON.stringify(good)); console.log(said.join('\n'));
