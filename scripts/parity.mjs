// parity.mjs: the page's own engine, in Chrome, against what the exam machine wrote. The same skill, the same question:
// are they the same words?   node scripts/parity.mjs <cases.json> [big]    [{ key, layer, rule, vector, questions, talk }], vector null for no skill
import { createServer } from 'node:http';
import { createReadStream, statSync, existsSync, readFileSync } from 'node:fs';
import { openChrome } from './chrome.mjs';
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json' }, cases = JSON.parse(readFileSync(process.argv[2], 'utf8')), big = process.argv[3] === 'big';
const srv = createServer((q, r) => { const f = '.' + decodeURIComponent(q.url.split('?')[0]); if (f === './blank') { r.writeHead(200, { 'content-type': T.html }); r.end('<!doctype html><title>parity</title>'); return; } if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size }); createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const b = await openChrome({ width: 900, height: 700 });
try {
  const p = await b.page(`http://127.0.0.1:${srv.address().port}/blank`);
  await p.eval(`window.__go=(async()=>{ const M=await import('/page/brain.js'), B=(await import('/src/bpe.mjs')).default, K=(await import('/src/skill.mjs')).default; const spec=M.${big ? 'BIG' : 'BRAIN'}; spec.from='/out/${big ? 'onnx15' : 'onnx'}'; spec.graph='/'+spec.graph; window.__K=K; window.__b=await M.openBrain({bpe:B,spec}); window.__s=spec; return true; })().catch(e=>{window.__err=String(e&&e.stack||e)}); 1`);
  const wait = async (js, ms) => { for (const end = Date.now() + ms; Date.now() < end;) { const e = await p.eval('window.__err||""'); if (e) throw new Error(e); if (await p.eval(js)) return; await p.sleep(300); } throw new Error('too slow'); };
  const t0 = Date.now(); await wait('!!window.__b', 240000); console.log(`the AI was ready in ${Math.round((Date.now() - t0) / 1000)} s`); let same = 0, n = 0, share = 0;
  for (const c of cases) for (const [i, q] of c.questions.entries()) {
    await p.eval(`window.__out=null; (async()=>{ const s=${c.vector === null} ? null : window.__K.stack([{name:'x',layer:${c.layer},rule:'${c.rule}',vector:${JSON.stringify(c.vector)}}],window.__s.d,window.__s.layers); if(s && !s.ok) throw new Error(s.why); window.__out=await window.__b.answer(${JSON.stringify(q)}, s); })().catch(e=>{window.__err=String(e&&e.stack||e)}); 1`);
    await wait('!!window.__out', 60000); const got = await p.eval('window.__out.text'), ms = await p.eval('window.__out.ms'); let k = 0; while (k < got.length && got[k] === c.talk[i][k]) k += 1;
    n += 1; same += got.trim() === c.talk[i].trim() ? 1 : 0; share += k / Math.max(got.length, c.talk[i].length);
    console.log(`${c.key} · ${q}\n   ${got.trim() === c.talk[i].trim() ? 'the same words' : `the same for ${k} letters of ${c.talk[i].length}`} · ${(ms / 1000).toFixed(1)} s · ${got.slice(0, 150).replace(/\n/g, ' / ')}`);
  }
  console.log(`${same} of ${n} answers are the same words; on average the first ${Math.round((100 * share) / n)}% matches`);
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); }
