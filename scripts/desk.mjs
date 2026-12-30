// desk.mjs: the law desk in Chrome, on clauses of the sealed exam, beside what the exam machine said. Are they the same words?
//   node scripts/desk.mjs 0,13,26,39,52,65     the AI's files are read from out/onnx15 when they are there
import { createServer } from 'node:http';
import { createReadStream, statSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { openChrome } from './chrome.mjs';
import { answers } from '../src/round6.mjs';
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', wasm: 'application/wasm' }, pick = process.argv[2].split(',').map(Number);
const Q = JSON.parse(readFileSync('data/questions-6.json', 'utf8')), run = JSON.parse(readFileSync('data/exam-6.json', 'utf8')), M = ['letter', 'note', 'plain'], E = Object.fromEntries(M.map((m) => [m, answers(run.run || run, Q, m)]));
const srv = createServer((q, r) => { const f = '.' + decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size }); createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const b = await openChrome({ width: 1200, height: 900 }), rows = [];
try {
  const p = await b.page(`http://127.0.0.1:${srv.address().port}/desk.html`); await p.sleep(2000);
  if (existsSync('out/onnx15/onnx/model_q4f16.onnx')) await p.eval("window.__build.MODEL.BIG.from='/out/onnx15'");
  for (const i of pick) {
    const c = Q.clauses[i], set = (id, v) => p.eval(`(()=>{ const e=document.getElementById('${id}'); e.value=${JSON.stringify(v)}; e.dispatchEvent(new Event('input')); })()`), t0 = Date.now();
    await set('lawText', c.text); await set('lawA', c.parties[0]); await set('lawB', c.parties[1]); await p.eval(`document.getElementById('lawYou').value='${c.you}'; document.getElementById('lawGo').click()`); await p.sleep(500);
    while (await p.eval('window.__build.S.busy')) { if (Date.now() - t0 > 400000) throw new Error('too slow'); await p.sleep(400); }
    const got = await p.eval("[...document.querySelectorAll('#lawOut .ways3 .box')].map(x=>[x.querySelector('.tag').textContent, x.querySelector('.said').textContent])");
    M.forEach((m, k) => { const e = E[m][i].out, by = { said: 'ai', 'names swapped': 'swap', 'held back': '' }[got[k][0]]; rows.push({ i, m, same: got[k][1].trim() === e.text.trim(), way: by === e.by, by, was: e.by, got: got[k][1], exam: e.text }); });
    console.log(i, `${Math.round((Date.now() - t0) / 1000)} s`, rows.slice(-3).map((r) => `${r.m}: ${r.same ? 'same words' : 'other words'} (${r.by || 'held'}, exam ${r.was || 'held'})`).join(' · '));
  }
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); mkdirSync('out', { recursive: true }); writeFileSync('out/desk.json', JSON.stringify(rows, null, 1)); }
console.log(`${rows.filter((r) => r.same).length} of ${rows.length} in the exam's own words; ${rows.filter((r) => r.way).length} of ${rows.length} settled the same way`);
